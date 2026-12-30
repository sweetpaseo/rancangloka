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
console.log('  RancangLoka — Budi: Seedream Pro Generation for Article #9999');
console.log('=============================================================');
console.log(`Topic: 7 Ide Menata Balkon Rumah Kecil (Article #9999)`);
console.log(`Model: bytedance/seedream/v5/pro/text-to-image`);
console.log(`Price: US$${VERIFIED_PRICE_USD.toFixed(4)} (Budget Cap: US$${BUDGET_CAP_USD.toFixed(4)})`);

const PROMPT = [
  'Photorealistic architectural photograph for RancangLoka editorial magazine.',
  '[EDITORIAL OBJECTIVE] Demonstrate how a compact 1.2 x 2.5 meter second-floor tropical apartment or townhouse balcony is transformed into a serene and functional outdoor relaxation nook without clutter.',
  '[PRIMARY SUBJECT & SPATIAL FLOW] Eye-level perspective looking slightly along the length of a small, tidy balcony. A single slim powder-coated metal and teak folding bistro chair on one side, paired with a neat folding hanging table securely mounted onto the steel safety railing. The center floor area remains open and uncluttered, showing easy door swing clearance.',
  '[BUILDABLE ARCHITECTURE & DETAILS] True constructible residential balcony: 110cm high black powder-coated steel safety railing, weather-treated wood deck tiles over concrete floor, clean corner floor drain visible and unobstructed, bamboo roll-up blind hanging above to filter afternoon tropical sun.',
  '[CAMERA & COMPOSITION] Realistic 35mm eye-level architectural lens, sharp vertical lines, balanced composition showing floor clearance and railing detail.',
  '[LIGHTING & ATMOSPHERE] Warm tropical late morning sunlight filtering through natural greenery, soft ambient daylight, realistic subtle shadows, gentle tropical Jakarta residential atmosphere.',
  '[MATERIAL REALISM & LIVED-IN] A coffee ceramic mug on the railing table, a small paperback book, lush potted sirih gading and monstera in clean terracotta planters hung neatly on vertical trellis. Authentic lived-in warmth without artificial staged commercial showroom look.',
  '[REQUIRED VISUAL EVIDENCE] Must clearly show: Compact balcony proportions (1.2 x 2.5m), Open floor path from the sliding glass door, Folding railing table saving floor space, Lush vertical greenery, Unobstructed floor drain.'
].join(' ');

const NEGATIVE_PROMPT = 'bulky outdoor sofa, blocked doorway, overflowing clutter, plastic cheap furniture, unsafe railing, swimming pool, penthouse terrace, oversaturated CGI render, watermark, text overlay';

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

  const outFile = path.join(outDir, 'art9999_cover_seedream-pro.jpg');
  fs.writeFileSync(outFile, buffer);
  console.log(`Saved candidate image to: ${outFile} (${buffer.length} bytes)`);

  const meta = {
    article_id: 9999,
    slug: '7-ide-menata-balkon-rumah-kecil-agar-nyaman',
    slot: 'featured',
    filename: 'art9999_cover_seedream-pro.jpg',
    local_path: 'candidates/art9999_cover_seedream-pro.jpg',
    public_url: '/experimental-media/candidates/art9999_cover_seedream-pro.jpg',
    model: 'bytedance/seedream/v5/pro/text-to-image',
    cost_usd: VERIFIED_PRICE_USD,
    generated_at: new Date().toISOString()
  };
  fs.writeFileSync(path.resolve(__dirname, '../public/experimental-media/art9999-pilot-media.json'), JSON.stringify(meta, null, 2), 'utf8');
  console.log('Metadata written to art9999-pilot-media.json');
}

generate().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
