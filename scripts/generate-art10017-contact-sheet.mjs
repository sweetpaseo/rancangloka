import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

async function generateContactSheet() {
  const images = [
    {
      slot: 'COVER HERO',
      label: 'Cover Hero: Dinding Partisi Drywall Pembatas Kamar',
      file: 'public/media/articles/10017/derivatives/art10017_cover_hero_1200w.webp'
    },
    {
      slot: 'INLINE 1 (H2 #1)',
      label: 'Inline 1: Rangka Baja Ringan (Metal Studs) & Gipsum',
      file: 'public/media/articles/10017/derivatives/art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp'
    },
    {
      slot: 'INLINE 2 (H2 #2)',
      label: 'Inline 2: Pemasangan Wol Mineral (Rockwool) di Rongga',
      file: 'public/media/articles/10017/derivatives/art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp'
    },
    {
      slot: 'INLINE 3 (H2 #3)',
      label: 'Inline 3: Detail Acoustic Sealant pada Perimeter Lantai',
      file: 'public/media/articles/10017/derivatives/art10017_inline_pemasangan_peredam_rongga_d_3_1200w.webp'
    },
    {
      slot: 'PRE-CLOSING (H2 #5)',
      label: 'Pre-Closing: Kamar Tidur Selesai Terpasang Rapi',
      file: 'public/media/articles/10017/derivatives/art10017_inline_pre_closing_decision_1200w.webp'
    }
  ];

  // Load and resize each image to 600x338
  const thumbWidth = 600;
  const thumbHeight = 338;
  const cardHeight = thumbHeight + 64; // 64px for text label card
  const padding = 24;

  // Grid layout: 2 columns, 3 rows
  const canvasWidth = (thumbWidth * 2) + (padding * 3);
  const canvasHeight = (cardHeight * 3) + (padding * 4) + 80; // 80px for header title banner

  const compositeItems = [];

  // Header SVG Banner
  const headerSvg = `
    <svg width="${canvasWidth}" height="80">
      <rect width="100%" height="100%" fill="#0f172a"/>
      <text x="${padding}" y="36" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="20" font-weight="700" fill="#ffffff">
        RANCANGLOKA — CONTACT SHEET ARTIKEL #10017 (OBJECT-FIRST REVISED)
      </text>
      <text x="${padding}" y="60" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="13" font-weight="500" fill="#94a3b8">
        Partisi Drywall Kedap Suara | Kling Image 3.0 2K Native | Format 16:9 | Watermark rancangloka.com
      </text>
    </svg>
  `;
  compositeItems.push({ input: Buffer.from(headerSvg), top: 0, left: 0 });

  for (let i = 0; i < images.length; i++) {
    const item = images[i];
    const col = i % 2;
    const row = Math.floor(i / 2);

    const x = padding + col * (thumbWidth + padding);
    const y = 80 + padding + row * (cardHeight + padding);

    // Resize image
    const imgBuf = await sharp(item.file).resize(thumbWidth, thumbHeight, { fit: 'cover' }).toBuffer();
    compositeItems.push({ input: imgBuf, top: y, left: x });

    // Label card beneath image (escape & as &amp;)
    const escapedLabel = item.label.replace(/&/g, '&amp;');
    const escapedSlot = item.slot.replace(/&/g, '&amp;');
    const labelSvg = `
      <svg width="${thumbWidth}" height="64">
        <rect width="100%" height="100%" fill="#1e293b"/>
        <text x="16" y="24" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="12" font-weight="700" fill="#38bdf8" letter-spacing="1">
          ${escapedSlot}
        </text>
        <text x="16" y="46" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="13" font-weight="500" fill="#f8fafc">
          ${escapedLabel}
        </text>
      </svg>
    `;
    compositeItems.push({ input: Buffer.from(labelSvg), top: y + thumbHeight, left: x });
  }

  // Create background canvas
  const finalImage = await sharp({
    create: {
      width: canvasWidth,
      height: canvasHeight,
      channels: 4,
      background: { r: 15, g: 23, b: 42, alpha: 1 } // slate-900
    }
  })
  .composite(compositeItems)
  .png()
  .toBuffer();

  const outPath = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/staging-art10017-contact-sheet.png';
  fs.writeFileSync(outPath, finalImage);
  console.log('Contact sheet successfully created at:', outPath);
}

generateContactSheet().catch(console.error);
