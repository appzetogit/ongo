import crypto from 'crypto';
import { config } from '../config/env.js';
import { ValidationError } from '../core/auth/errors.js';

/**
 * Identity documents (PAN, Aadhaar, licence, GST, FSSAI, and any document an
 * admin adds to the rider form).
 *
 * The database keeps the same `/uploads/<folder>/<file>` reference it always
 * had, but that is now only a name: the file lives outside the folder nginx
 * serves, and opening it needs a signed link from this module that expires.
 */

const DOCUMENT_FOLDERS = new Set([
    'pan', 'gst', 'fssai', 'aadhar', 'aadhaar', 'license', 'licence', 'compliance'
]);
// Rider uploads are private unless listed here, so a document added to the
// form later is private without anyone remembering to say so.
const PUBLIC_RIDER_FOLDERS = new Set(['profile', 'upi']);

export const PRIVATE_ROUTE = '/api/v1/uploads/private/';

const LINK_SECONDS = 60 * 60;
// Links made within the same ten minutes are identical, so pages can cache them.
const LINK_STEP_SECONDS = 10 * 60;
// A form left open can still be saved long after the link inside it has expired.
const SAVE_GRACE_SECONDS = 30 * 24 * 60 * 60;

const nowSeconds = () => Math.floor(Date.now() / 1000);

const toSegments = (relativePath) => String(relativePath || '').replace(/\\/g, '/').split('/').filter(Boolean);

export const isPrivateDocumentPath = (relativePath) => {
    const folders = toSegments(relativePath).slice(0, -1).map((s) => s.toLowerCase());
    if (folders.some((s) => DOCUMENT_FOLDERS.has(s))) return true;
    return folders[0] === 'food' && folders[1] === 'delivery'
        && folders.length > 2 && !PUBLIC_RIDER_FOLDERS.has(folders[2]);
};

const pathnameOf = (value) => {
    const text = String(value || '').trim();
    if (!text) return '';
    try {
        return decodeURIComponent(new URL(text, 'http://local.invalid').pathname);
    } catch {
        return '';
    }
};

/** Relative path when `value` is a stored reference to a private document, else ''. */
export const privatePathOf = (value) => {
    const pathname = pathnameOf(value);
    if (!pathname.startsWith('/uploads/')) return '';
    const relative = toSegments(pathname.slice('/uploads/'.length)).join('/');
    return isPrivateDocumentPath(relative) ? relative : '';
};

const signatureFor = (relativePath, expires) => {
    if (!config.jwtAccessSecret) throw new Error('JWT access secret is required to sign document links');
    return crypto
        .createHmac('sha256', config.jwtAccessSecret)
        .update(`private-document\n${relativePath}\n${expires}`)
        .digest('hex');
};

export const verifyDocumentSignature = (relativePath, expires, signature, graceSeconds = 0) => {
    if (!/^\d{1,12}$/.test(String(expires || '')) || !/^[0-9a-f]{64}$/.test(String(signature || ''))) return false;
    if (Number(expires) + graceSeconds < nowSeconds()) return false;
    return crypto.timingSafeEqual(
        Buffer.from(signature, 'hex'),
        Buffer.from(signatureFor(relativePath, String(expires)), 'hex')
    );
};

const linkOrigin = () => {
    try {
        return new URL(String(config.uploadBaseUrl || '')).origin;
    } catch {
        return ''; // relative base: clients resolve it like any other media path
    }
};

/** Short-lived link for a private reference; anything else is returned unchanged. */
export const signDocumentUrl = (value) => {
    const relative = privatePathOf(value);
    if (!relative) return value;
    const expires = Math.ceil((nowSeconds() + LINK_SECONDS) / LINK_STEP_SECONDS) * LINK_STEP_SECONDS;
    const encoded = relative.split('/').map(encodeURIComponent).join('/');
    return `${linkOrigin()}${PRIVATE_ROUTE}${encoded}?exp=${expires}&sig=${signatureFor(relative, String(expires))}`;
};

/**
 * Turns a document value sent by an app into what the database stores.
 *
 * Apps only ever hold signed links, so a bare private address is refused:
 * otherwise anyone who once saw an old public address could attach it to their
 * own account and be given a working link to somebody else's document.
 */
export const documentRefFromClient = (value) => {
    const raw = String((value && typeof value === 'object' ? value.url : value) || '').trim();
    if (!raw) return '';

    const pathname = pathnameOf(raw);
    if (pathname.startsWith(PRIVATE_ROUTE)) {
        const relative = toSegments(pathname.slice(PRIVATE_ROUTE.length)).join('/');
        const query = new URL(raw, 'http://local.invalid').searchParams;
        if (isPrivateDocumentPath(relative)
            && verifyDocumentSignature(relative, query.get('exp'), query.get('sig'), SAVE_GRACE_SECONDS)) {
            const base = linkOrigin() ? String(config.uploadBaseUrl).replace(/\/+$/, '') : '/uploads';
            return `${base}/${relative}`;
        }
    }
    if (pathname.startsWith(PRIVATE_ROUTE) || privatePathOf(raw)) {
        throw new ValidationError('This document link is no longer valid. Please upload the document again.');
    }
    return raw;
};

// A whole JSON string that is an /uploads/ address, with or without an origin.
const UPLOAD_STRING = /"((?:https?:\/\/[^"\/\\\s]+)?\/uploads\/[^"\\]+)"/g;

export const findPrivateRefs = (jsonText) => {
    const found = new Set();
    for (const match of String(jsonText || '').matchAll(UPLOAD_STRING)) {
        const relative = privatePathOf(match[1]);
        if (relative) found.add(relative);
    }
    return found;
};

/** Signs the references `mayOpen` allows and blanks every other one. */
export const rewritePrivateRefs = (jsonText, mayOpen) =>
    jsonText.replace(UPLOAD_STRING, (whole, url) => {
        const relative = privatePathOf(url);
        if (!relative) return whole;
        return JSON.stringify(mayOpen(relative) ? signDocumentUrl(url) : '');
    });
