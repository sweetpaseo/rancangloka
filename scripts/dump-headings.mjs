import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

function dumpHeadings(id) {
  const row = db.prepare('SELECT id, slug, content_md FROM articles WHERE id = ?').get(id);
  console.log(`\n=================== ID ${id} (${row.slug}) HEADINGS ===================`);
  const lines = row.content_md.split('\n');
  lines.forEach((l, i) => {
    if (l.startsWith('#')) {
      console.log(`Line ${i + 1}: ${l}`);
    }
  });
}

dumpHeadings(10000);
dumpHeadings(9999);
dumpHeadings(9992);
