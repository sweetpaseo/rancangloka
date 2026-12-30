import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const stagingBucket = 'rancangloka-media-staging';
const derivativesDir = path.resolve('public/media/articles/10017/derivatives');

// Watermark SVG matching Budi / RancangLoka standard
const watermarkSvg = (width, height) => Buffer.from(`
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <style>
      .wm { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 14px; font-weight: 600; fill: rgba(255, 255, 255, 0.72); }
    </style>
    <text x="${width - 30}" y="${height - 25}" text-anchor="end" class="wm">rancangloka.com</text>
  </svg>
`);

async function main() {
  console.log('=== STAGING SEEDREAM 5.0 PRO INTEGRATION FOR ARTICLE #10017 ===');

  const cand4Path = path.resolve('storage/experimental-media/candidates/cand_10017_seedream_v5_sealant_track.jpg');
  const cand5Path = path.resolve('storage/experimental-media/candidates/cand_10017_seedream_v5_finished_solid_bedroom.jpg');

  if (!fs.existsSync(cand4Path) || !fs.existsSync(cand5Path)) {
    throw new Error('Candidate files missing!');
  }

  // 1. Process via Budi pipeline: 16:9, 1200x675 WebP, RancangLoka watermark, quality 86
  console.log('1. Processing derivatives with sharp (16:9 1200w WebP + watermark)...');
  const v5SealantFile = 'art10017_v5_inline_perimeter_sealant_1200w.webp';
  const v6PreclosingFile = 'art10017_v6_inline_pre_closing_solid_1200w.webp';

  const buf4 = await sharp(cand4Path)
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  // Crop Variant A on Slot 5: exclude right-hand passage (left: 0, top: 0, width: 1536, height: 864)
  const buf5 = await sharp(cand5Path)
    .extract({ left: 0, top: 0, width: 1536, height: 864 })
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  const localPath4 = path.join(derivativesDir, v5SealantFile);
  const localPath5 = path.join(derivativesDir, v6PreclosingFile);
  fs.writeFileSync(localPath4, buf4);
  fs.writeFileSync(localPath5, buf5);

  const sha4 = crypto.createHash('sha256').update(buf4).digest('hex');
  const sha5 = crypto.createHash('sha256').update(buf5).digest('hex');

  console.log(`  -> Slot 4 derivative: ${v5SealantFile} (${buf4.length} bytes, SHA: ${sha4})`);
  console.log(`  -> Slot 5 derivative: ${v6PreclosingFile} (${buf5.length} bytes, SHA: ${sha5})`);

  // 2. Upload to Cloudflare R2 Staging using NEW versioned keys
  console.log('\n2. Uploading versioned WebPs to Cloudflare R2 Staging bucket...');
  const uploads = [
    { file: v5SealantFile, key: `articles/10017/derivatives/${v5SealantFile}`, local: localPath4 },
    { file: v6PreclosingFile, key: `articles/10017/derivatives/${v6PreclosingFile}`, local: localPath5 }
  ];

  for (const u of uploads) {
    const cmd = `npx wrangler r2 object put "${stagingBucket}/${u.key}" --file="${u.local}" --content-type="image/webp" --remote`;
    execSync(cmd, { stdio: 'inherit' });
    console.log(`  -> Uploaded ${u.key}`);
  }

  // 3. Update Staging D1 Database: media_assets and visual_manifest in settings
  console.log('\n3. Updating Staging D1 bindings in rancangloka_staging_db...');
  
  const altText4 = 'Foto detail aplikasi acoustic sealant elastis pada pertemuan track baja ringan partisi drywall dan lantai.';
  const altText5 = 'Foto interior kamar tidur dengan partisi drywall tertutup rapat penuh dari lantai hingga plafon.';

  const provenance4 = JSON.stringify({
    candidate_id: 'cand_10017_seedream_v5_sealant_track',
    article_id: 10017,
    media_type: 'photograph',
    provenance: 'Photorealistic Editorial Architecture Photography (Object-First Policy v1.1, Seedream 5.0 Pro Edit via fal.ai)',
    watermark: 'rancangloka.com text watermark 0.72 opacity',
    pipeline: 'Hermes Master Autonomous Orchestrator (Seedream 5.0 Pro Edit via fal.ai)'
  });

  const provenance5 = JSON.stringify({
    candidate_id: 'cand_10017_seedream_v5_finished_solid_bedroom_crop_v6',
    article_id: 10017,
    media_type: 'photograph',
    provenance: 'Photorealistic Editorial Architecture Photography (Object-First Policy v1.1, Seedream 5.0 Pro T2I cropped to solid partition)',
    watermark: 'rancangloka.com text watermark 0.72 opacity',
    pipeline: 'Hermes Master Autonomous Orchestrator (Seedream 5.0 Pro via fal.ai)'
  });

  const sqlFile = path.resolve('storage/masters/art10017/stage_patch_seedream_v5_derivatives.sql');
  const sql = [
    `-- Update media_assets records for Slot 4 and Slot 5`,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${v5SealantFile}',`,
    `  public_url = '/media/articles/10017/derivatives/${v5SealantFile}',`,
    `  alt_text = '${altText4.replace(/'/g, "''")}',`,
    `  sha256 = '${sha4}',`,
    `  file_size = ${buf4.length},`,
    `  provenance_json = '${provenance4.replace(/'/g, "''")}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_inline_acoustic_sealant_v2';`,
    ``,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${v6PreclosingFile}',`,
    `  public_url = '/media/articles/10017/derivatives/${v6PreclosingFile}',`,
    `  alt_text = '${altText5.replace(/'/g, "''")}',`,
    `  sha256 = '${sha5}',`,
    `  file_size = ${buf5.length},`,
    `  provenance_json = '${provenance5.replace(/'/g, "''")}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_inline_pre_closing_finished_v2';`,
    ``,
    `-- Update visual_manifest in settings table`,
    `UPDATE settings SET`,
    `  value = json_set(value,`,
    `    '$.visual_items[2].storage_key', '/media/articles/10017/derivatives/${v5SealantFile}',`,
    `    '$.visual_items[2].alt_text', '${altText4.replace(/'/g, "''")}',`,
    `    '$.visual_items[3].storage_key', '/media/articles/10017/derivatives/${v6PreclosingFile}',`,
    `    '$.visual_items[3].alt_text', '${altText5.replace(/'/g, "''")}'`,
    `  ),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:cara-membuat-partisi-drywall-kedap-suara-antarkamar');`
  ].join('\n');

  fs.writeFileSync(sqlFile, sql, 'utf8');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}" --yes`, { stdio: 'inherit' });
  console.log('  -> D1 bindings updated successfully.');

  // 4. Verify all 5 LIVE image URLs directly from Staging CDN
  console.log('\n4. Verifying all 5 LIVE staging image URLs...');
  const baseUrl = 'https://rancangloka-staging.chandrajoyko.workers.dev';
  const allSlots = [
    { name: 'Cover Hero (Slot 1)', path: '/media/articles/10017/derivatives/art10017_v3_cover_hero_1200w.webp' },
    { name: 'Metal Studs (Slot 2)', path: '/media/articles/10017/derivatives/art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp' },
    { name: 'Rockwool Cavity (Slot 3)', path: '/media/articles/10017/derivatives/art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp' },
    { name: 'Acoustic Sealant (Slot 4)', path: `/media/articles/10017/derivatives/${v5SealantFile}`, expectedSha: sha4 },
    { name: 'Finished Partition Crop V6 (Slot 5)', path: `/media/articles/10017/derivatives/${v6PreclosingFile}`, expectedSha: sha5 }
  ];

  const downloadedBuffers = [];

  for (const s of allSlots) {
    const fullUrl = `${baseUrl}${s.path}`;
    const res = await fetch(fullUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${fullUrl}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    console.log(`  [${s.name}] HTTP ${res.status} | Size: ${buf.length} bytes | SHA: ${hash}`);
    if (s.expectedSha && hash !== s.expectedSha) {
      throw new Error(`SHA mismatch on ${s.name}! Expected ${s.expectedSha}, got ${hash}`);
    }
    downloadedBuffers.push({ slot: s.name, buf });
  }

  // 5. Generate fresh signed Reader Preview URL
  console.log('\n5. Generating signed Reader Preview URL...');
  const token = await createReaderPreviewToken('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 17);
  const previewUrl = `${baseUrl}/admin/preview/cara-membuat-partisi-drywall-kedap-suara-antarkamar?preview_token=${token}`;
  console.log('Reader Preview URL:', previewUrl);

  // 6. Verify HTML Response of the preview URL
  console.log('\n6. Verifying Reader Preview HTTP response...');
  const prevRes = await fetch(previewUrl);
  console.log('  Preview HTTP Status:', prevRes.status);
  const prevHtml = await prevRes.text();

  const checks = [
    { label: 'Slot 1 Cover in HTML', pass: prevHtml.includes('art10017_v3_cover_hero_1200w.webp') },
    { label: 'Slot 2 Studs in HTML', pass: prevHtml.includes('art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp') },
    { label: 'Slot 3 Wool in HTML', pass: prevHtml.includes('art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp') },
    { label: 'Slot 4 V5 Sealant in HTML', pass: prevHtml.includes(v5SealantFile) },
    { label: 'Slot 5 V6 Finished in HTML', pass: prevHtml.includes(v6PreclosingFile) },
    { label: 'Outdated safety claim purged', pass: !prevHtml.includes('jauh lebih aman secara struktural') && prevHtml.includes('tetap memerlukan verifikasi teknis') },
    { label: 'Qualitative STC included', pass: prevHtml.includes('WP 1052 / WP 1053') }
  ];

  for (const c of checks) {
    console.log(`  ${c.pass ? 'PASS' : 'FAIL'}: ${c.label}`);
    if (!c.pass) throw new Error(`Preview HTML check failed: ${c.label}`);
  }

  // 7. Generate a 5-image contact sheet from LIVE downloaded bytes
  console.log('\n7. Generating final 5-image contact sheet from live bytes...');
  const artDir = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
  
  // Create contact sheet grid: 5 images vertically stacked with labels
  const cellWidth = 1000;
  const cellHeight = 562; // 16:9
  const labelHeight = 40;
  const totalWidth = cellWidth;
  const totalHeight = (cellHeight + labelHeight) * 5;

  const composites = [];
  for (let i = 0; i < downloadedBuffers.length; i++) {
    const item = downloadedBuffers[i];
    const topOffset = i * (cellHeight + labelHeight);

    // Label SVG
    const labelSvg = Buffer.from(`
      <svg width="${cellWidth}" height="${labelHeight}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#1e293b"/>
        <text x="20" y="26" font-family="sans-serif" font-size="16" font-weight="bold" fill="#f8fafc">
          [SLOT ${i + 1}] ${item.slot.toUpperCase()} - LIVE STAGING CDN
        </text>
      </svg>
    `);
    composites.push({ input: labelSvg, top: topOffset, left: 0 });

    const resizedImg = await sharp(item.buf).resize(cellWidth, cellHeight).toBuffer();
    composites.push({ input: resizedImg, top: topOffset + labelHeight, left: 0 });
  }

  const contactSheetPath = path.join(artDir, 'staging-art10017-final-five-contact-sheet.png');
  await sharp({
    create: {
      width: totalWidth,
      height: totalHeight,
      channels: 4,
      background: { r: 30, g: 41, b: 59, alpha: 1 }
    }
  })
    .composite(composites)
    .png()
    .toFile(contactSheetPath);

  console.log('  -> Contact sheet written to:', contactSheetPath);

  console.log('\n=== ALL STAGING OPERATIONS COMPLETED SUCCESSFULLY ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
