import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const row = db.prepare('SELECT content_md FROM articles WHERE id = 10000').get();
fs.writeFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/current-d1-10000.md', row.content_md, 'utf8');
console.log('Saved current D1 content_md for 10000, length:', row.content_md.length);
