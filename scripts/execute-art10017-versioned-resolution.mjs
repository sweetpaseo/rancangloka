import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const rootDir = path.resolve('storage/masters/art10017');
const derivativesDir = path.resolve('public/media/articles/10017/derivatives');
const stagingBucket = 'rancangloka-media-staging';

async function main() {
  console.log('=== STARTING ART10017 VERSIONED ASSET RESOLUTION ===');

  // 1. Prepare versioned derivatives
  console.log('1. Processing versioned WebP derivatives via sharp...');

  // Watermark helper
  const watermarkSvg = (width, height) => Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <style>
        .wm { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 14px; font-weight: 600; fill: rgba(255, 255, 255, 0.72); }
      </style>
      <text x="${width - 30}" y="${height - 25}" text-anchor="end" class="wm">rancangloka.com</text>
    </svg>
  `);

  // A. Cover Hero V3 (Cropped from cand_10017_kling_cover_v2 to focus tightly on the central drywall partition)
  const coverMasterPath = path.resolve('storage/experimental-media/candidates/cand_10017_kling_cover_v2.png');
  const coverV3Buf = await sharp(coverMasterPath)
    .extract({ left: 600, top: 150, width: 1520, height: 1200 })
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  const coverV3File = 'art10017_v3_cover_hero_1200w.webp';
  fs.writeFileSync(path.join(derivativesDir, coverV3File), coverV3Buf);

  // B. Inline 3 Sealant V3 (Derived from cand_10017_kling_inline_acoustic_sealant_v2)
  const sealantMasterPath = path.resolve('storage/experimental-media/candidates/cand_10017_kling_inline_acoustic_sealant_v2.png');
  const sealantV3Buf = await sharp(sealantMasterPath)
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  const sealantV3File = 'art10017_v3_inline_perimeter_sealant_1200w.webp';
  fs.writeFileSync(path.join(derivativesDir, sealantV3File), sealantV3Buf);

  // C. Inline 4 Pre-closing V3 (Derived from cand_10017_kling_inline_pre_closing_finished_v2)
  const preclosingMasterPath = path.resolve('storage/experimental-media/candidates/cand_10017_kling_inline_pre_closing_finished_v2.png');
  const preclosingV3Buf = await sharp(preclosingMasterPath)
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  const preclosingV3File = 'art10017_v3_inline_pre_closing_decision_1200w.webp';
  fs.writeFileSync(path.join(derivativesDir, preclosingV3File), preclosingV3Buf);

  console.log('Derivatives created locally.');

  // 2. Upload to Cloudflare R2 Staging with versioned keys
  console.log('2. Uploading versioned WebPs to Cloudflare R2 Staging...');
  const uploads = [
    { file: coverV3File, key: `articles/10017/derivatives/${coverV3File}` },
    { file: sealantV3File, key: `articles/10017/derivatives/${sealantV3File}` },
    { file: preclosingV3File, key: `articles/10017/derivatives/${preclosingV3File}` }
  ];

  for (const u of uploads) {
    const localPath = path.join(derivativesDir, u.file);
    const cmd = `npx wrangler r2 object put "${stagingBucket}/${u.key}" --file="${localPath}" --content-type="image/webp" --remote`;
    execSync(cmd, { stdio: 'pipe' });
    console.log(`  -> Uploaded ${u.key}`);
  }

  // 3. Update Canonical Manuscript with qualitative acoustic performance (Task 6)
  console.log('3. Updating manuscript with qualitative acoustic explanation (no bare STC range)...');
  const manuscriptPath = path.resolve('storage/masters/art10017/manuscript_clean_revised.md');
  let content = fs.readFileSync(manuscriptPath, 'utf8');

  // Revised qualitative STC sentence
  const oldStc = 'Dalam pengujian laboratorium akustik berstandar ASTM E90 (seperti katalog GA-600 Gypsum Association), susunan partisi rangka baja ringan 75 milimeter dengan insulasi wol mineral 50 milimeter serta penutup papan gipsum 12 milimeter di kedua sisi teruji meraih peringkat Sound Transmission Class (STC) 45 hingga 48. Perlu dicatat, STC adalah angka indeks komparasi di ruang uji kedap laboratorium, bukan desibel peredaman langsung di lapangan.';
  const newStc = 'Dalam pengujian laboratorium akustik (seperti standar uji ASTM E90 dan katalog GA-600 Gypsum Association File WP 1052 / WP 1053), susunan partisi gipsum berinsulasi wol mineral terbukti mampu meredam suara percakapan biasa antarkamar secara efektif. Perlu dipahami bahwa peringkat mutu laboratorium bukanlah angka penurunan desibel langsung pada dinding rumah nyata, dan getaran dentuman bas frekuensi rendah tetap membutuhkan pemutusan rambatan getaran mekanis yang lebih menyeluruh.';

  content = content.replace(oldStc, newStc);
  fs.writeFileSync(manuscriptPath, content, 'utf8');

  const renderedHtml = await renderArticleMarkdownSafely(content);
  const contentHash = computeCanonicalContentHash(content);

  // 4. Update Staging D1 Database & Settings Visual Manifest
  console.log('4. Updating D1 staging database & visual manifest...');

  const sqlFile = path.resolve('storage/masters/art10017/patch_versioned_media_and_stc.sql');
  const sql = [
    `-- Update media_assets with versioned URLs`,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${coverV3File}',`,
    `  public_url = '/media/articles/10017/derivatives/${coverV3File}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_cover_v2';`,
    ``,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${sealantV3File}',`,
    `  public_url = '/media/articles/10017/derivatives/${sealantV3File}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_inline_acoustic_sealant_v2';`,
    ``,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${preclosingV3File}',`,
    `  public_url = '/media/articles/10017/derivatives/${preclosingV3File}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_inline_pre_closing_finished_v2';`,
    ``,
    `-- Update articles table`,
    `UPDATE articles SET`,
    `  featured_image = '/media/articles/10017/derivatives/${coverV3File}',`,
    `  content_md = '${content.replace(/'/g, "''")}',`,
    `  content_html = '${renderedHtml.replace(/'/g, "''")}',`,
    `  content_hash = '${contentHash}',`,
    `  status = 'draft',`,
    `  manual_hold = 1,`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE id = 17;`,
    ``,
    `-- Update visual manifest in settings table`,
    `UPDATE settings SET`,
    `  value = json_set(value,`,
    `    '$.featured.src', '/media/articles/10017/derivatives/${coverV3File}',`,
    `    '$.visual_items[2].storage_key', '/media/articles/10017/derivatives/${sealantV3File}',`,
    `    '$.visual_items[3].storage_key', '/media/articles/10017/derivatives/${preclosingV3File}',`,
    `    '$.content_hash', '${contentHash}'`,
    `  ),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:cara-membuat-partisi-drywall-kedap-suara-antarkamar');`
  ].join('\n');

  fs.writeFileSync(sqlFile, sql, 'utf8');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}" --yes`, { stdio: 'pipe' });
  console.log('D1 staging successfully updated with versioned keys.');

  // 5. Download and verify each public URL directly from Cloudflare CDN
  console.log('\n5. Downloading each public CDN URL and verifying response & cache status...');
  const baseUrl = 'https://rancangloka-staging.chandrajoyko.workers.dev';
  const testUrls = [
    { slot: 'Cover Hero', url: `${baseUrl}/media/articles/10017/derivatives/${coverV3File}`, local: path.join(derivativesDir, coverV3File) },
    { slot: 'Inline 3 Sealant', url: `${baseUrl}/media/articles/10017/derivatives/${sealantV3File}`, local: path.join(derivativesDir, sealantV3File) },
    { slot: 'Inline 4 Pre-Closing', url: `${baseUrl}/media/articles/10017/derivatives/${preclosingV3File}`, local: path.join(derivativesDir, preclosingV3File) }
  ];

  for (const t of testUrls) {
    const res = await fetch(t.url);
    const buf = Buffer.from(await res.arrayBuffer());
    const cdnSha = crypto.createHash('sha256').update(buf).digest('hex');
    const localBuf = fs.readFileSync(t.local);
    const localSha = crypto.createHash('sha256').update(localBuf).digest('hex');

    console.log(`\n[${t.slot}]`);
    console.log('  URL:            ', t.url);
    console.log('  HTTP Status:    ', res.status);
    console.log('  CF-Cache-Status:', res.headers.get('cf-cache-status'));
    console.log('  CDN Bytes:      ', buf.length);
    console.log('  CDN SHA256:     ', cdnSha);
    console.log('  Local SHA256:   ', localSha);
    console.log('  Exact Match:    ', cdnSha === localSha ? 'YES (100% IDENTICAL)' : 'NO');
  }

  // 6. Generate fresh reader preview token
  const token = await createReaderPreviewToken('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 17);
  const previewUrl = `${baseUrl}/admin/preview/cara-membuat-partisi-drywall-kedap-suara-antarkamar?preview_token=${token}`;
  console.log('\nFinal Reader Preview URL:', previewUrl);

  console.log('=== EXECUTION COMPLETE ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
