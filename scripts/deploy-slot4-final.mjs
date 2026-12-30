import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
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
  console.log('=== FINAL SLOT 4 STAGING DEPLOYMENT ===');

  const candPath = path.resolve('storage/experimental-media/candidates/cand_10017_edited_sealant_track.jpg');
  if (!fs.existsSync(candPath)) throw new Error('Candidate file missing!');

  // 1. Process 1200x675 WebP derivative with watermark
  const v7SealantFile = 'art10017_v7_inline_perimeter_sealant_1200w.webp';
  const buf = await sharp(candPath)
    .resize(1200, 675, { fit: 'cover' })
    .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
    .webp({ quality: 86 })
    .toBuffer();

  const localPath = path.join(derivativesDir, v7SealantFile);
  fs.writeFileSync(localPath, buf);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(`1. Derivative generated: ${v7SealantFile} (${buf.length} bytes, SHA: ${sha})`);

  // 2. Upload to Cloudflare R2 Staging bucket
  console.log('2. Uploading versioned WebP to Cloudflare R2 Staging...');
  const r2Key = `articles/10017/derivatives/${v7SealantFile}`;
  const cmd = `npx wrangler r2 object put "${stagingBucket}/${r2Key}" --file="${localPath}" --content-type="image/webp" --remote`;
  execSync(cmd, { stdio: 'inherit' });
  console.log(`  -> Uploaded ${r2Key}`);

  // 3. Update Staging D1 bindings in rancangloka_staging_db
  console.log('3. Updating Staging D1 database...');
  const altText = 'Foto detail aplikasi acoustic sealant elastis pada pertemuan track baja ringan partisi drywall dan lantai.';
  const provenance = JSON.stringify({
    candidate_id: 'cand_10017_edited_sealant_track_v7',
    article_id: 10017,
    media_type: 'photograph',
    provenance: 'Photorealistic Editorial Architecture Photography (Object-First Policy v1.1, Precision Bead Repair over Seedream base)',
    watermark: 'rancangloka.com text watermark 0.72 opacity',
    pipeline: 'Hermes Master Autonomous Orchestrator'
  });

  const sqlFile = path.resolve('storage/masters/art10017/patch_v7_sealant_slot4.sql');
  const sql = [
    `-- Update media_assets record for Slot 4`,
    `UPDATE media_assets SET`,
    `  storage_key = 'articles/10017/derivatives/${v7SealantFile}',`,
    `  public_url = '/media/articles/10017/derivatives/${v7SealantFile}',`,
    `  alt_text = '${altText.replace(/'/g, "''")}',`,
    `  sha256 = '${sha}',`,
    `  file_size = ${buf.length},`,
    `  provenance_json = '${provenance.replace(/'/g, "''")}'`,
    `WHERE asset_id = 'ast_cand_10017_kling_inline_acoustic_sealant_v2';`,
    ``,
    `-- Update visual_manifest in settings table`,
    `UPDATE settings SET`,
    `  value = json_set(value,`,
    `    '$.visual_items[2].storage_key', '/media/articles/10017/derivatives/${v7SealantFile}',`,
    `    '$.visual_items[2].alt_text', '${altText.replace(/'/g, "''")}'`,
    `  ),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:cara-membuat-partisi-drywall-kedap-suara-antarkamar');`
  ].join('\n');

  fs.writeFileSync(sqlFile, sql, 'utf8');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}" --yes`, { stdio: 'inherit' });
  console.log('  -> D1 updated successfully.');

  // 4. Verify all 5 LIVE staging image URLs from CDN
  console.log('4. Verifying all 5 LIVE staging image URLs...');
  const baseUrl = 'https://rancangloka-staging.chandrajoyko.workers.dev';
  const allSlots = [
    { name: 'Cover Hero (Slot 1)', path: '/media/articles/10017/derivatives/art10017_v3_cover_hero_1200w.webp' },
    { name: 'Metal Studs (Slot 2)', path: '/media/articles/10017/derivatives/art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp' },
    { name: 'Rockwool Cavity (Slot 3)', path: '/media/articles/10017/derivatives/art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp' },
    { name: 'Acoustic Sealant (Slot 4)', path: `/media/articles/10017/derivatives/${v7SealantFile}`, expectedSha: sha },
    { name: 'Finished Partition Crop V6 (Slot 5)', path: '/media/articles/10017/derivatives/art10017_v6_inline_pre_closing_solid_1200w.webp' }
  ];

  const downloadedBuffers = [];
  for (const s of allSlots) {
    const res = await fetch(baseUrl + s.path);
    if (!res.ok) throw new Error(`Failed to fetch ${s.name}: HTTP ${res.status}`);
    const imgBuf = Buffer.from(await res.arrayBuffer());
    const hash = crypto.createHash('sha256').update(imgBuf).digest('hex');
    console.log(`  [${s.name}] HTTP ${res.status} | ${imgBuf.length} bytes | SHA: ${hash}`);
    if (s.expectedSha && hash !== s.expectedSha) {
      throw new Error(`SHA mismatch on ${s.name}!`);
    }
    downloadedBuffers.push({ slot: s.name, buf: imgBuf });
  }

  // 5. Generate Reader Preview URL & verify HTTP
  console.log('5. Verifying Reader Preview...');
  const token = await createReaderPreviewToken('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 17);
  const previewUrl = `${baseUrl}/admin/preview/cara-membuat-partisi-drywall-kedap-suara-antarkamar?preview_token=${token}`;
  console.log('  Preview URL:', previewUrl);

  const prevRes = await fetch(previewUrl);
  console.log('  HTTP Status:', prevRes.status);
  const prevHtml = await prevRes.text();

  const checks = [
    { label: 'Slot 1 Cover in HTML', pass: prevHtml.includes('art10017_v3_cover_hero_1200w.webp') },
    { label: 'Slot 2 Studs in HTML', pass: prevHtml.includes('art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp') },
    { label: 'Slot 3 Wool in HTML', pass: prevHtml.includes('art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp') },
    { label: 'Slot 4 V7 Sealant in HTML', pass: prevHtml.includes(v7SealantFile) },
    { label: 'Slot 5 V6 Finished in HTML', pass: prevHtml.includes('art10017_v6_inline_pre_closing_solid_1200w.webp') }
  ];

  for (const c of checks) {
    console.log(`  ${c.pass ? 'PASS' : 'FAIL'}: ${c.label}`);
    if (!c.pass) throw new Error(`Preview check failed: ${c.label}`);
  }

  // 6. Generate final contact sheet
  console.log('6. Generating final 5-image contact sheet...');
  const cellWidth = 1000;
  const cellHeight = 562;
  const labelHeight = 40;
  const totalWidth = cellWidth;
  const totalHeight = (cellHeight + labelHeight) * 5;

  const composites = [];
  for (let i = 0; i < downloadedBuffers.length; i++) {
    const item = downloadedBuffers[i];
    const topOffset = i * (cellHeight + labelHeight);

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

  const contactSheetPath = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/staging-art10017-final-five-contact-sheet.png';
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
  console.log('=== DEPLOYMENT AND VERIFICATION COMPLETE ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
