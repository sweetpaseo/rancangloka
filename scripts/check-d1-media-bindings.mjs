import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const rows = db.prepare('SELECT am.article_id, am.slot_key, am.asset_id, am.is_active, ma.status, ma.public_url FROM article_media am LEFT JOIN media_assets ma ON am.asset_id = ma.asset_id').all();
console.log('Total article_media rows in D1:', rows.length);
for (const r of rows) {
  console.log(`- Art #${r.article_id} | slot: ${r.slot_key} | asset: ${r.asset_id} | active: ${r.is_active} | status: ${r.status} | url: ${r.public_url}`);
}
