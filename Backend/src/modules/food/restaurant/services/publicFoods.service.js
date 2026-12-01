import mongoose from 'mongoose';
import { FoodItem } from '../../admin/models/food.model.js';
import { FoodCategory } from '../../admin/models/category.model.js';
import { FoodRestaurant } from '../models/restaurant.model.js';
import { getFoodDisplayOtherPrice, getFoodDisplayPrice, serializeFoodVariants } from '../../admin/services/foodVariant.service.js';
import { restoreExpiredFoodAvailability } from './foodAvailability.service.js';
import { isValidZoneId } from '../../shared/zoneServiceability.js';
import { attachComboDetails } from '../../shared/combo.util.js';

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildCategoryKeywords = (categorySlug) => {
    const raw = String(categorySlug || '').trim().toLowerCase();
    if (!raw || raw === 'all') return [];

    const normalized = raw.replace(/&/g, ' and ').replace(/-/g, ' ').trim();
    const words = normalized.split(/\s+/).filter(Boolean);
    return [...new Set([raw, normalized, ...words])];
};

const isSwitch99Price = (price) => String(price ?? '').includes('99');

/**
 * Category ids for a `category` param that names a real category, plus its
 * children; null when it does not (so the caller keeps keyword matching).
 * A `subCategory` that names one of those children narrows to it alone.
 * FoodCategory is vertical-scoped, so Food and Mart names never collide.
 */
const resolveCategoryIds = async (raw, subRaw) => {
    if (!raw || raw.toLowerCase() === 'all') return null;
    const byId = mongoose.Types.ObjectId.isValid(raw) && String(new mongoose.Types.ObjectId(raw)) === raw;
    const root = await FoodCategory.findOne(
        byId ? { _id: raw } : { name: { $regex: `^${escapeRegex(raw)}$`, $options: 'i' } }
    ).select('_id').lean();
    if (!root) return null;

    const children = await FoodCategory.find({ parentId: root._id }).select('_id name').lean();
    if (subRaw) {
        const sub = children.find((c) => c.name.toLowerCase() === subRaw.toLowerCase());
        if (sub) return [sub._id];
    }
    return [root._id, ...children.map((c) => c._id)];
};

export async function listPublicFoods(query = {}) {
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || 500, 1), 1000);
    const zoneIdRaw = String(query.zoneId || '').trim();
    const categorySlug = String(query.categorySlug || query.category || '').trim().toLowerCase();
    const promo = String(query.promo || query.promoSlug || '').trim().toLowerCase();
    const isSwitch99Promo = promo === 'switch99' || promo === 'under-250' || promo === 'under250';

    const restaurantSelect = '_id restaurantName slug zoneId profileImage rating totalRatings ratingCount estimatedDeliveryTime estimatedDeliveryTimeMinutes location coverImages menuImages isActive isAcceptingOrders outletTimings openDays deliveryTimings openingTime closingTime';
    const restaurantFilter = { status: 'approved' };
    const hasZoneFilter = isValidZoneId(zoneIdRaw);
    if (hasZoneFilter) {
        restaurantFilter.zoneId = new mongoose.Types.ObjectId(zoneIdRaw);
    }

    let restaurants = await FoodRestaurant.find(restaurantFilter).select(restaurantSelect).lean();

    if (!restaurants.length && hasZoneFilter) {
        // Zone-scoped query came up empty — most likely because these
        // restaurants haven't been assigned a zone yet, not because there's
        // genuinely nothing to show. Fall back to the unscoped catalogue.
        delete restaurantFilter.zoneId;
        restaurants = await FoodRestaurant.find(restaurantFilter).select(restaurantSelect).lean();
    }

    if (!restaurants.length) {
        return { foods: [], total: 0 };
    }

    const restaurantMap = new Map(
        restaurants.map((restaurant) => [String(restaurant._id), restaurant])
    );
    const restaurantIds = restaurants.map((restaurant) => restaurant._id);

    await restoreExpiredFoodAvailability({ restaurantId: { $in: restaurantIds } });

    const foodFilter = {
        restaurantId: { $in: restaurantIds },
        approvalStatus: 'approved',
        isAvailable: { $ne: false }
    };

    // A real category (by id, or by its exact name) filters on categoryId, its
    // subcategories included. Mart sends ids and names, and the keyword match
    // below split "Dairy & Eggs" into dairy/and/eggs and found nothing by id at
    // all. Free-text slugs ('biryani') still fall through to keywords.
    const categoryIds = await resolveCategoryIds(
        String(query.categorySlug || query.category || '').trim(),
        String(query.subCategory || '').trim()
    );
    const keywords = categoryIds ? [] : buildCategoryKeywords(categorySlug);
    if (categoryIds) {
        foodFilter.categoryId = { $in: categoryIds };
    }

    const search = String(query.search || query.q || '').trim().slice(0, 80);
    if (search) {
        const rx = { $regex: escapeRegex(search), $options: 'i' };
        foodFilter.$and = [{ $or: [{ name: rx }, { brand: rx }, { categoryName: rx }] }];
    }

    if (keywords.length > 0) {
        foodFilter.$or = keywords.flatMap((keyword) => {
            const rx = escapeRegex(keyword);
            return [
                { name: { $regex: rx, $options: 'i' } },
                { categoryName: { $regex: rx, $options: 'i' } }
            ];
        });
    }

    const list = await attachComboDetails(
        await FoodItem.find(foodFilter)
            .sort({ createdAt: -1 })
            .limit(isSwitch99Promo ? Math.max(limit, 2000) : limit)
            .lean()
    );

    const foods = list
        .map((food) => {
        const restaurant = restaurantMap.get(String(food.restaurantId));
        const price = getFoodDisplayPrice(food);
        return {
            id: food._id,
            _id: food._id,
            restaurantId: food.restaurantId,
            restaurantName: restaurant?.restaurantName || 'Unknown Restaurant',
            categoryId: food.categoryId || null,
            categoryName: food.categoryName || '',
            category: food.categoryName || '',
            name: food.name,
            description: food.description || '',
            price,
            otherPrice: getFoodDisplayOtherPrice(food),
            // Both keys, exactly as the restaurant-menu payload sends them.
            //
            // These were missing entirely, so a dish with sizes arrived here
            // looking like a plain one. The app added it to the cart with no
            // variant and had nothing to render a size picker from, while
            // checkout — which reads the dish from the database — correctly
            // refused with "please select a size". The customer was left with an
            // error and no control that could clear it.
            variants: serializeFoodVariants(food.variants),
            variations: serializeFoodVariants(food.variants),
            image: food.image || '',
            // Falls back to the single image so a dish saved before galleries
            // existed still returns a one-entry list — the app can then always
            // read `images` without special-casing the old shape.
            images: Array.isArray(food.images) && food.images.length
                ? food.images
                : (food.image ? [food.image] : []),
            foodType: food.foodType || 'Non-Veg',
            isAvailable: food.isAvailable !== false,
            isCombo: food.isCombo === true,
            ...(food.isCombo ? { comboItems: food.comboItems } : {}),
            preparationTime: food.preparationTime || '',
            approvalStatus: food.approvalStatus || 'approved',
            // Grocery fields: Mart shows MRP strike-through, brand and pack size,
            // and ranks its home rows by rating and recency.
            mrp: food.mrp ?? null,
            brand: food.brand || '',
            packSize: food.packSize || '',
            rating: food.rating ?? null,
            totalRatings: food.totalRatings ?? 0,
            createdAt: food.createdAt || null
        };
    })
        .filter((food) => {
            if (food.isAvailable === false) return false;
            if (isSwitch99Promo) return isSwitch99Price(food.price);
            return true;
        })
        .slice(0, limit);

    return { foods, total: foods.length };
}
