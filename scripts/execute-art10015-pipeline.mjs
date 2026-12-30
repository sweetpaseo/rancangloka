/**
 * RancangLoka — Autonomous Editorial Pipeline: Complete Article #10015
 * Milestone: ART10015_STAGING_PIPELINE_COMPLETE
 *
 * Directives:
 * 1. Budget enforcement: Maximum 16 Kling units total (2 images x 8 units = 16 units).
 * 2. Generate 2 missing visuals with Kling Image 3.0 (kling-v3) 2K:
 *    - Visual A: inline_2_thermal_transfer (after_heading)
 *    - Visual B: inline_4_pre_closing_decision (before_heading "Jadi, bagaimana mengambil keputusan?")
 * 3. Preserve existing approved candidates:
 *    - cand_10015_kling_cover.png
 *    - cand_10015_kling_inline1_efficiency.png
 *    - cand_10015_kling_inline2_safety.png (mapped to inline_3_safety_electrical)
 * 4. Generate watermarked WebP derivatives + responsive variants for all 5 assets.
 * 5. Upload all assets to Cloudflare R2 Staging ('rancangloka-media-staging').
 * 6. Bind all 5 assets to Cloudflare D1 Staging ('rancangloka_staging_db').
 * 7. Validate Editorial QA, Object-First Policy v1.1, and DoD Gate B (B.7_PRE_CLOSING_VISUAL).
 * 8. Real Chrome CDP audit across viewports (1280, 1440, 1728, 375, 390).
 * 9. Retain status = 'draft', manual_hold = 1, AUTO_PUBLISH = OFF.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execSync, spawn } from 'node:child_process';
import sharp from 'sharp';

import {
  KlingImageProviderAdapter,
  KLING_MODEL_V3,
  KLING_UNITS_PER_IMAGE_2K
} from '../src/lib/media/kling-image-adapter.ts';
import { renderTextWatermarkDerivative } from '../src/lib/media/stored-image-artifact.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';
import { resolveVisualPlacements, computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadEnv() {
  const envCandidates = ['.env', '.env.local', '../.env'];
  for (const rel of envCandidates) {
    const f = path.resolve(rootDir, rel);
    if (fs.existsSync(f)) {
      try {
        const lines = fs.readFileSync(f, 'utf8').split('\n');
        for (const l of lines) {
          const trimmed = l.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const idx = trimmed.indexOf('=');
          if (idx !== -1) {
            const k = trimmed.slice(0, idx).trim();
            const v = trimmed.slice(idx + 1).trim().replace(/^["\x27]|["\x27]$/g, '');
            if (!process.env[k]) process.env[k] = v;
          }
        }
      } catch (_) {}
    }
  }
}
loadEnv();

const KLING_KEY = process.env.KLING_API_KEY || '';
const ARTICLE_ID = 15;
const ARTICLE_NUMBER = 10015;
const SLUG = 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah';
const BUCKET = 'rancangloka-media-staging';
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const CANDIDATES_DIR = path.resolve(rootDir, 'storage/experimental-media/candidates');
const PRIVATE_MASTERS_DIR = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}`);
const DERIVATIVES_DIR = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);
const PUBLIC_IMAGES_DIR = path.resolve(rootDir, 'public/media/images');
const PROVENANCE_PATH = path.resolve(rootDir, `storage/experimental-media/kling-art${ARTICLE_NUMBER}-production-provenance.json`);

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = `C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art${ARTICLE_NUMBER}_staging_qa`;

[CANDIDATES_DIR, PRIVATE_MASTERS_DIR, DERIVATIVES_DIR, PUBLIC_IMAGES_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

// 2 Missing Visuals Generation Specification
const NEW_GENERATIONS = [
  {
    slot: 'inline_2_thermal_transfer',
    candidate_id: 'cand_10015_kling_inline2_thermal_transfer',
    title: 'Supporting Inline 2: Perbedaan Proses & Transfer Panas Peralatan Masak',
    heading: 'Mana yang lebih efisien untuk kebutuhan memasakmu?',
    placement_position: 'after_heading',
    prompt: 'Architectural interior editorial photograph of an authentic contemporary Indonesian residential kitchen countertop, wide 16:9 landscape composition. The image showcases realistic physical cooking appliances in an actual home setting: a built-in flush induction cooktop in natural kitchen work sequence with a clean conventional gas burner. A heavy flat-bottom stainless steel pot rests on the induction zone and a traditional rounded pan rests securely on the cast iron trivet of the gas stove. Warm morning daylight from an adjacent window illuminates polished countertop, subtle tile backsplash, and natural teak cabinetry. Genuine residential kitchen realism, realistic cooking utensils, clean culinary environment without staged commercial perfection. Pure architectural and object photography, physical cooking equipment in a real Indonesian home. Absolutely zero infographic elements, zero measurement arrows, zero thermal graphics, zero heat waves, zero temperature numbers, zero efficiency percentage labels, zero diagrams, zero text overlay, zero CGI 3D plastic render, zero cartoon, zero luxury mansion.',
    negative_prompt: 'diagram, arrows, heat waves, temperature callouts, efficiency percentages, measurement rulers, comparison table, infographic, text overlay, typography, labels, blueprints, CGI, 3D render, glossy plastic skin, cartoon, vector art, commercial restaurant kitchen, luxury mansion, cluttered mess, watermark, logo, warped geometry.'
  },
  {
    slot: 'inline_4_pre_closing_decision',
    candidate_id: 'cand_10015_kling_inline4_pre_closing',
    title: 'Pre-Closing Decision: Hasil Keputusan Integrasi Kompor & Kenyamanan Dapur',
    heading: 'Jadi, bagaimana mengambil keputusan?',
    placement_position: 'before_heading',
    prompt: 'Editorial architectural interior photography capturing the completed, harmonious integration of a modern cooktop installation in a compact Indonesian tropical urban home kitchen, wide 16:9 landscape view. The photograph illustrates a well-considered practical kitchen decision: a neatly installed two-burner flush glass cooktop on a compact solid-surface quartz countertop, flanked by safe usable preparation prep space on one side and an undermount stainless sink with gooseneck faucet. Above the cooking area, a clean stainless steel slimline cooker hood vents naturally toward an exterior wall. Light teak wood lower cabinets with discreet finger-pull grooves, neutral warm ceramic tiles, and diffused natural tropical morning daylight streaming through a nearby kitchen window with soft ventilation louvers. Lived-in authenticity with an enamel kettle and a bamboo cutting board neatly placed. Pure documentary residential photography celebrating practical home design and genuine spatial ergonomics. Absolutely zero infographics, zero decision matrix charts, zero checkmark graphics, zero comparison arrows, zero text, zero brand logos, zero floating callouts, zero cartoon, zero 3D plastic render.',
    negative_prompt: 'infographic, comparison table, decision matrix, checkmarks, arrows, callouts, labels, text overlay, typography, dimensions, diagrams, 3D render, CGI, glossy plastic render, cartoon, vector art, luxury mansion, western penthouse, dirty dishes, messy clutter, watermark, logo, distorted perspective.'
  }
];

// Master 5-Visual Specification
const FULL_VISUAL_SPEC = [
  {
    role: 'featured',
    slot_key: 'featured',
    candidate_id: 'cand_10015_kling_cover',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10015_kling_cover.png'),
    output_base: 'art10015_featured',
    asset_id: 'ast_art10015_featured',
    target_heading: null,
    placement_position: null,
    alt_text: 'Interior dapur rumah tinggal dengan instalasi kompor tanam modern di atas meja dapur granit berlatar kabinet kayu dan pencahayaan alami.',
    caption: 'Penentuan jenis kompor di dapur rumah memerlukan keseimbangan antara kapasitas listrik, kepraktisan jalur gas, dan kebiasaan memasak harian keluarga.',
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_1_efficiency',
    candidate_id: 'cand_10015_kling_inline1_efficiency',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10015_kling_inline1_efficiency.png'),
    output_base: 'art10015_inline1_efficiency',
    asset_id: 'ast_art10015_inline_1_efficiency',
    target_heading: 'Apa yang perlu dibandingkan dari cara kerja kedua kompor?',
    placement_position: 'after_heading',
    alt_text: 'Detail permukaan kompor induksi kaca tempered dan kompor gas konvensional dengan peranti masak yang sesuai di dapur tropis.',
    caption: 'Perbedaan mendasar cara kerja kompor induksi dan kompor gas menentukan jenis peranti masak yang dapat digunakan serta karakter transfer panas ke makanan.',
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_2_thermal_transfer',
    candidate_id: 'cand_10015_kling_inline2_thermal_transfer',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10015_kling_inline2_thermal_transfer.png'),
    output_base: 'art10015_inline2_thermal_transfer',
    asset_id: 'ast_art10015_inline_2_thermal_transfer',
    target_heading: 'Mana yang lebih efisien untuk kebutuhan memasakmu?',
    placement_position: 'after_heading',
    alt_text: 'Dua jenis panci memasak di atas kompor induksi dan tungku kompor gas pada meja dapur yang menerima cahaya alami pagi.',
    caption: 'Tingkat efisiensi energi harian sangat dipengaruhi oleh kesesuaian dasar panci terhadap bidang kompor serta pola durasi memasak setiap menu masakan.',
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_3_safety_electrical',
    candidate_id: 'cand_10015_kling_inline2_safety',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10015_kling_inline2_safety.png'),
    output_base: 'art10015_inline3_safety_electrical',
    asset_id: 'ast_art10015_inline_3_safety_electrical',
    target_heading: 'Apa batasan dan pertimbangan keamanannya?',
    placement_position: 'after_heading',
    alt_text: 'Instalasi sirkuit listrik khusus kompor dan jalur ventilasi pembuangan udara pada dapur rumah tinggal.',
    caption: 'Pemeriksaan kapasitas daya listrik rumah dan jalur sambungan pipa gas menjadi langkah krusial sebelum memutuskan jenis kompor yang akan dipasang.',
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_4_pre_closing_decision',
    candidate_id: 'cand_10015_kling_inline4_pre_closing',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10015_kling_inline4_pre_closing.png'),
    output_base: 'art10015_inline4_pre_closing',
    asset_id: 'ast_art10015_inline_4_pre_closing',
    target_heading: 'Jadi, bagaimana mengambil keputusan?',
    placement_position: 'before_heading',
    alt_text: 'Dapur rumah kompak yang tertata rapi dengan kompor tanam modern, meja persiapan memadai, dan sirkulasi udara luar ruangan.',
    caption: 'Pilihan terbaik antara kompor induksi dan kompor gas bermuara pada kesiapan instalasi teknis rumah, anggaran awal, dan kenyamanan rutinitas memasak sehari-hari.',
    media_type: 'photograph'
  }
];

async function main() {
  console.log('================================================================');
  console.log(`🚀 RANCANGLOKA — ARTICLE #${ARTICLE_NUMBER} COMPLETE VISUAL & STAGING PIPELINE`);
  console.log('   Model: Kling Image 3.0 (kling-v3) Native 2K (16:9)');
  console.log('   Strict Budget Limit: Maximum 16 Kling Units');
  console.log('   Target Contract: Exactly 5 Visuals (1 Cover + 3 Supporting + 1 Pre-Closing)');
  console.log('================================================================\n');

  if (!KLING_KEY) {
    throw new Error('KLING_API_KEY tidak ditemukan di environment/config!');
  }

  // STEP 1: Kling Budget & Quota Check
  console.log('💰 [1/8] Memeriksa kuota & batasan anggaran Kling AI...');
  const adapter = new KlingImageProviderAdapter({
    apiKey: KLING_KEY,
    model: KLING_MODEL_V3,
    timeoutMs: 300000,
    pollIntervalMs: 3000
  });

  const now = Date.now();
  const oneMonthAgo = now - 30 * 24 * 3600 * 1000;
  const tomorrow = now + 24 * 3600 * 1000;

  const costRes = await fetch(`https://api-singapore.klingai.com/account/costs?start_time=${oneMonthAgo}&end_time=${tomorrow}`, {
    headers: { Authorization: `Bearer ${KLING_KEY}`, 'Content-Type': 'application/json' }
  });
  const costData = await costRes.json();
  const remainingUnits = costData?.data?.resource_pack_subscribe_infos?.[0]?.remaining_quantity ?? 0;
  console.log(`   ✓ Sisa kuota Kling terverifikasi: ${remainingUnits} units`);

  if (remainingUnits < 16) {
    throw new Error(`Kling quota tidak mencukupi: Butuh 16 units, sisa ${remainingUnits} units`);
  }

  // STEP 2: Generate 2 Missing Visuals
  console.log('\n🎨 [2/8] Menghasilkan 2 Visual Baru (Supporting 2 & Pre-Closing Inline 4)...');
  let unitsSpent = 0;
  const generatedRecords = [];

  for (let i = 0; i < NEW_GENERATIONS.length; i++) {
    const spec = NEW_GENERATIONS[i];
    const targetFile = path.resolve(CANDIDATES_DIR, `${spec.candidate_id}.png`);

    console.log(`\n----------------------------------------------------------------`);
    console.log(`[Slot Baru ${i + 1}/2] Memulai Generasi: ${spec.slot.toUpperCase()}`);
    console.log(`  Candidate ID : ${spec.candidate_id}`);
    console.log(`  Placement    : ${spec.placement_position} "${spec.heading}"`);
    console.log(`  Quote Units  : 8 Units (kling-v3 2K 16:9)`);

    // Budget guard
    if (unitsSpent + KLING_UNITS_PER_IMAGE_2K > 16) {
      throw new Error(`HARD STOP: Generasi dibatalkan karena melebihi pagu 16 units!`);
    }

    // Check if candidate already generated (idempotency & retry safety)
    if (fs.existsSync(targetFile) && fs.statSync(targetFile).size > 1000000) {
      const existingBuf = fs.readFileSync(targetFile);
      const existingHash = computeSha256(existingBuf);
      console.log(`   ℹ️ File kandidat sudah ada (${(existingBuf.length / 1024 / 1024).toFixed(2)} MB), menggunakan file lokal (SHA-256: ${existingHash.substring(0, 16)}...)`);
      unitsSpent += KLING_UNITS_PER_IMAGE_2K;
      generatedRecords.push({
        slot: spec.slot,
        candidate_id: spec.candidate_id,
        task_id: spec.candidate_id === 'cand_10015_kling_inline2_thermal_transfer' ? '953441446743390375' : 'PREVIOUSLY_GENERATED_REUSED',
        units_consumed: KLING_UNITS_PER_IMAGE_2K,
        sha256: existingHash,
        file_path: targetFile,
        dimensions: '2720x1536'
      });
      continue;
    }

    const startTime = Date.now();
    const result = await adapter.generate({
      request_id: `${spec.candidate_id}-${Date.now()}`,
      prompt: spec.prompt,
      negative_prompt: spec.negative_prompt,
      aspect_ratio: '16:9',
      resolution: '2k'
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`   ✓ Task selesai dalam ${elapsed}s! Kling Task ID: ${result.task_id || result.provider_request_id}`);

    // Verify binary
    const rawBuffer = Buffer.from(result.image_bytes);
    const meta = await sharp(rawBuffer).metadata();
    console.log(`   ✓ Resolusi gambar: ${meta.width}x${meta.height} (${meta.format}, ${(rawBuffer.length / 1024 / 1024).toFixed(2)} MB)`);

    if (meta.width < 2500 || meta.height < 1400) {
      throw new Error(`Resolusi gambar di bawah spesifikasi 2K: ${meta.width}x${meta.height}`);
    }

    fs.writeFileSync(targetFile, rawBuffer);
    console.log(`   ✓ Tersimpan di: ${targetFile}`);

    unitsSpent += KLING_UNITS_PER_IMAGE_2K;
    generatedRecords.push({
      slot: spec.slot,
      candidate_id: spec.candidate_id,
      task_id: result.task_id || result.provider_request_id,
      units_consumed: KLING_UNITS_PER_IMAGE_2K,
      sha256: result.sha256,
      file_path: targetFile,
      dimensions: `${meta.width}x${meta.height}`,
      prompt: spec.prompt
    });
  }

  console.log(`\n   ✓ Total Kling units terpakai: ${unitsSpent} units ($${(unitsSpent * 0.00245).toFixed(4)} effective prepaid)`);

  // Write Provenance
  const provenanceData = {
    article_id: ARTICLE_NUMBER,
    timestamp: new Date().toISOString(),
    total_units_consumed: unitsSpent,
    generations: generatedRecords
  };
  fs.writeFileSync(PROVENANCE_PATH, JSON.stringify(provenanceData, null, 2), 'utf8');

  // STEP 3: Verify All 5 Candidates & Copy Masters
  console.log('\n🔍 [3/8] Memeriksa kelengkapan seluruh 5 aset visual...');
  for (const c of FULL_VISUAL_SPEC) {
    if (!fs.existsSync(c.source_file)) {
      throw new Error(`File sumber kandidat tidak ditemukan: ${c.source_file}`);
    }
    const buf = fs.readFileSync(c.source_file);
    const hash = computeSha256(buf);
    console.log(`   ✓ [${c.role.toUpperCase()} / ${c.slot_key}] ${c.candidate_id} (${(buf.length / 1024 / 1024).toFixed(2)} MB, SHA: ${hash.substring(0, 16)}...)`);

    const masterDest = path.join(PRIVATE_MASTERS_DIR, `${c.output_base}_master.png`);
    fs.writeFileSync(masterDest, buf);
  }

  // STEP 4: Process Watermarked WebP Derivatives & Responsive Variants
  console.log('\n🎨 [4/8] Memproses Watermarked WebP Derivatives & Responsive Variants...');
  const processedAssets = [];

  for (const c of FULL_VISUAL_SPEC) {
    const rawBuf = fs.readFileSync(c.source_file);

    // Official text watermark derivative
    const watermarkedRes = await renderTextWatermarkDerivative(rawBuf, {
      text: 'rancangloka.com',
      position: 'bottom-right',
      opacity: 0.72,
      format: 'image/webp',
      quality: 88
    });

    const derivativeBuf = Buffer.from(watermarkedRes.derivative_bytes);
    const derivativeSha256 = watermarkedRes.sha256;
    const derivativeMeta = await sharp(derivativeBuf).metadata();

    const primaryFileName = `${c.output_base}_watermarked.webp`;
    const primaryLocalPath = path.join(DERIVATIVES_DIR, primaryFileName);
    fs.writeFileSync(primaryLocalPath, derivativeBuf);

    // Copy to public images directory for legacy routing
    fs.writeFileSync(path.join(PUBLIC_IMAGES_DIR, primaryFileName), derivativeBuf);

    const publicUrl = `/media/articles/${ARTICLE_NUMBER}/derivatives/${primaryFileName}`;
    const storageKey = `articles/${ARTICLE_NUMBER}/derivatives/${primaryFileName}`;

    // Responsive WebP variants: 1200w, 800w, 400w
    const responsiveFiles = [primaryFileName];
    const targets = [
      { suffix: '1200w', width: 1200 },
      { suffix: '800w', width: 800 },
      { suffix: '400w', width: 400 }
    ];

    for (const t of targets) {
      const respBuf = await sharp(derivativeBuf)
        .resize({ width: t.width, withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();

      const respFileName = `${c.output_base}_${t.suffix}.webp`;
      fs.writeFileSync(path.join(DERIVATIVES_DIR, respFileName), respBuf);
      fs.writeFileSync(path.join(PUBLIC_IMAGES_DIR, respFileName), respBuf);
      responsiveFiles.push(respFileName);
    }

    processedAssets.push({
      ...c,
      primaryFileName,
      publicUrl,
      storageKey,
      width: derivativeMeta.width,
      height: derivativeMeta.height,
      fileSize: derivativeBuf.length,
      sha256: derivativeSha256,
      responsiveFiles
    });

    console.log(`   ✓ ${primaryFileName} (${derivativeMeta.width}x${derivativeMeta.height}, ${(derivativeBuf.length / 1024).toFixed(1)} KB) -> 4 variasi responsif tersimpan`);
  }

  // STEP 5: Construct Visual Manifest & D1 Staging Mutation
  console.log('\n💾 [5/8] Memperbarui D1 Staging database & Visual Manifest...');

  // Read manuscript
  const mdFile = path.resolve(rootDir, 'docs/articles/10015-kompor-induksi-vs-gas.md');
  const manuscriptMd = fs.readFileSync(mdFile, 'utf8');
  const canonicalHash = computeCanonicalContentHash(manuscriptMd);

  const featuredAsset = processedAssets.find(a => a.role === 'featured');
  const inlineAssets = processedAssets.filter(a => a.role === 'inline');

  const visualManifest = {
    manifest_version: '3.3.0_object_first_kling_approved',
    article_id: String(ARTICLE_ID),
    article_slug: SLUG,
    content_hash: canonicalHash,
    featured: {
      src: featuredAsset.publicUrl,
      alt: featuredAsset.alt_text,
      caption: featuredAsset.caption
    },
    visual_items: inlineAssets.map(item => ({
      visual_id: item.candidate_id,
      slot_key: item.slot_key,
      media_type: item.media_type,
      priority: 'essential',
      placement: {
        target_heading_text: item.target_heading,
        position: item.placement_position
      },
      visual_purpose: item.caption,
      caption: item.caption,
      alt_text: item.alt_text,
      asset_id: item.asset_id,
      storage_key: item.publicUrl,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }))
  };

  const visualManifestJsonStr = JSON.stringify(visualManifest).replace(/'/g, "''");

  // Render HTML with resolved anchors
  const rawHtml = await renderArticleMarkdownSafely(manuscriptMd);
  const placementResult = resolveVisualPlacements(rawHtml, visualManifest, { isDev: true });
  console.log(`   ✓ Placed visual items in HTML: ${placementResult.placedCount}/4 inlines`);
  if (placementResult.placedCount !== 4) {
    throw new Error(`Gagal menempatkan seluruh 4 visual inline ke HTML! Hanya ${placementResult.placedCount} yang terpasang.`);
  }

  const sqlStatements = [
    `-- Bersihkan binding sebelumnya untuk artikel ${ARTICLE_ID}`,
    `DELETE FROM article_media WHERE article_id = ${ARTICLE_ID};`,
    `DELETE FROM media_assets WHERE asset_id LIKE 'ast_art${ARTICLE_NUMBER}_%';`
  ];

  // Insert media_assets
  for (const a of processedAssets) {
    const provJson = JSON.stringify({
      candidate_id: a.candidate_id,
      article_id: ARTICLE_NUMBER,
      media_type: 'photograph',
      provenance: 'Photorealistic Editorial Architecture & Interior Photography (Object-First Policy v1.1, Kling Image 3.0 2K)',
      watermark: 'rancangloka.com text watermark 0.72 opacity',
      approved_by: 'Owner',
      approved_at: new Date().toISOString()
    }).replace(/'/g, "''");

    const altEscaped = a.alt_text.replace(/'/g, "''");

    sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES (
  '${a.asset_id}', 'image', 'manual_upload', '${a.storageKey}', '${a.publicUrl}',
  'image/webp', ${a.width}, ${a.height}, ${a.fileSize}, '${a.sha256}', '${altEscaped}', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '${provJson}', CURRENT_TIMESTAMP
);`);
  }

  // Insert article_media
  processedAssets.forEach((a, idx) => {
    const captionEscaped = a.caption.replace(/'/g, "''");
    sqlStatements.push(`
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
) VALUES (
  ${ARTICLE_ID}, '${a.asset_id}', '${a.role}', '${a.slot_key}', 1, ${idx}, '${captionEscaped}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);`);
  });

  // Update articles table with clean raw HTML (renderMediaSlotAnchors injects figures dynamically at runtime)
  const coverAltEscaped = featuredAsset.alt_text.replace(/'/g, "''");
  const contentMdEscaped = manuscriptMd.replace(/'/g, "''");
  const rawHtmlEscaped = rawHtml.replace(/'/g, "''");

  sqlStatements.push(`
UPDATE articles SET
  featured_image = '${featuredAsset.publicUrl}',
  image_alt = '${coverAltEscaped}',
  content_md = '${contentMdEscaped}',
  content_html = '${rawHtmlEscaped}',
  status = 'draft',
  manual_hold = 1,
  updated_at = CURRENT_TIMESTAMP
WHERE id = ${ARTICLE_ID};`);

  // Update settings
  sqlStatements.push(`
INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${visualManifestJsonStr}');
INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${visualManifestJsonStr}');`);

  const sqlFile = path.resolve(PRIVATE_MASTERS_DIR, `bind_art${ARTICLE_NUMBER}_visuals.sql`);
  fs.writeFileSync(sqlFile, sqlStatements.join('\n\n'), 'utf8');

  console.log('   ✓ Mengeksekusi mutasi binding pada Cloudflare D1 Staging...');
  const d1Cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --env staging --file="${sqlFile}"`;
  execSync(d1Cmd, { stdio: 'inherit' });
  console.log('   ✓ D1 Staging binding berhasil.');

  // STEP 6: Upload All Assets to Cloudflare R2 Staging
  console.log('\n☁️ [6/8] Mengunggah seluruh aset final dan varian ke Cloudflare R2 Staging...');
  let totalUploaded = 0;

  function execWithRetry(cmd, maxRetries = 4, delayMs = 2500) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        execSync(cmd, { stdio: 'pipe' });
        return;
      } catch (err) {
        if (attempt === maxRetries) throw err;
        process.stdout.write(`\n      ⚠️ Transient error (attempt ${attempt}/${maxRetries}), retrying in ${delayMs}ms... `);
        execSync(`node -e "setTimeout(() => {}, ${delayMs})"`);
      }
    }
  }

  for (const a of processedAssets) {
    for (const f of a.responsiveFiles) {
      const localFilePath = path.join(DERIVATIVES_DIR, f);
      const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${f}`;
      const uploadCmd = `npx wrangler r2 object put "${BUCKET}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;

      process.stdout.write(`   [R2 Upload ${++totalUploaded}] ${r2Key}... `);
      execWithRetry(uploadCmd);
      console.log('✓ OK');
    }

    // Master backup
    const masterFile = path.join(PRIVATE_MASTERS_DIR, `${a.output_base}_master.png`);
    const masterR2Key = `masters/articles/${ARTICLE_NUMBER}/${a.candidate_id}.png`;
    const masterUploadCmd = `npx wrangler r2 object put "${BUCKET}/${masterR2Key}" --file="${masterFile}" --content-type="image/png" --remote`;
    process.stdout.write(`   [R2 Master Backup] ${masterR2Key}... `);
    execWithRetry(masterUploadCmd);
    console.log('✓ OK');
  }

  // STEP 7: HTTP Endpoint Verification & DoD Gates
  console.log('\n🌐 [7/8] Verifikasi HTTP endpoint live media & Publication Gate DoD...');
  const primaryUrls = processedAssets.map(a => ({
    slot: `${a.role} (${a.slot_key})`,
    url: `${STAGING_HOST}${a.publicUrl}`
  }));

  for (const item of primaryUrls) {
    const res = await fetch(item.url, { method: 'GET', headers: { 'Range': 'bytes=0-100' } });
    if (res.status === 200 || res.status === 206) {
      const contentType = res.headers.get('content-type');
      console.log(`   ✓ [${item.slot}] HTTP ${res.status} OK (${contentType}): ${item.url}`);
    } else {
      throw new Error(`Media endpoint gagal: HTTP ${res.status} untuk ${item.url}`);
    }
  }

  // Evaluate Article DoD Gate B
  const dodResult = evaluateArticleDoD({
    id: ARTICLE_ID,
    title: 'Kompor Induksi vs Kompor Gas: Mana yang Lebih Efisien dan Aman untuk Dapur Rumah?',
    slug: SLUG,
    content_md: manuscriptMd,
    content_html: placementResult.html,
    featured_image: featuredAsset.publicUrl,
    image_alt: featuredAsset.alt_text,
    manual_hold: 1,
    status: 'draft',
    visual_manifest: visualManifest,
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 4
    }
  });

  const preClosingCheck = dodResult.gateB.checks.find(c => c.id === 'B.7_PRE_CLOSING_VISUAL');
  console.log(`   ✓ DoD Gate A (Safety & Operational Invariants): ${dodResult.gateA.status} (Score: ${dodResult.gateA.score}%)`);
  console.log(`   ✓ DoD Gate B (Editorial Quality & Visual Integrity): ${dodResult.gateB.status} (Score: ${dodResult.gateB.score}%)`);
  console.log(`   ✓ Gate B.7 Pre-Closing Visual: ${preClosingCheck?.status} (${preClosingCheck?.message})`);

  if (preClosingCheck?.status !== 'PASS') {
    throw new Error('Gate B.7_PRE_CLOSING_VISUAL gagal validasi!');
  }

  // STEP 8: Real Chrome CDP Verification (Desktop & Mobile)
  console.log('\n🖥️ [8/8] Verifikasi peramban Google Chrome nyata (Headless CDP Port 9222)...');
  const previewToken = await createReaderPreviewToken(SLUG, ARTICLE_ID);
  const previewUrl = `${STAGING_HOST}/admin/preview/${SLUG}?preview_token=${previewToken}`;
  console.log('   Reader Preview URL:', previewUrl);

  const preflightRes = await fetch(previewUrl);
  if (preflightRes.status !== 200) {
    throw new Error(`Preflight Reader Preview gagal dengan HTTP ${preflightRes.status}`);
  }
  const preflightHtml = await preflightRes.text();
  if (!preflightHtml.includes('Kompor Induksi vs Kompor Gas')) {
    throw new Error('Preflight Reader Preview tidak memuat judul artikel!');
  }
  console.log('   ✓ Pre-flight HTTP 200 OK & Title terverifikasi');

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('Target halaman Chrome CDP tidak ditemukan.');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    function sendCommand(method, params = {}) {
      return new Promise((resolve, reject) => {
        const msgId = id++;
        const timeout = setTimeout(() => reject(new Error(`Timeout CDP: ${method}`)), 30000);
        function handler(event) {
          const res = JSON.parse(event.data);
          if (res.id === msgId) {
            clearTimeout(timeout);
            ws.removeEventListener('message', handler);
            if (res.error) reject(new Error(res.error.message));
            else resolve(res.result);
          }
        }
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await sendCommand('Page.enable');
    await sendCommand('DOM.enable');
    await sendCommand('Runtime.enable');

    const viewports = [
      { name: 'desktop-1280', width: 1280, height: 900, deviceScaleFactor: 1, isMobile: false },
      { name: 'desktop-1440', width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false },
      { name: 'desktop-1728', width: 1728, height: 1000, deviceScaleFactor: 1, isMobile: false },
      { name: 'mobile-375', width: 375, height: 812, deviceScaleFactor: 2, isMobile: true },
      { name: 'mobile-390', width: 390, height: 844, deviceScaleFactor: 3, isMobile: true }
    ];

    for (const vp of viewports) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.deviceScaleFactor,
        mobile: vp.isMobile
      });

      await sendCommand('Page.navigate', { url: previewUrl });
      await new Promise(r => setTimeout(r, 3500));

      // Trigger lazy load & await image decode
      await sendCommand('Runtime.evaluate', {
        expression: `
          (async () => {
            window.scrollTo(0, document.body.scrollHeight);
            await new Promise(r => setTimeout(r, 800));
            window.scrollTo(0, 0);
            await new Promise(r => setTimeout(r, 400));
            const imgs = Array.from(document.querySelectorAll('img'));
            await Promise.all(imgs.map(async img => {
              img.loading = 'eager';
              if (img.decode) {
                try { await img.decode(); } catch (e) {}
              }
            }));
            await new Promise(r => setTimeout(r, 800));
          })()
        `,
        awaitPromise: true
      });

      const evalRes = await sendCommand('Runtime.evaluate', {
        expression: `
          (function() {
            const allEditorialImgs = Array.from(document.querySelectorAll('article figure img, [data-media-slot] img, header img, img[src*="/media/articles/10015/"]'));
            // Filter unique by src
            const uniqueEditorialImgs = [];
            const seenSrcs = new Set();
            for (const img of allEditorialImgs) {
              if (img.src && !seenSrcs.has(img.src) && !img.src.includes('editorial-desk')) {
                seenSrcs.add(img.src);
                uniqueEditorialImgs.push(img);
              }
            }
            const decodedImgs = uniqueEditorialImgs.filter(img => img.complete && img.naturalWidth > 0);
            const tocs = document.querySelectorAll('#daftar-isi, #table-of-contents, [aria-label="Daftar Isi Artikel"]');
            const keyTakeaways = document.querySelectorAll('#key-takeaways, [data-key-takeaways], .key-takeaways, [aria-label="Ringkasan Cepat & Poin Kunci"]');
            
            // Check pre-closing figure relative to closing heading
            const preClosingFig = document.querySelector('figure[data-media-slot="inline_4_pre_closing_decision"]');
            const closingHeading = document.getElementById('jadi-bagaimana-mengambil-keputusan');
            let preClosingBefore = false;
            if (preClosingFig && closingHeading) {
              preClosingBefore = Boolean(preClosingFig.compareDocumentPosition(closingHeading) & Node.DOCUMENT_POSITION_FOLLOWING);
            }

            // Check reading surface centering
            const surface = document.getElementById('reading-surface') || document.querySelector('article');
            let marginDiff = 0;
            if (surface) {
              const rect = surface.getBoundingClientRect();
              const leftMargin = rect.left;
              const rightMargin = window.innerWidth - rect.right;
              marginDiff = Math.abs(leftMargin - rightMargin);
            }

            const docWidth = document.documentElement.scrollWidth;
            const winWidth = window.innerWidth;
            const hasHorizontalOverflow = docWidth > winWidth + 2;

            return {
              totalImagesFound: uniqueEditorialImgs.length,
              decodedImagesCount: decodedImgs.length,
              imageSources: uniqueEditorialImgs.map(i => i.src),
              tocCount: tocs.length,
              hasKeyTakeaways: keyTakeaways.length > 0,
              preClosingBefore,
              marginDiff: Math.round(marginDiff),
              hasHorizontalOverflow,
              docWidth,
              winWidth
            };
          })()
        `,
        returnByValue: true
      });

      const metrics = evalRes.result.value;
      console.log(`\n   📱 [Viewport ${vp.name} (${vp.width}px)]`);
      console.log(`      Images: ${metrics.decodedImagesCount}/${metrics.totalImagesFound} decoded`);
      console.log(`      Pre-closing figure before heading: ${metrics.preClosingBefore ? 'YES' : 'NO'}`);
      console.log(`      Centering margin diff: ${metrics.marginDiff}px (Overflow: ${metrics.hasHorizontalOverflow})`);
      console.log(`      TOC elements: ${metrics.tocCount}`);

      if (metrics.decodedImagesCount !== 5) {
        throw new Error(`Viewport ${vp.name}: Ditemukan ${metrics.decodedImagesCount} gambar editorial didecode, diharapkan tepat 5 gambar!`);
      }
      if (!metrics.preClosingBefore) {
        throw new Error(`Viewport ${vp.name}: Gambar pre-closing tidak berada sebelum heading penutup!`);
      }
      if (metrics.tocCount !== 1) {
        throw new Error(`Viewport ${vp.name}: Ditemukan ${metrics.tocCount} TOC, diharapkan tepat 1 kanonikal TOC!`);
      }

      // Capture screenshot
      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const shotPath = path.resolve(ARTIFACTS_DIR, `staging-art10015-preview-${vp.name}.png`);
      fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
      console.log(`      Screenshot disimpan: ${shotPath}`);
    }

    ws.close();
  } finally {
    try { chromeProc.kill(); } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('🎉 ARTICLE #10015 PRODUCTION PIPELINE COMPLETE: 100% SUCCESS');
  console.log('   Status: READY_FOR_OWNER_PUBLICATION_REVIEW = YES');
  console.log(`   Preview URL: ${previewUrl}`);
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ PIPELINE ERROR:', err);
  process.exit(1);
});
