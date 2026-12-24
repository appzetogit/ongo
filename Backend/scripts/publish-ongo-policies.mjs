import { writeFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { FoodPageContent } from '../src/modules/food/admin/models/pageContent.model.js';

const email = 'ongofood.essentials@gmail.com';
const mobile = '8730846227';
const contact = `Contact Sanju Mukhia, Ongo support and privacy contact, at ${email} or +91 87308 46227.`;
const labels = {
    ALL: 'customers, riders, restaurants and sellers',
    USER: 'customers',
    DELIVERY: 'delivery partners (riders)',
    RESTAURANT: 'restaurants and sellers'
};
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const html = (sections) => sections.map(([heading, ...paragraphs]) =>
    (heading ? `<h2>${escape(heading)}</h2>` : '') + paragraphs.map((text) => `<p>${escape(text)}</p>`).join('')
).join('');

const rolePrivacy = {
    USER: ['Customers', 'We collect account details such as name, mobile number, email and optional profile photo. We process saved addresses, delivery instructions and map coordinates supplied by you or provided through device location when you give permission. We also process cart, order and purchase history, payment status and references, wallet activity, reviews, support messages and uploads. We use this information to check availability, fulfill orders, take payments, resolve issues and show your order history.'],
    DELIVERY: ['Delivery partners', 'We process contact and address information, a profile photo, vehicle information, onboarding answers and documents you provide, such as a driving licence, PAN and Aadhaar information where requested. We process bank or UPI payout details, earnings, cash collections, trip history, ratings and support or safety reports. When you go online or carry out a delivery, the app may send precise location and timestamps, including while it is in the background if that permission is enabled. We use rider location for dispatch, routing, delivery progress and safety. Manage location permissions in device settings or go offline when you finish working.'],
    RESTAURANT: ['Restaurants and sellers', 'We process business and proprietor contact information, outlet addresses and map locations, business hours, tax and food licence information such as PAN, GST or FSSAI details, onboarding photos and documents, payout account details, listings, order history, settlements, ratings and support messages. We use these details to verify and publish eligible businesses, operate their catalogues, fulfill orders, make settlements and handle support. Customers can see published storefront information such as listings, hours, outlet details and ratings.']
};

const roleTerms = {
    USER: ['Ordering as a customer', 'Review your address, selected items, prices, fees and payment method before confirming. Availability and delivery estimates may change. Use order help promptly for a missing, incorrect, damaged or unsafe item. Cancellation eligibility depends on the displayed order stage. If a refund is due, its method and timing depend on how the order was paid and processed. Statutory consumer rights apply.'],
    DELIVERY: ['Delivering as a rider', 'Keep onboarding, vehicle and payout details current. Use customer addresses and contact information only to complete the assigned delivery or resolve a delivery issue through Ongo. Follow applicable traffic and safety rules. Report delivery problems promptly and reconcile any cash collected under the terms shown in your rider account or agreement.'],
    RESTAURANT: ['Selling on Ongo', 'Keep listings, prices, stock, hours, business information and licences accurate. Fulfill accepted orders safely and comply with applicable food safety, product, tax and consumer obligations. Use customer data only for the order and its support. Fees, payout schedules and deductions follow the applicable partner agreement and settlement information.']
};

const roleSupport = {
    USER: ['Order and payment help', 'Open the order in the Ongo app and use its help option, or email us with the order number and a short description. Include what went wrong if an item was missing, incorrect, damaged or unsafe.'],
    DELIVERY: ['Rider support', 'Use the rider app support ticket flow or contact us about onboarding, an assignment, cash reconciliation, wallet balance or a payout. Include the trip or payout reference when available. For an immediate threat or medical emergency, contact local emergency services first.'],
    RESTAURANT: ['Restaurant and seller support', 'Use partner support or contact us about verification, catalogues, orders, commissions, settlements or withdrawals. Include the outlet name and the relevant order or payout reference.']
};

function selectRoles(sections, module) {
    return module === 'ALL' ? Object.values(sections) : [sections[module]];
}

function makePages(vertical, module) {
    const name = vertical === 'food' ? 'Ongo Food' : 'Ongo Mart';
    const base = vertical === 'food' ? 'https://ongofood.in/pages' : 'https://ongofood.in/mart/pages';
    const deletion = ['Request deletion of your account and data',
        `Email ${email} with the subject “Ongo account deletion”. Include the Ongo app you use, whether you are a customer, rider, restaurant or seller, and the mobile number or email registered to your account. You can make this request without signing in or reinstalling the app.`,
        'Support will verify ownership, confirm the scope of your request, and tell you the expected processing time and which records need to be kept. If you have an active order or unsettled payout, support will explain how it will be resolved. You can also use the account deletion option in your app where available. Never email an OTP, password, identity document or full payment information.'];
    const retention = ['Retention and deletion',
        'We keep account and operational information for the time needed to provide the service and resolve open orders, payments and disputes. Verified deletion requests cover your account and associated account data. Limited order, tax, settlement, dispute, security and fraud prevention records may be retained for the time required by applicable obligations or to resolve the issue. We restrict retained records to those purposes and remove or de-identify them when they are no longer needed.',
        `To request deletion, visit ${base}/support or email us using the instructions below.`];

    return {
        privacy: [
            ['About this policy', `This Privacy Policy covers ${name} and the Ongo apps and website used by ${labels[module]}. Effective 11 December 2026.`],
            ...selectRoles(rolePrivacy, module),
            ['Device information and permissions', 'We process login and session information, push notification tokens, and technical information such as IP addresses and service error logs. Location supports serviceability and delivery. Camera and photo access allow you to provide documents, profile images or support attachments where the feature is available. Push notifications provide order, assignment, account and support updates. You can manage these permissions in device settings.'],
            ['Who receives information', 'We share the information needed to fulfill an order with participating restaurants, sellers and assigned riders. This can include order items, pickup and delivery details, and contact instructions. Customers can see delivery progress and rider information needed for their delivery. We use hosting and storage providers, payment processors such as Razorpay, SMS and communication providers, Firebase Cloud Messaging for notifications, and map providers for address and routing functions. We may disclose records to authorities when required by law.'],
            ['Security', 'Our public services use HTTPS. We use authenticated accounts and role-based access to limit access to account information and operational tools.'],
            retention, deletion,
            ['Privacy questions and requests', `${contact} You can also ask to access or correct your information.`]
        ],
        terms: [
            ['About these terms', `These Terms and Conditions apply to ${name} and the Ongo platform for ${labels[module]}. Effective 11 December 2026.`],
            ['Accounts and acceptable use', 'Use accurate account information, keep sign-in codes private and report suspected misuse. Use Ongo lawfully. Do not impersonate other users, abuse offers, interfere with service, or misuse information provided for an order or delivery.'],
            ...selectRoles(roleTerms, module),
            ['Availability and charges', 'Local service coverage, inventory, timing and available payment methods can vary. Review the final price and applicable fees before you confirm a transaction. Support can investigate payment issues using the order or payment reference.'],
            ['Privacy and support', `Ongo explains its handling of personal information in its Privacy Policy at ${base}/privacy. ${contact}`]
        ],
        support: [deletion, ['Contact Ongo', contact], ...selectRoles(roleSupport, module)],
        ...(module === 'ALL' ? {
            contact: [['Contact Ongo', contact], ['Order, rider or seller help', `See ${base}/support for help with orders, payouts, onboarding and account deletion.`]],
            refund: [['Refunds', 'If you have a duplicate charge, an eligible cancellation or an issue with an order, use order help or contact support with your order and payment references. We review the transaction and communicate the applicable refund method and status. Once a standard online refund is initiated, it normally takes 3–5 working days to appear, subject to the payment provider or bank.'], ['Refund support', contact]],
            shipping: [['Local delivery', 'Ongo delivers to supported addresses. Serviceability, fees and estimated delivery times are shown in the app and can vary by address, outlet, stock and rider availability. Check your map pin, address and contact details before ordering. Track the order in the app and use order help if it is late or marked delivered before you receive it.'], ['Delivery support', contact]],
            cancellation: [['Cancelling an order', 'Open the order and use its cancellation option while available. If the option is unavailable, contact support with your order reference. Eligibility and any refund depend on the order status and payment method. Orders may also be cancelled when an outlet cannot fulfill them or delivery is unavailable. Your order status and refund updates will appear in the app where available.'], ['Cancellation support', contact]]
        } : {})
    };
}

const titles = {
    privacy: 'Privacy Policy', terms: 'Terms and Conditions', support: 'Help and Support',
    contact: 'Contact Us', refund: 'Refund Policy', shipping: 'Delivery Policy', cancellation: 'Cancellation Policy'
};
const records = ['food', 'quick'].flatMap((vertical) => Object.keys(labels).flatMap((module) =>
    Object.entries(makePages(vertical, module)).map(([key, sections]) => ({
        filter: { vertical, key, module },
        legal: { title: titles[key], content: html(sections), email, mobile }
    }))
));

const backupPath = process.argv[3];
if (process.argv[2] !== '--publish') {
    for (const { filter, legal } of records) console.log(filter.vertical, filter.module, filter.key, legal.content.length);
} else {
    if (!backupPath || !config.mongodbUri) throw new Error('A new backup path and MongoDB configuration are required');
    await mongoose.connect(config.mongodbUri, { autoIndex: false, autoCreate: false });
    try {
        const collection = FoodPageContent.collection;
        const indexes = await collection.indexes();
        if (indexes.some(({ unique, key }) => unique && Object.keys(key).sort().join(',') === 'key,module')) {
            throw new Error('Legacy CMS uniqueness index prevents publishing both verticals');
        }
        const previous = await collection.find({ $or: records.map(({ filter }) => filter) }).toArray();
        await writeFile(backupPath, JSON.stringify({ filters: records.map(({ filter }) => filter), previous }, null, 2), {
            flag: 'wx', mode: 0o600
        });
        const now = new Date();
        const result = await collection.bulkWrite(records.map(({ filter, legal }) => ({
            updateOne: {
                filter,
                update: { $set: { legal, updatedAt: now }, $setOnInsert: { createdAt: now, updatedBy: null, updatedByRole: 'ADMIN' } },
                upsert: true
            }
        })));
        console.log(`Published ${result.matchedCount + result.upsertedCount} CMS records. Backup saved to ${backupPath}.`);
    } finally {
        await mongoose.disconnect();
    }
}
