/**
 * RancangLoka — Final Two Visuals Generator (#10017)
 * Slots: Slot 4 (Perimeter Acoustic Sealant) & Slot 5 (Finished Solid Acoustic Partition)
 * Budget Cap: Exactly 2 Images (16 Kling Units / $0.056 USD)
 * Invariant: manual_hold = 1, AUTO_PUBLISH = OFF, Staging Only.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment
const envPath = path.resolve(rootDir, '.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const klingApiKey = process.env.KLING_API_KEY || '';
if (!klingApiKey) {
  throw new Error('KLING_API_KEY_MISSING');
}

import {
  KlingImageProviderAdapter,
  KLING_MODEL_V3,
  KLING_UNITS_PER_IMAGE_2K,
  KLING_V3_2K_LIST_PRICE_USD
} from '../src/lib/media/kling-image-adapter.ts';

import { CANONICAL_OBJECT_FIRST_NEGATIVES } from '../src/lib/editorial/object-first-visual-policy.ts';
import { inspectImageBinary } from '../src/lib/editorial/image-pixel-inspector.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const ARTICLE_NUMBER = 10017;
const STAGING_ARTICLE_ID = 17;
const CANONICAL_SLUG = 'cara-membuat-partisi-drywall-kedap-suara-antarkamar';

const TWO_IMAGE_SPECS = [
  {
    slot_num: 4,
    slot_id: 'inline_pemasangan_peredam_rongga_d_3',
    versioned_filename: `art${ARTICLE_NUMBER}_v4_inline_perimeter_sealant_1200w.webp`,
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_sealant_track_v4`,
    title: 'Slot 4: Detail Acoustic Sealant pada Track Bawah Drywall dan Lantai',
    prompt: [
      'Macro close-up architectural construction photograph of an acoustic drywall partition bottom perimeter junction inside an Indonesian residential building.',
      'Wide 16:9 composition. Visible galvanized light steel bottom track (runner) anchored to the clean concrete subfloor, with 12mm gypsum board edge raised 6mm.',
      'A professional caulking gun applies a neat, continuous, flexible bead of dark grey acoustic sealant filling the perimeter gap between the metal track and floor.',
      'Authentic building site details, sharp focus on the sealant bead and metallic steel runner, pristine smooth screed floor.',
      'Strictly reject: masonry wall, red brick, rough cement plaster, cracked acian, peeling paint, white bathroom silicone, tiles, bamboo, tropical villa, 3D CGI plastic render, diagrams, text, arrows.'
    ].join(' '),
    negative_prompt: [
      ...CANONICAL_OBJECT_FIRST_NEGATIVES,
      'brick wall, masonry, rough plaster, cracked cement, white bathroom silicone, tiles, cutout holes, bamboo, thatched roof'
    ].join(', '),
    alt_text: 'Foto detail aplikasi acoustic sealant elastis pada pertemuan track baja ringan partisi drywall dan lantai.',
    caption: 'Penyegelan celah keliling antara track baja ringan partisi drywall dan lantai menggunakan kompon elastis acoustic sealant untuk mencegah kebocoran suara udara.'
  },
  {
    slot_num: 5,
    slot_id: 'inline_pre_closing_decision',
    versioned_filename: `art${ARTICLE_NUMBER}_v4_inline_pre_closing_solid_1200w.webp`,
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_pre_closing_solid_v4`,
    title: 'Slot 5: Kamar Tidur dengan Dinding Partisi Drywall Tertutup Rapat Penuh',
    prompt: [
      'Architectural documentary photograph of a contemporary Indonesian bedroom featuring a completely solid, fully enclosed floor-to-ceiling acoustic drywall partition wall.',
      'Wide 16:9 composition. The partition wall is 100% solid, continuous, and opaque from floor to ceiling, with absolutely zero openings, zero holes, zero niches, zero decorative cutouts, zero open shelving, and zero ventilation grilles.',
      'Smooth matte painted gypsum finish in warm neutral grey, neat 10cm dark wood skirting board along the floor, flush ceiling junction.',
      'A comfortable modern bed with neat linen is placed beside the continuous partition wall. Soft natural morning daylight from a side window.',
      'Authentic quiet residential bedroom atmosphere, realistic tactile gypsum wall textures.',
      'Strictly reject: wall openings, cutout niches, holes in wall, open room divider, see-through partition, decorative arches, open shelving, ventilation grilles, bamboo poles, thatched roof, open tropical sliding doors, patio living room, CGI 3D render, diagram, text overlays, arrows, logos.'
    ].join(' '),
    negative_prompt: [
      ...CANONICAL_OBJECT_FIRST_NEGATIVES,
      'cutout opening, hole in wall, wall niche, open room divider, see-through wall, decorative arch, open shelving, bamboo, thatched roof, open patio'
    ].join(', '),
    alt_text: 'Foto interior kamar tidur dengan partisi drywall tertutup rapat penuh dari lantai hingga plafon.',
    caption: 'Hasil akhir dinding partisi drywall kedap suara yang tertutup penuh tanpa celah, memisahkan kamar tidur secara efektif dan rapi.'
  }
];

export async function runGeneration() {
  console.log('=== STARTING FINAL TWO VISUALS GENERATION (#10017) ===');
  console.log(`Pagu Anggaran: 2 Gambar = 16 Kling Units ($0.056 USD)`);

  const klingAdapter = new KlingImageProviderAdapter({
    apiKey: klingApiKey,
    defaultModel: KLING_MODEL_V3
  });

  const candidatesDir = path.resolve(rootDir, 'storage/experimental-media/candidates');
  const derivativesDir = path.resolve(rootDir, 'public/media/articles/10017/derivatives');
  const stagingBucket = 'rancangloka-media-staging';

  fs.mkdirSync(candidatesDir, { recursive: true });
  fs.mkdirSync(derivativesDir, { recursive: true });

  const watermarkSvg = (w, h) => Buffer.from(`
    <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <style>
        .wm { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 14px; font-weight: 600; fill: rgba(255, 255, 255, 0.72); }
      </style>
      <text x="${w - 30}" y="${h - 25}" text-anchor="end" class="wm">rancangloka.com</text>
    </svg>
  `);

  let unitsConsumed = 0;
  const results = [];

  for (const spec of TWO_IMAGE_SPECS) {
    console.log(`\n--- Generating [${spec.title}] ---`);
    const reqId = `${spec.candidate_id}-${Date.now()}`;
    
    const genResult = await klingAdapter.generate({
      request_id: reqId,
      prompt: spec.prompt,
      negative_prompt: spec.negative_prompt,
      aspect_ratio: '16:9',
      purpose: 'editorial_inline'
    });

    const rawBytes = Buffer.from(genResult.image_bytes);
    const candidateFile = path.join(candidatesDir, `${spec.candidate_id}.png`);
    fs.writeFileSync(candidateFile, rawBytes);
    unitsConsumed += KLING_UNITS_PER_IMAGE_2K;
    console.log(`  -> Generated ${rawBytes.length} bytes. Units: ${unitsConsumed}/16`);

    // Inspect binary
    const binMetrics = inspectImageBinary(rawBytes);
    console.log(`  -> Dimensions: ${binMetrics.width}x${binMetrics.height}, Format: ${binMetrics.format}`);

    // Create watermarked WebP derivative
    const webpBuf = await sharp(rawBytes)
      .resize(1200, 675, { fit: 'cover' })
      .composite([{ input: watermarkSvg(1200, 675), top: 0, left: 0 }])
      .webp({ quality: 86 })
      .toBuffer();

    const localDerivativePath = path.join(derivativesDir, spec.versioned_filename);
    fs.writeFileSync(localDerivativePath, webpBuf);
    const sha = crypto.createHash('sha256').update(webpBuf).digest('hex');

    // Upload to R2 staging with NEW versioned key
    const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${spec.versioned_filename}`;
    const r2Cmd = `npx wrangler r2 object put "${stagingBucket}/${r2Key}" --file="${localDerivativePath}" --content-type="image/webp" --remote`;
    execSync(r2Cmd, { stdio: 'pipe' });
    console.log(`  -> Uploaded to R2: ${r2Key} (${webpBuf.length} bytes, SHA: ${sha})`);

    results.push({
      ...spec,
      r2Key,
      publicUrl: `/media/${r2Key}`,
      fullCdnUrl: `https://rancangloka-staging.chandrajoyko.workers.dev/media/${r2Key}`,
      sha,
      bytes: webpBuf.length
    });
  }

  // Update D1 staging & visual manifest
  console.log('\n--- Updating Staging D1 Database & Settings ---');
  const sqlStatements = [
    `UPDATE media_assets SET`,
    `  storage_key = '${results[0].r2Key}',`,
    `  public_url = '${results[0].publicUrl}',`,
    `  alt_text = '${results[0].alt_text}',`,
    `  sha256 = '${results[0].sha}',`,
    `  file_size = ${results[0].bytes}`,
    `WHERE article_id = ${STAGING_ARTICLE_ID} AND slot_id = '${results[0].slot_id}';`,
    ``,
    `UPDATE media_assets SET`,
    `  storage_key = '${results[1].r2Key}',`,
    `  public_url = '${results[1].publicUrl}',`,
    `  alt_text = '${results[1].alt_text}',`,
    `  sha256 = '${results[1].sha}',`,
    `  file_size = ${results[1].bytes}`,
    `WHERE article_id = ${STAGING_ARTICLE_ID} AND slot_id = '${results[1].slot_id}';`,
    ``,
    `UPDATE settings SET`,
    `  value = json_set(value,`,
    `    '$.visual_items[2].storage_key', '${results[0].publicUrl}',`,
    `    '$.visual_items[2].alt_text', '${results[0].alt_text}',`,
    `    '$.visual_items[3].storage_key', '${results[1].publicUrl}',`,
    `    '$.visual_items[3].alt_text', '${results[1].alt_text}'`,
    `  ),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:${CANONICAL_SLUG}');`
  ];

  const sqlFile = path.resolve(rootDir, 'storage/masters/art10017/patch_final_two_visuals.sql');
  fs.writeFileSync(sqlFile, sqlStatements.join('\n'), 'utf8');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}" --yes`, { stdio: 'pipe' });
  console.log('Staging D1 and settings successfully updated.');

  // Mint fresh reader preview token
  const token = await createReaderPreviewToken(CANONICAL_SLUG, STAGING_ARTICLE_ID);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${CANONICAL_SLUG}?preview_token=${token}`;
  console.log('Fresh Reader Preview URL:', previewUrl);

  return { unitsConsumed, results, previewUrl };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runGeneration().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
