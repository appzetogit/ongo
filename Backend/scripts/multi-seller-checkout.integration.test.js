/**
 * Multi-seller Mart checkout: one payment for several orders.
 *
 *   node --test scripts/multi-seller-checkout.integration.test.js
 *
 * Real mongod (mongodb-memory-server), fake Razorpay API, as in
 * razorpay-recovery.integration.test.js.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

process.env.RAZORPAY_KEY_ID = 'rzp_test_fake';
process.env.RAZORPAY_KEY_SECRET = 'fake_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test';
process.env.REDIS_ENABLED = 'false';

// ---- fake Razorpay account (refunds keep their receipt, like the real API) ----
const rz = { orders: new Map(), payments: new Map(), refunds: [], refundCalls: 0 };
const require = createRequire(import.meta.url);
const API = require('razorpay/dist/api.js');
const ok = (v) => Promise.resolve(v);
const notFound = () => Promise.reject({ statusCode: 404, error: { description: 'not found' } });
API.prototype.get = function get({ url }) {
    let m;
    if ((m = url.match(/^\/orders\/([^/]+)\/payments$/))) {
        return ok({ items: [...rz.payments.values()].filter((p) => p.order_id === m[1]) });
    }
    if ((m = url.match(/^\/orders\/([^/]+)$/))) return rz.orders.has(m[1]) ? ok(rz.orders.get(m[1])) : notFound();
    if ((m = url.match(/^\/payments\/([^/]+)\/refunds$/))) return ok({ items: rz.refunds.filter((r) => r.payment_id === m[1]) });
    if ((m = url.match(/^\/payments\/([^/]+)$/))) return rz.payments.has(m[1]) ? ok(rz.payments.get(m[1])) : notFound();
    if (url === '/payments') return ok({ items: [...rz.payments.values()] });
    return notFound();
};
API.prototype.post = async function post({ url, data }) {
    const m = url.match(/^\/payments\/([^/]+)\/refund$/);
    if (!m) return notFound();
    rz.refundCalls += 1;
    await new Promise((r) => setTimeout(r, 20));
    const p = rz.payments.get(m[1]);
    if (!p || p.status !== 'captured') throw { statusCode: 400, error: { description: 'not refundable' } };
    if (p.amount_refunded + data.amount > p.amount) throw { statusCode: 400, error: { description: 'over-refund' } };
    p.amount_refunded += data.amount;
    const refund = {
        id: `rfnd_${rz.refunds.length + 1}`,
        payment_id: p.id,
        amount: data.amount,
        receipt: data.receipt,
        speed_requested: data.speed,
        status: 'pending',
    };
    rz.refunds.push(refund);
    return refund;
};
function rzPayment(id, orderId, amountPaise, status = 'captured') {
    const p = { id, order_id: orderId, amount: amountPaise, status, amount_refunded: 0, created_at: Math.floor(Date.now() / 1000) - 300 };
    rz.payments.set(id, p);
    return p;
}

// ---- app under test ---------------------------------------------------------
let server, FoodOrder, RazorpayRefundLedger, settle, refundOnce, handleWebhook, refundLedgerKeyFor;
const CUSTOMER = new mongoose.Types.ObjectId();

const makeOrder = (extra = {}) =>
    FoodOrder.create({
        vertical: 'quick',
        userId: CUSTOMER,
        restaurantId: new mongoose.Types.ObjectId(),
        items: [{ itemId: 'i1', name: 'thing', price: 100, quantity: 1 }],
        deliveryAddress: { street: 's', city: 'c', state: 'st' },
        pricing: { subtotal: 100, total: 100 },
        orderStatus: 'pending_payment',
        ...extra,
        payment: { method: 'razorpay', status: 'created', ...(extra.payment || {}) },
    });

/** Two orders of one checkout sharing Razorpay order [rzOrderId]. */
async function makeGroup(rzOrderId, totals = [100, 150], extra = {}) {
    const groupId = `CHK-${rzOrderId}`;
    const orders = [];
    for (const total of totals) {
        orders.push(await makeOrder({
            checkoutGroupId: groupId,
            pricing: { subtotal: total, total },
            ...extra,
            payment: { razorpay: { orderId: rzOrderId }, ...(extra.payment || {}) },
        }));
    }
    rz.orders.set(rzOrderId, { id: rzOrderId, notes: { kind: 'food_order', checkout_group_id: groupId }, created_at: 0 });
    return orders;
}

const fresh = (id) => FoodOrder.findById(id).setOptions({ skipVerticalScope: true }).lean();

before(async () => {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    server = await MongoMemoryServer.create({ instance: { launchTimeout: 120000 } });
    await mongoose.connect(server.getUri());
    ({ FoodOrder } = await import('../src/modules/food/orders/models/order.model.js'));
    ({ RazorpayRefundLedger } = await import('../src/core/payments/models/razorpayRefundLedger.model.js'));
    ({ settleCapturedRazorpayPayment: settle } = await import('../src/modules/food/orders/services/order-payment-reconcile.service.js'));
    ({ refundRazorpayPaymentOnce: refundOnce } = await import('../src/core/payments/razorpayRefund.service.js'));
    ({ handleRazorpayWebhook: handleWebhook } = await import('../src/core/payments/controllers/razorpayWebhook.controller.js'));
    ({ refundLedgerKeyFor } = await import('../src/modules/food/orders/services/order.service.js'));
    await RazorpayRefundLedger.init();
});

after(async () => {
    await mongoose.disconnect();
    await server?.stop();
});

beforeEach(() => {
    rz.orders.clear();
    rz.payments.clear();
    rz.refunds.length = 0;
    rz.refundCalls = 0;
});

test('one captured payment for the checkout total confirms every order of it', async () => {
    const [a, b] = await makeGroup('order_G1');
    const outcome = await settle(rzPayment('pay_G1', 'order_G1', 25000), { source: 'test' });
    assert.equal(outcome, 'confirmed');
    for (const o of [a, b]) {
        const f = await fresh(o._id);
        assert.equal(f.orderStatus, 'created');
        assert.equal(f.payment.status, 'paid');
        assert.equal(f.payment.razorpay.paymentId, 'pay_G1');
    }
    assert.equal(await settle(rz.payments.get('pay_G1')), 'already_settled');
    assert.equal(rz.refundCalls, 0);
});

test('a payment that is not the checkout total confirms nothing and refunds nothing', async () => {
    const [a] = await makeGroup('order_G2');
    assert.equal(await settle(rzPayment('pay_G2', 'order_G2', 10000)), 'manual_review');
    assert.equal((await fresh(a._id)).orderStatus, 'pending_payment');
    assert.equal(rz.refundCalls, 0);
});

test('a second payment for an already-paid checkout is refunded in full, once', async () => {
    await makeGroup('order_G3', [100, 150], {
        orderStatus: 'created',
        payment: { status: 'paid', paymentId: 'pay_first' },
    });
    await FoodOrder.updateMany({ 'payment.razorpay.orderId': 'order_G3' }, { $set: { 'payment.razorpay.paymentId': 'pay_first' } })
        .setOptions({ skipVerticalScope: true });
    rzPayment('pay_first', 'order_G3', 25000);
    const dup = rzPayment('pay_dup', 'order_G3', 25000);
    assert.equal(await settle(dup), 'refunded_duplicate');
    assert.equal(await settle(dup), 'refunded_duplicate');
    assert.equal(rz.refundCalls, 1);
    assert.equal(rz.refunds[0].amount, 25000);
});

test('each order of a shared payment is refunded its own share, once', async () => {
    const [a, b] = await makeGroup('order_G4', [100, 150], { orderStatus: 'created', payment: { status: 'paid' } });
    rzPayment('pay_G4', 'order_G4', 25000);

    const refundA = () => refundOnce({
        paymentId: 'pay_G4', ledgerKey: refundLedgerKeyFor(a, 'pay_G4'), amount: 100, reason: 'order_cancelled', orderId: a._id,
    });
    const refundB = () => refundOnce({
        paymentId: 'pay_G4', ledgerKey: refundLedgerKeyFor(b, 'pay_G4'), amount: 150, reason: 'order_cancelled', orderId: b._id,
    });

    // Concurrent repeats of A: one Razorpay refund.
    const results = await Promise.all([refundA(), refundA(), refundA()]);
    assert.ok(results.every((r) => r.success || r.inProgress));
    assert.equal(rz.refundCalls, 1);
    assert.equal(rz.refunds[0].amount, 10000);

    // B later: refunded too, not mistaken for "already refunded".
    const rb = await refundB();
    assert.equal(rb.success, true);
    assert.notEqual(rb.alreadyRefunded, true);
    assert.equal(rz.refundCalls, 2);
    assert.equal(rz.refunds[1].amount, 15000);

    // Repeats after both: nothing new.
    assert.equal((await refundA()).alreadyRefunded, true);
    assert.equal((await refundB()).alreadyRefunded, true);
    assert.equal(rz.refundCalls, 2);
    assert.equal(rz.payments.get('pay_G4').amount_refunded, 25000);
});

test("a ledger row lost after Razorpay accepted one order's refund is recognised by its receipt", async () => {
    const [a] = await makeGroup('order_G5', [100, 150], { orderStatus: 'created', payment: { status: 'paid' } });
    const p = rzPayment('pay_G5', 'order_G5', 25000);
    p.amount_refunded = 10000;
    rz.refunds.push({ id: 'rfnd_old', payment_id: 'pay_G5', amount: 10000, receipt: `rf_${a._id}`, status: 'processed' });
    const r = await refundOnce({
        paymentId: 'pay_G5', ledgerKey: refundLedgerKeyFor(a, 'pay_G5'), amount: 100, reason: 'order_cancelled', orderId: a._id,
    });
    assert.equal(r.success, true);
    assert.equal(r.refundId, 'rfnd_old');
    assert.equal(rz.refundCalls, 0);
});

test('an ordinary order keeps the payment id as its ledger key', async () => {
    const solo = await makeOrder();
    assert.equal(refundLedgerKeyFor(solo, 'pay_X'), 'pay_X');
});

function fakeRes() {
    return {
        code: 200,
        body: null,
        status(c) { this.code = c; return this; },
        json(b) { this.body = b; return this; },
        send(b) { this.body = b; return this; },
    };
}
function webhookReq(bodyObj, eventId) {
    const raw = Buffer.from(JSON.stringify(bodyObj));
    return {
        rawBody: raw,
        body: bodyObj,
        headers: {
            'x-razorpay-signature': crypto.createHmac('sha256', 'whsec_test').update(raw).digest('hex'),
            'x-razorpay-event-id': eventId,
        },
    };
}

test('refund.processed on a shared payment marks only the order that refund belongs to', async () => {
    const [a, b] = await makeGroup('order_G6', [100, 150], { orderStatus: 'cancelled_by_user', payment: { status: 'refunded' } });
    await FoodOrder.updateOne({ _id: a._id }, {
        $set: { 'payment.razorpay.paymentId': 'pay_G6', 'payment.refund': { status: 'pending', amount: 100, refundId: 'rfnd_A' } },
    }).setOptions({ skipVerticalScope: true });
    await FoodOrder.updateOne({ _id: b._id }, {
        $set: { 'payment.razorpay.paymentId': 'pay_G6', 'payment.refund': { status: 'pending', amount: 150, refundId: 'rfnd_B' } },
    }).setOptions({ skipVerticalScope: true });

    const res = fakeRes();
    await handleWebhook(
        webhookReq({ event: 'refund.processed', payload: { refund: { entity: { id: 'rfnd_B', payment_id: 'pay_G6', amount: 15000, status: 'processed' } } } }, 'evt_G6'),
        res,
    );
    assert.equal(res.code, 200);
    assert.equal((await fresh(a._id)).payment.refund.status, 'pending');
    const fb = await fresh(b._id);
    assert.equal(fb.payment.refund.status, 'processed');
    assert.equal(fb.payment.refund.amount, 150);
});
