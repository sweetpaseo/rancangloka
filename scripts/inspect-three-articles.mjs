import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const ids = [10000, 9999, 9992];
for (const id of ids) {
  const row = db.prepare('SELECT id, slug, title, status, content_md FROM articles WHERE id = ?').get(id);
  if (row) {
    console.log(`\n=================== ID ${row.id}: ${row.slug} ===================`);
    console.log(`Title: ${row.title}`);
    console.log(`Status: ${row.status}`);
    console.log(`Length: ${row.content_md?.length}`);
    console.log(`Sample: ${row.content_md?.slice(0, 300)}...`);
  } else {
    console.log(`ID ${id} not found in D1!`);
  }
}
