import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const keyMatch = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);
if (!keyMatch) {
  console.error('[BUDGET_GUARD] FAL_KEY missing in .env');
  process.exit(1);
}
const FAL_KEY = keyMatch[1].trim();

const SEEDREAM_PRO_ENDPOINT = 'https://fal.run/bytedance/seedream/v5/pro/text-to-image';
const VERIFIED_PRICE_USD = 0.0675;

console.log('=============================================================');
console.log('  RancangLoka — Budi: Seedream Pro Inline for Japandi #9992');
console.log('=============================================================');
console.log(`Topic: Detail Palet Warna 60-30-10 & Material Japandi (#9992)`);
console.log(`Model: bytedance/seedream/v5/pro/text-to-image`);
console.log(`Price: US$${VERIFIED_PRICE_USD.toFixed(4)}`);

const PROMPT = [
  'Photorealistic interior architectural detail photograph for RancangLoka editorial magazine.',
  '[EDITORIAL OBJECTIVE] Visually explain the 60-30-10 Japandi color and material ratio in an authentic residential living corner.',
  '[PRIMARY SUBJECT & COMPOSITION] Eye-level detailed close-up vignette of a serene living room corner. A solid low teak wood console table (30% natural wood) set against a calm warm-white textured lime-wash plaster wall (60% dominant neutral). On the wooden surface rests a handmade rough dark charcoal stoneware ceramic vase with a single delicate dried branch (10% contrast accent), and a folded neutral raw linen fabric throw.',
  '[BUILDABLE ARCHITECTURE & DETAILS] Natural wood grain of Indonesian teak (jati muda) with matte oiled finish, subtle texture on off-white plaster wall, black iron minimalist desk lamp providing charcoal accent, authentic craft joinery without visible nails.',
  '[CAMERA & LIGHTING] 50mm architectural detail lens, shallow depth of field softly blurring background, gentle directional tropical morning sunlight streaming from an off-camera window, authentic soft shadows.',
  '[MATERIAL REALISM & LIVED-IN] Tactile warmth: tactile unbleached linen, porous ceramic, honest wood knots, lived-in peaceful home atmosphere without artificial showroom gloss.',
  '[REQUIRED VISUAL EVIDENCE] Must clearly show: 60-30-10 color balance (matte off-white wall, warm natural teak furniture, dark charcoal accents), Tactile authentic textures, Natural sunlight.'
].join(' ');

const NEGATIVE_PROMPT = 'glossy lacquer, plastic, commercial showroom, neon colors, excessive clutter, text overlay, watermark, oversaturated render, distorted geometry';

async function generate() {
  console.log('Dispatching request to fal.ai Seedream 5.0 Pro...');
  const startTime = Date.now();
  const res = await fetch(SEEDREAM_PRO_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Key ${FAL_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt: PROMPT,
      negative_prompt: NEGATIVE_PROMPT,
      image_size: { width: 1312, height: 672 }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`Generation failed: ${res.status} ${res.statusText}`, errText);
    process.exit(1);
  }

  const data = await res.json();
  const elapsed = (Date.now() - startTime) / 1000;
  console.log(`Generation succeeded in ${elapsed.toFixed(1)}s!`);

  if (!data.images || !data.images[0]) {
    console.error('No images returned by fal.ai API');
    process.exit(1);
  }

  const imageUrl = data.images[0].url;
  console.log('Image URL:', imageUrl);

  const imgRes = await fetch(imageUrl);
  const buffer = Buffer.from(await imgRes.arrayBuffer());

  const outDir = path.resolve(__dirname, '../public/experimental-media/candidates');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const outFile = path.join(outDir, 'art9992_inline_seedream-pro.jpg');
  fs.writeFileSync(outFile, buffer);
  console.log(`Saved candidate inline image to: ${outFile} (${buffer.length} bytes)`);
}

generate().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
