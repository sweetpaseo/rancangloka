/**
 * RancangLoka — Seedream 5.0 Lite V2 Benchmark Test
 * Delta Execution: Generates Cover & Inline using Seedream Lite V2
 *
 * Model: bytedance/seedream/v5/lite/text-to-image
 * Verified Price: US$0.0350 / image
 * Planned Spend: 2 * $0.0350 = US$0.0700
 * Max Spend Cap: US$0.1400
 * Hard Cap Cumulative: <= US$2.00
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

// 2. Budget Guards
const SEEDREAM_LITE_ENDPOINT = 'https://fal.run/bytedance/seedream/v5/lite/text-to-image';
const VERIFIED_PRICE_USD = 0.0350;
const MAX_DELTA_SPEND_USD = 0.1400;
const PREVIOUS_CUMULATIVE_SPEND_USD = 0.9335;
const TOTAL_PILOT_HARD_CAP_USD = 2.0000;

console.log('=============================================================');
console.log('  RancangLoka — Seedream 5.0 Lite V2 Benchmark Generation');
console.log('=============================================================');
console.log(`Model: bytedance/seedream/v5/lite/text-to-image`);
console.log(`Price per image: US$${VERIFIED_PRICE_USD.toFixed(4)}`);
console.log(`Previous Cumulative Spend: US$${PREVIOUS_CUMULATIVE_SPEND_USD.toFixed(4)}`);
console.log(`Max Delta Spend Cap: US$${MAX_DELTA_SPEND_USD.toFixed(4)}`);
console.log(`Total Pilot Hard Cap: US$${TOTAL_PILOT_HARD_CAP_USD.toFixed(4)}`);

// 3. Tuned Lite V2 Prompts (Direct spatial and construction focus)
export const LITE_V2_COVER_PROMPT = 'Photorealistic architectural photograph of a contemporary Indonesian townhouse interior, 5 meters width. Eye-level perspective from the living room sofa seating area looking across a bright unroofed central inner court lightwell toward the dining area. A structural reinforced concrete lintel beam spans above the wide black aluminum sliding glass doors. Direct tropical daylight pours from the open sky onto indoor gravel and monstera plants. Polished concrete floor, teak wood furniture, authentic lived-in Jakarta home, realistic spatial depth, no corridor effect.';

export const LITE_V2_INLINE_PROMPT = 'Detailed architectural explanatory photograph of a compact 1.5 x 2 meter unroofed inner court in an Indonesian home. Eye-level perspective showing a 5-10cm floor level drop from the polished terrazzo dining floor down to a perimeter sunken gravel trench with grey river pebbles and a metal floor drain grating. Clear open sky and bright sun visible overhead with no glass canopy. Black aluminum-framed sliding glass doors open along the concrete curb sill. Authentic tropical materials, alocasia plant, natural daylight reflections.';

const NEGATIVE_COVER = 'narrow empty corridor, hotel hallway, closed glass roof, skylight glazing, commercial showroom, floating columns, distorted furniture, oversaturated CGI render, watermark, text';
const NEGATIVE_INLINE = 'closed glass ceiling, skylight roof, greenhouse, flat floor without curb, swimming pool, luxury estate, glossy CGI render, watermark, text, distorted door frame';

const CANDIDATES_DIR = path.resolve(__dirname, '../public/experimental-media/candidates');
if (!fs.existsSync(CANDIDATES_DIR)) {
  fs.mkdirSync(CANDIDATES_DIR, { recursive: true });
}

const RUNS = [
  {
    slot: 'v2_lite_cover',
    filename: 'art10000_v2_cover_seedream-lite.jpg',
    prompt: LITE_V2_COVER_PROMPT,
    negative_prompt: NEGATIVE_COVER,
    seed: 20001
  },
  {
    slot: 'v2_lite_inline',
    filename: 'art10000_v2_inline_seedream-lite.jpg',
    prompt: LITE_V2_INLINE_PROMPT,
    negative_prompt: NEGATIVE_INLINE,
    seed: 20002
  }
];

async function runGenerations() {
  const results = [];
  let currentSpend = 0;

  for (const item of RUNS) {
    if (currentSpend + VERIFIED_PRICE_USD > MAX_DELTA_SPEND_USD) {
      throw new Error(`[BUDGET_GUARD] Generation exceeds max delta spend cap: ${currentSpend + VERIFIED_PRICE_USD} > ${MAX_DELTA_SPEND_USD}`);
    }

    console.log(`\n-------------------------------------------------------------`);
    console.log(`Generating Slot: ${item.slot} -> ${item.filename}`);
    console.log(`Target: Seedream 5.0 Lite (1312x672)`);
    console.log(`Prompt preview: ${item.prompt.substring(0, 100)}...`);

    const startTime = Date.now();
    const payloadFile = path.join(__dirname, `temp_lite_${item.slot}.json`);
    const responseFile = path.join(__dirname, `temp_lite_res_${item.slot}.json`);

    fs.writeFileSync(payloadFile, JSON.stringify({
      prompt: item.prompt,
      image_size: { width: 1312, height: 672 },
      seed: item.seed
    }));

    console.log(`Sending POST via curl.exe (timeout 180s)...`);
    execSync(`curl.exe -s --connect-timeout 30 --max-time 180 -X POST -H "Authorization: Key ${FAL_KEY}" -H "Content-Type: application/json" -d @"${payloadFile}" "${SEEDREAM_LITE_ENDPOINT}" -o "${responseFile}"`);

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
      model: 'bytedance/seedream/v5/lite/text-to-image',
      model_display: 'Seedream 5.0 Lite (V2 Tuned)',
      cost_usd: VERIFIED_PRICE_USD,
      latency_sec: Number(elapsedSeconds),
      width: 1312,
      height: 672,
      file_size_bytes: stats.size,
      sha256: hash,
      prompt: item.prompt,
      negative_prompt: item.negative_prompt,
      generated_at: new Date().toISOString()
    });
  }

  const finalCumulativeSpend = PREVIOUS_CUMULATIVE_SPEND_USD + currentSpend;
  console.log('\n=============================================================');
  console.log('  SEEDREAM LITE GENERATION COMPLETE');
  console.log('=============================================================');
  console.log(`Delta Spend (Lite V2): US$${currentSpend.toFixed(4)}`);
  console.log(`Total Pilot Spend: US$${finalCumulativeSpend.toFixed(4)}`);
  console.log(`Remaining Account Balance: ~US$${(10.00 - finalCumulativeSpend).toFixed(4)}`);

  const manifestPath = path.resolve(__dirname, '../public/experimental-media/fal-benchmark-lite-v2.json');
  fs.writeFileSync(manifestPath, JSON.stringify({
    session: 'SEEDREAM_LITE_V2_BENCHMARK',
    article_slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
    article_hash: '511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380',
    total_images_generated: results.length,
    delta_spend_usd: currentSpend,
    cumulative_spend_usd: finalCumulativeSpend,
    candidates: results
  }, null, 2));

  console.log(`Saved manifest to ${manifestPath}`);
}

runGenerations().catch(err => {
  console.error('[ERROR]', err);
  process.exit(1);
});
