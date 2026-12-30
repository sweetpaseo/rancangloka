import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.sqlite'));

for (const f of files) {
  const fullPath = path.join(dir, f);
  try {
    const db = new DatabaseSync(fullPath);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const tableNames = tables.map(t => t.name);
    if (tableNames.includes('articles')) {
      console.log(`\n=== Database: ${f} ===`);
      const rows = db.prepare("SELECT id, slug, status, featured_image, image_alt FROM articles").all();
      console.log(`Articles count: ${rows.length}`);
      for (const r of rows) {
        console.log(` - ID: ${r.id} | Status: ${r.status} | Slug: ${r.slug}`);
        console.log(`   Image: ${r.featured_image}`);
        console.log(`   Alt: ${r.image_alt}`);
      }
    }
  } catch (err) {
    console.error(`Error reading ${f}:`, err.message);
  }
}
