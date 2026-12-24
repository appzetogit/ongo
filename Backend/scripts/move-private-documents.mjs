/**
 * Moves ID documents saved before they were made private out of the folder the
 * web server serves. The database is not touched: references stay the same.
 *
 *   node scripts/move-private-documents.mjs           show what would move
 *   node scripts/move-private-documents.mjs --apply   move them
 *   node scripts/move-private-documents.mjs --undo    put them back (needed only
 *                                                     before running older code;
 *                                                     makes them public again)
 *
 * Prints counts per folder, never file names. Safe to run twice. Each file is
 * copied, compared, and only then removed from where it was.
 */
import fs from 'fs/promises';
import path from 'path';
import { config } from '../src/config/env.js';
import { isPrivateDocumentPath } from '../src/services/privateDocuments.js';

const apply = process.argv.includes('--apply');
const undo = process.argv.includes('--undo');
if (apply && undo) throw new Error('Choose either --apply or --undo');

const publicRoot = path.resolve(config.uploadStorageRoot);
const privateRoot = path.resolve(config.privateUploadStorageRoot);
if (privateRoot === publicRoot || privateRoot.startsWith(publicRoot + path.sep)) {
    throw new Error('The private folder must be outside the public uploads folder');
}
const [from, to] = undo ? [privateRoot, publicRoot] : [publicRoot, privateRoot];
const [dirMode, fileMode] = undo ? [0o755, 0o644] : [0o700, 0o600];

const listFiles = async (root) => {
    const entries = await fs.readdir(root, { recursive: true, withFileTypes: true }).catch((error) => {
        if (error.code === 'ENOENT') return [];
        throw error;
    });
    return entries
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(root, path.join(entry.parentPath || entry.path, entry.name)).split(path.sep).join('/'));
};

const files = (await listFiles(from)).filter(isPrivateDocumentPath);
const counts = {};
let conflicts = 0;

for (const file of files) {
    const source = path.join(from, file);
    const target = path.join(to, file);
    if (apply || undo) {
        const original = await fs.readFile(source);
        const existing = await fs.readFile(target).catch(() => null);
        if (existing && !existing.equals(original)) {
            conflicts += 1;
            continue;
        }
        if (!existing) {
            await fs.mkdir(path.dirname(target), { recursive: true, mode: dirMode });
            await fs.writeFile(target, original, { mode: fileMode });
            if (!(await fs.readFile(target)).equals(original)) throw new Error('A copy did not match its original; nothing was removed for it');
        }
        await fs.unlink(source);
    }
    const folder = path.posix.dirname(file);
    counts[folder] = (counts[folder] || 0) + 1;
}

console.log(`${apply || undo ? 'Moved' : 'Would move'} ${Object.values(counts).reduce((a, b) => a + b, 0)} file(s)`);
console.log(`from ${from}\nto   ${to}`);
for (const [folder, count] of Object.entries(counts).sort()) console.log(`  ${count}  ${folder}`);
if (conflicts) {
    console.log(`${conflicts} file(s) left alone: a different file with the same name is already there`);
    process.exitCode = 1;
}
