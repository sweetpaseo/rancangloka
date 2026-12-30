/**
 * RancangLoka — Targeted Seedream V2 Production Test (HERMES-VISUAL-EDITORIAL-V2)
 *
 * Seedream-First Routing:
 * Model: bytedance/seedream/v5/pro/text-to-image
 * Verified Price: $0.0675 per generation
 * Total Planned Spend: 2 * $0.0675 = $0.1350 USD (Hard Budget Cap <= $0.2700)
 *
 * Executes Deep Prompt V2 for:
 * 1. Cover Hero (art10000_v2_cover_seedream-pro.jpg)
 * 2. Inline Courtyard (art10000_v2_inline_seedream-pro.jpg)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Secure FAL_KEY retrieval
const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const keyMatch = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);
if (!keyMatch) {
  console.error('[BUDGET_GUARD] FAL_KEY missing in .env');
  process.exit(1);
}
const FAL_KEY = keyMatch[1].trim();

// 2. Verified fal.ai Price Guard
const SEEDREAM_PRO_ENDPOINT = 'https://fal.run/bytedance/seedream/v5/pro/text-to-image';
const VERIFIED_PRICE_USD = 0.0675;
const MAX_V2_SPEND_LIMIT_USD = 0.2700;
const CUMULATIVE_PREVIOUS_SPEND_USD = 0.7985;
const TOTAL_PILOT_HARD_CAP_USD = 2.0000;

console.log('=============================================================');
console.log('  RancangLoka — Seedream V2 Deep Editorial Generation');
console.log('=============================================================');
console.log(`Model: bytedance/seedream/v5/pro/text-to-image`);
console.log(`Price per image: US$${VERIFIED_PRICE_USD.toFixed(4)}`);
console.log(`Previous Cumulative Spend: US$${CUMULATIVE_PREVIOUS_SPEND_USD.toFixed(4)}`);
console.log(`Max V2 Spend Cap: US$${MAX_V2_SPEND_LIMIT_USD.toFixed(4)}`);
console.log(`Total Pilot Hard Cap: US$${TOTAL_PILOT_HARD_CAP_USD.toFixed(4)}`);

// 3. Deep Prompt V2 Definitions
export const DEEP_V2_COVER_PROMPT = [
  'Photorealistic architectural photograph for RancangLoka editorial magazine.',
  '[EDITORIAL OBJECTIVE] Demonstrate how a narrow 5-meter Indonesian townhouse achieves a bright, breezy, and open atmosphere through an unroofed central inner court connecting living and dining areas without dark solid partitions.',
  '[PRIMARY SUBJECT & SPATIAL FLOW] Eye-level architectural photograph from the foreground living seating area looking across an open-air central landscaped courtyard toward a softly visible dining area in the background. The 5-meter wide layout feels continuous and expansive with no corridor effect. Living area with comfortable modern sofa and coffee table in foreground, expansive floor-to-ceiling glass sliding doors opening to a central lightwell courtyard in midground, clean dining area and stair void softly visible in background.',
  '[BUILDABLE ARCHITECTURE & DETAILS] True constructible residential architecture: visible structural reinforced concrete lintel beam above openings, black powder-coated aluminum sliding glass panels partially open, polished concrete floor, matte off-white plaster walls, compact indoor gravel garden bed.',
  '[CAMERA & COMPOSITION] Realistic eye-level perspective, 35mm architectural lens, sharp straight vertical lines, balanced composition emphasizing spatial depth and horizontal connectivity across the 5-meter width.',
  '[LIGHTING & ATMOSPHERE] Zenith diffuse tropical daylight cascading vertically from the open sky down into the living core, soft ambient fill light, realistic subtle shadows, natural daytime illumination of Jakarta without harsh artificial flares.',
  '[MATERIAL REALISM & LIVED-IN] Authentic Indonesian interior materials: warm natural teak wood furniture, indoor potted monstera and fiddle-leaf fig, clean mortar lines, natural plaster roughness, lived-in warmth without commercial showroom staging. Human-scale furniture proportion for a 5-meter wide home: sofa, books on low table, ceramic planter, feeling genuinely lived-in and comfortable rather than sterile or empty.',
  '[REQUIRED VISUAL EVIDENCE] Must clearly show: 5-meter wide spatial proportion with 3.2m ceiling, Vertical lightwell with real open sky daylight spill, Living room seating in foreground connecting to central court, Operable sliding glass connection on black aluminum frame, Visible concrete lintel beam providing structural plausibility.'
].join(' ');

export const DEEP_V2_INLINE_PROMPT = [
  'Photorealistic architectural photograph for RancangLoka editorial magazine.',
  '[EDITORIAL OBJECTIVE] Visually explain the technical cross-section and floor transition of a compact 1.5 x 2 meter unroofed inner court, demonstrating how rainwater drainage and air ventilation work simultaneously without splashing indoors.',
  '[PRIMARY SUBJECT & SPATIAL FLOW] Eye-level detailed architectural perspective focused on the physical boundary between an indoor dining room and an unroofed 1.5 x 2 meter central courtyard lightwell. Indoor polished floor in immediate foreground stepping down 5-10cm to an unroofed central gravel garden bed, with black aluminum sliding glass doors pushed aside along the boundary.',
  '[BUILDABLE ARCHITECTURE & DETAILS] True open-to-sky void without any glass roof or closed ceiling. A 5-10cm floor level drop from the polished terrazzo dining floor down to a perimeter sunken gravel trench with grey river pebbles for rainwater absorption and floor drain grating. Black aluminum sliding glass doors resting on a concrete curb sill.',
  '[CAMERA & COMPOSITION] Medium architectural perspective (35mm-50mm), eye-level framing capturing both the sunken pebble bed, the operable door track on raised curb, and the vertical void walls opening to the sky.',
  '[LIGHTING & ATMOSPHERE] Direct overhead tropical daylight from the clear zenith sky, natural outdoor exposure, authentic humid tropical Jakarta ambience, soft diffused reflections on damp river pebbles.',
  '[MATERIAL REALISM & LIVED-IN] Rough textured grey river pebbles, matte water-resistant plaster walls, robust tropical foliage (alocasia, ferns in planters), functional hardware and weather seals on sliding door track. Realistic residential scale of 1.5 x 2 meter court: dining chair edge visible in dry zone, clean drainage curb, operable glass doors showing realistic architectural utility.',
  '[REQUIRED VISUAL EVIDENCE] Must clearly show: True open sky above without glass canopy or glazing, Sunken perimeter gravel drainage bed catching rain runoff, 5-10cm step-down level transition between dry interior and wet court, Operable sliding glass door on raised concrete sill.'
].join(' ');

const NEGATIVE_PROMPT = 'narrow empty corridor, hotel hallway trap, closed glass skylight ceiling, sealed roof greenhouse, commercial showroom staging, impossible structural spans, floating columns, oversaturated CGI render, watermark, text overlay, distorted furniture, repeated synthetic plants';

const CANDIDATES_DIR = path.resolve(__dirname, '../public/experimental-media/candidates');
if (!fs.existsSync(CANDIDATES_DIR)) {
  fs.mkdirSync(CANDIDATES_DIR, { recursive: true });
}

const RUNS = [
  {
    slot: 'v2_cover',
    filename: 'art10000_v2_cover_seedream-pro.jpg',
    prompt: DEEP_V2_COVER_PROMPT,
    seed: 10001
  },
  {
    slot: 'v2_inline',
    filename: 'art10000_v2_inline_seedream-pro.jpg',
    prompt: DEEP_V2_INLINE_PROMPT,
    seed: 10002
  }
];

async function runGenerations() {
  const results = [];
  let currentSpend = 0;

  for (const item of RUNS) {
    if (currentSpend + VERIFIED_PRICE_USD > MAX_V2_SPEND_LIMIT_USD) {
      throw new Error(`[BUDGET_GUARD] Generation exceeds max V2 spend cap: ${currentSpend + VERIFIED_PRICE_USD} > ${MAX_V2_SPEND_LIMIT_USD}`);
    }

    console.log(`\n-------------------------------------------------------------`);
    console.log(`Generating Slot: ${item.slot} -> ${item.filename}`);
    console.log(`Target: Seedream 5.0 Pro (1312x672)`);
    console.log(`Prompt preview: ${item.prompt.substring(0, 120)}...`);

    const startTime = Date.now();
    const payloadFile = path.join(__dirname, `temp_payload_${item.slot}.json`);
    const responseFile = path.join(__dirname, `temp_response_${item.slot}.json`);

    fs.writeFileSync(payloadFile, JSON.stringify({
      prompt: item.prompt,
      image_size: { width: 1312, height: 672 },
      seed: item.seed
    }));

    console.log(`Sending POST via curl.exe (timeout 180s)...`);
    execSync(`curl.exe -s --connect-timeout 30 --max-time 180 -X POST -H "Authorization: Key ${FAL_KEY}" -H "Content-Type: application/json" -d @"${payloadFile}" "${SEEDREAM_PRO_ENDPOINT}" -o "${responseFile}"`);

    const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(1);
    const responseText = fs.readFileSync(responseFile, 'utf8');

    let json;
    try {
      json = JSON.parse(responseText);
    } catch (e) {
      console.error(`Invalid JSON response: ${responseText}`);
      throw new Error(`Failed to parse response for ${item.slot}`);
    }

    // Clean up temp files
    try { fs.unlinkSync(payloadFile); } catch (_) {}
    try { fs.unlinkSync(responseFile); } catch (_) {}

    const imageUrl = json.images?.[0]?.url || json.image?.url;
    if (!imageUrl) {
      console.error('Response JSON:', json);
      throw new Error(`No image URL returned in response for ${item.slot}`);
    }

    currentSpend += VERIFIED_PRICE_USD;
    console.log(`Success in ${elapsedSeconds}s! Got image URL: ${imageUrl.substring(0, 60)}...`);
    console.log(`Downloading binary via curl to ${item.filename}...`);

    const outPath = path.join(CANDIDATES_DIR, item.filename);
    execSync(`curl.exe -s -L -o "${outPath}" "${imageUrl}"`);

    const stats = fs.statSync(outPath);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(outPath)).digest('hex');

    console.log(`Downloaded: ${stats.size} bytes | SHA256: ${hash.substring(0, 16)}...`);

    results.push({
      slot: item.slot,
      filename: item.filename,
      local_path: `candidates/${item.filename}`,
      model: 'bytedance/seedream/v5/pro/text-to-image',
      model_display: 'Seedream 5.0 Pro (V2 Deep Prompt)',
      cost_usd: VERIFIED_PRICE_USD,
      latency_sec: Number(elapsedSeconds),
      width: 1312,
      height: 672,
      file_size_bytes: stats.size,
      sha256: hash,
      prompt: item.prompt,
      negative_prompt: NEGATIVE_PROMPT,
      generated_at: new Date().toISOString()
    });
  }

  const finalCumulativeSpend = CUMULATIVE_PREVIOUS_SPEND_USD + currentSpend;
  console.log('\n=============================================================');
  console.log('  GENERATION COMPLETE');
  console.log('=============================================================');
  console.log(`V2 Spend: US$${currentSpend.toFixed(4)}`);
  console.log(`Total Pilot Spend: US$${finalCumulativeSpend.toFixed(4)}`);
  console.log(`Remaining Account Balance: ~US$${(10.00 - finalCumulativeSpend).toFixed(4)}`);

  const manifestPath = path.resolve(__dirname, '../public/experimental-media/fal-benchmark-v2.json');
  fs.writeFileSync(manifestPath, JSON.stringify({
    session: 'SEEDREAM_V2_DEEP_EDITORIAL',
    article_slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
    article_hash: '511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380',
    total_images_generated: results.length,
    v2_spend_usd: currentSpend,
    cumulative_spend_usd: finalCumulativeSpend,
    candidates: results
  }, null, 2));

  console.log(`Saved manifest to ${manifestPath}`);
}

runGenerations().catch(err => {
  console.error('[ERROR]', err);
  process.exit(1);
});
