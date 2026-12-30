import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

console.log('=== D1 SLUGS AND IDS ===');
const rows = db.prepare('SELECT id, slug, title, status, length(content_md) as len FROM articles ORDER BY id').all();
for (const r of rows) {
  console.log(`[${r.id}] (${r.status}, len=${r.len}) ${r.slug}`);
}

const manifestPath = 'storage/experimental-media/candidates-manifest.json';
if (fs.existsSync(manifestPath)) {
  const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  console.log('\n=== CANDIDATES IN STORAGE MANIFEST ===');
  const candidates = m.candidates || m;
  for (const [k, v] of Object.entries(candidates)) {
    if (k.includes('9999') || k.includes('10000') || k.includes('9993') || k.includes('balkon')) {
      console.log(`- ${k}: slot=${v.slot}, path=${v.local_path}, status=${v.validation_status}`);
    }
  }
}
