import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);
const r = db.prepare('SELECT content_md FROM articles WHERE id = 9992').get();
const idx1 = r.content_md.indexOf('## Sentuhan Material');
const idx2 = r.content_md.indexOf('## Pencahayaan');
console.log(r.content_md.slice(idx1, idx2));
