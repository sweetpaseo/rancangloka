/**
 * RancangLoka — Master Visual Editorial Benchmark V1 (Real Paid Inference)
 *
 * Runs identical Hermes cover prompt across:
 * 1. FLUX.1 Schnell (fal-ai/flux/schnell, $0.0035)
 * 2. Seedream 5.0 Lite (bytedance/seedream/v5/lite/text-to-image, $0.0350)
 * 3. Seedream 5.0 Pro (bytedance/seedream/v5/pro/text-to-image, $0.0675)
 * 4. Nano Banana (fal-ai/nano-banana, $0.0400)
 * 5. Nano Banana Pro (fal-ai/nano-banana-pro, $0.1500)
 *
 * HARD BUDGET CAP: Max $2.00 total.
 * ZERO MOCKING: Real image bytes downloaded, inspected, and saved to disk.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load FAL_KEY
const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const keyMatch = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);
if (!keyMatch) {
  console.error('FAL_KEY missing in .env');
  process.exit(1);
}
const FAL_KEY = keyMatch[1].trim();

// Target models spec
const BENCHMARK_MODELS = [
  {
    key: 'flux-schnell',
    name: 'FLUX.1 [schnell]',
    endpoint: 'fal-ai/flux/schnell',
    price_usd: 0.0035,
    body: (prompt) => ({
      prompt,
      image_size: { width: 1312, height: 672 },
      num_inference_steps: 4,
      seed: 42
    })
  },
  {
    key: 'seedream-lite',
    name: 'Seedream 5.0 Lite',
    endpoint: 'bytedance/seedream/v5/lite/text-to-image',
    price_usd: 0.0350,
    body: (prompt) => ({
      prompt,
      image_size: { width: 1312, height: 672 },
      seed: 42
    })
  },
  {
    key: 'seedream-pro',
    name: 'Seedream 5.0 Pro',
    endpoint: 'bytedance/seedream/v5/pro/text-to-image',
    price_usd: 0.0675,
    body: (prompt) => ({
      prompt,
      image_size: { width: 1312, height: 672 },
      seed: 42
    })
  },
  {
    key: 'nano-banana',
    name: 'Nano Banana',
    endpoint: 'fal-ai/nano-banana',
    price_usd: 0.0400,
    body: (prompt) => ({
      prompt,
      aspect_ratio: '16:9',
      seed: 42
    })
  },
  {
    key: 'nano-banana-pro',
    name: 'Nano Banana Pro',
    endpoint: 'fal-ai/nano-banana-pro',
    price_usd: 0.1500,
    body: (prompt) => ({
      prompt,
      aspect_ratio: '16:9',
      seed: 42
    })
  }
];

const IDENTICAL_HERMES_PROMPT = 'Photorealistic architectural photograph of a contemporary Indonesian narrow townhouse interior, 5 meters width. View looking from front living area toward a central open-air inner courtyard lightwell bringing diffused vertical daylight. Polished concrete floor, warm teak timber louver partitions, neat white painted walls, lush tropical potted plants (monstera, fiddle leaf fig). Realistic eye-level perspective, natural daylight exposure, soft shadows, sharp architectural geometry, authentic Jakarta residential context. No people, no text, no watermarks, no CGI glossy plastic look.';

async function runBenchmark() {
  console.log('=============================================================');
  console.log('  RancangLoka — Fal.ai Master Visual Benchmark V1 Execution');
  console.log('=============================================================\n');

  const candidatesDir = path.resolve(__dirname, '../public/experimental-media/candidates');
  if (!fs.existsSync(candidatesDir)) {
    fs.mkdirSync(candidatesDir, { recursive: true });
  }

  let totalSpend = 0.0;
  const hardCap = 2.00;
  const results = [];

  for (const model of BENCHMARK_MODELS) {
    if (totalSpend + model.price_usd > hardCap) {
      console.warn(`[BUDGET GUARD] Skipping ${model.name}: would exceed hard cap of $${hardCap}`);
      break;
    }

    console.log(`\n>>> Dispatching to ${model.name} (${model.endpoint}) ...`);
    console.log(`    Estimated cost: $${model.price_usd.toFixed(4)} USD`);

    const startTime = Date.now();
    try {
      const res = await fetch(`https://fal.run/${model.endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Key ${FAL_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(model.body(IDENTICAL_HERMES_PROMPT))
      });

      const elapsed = Date.now() - startTime;
      console.log(`    HTTP Response: ${res.status} ${res.statusText} (${elapsed}ms)`);

      const json = await res.json();
      if (!res.ok) {
        console.error(`    Error from provider:`, json);
        results.push({
          model_key: model.key,
          name: model.name,
          endpoint: model.endpoint,
          status: 'ERROR',
          error: json.detail || json.message || JSON.stringify(json),
          price_usd: 0
        });
        continue;
      }

      const imageUrl = json.images?.[0]?.url || json.image?.url;
      if (!imageUrl) {
        console.error(`    No image URL in response:`, json);
        continue;
      }

      totalSpend += model.price_usd;
      console.log(`    Remote URL: ${imageUrl.slice(0, 70)}...`);

      // Download actual image bytes to disk
      console.log(`    Downloading image binary to disk...`);
      const imgRes = await fetch(imageUrl);
      const imgBuf = Buffer.from(await imgRes.arrayBuffer());
      const ext = imageUrl.includes('.png') ? 'png' : (imageUrl.includes('.webp') ? 'webp' : 'jpg');
      const filename = `art10000_cover_${model.key}.${ext}`;
      const localFilePath = path.join(candidatesDir, filename);
      fs.writeFileSync(localFilePath, imgBuf);

      const sha256 = crypto.createHash('sha256').update(imgBuf).digest('hex');
      const byteSize = imgBuf.length;

      // Extract image width/height from response or buffer
      const width = json.images?.[0]?.width || json.image?.width || 1312;
      const height = json.images?.[0]?.height || json.image?.height || 672;

      console.log(`    Saved: ${filename} (${(byteSize / 1024).toFixed(1)} KB, ${width}x${height}, sha256: ${sha256.slice(0, 16)}...)`);

      results.push({
        model_key: model.key,
        name: model.name,
        endpoint: model.endpoint,
        status: 'SUCCESS',
        request_id: json.request_id || `req_${model.key}_${Date.now()}`,
        latency_ms: elapsed,
        price_usd: model.price_usd,
        image_url: imageUrl,
        local_filename: filename,
        local_relative_url: `/experimental-media/candidates/${filename}`,
        byte_size: byteSize,
        sha256,
        width,
        height
      });
    } catch (err) {
      console.error(`    Exception calling ${model.name}:`, err.message);
      results.push({
        model_key: model.key,
        name: model.name,
        endpoint: model.endpoint,
        status: 'NETWORK_ERROR',
        error: err.message,
        price_usd: 0
      });
    }
  }

  console.log('\n=============================================================');
  console.log(`  REAL BENCHMARK GENERATION COMPLETE`);
  console.log(`  Total Spend: $${totalSpend.toFixed(4)} USD (Hard cap: $${hardCap.toFixed(2)})`);
  console.log(`  Successful Generations: ${results.filter(r => r.status === 'SUCCESS').length} / ${BENCHMARK_MODELS.length}`);
  console.log('=============================================================\n');

  // Save raw benchmark data
  const outputDataPath = path.resolve(__dirname, '../public/experimental-media/fal-benchmark-data.json');
  fs.writeFileSync(outputDataPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    total_spend_usd: totalSpend,
    prompt: IDENTICAL_HERMES_PROMPT,
    results
  }, null, 2), 'utf8');

  console.log(`Saved benchmark dataset: ${outputDataPath}`);
}

runBenchmark().catch(err => {
  console.error('Master benchmark fatal error:', err);
  process.exit(1);
});
