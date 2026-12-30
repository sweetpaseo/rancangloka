import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

const D1_DB_PATH = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const CANARY_SLUG = 'lokamedia-manual-promotion-canary-human-local-only';
const CANARY_TITLE = 'LokaMedia Manual Promotion Canary — Human Local Only';
const CANARY_CONTENT_MD = '# Human Acceptance Canary\n\nKonten verifikasi penerimaan manusia lokal.';
const CANARY_CONTENT_HTML = '<h1>Human Acceptance Canary</h1><p>Konten verifikasi penerimaan manusia lokal.</p>';
const CANARY_CONTENT_HASH = 'd4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5';
const CANARY_PUBLISHED_AT = '2026-10-11 10:00:00';
const PLACEHOLDER_IMAGE = '/media/images/placeholder_human_canary.webp';
const PLACEHOLDER_ALT = 'Placeholder Featured Image';

const db = new DatabaseSync(D1_DB_PATH);

// Clean previous canary data
db.prepare('DELETE FROM media_promotion_approvals WHERE article_slug = ?').run(CANARY_SLUG);
const existingArt = db.prepare('SELECT id FROM articles WHERE slug = ?').get(CANARY_SLUG);
if (existingArt) {
  db.prepare('DELETE FROM article_media WHERE article_id = ?').run(existingArt.id);
  db.prepare('DELETE FROM articles WHERE id = ?').run(existingArt.id);
}
db.prepare("DELETE FROM media_assets WHERE asset_id = 'ast_placeholder_human_canary'").run();

// Insert Canary Article
db.prepare(`
  INSERT INTO articles (
    slug, title, description, content_md, content_html, featured_image, image_alt,
    status, content_hash, published_at, updated_at
  ) VALUES (?, ?, 'Deskripsi pengujian canary manual', ?, ?, ?, ?, 'published', ?, ?, ?)
`).run(
  CANARY_SLUG,
  CANARY_TITLE,
  CANARY_CONTENT_MD,
  CANARY_CONTENT_HTML,
  PLACEHOLDER_IMAGE,
  PLACEHOLDER_ALT,
  CANARY_CONTENT_HASH,
  CANARY_PUBLISHED_AT,
  CANARY_PUBLISHED_AT
);

const newArt = db.prepare('SELECT * FROM articles WHERE slug = ?').get(CANARY_SLUG);
console.log('Canary Article Inserted: id =', newArt.id, 'slug =', newArt.slug);

// Insert Placeholder Asset
db.prepare(`
  INSERT INTO media_assets (
    asset_id, source_type, storage_key, public_url, mime_type, width, height, file_size, sha256, alt_text, status
  ) VALUES (
    'ast_placeholder_human_canary', 'manual_upload',
    'media/images/placeholder_human_canary.webp', '/media/images/placeholder_human_canary.webp',
    'image/webp', 1200, 675, 8000, 'placeholder_human_canary_sha256', ?, 'VALIDATED'
  )
`).run(PLACEHOLDER_ALT);

// Insert Active Featured Relationship
db.prepare(`
  INSERT INTO article_media (
    article_id, asset_id, role, slot_key, is_active, sort_order
  ) VALUES (?, 'ast_placeholder_human_canary', 'featured', 'featured', 1, 0)
`).run(newArt.id);

console.log('Canary Setup Complete:');
console.log('Slug:', CANARY_SLUG);
console.log('Content Hash:', CANARY_CONTENT_HASH);
console.log('Status:', newArt.status);
console.log('Published At:', CANARY_PUBLISHED_AT);
console.log('Placeholder Featured Image:', PLACEHOLDER_IMAGE);

// Copy or ensure harmless test image is ready in artifacts
const srcImage = path.resolve('artifacts/canary-promotion-test-800x450.webp');
const dstImage = path.resolve('artifacts/human-canary-candidate-800x450.webp');
fs.copyFileSync(srcImage, dstImage);
const imgBytes = fs.readFileSync(dstImage);
const imgSha = crypto.createHash('sha256').update(imgBytes).digest('hex');
console.log('Harmless Canary Candidate Ready at:', dstImage);
console.log('Candidate Dimensions: 800x450');
console.log('Candidate MIME: image/webp');
console.log('Candidate Byte Size:', imgBytes.byteLength);
console.log('Candidate SHA-256:', imgSha);
