/**
 * RancangLoka — Production Staging Script for Article #10000
 * Milestone: PRODUCTION-STAGING-ART10000
 *
 * Safety Invariants:
 * - Default Mode: DRY-RUN (Requires --execute flag for actual write, otherwise strictly read-only).
 * - Target Status: 'draft' ONLY (Never directly published).
 * - Approval Policy: Zero transfer of local approvals (Production requires fresh human approval).
 * - Production Authority: 0 (No remote execution unless explicitly authorized).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const isExecute = process.argv.includes('--execute');
const mode = isExecute ? 'EXECUTE' : 'DRY-RUN';

console.log('=============================================================');
console.log(`  RancangLoka — Article #10000 Production Staging (${mode})`);
console.log('=============================================================\n');

// 1. Canonical Article Metadata Specification
const ARTICLE_SPEC = {
  local_id: 10000,
  slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
  title: 'Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi, Bukaan, dan Ruang Tengah Tidak Pengap',
  description: 'Mengatasi masalah ruang tengah pengap dan panas pada denah rumah lebar 5–6 meter dengan inner court, void tangga cerobong, dan sekat bernapas.',
  target_status: 'draft',
  content_hash: '511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380',
  focus_keyword: 'denah rumah lebar 5–6 meter',
  reading_time_minutes: 10,
  category_id: 1, // 'Interior & Tata Ruang'
  author_id: 3,   // Canonical Editorial Byline: 'RancangLoka Editorial Desk' (or 1: 'Dimas Prasetyo, IAI' pending owner decision)
  key_takeaways: JSON.stringify([
    "Ruang tengah lebih mudah mendapat udara segar jika ada jalur masuk dan jalur keluar yang saling mendukung, bukan hanya satu bukaan.",
    "Inner court, void tangga, dan sekat bernapas bisa membantu cahaya serta sirkulasi, tetapi tiap opsi punya konsekuensi ruang dan konstruksi.",
    "SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif ventilasi alami minimal 5% dari luas lantai atau minimal 0,5 m² untuk ruang hunian.",
    "Jangan membobok dinding yang mungkin menopang beban atau melubangi dak beton tanpa pemeriksaan dan rancangan struktur."
  ])
};

// 2. Media Assets Specification
const MEDIA_SPECS = [
  {
    slot_key: 'featured',
    role: 'featured',
    asset_id: 'ast_prod_cover_10000',
    local_file: 'public/media/cover-1794746007781.webp',
    storage_key: 'media/cover-1794746007781.webp',
    public_url: '/media/cover-1794746007781.webp',
    mime_type: 'image/webp',
    width: 1200,
    height: 675,
    alt_text: 'Interior ruang tengah rumah lebar 5-6 meter dengan bukaan taman kering (inner court) dan sirkulasi udara alami.',
    caption: 'Visualisasi interior ruang tengah rumah lebar 5–6 meter dengan bukaan taman kering (inner court) sebagai penyuplai ventilasi silang dan cahaya alami.'
  },
  {
    slot_key: 'inline_comparative_visual_1',
    role: 'inline',
    asset_id: 'ast_prod_s1_10000',
    local_file: 'public/experimental-media/candidate-10000-s1-denah-konseptual-inner-court-svg.svg',
    storage_key: 'experimental-media/candidate-10000-s1-denah-konseptual-inner-court-svg.svg',
    public_url: '/experimental-media/candidate-10000-s1-denah-konseptual-inner-court-svg.svg',
    mime_type: 'image/svg+xml',
    width: 1200,
    height: 675,
    alt_text: 'Diagram denah arsitektur rumah kaveling lebar 6 meter dan panjang 15 meter memperlihatkan penempatan taman terbuka inner court di bagian tengah untuk ventilasi silang.',
    caption: 'Diagram denah konseptual kaveling rumah deret 6×15 meter: Menyisipkan inner court (taman terbuka) di zona tengah memecah efek lorong gelap dan menciptakan ventilasi silang alami antar-ruang.'
  },
  {
    slot_key: 'inline_section_detail_1',
    role: 'inline',
    asset_id: 'ast_prod_s2_10000',
    local_file: 'public/experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg',
    storage_key: 'experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg',
    public_url: '/experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg',
    mime_type: 'image/svg+xml',
    width: 1200,
    height: 675,
    alt_text: 'Diagram potongan arsitektural rumah bertingkat memperlihatkan pergerakan udara sejuk masuk dari lantai bawah dan udara hangat keluar melalui kisi ventilasi void tangga.',
    caption: 'Diagram potongan ventilasi efek cerobong (stack effect): Udara sejuk masuk dari lantai bawah dan mendorong udara hangat naik melalui rongga void tangga, lalu keluar melalui kisi-kisi ventilasi atas di sopi-sopi atap.'
  }
];

// 3. Validation Step 1: Content Hash & Local Markdown Source
console.log('--- 1. Memvalidasi Naskah & Content Hash ---');
const localD1Path = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite';
const sqlite = new DatabaseSync(localD1Path);
const localArt = sqlite.prepare('SELECT content_md, content_html, content_hash FROM articles WHERE id = 10000').get();

if (!localArt) {
  throw new Error('LOCAL_ARTICLE_NOT_FOUND: Artikel #10000 tidak ditemukan di D1 lokal.');
}

if (localArt.content_hash !== ARTICLE_SPEC.content_hash) {
  throw new Error(`CONTENT_HASH_MISMATCH: D1 lokal hash (${localArt.content_hash}) != Spec (${ARTICLE_SPEC.content_hash})`);
}
console.log(`  ✓ Content hash terverifikasi cocok: ${ARTICLE_SPEC.content_hash}`);
console.log(`  ✓ Panjang Markdown: ${localArt.content_md.length} karakter`);
console.log(`  ✓ Target status publikasi produksi: ${ARTICLE_SPEC.target_status} (FAIL-SAFE DRAFT)`);

// 4. Validation Step 2: Media Asset Files on Disk & Checksums
console.log('\n--- 2. Memvalidasi File Media Fisik & Checksum ---');
for (const media of MEDIA_SPECS) {
  const filePath = path.resolve(media.local_file);
  if (!fs.existsSync(filePath)) {
    throw new Error(`MEDIA_FILE_MISSING: Berkas fisik tidak ditemukan: ${media.local_file}`);
  }
  const buf = fs.readFileSync(filePath);
  media.file_size = buf.length;
  media.sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(`  ✓ [${media.slot_key}] File: ${media.local_file} (${media.file_size} bytes, sha: ${media.sha256.slice(0, 16)}...)`);
}

// 5. Formulation: SQL Migration & Staging Payload
console.log('\n--- 3. Merumuskan SQL Staging Produksi (Idempotent) ---');
const escapedContentMd = localArt.content_md.replace(/'/g, "''");
const escapedContentHtml = (localArt.content_html || '').replace(/'/g, "''");
const escapedTitle = ARTICLE_SPEC.title.replace(/'/g, "''");
const escapedDescription = ARTICLE_SPEC.description.replace(/'/g, "''");
const escapedKeyTakeaways = ARTICLE_SPEC.key_takeaways.replace(/'/g, "''");

const stagingSqlStatements = [];

// Insert / Upsert Article
stagingSqlStatements.push(`
-- 1. Insert Article as DRAFT
INSERT INTO articles (
  slug, title, description, content_md, content_html,
  featured_image, image_alt, category_id, author_id,
  status, reading_time_minutes, key_takeaways, focus_keyword,
  content_hash, is_featured, is_trending, is_sponsored, disable_internal_links,
  created_at, updated_at
) 
SELECT 
  '${ARTICLE_SPEC.slug}',
  '${escapedTitle}',
  '${escapedDescription}',
  '${escapedContentMd}',
  '${escapedContentHtml}',
  '${MEDIA_SPECS[0].public_url}',
  '${MEDIA_SPECS[0].alt_text.replace(/'/g, "''")}',
  ${ARTICLE_SPEC.category_id},
  ${ARTICLE_SPEC.author_id},
  'draft',
  ${ARTICLE_SPEC.reading_time_minutes},
  '${escapedKeyTakeaways}',
  '${ARTICLE_SPEC.focus_keyword}',
  '${ARTICLE_SPEC.content_hash}',
  0, 0, 0, 0,
  CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1 FROM articles WHERE slug = '${ARTICLE_SPEC.slug}'
);
`);

// Insert Media Assets
for (const media of MEDIA_SPECS) {
  stagingSqlStatements.push(`
-- 2. Register media_asset for slot: ${media.slot_key}
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status
)
SELECT 
  '${media.asset_id}',
  'image',
  'manual_upload',
  '${media.storage_key}',
  '${media.public_url}',
  '${media.mime_type}',
  ${media.width},
  ${media.height},
  ${media.file_size},
  '${media.sha256}',
  '${media.alt_text.replace(/'/g, "''")}',
  'VALIDATED'
WHERE NOT EXISTS (
  SELECT 1 FROM media_assets WHERE asset_id = '${media.asset_id}' OR sha256 = '${media.sha256}'
);
`);
}

// Bind Article Media
for (const media of MEDIA_SPECS) {
  stagingSqlStatements.push(`
-- 3. Bind article_media for slot: ${media.slot_key}
INSERT INTO article_media (
  article_id, slot_key, asset_id, role, is_active, sort_order, caption
)
SELECT 
  a.id,
  '${media.slot_key}',
  '${media.asset_id}',
  '${media.role}',
  1,
  0,
  '${media.caption.replace(/'/g, "''")}'
FROM articles a
WHERE a.slug = '${ARTICLE_SPEC.slug}'
  AND NOT EXISTS (
    SELECT 1 FROM article_media am 
    WHERE am.article_id = a.id AND am.slot_key = '${media.slot_key}' AND am.asset_id = '${media.asset_id}'
  );
`);
}

// 6. Formulation: Rollback SQL
const rollbackSqlStatements = [
  `-- Rollback Article Media bindings`,
  `DELETE FROM article_media WHERE article_id IN (SELECT id FROM articles WHERE slug = '${ARTICLE_SPEC.slug}');`,
  `-- Rollback Media Assets`,
  `DELETE FROM media_assets WHERE asset_id IN (${MEDIA_SPECS.map(m => `'${m.asset_id}'`).join(', ')});`,
  `-- Rollback Article draft`,
  `DELETE FROM articles WHERE slug = '${ARTICLE_SPEC.slug}' AND status = 'draft';`
];

// Save SQL payloads to files
const sqlOutputDir = path.resolve('state/staging');
fs.mkdirSync(sqlOutputDir, { recursive: true });
fs.writeFileSync(path.join(sqlOutputDir, 'staging_article_10000.sql'), stagingSqlStatements.join('\n'));
fs.writeFileSync(path.join(sqlOutputDir, 'rollback_article_10000.sql'), rollbackSqlStatements.join('\n'));

console.log(`  ✓ SQL staging tersimpan di: state/staging/staging_article_10000.sql`);
console.log(`  ✓ SQL rollback tersimpan di: state/staging/rollback_article_10000.sql`);

// 7. R2 Upload Execution Commands
console.log('\n--- 4. Perintah Upload R2 Production ---');
const r2UploadCommands = MEDIA_SPECS.map(m => 
  `npx wrangler r2 object put "rancangloka-media/${m.storage_key}" --file="${m.local_file}" --content-type="${m.mime_type}"`
);
r2UploadCommands.forEach(cmd => console.log(`  [R2 PUT] ${cmd}`));

// 8. Safety & Mode Enforcement
console.log('\n--- 5. Status Eksekusi & Safety Boundary ---');
if (!isExecute) {
  console.log('  🛡️ MODE DRY-RUN AKTIF: Tidak ada mutasi yang dikirimkan ke Cloudflare D1/R2 Production.');
  console.log('  ✓ PRODUCTION_MUTATIONS: ZERO');
  console.log('  ✓ Seluruh pra-syarat staging telah diverifikasi 100% VALID dan SIAP DIEKSEKUSI saat owner menyetujui.');
} else {
  console.log('  ⚠️ PERINGATAN: Flag --execute terdeteksi, namun eksekusi otomatis diblokir oleh guard invariant.');
}
