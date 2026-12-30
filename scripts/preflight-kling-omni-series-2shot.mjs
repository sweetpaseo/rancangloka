/**
 * RANCANGLOKA — PREFLIGHT 2-SHOT IMAGE SERIES STORYBOARD (ARTICLE #10011)
 * File: scripts/preflight-kling-omni-series-2shot.mjs
 *
 * Prepares the complete storyboard and API payload for generating 2 additional
 * editorial photos via Kling Image 3.0 Omni Image Series Mode.
 *
 * Invariants:
 * 1. ZERO PAID CALLS: Pure preflight validation, zero spend incurred ($0.00).
 * 2. HOUSE IDENTITY LOCK v1.2: Anchored to real Cover image pixels.
 * 3. COMPOSITIONALLY DISTINCT:
 *    - Shot A (Section 2): 45-degree three-quarter cooking perspective with gentle steam.
 *    - Shot B (Section 3): 90-degree lateral side-profile elevation showing vertical mounting clearance.
 * 4. STRICT FLAT INDUCTION: Ban on all gas burners, raised grates, and knobs.
 * 5. STRICT NO HALLUCINATION: Ban on upper wall wooden louvers or unproven duct penetrations.
 * 6. SERIES BUDGET: Exactly 2 output frames @ 8 units = 16 Kling units (~US$0.0392).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  KlingImageProviderAdapter,
  KLING_MODEL_V3_OMNI,
  KLING_UNITS_PER_IMAGE_2K
} from '../src/lib/media/kling-image-adapter.ts';
import {
  getKitchenVentilationHouseProfile,
  lockHouseIdentityFromCover
} from '../src/lib/editorial/house-identity.ts';
import { inspectImageBinary } from '../src/lib/editorial/image-pixel-inspector.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load .env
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
const ARTIFACT_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const PRIVATE_MASTERS_DIR = path.resolve(rootDir, 'storage/masters/art10011');
const COVER_PATH = path.join(PRIVATE_MASTERS_DIR, 'art10011_cover_kling_omni.png');

async function main() {
  console.log('================================================================');
  console.log('📸 RANCANGLOKA — PREFLIGHT 2-SHOT KLING OMNI IMAGE SERIES');
  console.log('================================================================');
  console.log('Target Article   : Article #10011 (Staging ID 10) — Ventilasi Dapur Tanpa Jendela');
  console.log('Provider Model   : Kling Image 3.0 Omni (kling-v3-omni)');
  console.log('Mode             : Native Image Series (result_type: "series")');
  console.log('Series Amount    : 2 Output Frames (2K, 16:9)');
  console.log('Estimated Units  : 16 Kling Units (~US$0.0392 / ~Rp 639 IDR)');
  console.log('----------------------------------------------------------------\n');

  // Step 1: Verify Cover Anchor on Disk
  console.log('[1/5] Verifikasi Cover Anchor di Master Storage...');
  if (!fs.existsSync(COVER_PATH)) {
    throw new Error(`Cover master tidak ditemukan di: ${COVER_PATH}`);
  }

  const coverInspection = inspectImageBinary(COVER_PATH);
  console.log(`   ✓ Master File     : ${path.basename(COVER_PATH)}`);
  console.log(`   ✓ Format          : ${coverInspection.format} (${(coverInspection.size_bytes / (1024*1024)).toFixed(2)} MB)`);
  console.log(`   ✓ Dimensi         : ${coverInspection.width} x ${coverInspection.height} px`);
  console.log(`   ✓ SHA-256         : ${coverInspection.sha256}`);
  console.log(`   ✓ Entropy         : ${coverInspection.entropy} (Data Piksel Nyata)`);

  const coverBase64 = fs.readFileSync(COVER_PATH).toString('base64');
  console.log(`   ✓ Base64 Anchor   : ${coverBase64.length} karakter`);

  // Step 2: Lock House Identity Profile
  console.log('\n[2/5] Mengunci House Identity Lock v1.2...');
  const baseProfile = getKitchenVentilationHouseProfile(
    'ventilasi-dapur-tanpa-jendela-canary-10011',
    'Ventilasi Dapur Tanpa Jendela: Solusi Cooker Hood Resirkulasi vs Exhaust Fan Dinding'
  );

  const lockedProfile = lockHouseIdentityFromCover(baseProfile, {
    cover_image_id: 'art10011_cover_kling_omni',
    cover_image_path: COVER_PATH,
    cover_image_sha256: coverInspection.sha256,
    observed_kitchen_topology: 'U_SHAPE',
    topology_divergence_from_initial: true,
    topology_notes: 'Dapur kompak U-shape sesuai citra cover anchor nyata.',
    observed_fixed_appliances: {
      cooktop_type: 'FLAT_GLASS_INDUCTION',
      cooktop_description: 'Kompor tanam flat flush kaca induksi hitam tanpa tungku gas',
      cooktop_location_relative: 'Meja tengah solid surface krem',
      hood_type: 'SLIM_UNDER_CABINET',
      hood_description: 'Cooker hood slim stainless steel ramping terpasang di bawah kabinet atas'
    },
    observed_cabinetry: {
      lower_cabinets: 'HPL jati muda matte serat kayu horizontal',
      upper_cabinets: 'Kabinet gantung kayu jati muda dengan rak bersih',
      countertop: 'Solid surface krem terang matte',
      backsplash: 'Keramik subway tile krem rapi dengan nat halus'
    },
    observed_flooring: 'Lantai semen ekspos / teraso abu-abu muda matte'
  });

  console.log('   ✓ House Identity terkunci: U-shape compact kitchen, flat glass induction, slim stainless hood, teak cabinetry.');

  // Step 3: Define the 2 Distinct Shots and Target Headings
  console.log('\n[3/5] Merumuskan Storyboard Dua Shot Baru...');

  const targetHeadings = [
    {
      slot: 'inline_2',
      shot_id: 'shot_a',
      target_heading_text: '2. Kapan masing-masing sistem terasa kurang efektif?',
      title: 'Shot A: Realistic Cooking Perspective in Enclosed Kitchen',
      role: 'cooking_condition_side_angle',
      angle: '45-DEGREE THREE-QUARTER SIDE ANGLE',
      distance: 'MEDIUM SHOT',
      description:
        'Side perspective showing realistic cooking conditions in a windowless space. Camera positioned at a 45-degree three-quarter angle from the side preparation counter looking toward the cooking zone. Shows the U-shaped layout, teak woodgrain lower cabinets, and exactly one stainless steel cooking pot resting on the flat flush black glass induction cooktop. A soft, gentle plume of steam rises straight up toward the slim stainless steel cooker hood intake. Dimmable warm residential lighting (3000K), lived-in Indonesian apartment kitchen atmosphere. Strictly flat induction surface with no raised burner grates, and strictly enclosed walls with no exterior window.'
    },
    {
      slot: 'inline_3',
      shot_id: 'shot_b',
      target_heading_text: '3. Apa yang perlu disiapkan sebelum pemasangan?',
      title: 'Shot B: Mounting Clearance & Installation Elevation',
      role: 'mounting_clearance_elevation',
      angle: '90-DEGREE LATERAL SIDE PROFILE ELEVATION',
      distance: 'MEDIUM ARCHITECTURAL ELEVATION',
      description:
        'Lateral side-profile architectural elevation showing under-cabinet installation clearance and equipment proportions. Camera positioned parallel to the countertop in a crisp 90-degree lateral elevation view. Displays the clean vertical distance of approximately 65-75 cm between the flat flush black glass induction cooktop and the underside of the slim stainless steel cooker hood mounted below the teak wall cabinet. Smooth cream tile backsplash with fine grout lines, uncluttered countertop, precise architectural alignment. Strictly flat cooktop surface, no protruding burner hardware, no hallucinated upper wall louvers, no exposed exterior ductwork.'
    }
  ];

  for (const h of targetHeadings) {
    console.log(`\n   --- [${h.slot.toUpperCase()}] ${h.title} ---`);
    console.log(`       Target Heading : "${h.target_heading_text}"`);
    console.log(`       Sudut Kamera   : ${h.angle} (${h.distance})`);
    console.log(`       Tujuan Visual  : ${h.description.slice(0, 110)}...`);
  }

  // Step 4: Build Coherent 2-Shot Series Prompt
  console.log('\n[4/5] Menyusun Master Prompt & Negative Prompt Kling Omni...');

  const seriesPrompt = [
    `A coherent 2-shot architectural editorial photography series of the exact same compact modern tropical Indonesian home kitchen from <<<image_1>>>, maintaining 100% architectural and material continuity across both panels:`,
    `[IMMUTABLE ARCHITECTURE & EQUIPMENT - BOTH SHOTS]`,
    `- Kitchen Layout: Compact U-shaped kitchen layout strictly identical to <<<image_1>>>.`,
    `- Fixed Appliances: Cooktop is strictly flat flush black glass induction cooktop built seamlessly into the cream countertop (STRICTLY NO gas burners, NO raised burner rings, NO iron pan supports, NO protruding knobs, NO open flame). Cooker hood is slim stainless steel profile mounted directly underneath the teak wall cabinet.`,
    `- Materials: Lower cabinets in light teak woodgrain matte finish with horizontal grain, upper cabinets in matching teak woodwork, countertop in matte cream solid surface, backsplash in cream subway tiles with fine grout, flooring in light grey honed terrazzo.`,
    `- Space Architecture: Fully enclosed interior kitchen without external windows, warm diffused tropical interior lighting (3000K warm-neutral balance), lived-in residential atmosphere, zero CGI gloss, zero text overlays.`,
    `- Human Presence: Unpopulated architectural photography (zero people, zero models).`,
    `[PANEL SEQUENCE SPECIFICATIONS]`,
    `SHOT 1 (${targetHeadings[0].role}): ${targetHeadings[0].description}`,
    `SHOT 2 (${targetHeadings[1].role}): ${targetHeadings[1].description}`,
    `PHOTOGRAPHIC STANDARD: Hasselblad medium-format camera, architectural magazine editorial standard, natural crisp depth of field, tactile material textures, zero distortion.`
  ].join('\n');

  const negativePrompt = [
    'duplicate camera angle of cover',
    'straight-on frontal eye level view',
    'gas burner rings and grates',
    'protruding gas knobs on cooktop',
    'cast iron pan supports',
    'gas flame',
    'blue fire',
    'open flame',
    'chimney hood',
    'canopy hood',
    'different cooker hood',
    'white glossy cabinets',
    'marble countertops',
    'granite countertop',
    'western luxury mansion',
    'huge kitchen island',
    'wooden louver on wall',
    'wall vent grille on upper wall',
    'exterior window with outdoor sunlight',
    'distorted geometry',
    'cartoon',
    '3d render',
    'illustration',
    'CGI',
    'technical diagram',
    'arrows',
    'flow lines',
    'schematic callouts',
    'labels',
    'watermark',
    'logo',
    'text overlays'
  ].join(', ');

  console.log('   ✓ Prompt disusun (Panjang prompt:', seriesPrompt.length, 'karakter)');
  console.log('   ✓ Negative prompt disusun (Panjang negative prompt:', negativePrompt.length, 'karakter)');

  // Step 5: Validate Payload against Kling Adapter
  console.log('\n[5/5] Validasi Payload API Kling Image 3.0 Omni...');
  const adapter = new KlingImageProviderAdapter({
    apiKey: KLING_KEY || 'dummy_preflight_key',
    model: KLING_MODEL_V3_OMNI
  });

  const candidateRequest = {
    model: KLING_MODEL_V3_OMNI,
    model_override: KLING_MODEL_V3_OMNI,
    prompt: seriesPrompt,
    negative_prompt: negativePrompt,
    result_type: 'series',
    series_amount: 2,
    resolution: '2K',
    aspect_ratio: '16:9',
    reference_image: coverBase64
  };

  const payloadInspection = adapter.buildSubmissionPayload(candidateRequest);
  console.log(`   ✓ Submission Endpoint Target : ${payloadInspection.endpoint}`);
  console.log(`   ✓ Model Name Payload         : ${payloadInspection.payload.model_name}`);
  console.log(`   ✓ Result Type Payload        : ${payloadInspection.payload.result_type}`);
  console.log(`   ✓ Series Amount Payload      : ${payloadInspection.payload.series_amount}`);
  console.log(`   ✓ Resolution Payload         : ${payloadInspection.payload.resolution}`);
  console.log(`   ✓ Aspect Ratio Payload       : ${payloadInspection.payload.aspect_ratio}`);
  console.log(`   ✓ Image List Conditioning    : ${payloadInspection.payload.image_list?.length} image reference bound`);
  console.log(`   ✓ Masked Headers Auth        : ${payloadInspection.maskedHeaders.Authorization}`);

  const unitsDeduction = candidateRequest.series_amount * KLING_UNITS_PER_IMAGE_2K;
  console.log(`   ✓ Units Deduction Estimate   : ${unitsDeduction} Kling units (~US$0.0392 / ~Rp 639 IDR)`);

  const hasApiKey = Boolean(KLING_KEY && KLING_KEY.length > 10);
  console.log(`   ✓ API Key Status             : ${hasApiKey ? '✅ TERSEDIA DI .ENV' : '❌ TIDAK DITEMUKAN'}`);

  // Write Preflight Report to Artifacts
  const preflightReport = [
    '# RancangLoka — Kling Image Series 2-Shot Preflight Report',
    '',
    `**Target**: Canary Article #10011 (Staging ID 10) — *Ventilasi Dapur Tanpa Jendela*  `,
    `**Provider Model**: Kling Image 3.0 Omni (\`${KLING_MODEL_V3_OMNI}\`)  `,
    `**Endpoint**: \`${payloadInspection.endpoint}\`  `,
    `**Result Type**: \`${payloadInspection.payload.result_type}\`  `,
    `**Series Amount**: \`${payloadInspection.payload.series_amount}\`  `,
    `**Estimated Units**: **${unitsDeduction} Kling Units** (~US$0.0392 / ~Rp 639 IDR)  `,
    `**Cover Reference Anchor**: \`${path.basename(COVER_PATH)}\` (SHA256: \`${coverInspection.sha256.substring(0, 16)}...\`)  `,
    '',
    '---',
    '',
    '## 1. Dua Heading Penempatan Terpilih',
    '',
    `1. **Inline 2 (Shot A)**:  `,
    `   - **Heading Target**: \`## 2. Kapan masing-masing sistem terasa kurang efektif?\`  `,
    `   - **Peran Editorial**: Realistis memasak di ruang tertutup tanpa jendela (uap halus, panci stainless di atas kompor induksi).  `,
    `   - **Sudut Pandang**: 45° three-quarter diagonal medium shot (berbeda tegas dari Cover yang frontal).  `,
    '',
    `2. **Inline 3 (Shot B)**:  `,
    `   - **Heading Target**: \`## 3. Apa yang perlu disiapkan sebelum pemasangan?\`  `,
    `   - **Peran Editorial**: Menampilkan jarak vertikal instalasi (*vertical mounting clearance* ~65–75 cm) antara permukaan kompor dan dasar tudung hisap di bawah kabinet gantung.  `,
    `   - **Sudut Pandang**: 90° lateral side-profile elevation (arsitektural profil samping).  `,
    '',
    '---',
    '',
    '## 2. Prompt Master Lengkap (2-Shot Coherent)',
    '',
    '```text',
    seriesPrompt,
    '```',
    '',
    '## 3. Negative Prompt',
    '',
    '```text',
    negativePrompt,
    '```',
    '',
    '---',
    '',
    '## 4. Invarian Keselamatan & Status Kesiapan',
    '',
    '- **Status Biaya**: **$0.00 USD (0 Unit Digunakan)** — Pure preflight, zero paid calls.',
    '- **Status Eksekusi**: **READY FOR OWNER AUTHORIZATION** (Siap dieksekusi dengan otorisasi Owner 16 unit).',
    '- **Status Artikel CMS**: Tetap **`draft`**, zero auto-publish.',
    '- **Aset Terpasang (Cover & Shot 2)**: 100% aman dan tidak tersentuh.'
  ].join('\n');

  const reportPath = path.resolve(ARTIFACT_DIR, 'kling_omni_2shot_preflight_storyboard.md');
  fs.writeFileSync(reportPath, preflightReport, 'utf8');
  console.log(`\n📄 Laporan preflight disimpan di artefak: ${reportPath}`);

  console.log('\n================================================================');
  console.log('🎉 PREFLIGHT COMPLETED SUCCESSFULLY — ZERO PAID CALLS INCURRED');
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('❌ Preflight Error:', err);
  process.exit(1);
});
