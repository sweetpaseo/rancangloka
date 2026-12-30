import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

console.log('=== ARTICLE_MEDIA ===');
const am = db.prepare('SELECT * FROM article_media WHERE article_id IN (10000, 9999, 9992)').all();
console.log(am);

console.log('=== MEDIA_ASSETS ===');
const ma = db.prepare('SELECT asset_id, storage_key, public_url, status, media_type FROM media_assets').all();
console.log(ma);
