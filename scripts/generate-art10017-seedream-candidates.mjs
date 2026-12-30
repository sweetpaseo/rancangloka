/**
 * RancangLoka — Seedream 5.0 Pro Candidate Generator (#10017)
 * Strategy:
 * - Slot 4 (Acoustic Sealant): bytedance/seedream/v5/pro/edit using cand_10017_kling_sealant_track_v4 reference
 * - Slot 5 (Solid Partition): bytedance/seedream/v5/pro/text-to-image for floor-to-ceiling boundary
 * - Aspect Ratio: landscape_16_9 (API-supported native 16:9 enum)
 *
 * SAFETY INVARIANTS:
 * - Candidate-only generation (saved to storage/experimental-media/candidates/)
 * - Zero staging binding without prior pixel inspection and approval
 * - Verified Fal.ai Seedream rate: $0.0675 / image (Total planned: 2 * $0.0675 = $0.1350 USD)
 * - Hard Cap: $0.1500 USD
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment
const envPath = path.resolve(rootDir, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const keyMatch = envContent.match(/FAL_KEY=["']?([^"'\r\n]+)/);
if (!keyMatch) {
  throw new Error('FAL_KEY missing in .env');
}
const FAL_KEY = keyMatch[1].trim();

export const SEEDREAM_EDIT_ENDPOINT = 'https://fal.run/bytedance/seedream/v5/pro/edit';
export const SEEDREAM_T2I_ENDPOINT = 'https://fal.run/bytedance/seedream/v5/pro/text-to-image';
export const SEEDREAM_PRO_PRICE_USD = 0.0675;
export const MAX_BUDGET_USD = 0.1500;

export const CANDIDATE_SPECS = [
  {
    slot: 'slot_4_sealant',
    endpoint: SEEDREAM_EDIT_ENDPOINT,
    method: 'image_edit',
    filename: 'cand_10017_seedream_v5_sealant_track.jpg',
    title: 'Slot 4: Detail Acoustic Sealant pada Track Bawah Drywall dan Lantai (Seedream Edit)',
    // Public staging R2 reference URL of Kling V4
    reference_image_url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_v4_inline_perimeter_sealant_1200w.webp',
    prompt: [
      'Architectural construction photograph modification for RancangLoka magazine.',
      'Replace the exposed red brick wall in the background with a smooth, clean gypsum board drywall panel attached to the light steel stud.',
      'Keep the galvanized metal bottom runner track anchored to the smooth concrete floor and the metal caulking gun applying the continuous flexible dark grey acoustic sealant bead along the track perimeter junction completely intact and sharp.',
      'Strictly eliminate all red brick, cracked mortar, rough masonry, cement plaster, and white silicone.'
    ].join(' '),
    image_size: 'landscape_16_9'
  },
  {
    slot: 'slot_5_finished',
    endpoint: SEEDREAM_T2I_ENDPOINT,
    method: 'text_to_image',
    filename: 'cand_10017_seedream_v5_finished_solid_bedroom.jpg',
    title: 'Slot 5: Kamar Tidur dengan Dinding Partisi Drywall Tertutup Rapat Penuh Floor-to-Ceiling (Seedream T2I)',
    prompt: [
      'Photorealistic architectural documentary photograph of a contemporary Indonesian master bedroom for RancangLoka magazine.',
      'Eye-level interior perspective featuring a completely solid, fully enclosed floor-to-ceiling gypsum drywall partition wall seamlessly dividing the bedroom from the adjacent room.',
      'The partition wall extends solidly and continuously from the floor all the way up to the flat gypsum ceiling, completely enclosing the room horizontally and vertically with zero open gaps, zero holes, zero cutout niches, zero see-through dividers, and zero freestanding screens.',
      'Smooth matte painted gypsum finish in warm neutral greige, neat 10cm dark wood skirting board along the floor, crisp flush ceiling junction.',
      'A comfortable modern bed with neat linen is placed beside the continuous dividing partition wall. Soft natural morning side daylight.',
      'Strictly reject: wall cutout, wall opening, hole in wall, niche, open room divider, see-through wall, open air gap to ceiling, freestanding screen, decorative arches, open shelving, ventilation grille, bamboo, thatched roof, open patio, CGI 3D plastic render, text overlays, watermark, logos.'
    ].join(' '),
    image_size: 'landscape_16_9'
  }
];

export async function executeCandidateGeneration() {
  console.log('=== SEEDREAM 5.0 PRO CANDIDATE GENERATION ===');
  console.log(`Rate: $${SEEDREAM_PRO_PRICE_USD} / image`);
  console.log(`Total Planned Spend: 2 * $${SEEDREAM_PRO_PRICE_USD} = $${(2 * SEEDREAM_PRO_PRICE_USD).toFixed(4)} USD`);

  const candidatesDir = path.resolve(rootDir, 'storage/experimental-media/candidates');
  fs.mkdirSync(candidatesDir, { recursive: true });

  const results = [];
  let totalSpent = 0;

  for (const item of CANDIDATE_SPECS) {
    if (totalSpent + SEEDREAM_PRO_PRICE_USD > MAX_BUDGET_USD) {
      throw new Error(`Budget cap exceeded: ${totalSpent + SEEDREAM_PRO_PRICE_USD} > ${MAX_BUDGET_USD}`);
    }

    console.log(`\nDispatching [${item.title}] via ${item.endpoint} ...`);
    const startTime = Date.now();

    const payload = item.method === 'image_edit' ? {
      prompt: item.prompt,
      image_urls: [item.reference_image_url],
      image_size: item.image_size
    } : {
      prompt: item.prompt,
      image_size: item.image_size
    };

    const res = await fetch(item.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${FAL_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Fal.ai API error (${res.status}): ${errText}`);
    }

    const json = await res.json();
    const imageUrl = json.images?.[0]?.url || json.image?.url;
    if (!imageUrl) {
      throw new Error(`No image URL in response for ${item.slot}: ${JSON.stringify(json)}`);
    }

    totalSpent += SEEDREAM_PRO_PRICE_USD;
    console.log(`  -> Success in ${elapsed}s! Remote URL: ${imageUrl.substring(0, 60)}...`);

    // Download candidate binary directly
    console.log(`  -> Downloading image binary to candidates directory...`);
    const imgRes = await fetch(imageUrl);
    const imgBuf = Buffer.from(await imgRes.arrayBuffer());
    const outPath = path.join(candidatesDir, item.filename);
    fs.writeFileSync(outPath, imgBuf);

    const sha = crypto.createHash('sha256').update(imgBuf).digest('hex');
    console.log(`  -> Saved ${outPath} (${imgBuf.length} bytes, SHA: ${sha})`);

    results.push({
      slot: item.slot,
      filename: item.filename,
      localPath: outPath,
      bytes: imgBuf.length,
      sha,
      remoteUrl: imageUrl
    });
  }

  console.log(`\n=== CANDIDATE GENERATION COMPLETE (Total Spent: $${totalSpent.toFixed(4)} USD) ===`);
  return { totalSpent, results };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  executeCandidateGeneration().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
