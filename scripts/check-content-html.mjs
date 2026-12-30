import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const rows = db.prepare('SELECT id, slug, LENGTH(content_html) as html_len, LENGTH(content_md) as md_len FROM articles WHERE id IN (10000, 9999, 9992)').all();
console.log(rows);
