import { writeFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { FoodPageContent } from '../src/modules/food/admin/models/pageContent.model.js';

const backupPath = process.argv[2];
if (!backupPath || !config.mongodbUri) throw new Error('A new backup path and MongoDB configuration are required');

const headings = ['Restaurants', 'Delivery partners (riders)', 'Quick-commerce sellers (Ongo Mart)', 'Customers'];
const sections = {
    privacy: [
        'We process restaurant and proprietor contact details, business and pickup addresses, map locations, operating hours, menu listings, order history, ratings and support messages. Onboarding and settlements can involve documents such as PAN, GST or FSSAI records and bank or UPI details. We use this information to verify the business, show its storefront, route food orders and reconcile payments. Customers see published menus, hours, outlet details and ratings. Assigned riders receive the pickup and order information they need.',
        'We process your contact details, profile photo, vehicle information, onboarding answers and documents you submit, which may include a driving licence, PAN and Aadhaar information where requested. We also process trip history, ratings, support or safety reports, earnings, cash collections and bank or UPI payout details. When you are online or handling a delivery, the app may send precise location and timestamps, including in the background when that permission is enabled. Location supports dispatch, navigation, delivery progress and safety. Customers may see delivery progress and rider information for their order. You can go offline after your shift and manage location in device settings.',
        'Ongo Mart processes store and proprietor contact details, store and dispatch locations, operating hours, catalogue, prices, stock, order and return records, complaints and settlement information. We use onboarding documents such as tax or food licence records where applicable, plus bank or UPI details, to verify the store and manage payouts. Customers see published products, pricing and store information. Assigned riders receive pickup and routing details needed for the order.',
        'For Ongo Food and Ongo Mart we process registration details such as name, phone number and email, along with optional profile photos, saved addresses, delivery instructions and map coordinates you provide or give the app permission to use. We process cart and purchase history, payment references and status, wallet activity, reviews, support messages and attachments to fulfill orders and resolve problems. Restaurants, stores and assigned riders receive the order and delivery details they need for fulfillment.'
    ],
    terms: [
        'Keep menu descriptions, prices, opening hours, item availability and food licences current. Prepare accepted orders safely, follow applicable food labelling and allergen obligations, package them for transport and hand them to the assigned rider. Use customer details for fulfillment and support. Fees, commissions and payouts follow your applicable partner agreement and account information.',
        'Keep vehicle, licence, identity and payout details current. Follow traffic and safety rules, use the app to report pickup and delivery status, and safeguard the goods in your care. Follow the in-app process for failed deliveries, cancellations and cash reconciliation. Use customer contact or address details for the assigned order and its support. Earnings and adjustments follow your applicable rider agreement and in-app records.',
        'Maintain accurate product descriptions, prices and stock. Follow applicable requirements on product safety, labelling and expiry, and pack accepted orders to protect the goods in transit. Raise shortages or product issues through the order flow. Where a substitution is available, follow the order instructions and the customer’s agreed choice. Fees, adjustments and settlements follow the applicable partner agreement and account information.',
        'Review items, address, fees and payment method before placing an order. Availability and delivery estimates may change. Use order help promptly if an item is missing, incorrect, damaged or unsafe. Cancellation and refund eligibility depend on the order status and circumstances. Applicable consumer rights continue to apply.'
    ],
    support: [
        'For restaurant verification, menus, accepted orders, commission or payout issues, use partner support or email Ongo. Include the restaurant name, outlet and relevant order or settlement reference.',
        'For rider onboarding, pickup or drop-off problems, wallet, cash reconciliation or payouts, use the rider app support ticket flow or contact Ongo. Include the trip, order or payout reference. For an immediate threat or medical emergency, contact local emergency services first.',
        'For Ongo Mart seller onboarding, catalogue or inventory issues, damaged goods, cancellations, returns or store settlements, use partner support or contact Ongo. Include the store name and the relevant SKU, order or settlement reference.',
        'Open your Ongo Food or Ongo Mart order and use its help option, or email Ongo with the order number and a short description. State which items were missing, incorrect, damaged or unsafe, or describe the payment or delivery issue.'
    ],
    refund: [
        'If a food order issue affects your settlement, report the affected items and order reference through partner support.',
        'Use rider support for an earnings or cash adjustment linked to a refunded order. Include the trip or order reference.',
        'Report an order refund, missing item or return affecting your store settlement through partner support with the order and item reference.',
        'Use order help for an eligible refund and keep the order and payment references so support can locate the transaction.'
    ],
    shipping: [
        'Keep the pickup address and hours current, mark the order ready when packed and hand it to the assigned rider.',
        'Confirm pickup and delivery in the app and report an unreachable customer, address mismatch or delivery problem through the assigned order.',
        'Check availability, pack goods to prevent damage and follow handling instructions for items requiring special care.',
        'Confirm the service address and track delivery in the app. Use order help if a delivery is late, incomplete or marked delivered before it arrives.'
    ],
    cancellation: [
        'Report an unavailable item or an order you cannot fulfill through the partner order flow as soon as possible.',
        'Report a pickup or delivery problem through the assigned order. Follow the in-app instructions for any goods or cash already in your care.',
        'Use the partner order flow to report a stock shortage or cancellation. Include details of the affected items so support can resolve any payment or settlement issues.',
        'Use the order cancellation option when it is available. If it is unavailable, contact support with the order reference for help.'
    ]
};

const replacedHeadings = {
    privacy: ['Customers', 'Delivery partners', 'Restaurants and sellers'],
    terms: ['Ordering as a customer', 'Delivering as a rider', 'Selling on Ongo'],
    support: ['Order and payment help', 'Rider support', 'Restaurant and seller support']
};
const supportHeadings = { refund: 'Refund support', shipping: 'Delivery support', cancellation: 'Cancellation support' };
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function withRoleSections(key, content) {
    const additions = headings.map((heading, index) => `<h2>${escape(heading)}</h2><p>${escape(sections[key][index])}</p>`).join('');
    if (content.includes(additions)) return content;

    if (replacedHeadings[key]) {
        for (const [index, heading] of replacedHeadings[key].entries()) {
            const section = new RegExp(`<h2>${heading}</h2><p>[^<]*</p>`);
            if (!section.test(content)) throw new Error(`Review the existing ${key} section ${heading} before updating it`);
            content = content.replace(section, index === 0 ? additions : '');
        }
        return content;
    }

    const marker = `<h2>${supportHeadings[key]}</h2>`;
    if (!content.includes(marker)) throw new Error(`Review the existing ${key} page before updating it`);
    return content.replace(marker, additions + marker);
}

await mongoose.connect(config.mongodbUri, { autoIndex: false, autoCreate: false });
try {
    const collection = FoodPageContent.collection;
    const keys = Object.keys(sections);
    const previous = await collection.find({ vertical: 'food', module: 'ALL', key: { $in: keys } }).toArray();
    if (previous.length !== keys.length) throw new Error('Shared policy records are missing');
    const operations = previous.map(({ _id, key, legal }) => ({ updateOne: {
        filter: { _id, 'legal.content': legal.content },
        update: { $set: { 'legal.content': withRoleSections(key, legal.content), updatedAt: new Date() } }
    } }));
    await writeFile(backupPath, JSON.stringify(previous, null, 2), { flag: 'wx', mode: 0o600 });
    const result = await collection.bulkWrite(operations);
    if (result.matchedCount !== operations.length) throw new Error('A policy was edited while the update ran');
    console.log(`Added four role sections to ${result.matchedCount} shared pages. Backup saved to ${backupPath}.`);
} finally {
    await mongoose.disconnect();
}
