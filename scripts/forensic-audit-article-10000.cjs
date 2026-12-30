const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const d1Path = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const db = new DatabaseSync(d1Path);

console.log('=== ARTICLE ROW ===');
console.log(db.prepare('SELECT id, slug, status, content_hash, featured_image, image_alt FROM articles WHERE id = ?').get(10000));

console.log('\n=== APPROVALS (ALL) ===');
const approvals = db.prepare('SELECT * FROM article_editorial_approvals WHERE article_id = ? ORDER BY id ASC').all(10000);
approvals.forEach(a => {
  console.log(`[ID ${a.id}] ${a.created_at} | Status: ${a.approval_status} | By: ${a.approved_by} | Role: ${a.approved_role} | Hash: ${a.approved_content_hash.slice(0, 10)}... | Asset: ${a.approved_asset_id} | Notes: ${a.notes}`);
});

console.log('\n=== ARTICLE MEDIA (ALL) ===');
const am = db.prepare('SELECT * FROM article_media WHERE article_id = ? ORDER BY id ASC').all(10000);
am.forEach(m => console.log(`[ID ${m.id}] Slot: ${m.slot_key} | Asset: ${m.asset_id} | Role: ${m.role} | Active: ${m.is_active}`));

console.log('\n=== MEDIA ASSETS (MATCHING) ===');
const assets = db.prepare("SELECT asset_id, storage_key, public_url, sha256, alt_text, status, role FROM media_assets WHERE asset_id LIKE '%10000%' OR asset_id LIKE '%cover%' OR asset_id LIKE '%ast_up%' OR asset_id IN (SELECT asset_id FROM article_media WHERE article_id = 10000)").all();
assets.forEach(x => console.log(x));
