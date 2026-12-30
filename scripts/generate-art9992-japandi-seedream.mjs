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
const BUDGET_CAP_USD = 0.3000;

console.log('=============================================================');
console.log('  RancangLoka — Budi: Seedream Pro Generation for Article #9992');
console.log('=============================================================');
console.log(`Topic: Prinsip Desain Japandi (Article #9992)`);
console.log(`Model: bytedance/seedream/v5/pro/text-to-image`);
console.log(`Price: US$${VERIFIED_PRICE_USD.toFixed(4)} (Budget Cap: US$${BUDGET_CAP_USD.toFixed(4)})`);

const PROMPT = [
  'Photorealistic interior architectural photograph for RancangLoka editorial magazine.',
  '[EDITORIAL OBJECTIVE] Showcase an authentic Japandi living room interior blending Scandinavian functional warmth and Japanese minimalism.',
  '[PRIMARY SUBJECT & SPATIAL FLOW] Eye-level perspective of a serene living room featuring a low-profile natural teak wood sofa with neutral oat-colored linen upholstery, a low round solid wood coffee table, and clean uncluttered lines. In the background, subtle sliding paper shoji or timber louver screen softly filtering natural morning light, with a single handmade ceramic vase with an olive branch on low wooden sideboard.',
  '[BUILDABLE ARCHITECTURE & DETAILS] Light natural oak or jati muda timber floor with subtle grain, matte lime-wash off-white walls, black metal minimalist floor lamp providing 10% dark contrast accent, clean shadow gap baseboards, zero plastic or faux-wood surfaces.',
  '[CAMERA & COMPOSITION] Eye-level architectural shot, 35mm lens, straight vertical lines, balanced composition with breathing negative space.',
  '[LIGHTING & ATMOSPHERE] Soft diffused morning tropical daylight through sheer curtains, calm and restful ambience, zero harsh artificial studio lighting.',
  '[MATERIAL REALISM & LIVED-IN] Authentic tactile textures: woven linen, smooth matte oiled timber, rough stoneware ceramic, lived-in peaceful home atmosphere rather than sterile catalog showroom.',
  '[REQUIRED VISUAL EVIDENCE] Must clearly show: Low-profile wooden furniture proportion, 60-30-10 palette (60% warm neutral walls, 30% natural wood tones, 10% charcoal black accents), Abundant natural diffuse daylight, Authentic natural materials.'
].join(' ');

const NEGATIVE_PROMPT = 'plastic furniture, glossy varnish, faux wood laminate, commercial showroom staging, neon colors, excessive clutter, ornate traditional carvings, distorted perspectives, CGI render look, watermark, text overlay';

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

  const outFile = path.join(outDir, 'art9992_cover_seedream-pro.jpg');
  fs.writeFileSync(outFile, buffer);
  console.log(`Saved candidate image to: ${outFile} (${buffer.length} bytes)`);

  const meta = {
    article_id: 9992,
    slug: 'panduan-desain-interior-japandi-ruang-minimalis',
    slot: 'featured',
    filename: 'art9992_cover_seedream-pro.jpg',
    local_path: 'candidates/art9992_cover_seedream-pro.jpg',
    public_url: '/experimental-media/candidates/art9992_cover_seedream-pro.jpg',
    model: 'bytedance/seedream/v5/pro/text-to-image',
    cost_usd: VERIFIED_PRICE_USD,
    generated_at: new Date().toISOString()
  };
  fs.writeFileSync(path.resolve(__dirname, '../public/experimental-media/art9992-pilot-media.json'), JSON.stringify(meta, null, 2), 'utf8');
  console.log('Metadata written to art9992-pilot-media.json');
}

generate().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
