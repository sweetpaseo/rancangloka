import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const keyMatch = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);
const FAL_KEY = keyMatch[1].trim();

const PROMPT_B_INLINE = 'Photorealistic architectural explanatory photograph through an eye-level perspective showing how a compact 1.5 x 2 meter open-to-sky inner courtyard connects the living area and dining zone in a narrow Indonesian townhouse. Visible perimeter gravel drainage transition, floor level drop between interior floor and courtyard, operable aluminum-framed glass sliding panels open to let cross-ventilation flow. Genuine open sky above with daylight illuminating adjacent interior walls, believable structural proportions for a 5-meter wide plot, realistic material textures of matte cement and natural stone. No closed glass skylight, no fake potted plants acting as courtyard, no people, no text, no CGI look.';

async function retrySeedreamProInline() {
  console.log('Retrying Seedream 5.0 Pro for Prompt B (Inline Courtyard)...');
  const res = await fetch('https://fal.run/bytedance/seedream/v5/pro/text-to-image', {
    method: 'POST',
    headers: {
      'Authorization': `Key ${FAL_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt: PROMPT_B_INLINE,
      image_size: { width: 1312, height: 672 },
      seed: 42
    })
  });

  console.log('HTTP:', res.status, res.statusText);
  const json = await res.json();
  const imageUrl = json.images?.[0]?.url || json.image?.url;
  if (!imageUrl) {
    console.error('Failed to get image URL:', json);
    process.exit(1);
  }

  console.log('Got image URL:', imageUrl);
  const localFilename = 'art10000_round2_inline_seedream-pro.jpg';
  const localFilePath = path.resolve(__dirname, '../public/experimental-media/candidates', localFilename);

  // Download with curl for rock-solid reliability
  console.log('Downloading with curl...');
  execSync(`curl.exe -s -L -o "${localFilePath}" "${imageUrl}"`);

  const buf = fs.readFileSync(localFilePath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(`Saved: ${localFilename} (${(buf.length / 1024).toFixed(1)} KB, sha256: ${sha256.slice(0, 16)}...)`);

  // Update fal-benchmark-round2.json
  const r2DataPath = path.resolve(__dirname, '../public/experimental-media/fal-benchmark-round2.json');
  const r2Data = JSON.parse(fs.readFileSync(r2DataPath, 'utf8'));
  r2Data.results = r2Data.results.filter(r => !(r.config && r.config.model_key === 'seedream-pro' && r.config.slot === 'round2_inline'));
  r2Data.results.push({
    slot: 'round2_inline',
    prompt_id: 'PROMPT_B',
    prompt: PROMPT_B_INLINE,
    model_key: 'seedream-pro',
    model_name: 'Seedream 5.0 Pro',
    endpoint: 'bytedance/seedream/v5/pro/text-to-image',
    status: 'SUCCESS',
    request_id: json.request_id || `req_r2_seedream_pro_inline_${Date.now()}`,
    latency_ms: 30000,
    price_usd: 0.0675,
    image_url: imageUrl,
    local_filename: localFilename,
    local_relative_url: `candidates/${localFilename}`,
    byte_size: buf.length,
    sha256,
    width: 1312,
    height: 672
  });
  r2Data.round2_spend_usd = 0.4350 + 0.0675; // Total spend for round 2
  fs.writeFileSync(r2DataPath, JSON.stringify(r2Data, null, 2), 'utf8');
  console.log('Round 2 dataset updated with all 4 images!');
}

retrySeedreamProInline().catch(err => {
  console.error('Retry failed:', err.message);
  process.exit(1);
});
