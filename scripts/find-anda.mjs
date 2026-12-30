import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

function showAnda(id) {
  const row = db.prepare('SELECT content_md FROM articles WHERE id = ?').get(id);
  const lines = row.content_md.split('\n');
  console.log(`\n=== ID ${id} OCCURRENCES OF 'Anda' ===`);
  lines.forEach((l, i) => {
    if (/\bAnda\b/.test(l)) {
      console.log(`Line ${i + 1}: ${l}`);
    }
  });
}

showAnda(9999);
showAnda(9992);
