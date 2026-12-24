import mongoose from 'mongoose';
import { ValidationError } from '../../../../core/auth/errors.js';
import { logger } from '../../../../utils/logger.js';
import { FoodBusinessSettings } from '../../admin/models/businessSettings.model.js';
import { FoodOrder } from '../models/order.model.js';
import { currentVertical } from '../../../../core/vertical/verticalScope.js';
import * as userWalletService from '../../user/services/userWallet.service.js';
import {
    calculateOrderPricing,
    computeItemsTax,
    evaluateCoupon,
    loadRestaurantForOrdering,
    normalizeDeliveryTip,
} from './order-pricing.service.js';
import { createOrder, discardCheckoutOrders } from './order.service.js';
import {
    createRazorpayOrder,
    getRazorpayKeyId,
    isRazorpayConfigured,
} from '../helpers/razorpay.helper.js';

/**
 * A Mart checkout from several sellers.
 *
 * Every seller gets an ordinary order of its own -- its own rider, tracking,
 * delivery OTP, acceptance and cancellation -- so nothing downstream changes.
 * What is shared is decided once for the whole checkout:
 *  - the platform fee is charged once, split across the orders by item value;
 *  - a coupon is applied once to the sellers it covers and split across them;
 *  - the rider tip is split evenly, one share per rider;
 *  - delivery fee (and free delivery) stay per seller, from that seller's
 *    distance and basket, because each order has its own rider.
 * One online payment pays for all of them (one Razorpay order for the sum).
 */

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

/** Splits [amount] across [weights] in paise, the remainder on the largest share. */
function splitByWeight(amount, weights) {
    const totalPaise = Math.round((Number(amount) || 0) * 100);
    const weightSum = weights.reduce((s, w) => s + (Number(w) || 0), 0);
    if (totalPaise <= 0 || weights.length === 0) return weights.map(() => 0);
    const shares = weights.map((w) =>
        weightSum > 0 ? Math.floor((totalPaise * (Number(w) || 0)) / weightSum) : Math.floor(totalPaise / weights.length));
    let largest = 0;
    shares.forEach((v, i) => { if (v > shares[largest]) largest = i; });
    shares[largest] += totalPaise - shares.reduce((s, v) => s + v, 0);
    return shares.map((p) => p / 100);
}

export async function getMaxSellersPerOrder() {
    const settings = await FoodBusinessSettings.findOne().select('maxSellersPerOrder').lean();
    const max = Number(settings?.maxSellersPerOrder);
    return Number.isInteger(max) && max >= 1 ? max : 1;
}

/** One group per seller, merging repeats, in the order the cart sent them. */
function normalizeGroups(groups) {
    const bySeller = new Map();
    for (const g of Array.isArray(groups) ? groups : []) {
        const id = String(g?.restaurantId || '').trim();
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            throw new ValidationError('Each seller in the cart needs a valid id');
        }
        const items = Array.isArray(g?.items) ? g.items : [];
        if (!bySeller.has(id)) bySeller.set(id, []);
        bySeller.get(id).push(...items);
    }
    const out = [...bySeller.entries()]
        .map(([restaurantId, items]) => ({ restaurantId, items }))
        .filter((g) => g.items.length > 0);
    if (out.length === 0) throw new ValidationError('At least one item required');
    return out;
}

const SUMMED_FIELDS = [
    'subtotal', 'tax', 'packagingFee', 'deliveryFee', 'deliveryFeeGst', 'platformFee',
    'quickDeliveryFee', 'discount', 'deliveryTip', 'total',
];

/**
 * Prices a multi-seller cart. Returns one priced group per seller (exactly
 * what each order will be created with) and the checkout's combined bill.
 */
export async function calculateMultiOrderPricing(userId, dto, options = {}) {
    const groups = normalizeGroups(dto.groups);
    const maxSellers = await getMaxSellersPerOrder();
    if (groups.length > maxSellers) {
        throw new ValidationError(
            maxSellers === 1
                ? 'You can order from one seller at a time.'
                : `You can order from up to ${maxSellers} sellers at a time.`,
        );
    }

    const at = options.at instanceof Date ? options.at : new Date();
    const priced = [];
    for (const g of groups) {
        const restaurant = await loadRestaurantForOrdering(g.restaurantId);
        // Priced alone, without the shared parts; those are applied below.
        const result = await calculateOrderPricing(
            userId,
            {
                restaurantId: g.restaurantId,
                items: g.items,
                deliveryAddressId: dto.deliveryAddressId,
                deliveryAddress: dto.deliveryAddress,
                zoneId: dto.zoneId,
                deliveryMode: dto.deliveryMode,
                couponCode: undefined,
                deliveryTip: 0,
            },
            { at, restaurant, skipAvailabilityCheck: options.skipAvailabilityCheck },
        );
        priced.push({
            restaurantId: g.restaurantId,
            restaurantName: restaurant?.restaurantName || restaurant?.name || '',
            restaurant,
            result,
        });
    }

    const subtotals = priced.map((p) => Number(p.result.pricing.subtotal) || 0);

    // Platform fee once: the highest any order would have paid (the fee is set
    // per zone, and all orders go to one address, so they normally agree).
    const platformFee = Math.max(0, ...priced.map((p) => Number(p.result.pricing.platformFee) || 0));
    const platformShares = splitByWeight(platformFee, subtotals);

    // Coupon once, on the sellers it covers.
    const coupon = await evaluateCoupon(userId, dto.couponCode, {
        subtotalsBySeller: new Map(priced.map((p, i) => [p.restaurantId, subtotals[i]])),
        feeZoneId: priced[0]?.result.feeZoneId || null,
    });
    const eligible = new Set(coupon.eligibleSellerIds || []);
    const discountShares = splitByWeight(
        coupon.discount,
        priced.map((p, i) => (eligible.has(p.restaurantId) ? subtotals[i] : 0)),
    );
    // The coupon's use is counted once, on the order carrying the biggest part.
    let couponCarrier = -1;
    discountShares.forEach((d, i) => {
        if (d > 0 && (couponCarrier < 0 || d > discountShares[couponCarrier])) couponCarrier = i;
    });

    // Tip evenly, one share per rider.
    const tipShares = splitByWeight(normalizeDeliveryTip(dto.deliveryTip), priced.map(() => 1));

    const outGroups = priced.map((p, i) => {
        const base = p.result.pricing;
        const discount = discountShares[i];
        const tax = discount > 0
            ? computeItemsTax(p.result.items, {
                subtotal: subtotals[i],
                discount,
                fallbackRate: Number(base.gstRate) || 0,
            })
            : Number(base.tax) || 0;
        const total = round2(
            (Number(base.total) || 0)
            - (Number(base.platformFee) || 0) + platformShares[i]
            - (Number(base.tax) || 0) + tax
            - discount
            + tipShares[i],
        );
        const carriesCoupon = i === couponCarrier;
        return {
            restaurantId: p.restaurantId,
            restaurantName: p.restaurantName,
            restaurant: p.restaurant,
            items: p.result.items,
            priceChanges: p.result.priceChanges || [],
            feeZoneId: p.result.feeZoneId,
            pricing: {
                ...base,
                platformFee: platformShares[i],
                tax,
                discount,
                deliveryTip: tipShares[i],
                total,
                couponCode: carriesCoupon ? coupon.appliedCoupon?.code || null : null,
                appliedCoupon: null,
                couponError: null,
            },
        };
    });

    const pricing = { currency: 'INR' };
    for (const field of SUMMED_FIELDS) {
        pricing[field] = round2(outGroups.reduce((s, g) => s + (Number(g.pricing[field]) || 0), 0));
    }
    pricing.couponCode = coupon.appliedCoupon?.code || null;
    pricing.appliedCoupon = coupon.appliedCoupon;
    pricing.couponError = coupon.couponError;
    pricing.deliveryPromiseMinutes = Math.max(
        0,
        ...outGroups.map((g) => Number(g.pricing.deliveryPromiseMinutes) || 0),
    );

    return {
        sellerCount: outGroups.length,
        maxSellersPerOrder: maxSellers,
        groups: outGroups,
        pricing,
        priceChanges: outGroups.flatMap((g) => g.priceChanges),
    };
}

/** The checkout's bill without the server-only seller documents, for the app. */
export function toClientPricing(result) {
    return {
        ...result,
        groups: result.groups.map(({ restaurant, ...rest }) => rest),
    };
}

/**
 * Places one order per seller, then one Razorpay order for their sum when
 * paying online. If any seller's order cannot be placed, the ones already
 * placed are undone, so the customer never ends up with half a checkout.
 */
export async function createMultiOrder(userId, dto) {
    const priced = await calculateMultiOrderPricing(userId, {
        groups: dto.groups,
        deliveryAddress: dto.address,
        zoneId: dto.zoneId,
        deliveryMode: dto.deliveryMode,
        couponCode: dto.pricing?.couponCode || dto.couponCode,
        deliveryTip: dto.deliveryTip,
    });

    const checkoutTotal = priced.pricing.total;
    const paymentMethod = dto.paymentMethod === 'card' ? 'razorpay' : dto.paymentMethod;
    if (paymentMethod === 'wallet') {
        // Checked for the whole checkout up front, so a short wallet fails
        // before any seller is sent an order.
        const wallet = await userWalletService.getUserWallet(userId);
        if ((Number(wallet?.balance) || 0) < checkoutTotal) {
            throw new ValidationError('Insufficient wallet balance');
        }
    }
    if (paymentMethod === 'razorpay' && !isRazorpayConfigured()) {
        throw new ValidationError('Online payment is not available right now. Please choose another method.');
    }

    const checkoutGroupId = priced.groups.length > 1
        ? `CHK-${new mongoose.Types.ObjectId().toString()}`
        : null;

    const placed = [];
    try {
        for (const group of priced.groups) {
            const { order } = await createOrder(
                userId,
                {
                    ...dto,
                    restaurantId: group.restaurantId,
                    restaurantName: group.restaurantName,
                    items: group.items,
                    pricing: { ...(dto.pricing || {}), couponCode: group.pricing.couponCode || undefined },
                    deliveryTip: group.pricing.deliveryTip,
                },
                {
                    pricingResult: {
                        items: group.items,
                        priceChanges: group.priceChanges,
                        feeZoneId: group.feeZoneId,
                        pricing: group.pricing,
                    },
                    checkoutGroupId,
                    skipRazorpay: true,
                },
            );
            placed.push(order);
        }
    } catch (err) {
        await discardCheckoutOrders(placed);
        throw err;
    }

    let razorpay = null;
    if (paymentMethod === 'razorpay') {
        const amountPaise = placed.reduce(
            (sum, o) => sum + Math.round((Number(o?.pricing?.total) || 0) * 100), 0);
        try {
            if (amountPaise < 100) throw new ValidationError('Amount too low for online payment');
            const receipt = checkoutGroupId || String(placed[0]._id || placed[0].id);
            const rzOrder = await createRazorpayOrder(amountPaise, 'INR', receipt, {
                kind: 'food_order',
                order_id: String(placed[0]._id || placed[0].id),
                checkout_group_id: checkoutGroupId || '',
                vertical: currentVertical(),
            });
            await FoodOrder.updateMany(
                { _id: { $in: placed.map((o) => o._id || o.id) } },
                { $set: { 'payment.razorpay': { orderId: rzOrder.id, paymentId: '', signature: '' } } },
            );
            razorpay = {
                key: getRazorpayKeyId(),
                orderId: rzOrder.id,
                amount: rzOrder.amount,
                currency: rzOrder.currency || 'INR',
            };
            for (const o of placed) {
                o.payment = { ...(o.payment || {}), razorpay: { orderId: rzOrder.id, paymentId: '', signature: '' } };
            }
        } catch (err) {
            logger.error(`[MultiCheckout] Razorpay order failed for ${checkoutGroupId}: ${err?.message || err}`);
            await discardCheckoutOrders(placed);
            throw err instanceof ValidationError ? err : new ValidationError(err?.message || 'Payment gateway error');
        }
    }

    return {
        checkoutGroupId,
        orders: placed,
        // The first order stands in for the checkout where the app expects one.
        order: placed[0],
        razorpay,
        pricing: priced.pricing,
    };
}
