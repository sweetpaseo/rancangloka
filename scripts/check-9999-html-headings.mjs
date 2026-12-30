import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const r = db.prepare('SELECT content_html FROM articles WHERE id = 9999').get();
const matches = [...r.content_html.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
console.log('Headings in content_html of 9999:');
matches.forEach(m => console.log(' ', m[0]));
