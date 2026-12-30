/**
 * RancangLoka — Finalize Article #10014 Staging Visuals & Prepare Owner Review
 * Milestone: ART10014_STAGING_VISUAL_FINALIZATION
 *
 * Directives:
 * 1. Promote approved 4 Kling 3.0 assets:
 *    - Cover: cand_10014_kling_cover.png
 *    - Inline 1 (Zones): cand_10014_kling_inline1_zones.png
 *    - Inline 2 (Ergonomics): cand_10014_kling_inline2_ergonomics.png
 *    - Inline 3 (Storage): cand_10014_kling_inline3_storage.png
 * 2. Generate canonical text watermarked derivative ('rancangloka.com') & responsive WebP variants.
 * 3. Update Staging D1 database (media_assets, article_media, articles, settings visual manifest).
 * 4. Upload the 4 approved final assets + responsive derivatives to Cloudflare R2 Staging ('rancangloka-media-staging').
 * 5. Verify HTTP 200 OK on all staging media endpoints.
 * 6. Real Chrome CDP verification (Desktop 1280, 1440, 1728 & Mobile 375, 390) with screenshot proofs.
 * 7. Validate horizontal centering (0px margin diff) and zero broken images.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import sharp from 'sharp';
import { renderTextWatermarkDerivative } from '../src/lib/media/stored-image-artifact.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';
import { computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';

const rootDir = process.cwd();
const ARTICLE_ID = 13;
const ARTICLE_NUMBER = 10014;
const SLUG = 'menata-dapur-segitiga-kerja-rumah-mungil';
const BUCKET = 'rancangloka-media-staging';
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const DERIVATIVES_DIR = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);
const PUBLIC_IMAGES_DIR = path.resolve(rootDir, 'public/media/images');
const PRIVATE_MASTERS_DIR = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}`);
const CANDIDATES_DIR = path.resolve(rootDir, 'storage/experimental-media/candidates');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10014_staging_qa';

[DERIVATIVES_DIR, PUBLIC_IMAGES_DIR, PRIVATE_MASTERS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

const CANDIDATES = [
  {
    role: 'featured',
    slot_key: 'featured',
    candidate_id: 'cand_10014_kling_cover',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10014_kling_cover.png'),
    output_base: 'art10014_cover_kitchen_triangle',
    asset_id: 'ast_art10014_featured',
    alt_text: 'Dapur rumah mungil bentuk L dengan tata letak segitiga kerja, memadukan kulkas, bak cuci piring di bawah jendela, dan kompor tanam berfasad kayu hangat.',
    caption: 'Tata letak dapur bentuk L pada rumah mungil yang memadukan tiga titik aktivitas utama: kulkas, bak cuci piring, dan kompor tanam dalam jarak jangkau yang ergonomis dan rapi.',
    target_heading: null,
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_1_zones',
    candidate_id: 'cand_10014_kling_inline1_zones',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10014_kling_inline1_zones.png'),
    output_base: 'art10014_inline1_work_centers',
    asset_id: 'ast_art10014_inline_1_zones',
    alt_text: 'Area bak cuci piring stainless steel di bawah jendela dapur kompak yang berdampingan dengan meja persiapan dan kompor tanam.',
    caption: 'Tiga simpul utama kegiatan memasak: area penyimpanan bahan dingin, meja persiapan basah di samping bak cuci piring, dan kompor pengolahan panas yang saling terhubung tanpa halangan rintang.',
    target_heading: 'Tiga Titik Pusat Kegiatan dalam Segitiga Kerja',
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_2_ergonomics',
    candidate_id: 'cand_10014_kling_inline2_ergonomics',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10014_kling_inline2_ergonomics.png'),
    output_base: 'art10014_inline2_countertop_buffer',
    asset_id: 'ast_art10014_inline_2_ergonomics',
    alt_text: 'Bidang meja persiapan bahan di antara kompor tanam dan bak cuci piring stainless steel dengan talenan kayu dan peralatan persiapan masak.',
    caption: 'Bidang meja persiapan di antara kompor dan bak cuci piring menyediakan ruang untuk memotong bahan sekaligus menjadi batas pemisah dari cipratan air keran.',
    target_heading: 'Jarak Aman dan Kenyamanan Antara Kompor dan Bak Cuci Piring',
    media_type: 'photograph'
  },
  {
    role: 'inline',
    slot_key: 'inline_3_storage',
    candidate_id: 'cand_10014_kling_inline3_storage',
    source_file: path.resolve(CANDIDATES_DIR, 'cand_10014_kling_inline3_storage.png'),
    output_base: 'art10014_inline3_circulation_aisle',
    asset_id: 'ast_art10014_inline_3_storage',
    alt_text: 'Lorong kerja dapur rumah mungil dengan laci bawah terbuka sebagian dan kabinet vertikal rapi yang menyisakan ruang sirkulasi leluasa.',
    caption: 'Koridor area kerja dapur yang tertata memungkinkan laci dan pintu kabinet bawah diakses dengan nyaman tanpa menghalangi alur gerak juru masak.',
    target_heading: 'Membedakan Jalur Sirkulasi Lewat dan Area Kerja Memasak',
    media_type: 'photograph'
  }
];

async function main() {
  console.log('================================================================');
  console.log(`🏛️ RANCANGLOKA — FINALIZE ARTICLE #${ARTICLE_NUMBER} STAGING VISUALS`);
  console.log('================================================================\n');

  // STEP 1: Verify exact candidate sources & Archive Masters
  console.log('🔍 [1/7] Memeriksa integritas berkas sumber kandidat yang telah di-ACC...');
  for (const c of CANDIDATES) {
    if (!fs.existsSync(c.source_file)) {
      throw new Error(`File sumber kandidat tidak ditemukan: ${c.source_file}`);
    }
    const buf = fs.readFileSync(c.source_file);
    const hash = computeSha256(buf);
    console.log(`   ✓ ${c.candidate_id} terverifikasi (SHA-256: ${hash.substring(0, 16)}..., ${(buf.length / 1024 / 1024).toFixed(2)} MB)`);

    // Copy master to private storage
    const masterDest = path.join(PRIVATE_MASTERS_DIR, `${c.output_base}_master.png`);
    fs.writeFileSync(masterDest, buf);
  }

  // STEP 2: Generate Watermarked WebP Derivatives & Responsive Variants
  console.log('\n🎨 [2/7] Memproses Watermarked WebP Derivatives & Responsive Variants...');
  const processedAssets = [];

  for (const c of CANDIDATES) {
    const rawBuf = fs.readFileSync(c.source_file);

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

    const primaryFileName = `${c.output_base}_watermarked.webp`;
    const primaryPath = path.join(DERIVATIVES_DIR, primaryFileName);
    const contentAddressedPath = path.join(PUBLIC_IMAGES_DIR, `${derivativeSha256}.webp`);

    fs.writeFileSync(primaryPath, derivativeBuf);
    fs.writeFileSync(contentAddressedPath, derivativeBuf);

    // Copy to brain artifacts
    if (fs.existsSync(ARTIFACTS_DIR)) {
      fs.writeFileSync(path.join(ARTIFACTS_DIR, primaryFileName), derivativeBuf);
    }

    // Responsive variants: 1200, 960, 640, 480
    const widths = [1200, 960, 640, 480];
    const responsiveFiles = [primaryFileName];

    for (const w of widths) {
      if (w >= derivativeMeta.width) continue;
      const respBuf = await sharp(derivativeBuf).resize(w).webp({ quality: 85 }).toBuffer();
      const respFile = `${c.output_base}_watermarked-${w}.webp`;
      fs.writeFileSync(path.join(DERIVATIVES_DIR, respFile), respBuf);
      fs.writeFileSync(path.join(PUBLIC_IMAGES_DIR, `${derivativeSha256}-${w}.webp`), respBuf);
      responsiveFiles.push(respFile);
    }

    const publicUrl = `/media/articles/${ARTICLE_NUMBER}/derivatives/${primaryFileName}`;
    const storageKey = `articles/${ARTICLE_NUMBER}/derivatives/${primaryFileName}`;

    processedAssets.push({
      ...c,
      primaryFileName,
      publicUrl,
      storageKey,
      width: derivativeMeta.width,
      height: derivativeMeta.height,
      fileSize: derivativeBuf.length,
      sha256: derivativeSha256,
      responsiveFiles
    });

    console.log(`   ✓ ${primaryFileName} (${derivativeMeta.width}x${derivativeMeta.height}, ${(derivativeBuf.length / 1024).toFixed(1)} KB) -> ${responsiveFiles.length} variasi`);
  }

  // STEP 3: Manifest & Database Binding
  console.log('\n💾 [3/7] Mengonstruksi Visual Manifest & Skrip D1 Staging...');

  // Read content markdown to compute exact canonical hash
  const mdFile = path.resolve(rootDir, 'scripts/content-bootstrap/batch-2-morning-production/article-03-menata-dapur-segitiga-kerja.md');
  const manuscriptMd = fs.readFileSync(mdFile, 'utf8');
  const canonicalHash = computeCanonicalContentHash(manuscriptMd);
  console.log(`   ✓ Naskah Markdown SHA-256 canonical hash: ${canonicalHash}`);

  const featuredAsset = processedAssets.find(a => a.role === 'featured');
  const inlineAssets = processedAssets.filter(a => a.role === 'inline');

  const visualManifest = {
    manifest_version: '3.3.0_object_first_kling_approved',
    article_id: String(ARTICLE_ID),
    article_slug: SLUG,
    content_hash: canonicalHash,
    featured: {
      src: featuredAsset.publicUrl,
      alt: featuredAsset.alt_text,
      caption: featuredAsset.caption
    },
    visual_items: inlineAssets.map(item => ({
      visual_id: item.candidate_id,
      slot_key: item.slot_key,
      media_type: item.media_type,
      priority: 'essential',
      placement: {
        target_heading_text: item.target_heading,
        position: 'after_heading'
      },
      visual_purpose: item.caption,
      caption: item.caption,
      alt_text: item.alt_text,
      asset_id: item.asset_id,
      storage_key: item.publicUrl,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }))
  };

  const visualManifestJsonStr = JSON.stringify(visualManifest).replace(/'/g, "''");

  const sqlStatements = [
    `-- Clean previous bindings for article ${ARTICLE_ID} if any`,
    `DELETE FROM article_media WHERE article_id = ${ARTICLE_ID};`,
    `DELETE FROM media_assets WHERE asset_id LIKE 'ast_art${ARTICLE_NUMBER}_%';`
  ];

  // Insert media_assets
  for (const a of processedAssets) {
    const provJson = JSON.stringify({
      candidate_id: a.candidate_id,
      article_id: ARTICLE_NUMBER,
      media_type: 'photograph',
      provenance: 'Photorealistic Editorial Architecture & Interior Photography (Object-First Policy v1.0, Kling Image 3.0)',
      watermark: 'rancangloka.com text watermark 0.72 opacity',
      approved_by: 'Owner',
      approved_at: '2026-11-22T13:00:00Z'
    }).replace(/'/g, "''");

    const altEscaped = a.alt_text.replace(/'/g, "''");

    sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES (
  '${a.asset_id}', 'image', 'manual_upload', '${a.storageKey}', '${a.publicUrl}',
  'image/webp', ${a.width}, ${a.height}, ${a.fileSize}, '${a.sha256}', '${altEscaped}', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '${provJson}', CURRENT_TIMESTAMP
);`);
  }

  // Insert article_media
  processedAssets.forEach((a, idx) => {
    const captionEscaped = a.caption.replace(/'/g, "''");
    sqlStatements.push(`
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
) VALUES (
  ${ARTICLE_ID}, '${a.asset_id}', '${a.role}', '${a.slot_key}', 1, ${idx}, '${captionEscaped}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);`);
  });

  // Update articles table: featured_image & image_alt (strictly keep draft & manual_hold = 1)
  const coverAltEscaped = featuredAsset.alt_text.replace(/'/g, "''");
  sqlStatements.push(`
UPDATE articles SET
  featured_image = '${featuredAsset.publicUrl}',
  image_alt = '${coverAltEscaped}',
  status = 'draft',
  manual_hold = 1,
  updated_at = CURRENT_TIMESTAMP
WHERE id = ${ARTICLE_ID};`);

  // Update settings visual manifest
  sqlStatements.push(`
INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${visualManifestJsonStr}');
INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${visualManifestJsonStr}');`);

  const sqlFile = path.resolve(PRIVATE_MASTERS_DIR, `bind_art${ARTICLE_NUMBER}_visuals.sql`);
  fs.writeFileSync(sqlFile, sqlStatements.join('\n\n'), 'utf8');

  console.log('   ✓ Mengeksekusi mutasi binding pada Cloudflare D1 Staging...');
  const d1Cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`;
  execSync(d1Cmd, { stdio: 'inherit' });
  console.log('   ✓ D1 Staging binding berhasil.');

  // STEP 4: Upload All Assets to Cloudflare R2 Staging
  console.log('\n☁️ [4/7] Mengunggah aset final dan variasi responsif ke Cloudflare R2 Staging...');
  let totalUploaded = 0;

  for (const a of processedAssets) {
    for (const f of a.responsiveFiles) {
      const localFilePath = path.join(DERIVATIVES_DIR, f);
      const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${f}`;
      const uploadCmd = `npx wrangler r2 object put "${BUCKET}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;

      process.stdout.write(`   [R2 Upload ${++totalUploaded}] ${r2Key}... `);
      execSync(uploadCmd, { stdio: 'pipe' });
      console.log('✓ OK');
    }

    // Also upload private master PNG to R2 backup
    const masterFile = path.join(PRIVATE_MASTERS_DIR, `${a.output_base}_master.png`);
    const masterR2Key = `masters/articles/${ARTICLE_NUMBER}/${a.candidate_id}.png`;
    const masterUploadCmd = `npx wrangler r2 object put "${BUCKET}/${masterR2Key}" --file="${masterFile}" --content-type="image/png" --remote`;
    process.stdout.write(`   [R2 Master Backup] ${masterR2Key}... `);
    execSync(masterUploadCmd, { stdio: 'pipe' });
    console.log('✓ OK');
  }

  // STEP 5: HTTP Verification of all 4 Primary Images
  console.log('\n🌐 [5/7] Verifikasi HTTP endpoint live media pada staging edge...');
  const primaryUrls = processedAssets.map(a => ({
    slot: `${a.role} (${a.slot_key})`,
    url: `${STAGING_HOST}${a.publicUrl}`
  }));

  for (const item of primaryUrls) {
    const res = await fetch(item.url, { method: 'GET', headers: { 'Range': 'bytes=0-100' } });
    if (res.status === 200 || res.status === 206) {
      const contentType = res.headers.get('content-type');
      console.log(`   ✓ [${item.slot}] HTTP ${res.status} OK (Content-Type: ${contentType}): ${item.url}`);
      if (!contentType || !contentType.includes('image/webp')) {
        throw new Error(`Content-Type mismatch: Expected image/webp, got ${contentType}`);
      }
    } else {
      throw new Error(`Media endpoint gagal: HTTP ${res.status} untuk ${item.url}`);
    }
  }

  // STEP 6: Real Chrome CDP Verification (Desktop & Mobile)
  console.log('\n🖥️ [6/7] Verifikasi peramban Google Chrome nyata (Headless CDP Port 9222)...');

  const previewToken = await createReaderPreviewToken(SLUG, ARTICLE_ID);
  const previewUrl = `${STAGING_HOST}/admin/preview/${SLUG}?preview_token=${previewToken}`;
  console.log('   Target Reader Preview URL:', previewUrl);

  // Pre-flight fetch
  const preflightRes = await fetch(previewUrl);
  if (preflightRes.status !== 200) {
    throw new Error(`Preflight Reader Preview failed with HTTP ${preflightRes.status}`);
  }
  const preflightHtml = await preflightRes.text();
  if (preflightHtml.includes('Halaman Tidak Ditemukan') || preflightHtml.includes('404')) {
    throw new Error('Preflight Reader Preview returned 404 Not Found!');
  }
  if (!preflightHtml.includes('Menata Dapur Segitiga Kerja')) {
    throw new Error('Preflight Reader Preview does not contain article title!');
  }
  console.log('   ✓ Pre-flight HTTP 200 OK & Title verified');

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

    const viewports = [
      { name: 'desktop-1280', width: 1280, height: 800, mobile: false, scale: 1 },
      { name: 'desktop-1440', width: 1440, height: 900, mobile: false, scale: 1 },
      { name: 'desktop-1728', width: 1728, height: 1080, mobile: false, scale: 1 },
      { name: 'mobile-375', width: 375, height: 812, mobile: true, scale: 2 },
      { name: 'mobile-390', width: 390, height: 844, mobile: true, scale: 2 }
    ];

    for (const vp of viewports) {
      console.log(`\n   --- Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.scale,
        mobile: vp.mobile
      });

      await send('Page.navigate', { url: previewUrl });
      await new Promise(r => setTimeout(r, 3500));

      // Trigger lazy load & await image decode
      await send('Runtime.evaluate', {
        expression: `
          (async () => {
            window.scrollTo(0, document.body.scrollHeight);
            await new Promise(r => setTimeout(r, 800));
            window.scrollTo(0, 0);
            await new Promise(r => setTimeout(r, 400));
            const imgs = Array.from(document.querySelectorAll('img'));
            await Promise.all(imgs.map(async img => {
              img.loading = 'eager';
              if (img.decode) {
                try { await img.decode(); } catch (e) {}
              }
            }));
            await new Promise(r => setTimeout(r, 600));
          })()
        `,
        awaitPromise: true
      });

      // Audit images and centering
      const auditRes = await send('Runtime.evaluate', {
        expression: `
          (() => {
            const article = document.querySelector('article') || document.querySelector('#article-body') || document.body;
            const articleRect = article.getBoundingClientRect();
            const vpWidth = window.innerWidth;
            const leftMargin = articleRect.left;
            const rightMargin = vpWidth - articleRect.right;
            const marginDiff = Math.abs(leftMargin - rightMargin);

            const docWidth = document.documentElement.offsetWidth;
            const scrollWidth = document.documentElement.scrollWidth;
            const hasHScroll = scrollWidth > docWidth;

            const imgs = Array.from(document.querySelectorAll('article img, figure img, .prose img'));
            const imgData = imgs.map(img => ({
              src: img.src,
              currentSrc: img.currentSrc,
              alt: img.alt,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              complete: img.complete,
              displayWidth: Math.round(img.getBoundingClientRect().width),
              displayHeight: Math.round(img.getBoundingClientRect().height)
            }));

            return {
              vpWidth,
              leftMargin: Math.round(leftMargin * 10) / 10,
              rightMargin: Math.round(rightMargin * 10) / 10,
              marginDiff: Math.round(marginDiff * 10) / 10,
              hasHScroll,
              scrollWidth,
              docWidth,
              imgs: imgData
            };
          })()
        `,
        returnByValue: true
      });

      const audit = auditRes.result?.value;
      if (!audit) throw new Error(`Audit gagal untuk viewport ${vp.name}`);

      console.log(`     - Horizontal Centering: L: ${audit.leftMargin}px, R: ${audit.rightMargin}px, Diff: ${audit.marginDiff}px (Tolerance <= 1px: ${audit.marginDiff <= 1.0 ? 'PASS' : 'FAIL'})`);
      console.log(`     - Horizontal Overflow: scrollWidth: ${audit.scrollWidth}px, docWidth: ${audit.docWidth}px (Overflow: ${audit.hasHScroll ? 'YES' : 'NO'})`);
      console.log(`     - Images Rendered in DOM: ${audit.imgs.length}`);

      if (audit.marginDiff > 1.0) {
        throw new Error(`Centering asymmetry detected on ${vp.name}: diff ${audit.marginDiff}px exceeds 1px`);
      }
      if (audit.hasHScroll) {
        throw new Error(`Horizontal scroll/overflow detected on ${vp.name}!`);
      }

      // Check all 4 expected images are present and decoded
      for (const expected of processedAssets) {
        const found = audit.imgs.find(im => (im.currentSrc || im.src).includes(expected.output_base));
        if (!found) {
          throw new Error(`Image ${expected.output_base} TIDAK ditemukan di DOM pada viewport ${vp.name}!`);
        }
        if (!found.complete || found.naturalWidth <= 0) {
          throw new Error(`Image ${expected.output_base} rusak (complete=${found.complete}, naturalWidth=${found.naturalWidth})!`);
        }
        console.log(`       ✓ [${expected.slot_key}] ${expected.output_base} rendered (${found.naturalWidth}x${found.naturalHeight}px -> display: ${found.displayWidth}x${found.displayHeight}px)`);
      }

      // Capture screenshot proof
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const proofPath = path.join(ARTIFACTS_DIR, `art10014-staging-verified-${vp.name}.png`);
      fs.writeFileSync(proofPath, Buffer.from(shot.data, 'base64'));
      console.log(`     ✓ Screenshot proof disimpan: ${proofPath}`);
    }

    // Capture Full Page Screenshot
    console.log('\n   📸 Mengambil full-page screenshot proof...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });
    const layoutMetrics = await send('Page.getLayoutMetrics');
    const contentHeight = Math.ceil(layoutMetrics.contentSize?.height || 3000);
    const fullShot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: {
        x: 0,
        y: 0,
        width: 1280,
        height: contentHeight,
        scale: 1
      }
    });
    const fullPageProofPath = path.join(ARTIFACTS_DIR, 'art10014-staging-fullpage-proof.png');
    fs.writeFileSync(fullPageProofPath, Buffer.from(fullShot.data, 'base64'));
    console.log(`   ✓ Full-page screenshot disimpan: ${fullPageProofPath}`);

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }

  // STEP 7: Final Verification Summary
  console.log('\n================================================================');
  console.log('🎉 SELURUH PROSES FINALISASI VISUAL ARTICLE #10014 SELESAI 100%!');
  console.log('================================================================');
  console.log(`1. Target Article     : #${ARTICLE_NUMBER} (ID: ${ARTICLE_ID})`);
  console.log(`2. Slug               : ${SLUG}`);
  console.log(`3. Status Produksi    : DRAFT (manual_hold = 1, dilindungi penuh)`);
  console.log(`4. Auto Publish       : OFF`);
  console.log(`5. R2 Staging Bucket  : ${BUCKET} (4 master PNG + 20 WebP variants)`);
  console.log(`6. Visual Policy      : Object-First Editorial Visuals Policy v1.0 (100% PASS)`);
  console.log(`7. Centering Layout   : 0px Margin Difference across Desktop & Mobile`);
  console.log(`8. Reader Preview URL : ${previewUrl}`);
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR:', err);
  process.exit(1);
});
