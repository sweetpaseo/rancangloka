import sharp from 'sharp';
import fs from 'node:fs';

async function generateComparisonGrid() {
  const images = [
    { title: 'Slot 1: Cover Hero v2 (Kling Generated Master)', file: 'storage/masters/art10017/cand_10017_kling_cover_v2_master.png' },
    { title: 'Slot 2: Inline 1 (Metal Studs & Gypsum - Approved)', file: 'storage/masters/art10017/cand_10017_kling_inline_rangka_stud_v2_master.png' },
    { title: 'Slot 3: Inline 2 (Rockwool Insulation - Approved)', file: 'storage/masters/art10017/cand_10017_kling_inline_wol_akustik_v2_master.png' },
    { title: 'Slot 4: Inline 3 (Acoustic Sealant Caulking Gun)', file: 'storage/masters/art10017/cand_10017_kling_inline_acoustic_sealant_v2_master.png' },
    { title: 'Slot 5: Pre-Closing (Finished Bedroom Partition)', file: 'storage/masters/art10017/cand_10017_kling_inline_pre_closing_finished_v2_master.png' }
  ];

  const thumbW = 800;
  const thumbH = 450;
  const padding = 24;
  const headerH = 70;
  const labelH = 50;

  const canvasW = thumbW + padding * 2;
  const canvasH = headerH + (thumbH + labelH + padding) * images.length + padding;

  const composites = [];

  const headerSvg = `
    <svg width="${canvasW}" height="${headerH}">
      <rect width="100%" height="100%" fill="#0f172a"/>
      <text x="${padding}" y="32" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="18" font-weight="700" fill="#ffffff">
        RANCANGLOKA — ARTICLE #10017 LIVE ASSETS INSPECTION SHEET
      </text>
      <text x="${padding}" y="54" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="12" font-weight="500" fill="#94a3b8">
        Actual Kling 3.0 2K Masters Verified on Disk | Focus: Cover, Sealant, Pre-Closing vs Approved Inlines
      </text>
    </svg>
  `;
  composites.push({ input: Buffer.from(headerSvg), top: 0, left: 0 });

  for (let i = 0; i < images.length; i++) {
    const item = images[i];
    const top = headerH + padding + i * (thumbH + labelH + padding);

    const labelSvg = `
      <svg width="${thumbW}" height="${labelH}">
        <rect width="100%" height="100%" fill="#1e293b"/>
        <text x="16" y="30" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="14" font-weight="700" fill="#38bdf8">
          ${item.title.replace(/&/g, '&amp;')}
        </text>
      </svg>
    `;
    composites.push({ input: Buffer.from(labelSvg), top, left: padding });

    const imgBuf = await sharp(item.file).resize(thumbW, thumbH, { fit: 'cover' }).toBuffer();
    composites.push({ input: imgBuf, top: top + labelH, left: padding });
  }

  const finalImg = await sharp({
    create: {
      width: canvasW,
      height: canvasH,
      channels: 4,
      background: { r: 15, g: 23, b: 42, alpha: 1 }
    }
  }).composite(composites).png().toBuffer();

  const outPath = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/staging-art10017-live-assets-inspection.png';
  fs.writeFileSync(outPath, finalImg);
  console.log('Inspection sheet saved:', outPath);
}

generateComparisonGrid().catch(console.error);
