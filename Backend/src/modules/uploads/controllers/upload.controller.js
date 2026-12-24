import path from 'path';
import { readPrivateDocument, saveImageFile, sanitizeUploadFolder } from '../../../services/storage.service.js';
import { isPrivateDocumentPath, signDocumentUrl, verifyDocumentSignature } from '../../../services/privateDocuments.js';
import { sendError, sendResponse } from '../../../utils/response.js';
import { ValidationError } from '../../../core/auth/errors.js';

const resolveFolder = (req) => {
    const fromQuery = req.query?.folder;
    const fromBody = req.body?.folder;
    const folder = typeof fromQuery === 'string' && fromQuery.trim()
        ? fromQuery
        : typeof fromBody === 'string'
            ? fromBody
            : '';

    return sanitizeUploadFolder(folder);
};

export const uploadImage = async (req, res, next) => {
    try {
        const folder = resolveFolder(req);

        if (!req.file) {
            throw new ValidationError('File is required');
        }

        const saved = await saveImageFile(req.file, folder);

        return sendResponse(res, 200, 'Image uploaded successfully', {
            url: signDocumentUrl(saved.url),
            path: saved.path,
            filename: saved.filename,
            mimeType: saved.mimeType,
            size: saved.size
        });
    } catch (error) {
        return next(error);
    }
};

const DOCUMENT_TYPES = {
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif'
};

// The signature is the permission: browsers and the apps load these from plain
// image tags, which cannot send a sign-in token.
export const getPrivateDocument = async (req, res, next) => {
    try {
        const relativePath = String(req.params[0] || '');
        const contentType = DOCUMENT_TYPES[path.extname(relativePath).toLowerCase()];
        const allowed = Boolean(contentType)
            && !relativePath.split('/').includes('..')
            && isPrivateDocumentPath(relativePath)
            && verifyDocumentSignature(relativePath, req.query.exp, req.query.sig);

        res.setHeader('Cache-Control', 'private, no-store');
        if (!allowed) {
            return sendError(res, 403, 'This document link has expired. Go back and open it again.');
        }

        const contents = await readPrivateDocument(relativePath);
        if (!contents) return sendError(res, 404, 'Document not found');

        res.setHeader('Content-Type', contentType);
        res.setHeader('X-Robots-Tag', 'noindex');
        res.setHeader('Referrer-Policy', 'no-referrer');
        return res.send(contents);
    } catch (error) {
        return next(error);
    }
};
