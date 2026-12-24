/**
 * Proves who can and cannot open an ID document, through the real app.
 *
 *   node --test --test-force-exit scripts/private-documents.integration.test.js
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import sharp from 'sharp';

const SITE = 'https://shop.example';
let work, mongo, http, base, sign, api, Restaurant, Rider, adminToken, photo;

const token = (userId, role) => sign({ userId: String(userId), role });
const call = async (url, { as, method = 'GET', body } = {}) => {
    const headers = as ? { authorization: `Bearer ${as}` } : {};
    if (body && !(body instanceof FormData)) headers['content-type'] = 'application/json';
    const res = await fetch(base + url, { method, headers, body: body && !(body instanceof FormData) ? JSON.stringify(body) : body });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* an image */ }
    return { status: res.status, headers: res.headers, text, json };
};
const open = (link) => call(link.replace(SITE, ''));
const upload = async (url, folder) => {
    const form = new FormData();
    form.append('file', new Blob([photo], { type: 'image/png' }), 'doc.png');
    form.append('folder', folder);
    return call(url, { method: 'POST', body: form });
};
const stored = async (id) => (await Restaurant.findById(id).lean()).panImage;

before(async () => {
    work = await fs.mkdtemp(path.join(os.tmpdir(), 'private-docs-'));
    Object.assign(process.env, {
        NODE_ENV: 'development',
        REDIS_ENABLED: 'false',
        JWT_ACCESS_SECRET: 'test-access-secret',
        JWT_REFRESH_SECRET: 'test-refresh-secret',
        UPLOAD_STORAGE_ROOT: path.join(work, 'uploads'),
        PRIVATE_UPLOAD_STORAGE_ROOT: path.join(work, 'private'),
        UPLOAD_BASE_URL: `${SITE}/uploads`,
        IMAGEKIT_PRIVATE_KEY: '',
        IMAGEKIT_URL_ENDPOINT: ''
    });
    photo = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#808080' } }).png().toBuffer();

    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('privdocs'));

    const { default: app } = await import('../src/app.js');
    ({ signAccessToken: sign } = await import('../src/core/auth/token.util.js'));
    api = await import('../src/services/privateDocuments.js');
    ({ FoodRestaurant: Restaurant } = await import('../src/modules/food/restaurant/models/restaurant.model.js'));
    ({ FoodDeliveryPartner: Rider } = await import('../src/modules/food/delivery/models/deliveryPartner.model.js'));

    const { FoodAdmin } = await import('../src/core/admin/admin.model.js');
    const admin = new FoodAdmin({ email: 'a@shop.example', password: 'not-a-real-password', name: 'Admin', adminType: 'super_admin' });
    await admin.save({ validateBeforeSave: false });
    adminToken = token(admin._id, 'ADMIN');

    http = app.listen(0);
    await new Promise((resolve) => http.once('listening', resolve));
    base = `http://127.0.0.1:${http.address().port}`;
});

after(async () => {
    http?.closeAllConnections?.();
    await new Promise((resolve) => (http ? http.close(resolve) : resolve()));
    await mongoose.disconnect();
    await mongo?.stop();
    await fs.rm(work, { recursive: true, force: true });
});

let seq = 0;
const makeRestaurant = async (panImage) => {
    seq += 1;
    return Restaurant.create({
        restaurantName: `Shop ${seq}`, ownerName: 'O', ownerPhone: `90000000${10 + seq}`,
        status: 'approved', panImage
    });
};
const put = async (root, relative) => {
    const file = path.join(work, root, relative);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, photo);
    return `${SITE}/uploads/${relative}`;
};

test('an uploaded document is private and opens only with its signed link', async () => {
    const { status, json } = await upload('/api/v1/uploads/image', 'food/restaurants/compliance/pan');
    assert.equal(status, 200);
    const { url, path: relative } = json.data;
    assert.match(url, /^https:\/\/shop\.example\/api\/v1\/uploads\/private\/.+\?exp=\d+&sig=[0-9a-f]{64}$/);

    const good = await open(url);
    assert.equal(good.status, 200);
    assert.equal(good.headers.get('content-type'), 'image/webp');
    assert.match(good.headers.get('cache-control'), /no-store/);

    assert.equal((await call(`/uploads/${relative}`)).status, 404, 'not in the public folder');
    await fs.access(path.join(work, 'private', relative));

    const bare = url.split('?')[0];
    const [exp, sig] = [new URL(url).searchParams.get('exp'), new URL(url).searchParams.get('sig')];
    assert.equal((await open(bare)).status, 403, 'no signature');
    assert.equal((await open(`${bare}?exp=${Number(exp) + 600}&sig=${sig}`)).status, 403, 'extended expiry');
    assert.equal((await open(`${bare}?exp=${exp}&sig=${'0'.repeat(64)}`)).status, 403, 'wrong signature');
    assert.equal((await open(`${bare}x.webp?exp=${exp}&sig=${sig}`)).status, 403, 'another file');
});

test('a link stops working once it expires', async (t) => {
    const url = await put('private', 'food/restaurants/pan/expire.webp');
    const link = api.signDocumentUrl(url);
    const relative = api.privatePathOf(url);
    const query = new URL(link).searchParams;
    assert.equal(api.verifyDocumentSignature(relative, query.get('exp'), query.get('sig')), true);
    const real = Date.now();
    t.mock.method(Date, 'now', () => real + 71 * 60 * 1000);
    assert.equal(api.verifyDocumentSignature(relative, query.get('exp'), query.get('sig')), false);
});

test('documents never go to ImageKit, even when it is switched on', async (t) => {
    const { config } = await import('../src/config/env.js');
    const { saveImageBuffer } = await import('../src/services/storage.service.js');
    config.imagekitPrivateKey = 'test';
    config.imagekitUrlEndpoint = 'https://ik.example';
    let sent = 0;
    t.mock.method(globalThis, 'fetch', async () => {
        sent += 1;
        return new Response(JSON.stringify({ url: 'https://ik.example/x.webp' }), { status: 200 });
    });
    try {
        const doc = await saveImageBuffer(photo, 'food/delivery/aadhar', { mimeType: 'image/png' });
        assert.equal(sent, 0);
        assert.ok(api.privatePathOf(doc.url));
        await saveImageBuffer(photo, 'food/restaurants/menu', { mimeType: 'image/png' });
        assert.equal(sent, 1, 'ordinary photos still do');
    } finally {
        config.imagekitPrivateKey = '';
        config.imagekitUrlEndpoint = '';
    }
});

test('an admin can edit a restaurant with a freshly uploaded document', async () => {
    const link = (await upload('/api/v1/uploads/image', 'ongo/restaurant/pan')).json.data.url;
    const shop = await makeRestaurant('');
    const res = await call(`/api/v1/food/admin/restaurants/${shop._id}`, { as: adminToken, method: 'PATCH', body: { panImage: { url: link } } });
    assert.equal(res.status, 200, res.text.slice(0, 200));
    assert.match(await stored(shop._id), /^https:\/\/shop\.example\/uploads\/ongo\/restaurant\/pan\/[^?]+$/);
});

test('ordinary photos stay public', async () => {
    const { json } = await upload('/api/v1/uploads/image', 'food/restaurants/profile');
    assert.match(json.data.url, /^https:\/\/shop\.example\/uploads\/food\/restaurants\/profile\//);
    assert.equal((await open(json.data.url)).status, 200);
});

test('the public API gives a customer or visitor no document', async () => {
    const pan = await put('private', 'food/restaurants/pan/a.webp');
    const shop = await makeRestaurant(pan);
    const res = await call(`/api/v1/food/restaurant/restaurants/${shop._id}`);
    assert.equal(res.status, 200, res.text.slice(0, 200));
    assert.equal(res.text.includes(shop.restaurantName), true);
    assert.equal(res.text.includes('a.webp'), false);
});

test('a restaurant sees its own document and nobody else’s', async () => {
    const mine = await makeRestaurant(await put('private', 'food/restaurants/pan/mine.webp'));
    const other = await makeRestaurant(await put('private', 'food/restaurants/pan/other.webp'));

    const own = await call('/api/v1/food/restaurant/current', { as: token(mine._id, 'RESTAURANT') });
    assert.equal(own.status, 200);
    const link = own.text.match(/https:[^"]+mine\.webp\?exp=[^"]+/)?.[0];
    assert.ok(link, 'own document link is present');
    assert.equal((await open(link)).status, 200);

    // Pasting another shop's old address into a public field must not unlock it.
    await Restaurant.updateOne({ _id: mine._id }, { profileImage: (await stored(other._id)) });
    const tricked = await call('/api/v1/food/restaurant/current', { as: token(mine._id, 'RESTAURANT') });
    assert.equal(tricked.text.includes('other.webp'), false);
});

test('saving a profile keeps the plain reference, and refuses an unsigned one', async () => {
    const pan = await put('private', 'food/restaurants/pan/save.webp');
    const shop = await makeRestaurant(pan);
    const as = token(shop._id, 'RESTAURANT');
    const patch = (panImage) => call('/api/v1/food/restaurant/profile', { as, method: 'PATCH', body: { panImage } });

    assert.equal((await patch(api.signDocumentUrl(pan))).status, 200);
    assert.equal(await stored(shop._id), pan);

    const foreign = await put('private', 'food/restaurants/pan/foreign.webp');
    assert.equal((await patch(foreign)).status, 400);
    assert.equal((await patch(`${api.signDocumentUrl(foreign).split('?')[0]}?exp=1&sig=${'a'.repeat(64)}`)).status, 400);
    assert.equal(await stored(shop._id), pan);
});

test('a rider sees their own documents, including ones added to the form later', async () => {
    const rider = await Rider.create({
        name: 'R', phone: '9111111111', status: 'approved',
        aadharPhoto: await put('private', 'food/delivery/aadhar/r.webp'),
        customDocuments: { policeCheck: await put('private', 'food/delivery/policeCheck/r.webp') }
    });
    const me = await call('/api/v1/food/auth/me', { as: token(rider._id, 'DELIVERY_PARTNER') });
    assert.equal(me.status, 200);
    const links = [...me.text.matchAll(/https:[^"]+private[^"]+/g)].map((m) => m[0]);
    assert.ok(links.some((l) => l.includes('aadhar')) && links.some((l) => l.includes('policeCheck')));
    for (const link of links) assert.equal((await open(link)).status, 200);
});

test('an admin gets working links', async () => {
    const shop = await makeRestaurant(await put('private', 'food/restaurants/pan/admin.webp'));
    const res = await call(`/api/v1/food/admin/restaurants/${shop._id}`, { as: adminToken });
    assert.equal(res.status, 200, res.text.slice(0, 200));
    const link = res.text.match(/https:[^"]+admin\.webp\?exp=[^"]+/)?.[0];
    assert.equal((await open(link)).status, 200);
});

test('the move script takes old documents out of the public folder, and back', async () => {
    const relative = 'food/delivery/license/old.webp';
    const old = await put('uploads', relative);
    await put('uploads', 'food/restaurants/menu/keep.webp');
    const run = (...args) => promisify(execFile)(process.execPath, ['scripts/move-private-documents.mjs', ...args], { env: process.env });
    const isPublic = async () => (await call(`/uploads/${relative}`)).status === 200;

    assert.equal((await open(api.signDocumentUrl(old))).status, 200, 'opens before the move');
    assert.match((await run()).stdout, /Would move 1 file/);
    assert.equal(await isPublic(), true, 'a dry run moves nothing');

    const { stdout } = await run('--apply');
    assert.match(stdout, /Moved 1 file/);
    assert.equal(stdout.includes('old.webp'), false, 'file names are not printed');
    assert.equal(await isPublic(), false);
    assert.equal((await open(api.signDocumentUrl(old))).status, 200, 'opens after the move');
    assert.equal((await call('/uploads/food/restaurants/menu/keep.webp')).status, 200);
    assert.match((await run('--apply')).stdout, /Moved 0 file/);

    await run('--undo');
    assert.equal(await isPublic(), true);
});
