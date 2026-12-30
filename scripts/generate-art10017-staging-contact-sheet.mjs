import fs from 'node:fs';
import sharp from 'sharp';

async function makeStagingContactSheet() {
  const urls = [
    'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_cover_hero_1200w.webp',
    'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_bagaimana_suara_merambat_m_1_1200w.webp',
    'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_lapisan_konstruksi_drywall__2_1200w.webp',
    'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_pemasangan_peredam_rongga_d_3_1200w.webp',
    'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_pre_closing_decision_1200w.webp'
  ];

  const labels = [
    'Slot 1: Cover Hero (Contemporary Drywall Bedroom Partition)',
    'Slot 2: Inline 1 (Metal Stud Framing Construction Module 60cm)',
    'Slot 3: Inline 2 (Rockwool Cavity Insulation 40-60 kg/m3)',
    'Slot 4: Inline 3 (Perimeter Acoustic Sealant Continuous Bead)',
    'Slot 5: Inline 4 (Finished Sound-Damped Master Bedroom Interior)'
  ];

  console.log('Fetching 5 live images from Cloudflare R2 staging...');
  const buffers = await Promise.all(urls.map(async (u, idx) => {
    const res = await fetch(u);
    if (!res.ok) throw new Error(`Failed to fetch ${u}: HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    console.log(`- Fetched ${u} (${buf.length} bytes)`);
    return buf;
  }));

  const cardWidth = 580;
  const cardHeight = 326; // 16:9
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

    const escapedLabel = labels[i].replace(/&/g, '&amp;');
    const labelSvg = Buffer.from(`
      <svg width="${cardWidth}" height="${labelHeight}">
        <rect width="${cardWidth}" height="${labelHeight}" fill="#1e293b" rx="4"/>
        <text x="14" y="27" font-family="Segoe UI, sans-serif" font-size="14" font-weight="600" fill="#f8fafc">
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

  const outPath = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/staging-art10017-live-media-contact-sheet.png';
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

  console.log('Contact sheet successfully created at:', outPath);
}

makeStagingContactSheet().catch(err => {
  console.error(err);
  process.exit(1);
});
