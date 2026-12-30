import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);
const articles = db.prepare("SELECT id, slug, title, status, length(content_md) as md_len FROM articles WHERE status = 'draft' ORDER BY id").all();
console.log('Total drafts in D1:', articles.length);
for (const a of articles) {
  console.log(`[ID: ${a.id}] [MD Length: ${a.md_len}] ${a.slug}`);
  console.log(`  Title: ${a.title}`);
}
