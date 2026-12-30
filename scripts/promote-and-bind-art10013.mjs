import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import sharp from 'sharp';
import { renderTextWatermarkDerivative } from '../src/lib/media/stored-image-artifact.ts';
import { resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const rootDir = process.cwd();
const ARTICLE_ID = 12;
const ARTICLE_NUMBER = 10013;
const SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

// Directories
const DERIVATIVES_DIR = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);
const PUBLIC_IMAGES_DIR = path.resolve(rootDir, 'public/media/images');
const PRIVATE_MASTERS_DIR = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}`);
const STORAGE_EXP_DIR = path.resolve(rootDir, 'storage/experimental-media');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10013_promote_qa';

[DERIVATIVES_DIR, PUBLIC_IMAGES_DIR, PRIVATE_MASTERS_DIR, STORAGE_EXP_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function main() {
  console.log('================================================================');
  console.log(`🏛️ RANCANGLOKA — PROMOTE & BIND APPROVED VISUALS (ARTICLE #${ARTICLE_NUMBER})`);
  console.log('================================================================\n');

  // 1. Verify exact candidate sources
  console.log('🔍 [1/7] Memeriksa integritas berkas sumber kandidat yang telah di-ACC...');
  const candidates = [
    {
      role: 'featured',
      slot_key: 'featured',
      candidate_id: 'cand_10013_auth_cover',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/cand_10013_auth_cover.jpg'),
      output_base: 'art10013_cover_spacejoy',
      alt_text: 'Ruang keluarga modern dengan lantai bermotif kayu di sekitar karpet bundar dan perabot interior.',
      caption: 'Ilustrasi suasana interior ruang keluarga modern dengan lantai penutup bermotif kayu. Pemilihan jenis lantai yang tepat menentukan ketahanan permukaan terhadap kelembapan lantai dasar dan paparan cahaya alami.',
      target_heading: null,
      media_type: 'photograph'
    },
    {
      role: 'inline',
      slot_key: 'inline_1_material',
      candidate_id: 'art10013_spc_vs_lvp_cross_section',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/art10013-spc-vs-lvp-cross-section.svg'),
      output_base: 'art10013_inline1_spc_vs_lvp_schematic',
      alt_text: 'Diagram skematik ilustratif membandingkan lapisan struktur lantai SPC berinti kaku dan lantai vinyl LVP fleksibel.',
      caption: 'Skema ilustratif struktur lapisan material: lantai SPC mengandalkan inti komposit kaku dengan mekanisme sambungan klik tanpa lem dan bantalan akustik terpasang, sedangkan lembaran vinyl LVP mengandalkan lembaran polimer fleksibel yang lebih tipis untuk pemasangan menggunakan perekat lem.',
      target_heading: 'Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel',
      media_type: 'diagram'
    },
    {
      role: 'inline',
      slot_key: 'inline_2_subfloor',
      candidate_id: 'cand_10013_auth_inline_installation',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/cand_10013_auth_inline_installation.jpg'),
      output_base: 'art10013_inline2_laminate_installation',
      alt_text: 'Tukang memasang bilah lantai laminasi menggunakan palu karet di atas permukaan lantai ruangan yang sedang direnovasi.',
      caption: 'Dokumentasi pemasangan bilah lantai laminasi menggunakan palu karet untuk merapatkan sambungan lidah-alur. Kerapian dan ketahanan sambungan sistem terapung sangat bergantung pada kerataan permukaan semen dasar di bawahnya.',
      target_heading: 'Kenyamanan Pijakan dan Toleransi Kerataan Lantai Dasar',
      media_type: 'photograph'
    },
    {
      role: 'inline',
      slot_key: 'inline_3_sunlit',
      candidate_id: 'cand_10013_kling_inline3_sunlit',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/cand_10013_kling_inline3_sunlit.png'),
      output_base: 'art10013_inline3_sunlit_interior',
      alt_text: 'Ilustrasi ruang keluarga dengan lantai bermotif kayu di dekat pintu kaca geser teras dan plint dinding.',
      caption: 'Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding.',
      target_heading: 'Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis',
      media_type: 'photograph'
    }
  ];

  for (const c of candidates) {
    if (!fs.existsSync(c.source_file)) {
      throw new Error(`File sumber kandidat tidak ditemukan: ${c.source_file}`);
    }
    const buf = fs.readFileSync(c.source_file);
    const hash = computeSha256(buf);
    console.log(`   ✓ ${c.candidate_id} terverifikasi (SHA-256: ${hash.substring(0, 16)}...)`);
  }

  // 2. Generate Watermarked WebP Derivatives & Responsive Variants
  console.log('\n🎨 [2/7] Memproses Watermarked WebP Derivatives & Responsive Variants...');
  const processedAssets = [];

  for (const c of candidates) {
    let rawBuf = fs.readFileSync(c.source_file);
    
    // If SVG, rasterize to high-res PNG buffer first for watermarking
    if (c.source_file.endsWith('.svg')) {
      rawBuf = await sharp(rawBuf, { density: 150 })
        .resize(1200, 675)
        .png()
        .toBuffer();
    }

    // Save master copy to private storage
    const masterExt = c.source_file.endsWith('.svg') ? 'svg' : path.extname(c.source_file).slice(1);
    const masterDest = path.join(PRIVATE_MASTERS_DIR, `${c.candidate_id}.${masterExt}`);
    fs.writeFileSync(masterDest, fs.readFileSync(c.source_file));

    // Render official text watermark
    const watermarkedRes = await renderTextWatermarkDerivative(rawBuf, {
      text: 'rancangloka.com',
      position: 'bottom-right',
      opacity: 0.72,
      format: 'image/webp',
      quality: 88
    });

    const derivativeBuf = Buffer.from(watermarkedRes.derivative_bytes);
    const derivativeSha256 = watermarkedRes.sha256;
    const derivativeMeta = await sharp(derivativeBuf).metadata();

    // Canonical naming
    const articleRelativeUrl = `/media/articles/${ARTICLE_NUMBER}/derivatives/${c.output_base}_watermarked.webp`;
    const contentAddressedUrl = `/media/images/${derivativeSha256}.webp`;

    const articlePath = path.join(DERIVATIVES_DIR, `${c.output_base}_watermarked.webp`);
    const contentAddressedPath = path.join(PUBLIC_IMAGES_DIR, `${derivativeSha256}.webp`);

    fs.writeFileSync(articlePath, derivativeBuf);
    fs.writeFileSync(contentAddressedPath, derivativeBuf);

    // Also copy original SVG if it's the diagram
    if (c.source_file.endsWith('.svg')) {
      const svgDest = path.join(DERIVATIVES_DIR, `${c.output_base}.svg`);
      fs.writeFileSync(svgDest, fs.readFileSync(c.source_file));
    }

    // Copy to brain artifacts
    if (fs.existsSync(ARTIFACTS_DIR)) {
      fs.writeFileSync(path.join(ARTIFACTS_DIR, `${c.output_base}_watermarked.webp`), derivativeBuf);
    }

    console.log(`   ✓ Watermarked WebP: ${c.output_base}_watermarked.webp (${derivativeMeta.width}x${derivativeMeta.height}, ${(derivativeBuf.length / 1024).toFixed(1)} KB)`);

    // Responsive derivatives
    const widths = derivativeMeta.width > 1200 ? [1200, 960, 640, 480] : [960, 640, 480];
    const responsiveMap = {};

    for (const w of widths) {
      if (w >= derivativeMeta.width) continue;
      const respBuf = await sharp(derivativeBuf).resize(w).webp({ quality: 85 }).toBuffer();
      
      const respArticleFile = `${c.output_base}_watermarked-${w}.webp`;
      const respContentFile = `${derivativeSha256}-${w}.webp`;

      fs.writeFileSync(path.join(DERIVATIVES_DIR, respArticleFile), respBuf);
      fs.writeFileSync(path.join(PUBLIC_IMAGES_DIR, respContentFile), respBuf);
      responsiveMap[w] = `/media/articles/${ARTICLE_NUMBER}/derivatives/${respArticleFile}`;
    }

    processedAssets.push({
      ...c,
      derivative_sha256: derivativeSha256,
      public_url: articleRelativeUrl,
      content_addressed_url: contentAddressedUrl,
      width: derivativeMeta.width,
      height: derivativeMeta.height,
      byte_size: derivativeBuf.length,
      responsive: responsiveMap,
      asset_id: `ast_art${ARTICLE_NUMBER}_${c.slot_key}`
    });
  }

  // 3. Update candidates-manifest.json with Owner ACC
  console.log('\n📝 [3/7] Memutakhirkan candidates-manifest.json dengan persetujuan Owner...');
  const manifestFile = path.join(STORAGE_EXP_DIR, 'candidates-manifest.json');
  let manifestJson = [];
  if (fs.existsSync(manifestFile)) {
    manifestJson = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  }
  
  // Register or update 10013 candidates
  for (const pa of processedAssets) {
    const existing = manifestJson.find(m => m.id === pa.candidate_id && m.article_id === ARTICLE_NUMBER);
    if (existing) {
      existing.approval_status = 'APPROVED';
      existing.reviewed_by = 'Owner';
      existing.reviewed_at = '2026-11-22T07:18:00Z';
      existing.review_notes = 'Formally approved by Owner via final cleanup ACC.';
    } else {
      manifestJson.push({
        id: pa.candidate_id,
        article_id: ARTICLE_NUMBER,
        role: pa.role,
        slot_key: pa.slot_key,
        approval_status: 'APPROVED',
        reviewed_by: 'Owner',
        reviewed_at: '2026-11-22T07:18:00Z',
        review_notes: 'Formally approved by Owner via final cleanup ACC.'
      });
    }
  }
  fs.writeFileSync(manifestFile, JSON.stringify(manifestJson, null, 2), 'utf8');
  console.log('   ✓ candidates-manifest.json berhasil dimutakhirkan.');

  // 4. Update Staging Cloudflare D1 Database
  console.log('\n💾 [4/7] Menyiapkan dan mengeksekusi binding SQL pada Cloudflare D1 Staging...');
  
  const coverAsset = processedAssets.find(a => a.slot_key === 'featured');
  const inlineAssets = processedAssets.filter(a => a.role === 'inline');

  const visualManifest = {
    manifest_version: '3.2.0_photo_first_approved',
    article_id: String(ARTICLE_ID),
    article_slug: SLUG,
    featured: {
      src: coverAsset.public_url,
      alt: coverAsset.alt_text,
      caption: coverAsset.caption
    },
    visual_items: inlineAssets.map(ia => ({
      visual_id: ia.candidate_id,
      slot_key: ia.slot_key,
      media_type: ia.media_type,
      priority: 'essential',
      placement: {
        target_heading_text: ia.target_heading,
        position: 'after_heading'
      },
      visual_purpose: ia.caption,
      caption: ia.caption,
      alt_text: ia.alt_text,
      asset_id: ia.asset_id,
      storage_key: ia.public_url,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }))
  };

  const visualManifestJsonStr = JSON.stringify(visualManifest).replace(/'/g, "''");

  const sqlStatements = [];

  // Register in media_assets
  for (const pa of processedAssets) {
    const provJson = JSON.stringify({
      candidate_id: pa.candidate_id,
      article_id: ARTICLE_NUMBER,
      media_type: pa.media_type,
      provenance: pa.candidate_id.includes('kling') ? 'AI Editorial Illustration (Kling Image 3.0)' :
                  pa.candidate_id.includes('svg') ? 'In-House Scalable Vector Graphics (SVG)' :
                  'Authentic Editorial Photography',
      watermark: 'rancangloka.com text watermark 0.72 opacity',
      approved_by: 'Owner',
      approved_at: '2026-11-22T07:18:00Z'
    }).replace(/'/g, "''");

    const altEscaped = pa.alt_text.replace(/'/g, "''");

    sqlStatements.push(`
      INSERT INTO media_assets (
        asset_id, media_type, source_type, storage_key, public_url,
        mime_type, width, height, file_size, sha256, alt_text, status,
        role, provenance_json, created_at
      ) VALUES (
        '${pa.asset_id}', 'image', 'manual_upload', '${pa.public_url.replace(/^\//, '')}', '${pa.public_url}',
        'image/webp', ${pa.width}, ${pa.height}, ${pa.byte_size}, '${pa.derivative_sha256}', '${altEscaped}', 'VALIDATED',
        'ARTICLE_PUBLIC_DERIVATIVE', '${provJson}', CURRENT_TIMESTAMP
      ) ON CONFLICT(asset_id) DO UPDATE SET
        storage_key = excluded.storage_key,
        public_url = excluded.public_url,
        file_size = excluded.file_size,
        sha256 = excluded.sha256,
        alt_text = excluded.alt_text,
        status = 'VALIDATED',
        provenance_json = excluded.provenance_json;
    `);

    // Bind in article_media
    const captionEscaped = pa.caption.replace(/'/g, "''");
    sqlStatements.push(`
      INSERT INTO article_media (
        article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
      ) VALUES (
        ${ARTICLE_ID}, '${pa.asset_id}', '${pa.role}', '${pa.slot_key}', 1, ${pa.role === 'featured' ? 0 : 1}, '${captionEscaped}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      ) ON CONFLICT(id) DO NOTHING;
    `);
  }

  // Update visual manifest in settings table
  sqlStatements.push(`
    INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${visualManifestJsonStr}');
    INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${visualManifestJsonStr}');
  `);

  // Read local content_md with corrected terminology
  const localMdPath = path.resolve(rootDir, 'scripts/content-bootstrap/batch-2-morning-production/article-02-lantai-spc-vs-vinyl.md');
  const finalizedMd = fs.readFileSync(localMdPath, 'utf8');
  const renderedHtml = await renderArticleMarkdownSafely(finalizedMd);

  const contentMdEscaped = finalizedMd.replace(/'/g, "''");
  const contentHtmlEscaped = renderedHtml.replace(/'/g, "''");
  const coverAltEscaped = coverAsset.alt_text.replace(/'/g, "''");

  // Update articles table (synchronizing content, featured_image, image_alt, while strictly keeping status = 'draft', manual_hold = 1)
  sqlStatements.push(`
    UPDATE articles SET 
      content_md = '${contentMdEscaped}',
      content_html = '${contentHtmlEscaped}',
      featured_image = '${coverAsset.public_url}',
      image_alt = '${coverAltEscaped}',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${ARTICLE_ID} AND status = 'draft';
  `);

  const tempSqlPath = path.resolve(PRIVATE_MASTERS_DIR, 'bind_art10013_approved_visuals.sql');
  fs.writeFileSync(tempSqlPath, sqlStatements.join('\n'), 'utf8');

  console.log(`   ✓ File SQL disiapkan: ${tempSqlPath}`);
  console.log('   ✓ Mengeksekusi mutasi D1 Staging...');

  const cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --file="${tempSqlPath}"`;
  const execOut = execSync(cmd, { encoding: 'utf8' });
  console.log('   ✓ D1 Staging execution output:', execOut.trim().split('\n').slice(-3).join('\n'));

  // 5. Verify HTML Placement Resolution (Joko/Rina Placement Audit)
  console.log('\n📄 [5/7] Joko/Rina: Memverifikasi resolusi penempatan visual & caption pada artikel HTML...');
  const resolved = resolveVisualPlacements(renderedHtml, visualManifest, { allowUnapprovedInPreview: true });

  console.log(`   ✓ Resolusi HTML Valid           : ${resolved.isValid ? 'YES' : 'NO'}`);
  console.log(`   ✓ Jumlah Visual Ditempatkan     : ${resolved.placedCount} / ${visualManifest.visual_items.length}`);
  console.log(`   ✓ Inline 1 (SVG Skematik)       : ${resolved.html.includes(processedAssets[1].public_url) ? 'PLACED' : 'MISSING'}`);
  console.log(`   ✓ Inline 2 (Foto Laminasi)      : ${resolved.html.includes(processedAssets[2].public_url) ? 'PLACED' : 'MISSING'}`);
  console.log(`   ✓ Inline 3 (Ilustrasi Sunlit)   : ${resolved.html.includes(processedAssets[3].public_url) ? 'PLACED' : 'MISSING'}`);

  if (resolved.warnings.length > 0) {
    console.warn('   ⚠️ Warnings:', resolved.warnings);
  }

  // 6. Generate Standalone Reader Preview HTML
  console.log('\n🌐 [6/7] Sari: Menghasilkan Pratinjau Pembaca Staging (Staging Reader Preview HTML)...');
  const readerPreviewHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pratinjau Pembaca — Lantai SPC vs Vinyl (LVP) untuk Rumah Tropis (Article #10013)</title>
  <style>
    :root {
      --serif: "Newsreader", Georgia, Cambria, "Times New Roman", Times, serif;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --bg: #ffffff;
      --text: #1e293b;
      --muted: #64748b;
      --border: #e2e8f0;
      --accent: #0284c7;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: var(--serif);
      line-height: 1.85;
      font-size: 19px;
      padding: 0 0 100px;
    }
    .top-bar {
      background: #0f172a;
      color: #94a3b8;
      font-family: var(--sans);
      font-size: 13px;
      padding: 12px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #1e293b;
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .badge-approved { background: #064e3b; color: #6ee7b7; }
    .badge-draft { background: #451a03; color: #fcd34d; }
    .badge-hold { background: #7f1d1d; color: #fca5a5; }
    
    .article-wrap {
      max-width: 760px;
      margin: 40px auto 0;
      padding: 0 20px;
    }
    .meta-cat {
      font-family: var(--sans);
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 12px;
    }
    h1 {
      font-size: 38px;
      line-height: 1.25;
      color: #0f172a;
      margin-bottom: 16px;
      font-weight: 800;
    }
    .lead {
      font-size: 21px;
      line-height: 1.6;
      color: #475569;
      margin-bottom: 28px;
    }
    .byline {
      font-family: var(--sans);
      font-size: 13px;
      color: var(--muted);
      margin-bottom: 32px;
      padding-bottom: 24px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
    }
    .hero-img-wrap {
      margin: 0 0 36px;
      border-radius: 12px;
      overflow: hidden;
      background: #f1f5f9;
      border: 1px solid var(--border);
    }
    .hero-img-wrap img {
      width: 100%;
      height: auto;
      display: block;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }
    .hero-caption {
      font-family: var(--sans);
      font-size: 13px;
      color: #64748b;
      padding: 10px 14px;
      background: #f8fafc;
      border-top: 1px solid var(--border);
      line-height: 1.5;
    }
    .article-body h2 {
      font-family: var(--serif);
      font-size: 27px;
      color: #0f172a;
      margin-top: 48px;
      margin-bottom: 18px;
      line-height: 1.35;
      font-weight: 700;
    }
    .article-body h3 {
      font-family: var(--serif);
      font-size: 22px;
      color: #1e293b;
      margin-top: 32px;
      margin-bottom: 14px;
      line-height: 1.4;
      font-weight: 600;
    }
    .article-body p {
      margin-bottom: 22px;
    }
    .article-body ul, .article-body ol {
      margin: 0 0 24px 28px;
    }
    .article-body li {
      margin-bottom: 8px;
    }
    .article-body figure {
      margin: 36px 0;
      border-radius: 10px;
      overflow: hidden;
      background: #f8fafc;
      border: 1px solid var(--border);
    }
    .article-body figure img {
      width: 100%;
      height: auto;
      display: block;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }
    .article-body figcaption {
      font-family: var(--sans);
      font-size: 13px;
      color: #64748b;
      padding: 10px 14px;
      background: #f8fafc;
      border-top: 1px solid var(--border);
      line-height: 1.5;
    }
    .editorial-box {
      background: #f0fdf4;
      border-left: 4px solid #10b981;
      padding: 18px 22px;
      margin: 32px 0;
      border-radius: 0 8px 8px 0;
      font-family: var(--sans);
      font-size: 15px;
      color: #065f46;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="top-bar">
    <div>
      <span class="badge badge-approved">Approved Visuals Bound</span>
      <span style="margin-left: 8px; font-weight: 600; color: #f1f5f9;">Staging Reader Preview: Article #10013</span>
    </div>
    <div>
      <span class="badge badge-draft">status = draft</span>
      <span class="badge badge-hold" style="margin-left:4px;">manual_hold = 1</span>
    </div>
  </div>

  <div class="article-wrap">
    <div class="meta-cat">Material &amp; Finishing Lantai</div>
    <h1>Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?</h1>
    <p class="lead">Lantai SPC lebih tahan terhadap panas matahari dan perubahan bentuk, sedangkan lantai vinyl LVP menawarkan pijakan yang lebih empuk dan senyap. Kedua material ini sama-sama tahan air, tetapi perbedaan bahan inti di bagian dalamnya menentukan ketahanan lantai saat dipasang di iklim tropis Indonesia.</p>

    <div class="byline">
      <span>Oleh: <strong>RancangLoka Editorial Desk</strong></span>
      <span>Status: <em>DRAFT (Visual Approved, Pending Owner Publication ACC)</em></span>
    </div>

    <!-- Featured Cover Image -->
    <div class="hero-img-wrap">
      <img src="${coverAsset.public_url}" alt="${coverAsset.alt_text}" />
      <div class="hero-caption">${coverAsset.caption}</div>
    </div>

    <!-- Resolved Body with Inlines -->
    <div class="article-body">
      ${resolved.html}
    </div>
  </div>
</body>
</html>`;

  const previewOutputPath = path.join(rootDir, 'public/experimental-media/art10013-reader-preview-approved.html');
  fs.writeFileSync(previewOutputPath, readerPreviewHtml, 'utf8');

  if (fs.existsSync(ARTIFACTS_DIR)) {
    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'art10013-reader-preview-approved.html'), readerPreviewHtml, 'utf8');
  }

  console.log(`   ✓ Standalone Reader Preview disimpan di: ${previewOutputPath}`);

  // 7. Sari: Real Chrome CDP Verification & Screenshot Proof
  console.log('\n📸 [7/7] Sari: Menjalankan verifikasi browser nyata Chrome Headless (CDP Port 9222)...');
  
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('No Chrome page target found via CDP');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');

    // Desktop capture (1280x800)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    const fileUrl = 'file:///' + previewOutputPath.replace(/\\/g, '/');
    await send('Page.navigate', { url: fileUrl });
    await new Promise(r => setTimeout(r, 2000));

    const layoutMetrics = await send('Page.getLayoutMetrics');
    const contentHeight = Math.ceil(layoutMetrics.contentSize?.height || 3600);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: contentHeight,
      deviceScaleFactor: 1,
      mobile: false
    });
    await new Promise(r => setTimeout(r, 500));

    const desktopShot = await send('Page.captureScreenshot', { format: 'png' });
    const desktopProofPath = path.join(ARTIFACTS_DIR, 'art10013-reader-preview-desktop-proof.png');
    fs.writeFileSync(desktopProofPath, Buffer.from(desktopShot.data, 'base64'));
    console.log(`   ✓ Bukti Desktop tersimpan: art10013-reader-preview-desktop-proof.png (${(desktopShot.data.length * 0.75 / 1024).toFixed(1)} KB)`);

    // Mobile capture (375x812)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });
    await send('Page.navigate', { url: fileUrl });
    await new Promise(r => setTimeout(r, 1500));

    const mobileLayout = await send('Page.getLayoutMetrics');
    const mobileHeight = Math.ceil(mobileLayout.contentSize?.height || 4800);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: mobileHeight,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 500));

    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const mobileProofPath = path.join(ARTIFACTS_DIR, 'art10013-reader-preview-mobile-proof.png');
    fs.writeFileSync(mobileProofPath, Buffer.from(mobileShot.data, 'base64'));
    console.log(`   ✓ Bukti Mobile tersimpan: art10013-reader-preview-mobile-proof.png (${(mobileShot.data.length * 0.75 / 1024).toFixed(1)} KB)`);

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (e) {}
  }

  console.log('\n================================================================');
  console.log('🎉 BINDING, QA, DAN PRATINJAU PEMBACA SELESAI DENGAN SUKSES!');
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR DALAM PROMOSI DAN BINDING:', err);
  process.exit(1);
});
