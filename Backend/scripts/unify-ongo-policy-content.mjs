import { writeFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { FoodPageContent } from '../src/modules/food/admin/models/pageContent.model.js';

const backupPath = process.argv[2];
if (!backupPath || !config.mongodbUri) throw new Error('A new backup path and MongoDB configuration are required');

const replacements = {
    privacy: [
        ['covers Ongo Food and the Ongo apps and website', 'covers Ongo Food, Ongo Mart, the Ongo Delivery and Ongo Partner apps, and the Ongo website'],
        ['https://ongofood.in/pages/support or email', 'https://ongofood.in/pages/account-deletion or email']
    ],
    terms: [['apply to Ongo Food and the Ongo platform', 'apply to Ongo Food, Ongo Mart, Ongo Delivery, Ongo Partner and the Ongo platform']],
    support: [['Include the Ongo app you use', 'Include the Ongo app you use (Ongo Food, Ongo Mart, Ongo Delivery or Ongo Partner)']]
};

await mongoose.connect(config.mongodbUri, { autoIndex: false, autoCreate: false });
try {
    const collection = FoodPageContent.collection;
    const previous = await collection.find({ vertical: 'food', module: 'ALL', key: { $in: Object.keys(replacements) } }).toArray();
    if (previous.length !== Object.keys(replacements).length) throw new Error('Shared policy records are missing');
    const operations = previous.map(({ _id, key, legal }) => {
        let content = legal.content;
        for (const [before, after] of replacements[key]) {
            if (content.includes(after)) continue;
            if (!content.includes(before)) throw new Error(`Review the existing ${key} wording before unifying it`);
            content = content.replace(before, after);
        }
        return { updateOne: {
            filter: { _id, 'legal.content': legal.content },
            update: { $set: { 'legal.content': content, updatedAt: new Date() } }
        } };
    });
    await writeFile(backupPath, JSON.stringify(previous, null, 2), { flag: 'wx', mode: 0o600 });
    const result = await collection.bulkWrite(operations);
    if (result.matchedCount !== operations.length) throw new Error('A policy was edited while the update ran');
    console.log(`Updated ${result.matchedCount} shared pages. Backup saved to ${backupPath}.`);
} finally {
    await mongoose.disconnect();
}
