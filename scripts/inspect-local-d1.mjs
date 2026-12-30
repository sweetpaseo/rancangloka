import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const d1Dir = path.resolve('rancangloka-astro/.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
const files = fs.readdirSync(d1Dir).filter(f => f.endsWith('.sqlite') && !f.includes('metadata'));

for (const f of files) {
  try {
    const dbPath = path.join(d1Dir, f);
    const db = new DatabaseSync(dbPath);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const hasArticles = tables.some(t => t.name === 'articles');
    if (hasArticles) {
      const pubCount = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status = 'published'").get().c;
      const allCount = db.prepare("SELECT COUNT(*) as c FROM articles").get().c;
      console.log(`DB ${f}: total=${allCount}, published=${pubCount}`);
      if (pubCount > 0) {
        const rows = db.prepare("SELECT id, slug, category_id, status FROM articles WHERE status = 'published' ORDER BY id").all();
        rows.forEach(r => console.log(`   [ID ${r.id}] Cat: ${r.category_id} | ${r.slug}`));
      }
    }
  } catch (err) {
    // console.error(`Error reading ${f}:`, err.message);
  }
}
