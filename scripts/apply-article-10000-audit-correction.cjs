const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const d1Path = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const db = new DatabaseSync(d1Path);

const articleId = 10000;
const contentHash = '511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380';
const originalAssetId = 'ast_12c972d970a4db3a6fc0a0ba';
const originalFeaturedUrl = '/experimental-media/candidate-10000-sdxl-lightning.jpg';
const originalAlt = 'Interior rumah tropis modern berlebar 6 meter dengan bukaan taman kering di ruang tengah dan pintu kaca geser.';

console.log('--- Applying Append-Only Forensic Correction for Article #10000 ---');

// 1. Restore articles table metadata
db.prepare('UPDATE articles SET featured_image = ?, image_alt = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
  .run(originalFeaturedUrl, originalAlt, articleId);

// 2. Restore active occupant in article_media
db.prepare("UPDATE article_media SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE article_id = ? AND role = 'featured'")
  .run(articleId);
db.prepare('UPDATE article_media SET is_active = 1, updated_at = CURRENT_TIMESTAMP WHERE article_id = ? AND asset_id = ?')
  .run(articleId, originalAssetId);

// 3. Append revocation audit records
const corrections = [
  {
    target: 'text',
    notes: JSON.stringify({
      target: 'text',
      decision: 'REVOKED',
      action: 'REVOKE_UNAUTHORIZED_TEST_DECISION',
      reason: 'Audit integritas P0: Mencabut persetujuan naskah otomatis/sintetik sebelumnya (ID 8). Mengembalikan status naskah ke NOT_REVIEWED murni menunggu interaksi manual owner.'
    })
  },
  {
    target: 'media',
    slot_key: 'featured',
    notes: JSON.stringify({
      target: 'media',
      slot_key: 'featured',
      decision: 'REVOKED',
      action: 'REVOKE_UNAUTHORIZED_TEST_DECISION',
      reason: 'Audit integritas P0: Mencabut penolakan/persetujuan cover otomatis/sintetik sebelumnya (ID 7, 9, 12). Mengembalikan status featured cover ke NEEDS_DECISION murni menunggu interaksi manual owner.'
    })
  },
  {
    target: 'media',
    slot_key: 'inline_comparative_visual_1',
    notes: JSON.stringify({
      target: 'media',
      slot_key: 'inline_comparative_visual_1',
      decision: 'REVOKED',
      action: 'REVOKE_UNAUTHORIZED_TEST_DECISION',
      reason: 'Audit integritas P0: Mencabut persetujuan media pengujian browser (ID 11). Mengembalikan status slot ke NEEDS_DECISION.'
    })
  },
  {
    target: 'media',
    slot_key: 'inline_section_detail_1',
    notes: JSON.stringify({
      target: 'media',
      slot_key: 'inline_section_detail_1',
      decision: 'REVOKED',
      action: 'REVOKE_UNAUTHORIZED_TEST_DECISION',
      reason: 'Audit integritas P0: Mencabut persetujuan media pengujian browser (ID 10). Mengembalikan status slot ke NEEDS_DECISION.'
    })
  }
];

for (const c of corrections) {
  db.prepare(`
    INSERT INTO article_editorial_approvals (
      article_id, approved_by, approved_role, approval_status,
      approved_content_hash, approved_asset_id, notes, created_at, updated_at
    ) VALUES (?, 'System Audit / Antigravity', 'editor_in_chief', 'REVOKED', ?, '', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).run(articleId, contentHash, c.notes);
}

// 4. Update media_promotion_approvals to ensure revoked
db.prepare("UPDATE media_promotion_approvals SET status = 'REVOKED' WHERE article_id = ?").run(articleId);

console.log('✓ Successfully applied audit correction records.');
