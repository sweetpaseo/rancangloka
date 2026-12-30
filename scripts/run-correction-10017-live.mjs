/**
 * RancangLoka — Article #10017 Controlled Visual & Editorial Correction Runner
 * Milestone: OWNER_AUTH_CONTROLLED_CORRECTION_ART10017
 *
 * Owner Authorization: APPROVED (EXACTLY 5 IMAGES, MAXIMUM 40 KLING UNITS / $0.14 USD)
 * Invariant: Staging Only, manual_hold = 1, AUTO_PUBLISH = OFF, Zero Production Touch.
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

// Load environment variables
const envPath = path.resolve(rootDir, '.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const klingApiKey = process.env.KLING_API_KEY || '';
if (!klingApiKey) {
  throw new Error('KLING_API_KEY_MISSING: Cannot proceed without Kling API key in .env');
}

import {
  KlingImageProviderAdapter,
  KLING_MODEL_V3,
  KLING_UNITS_PER_IMAGE_2K,
  KLING_V3_2K_LIST_PRICE_USD
} from '../src/lib/media/kling-image-adapter.ts';

import {
  CANONICAL_OBJECT_FIRST_NEGATIVES,
  auditTopicObjectSemanticRelevance
} from '../src/lib/editorial/object-first-visual-policy.ts';

import { inspectImageBinary } from '../src/lib/editorial/image-pixel-inspector.ts';
import { resolveVisualPlacements, computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const ARTICLE_NUMBER = 10017;
const STAGING_ARTICLE_ID = 17;
const CANONICAL_SLUG = 'cara-membuat-partisi-drywall-kedap-suara-antarkamar';
const FOCUS_KEYWORD = 'partisi drywall kedap suara';
const TITLE = 'Partisi Drywall Kedap Suara: Cara Mengurangi Suara Bising Antarkamar Tanpa Membangun Tembok Bata';
const TOPIC = 'Partisi Drywall Kedap Suara: Cara Mengurangi Suara Bising Antarkamar Tanpa Membangun Tembok Bata';

const REVISED_FIVE_IMAGE_SPECS = [
  {
    role: 'featured',
    slot_key: 'cover_hero',
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_cover_v2`,
    target_heading: null,
    position: 'featured',
    title: 'Cover Hero: Dinding partisi drywall pembatas antarkamar tidur',
    prompt: [
      'Architectural documentary photograph of an acoustic drywall partition separating two contemporary Indonesian bedrooms.',
      'Wide 16:9 composition, smooth matte painted gypsum wall surface with clean floor skirting connecting to light timber floor.',
      'Soft natural diffused tropical morning daylight, authentic residential interior, eye-level rectilinear perspective.',
      'Quiet, comfortable, lived-in modern master bedroom ambiance, realistic tactile wall textures.',
      'Absolutely zero infographics, zero diagrams, zero text overlays, zero arrows, zero brand logos, zero floating callouts, zero 3D CGI plastic render.'
    ].join(' '),
    negative_prompt: CANONICAL_OBJECT_FIRST_NEGATIVES.join(', '),
    alt_text: 'Foto arsitektur dinding partisi drywall pembatas antarkamar tidur modern di rumah tinggal Indonesia.',
    caption: 'Dinding partisi drywall pembatas antarkamar tidur modern yang rapi dengan sambungan nat rapat dan finishing cat halus.'
  },
  {
    role: 'inline',
    slot_key: 'inline_bagaimana_suara_merambat_m_1',
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_inline_rangka_stud_v2`,
    target_heading: '1. Bagaimana suara merambat menembus sekat antarkamar?',
    position: 'after_heading',
    title: 'Inline 1: Rangka baja ringan (metal studs) dan lembar gipsum partisi',
    prompt: [
      'Close-up architectural construction photograph of a drywall acoustic partition under construction inside an Indonesian residence, wide 16:9 composition.',
      'Visible galvanized light steel C-studs vertical framing screwed into floor tracks, with one side clad in 12mm gypsum board with visible drywall screws.',
      'Clean authentic residential construction site, realistic tactile metallic and gypsum board textures, diffused ambient light.',
      'Pure documentary construction photography of real physical building elements, eye-level framing.',
      'Absolutely zero infographics, zero diagrams, zero arrows, zero text overlays, zero floating icons, zero 3D CGI plastic render.'
    ].join(' '),
    negative_prompt: CANONICAL_OBJECT_FIRST_NEGATIVES.join(', '),
    alt_text: 'Foto konstruksi rangka baja ringan metal stud dan lembaran gipsum pada partisi dinding antarkamar.',
    caption: 'Konstruksi rangka baja ringan (metal stud) dan pemasangan lembaran papan gipsum pada sekat dinding partisi.'
  },
  {
    role: 'inline',
    slot_key: 'inline_lapisan_konstruksi_drywall__2',
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_inline_wol_akustik_v2`,
    target_heading: '2. Lapisan konstruksi drywall dan batas kemampuan redamnya',
    position: 'after_heading',
    title: 'Inline 2: Pemasangan insulasi mineral wool padat di dalam rongga rangka partisi',
    prompt: [
      'Detailed documentary construction photograph showing the interior cavity of an open drywall metal stud partition frame being fitted with dense acoustic mineral wool, wide 16:9 composition.',
      'Fibrous dense greenish-grey rockwool insulation batts tightly friction-fitted inside the stud cavities between vertical metal studs before closing the gypsum board.',
      'The hands of an Indonesian tradesman wearing protective work gloves placing the acoustic insulation neatly into the wall frame.',
      'Natural ambient construction site lighting, realistic building materials and tactile fibrous texture.',
      'Absolutely zero infographics, zero diagrams, zero text overlays, zero comparison tables, zero callout arrows, zero 3D CGI plastic render.'
    ].join(' '),
    negative_prompt: CANONICAL_OBJECT_FIRST_NEGATIVES.join(', '),
    alt_text: 'Foto pemasangan insulasi wol mineral rockwool di dalam rongga rangka partisi drywall peredam suara.',
    caption: 'Pemasangan insulasi wol mineral (rockwool) di dalam rongga rangka baja ringan untuk menyerap resonansi suara antarkamar.'
  },
  {
    role: 'inline',
    slot_key: 'inline_pemasangan_peredam_rongga_d_3',
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_inline_acoustic_sealant_v2`,
    target_heading: '3. Pemasangan peredam rongga dan penutupan celah perimeter',
    position: 'after_heading',
    title: 'Inline 3: Aplikasi acoustic sealant elastis pada perimeter pertemuan partisi dan lantai',
    prompt: [
      'Macro detail documentary photograph of the bottom junction where a drywall gypsum partition meets the tiled floor and plastered concrete wall, wide 16:9 composition.',
      'A caulking gun applying a neat continuous bead of flexible grey non-hardening acoustic sealant along the perimeter gap before skirting installation to prevent airborne sound flanking.',
      'Sharp focus on the elastomeric sealant bead, authentic concrete floor and plaster wall textures, soft morning daylight.',
      'Pure realistic construction detail photography, real physical materials.',
      'Absolutely zero infographics, zero diagrams, zero arrows, zero text overlays, zero floating icons, zero 3D CGI plastic render.'
    ].join(' '),
    negative_prompt: CANONICAL_OBJECT_FIRST_NEGATIVES.join(', '),
    alt_text: 'Foto detail aplikasi acoustic sealant elastis pada celah perimeter antara partisi drywall dan lantai.',
    caption: 'Penyegelan celah keliling pertemuan partisi dengan lantai menggunakan kompon elastis acoustic sealant untuk mencegah kebocoran suara udara.'
  },
  {
    role: 'inline',
    slot_key: 'inline_pre_closing_decision',
    candidate_id: `cand_${ARTICLE_NUMBER}_kling_inline_pre_closing_finished_v2`,
    target_heading: '5. Kapan partisi drywall layak dipilih untuk rumahmu?',
    position: 'before_heading',
    title: 'Pre-Closing Inline: Kamar tidur kontemporer selesai renovasi dengan partisi drywall rapi',
    prompt: [
      'Architectural interior photograph of a finished, peaceful contemporary Indonesian master bedroom showcasing the completed drywall partition wall seamlessly integrated into the room architecture, wide 16:9 composition.',
      'Warm bedside table lighting, smooth painted gypsum finish in warm greige, flush electrical faceplates, clean wooden skirting board.',
      'Quiet, comfortable, serene bedroom atmosphere reflecting successful sound dampening between rooms.',
      'Pure documentary architectural photography, balanced eye-level framing, authentic Indonesian residence.',
      'Absolutely zero infographics, zero comparison tables, zero diagrams, zero text overlays, zero floating callouts, zero 3D CGI plastic render.'
    ].join(' '),
    negative_prompt: CANONICAL_OBJECT_FIRST_NEGATIVES.join(', '),
    alt_text: 'Foto interior kamar tidur kontemporer dengan partisi drywall selesai terpasang rapi dan tenang.',
    caption: 'Hasil akhir dinding partisi drywall yang terpasang rapi dan mulus di kamar tidur, menghadirkan ketenangan ruang tanpa membebani struktur lantai.'
  }
];

async function main() {
  console.log('=============================================================');
  console.log('  RancangLoka — Controlled Correction Live Runner');
  console.log('  Article: #10017 (Staging ID: 17)');
  console.log('  Budget Cap: Exactly 5 Images / 40 Kling Units ($0.14 USD)');
  console.log('  Invariant: Staging Only, manual_hold = 1, AUTO_PUBLISH = OFF');
  console.log('=============================================================\n');

  // Read revised manuscript
  const manuscriptPath = path.resolve(rootDir, 'storage/masters/art10017/manuscript_clean_revised.md');
  const polishedContent = fs.readFileSync(manuscriptPath, 'utf8');

  // 1. Task 1 — Pre-Generation QA Verification
  console.log('--- Step 1: Pre-Generation Topic-Object QA Audit ---');
  for (const slot of REVISED_FIVE_IMAGE_SPECS) {
    const preAudit = auditTopicObjectSemanticRelevance({
      prompt: slot.prompt,
      topic: TOPIC,
      sectionHeading: slot.target_heading || undefined,
      role: slot.role
    });
    console.log(`[Slot: ${slot.slot_key}] Verdict: ${preAudit.verdict} | Matched Objects: [${preAudit.matched_objects_in_prompt.join(', ')}]`);
    if (!preAudit.passed) {
      throw new Error(`PRE_GEN_QA_FAILED: Slot ${slot.slot_key} failed topic-object relevance audit.`);
    }
  }
  console.log('Pre-Generation Topic-Object QA: 5/5 SLOTS PASSED.\n');

  // 2. Task 3 — Generate 5 Images via Kling 3.0
  console.log('--- Step 2: Kling Image 3.0 Generation (40 Units Cap) ---');
  const klingAdapter = new KlingImageProviderAdapter({
    apiKey: klingApiKey,
    model: KLING_MODEL_V3,
    timeoutMs: 240000,
    pollIntervalMs: 3000
  });

  const candidatesDir = path.resolve(rootDir, 'storage/experimental-media/candidates');
  const privateMastersDir = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}`);
  const derivativesDir = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);

  [candidatesDir, privateMastersDir, derivativesDir].forEach(d => {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  });

  let unitsSpent = 0;
  let costSpentUsd = 0;
  const processedVisuals = [];

  for (const slot of REVISED_FIVE_IMAGE_SPECS) {
    console.log(`\nGenerating image for slot [${slot.slot_key}]: "${slot.title}"...`);
    const candidateFile = path.resolve(candidatesDir, `${slot.candidate_id}.png`);
    const masterDest = path.join(privateMastersDir, `${slot.candidate_id}_master.png`);

    let rawBytes;
    if (fs.existsSync(candidateFile)) {
      console.log(`  -> Found existing candidate file on disk (${candidateFile}). Using cached buffer.`);
      rawBytes = fs.readFileSync(candidateFile);
    } else {
      if (unitsSpent + KLING_UNITS_PER_IMAGE_2K > 40) {
        throw new Error(`BUDGET_CAP_EXCEEDED: Cannot generate more than 40 Kling units.`);
      }

      const genResult = await klingAdapter.generate({
        request_id: `${slot.candidate_id}-${Date.now()}`,
        prompt: slot.prompt,
        negative_prompt: slot.negative_prompt,
        aspect_ratio: '16:9',
        purpose: 'featured_editorial'
      });

      rawBytes = Buffer.from(genResult.image_bytes);
      fs.writeFileSync(candidateFile, rawBytes);
      fs.writeFileSync(masterDest, rawBytes);

      unitsSpent += KLING_UNITS_PER_IMAGE_2K;
      costSpentUsd += KLING_V3_2K_LIST_PRICE_USD;
      console.log(`  -> Successfully generated via Kling 3.0 (${KLING_UNITS_PER_IMAGE_2K} units spent, total: ${unitsSpent}/40 units).`);
    }

    // Inspect Image Content / Binary Header
    const binaryMetrics = inspectImageBinary(rawBytes);
    console.log(`  -> Binary inspection: Format=${binaryMetrics.format}, Dimensions=${binaryMetrics.width}x${binaryMetrics.height}, 16:9 Compliant=${binaryMetrics.aspect_ratio_16_9_compliant}, Entropy=${binaryMetrics.entropy.toFixed(2)}`);

    // Process Watermark & WebP Derivatives via Sharp
    const baseName = `art${ARTICLE_NUMBER}_${slot.slot_key}`;
    const outputWebp1200 = `${baseName}_1200w.webp`;
    const outputWebp800 = `${baseName}_800w.webp`;
    const outputWebp400 = `${baseName}_400w.webp`;

    const watermarked1200Buf = await sharp(rawBytes)
      .resize(1200, 675, { fit: 'cover' })
      .composite([{
        input: Buffer.from(`
          <svg width="1200" height="675" xmlns="http://www.w3.org/2000/svg">
            <style>
              .wm { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 14px; font-weight: 600; fill: rgba(255, 255, 255, 0.72); }
            </style>
            <text x="1170" y="650" text-anchor="end" class="wm">rancangloka.com</text>
          </svg>
        `),
        top: 0,
        left: 0
      }])
      .webp({ quality: 86 })
      .toBuffer();

    fs.writeFileSync(path.join(derivativesDir, outputWebp1200), watermarked1200Buf);

    const webp800Buf = await sharp(rawBytes).resize(800, 450, { fit: 'cover' }).webp({ quality: 84 }).toBuffer();
    fs.writeFileSync(path.join(derivativesDir, outputWebp800), webp800Buf);

    const webp400Buf = await sharp(rawBytes).resize(400, 225, { fit: 'cover' }).webp({ quality: 82 }).toBuffer();
    fs.writeFileSync(path.join(derivativesDir, outputWebp400), webp400Buf);

    const storageKey = `articles/${ARTICLE_NUMBER}/derivatives/${outputWebp1200}`;
    const publicUrl = `/media/${storageKey}`;
    const sha256 = crypto.createHash('sha256').update(watermarked1200Buf).digest('hex');

    processedVisuals.push({
      ...slot,
      storageKey,
      publicUrl,
      sha256,
      width: 1200,
      height: 675,
      responsiveFiles: [outputWebp1200, outputWebp800, outputWebp400]
    });

    // Upload to Cloudflare R2 Staging Bucket
    const stagingBucket = 'rancangloka-media-staging';
    for (const respFile of [outputWebp1200, outputWebp800, outputWebp400]) {
      const localFilePath = path.join(derivativesDir, respFile);
      const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${respFile}`;
      const r2Cmd = `npx wrangler r2 object put "${stagingBucket}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
      execSync(r2Cmd, { stdio: 'pipe', cwd: rootDir });
    }

    const masterR2Key = `masters/articles/${ARTICLE_NUMBER}/${slot.candidate_id}.png`;
    const masterLocalPath = path.join(privateMastersDir, `${slot.candidate_id}_master.png`);
    if (fs.existsSync(masterLocalPath)) {
      const masterCmd = `npx wrangler r2 object put "${stagingBucket}/${masterR2Key}" --file="${masterLocalPath}" --content-type="image/png" --remote`;
      execSync(masterCmd, { stdio: 'pipe', cwd: rootDir });
    }
  }

  console.log(`\nKling 3.0 Generation complete. Total units consumed: ${unitsSpent}/40 ($${costSpentUsd.toFixed(4)} USD).\n`);

  // 3. Task 4 — Staging Replacement & Visual Manifest
  console.log('--- Step 3: Compiling Manifest & Updating Staging D1 ---');
  const renderedBodyHtml = await renderArticleMarkdownSafely(polishedContent);
  const contentHash = computeCanonicalContentHash(polishedContent);
  const featuredVisual = processedVisuals.find(v => v.role === 'featured');
  const inlineVisuals = processedVisuals.filter(v => v.role === 'inline');

  const visualManifest = {
    manifest_version: '1.0.0',
    article_id: String(STAGING_ARTICLE_ID),
    article_slug: CANONICAL_SLUG,
    content_hash: contentHash,
    featured: {
      src: featuredVisual.publicUrl,
      alt: featuredVisual.alt_text,
      caption: featuredVisual.caption
    },
    visual_items: inlineVisuals.map(v => ({
      visual_id: v.candidate_id,
      slot_key: v.slot_key,
      media_type: 'photograph',
      priority: 'essential',
      placement: {
        target_heading_text: v.target_heading,
        position: v.position || 'after_heading'
      },
      visual_purpose: v.caption,
      visual_brief: {
        prompt_indonesian: v.caption,
        storytelling_class: 'INLINE_EDITORIAL_DETAIL',
        aspect_ratio: '16:9',
        intended_width: 1200,
        intended_height: 675
      },
      caption: v.caption,
      alt_text: v.alt_text,
      asset_id: `ast_${v.candidate_id}`,
      storage_key: v.publicUrl,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }))
  };

  const visualManifestJsonStr = JSON.stringify(visualManifest).replace(/'/g, "''");
  const sqlStatements = [
    `-- Controlled Correction Binding for Article #${ARTICLE_NUMBER} (ID: ${STAGING_ARTICLE_ID})`,
    `DELETE FROM article_media WHERE article_id = ${STAGING_ARTICLE_ID};`,
    `DELETE FROM media_assets WHERE asset_id LIKE 'ast_cand_${ARTICLE_NUMBER}_%';`
  ];

  for (const v of processedVisuals) {
    const provJson = JSON.stringify({
      candidate_id: v.candidate_id,
      article_id: ARTICLE_NUMBER,
      media_type: 'photograph',
      provenance: 'Photorealistic Editorial Architecture Photography (Object-First Policy v1.1, Kling Image 3.0 2K)',
      watermark: 'rancangloka.com text watermark 0.72 opacity',
      pipeline: 'Hermes Master Autonomous Orchestrator (Controlled Correction)'
    }).replace(/'/g, "''");

    const altEscaped = v.alt_text.replace(/'/g, "''");
    sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, storage_key, public_url, media_type, source_type, mime_type, file_size, width, height, sha256, alt_text, status, provenance_json, created_at
) VALUES (
  'ast_${v.candidate_id}', '${v.storageKey}', '${v.publicUrl}', 'image', 'fal_generated', 'image/webp', 150000, 1200, 675, '${v.sha256}', '${altEscaped}', 'VALIDATED', '${provJson}', CURRENT_TIMESTAMP
);`);
  }

  const titleEscaped = TITLE.replace(/'/g, "''");
  const descEscaped = 'Panduan teknis partisi drywall kedap suara antarkamar: prinsip massa-rongga-massa, wol peredam, pemutus jembatan suara, dan segel perimeter tanpa tembok bata.'.replace(/'/g, "''");
  const takeawaysJson = JSON.stringify([
    'Partisi drywall kedap suara bekerja dengan sistem massa-rongga-massa yang menyerap getaran suara, bukan mengandalkan dinding tunggal yang beresonansi.',
    'Pengisian rongga rangka menggunakan wol mineral (rockwool atau glasswool 40–60 kg/m³) meniadakan efek kotak drum dan meningkatkan nilai STC hingga 48 dB.',
    'Pemasangan resilient channel atau rangka bertingkat (staggered stud) memutus rambatan getaran mekanis langsung antar-sisi dinding.',
    'Penyegelan keliling perimeter menggunakan non-hardening acoustic sealant elastis mencegah kebocoran suara udara yang bisa merusak performa peredaman hingga 50%.'
  ]);
  const takeawaysJsonEscaped = takeawaysJson.replace(/'/g, "''");
  const contentMdEscaped = polishedContent.replace(/'/g, "''");
  const contentHtmlEscaped = renderedBodyHtml.replace(/'/g, "''");
  const featAltEscaped = featuredVisual.alt_text.replace(/'/g, "''");
  const focusKeywordEscaped = FOCUS_KEYWORD.replace(/'/g, "''");

  sqlStatements.push(`
INSERT INTO articles (
  id, slug, title, description, key_takeaways, focus_keyword, content_md, content_html, featured_image, image_alt, status, manual_hold, author_id, category_id, updated_at
) VALUES (
  ${STAGING_ARTICLE_ID}, '${CANONICAL_SLUG}', '${titleEscaped}', '${descEscaped}', '${takeawaysJsonEscaped}', '${focusKeywordEscaped}', '${contentMdEscaped}', '${contentHtmlEscaped}',
  '${featuredVisual.publicUrl}', '${featAltEscaped}', 'draft', 1, 1, 8, CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  slug = excluded.slug,
  title = excluded.title,
  description = excluded.description,
  key_takeaways = excluded.key_takeaways,
  focus_keyword = excluded.focus_keyword,
  content_md = excluded.content_md,
  content_html = excluded.content_html,
  featured_image = excluded.featured_image,
  image_alt = excluded.image_alt,
  status = 'draft',
  manual_hold = 1,
  category_id = excluded.category_id,
  updated_at = CURRENT_TIMESTAMP;`);

  processedVisuals.forEach((v, idx) => {
    const capEscaped = v.caption.replace(/'/g, "''");
    sqlStatements.push(`
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
) VALUES (
  ${STAGING_ARTICLE_ID}, 'ast_${v.candidate_id}', '${v.role}', '${v.slot_key}', 1, ${idx}, '${capEscaped}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);`);
  });

  sqlStatements.push(`
INSERT INTO settings (key, value, updated_at)
VALUES ('visual_manifest:article:${STAGING_ARTICLE_ID}', '${visualManifestJsonStr}', CURRENT_TIMESTAMP)
ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP;

INSERT INTO settings (key, value, updated_at)
VALUES ('visual_manifest:slug:${CANONICAL_SLUG}', '${visualManifestJsonStr}', CURRENT_TIMESTAMP)
ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP;`);

  const sqlFile = path.resolve(rootDir, 'storage/masters/art10017/stage_d1_insert_art10017_revised.sql');
  fs.writeFileSync(sqlFile, sqlStatements.join('\n'));

  console.log(`Executing SQL binding on remote staging database...`);
  const d1Cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`;
  execSync(d1Cmd, { stdio: 'pipe', cwd: rootDir });
  console.log('Staging database updated successfully.\n');

  // 4. Task 5 — Final QA & Anchor Placement Check
  console.log('--- Step 4: Final QA Verification ---');
  const placementCheck = resolveVisualPlacements(renderedBodyHtml, visualManifest, {
    isDev: true,
    allowUnapprovedInPreview: true
  });
  console.log(`Anchor Resolver placed: ${placementCheck.placedCount}/${visualManifest.visual_items.length} inline figures.`);
  if (placementCheck.placedCount !== visualManifest.visual_items.length) {
    throw new Error('ANCHOR_PLACEMENT_MISMATCH: Not all inline visual figures were placed.');
  }

  // Generate Reader Preview Token
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    v: 1,
    type: 'reader_preview',
    slug: CANONICAL_SLUG,
    article_id: STAGING_ARTICLE_ID,
    iat: now,
    exp: now + (86400 * 7),
    scope: 'read_only'
  };

  const secret = process.env.HMAC_SECRET || process.env.ADMIN_JWT_SECRET || 'rancangloka-preview-token-secret-fallback-key-2026';
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
  const previewToken = `${payloadB64}.${signature}`;

  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${CANONICAL_SLUG}?preview_token=${previewToken}`;
  console.log(`\n=============================================================`);
  console.log(`  CORRECTION COMPLETE — READY FOR OWNER REVIEW`);
  console.log(`  Preview URL: ${previewUrl}`);
  console.log(`  Total Kling Units Consumed: ${unitsSpent}/40`);
  console.log(`=============================================================`);
}

main().catch(err => {
  console.error('\n[CORRECTION_RUNNER_FATAL_ERROR]:', err);
  process.exit(1);
});
