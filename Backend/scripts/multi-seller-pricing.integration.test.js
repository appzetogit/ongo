/**
 * Multi-seller Mart checkout: the bill, and placing the orders.
 *
 *   node --test scripts/multi-seller-pricing.integration.test.js
 *
 * Real mongod (mongodb-memory-server), no network (no Google, no Razorpay).
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.REDIS_ENABLED = 'false';
delete process.env.RAZORPAY_KEY_ID;
delete process.env.GOOGLE_MAPS_API_KEY;

let server, run, svc, FoodOrder, FoodItem, FoodBusinessSettings;
const USER = new mongoose.Types.ObjectId();
const seed = {};

// A point inside the test zone, and two sellers a short ride away.
const HOME = { lat: 22.72, lng: 75.86 };
const address = {
    label: 'Home', fullName: 'Test', phone: '9999999999', street: 'MG Road', city: 'Indore', state: 'MP', zipCode: '452001',
    location: { type: 'Point', coordinates: [HOME.lng, HOME.lat] },
};

// Awaited inside the scope: a bare query would run after it, in the default vertical.
const q = (fn) => run('quick', async () => await fn());

before(async () => {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    server = await MongoMemoryServer.create({ instance: { launchTimeout: 120000 } });
    await mongoose.connect(server.getUri());
    ({ runWithVertical: run } = await import('../src/core/vertical/verticalScope.js'));
    ({ FoodOrder } = await import('../src/modules/food/orders/models/order.model.js'));
    ({ FoodItem } = await import('../src/modules/food/admin/models/food.model.js'));
    ({ FoodBusinessSettings } = await import('../src/modules/food/admin/models/businessSettings.model.js'));
    const { FoodRestaurant } = await import('../src/modules/food/restaurant/models/restaurant.model.js');
    const { FoodZone } = await import('../src/modules/food/admin/models/zone.model.js');
    const { FoodFeeSettings } = await import('../src/modules/food/admin/models/feeSettings.model.js');
    const { FoodOffer } = await import('../src/modules/food/admin/models/offer.model.js');
    svc = await import('../src/modules/food/orders/services/order-multi.service.js');

    await q(async () => {
        const zone = await FoodZone.create({
            name: 'Test zone', country: 'India', isActive: true,
            coordinates: [
                { latitude: 22.6, longitude: 75.7 }, { latitude: 22.6, longitude: 76.0 },
                { latitude: 22.9, longitude: 76.0 }, { latitude: 22.9, longitude: 75.7 },
            ],
        });
        seed.zone = zone;
        const mkSeller = (name, lat, lng) => FoodRestaurant.create({
            restaurantName: name, ownerName: 'Owner', pureVegRestaurant: false, status: 'approved',
            isAcceptingOrders: true, zoneId: zone._id,
            location: { type: 'Point', coordinates: [lng, lat], latitude: lat, longitude: lng },
        });
        seed.a = await mkSeller('Seller A', 22.721, 75.861);
        seed.b = await mkSeller('Seller B', 22.725, 75.865);
        const mkItem = (seller, name, price) => FoodItem.create({
            restaurantId: seller._id, name, price, stockQty: 50, isAvailable: true, approvalStatus: 'approved', foodType: 'Veg',
        });
        seed.itemA = await mkItem(seed.a, 'Milk', 300);
        seed.itemB = await mkItem(seed.b, 'Bread', 100);
        await FoodFeeSettings.create({
            platformFee: 10, deliveryFee: 20, deliveryFeeRanges: [], gstRate: 0, deliveryFeeGstRate: 0, isActive: true,
        });
        await FoodOffer.create({
            couponCode: 'SAVE40', discountType: 'flat-price', discountValue: 40, status: 'active', restaurantScope: 'all',
        });
        await FoodOffer.create({
            couponCode: 'ONLYB', discountType: 'flat-price', discountValue: 30, status: 'active',
            restaurantScope: 'selected', restaurantIds: [seed.b._id],
        });
        await FoodBusinessSettings.create({ companyName: 'Ongo', email: 'a@b.c', maxSellersPerOrder: 2 });
    });
});

after(async () => {
    await mongoose.disconnect();
    await server?.stop();
});

const groups = () => [
    { restaurantId: String(seed.a._id), items: [{ itemId: String(seed.itemA._id), name: 'Milk', price: 300, quantity: 1 }] },
    { restaurantId: String(seed.b._id), items: [{ itemId: String(seed.itemB._id), name: 'Bread', price: 100, quantity: 1 }] },
];

const price = (extra = {}) => q(() => svc.calculateMultiOrderPricing(
    String(USER), { groups: groups(), deliveryAddress: address, ...extra }, { skipAvailabilityCheck: true }));

test('two sellers: delivery per seller, platform fee once, totals add up', async () => {
    const r = await price();
    assert.equal(r.groups.length, 2);
    assert.equal(r.pricing.subtotal, 400);
    assert.equal(r.pricing.platformFee, 10, 'platform fee charged once');
    assert.equal(r.pricing.deliveryFee, r.groups[0].pricing.deliveryFee + r.groups[1].pricing.deliveryFee);
    assert.ok(r.groups.every((g) => g.pricing.deliveryFee > 0), 'each seller has its own delivery fee');
    // platform fee split by item value 300:100
    assert.equal(r.groups[0].pricing.platformFee, 7.5);
    assert.equal(r.groups[1].pricing.platformFee, 2.5);
    const sum = r.groups.reduce((s, g) => s + g.pricing.total, 0);
    assert.equal(Math.round(sum * 100), Math.round(r.pricing.total * 100), 'checkout total is the sum of the orders');
    for (const g of r.groups) {
        const p = g.pricing;
        const expected = p.subtotal + p.packagingFee + p.deliveryFee + p.deliveryFeeGst + p.platformFee + p.tax - p.discount + p.deliveryTip + (p.quickDeliveryFee || 0);
        assert.equal(Math.round(p.total * 100), Math.round(expected * 100), `order total adds up for ${g.restaurantName}`);
    }
});

test('a coupon applies once and is split by item value; one order carries it', async () => {
    const r = await price({ couponCode: 'SAVE40' });
    assert.equal(r.pricing.discount, 40);
    assert.equal(r.pricing.appliedCoupon.code, 'SAVE40');
    assert.equal(r.groups[0].pricing.discount, 30);
    assert.equal(r.groups[1].pricing.discount, 10);
    const carriers = r.groups.filter((g) => g.pricing.couponCode);
    assert.equal(carriers.length, 1, 'coupon usage counted on one order only');
    assert.equal(carriers[0].restaurantId, String(seed.a._id));
});

test("a coupon for one seller discounts only that seller's order", async () => {
    const r = await price({ couponCode: 'ONLYB' });
    assert.equal(r.pricing.discount, 30);
    assert.equal(r.groups[0].pricing.discount, 0);
    assert.equal(r.groups[1].pricing.discount, 30);
    assert.equal(r.groups[1].pricing.couponCode, 'ONLYB');
});

test('the tip is split evenly between the riders', async () => {
    const r = await price({ deliveryTip: 25 });
    assert.equal(r.pricing.deliveryTip, 25);
    const tips = r.groups.map((g) => g.pricing.deliveryTip).sort();
    assert.deepEqual(tips, [12.5, 12.5]);
});

test('more sellers than the admin allows is refused', async () => {
    await q(() => FoodBusinessSettings.updateOne({}, { $set: { maxSellersPerOrder: 1 } }));
    await assert.rejects(price(), /one seller at a time/);
    await q(() => FoodBusinessSettings.updateOne({}, { $set: { maxSellersPerOrder: 2 } }));
});

test('cash checkout places one order per seller under one checkout id', async () => {
    const r = await q(() => svc.createMultiOrder(String(USER), {
        groups: groups(), address, paymentMethod: 'cash', couponCode: 'SAVE40', deliveryTip: 20,
    }));
    assert.equal(r.orders.length, 2);
    assert.ok(r.checkoutGroupId?.startsWith('CHK-'));
    const saved = await q(() => FoodOrder.find({ checkoutGroupId: r.checkoutGroupId }).lean());
    assert.equal(saved.length, 2);
    assert.deepEqual(saved.map((o) => String(o.restaurantId)).sort(), [String(seed.a._id), String(seed.b._id)].sort());
    assert.ok(saved.every((o) => o.payment.method === 'cash'));
    const total = saved.reduce((s, o) => s + o.pricing.total, 0);
    assert.equal(Math.round(total * 100), Math.round(r.pricing.total * 100));
    assert.equal(saved.reduce((s, o) => s + o.pricing.discount, 0), 40);
    assert.equal(saved.reduce((s, o) => s + o.pricing.deliveryTip, 0), 20);
    // stock came off both sellers' shelves
    const milk = await q(() => FoodItem.findById(seed.itemA._id).lean());
    const bread = await q(() => FoodItem.findById(seed.itemB._id).lean());
    assert.equal(milk.stockQty, 49);
    assert.equal(bread.stockQty, 49);
});

test("if one seller's order cannot be placed, none is left behind", async () => {
    await q(() => FoodItem.updateOne({ _id: seed.itemB._id }, { $set: { stockQty: 0 } }));
    const before = await q(() => FoodOrder.countDocuments({}));
    await assert.rejects(q(() => svc.createMultiOrder(String(USER), { groups: groups(), address, paymentMethod: 'cash' })));
    const live = await q(() => FoodOrder.countDocuments({ orderStatus: { $nin: ['cancelled_by_admin'] } }));
    assert.equal(live, before, 'no extra live order');
    const milk = await q(() => FoodItem.findById(seed.itemA._id).lean());
    assert.equal(milk.stockQty, 49, "the first seller's stock was put back");
    await q(() => FoodItem.updateOne({ _id: seed.itemB._id }, { $set: { stockQty: 50 } }));
});
