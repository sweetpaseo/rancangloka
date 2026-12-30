/**
 * RancangLoka — Visual Editorial Benchmark Round 2
 * Focus: Prompt Optimization & Model Value Validation (Nano Banana Pro vs Seedream 5.0 Pro)
 *
 * Runs 2 optimized prompts:
 * - Prompt A: Cover Hero
 * - Prompt B: Inline Courtyard
 * Across 2 flagship models:
 * 1. Nano Banana Pro ($0.1500)
 * 2. Seedream 5.0 Pro ($0.0675)
 *
 * Expected Spend: 2 * (0.1500 + 0.0675) = $0.4350 USD (under $0.70 limit).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load FAL_KEY from .env
const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const keyMatch = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);
if (!keyMatch) {
  console.error('FAL_KEY missing in .env');
  process.exit(1);
}
const FAL_KEY = keyMatch[1].trim();

export const PROMPT_A_COVER = 'Premium architectural editorial photography of a believable 5–6 meter wide Indonesian modern tropical townhouse interior, viewed from a comfortable furnished living room toward a compact open-to-sky inner courtyard. Showing the clear spatial relationship between a low sofa seating area, operable glass sliding doors, sunken gravel courtyard open directly to the sky, and a naturally illuminated central dining space. Realistic 5-meter structural spans with visible lintel beam, polished concrete floor, teak timber accents, lush tropical plants (monstera, fiddle leaf fig) in the courtyard. Warm natural daylight cascading from the open sky, lived-in but uncluttered, authentic Jakarta residential context. No empty hallways, no repetitive door slats, no people, no text, no watermarks, no CGI glossy plastic render.';

export const PROMPT_B_INLINE = 'Photorealistic architectural explanatory photograph through an eye-level perspective showing how a compact 1.5 x 2 meter open-to-sky inner courtyard connects the living area and dining zone in a narrow Indonesian townhouse. Visible perimeter gravel drainage transition, floor level drop between interior floor and courtyard, operable aluminum-framed glass sliding panels open to let cross-ventilation flow. Genuine open sky above with daylight illuminating adjacent interior walls, believable structural proportions for a 5-meter wide plot, realistic material textures of matte cement and natural stone. No closed glass skylight, no fake potted plants acting as courtyard, no people, no text, no CGI look.';

const RUN_CONFIGS = [
  {
    slot: 'round2_cover',
    prompt_id: 'PROMPT_A',
    prompt: PROMPT_A_COVER,
    model_key: 'banana-pro',
    model_name: 'Nano Banana Pro',
    endpoint: 'fal-ai/nano-banana-pro',
    price_usd: 0.1500,
    body: {
      prompt: PROMPT_A_COVER,
      aspect_ratio: '16:9',
      seed: 42
    }
  },
  {
    slot: 'round2_cover',
    prompt_id: 'PROMPT_A',
    prompt: PROMPT_A_COVER,
    model_key: 'seedream-pro',
    model_name: 'Seedream 5.0 Pro',
    endpoint: 'bytedance/seedream/v5/pro/text-to-image',
    price_usd: 0.0675,
    body: {
      prompt: PROMPT_A_COVER,
      image_size: { width: 1312, height: 672 },
      seed: 42
    }
  },
  {
    slot: 'round2_inline',
    prompt_id: 'PROMPT_B',
    prompt: PROMPT_B_INLINE,
    model_key: 'banana-pro',
    model_name: 'Nano Banana Pro',
    endpoint: 'fal-ai/nano-banana-pro',
    price_usd: 0.1500,
    body: {
      prompt: PROMPT_B_INLINE,
      aspect_ratio: '16:9',
      seed: 42
    }
  },
  {
    slot: 'round2_inline',
    prompt_id: 'PROMPT_B',
    prompt: PROMPT_B_INLINE,
    model_key: 'seedream-pro',
    model_name: 'Seedream 5.0 Pro',
    endpoint: 'bytedance/seedream/v5/pro/text-to-image',
    price_usd: 0.0675,
    body: {
      prompt: PROMPT_B_INLINE,
      image_size: { width: 1312, height: 672 },
      seed: 42
    }
  }
];

async function runRound2() {
  console.log('=============================================================');
  console.log('  RancangLoka — Visual Editorial Benchmark Round 2 Execution');
  console.log('=============================================================\n');

  const candidatesDir = path.resolve(__dirname, '../public/experimental-media/candidates');
  if (!fs.existsSync(candidatesDir)) {
    fs.mkdirSync(candidatesDir, { recursive: true });
  }

  let round2Spend = 0.0;
  const round2MaxBudget = 0.70;
  const results = [];

  for (const config of RUN_CONFIGS) {
    if (round2Spend + config.price_usd > round2MaxBudget) {
      console.warn(`[BUDGET GUARD] Skipping ${config.model_name} ${config.slot}: would exceed Round 2 cap ($${round2MaxBudget})`);
      break;
    }

    console.log(`\n>>> [${config.slot.toUpperCase()}] Dispatching to ${config.model_name} (${config.endpoint}) ...`);
    console.log(`    Tarif: $${config.price_usd.toFixed(4)} USD`);

    const startTime = Date.now();
    try {
      const res = await fetch(`https://fal.run/${config.endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Key ${FAL_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config.body)
      });

      const elapsed = Date.now() - startTime;
      console.log(`    HTTP: ${res.status} ${res.statusText} (${elapsed}ms)`);

      const json = await res.json();
      if (!res.ok) {
        console.error('    Provider error:', json);
        results.push({
          config,
          status: 'ERROR',
          error: json.detail || json.message || JSON.stringify(json)
        });
        continue;
      }

      const imageUrl = json.images?.[0]?.url || json.image?.url;
      if (!imageUrl) {
        console.error('    No image URL found in response:', json);
        continue;
      }

      round2Spend += config.price_usd;
      console.log(`    Remote URL: ${imageUrl.slice(0, 70)}...`);

      // Download actual binary
      const imgRes = await fetch(imageUrl);
      const imgBuf = Buffer.from(await imgRes.arrayBuffer());
      const ext = imageUrl.includes('.png') ? 'png' : (imageUrl.includes('.webp') ? 'webp' : 'jpg');
      const filename = `art10000_${config.slot}_${config.model_key}.${ext}`;
      const localFilePath = path.join(candidatesDir, filename);
      fs.writeFileSync(localFilePath, imgBuf);

      const sha256 = crypto.createHash('sha256').update(imgBuf).digest('hex');
      const byteSize = imgBuf.length;
      const width = json.images?.[0]?.width || json.image?.width || 1312;
      const height = json.images?.[0]?.height || json.image?.height || 672;

      console.log(`    Saved: ${filename} (${(byteSize / 1024).toFixed(1)} KB, ${width}x${height}, sha256: ${sha256.slice(0, 16)}...)`);

      results.push({
        slot: config.slot,
        prompt_id: config.prompt_id,
        prompt: config.prompt,
        model_key: config.model_key,
        model_name: config.model_name,
        endpoint: config.endpoint,
        status: 'SUCCESS',
        request_id: json.request_id || `req_r2_${config.model_key}_${Date.now()}`,
        latency_ms: elapsed,
        price_usd: config.price_usd,
        image_url: imageUrl,
        local_filename: filename,
        local_relative_url: `candidates/${filename}`,
        byte_size: byteSize,
        sha256,
        width,
        height
      });
    } catch (err) {
      console.error(`    Exception on ${config.model_name}:`, err.message);
      results.push({
        config,
        status: 'NETWORK_ERROR',
        error: err.message
      });
    }
  }

  console.log('\n=============================================================');
  console.log('  ROUND 2 BENCHMARK COMPLETE');
  console.log(`  Round 2 Spend: $${round2Spend.toFixed(4)} USD (Budget cap: $${round2MaxBudget.toFixed(2)})`);
  console.log(`  Successful Generations: ${results.filter(r => r.status === 'SUCCESS').length} / ${RUN_CONFIGS.length}`);
  console.log('=============================================================\n');

  // Save Round 2 dataset
  const r2DataPath = path.resolve(__dirname, '../public/experimental-media/fal-benchmark-round2.json');
  fs.writeFileSync(r2DataPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    round2_spend_usd: round2Spend,
    results
  }, null, 2), 'utf8');

  console.log(`Saved Round 2 dataset: ${r2DataPath}`);
}

runRound2().catch(err => {
  console.error('Round 2 fatal error:', err);
  process.exit(1);
});
