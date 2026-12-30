import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const rows = db.prepare('SELECT id, slug, content_md FROM articles WHERE id IN (10000, 9999, 9992) ORDER BY id DESC').all();

for (const r of rows) {
  console.log(`\n=== ARTICLE ${r.id}: ${r.slug} ===`);
  const lines = r.content_md.split('\n');
  for (const line of lines) {
    if (line.startsWith('#')) {
      console.log(line);
    }
  }
}
