const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const d1Path = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const db = new DatabaseSync(d1Path);

console.log('=== ARTICLE 10000 POST-CORRECTION STATE ===');
const art = db.prepare('SELECT id, slug, status, content_hash, featured_image, image_alt FROM articles WHERE id = ?').get(10000);
console.log('Article:', art);

console.log('\n=== LATEST APPROVALS PER TARGET/SLOT ===');
const approvals = db.prepare('SELECT id, approved_by, approval_status, approved_content_hash, notes, created_at FROM article_editorial_approvals WHERE article_id = ? ORDER BY id DESC LIMIT 10').all(10000);
approvals.forEach(a => {
  let meta = {};
  try { meta = JSON.parse(a.notes); } catch {}
  console.log(`[ID ${a.id}] Status: ${a.approval_status} | Target: ${meta.target || 'general'} | Slot: ${meta.slot_key || '-'} | By: ${a.approved_by} | Reason: ${(meta.reason || '').slice(0, 60)}`);
});

console.log('\n=== ACTIVE MEDIA OCCUPANTS ===');
const media = db.prepare('SELECT id, slot_key, asset_id, role, is_active FROM article_media WHERE article_id = ? AND is_active = 1').all(10000);
media.forEach(m => console.log(`Slot: ${m.slot_key} | Asset: ${m.asset_id} | Role: ${m.role} | Active: ${m.is_active}`));
