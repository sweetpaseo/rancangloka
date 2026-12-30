/**
 * RancangLoka — Article #9993 Refined Cover Generation
 * Model: Seedream 5.0 Pro ($0.0675)
 * Focus: Indonesian domestic interior with paint blistering as prominent focal subject.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const match = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);

if (!match) {
  console.error('FAL_KEY missing in .env');
  process.exit(1);
}
const FAL_KEY = match[1].trim();

const prompt = 'Medium-shot photorealistic architectural editorial photograph of an authentic Indonesian domestic home living room, where the main subject is an interior plastered wall showing clearly visible paint blistering, swollen paint bubbles, and delicate flaking caused by dampness. Warm natural tropical morning sunlight rakes across the wall from a wooden-louvered side window, casting soft shadows that clearly highlight the uneven blistering texture and moisture tide marks. In the lower corner, honest Indonesian details: modest cream ceramic tile floor with skirting plin and the corner of a simple teak coffee table. Genuine building pathology, dignified home, not abandoned or ruined. 35mm documentary photography, matte wall finish, zero people, zero watermarks, zero CGI gloss.';

console.log('Calling Seedream 5.0 Pro API for Article #9993 Cover Hero V2...');
const startTime = Date.now();
const res = await fetch('https://fal.run/bytedance/seedream/v5/pro/text-to-image', {
  method: 'POST',
  headers: {
    'Authorization': `Key ${FAL_KEY}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    prompt,
    image_size: { width: 1312, height: 672 },
    seed: 2026
  })
});

if (!res.ok) {
  const errText = await res.text();
  throw new Error(`FAL API error (${res.status}): ${errText}`);
}

const json = await res.json();
const imageUrl = json.images?.[0]?.url || json.image?.url;
const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(2);
console.log(`Image generated in ${elapsedSec}s: ${imageUrl}`);

const outDir = path.resolve(__dirname, '../public/experimental-media/candidates');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}
const outFilename = 'art9993_cover_v2_seedream-pro.jpg';
const outPath = path.join(outDir, outFilename);

console.log(`Downloading via curl to ${outFilename}...`);
execSync(`curl.exe -s -L -o "${outPath}" "${imageUrl}"`);

const buffer = fs.readFileSync(outPath);
const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
const sizeKB = (buffer.length / 1024).toFixed(1);

console.log(`Successfully generated and saved ${outFilename}!`);
console.log(`Size: ${sizeKB} KB | SHA256: ${sha256}`);
console.log(`Cost: US$0.0675`);
