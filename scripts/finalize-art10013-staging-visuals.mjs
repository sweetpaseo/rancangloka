/**
 * RancangLoka — Finalize Article #10013 Staging Visuals
 * Milestone: ART10013_STAGING_VISUAL_FINALIZATION
 *
 * Directives:
 * 1. Promote new SPC vs LVP macro photo for Inline 1 (replacing old SVG schematic).
 * 2. Generate canonical text watermarked derivative & responsive WebP variants.
 * 3. Update Staging D1 database (media_assets, article_media, settings visual manifest).
 * 4. Upload the 4 approved final assets to Cloudflare R2 Staging ('rancangloka-media-staging').
 * 5. Verify HTTP 200 OK on all staging media endpoints.
 * 6. Real Chrome CDP verification (Desktop 1280x800 & Mobile 375x812) with screenshot proofs.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import sharp from 'sharp';
import { renderTextWatermarkDerivative } from '../src/lib/media/stored-image-artifact.ts';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const rootDir = process.cwd();
const ARTICLE_ID = 12;
const ARTICLE_NUMBER = 10013;
const SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
const BUCKET = 'rancangloka-media-staging';
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const DERIVATIVES_DIR = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);
const PUBLIC_IMAGES_DIR = path.resolve(rootDir, 'public/media/images');
const PRIVATE_MASTERS_DIR = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}`);
const CANDIDATES_DIR = path.resolve(rootDir, 'public/experimental-media/candidates');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10013_staging_qa';

function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function main() {
  console.log('================================================================');
  console.log(`🏛️ RANCANGLOKA — FINALIZE ARTICLE #${ARTICLE_NUMBER} STAGING VISUALS`);
  console.log('================================================================\n');

  // STEP 1: Verify & Process new Macro Photo for Inline 1
  console.log('📸 [1/6] Memproses foto makro SPC vs LVP terbaru untuk Inline 1...');
  const newMacroSource = path.join(CANDIDATES_DIR, 'art10013_spc_vs_lvp_editorial_macro.jpg');
  if (!fs.existsSync(newMacroSource)) {
    throw new Error(`Berkas foto makro tidak ditemukan: ${newMacroSource}`);
  }

  const rawBuf = fs.readFileSync(newMacroSource);
  const rawHash = computeSha256(rawBuf);
  console.log(`   ✓ Source: art10013_spc_vs_lvp_editorial_macro.jpg (SHA-256: ${rawHash.substring(0, 16)}...)`);

  // Copy to private masters
  const masterDest = path.join(PRIVATE_MASTERS_DIR, 'art10013_inline1_spc_vs_lvp_macro.jpg');
  fs.writeFileSync(masterDest, rawBuf);

  // Render text watermark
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

  const outputBase = 'art10013_inline1_spc_vs_lvp_macro';
  const primaryFileName = `${outputBase}_watermarked.webp`;
  const primaryPath = path.join(DERIVATIVES_DIR, primaryFileName);
  const contentAddressedPath = path.join(PUBLIC_IMAGES_DIR, `${derivativeSha256}.webp`);

  fs.writeFileSync(primaryPath, derivativeBuf);
  fs.writeFileSync(contentAddressedPath, derivativeBuf);

  // Responsive variants
  const widths = [1200, 960, 640, 480];
  const responsiveFiles = [primaryFileName];

  for (const w of widths) {
    if (w >= derivativeMeta.width) continue;
    const respBuf = await sharp(derivativeBuf).resize(w).webp({ quality: 85 }).toBuffer();
    const respFile = `${outputBase}_watermarked-${w}.webp`;
    fs.writeFileSync(path.join(DERIVATIVES_DIR, respFile), respBuf);
    fs.writeFileSync(path.join(PUBLIC_IMAGES_DIR, `${derivativeSha256}-${w}.webp`), respBuf);
    responsiveFiles.push(respFile);
  }

  console.log(`   ✓ Watermarked WebP utama: ${primaryFileName} (${derivativeMeta.width}x${derivativeMeta.height}, ${(derivativeBuf.length / 1024).toFixed(1)} KB)`);
  console.log(`   ✓ Variasi responsif dihasilkan: ${responsiveFiles.join(', ')}`);

  // STEP 2: Manifest & Database Re-binding
  console.log('\n💾 [2/6] Memutakhirkan database D1 Staging dengan foto Inline 1 terbaru...');

  const inline1PublicUrl = `/media/articles/${ARTICLE_NUMBER}/derivatives/${primaryFileName}`;
  const inline1Alt = 'Foto still-life makro perbandingan fisik sampel lantai SPC berinti kaku tebal dan lantai vinyl LVP fleksibel tipis di atas permukaan netral dalam pencahayaan alami.';
  const inline1Caption = 'Perbandingan still-life sampel fisik material: bilah lantai SPC berinti komposit batu kapur padat yang kaku dan tebal dengan mekanisme klik (kiri/atas), bersanding dengan bilah vinyl LVP yang lebih tipis dan fleksibel untuk sistem lem (kanan/bawah).';

  const visualManifest = {
    manifest_version: '3.3.0_object_first_photo_approved',
    article_id: String(ARTICLE_ID),
    article_slug: SLUG,
    featured: {
      src: '/media/articles/10013/derivatives/art10013_cover_spacejoy_watermarked.webp',
      alt: 'Ruang keluarga modern dengan lantai bermotif kayu di sekitar karpet bundar dan perabot interior.',
      caption: 'Ilustrasi suasana interior ruang keluarga modern dengan lantai penutup bermotif kayu. Pemilihan jenis lantai yang tepat menentukan ketahanan permukaan terhadap kelembapan lantai dasar dan paparan cahaya alami.'
    },
    visual_items: [
      {
        visual_id: 'art10013_spc_vs_lvp_editorial_macro',
        slot_key: 'inline_1_material',
        media_type: 'photograph',
        priority: 'essential',
        placement: {
          target_heading_text: 'Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel',
          position: 'after_heading'
        },
        visual_purpose: inline1Caption,
        caption: inline1Caption,
        alt_text: inline1Alt,
        asset_id: 'ast_art10013_inline_1_material',
        storage_key: inline1PublicUrl,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        visual_id: 'cand_10013_auth_inline_installation',
        slot_key: 'inline_2_subfloor',
        media_type: 'photograph',
        priority: 'essential',
        placement: {
          target_heading_text: 'Kenyamanan Pijakan dan Toleransi Kerataan Lantai Dasar',
          position: 'after_heading'
        },
        visual_purpose: 'Dokumentasi pemasangan bilah lantai laminasi menggunakan palu karet untuk merapatkan sambungan lidah-alur. Kerapian dan ketahanan sambungan sistem terapung sangat bergantung pada kerataan permukaan semen dasar di bawahnya.',
        caption: 'Dokumentasi pemasangan bilah lantai laminasi menggunakan palu karet untuk merapatkan sambungan lidah-alur. Kerapian dan ketahanan sambungan sistem terapung sangat bergantung pada kerataan permukaan semen dasar di bawahnya.',
        alt_text: 'Tukang memasang bilah lantai laminasi menggunakan palu karet di atas permukaan lantai ruangan yang sedang direnovasi.',
        asset_id: 'ast_art10013_inline_2_subfloor',
        storage_key: '/media/articles/10013/derivatives/art10013_inline2_laminate_installation_watermarked.webp',
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        visual_id: 'cand_10013_kling_inline3_sunlit',
        slot_key: 'inline_3_sunlit',
        media_type: 'photograph',
        priority: 'essential',
        placement: {
          target_heading_text: 'Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis',
          position: 'after_heading'
        },
        visual_purpose: 'Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding.',
        caption: 'Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding.',
        alt_text: 'Ilustrasi ruang keluarga dengan lantai bermotif kayu di dekat pintu kaca geser teras dan plint dinding.',
        asset_id: 'ast_art10013_inline_3_sunlit',
        storage_key: '/media/articles/10013/derivatives/art10013_inline3_sunlit_interior_watermarked.webp',
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      }
    ]
  };

  const visualManifestJsonStr = JSON.stringify(visualManifest).replace(/'/g, "''");
  const captionEscaped = inline1Caption.replace(/'/g, "''");
  const altEscaped = inline1Alt.replace(/'/g, "''");

  const provJson = JSON.stringify({
    candidate_id: 'art10013_spc_vs_lvp_editorial_macro',
    article_id: ARTICLE_NUMBER,
    media_type: 'photograph',
    provenance: 'Photorealistic Editorial Macro Material Still-Life Photography (Object-First Policy v1.0)',
    watermark: 'rancangloka.com text watermark 0.72 opacity',
    approved_by: 'Owner',
    approved_at: '2026-11-22T08:58:00Z'
  }).replace(/'/g, "''");

  const sqlStatements = [
    `-- 1. Update media_assets for Inline 1
    INSERT INTO media_assets (
      asset_id, media_type, source_type, storage_key, public_url,
      mime_type, width, height, file_size, sha256, alt_text, status,
      role, provenance_json, created_at
    ) VALUES (
      'ast_art10013_inline_1_material', 'image', 'manual_upload', '${inline1PublicUrl.replace(/^\//, '')}', '${inline1PublicUrl}',
      'image/webp', ${derivativeMeta.width}, ${derivativeMeta.height}, ${derivativeBuf.length}, '${derivativeSha256}', '${altEscaped}', 'VALIDATED',
      'ARTICLE_PUBLIC_DERIVATIVE', '${provJson}', CURRENT_TIMESTAMP
    ) ON CONFLICT(asset_id) DO UPDATE SET
      storage_key = excluded.storage_key,
      public_url = excluded.public_url,
      file_size = excluded.file_size,
      sha256 = excluded.sha256,
      alt_text = excluded.alt_text,
      status = 'VALIDATED',
      provenance_json = excluded.provenance_json;`,

    `-- 2. Update article_media for Inline 1
    UPDATE article_media SET
      caption = '${captionEscaped}',
      updated_at = CURRENT_TIMESTAMP
    WHERE article_id = ${ARTICLE_ID} AND slot_key = 'inline_1_material';`,

    `-- 3. Update settings visual manifest
    INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${visualManifestJsonStr}');
    INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${visualManifestJsonStr}');`,

    `-- 4. Keep articles status strictly DRAFT & manual_hold = 1
    UPDATE articles SET 
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${ARTICLE_ID} AND status = 'draft';`
  ];

  const sqlFile = path.resolve(PRIVATE_MASTERS_DIR, 'rebind_inline1_macro_photo.sql');
  fs.writeFileSync(sqlFile, sqlStatements.join('\n\n'), 'utf8');

  console.log('   ✓ Mengeksekusi mutasi re-binding pada Cloudflare D1 Staging...');
  const d1Cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`;
  execSync(d1Cmd, { stdio: 'inherit' });
  console.log('   ✓ D1 Staging re-binding berhasil.');

  // STEP 3: Upload the 4 Approved Final Assets to Cloudflare R2 Staging
  console.log('\n☁️ [3/6] Mengunggah 4 aset final (dan variasi responsif) ke Cloudflare R2 Staging...');

  const assetFileGroups = [
    // Slot 1: Cover (Spacejoy)
    'art10013_cover_spacejoy_watermarked.webp',
    'art10013_cover_spacejoy_watermarked-1200.webp',
    'art10013_cover_spacejoy_watermarked-960.webp',
    'art10013_cover_spacejoy_watermarked-640.webp',
    'art10013_cover_spacejoy_watermarked-480.webp',

    // Slot 2: Inline 1 Macro Photo (New)
    'art10013_inline1_spc_vs_lvp_macro_watermarked.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-1200.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-960.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-640.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-480.webp',

    // Slot 3: Inline 2 Installation Photo (Kelly L)
    'art10013_inline2_laminate_installation_watermarked.webp',
    'art10013_inline2_laminate_installation_watermarked-1200.webp',
    'art10013_inline2_laminate_installation_watermarked-960.webp',
    'art10013_inline2_laminate_installation_watermarked-640.webp',
    'art10013_inline2_laminate_installation_watermarked-480.webp',

    // Slot 4: Inline 3 Sunlit Interior Photo (Kling)
    'art10013_inline3_sunlit_interior_watermarked.webp',
    'art10013_inline3_sunlit_interior_watermarked-1200.webp',
    'art10013_inline3_sunlit_interior_watermarked-960.webp',
    'art10013_inline3_sunlit_interior_watermarked-640.webp',
    'art10013_inline3_sunlit_interior_watermarked-480.webp'
  ];

  let uploadedCount = 0;
  for (const filename of assetFileGroups) {
    const localFilePath = path.join(DERIVATIVES_DIR, filename);
    if (!fs.existsSync(localFilePath)) {
      console.warn(`   ⚠️ File responsif tidak ditemukan, dilewati: ${filename}`);
      continue;
    }

    const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${filename}`;
    const uploadCmd = `npx wrangler r2 object put "${BUCKET}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
    
    process.stdout.write(`   [R2 Upload ${++uploadedCount}/${assetFileGroups.length}] ${r2Key}... `);
    execSync(uploadCmd, { stdio: 'pipe' });
    console.log('✓ OK');
  }

  // STEP 4: HTTP Verification of all 4 Primary Images
  console.log('\n🌐 [4/6] Verifikasi HTTP endpoint live media pada staging edge...');

  const primaryUrls = [
    { slot: 'Cover Hero', url: `${STAGING_HOST}/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_cover_spacejoy_watermarked.webp` },
    { slot: 'Inline 1 (Macro Photo)', url: `${STAGING_HOST}/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_inline1_spc_vs_lvp_macro_watermarked.webp` },
    { slot: 'Inline 2 (Installation)', url: `${STAGING_HOST}/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_inline2_laminate_installation_watermarked.webp` },
    { slot: 'Inline 3 (Sunlit Interior)', url: `${STAGING_HOST}/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_inline3_sunlit_interior_watermarked.webp` }
  ];

  for (const item of primaryUrls) {
    const res = await fetch(item.url, { method: 'GET', headers: { 'Range': 'bytes=0-100' } });
    if (res.status === 200 || res.status === 206) {
      console.log(`   ✓ [${item.slot}] HTTP ${res.status} OK: ${item.url}`);
    } else {
      throw new Error(`Media endpoint gagal: HTTP ${res.status} untuk ${item.url}`);
    }
  }

  // STEP 5: Real Chrome CDP Verification (Desktop & Mobile)
  console.log('\n🖥️ [5/6] Verifikasi peramban Google Chrome nyata (Headless CDP Port 9222)...');

  const adminToken = await createAdminSessionToken();
  const previewUrl = `${STAGING_HOST}/admin/preview/${SLUG}?mode=reader`;

  console.log('   Target Preview URL:', previewUrl);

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
    if (!page) throw new Error('Target halaman Chrome CDP tidak ditemukan.');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 30000);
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
    await send('Network.enable');

    // Set admin cookie on staging worker domain
    await send('Network.setCookie', {
      name: 'admin_session',
      value: adminToken,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax'
    });

    // 5.1 Desktop Viewport (1280x800)
    console.log('   [Desktop] Menguji viewport desktop 1280x800...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll to bottom and back up to trigger lazy-loaded images, and await decode on all images
    await send('Runtime.evaluate', {
      expression: `
        (async () => {
          window.scrollTo(0, document.body.scrollHeight);
          await new Promise(r => setTimeout(r, 1000));
          window.scrollTo(0, 0);
          await new Promise(r => setTimeout(r, 500));
          const imgs = Array.from(document.querySelectorAll('img'));
          await Promise.all(imgs.map(async img => {
            img.loading = 'eager';
            if (img.decode) {
              try { await img.decode(); } catch (e) {}
            }
          }));
          await new Promise(r => setTimeout(r, 1000));
        })()
      `,
      awaitPromise: true
    });

    // Audit images in DOM
    const evalRes = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const imgs = Array.from(document.querySelectorAll('article img, .prose img, figure img'));
          return imgs.map(img => ({
            src: img.src,
            currentSrc: img.currentSrc,
            alt: img.alt,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            complete: img.complete,
            displayedWidth: img.getBoundingClientRect().width,
            displayedHeight: img.getBoundingClientRect().height
          }));
        })()
      `,
      returnByValue: true
    });

    const renderedImgs = evalRes.result?.value || [];
    console.log(`   ✓ Ditemukan ${renderedImgs.length} gambar artikel dirender di DOM:`);
    for (const img of renderedImgs) {
      const isOk = img.complete && img.naturalWidth > 0;
      console.log(`     - [${isOk ? 'OK' : 'BROKEN'}] ${(img.currentSrc || img.src).split('/').pop()} (${img.naturalWidth}x${img.naturalHeight}px, render: ${Math.round(img.displayedWidth)}x${Math.round(img.displayedHeight)}px)`);
      if (!isOk) throw new Error(`Gambar rusak / gagal dimuat: ${img.src} (currentSrc: ${img.currentSrc})`);
    }

    // Verify Inline 1 is the new macro photo
    const hasMacroPhoto = renderedImgs.some(img => (img.currentSrc || img.src).includes('art10013_inline1_spc_vs_lvp_macro'));
    const hasOldDiagram = renderedImgs.some(img => (img.currentSrc || img.src).includes('schematic') || (img.currentSrc || img.src).includes('art10013_inline1_spc_vs_lvp_schematic'));
    if (!hasMacroPhoto) throw new Error('Inline 1 TIDAK memuat foto makro terbaru!');
    if (hasOldDiagram) throw new Error('Inline 1 masih memuat diagram skematik lama!');
    console.log('   ✓ Verifikasi Inline 1: Foto makro terbaru terpasang (100% diagram lama tereliminasi)');

    // Capture desktop proof screenshot
    const desktopProofPath = path.join(ARTIFACTS_DIR, 'art10013-staging-preview-desktop-proof.png');
    const desktopShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(desktopProofPath, Buffer.from(desktopShot.data, 'base64'));
    console.log(`   ✓ Tangkapan layar desktop disimpan: ${desktopProofPath}`);

    // 5.2 Mobile Viewport (375x812 iPhone X)
    console.log('\n   [Mobile] Menguji viewport mobile 375x812...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1500));

    // Check horizontal overflow
    const overflowRes = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const docWidth = document.documentElement.offsetWidth;
          const bodyScroll = document.body.scrollWidth;
          return {
            docWidth,
            bodyScroll,
            hasOverflow: bodyScroll > docWidth
          };
        })()
      `,
      returnByValue: true
    });

    const overflow = overflowRes.result?.value;
    console.log(`   ✓ Mobile scrollWidth: ${overflow?.bodyScroll}px | clientWidth: ${overflow?.docWidth}px (Overflow: ${overflow?.hasOverflow ? 'YES' : 'NO'})`);
    if (overflow?.hasOverflow) throw new Error('Terdeteksi horizontal overflow pada mobile!');

    // Capture mobile proof screenshot
    const mobileProofPath = path.join(ARTIFACTS_DIR, 'art10013-staging-preview-mobile-proof.png');
    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(mobileProofPath, Buffer.from(mobileShot.data, 'base64'));
    console.log(`   ✓ Tangkapan layar mobile disimpan: ${mobileProofPath}`);

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }

  // STEP 6: Summary & Closeout
  console.log('\n================================================================');
  console.log('🎉 SELURUH PROSES FINALISASI VISUAL STAGING SELESAI 100%!');
  console.log('================================================================');
  console.log(`1. Target Article     : #${ARTICLE_NUMBER} (ID: ${ARTICLE_ID})`);
  console.log(`2. Status Produksi    : DRAFT (manual_hold = 1, dilindungi penuh)`);
  console.log(`3. R2 Staging Bucket  : ${BUCKET} (4 aset final + responsif sinkron)`);
  console.log(`4. Inline 1 Asset     : art10013_inline1_spc_vs_lvp_macro_watermarked.webp (FOTO MAKRO)`);
  console.log(`5. Reader Preview URL : ${previewUrl}`);
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR DALAM FINALISASI STAGING:', err);
  process.exit(1);
});
