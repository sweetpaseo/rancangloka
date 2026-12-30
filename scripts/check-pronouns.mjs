import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

for (const id of [10000, 9999, 9992]) {
  const row = db.prepare('SELECT id, slug, title, content_md FROM articles WHERE id = ?').get(id);
  if (!row) continue;
  const md = row.content_md || '';
  const andaMatches = md.match(/\bAnda\b/g) || [];
  const kamuMatches = md.match(/\bkamu\b/gi) || [];
  const rumahmuMatches = md.match(/\brumahmu\b/gi) || [];
  console.log(`\n[ID ${id}] ${row.slug}`);
  console.log(`- Kata "Anda": ${andaMatches.length}`);
  console.log(`- Kata "kamu": ${kamuMatches.length}`);
  console.log(`- Kata "rumahmu": ${rumahmuMatches.length}`);
}
