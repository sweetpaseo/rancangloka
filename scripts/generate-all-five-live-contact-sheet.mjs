import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

async function generateAllFiveLiveContactSheet() {
  const artifactsDir = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

  const urls = [
    { label: 'Slot 1 (Cover): Drywall Partition Tight Crop [PASS]', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_v3_cover_hero_1200w.webp' },
    { label: 'Slot 2 (Inline 1): Metal Stud Framing Module 60cm [PASS]', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp' },
    { label: 'Slot 3 (Inline 2): Mineral Wool Cavity Insulation [PASS]', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp' },
    { label: 'Slot 4 (Inline 3): V4 Sealant & Bottom Track [FAIL - Brick Present]', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_v4_inline_perimeter_sealant_1200w.webp' },
    { label: 'Slot 5 (Inline 4): V4 Finished Partition [FAIL - Air Gap to Ceiling]', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_v4_inline_pre_closing_solid_1200w.webp' }
  ];

  console.log('Fetching all 5 live images from Cloudflare CDN...');
  const buffers = await Promise.all(urls.map(async item => {
    const res = await fetch(item.url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${item.url}`);
    return Buffer.from(await res.arrayBuffer());
  }));

  const cardWidth = 580;
  const cardHeight = 326;
  const labelHeight = 44;
  const padding = 20;

  const totalWidth = padding * 3 + cardWidth * 2;
  const totalHeight = padding * 4 + (cardHeight + labelHeight) * 3;

  const composites = [];

  for (let i = 0; i < 5; i++) {
    const resized = await sharp(buffers[i])
      .resize(cardWidth, cardHeight, { fit: 'cover' })
      .toBuffer();

    let col = i % 2;
    let row = Math.floor(i / 2);
    let x = padding + col * (cardWidth + padding);
    let y = padding + row * (cardHeight + labelHeight + padding);

    if (i === 4) {
      x = Math.round((totalWidth - cardWidth) / 2);
    }

    composites.push({
      input: resized,
      top: y + labelHeight,
      left: x
    });

    const isPass = urls[i].label.includes('[PASS]');
    const headerBg = isPass ? '#065f46' : '#991b1b'; // green vs red header
    const escapedLabel = urls[i].label.replace(/&/g, '&amp;');

    const labelSvg = Buffer.from(`
      <svg width="${cardWidth}" height="${labelHeight}">
        <rect width="${cardWidth}" height="${labelHeight}" fill="${headerBg}" rx="4"/>
        <text x="14" y="27" font-family="Segoe UI, sans-serif" font-size="13" font-weight="600" fill="#ffffff">
          ${escapedLabel}
        </text>
      </svg>
    `);

    composites.push({
      input: labelSvg,
      top: y,
      left: x
    });
  }

  const outPath = path.join(artifactsDir, 'staging-art10017-v4-contact-sheet.png');
  await sharp({
    create: {
      width: totalWidth,
      height: totalHeight,
      channels: 4,
      background: { r: 15, g: 23, b: 42, alpha: 1 }
    }
  })
  .composite(composites)
  .png()
  .toFile(outPath);

  console.log('5-image contact sheet created at:', outPath);
}

generateAllFiveLiveContactSheet().catch(console.error);
