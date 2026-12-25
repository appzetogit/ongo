import { writeFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { FoodPageContent } from '../src/modules/food/admin/models/pageContent.model.js';

/**
 * The public policy pages: https://ongofood.in/pages/privacy and friends.
 *
 * Every statement here describes what the code does. If you start collecting
 * something new, add a provider, or change the cancellation window or what
 * account deletion removes, change this text (and the store data forms) too.
 *
 * One shared Food/ALL record per page is what the website and all apps show.
 * A paragraph is a string; an array is a bullet list.
 */
const effective = '25 December 2026';
const email = 'ongofood.essentials@gmail.com';
const mobile = '8730846227';
const site = 'https://ongofood.in/pages';
const contact = `Contact Sanju Mukhia, Ongo support and privacy contact, at ${email} or +91\u00a087308\u00a046227.`;
const apps = 'Ongo Food and Ongo Mart (for customers), Ongo Partner (for restaurants and stores), Ongo Delivery (for riders) and the website ongofood.in';

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const inline = (text) => escape(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/https:\/\/ongofood\.in\/pages\/[a-z-]+/g, (url) => `<a href="${url}">${url}</a>`)
    .replaceAll(email, `<a href="mailto:${email}">${email}</a>`);
const block = (part) => Array.isArray(part)
    ? `<ul>${part.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`
    : `<p>${inline(part)}</p>`;
const html = (sections) => sections.map(([heading, ...parts]) => `<h2>${escape(heading)}</h2>${parts.map(block).join('')}`).join('');

const deletion = ['How to delete your account and data',
    [
        '**In the app:** customers open Profile and choose Delete Account. Partners and riders use the delete account option in their app where it is shown, or email us.',
        `**By email, without signing in or installing the app:** write to ${email} with the subject “Ongo account deletion”. Tell us which Ongo app you use and the mobile number registered to your account. We reply to confirm that the account is yours before deleting it.`
    ],
    'We complete verified email requests within 30 days and tell you when it is done. If you have an active order, unsettled payout or cash to hand in, we settle that with you first. Use or ask about any wallet balance before you delete your account, because the wallet is removed with it.',
    'Never email us an OTP, a password, an identity document or full card or bank details.'];

const pages = {
    privacy: ['Privacy Policy', [
        ['About this policy', `This Privacy Policy explains how Ongo (“Ongo”, “we”, “us”) collects, uses, shares and protects personal information in ${apps}. Effective ${effective}.`, contact],
        ['Information we collect from customers', [
            '**Account details:** mobile number, name and, if you add them, email address, profile photo, date of birth, anniversary and gender.',
            '**Delivery details:** saved addresses, the phone number for an address, delivery instructions and map position.',
            '**Location:** your device location, when you allow it, to find outlets that deliver to you and to set your address.',
            '**Orders and payments:** cart, favourites, order history, coupons, wallet activity, refunds, payment method, and payment status and reference. We do not store full card numbers, card PINs or UPI PINs.',
            '**What you send us:** ratings, reviews, chat messages, support requests and safety reports.',
            '**Referrals:** your referral code and the accounts linked to it.'
        ]],
        ['Information we collect from restaurants and stores', [
            '**Business and owner details:** outlet name, owner name, phone numbers, email address, outlet address and map position, opening hours, menu or product list and photos.',
            '**Verification documents:** PAN, GST and FSSAI details and document images, where they apply.',
            '**Payout details:** bank account, UPI ID and UPI QR code, plus earnings, fees and withdrawals.',
            '**Activity:** orders, ratings, chat messages and support requests.'
        ]],
        ['Information we collect from riders', [
            '**Contact and vehicle details:** name, phone number, email address, address, profile photo, and vehicle type and number.',
            '**Verification documents:** driving licence, PAN and Aadhaar details and document images, and any other documents requested during registration.',
            '**Payout details:** bank account, UPI ID and UPI QR code, plus earnings, cash collected and withdrawals.',
            '**Precise location, including in the background:** while a rider is online or on a delivery, the Ongo Delivery app may collect location even when the app is closed or not in use, if the rider allows it. We use it to assign nearby orders, guide the delivery, show its progress to the customer and support safety. Riders can stop this by going offline, or in their device settings.',
            '**Activity:** deliveries, ratings, chat messages, and support and emergency requests.'
        ]],
        ['Information collected automatically', 'We process sign-in sessions, notification tokens, the type of device or app you use, IP address, and server and error logs. We use these to keep you signed in, deliver notifications, fix problems and prevent misuse. The website keeps sign-in details, your cart and preferences in your browser storage.'],
        ['App permissions', [
            '**Location:** to find outlets, set addresses and, for riders, run deliveries.',
            '**Camera and photos:** to add a profile photo, menu or product photos, or verification documents when you choose to.',
            '**Notifications:** for order, delivery, account and support updates.'
        ], 'You can refuse or turn off any permission in your device settings. Features that depend on it may then not work.'],
        ['How we use information', [
            'Create your account and sign you in with an OTP.',
            'Take, prepare, deliver and track orders.',
            'Process payments, refunds, wallet credits and payouts.',
            'Verify restaurants, stores and riders.',
            'Answer support requests and resolve disputes.',
            'Send service messages and, where you allow notifications, offers.',
            'Prevent fraud and misuse, and meet legal, tax and accounting duties.'
        ]],
        ['Who we share information with', [
            '**Restaurants and stores** receive the order and customer details they need to prepare your order.',
            '**Riders** receive the pickup and delivery address, contact details and instructions for their assigned order.',
            '**Customers** see the published details and ratings of an outlet, and the name, contact details and location of the rider delivering their order.',
            '**Service providers** who work for us: server hosting, SMS India Hub (OTP messages), Google Firebase (notifications and live updates), Google Maps and other map and address services such as OpenStreetMap and BigDataCloud (addresses and routes), and Razorpay (online payments, where offered). They receive only what their service needs.',
            '**Authorities,** when the law requires it, or to protect someone’s safety or legal rights.'
        ], 'We do not sell your personal information.'],
        ['Security', 'Information sent between our apps, website and servers is encrypted with HTTPS. Access to accounts and admin tools is limited by sign-in and role. Partner and rider verification documents are kept in private storage. No system is completely secure, so tell us straight away if you think your account has been misused.'],
        ['How long we keep information', [
            '**Account information:** while your account is open.',
            '**OTP codes:** they expire after 10 minutes and are then removed automatically.',
            '**In-app notifications:** removed automatically after 7 days.',
            '**Order, payment, refund, payout and tax records:** kept after an account is deleted, for as long as needed for accounting, legal duties, disputes and fraud prevention. These records can include the name, phone number and delivery address used for the order.'
        ], 'When we no longer need a record for these purposes, we delete it or remove the details that identify you.'],
        deletion,
        ['What is deleted', `Deleting a customer account in the app removes the profile, saved addresses and wallet straight away. Other linked information, such as favourites, cart, chats and support requests, is removed when you ask us by email. More details: ${site}/account-deletion`],
        ['Your choices and rights', 'You can view and correct most of your information in the app. You can also ask us for a copy of it, ask us to correct or delete it, withdraw a consent you gave, or make a complaint about how we handle it. Withdrawing consent does not affect what was done before, and some features may stop working.', contact],
        ['Children', 'Ongo is not meant for children under 18. A parent or guardian should place orders for them. If you believe a child has given us personal information, contact us and we will delete it.'],
        ['Changes to this policy', `We may update this policy when our service or the law changes. The current version and its effective date are always at ${site}/privacy. We will tell you in the app or by message about important changes.`]
    ]],
    terms: ['Terms and Conditions', [
        ['About these terms', `These Terms and Conditions apply when you use ${apps}. By creating an account, placing an order or offering goods or delivery services through Ongo, you agree to them. If you do not agree, please do not use Ongo. Effective ${effective}.`],
        ['What Ongo does', 'Ongo is a platform that connects customers with local restaurants and stores, and with riders who deliver their orders. Restaurants and stores prepare or supply the items and are responsible for their quality, safety, description, licences and legal compliance. Nothing in these terms removes responsibilities Ongo has under the law.'],
        ['Your account', [
            'You must be at least 18 years old to hold an account.',
            'Give accurate details and keep them up to date.',
            'Never share your OTP. Tell us quickly if someone else has used your account.',
            'You can delete your account at any time. See ' + site + '/account-deletion'
        ]],
        ['Orders and prices', [
            'Check the items, address, fees, taxes and total before you place an order.',
            'An order is confirmed only when the outlet accepts it. An outlet may decline an order, for example if an item is out of stock.',
            'Delivery times are estimates. Traffic, weather and demand can change them.',
            'If a price or item is shown incorrectly by mistake, we may cancel the order and return anything you paid.',
            'If you have a food allergy, contact the outlet before ordering.',
            'Please be available at the address and reachable by phone. If we cannot deliver because the address is wrong or nobody can be reached, a refund may be refused or reduced.'
        ]],
        ['Payments and wallet', 'You can pay with the methods shown at checkout, which may include cash on delivery, the Ongo wallet and online payment. Online payments are handled by a payment provider under its own terms. Wallet credit is for orders on Ongo and may include offers or credits with their own conditions.'],
        ['Cancellations and refunds', `You can cancel in the app within 90 seconds of placing an order, as long as it has not been packed. Full details: ${site}/cancellation and ${site}/refund`],
        ['Offers and referrals', 'Coupons, cashback and referral rewards have the conditions shown with them. We may withhold or reverse a reward that was gained through fake accounts, self-referral or other misuse.'],
        ['Restaurants and stores', [
            'Keep menus, products, prices, stock, opening hours and licences correct, including FSSAI and GST where they apply.',
            'Prepare and pack orders safely, and follow food safety, labelling, expiry and allergen rules.',
            'Use customer details only for the order and its support.',
            'Fees, commission and payouts follow your partner agreement and the details in your account.'
        ]],
        ['Riders', [
            'Keep your licence, vehicle, identity and payout details valid and correct.',
            'Follow traffic and safety laws, and handle orders with care.',
            'Use customer details only for the assigned delivery.',
            'Hand in collected cash as shown in the app. Earnings follow your rider agreement and in-app records.'
        ]],
        ['Fair use', 'Do not break the law, abuse or threaten anyone, place fake orders, impersonate others, post false or offensive content, copy or interfere with the service, or try to access accounts or data that are not yours. You can report abusive content or behaviour to Ongo support.'],
        ['Reviews, photos and messages', 'You keep ownership of what you post, and you allow Ongo to show it as part of the service. We may remove content that is unlawful, false, offensive or unrelated.'],
        ['Suspension and closure', 'We may limit or close an account that breaks these terms, is used for fraud or puts others at risk. Where we reasonably can, we will tell you why, and you can ask support to review the decision.'],
        ['Our responsibility', 'We work to keep Ongo available and accurate but cannot promise it will never be interrupted or contain mistakes. As far as the law allows, Ongo is not responsible for indirect losses or for events outside its reasonable control. Nothing in these terms limits rights you have under consumer law or any responsibility that cannot legally be limited.'],
        ['App stores', 'If you download an Ongo app from Apple’s App Store or Google Play, these terms are between you and Ongo, not Apple or Google. They are not responsible for the app, its content or its support. Your use must also follow the store’s own rules.'],
        ['Governing law and complaints', 'These terms are governed by the laws of India. Please contact us first so we can try to resolve a complaint. You keep the right to go to a consumer commission or court that has authority over the matter.'],
        ['Changes to these terms', `We may update these terms. The current version and its effective date are always at ${site}/terms. If a change is important, we will tell you in the app or by message.`],
        ['Privacy and contact', `Our Privacy Policy is at ${site}/privacy.`, contact]
    ]],
    refund: ['Refund Policy', [
        ['When you can get a refund', [
            'You cancelled a paid order within the time allowed.',
            'The outlet or Ongo cancelled your paid order.',
            'You were charged twice for one order.',
            'Items were missing, wrong, damaged or unsafe and our review confirms it.'
        ], `Effective ${effective}.`],
        ['How to ask', 'Open the order in the app and use its help option, or contact us with your order number. Do this as soon as you can and keep photos of the problem if possible. Cancelled orders that you already paid for are refunded without a separate request.'],
        ['How the money is returned', [
            '**Online payment:** to the original payment method. It normally takes 3–5 working days after we start the refund, depending on your bank.',
            '**Ongo wallet:** back to your Ongo wallet.',
            '**Cash on delivery:** if you had not paid yet, there is nothing to refund. If you paid cash and a refund is approved, support will tell you how it will be returned.'
        ]],
        ['Partners and riders', 'If a refund affects your settlement or earnings, contact support with the order number.'],
        ['Contact', contact]
    ]],
    shipping: ['Delivery Policy', [
        ['Where we deliver', `Ongo delivers from local restaurants and stores to addresses inside their delivery area. The app shows which outlets can deliver to you. Effective ${effective}.`],
        ['Delivery time and fees', 'The app shows the delivery fee before you order and an estimated time for your order. Weather, traffic, demand and preparation can change that time.'],
        ['Receiving your order', [
            'Check your map pin, address and phone number before ordering.',
            'Follow the order in the app and keep your phone reachable.',
            'Share a delivery code with the rider only when you receive the order.',
            'Check the order when it arrives and report any problem quickly.'
        ]],
        ['If something goes wrong', 'If an order is late, incomplete or marked delivered before you received it, use the help option on the order or contact us with the order number.'],
        ['Contact', contact]
    ]],
    cancellation: ['Cancellation Policy', [
        ['Cancelling your order', `You can cancel in the app within 90 seconds of placing the order, as long as it has not been packed. After that, the outlet may already be preparing it, so the app no longer allows cancellation. If there is a serious problem, contact support with your order number. Effective ${effective}.`],
        ['When we or an outlet cancel', 'An order may be cancelled if an item is unavailable, the outlet does not accept it, no rider is available, the address cannot be served, or we suspect fraud. You will be told in the app.'],
        ['Refunds', `If you already paid for a cancelled order, the refund follows our Refund Policy: ${site}/refund`],
        ['Partners and riders', 'Report an unavailable item, or a pickup or delivery problem, through the assigned order as soon as possible.'],
        ['Contact', contact]
    ]],
    support: ['Help and Support', [
        ['Contact Ongo', contact],
        ['Customers', 'Open your order and use its help option, or email us with the order number and what went wrong.'],
        ['Restaurants and stores', 'For verification, menus, stock, orders, commission or payouts, use support in the partner app or email us with your outlet name and the order or payout reference.'],
        ['Riders', 'For registration, deliveries, cash or payouts, raise a support ticket in the rider app or contact us with the order or payout reference. In an emergency, call 112 first.'],
        deletion
    ]],
    contact: ['Contact Us', [
        ['Contact Ongo', contact],
        ['Order, partner and rider help', `See ${site}/support`],
        ['Privacy and account deletion', `Privacy Policy: ${site}/privacy`, `Delete your account: ${site}/account-deletion`]
    ]]
};

const records = Object.entries(pages).map(([key, [title, sections]]) => ({
    filter: { vertical: 'food', key, module: 'ALL' },
    legal: { title, content: html(sections), email, mobile }
}));

const backupPath = process.argv[3];
if (process.argv[2] !== '--publish') {
    if (process.argv[2] === '--json') console.log(JSON.stringify(records));
    else for (const { filter, legal } of records) console.log(filter.key, legal.content.length);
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
