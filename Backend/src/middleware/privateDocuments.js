import { findPrivateRefs, privatePathOf, rewritePrivateRefs } from '../services/privateDocuments.js';
import { FoodRestaurant } from '../modules/food/restaurant/models/restaurant.model.js';
import { FoodDeliveryPartner } from '../modules/food/delivery/models/deliveryPartner.model.js';
import { logger } from '../utils/logger.js';

// Only real document fields count as proof of ownership. A public field such as
// profileImage is free text to its owner, so it must never unlock a document.
const OWNERS = {
    RESTAURANT: {
        model: FoodRestaurant,
        fields: ['panImage', 'gstImage', 'fssaiImage']
    },
    DELIVERY_PARTNER: {
        model: FoodDeliveryPartner,
        fields: ['aadharPhoto', 'panPhoto', 'drivingLicensePhoto', 'customDocuments']
    }
};

const ownDocuments = async ({ role, userId } = {}) => {
    const owner = OWNERS[role];
    if (!owner || !userId) return new Set();
    const account = await owner.model.findById(userId).select(owner.fields.join(' ')).lean();
    const values = owner.fields.flatMap((field) => {
        const value = account?.[field];
        return value && typeof value === 'object' ? Object.values(value) : [value];
    });
    return new Set(values.map(privatePathOf).filter(Boolean));
};

/**
 * Last stop for every JSON reply. Admins get working links to any document,
 * restaurants and riders only to their own, everyone else none. Sitting here
 * rather than in each serializer means an endpoint nobody thought about
 * withholds documents instead of leaking them.
 *
 * Runs beneath the response cache, which therefore stores plain references and
 * never a signed link.
 */
export const protectPrivateDocuments = (req, res, next) => {
    const sendJson = res.json.bind(res);

    res.json = (body) => {
        const text = JSON.stringify(body);
        if (!text || !text.includes('/uploads/') || findPrivateRefs(text).size === 0) return sendJson(body);

        const viewer = res.locals.documentOwner || req.user;
        const reply = (mayOpen) => {
            // The reply now holds links meant for one person.
            res.setHeader('Cache-Control', 'private, no-store');
            res.type('json').send(rewritePrivateRefs(text, mayOpen));
        };

        if (viewer?.role === 'ADMIN') {
            reply(() => true);
        } else {
            ownDocuments(viewer)
                .catch((error) => {
                    logger.error(`Could not check document ownership: ${error?.message || error}`);
                    return new Set();
                })
                .then((own) => reply((relative) => own.has(relative)))
                .catch((error) => {
                    logger.error(`Could not send reply with documents: ${error?.message || error}`);
                    if (!res.headersSent) res.status(500).end();
                });
        }
        return res;
    };

    next();
};
