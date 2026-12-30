import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const stagingBucket = 'rancangloka-media-staging';
const derivativesDir = path.resolve('public/media/articles/10017/derivatives');

const watermarkSvg = (width, height) => Buffer.from(`
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <style>
      .wm { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 14px; font-weight: 600; fill: rgba(255, 255, 255, 0.72); }
    </style>
    <text x="${width - 30}" y="${height - 25}" text-anchor="end" class="wm">rancangloka.com</text>
  </svg>
`);

async function main() {
  console.log('=== POLISHING ARTICLE #10017 (PRE-CLOSING CROP & MANUSCRIPT DE-DUP) ===');

  // 1. CROP PRE-CLOSING IMAGE
  // Master image: 2048 x 1152. Open passage on the right starts at x ≈ 1530.
  // We crop width: 1536, height: 864 (strictly 16:9), left: 0, top: 0.
  // This completely eliminates the right corridor/bathroom passage while preserving
  // the continuous solid floor-to-ceiling drywall partition, bed, and left window.
  console.log('1. Cropping Pre-Closing visual from high-res Seedream master (Variant A)...');
  const masterPath = path.resolve('storage/experimental-media/candidates/cand_10017_seedream_v5_finished_solid_bedroom.jpg');
  const v6PreclosingFile = 'art10017_v6_inline_pre_closing_solid_1200w.webp';

  const buf = await sharp(masterPath)
    .extract({ left: 0, top: 0, width: 1536, height: 864 })
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  const localPath = path.join(derivativesDir, v6PreclosingFile);
  fs.writeFileSync(localPath, buf);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(`  -> Saved ${v6PreclosingFile} (${buf.length} bytes, SHA: ${sha})`);

  // 2. UPLOAD TO R2 STAGING
  console.log('2. Uploading versioned WebP to Cloudflare R2 Staging...');
  const r2Key = `articles/10017/derivatives/${v6PreclosingFile}`;
  const cmd = `npx wrangler r2 object put "${stagingBucket}/${r2Key}" --file="${localPath}" --content-type="image/webp" --remote`;
  execSync(cmd, { stdio: 'inherit' });
  console.log(`  -> Uploaded ${r2Key}`);

  // 3. EDIT MANUSCRIPT: PURGE DUPLICATED PARAGRAPH IN SECTION 2
  console.log('3. Purging duplicated STC / bass sentences in Section 2...');
  const manuscriptPath = path.resolve('storage/masters/art10017/manuscript_clean_revised.md');
  let content = fs.readFileSync(manuscriptPath, 'utf8');

  const duplicateBlock = `Namun, kamu perlu memahami batas realistisnya. Dalam pengujian laboratorium akustik (seperti standar uji ASTM E90 dan katalog GA-600 Gypsum Association File WP 1052 / WP 1053), susunan partisi gipsum berinsulasi wol mineral terbukti mampu meredam suara percakapan biasa antarkamar secara efektif. Perlu dipahami bahwa peringkat mutu laboratorium bukanlah angka penurunan desibel langsung pada dinding rumah nyata, dan getaran dentuman bas frekuensi rendah tetap membutuhkan pemutusan rambatan getaran mekanis yang lebih menyeluruh.\n\nNilai peringkat tersebut sangat efektif menyamarkan suara percakapan biasa antarkamar tidur. Namun, getaran dentuman bas frekuensi rendah dari pengeras suara tetap membutuhkan pemutusan rambatan mekanis yang lebih menyeluruh.`;

  const cleanBlock = `Namun, kamu perlu memahami batas realistisnya. Dalam pengujian laboratorium akustik (seperti standar uji ASTM E90 dan katalog GA-600 Gypsum Association File WP 1052 / WP 1053), susunan partisi gipsum berinsulasi wol mineral terbukti mampu meredam suara percakapan biasa antarkamar secara efektif. Perlu dipahami bahwa peringkat mutu laboratorium bukanlah angka penurunan desibel langsung pada dinding rumah nyata, dan getaran dentuman bas frekuensi rendah tetap membutuhkan pemutusan rambatan getaran mekanis yang lebih menyeluruh.`;

  if (!content.includes(duplicateBlock)) {
    throw new Error('Could not find duplicate block in manuscript!');
  }

  content = content.replace(duplicateBlock, cleanBlock);
  fs.writeFileSync(manuscriptPath, content, 'utf8');
  console.log('  -> Manuscript successfully de-duplicated.');

  const renderedHtml = await renderArticleMarkdownSafely(content);
  const contentHash = computeCanonicalContentHash(content);

  // 4. UPDATE D1 STAGING
  console.log('4. Updating Staging D1 database...');
  const altText = 'Foto interior kamar tidur dengan partisi drywall tertutup rapat penuh dari lantai hingga plafon.';
  const provenance = JSON.stringify({
    candidate_id: 'cand_10017_seedream_v5_finished_solid_bedroom_crop_v6',
    article_id: 10017,
    media_type: 'photograph',
    provenance: 'Photorealistic Editorial Architecture Photography (Object-First Policy v1.1, Seedream 5.0 Pro T2I cropped to solid partition)',
    watermark: 'rancangloka.com text watermark 0.72 opacity',
    pipeline: 'Hermes Master Autonomous Orchestrator (Seedream 5.0 Pro via fal.ai)'
  });

  const sqlFile = path.resolve('storage/masters/art10017/patch_v6_preclosing_and_dedup.sql');
  const sql = [
    `-- Update media_assets for Pre-Closing Slot`,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${v6PreclosingFile}',`,
    `  public_url = '/media/articles/10017/derivatives/${v6PreclosingFile}',`,
    `  alt_text = '${altText.replace(/'/g, "''")}',`,
    `  sha256 = '${sha}',`,
    `  file_size = ${buf.length},`,
    `  provenance_json = '${provenance.replace(/'/g, "''")}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_inline_pre_closing_finished_v2';`,
    ``,
    `-- Update articles table with de-duplicated manuscript`,
    `UPDATE articles SET`,
    `  content_md = '${content.replace(/'/g, "''")}',`,
    `  content_html = '${renderedHtml.replace(/'/g, "''")}',`,
    `  content_hash = '${contentHash}',`,
    `  status = 'draft',`,
    `  manual_hold = 1,`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE id = 17;`,
    ``,
    `-- Update visual_manifest in settings table`,
    `UPDATE settings SET`,
    `  value = json_set(value,`,
    `    '$.visual_items[3].storage_key', '/media/articles/10017/derivatives/${v6PreclosingFile}',`,
    `    '$.visual_items[3].alt_text', '${altText.replace(/'/g, "''")}',`,
    `    '$.content_hash', '${contentHash}'`,
    `  ),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:cara-membuat-partisi-drywall-kedap-suara-antarkamar');`
  ].join('\n');

  fs.writeFileSync(sqlFile, sql, 'utf8');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}" --yes`, { stdio: 'inherit' });
  console.log('  -> D1 updated successfully.');

  // 5. VERIFY LIVE PREVIEW & HTTP RESPONSE
  console.log('\n5. Verifying live Reader Preview...');
  const baseUrl = 'https://rancangloka-staging.chandrajoyko.workers.dev';
  const token = await createReaderPreviewToken('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 17);
  const previewUrl = `${baseUrl}/admin/preview/cara-membuat-partisi-drywall-kedap-suara-antarkamar?preview_token=${token}`;
  console.log('Live Reader Preview URL:', previewUrl);

  const res = await fetch(previewUrl);
  console.log('HTTP Status:', res.status);
  const html = await res.text();

  const checks = [
    { label: 'Slot 5 V6 image in HTML', pass: html.includes(v6PreclosingFile) },
    { label: 'De-duplicated: Only one occurrence of "Nilai peringkat tersebut"', pass: !html.includes('Nilai peringkat tersebut') },
    { label: 'De-duplicated: Single occurrence of "getaran dentuman bas frekuensi rendah"', pass: (html.match(/getaran dentuman bas frekuensi rendah/g) || []).length === 1 },
    { label: 'Qualitative STC present', pass: html.includes('WP 1052 / WP 1053') }
  ];

  for (const c of checks) {
    console.log(`  ${c.pass ? 'PASS' : 'FAIL'}: ${c.label}`);
    if (!c.pass) throw new Error(`Check failed: ${c.label}`);
  }

  // Also check public CDN response for V6 image
  const imgUrl = `${baseUrl}/media/articles/10017/derivatives/${v6PreclosingFile}`;
  const imgRes = await fetch(imgUrl);
  const imgBuf = Buffer.from(await imgRes.arrayBuffer());
  const imgSha = crypto.createHash('sha256').update(imgBuf).digest('hex');
  console.log(`  Public Image URL: HTTP ${imgRes.status} | Bytes: ${imgBuf.length} | SHA: ${imgSha}`);
  if (imgSha !== sha) throw new Error('CDN image SHA mismatch!');

  console.log('\n=== FINAL POLISH VERIFICATION COMPLETE ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
