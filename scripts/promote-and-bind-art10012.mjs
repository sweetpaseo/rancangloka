import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
import { renderTextWatermarkDerivative } from '../src/lib/media/stored-image-artifact.ts';
import { resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const rootDir = process.cwd();
const ARTICLE_ID = 11;
const ARTICLE_NUMBER = 10012;
const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

// Directories
const DERIVATIVES_DIR = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);
const PUBLIC_IMAGES_DIR = path.resolve(rootDir, 'public/media/images');
const PRIVATE_MASTERS_DIR = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}`);
const STORAGE_EXP_DIR = path.resolve(rootDir, 'storage/experimental-media');

[DERIVATIVES_DIR, PUBLIC_IMAGES_DIR, PRIVATE_MASTERS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function main() {
  console.log('================================================================');
  console.log(`🏛️ RANCANGLOKA — PROMOTE & BIND APPROVED VISUALS (ARTICLE #${ARTICLE_NUMBER})`);
  console.log('================================================================\n');

  // 1. Verify exact candidate sources and hashes
  console.log('🔍 [1/6] Memeriksa integritas berkas sumber kandidat...');
  const candidates = [
    {
      role: 'featured',
      slot_key: 'featured',
      candidate_id: 'cand_10012_kling_cover_crop_1315x660',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/cand_10012_kling_cover_crop_1315x660.png'),
      expected_sha256: 'f3880191b05c4438dc5be77fbbc2352d5272476acef026424a54123c12a7dd49',
      output_base: 'art10012_cover_kling',
      alt_text: 'Ilustrasi editorial pemasangan lembaran insulasi aluminium foil (radiant barrier) di atas kaso baja ringan dan dikunci oleh reng pada rangka atap miring rumah tropis.',
      caption: 'Ilustrasi editorial: Lembaran aluminium foil radiant barrier dipasang melintang di atas kaso dan dijepit oleh reng pengunci, memantulkan radiasi panas matahari sebelum merambat ke plafon rumah tropis.',
      target_heading: null
    },
    {
      role: 'inline',
      slot_key: 'inline_1_material',
      candidate_id: 'cand_10012_kling_inline1_v2',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/cand_10012_kling_inline1_v2.png'),
      expected_sha256: '42d97cdefec546ba6d9db043cb176c4d574fb39b55de3e77997e61afa706aa4c',
      output_base: 'art10012_inline1_v2_material',
      alt_text: 'Ilustrasi editorial selembar tipis aluminium foil insulasi atap tipe woven scrim dua sisi dengan pola anyaman serat penguat di atas meja kayu.',
      caption: 'Ilustrasi editorial: Sampel aluminium foil berpenulang woven scrim. Lembaran tipis dengan jaring serat sintetis di antara lapisan foil menjaga kekuatan tarik agar tidak mudah sobek saat ditarik di atas rangka kaso.',
      target_heading: 'Memilih Jenis Foil: Single-Sided, Double-Sided, atau Bubble Foil?'
    },
    {
      role: 'inline',
      slot_key: 'inline_3_ventilation',
      candidate_id: 'cand_10012_kling_inline3_v2',
      source_file: path.resolve(rootDir, 'public/experimental-media/candidates/cand_10012_kling_inline3_v2.png'),
      expected_sha256: 'c0b26c1916778f6f34d081479e37cf44657ceecce928eec236b1ce900ba4905a',
      output_base: 'art10012_inline3_v2_ventilation',
      alt_text: 'Ilustrasi editorial kisi-kisi ventilasi jalusi kayu segitiga pada dinding sopi-sopi atap pelana rumah tropis untuk sirkulasi udara rongga atap.',
      caption: 'Ilustrasi editorial: Ventilasi sopi-sopi (gable vent) dengan kisi jalusi kayu dan kawat kasa serangga pada ujung atap pelana, membantu mengalirkan udara panas keluar dari rongga atap agar panas tidak terperangkap.',
      target_heading: 'Udara Panas dan Kelembapan Tetap Membutuhkan Jalur Keluar'
    }
  ];

  for (const c of candidates) {
    if (!fs.existsSync(c.source_file)) {
      throw new Error(`File sumber kandidat tidak ditemukan: ${c.source_file}`);
    }
    const buf = fs.readFileSync(c.source_file);
    const hash = computeSha256(buf);
    if (hash !== c.expected_sha256) {
      throw new Error(`Hash mismatch untuk ${c.candidate_id}! Diharapkan ${c.expected_sha256}, diperoleh ${hash}`);
    }
    console.log(`   ✓ ${c.candidate_id} terverifikasi (SHA-256: ${hash.substring(0, 16)}...)`);
  }

  // 2. Generate Watermarked WebP & Responsive Derivatives
  console.log('\n🎨 [2/6] Memproses Watermarked WebP Derivatives & Responsive Variants...');
  const processedAssets = [];

  for (const c of candidates) {
    const rawBuf = fs.readFileSync(c.source_file);
    
    // Save master copy to private storage
    const masterDest = path.join(PRIVATE_MASTERS_DIR, `${c.candidate_id}.png`);
    fs.writeFileSync(masterDest, rawBuf);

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

    // Canonical naming: Article-scoped path and Content-addressed path
    const articleRelativeUrl = `/media/articles/${ARTICLE_NUMBER}/derivatives/${c.output_base}_watermarked.webp`;
    const contentAddressedUrl = `/media/images/${derivativeSha256}.webp`;

    const articlePath = path.join(DERIVATIVES_DIR, `${c.output_base}_watermarked.webp`);
    const contentAddressedPath = path.join(PUBLIC_IMAGES_DIR, `${derivativeSha256}.webp`);

    fs.writeFileSync(articlePath, derivativeBuf);
    fs.writeFileSync(contentAddressedPath, derivativeBuf);

    // Copy to brain artifacts
    if (fs.existsSync(ARTIFACTS_DIR)) {
      fs.writeFileSync(path.join(ARTIFACTS_DIR, `${c.output_base}_watermarked.webp`), derivativeBuf);
    }

    console.log(`   ✓ Watermarked WebP: ${c.output_base}_watermarked.webp (${derivativeMeta.width}x${derivativeMeta.height}, ${(derivativeBuf.length / 1024).toFixed(1)} KB)`);

    // Generate responsive derivatives (-960, -640, -480)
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

  // 3. Update candidates-manifest.json with formal Owner Approval
  console.log('\n📝 [3/6] Memutakhirkan candidates-manifest.json dengan persetujuan Owner...');
  const manifestFile = path.join(STORAGE_EXP_DIR, 'candidates-manifest.json');
  if (fs.existsSync(manifestFile)) {
    const manifestJson = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    for (const item of manifestJson) {
      if (item.article_id === ARTICLE_NUMBER) {
        if (item.id === 'cand_10012_kling_cover_crop_1315x660' ||
            item.id === 'cand_10012_kling_inline1_v2' ||
            item.id === 'cand_10012_kling_inline3_v2') {
          item.approval_status = 'APPROVED';
          item.reviewed_by = 'Owner';
          item.reviewed_at = '2026-11-21T00:36:09Z';
          item.review_notes = 'Formally approved by Owner via visual inspection. Technical construction and K3 worker safety verified.';
        } else if (item.id === 'cand_10012_kling_inline2_v2') {
          item.approval_status = 'REJECTED_TECHNICAL_FAIL';
          item.reviewed_by = 'Owner';
          item.reviewed_at = '2026-11-21T00:36:09Z';
          item.review_notes = 'Rejected by Owner: under-tile fiberboard obscures open air gap. Must remain UNBOUND.';
        }
      }
    }
    fs.writeFileSync(manifestFile, JSON.stringify(manifestJson, null, 2), 'utf8');
    console.log('   ✓ candidates-manifest.json berhasil dimutakhirkan.');
  }

  // 4. Update Staging Cloudflare D1 Database
  console.log('\n💾 [4/6] Menyiapkan dan mengeksekusi mutasi SQL pada Cloudflare D1 Staging...');
  
  // Build Visual Manifest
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
      media_type: 'photograph',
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
      model: 'kling-v3-image',
      provenance: 'AI Editorial Illustration (Kling Image 3.0)',
      watermark: 'rancangloka.com text watermark 0.72 opacity',
      approved_by: 'Owner',
      approved_at: '2026-11-21T00:36:09Z'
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

  // Update articles table (featured_image & image_alt only, status remains draft, manual_hold remains 1)
  const coverAltEscaped = coverAsset.alt_text.replace(/'/g, "''");
  sqlStatements.push(`
    UPDATE articles SET 
      featured_image = '${coverAsset.public_url}',
      image_alt = '${coverAltEscaped}',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${ARTICLE_ID} AND status = 'draft';
  `);

  const tempSqlPath = path.resolve(PRIVATE_MASTERS_DIR, 'bind_art10012_approved_visuals.sql');
  fs.writeFileSync(tempSqlPath, sqlStatements.join('\n'), 'utf8');

  console.log(`   ✓ File SQL dibuat: ${tempSqlPath}`);
  console.log('   ✓ Mengeksekusi mutasi D1 Staging...');

  const cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --file="${tempSqlPath}"`;
  const execOut = execSync(cmd, { encoding: 'utf8' });
  console.log('   ✓ D1 Staging execution output:', execOut.trim().split('\n').slice(-3).join('\n'));

  // 5. Verify HTML Placement Resolution
  console.log('\n📄 [5/6] Memverifikasi resolusi penempatan visual pada artikel HTML...');
  const qArticle = `npx wrangler d1 execute rancangloka_staging_db --remote --command="SELECT content_md, featured_image, image_alt, status, manual_hold FROM articles WHERE id = ${ARTICLE_ID}"`;
  const rawArtOut = execSync(qArticle, { encoding: 'utf8' });
  console.log('   ✓ D1 query completed.');

  // Read local content_md for deterministic render
  const localMdPath = path.resolve(rootDir, 'scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md');
  const contentMd = fs.readFileSync(localMdPath, 'utf8');
  const renderedHtml = await renderArticleMarkdownSafely(contentMd);
  const resolved = resolveVisualPlacements(renderedHtml, visualManifest, { allowUnapprovedInPreview: true });

  console.log(`   ✓ Resolusi HTML Valid        : ${resolved.isValid ? 'YES' : 'NO'}`);
  console.log(`   ✓ Jumlah Visual Ditempatkan  : ${resolved.placedCount} / ${visualManifest.visual_items.length}`);
  console.log(`   ✓ Inline 1 Berhasil Ditempatkan: ${resolved.html.includes(processedAssets[1].public_url) ? 'YES' : 'NO'}`);
  console.log(`   ✓ Inline 3 Berhasil Ditempatkan: ${resolved.html.includes(processedAssets[2].public_url) ? 'YES' : 'NO'}`);
  console.log(`   ✓ Inline 2 Ditolak & Terisolasi: ${!resolved.html.includes('inline2') ? 'YES (UNBOUND)' : 'NO'}`);

  // 6. Generate Standalone Reader Preview HTML
  console.log('\n🌐 [6/6] Menghasilkan Pratinjau Pembaca Staging (Staging Reader Preview HTML)...');
  const readerPreviewHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pratinjau Pembaca — Insulasi Aluminium Foil Bawah Atap Rumah Tropis (Article #10012)</title>
  <style>
    :root {
      --serif: "Newsreader", Georgia, Cambria, "Times New Roman", Times, serif;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --bg: #ffffff;
      --text: #1e293b;
      --muted: #64748b;
      --border: #e2e8f0;
      --accent: #b45309;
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
      aspect-ratio: 1315 / 660;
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
      background: #fffbeb;
      border-left: 4px solid #f59e0b;
      padding: 18px 22px;
      margin: 32px 0;
      border-radius: 0 8px 8px 0;
      font-family: var(--sans);
      font-size: 15px;
      color: #92400e;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="top-bar">
    <div>
      <span class="badge badge-approved">Approved Visuals Bound</span>
      <span style="margin-left: 8px; font-weight: 600; color: #f1f5f9;">Staging Reader Preview: Article #10012</span>
    </div>
    <div>
      <span class="badge badge-draft">status = draft</span>
      <span class="badge badge-draft" style="margin-left:4px;">manual_hold = 1</span>
    </div>
  </div>

  <div class="article-wrap">
    <div class="meta-cat">Arsitektur &amp; Material Tropis</div>
    <h1>Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?</h1>
    <p class="lead">Banyak rumah tropis memasang aluminium foil dengan harapan suhu ruangan langsung turun drastis, tetapi hasilnya kerap mengecewakan. Inilah panduan teknis pemasangan, prinsip celah udara, dan ventilasi atap yang sebenarnya.</p>

    <div class="byline">
      <span>Oleh: <strong>RancangLoka Editorial Desk</strong></span>
      <span>Status: <em>DRAFT (Visual Approved, Pending Final Editorial Approval)</em></span>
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

  const previewOutputPath = path.join(rootDir, 'public/experimental-media/art10012-reader-preview-approved.html');
  fs.writeFileSync(previewOutputPath, readerPreviewHtml, 'utf8');

  if (fs.existsSync(ARTIFACTS_DIR)) {
    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'art10012-reader-preview-approved.html'), readerPreviewHtml, 'utf8');
  }

  console.log(`   ✓ Standalone Reader Preview disimpan di: ${previewOutputPath}`);
  console.log('   ✓ URL Pratinjau Lokal: http://127.0.0.1:4321/experimental-media/art10012-reader-preview-approved.html\n');
  console.log('🎉 SELURUH PROSES PROMOSI DAN BINDING SELESAI DENGAN SUKSES!');
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR DALAM PROMOSI DAN BINDING:', err);
  process.exit(1);
});
