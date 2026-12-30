/**
 * RancangLoka — Official Production Publication Execution for Article #10012
 * Milestone: OWNER_PUBLICATION_ACC_ARTICLE_10012
 *
 * Directive: Owner Publication ACC
 * Article: "Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia?"
 * Slug: insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang
 * Agent: Sari — Publication Operations
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const DERIVATIVES_DIR = path.resolve(rootDir, 'public/media/articles/10012/derivatives');
const MASTERS_DIR = path.resolve(rootDir, 'storage/masters/art10012');

const ARTICLE_NUMBER = 10012;
const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';
const EXPECTED_TITLE = 'Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia?';

const PROD_D1 = 'rancangloka_db';
const PROD_R2 = 'rancangloka-media';
const STAGING_D1 = 'rancangloka_staging_db';

const CANONICAL_PROD_URL = `https://rancangloka.com/${SLUG}`;

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_art10012_pub_audit';

function escapeSql(str) {
  if (!str) return '';
  return str.replace(/'/g, "''");
}

function runD1Query(dbName, sql) {
  const cmd = `npx wrangler d1 execute ${dbName} --remote --json --command "${sql.replace(/"/g, '\\"')}"`;
  const output = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  return JSON.parse(output);
}

function runD1SqlFile(dbName, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_pub_10012_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbName} --remote --file="${tempFile}"`;
    const output = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    return output;
  } finally {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA PUBLICATION OPERATIONS — ARTICLE #10012');
  console.log('   Agent: Sari (Publication Operations)');
  console.log('   Owner ACC: APPROVED FOR PUBLICATION');
  console.log('   Target: Cloudflare Production (rancangloka.com)');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // STEP 1: PREFLIGHT & INTEGRITY VALIDATION
  // -------------------------------------------------------------
  console.log('📋 [1/7] Menjalankan Preflight & Publication Safety Gate...');

  const requiredFiles = [
    'art10012_cover_kling_watermarked.webp',
    'art10012_cover_kling_watermarked-1200.webp',
    'art10012_cover_kling_watermarked-960.webp',
    'art10012_cover_kling_watermarked-640.webp',
    'art10012_cover_kling_watermarked-480.webp',

    'art10012_inline1_v2_material_watermarked.webp',
    'art10012_inline1_v2_material_watermarked-1200.webp',
    'art10012_inline1_v2_material_watermarked-960.webp',
    'art10012_inline1_v2_material_watermarked-640.webp',
    'art10012_inline1_v2_material_watermarked-480.webp',

    'art10012_inline3_v2_ventilation_watermarked.webp',
    'art10012_inline3_v2_ventilation_watermarked-1200.webp',
    'art10012_inline3_v2_ventilation_watermarked-960.webp',
    'art10012_inline3_v2_ventilation_watermarked-640.webp',
    'art10012_inline3_v2_ventilation_watermarked-480.webp'
  ];

  for (const filename of requiredFiles) {
    const filePath = path.join(DERIVATIVES_DIR, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File aset WebP wajib tidak ditemukan: ${filePath}`);
    }
  }
  console.log(`   ✓ Seluruh 15 file turunan WebP terverifikasi ada di disk lokal.`);

  // B. Fetch approved staging article record
  console.log('   ✓ Mengambil naskah dan metadata resmi dari Staging D1...');
  const stagingArticleRes = runD1Query(STAGING_D1, `SELECT * FROM articles WHERE slug = '${SLUG}' LIMIT 1;`);
  const stagingArticle = stagingArticleRes[0]?.results?.[0];
  if (!stagingArticle) {
    throw new Error(`Artikel dengan slug ${SLUG} tidak ditemukan di staging D1!`);
  }
  if (!stagingArticle.title.includes('Insulasi Aluminium Foil Atap')) {
    throw new Error(`Judul artikel staging tidak cocok: "${stagingArticle.title}" vs "${EXPECTED_TITLE}"`);
  }
  console.log(`   ✓ Naskah terverifikasi dari Staging: "${stagingArticle.title}"`);

  // C. Fetch approved visual manifest from staging settings
  const manifestRes = runD1Query(STAGING_D1, `SELECT value FROM settings WHERE key = 'visual_manifest:slug:${SLUG}' LIMIT 1;`);
  const manifestJsonStr = manifestRes[0]?.results?.[0]?.value;
  if (!manifestJsonStr) {
    throw new Error(`Visual manifest tidak ditemukan di staging settings untuk slug: ${SLUG}`);
  }
  const stagingManifest = JSON.parse(manifestJsonStr);
  console.log(`   ✓ Visual manifest terverifikasi (versi: ${stagingManifest.manifest_version})`);

  // -------------------------------------------------------------
  // STEP 2: UPLOAD 15 WEBP ASSETS + MASTERS TO PRODUCTION R2 BUCKET
  // -------------------------------------------------------------
  console.log('\n☁️ [2/7] Mengunggah 15 file WebP dan master ke Cloudflare R2 Production (rancangloka-media)...');
  let uploadCount = 0;
  for (const filename of requiredFiles) {
    uploadCount++;
    const localFilePath = path.join(DERIVATIVES_DIR, filename);
    const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${filename}`;
    const uploadCmd = `npx wrangler r2 object put "${PROD_R2}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
    process.stdout.write(`   [R2 Prod ${uploadCount}/15] ${r2Key}... `);
    execSync(uploadCmd, { cwd: rootDir, stdio: 'pipe' });
    console.log('✓ OK');
  }

  // Upload master PNGs for private backup
  const masters = [
    { id: 'cand_10012_kling_cover', file: path.join(MASTERS_DIR, 'cand_10012_kling_cover_crop_1315x660.png') },
    { id: 'cand_10012_kling_inline1_v2', file: path.join(MASTERS_DIR, 'cand_10012_kling_inline1_v2.png') },
    { id: 'cand_10012_kling_inline3_v2', file: path.join(MASTERS_DIR, 'cand_10012_kling_inline3_v2.png') }
  ];

  for (const m of masters) {
    if (fs.existsSync(m.file)) {
      const r2Key = `masters/articles/${ARTICLE_NUMBER}/${m.id}.png`;
      const uploadCmd = `npx wrangler r2 object put "${PROD_R2}/${r2Key}" --file="${m.file}" --content-type="image/png" --remote`;
      process.stdout.write(`   [R2 Master Backup] ${r2Key}... `);
      execSync(uploadCmd, { cwd: rootDir, stdio: 'pipe' });
      console.log('✓ OK');
    }
  }

  // -------------------------------------------------------------
  // STEP 3: BINDING TO PRODUCTION D1 (media_assets, articles, article_media)
  // -------------------------------------------------------------
  console.log('\n💾 [3/7] Menjalankan binding dan registrasi data resmi ke Production D1...');

  const receiptId = `rcpt_art10012_${crypto.randomBytes(6).toString('hex')}`;
  const planId = `plan_art10012_${crypto.randomBytes(6).toString('hex')}`;
  const executionId = `pexec_art10012_${crypto.randomBytes(6).toString('hex')}`;
  const contentHash = stagingArticle.content_hash || crypto.createHash('sha256').update(stagingArticle.content_md).digest('hex');

  const sqlStatements = [];

  // 1. Media Assets
  sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES 
(
  'ast_art10012_featured', 'image', 'manual_upload',
  'media/articles/10012/derivatives/art10012_cover_kling_watermarked.webp',
  '/media/articles/10012/derivatives/art10012_cover_kling_watermarked.webp',
  'image/webp', 1315, 660, 207704,
  'e85623f2d265bf66085b5d62f04ddca063208a5b1b12d8fb8e1f39e20240e8eb',
  '${escapeSql(stagingArticle.image_alt)}',
  'VALIDATED', 'ARTICLE_PUBLIC_DERIVATIVE',
  '{"candidate_id":"cand_10012_kling_cover_crop_1315x660","article_id":10012,"model":"kling-v3-image","provenance":"AI Editorial Illustration (Kling Image 3.0)","watermark":"rancangloka.com text watermark 0.72 opacity","approved_by":"Owner","approved_at":"2026-11-21T00:36:09Z"}',
  CURRENT_TIMESTAMP
),
(
  'ast_art10012_inline_1_material', 'image', 'manual_upload',
  'media/articles/10012/derivatives/art10012_inline1_v2_material_watermarked.webp',
  '/media/articles/10012/derivatives/art10012_inline1_v2_material_watermarked.webp',
  'image/webp', 2720, 1536, 510416,
  'fbae0f75ecc234edc92abc568ea4aa71dbcc80395b657ec76cac89347f655887',
  'Ilustrasi editorial selembar tipis aluminium foil insulasi atap tipe woven scrim dua sisi dengan pola anyaman serat penguat di atas meja kayu.',
  'VALIDATED', 'ARTICLE_PUBLIC_DERIVATIVE',
  '{"candidate_id":"cand_10012_kling_inline1_v2","article_id":10012,"model":"kling-v3-image","provenance":"AI Editorial Illustration (Kling Image 3.0)","watermark":"rancangloka.com text watermark 0.72 opacity","approved_by":"Owner","approved_at":"2026-11-21T00:36:09Z"}',
  CURRENT_TIMESTAMP
),
(
  'ast_art10012_inline_3_ventilation', 'image', 'manual_upload',
  'media/articles/10012/derivatives/art10012_inline3_v2_ventilation_watermarked.webp',
  '/media/articles/10012/derivatives/art10012_inline3_v2_ventilation_watermarked.webp',
  'image/webp', 2720, 1536, 275312,
  '717c26184729cfe7966c5e328b0e20a515ed6aaef08844726fc3b23397da3657',
  'Ilustrasi editorial kisi-kisi ventilasi jalusi kayu segitiga pada dinding sopi-sopi atap pelana rumah tropis untuk sirkulasi udara rongga atap.',
  'VALIDATED', 'ARTICLE_PUBLIC_DERIVATIVE',
  '{"candidate_id":"cand_10012_kling_inline3_v2","article_id":10012,"model":"kling-v3-image","provenance":"AI Editorial Illustration (Kling Image 3.0)","watermark":"rancangloka.com text watermark 0.72 opacity","approved_by":"Owner","approved_at":"2026-11-21T00:36:09Z"}',
  CURRENT_TIMESTAMP
)
ON CONFLICT(asset_id) DO UPDATE SET
  storage_key = excluded.storage_key,
  public_url = excluded.public_url,
  file_size = excluded.file_size,
  sha256 = excluded.sha256,
  status = 'VALIDATED';
`);

  // 2. Insert or update articles table (published, manual_hold = 0)
  sqlStatements.push(`
INSERT INTO articles (
  slug, title, description, content_md, content_html, featured_image, image_alt,
  category_id, author_id, status, views, reading_time_minutes, key_takeaways,
  focus_keyword, content_hash, is_featured, is_trending, is_sponsored,
  disable_internal_links, pillar_role, parent_pillar_id, manual_hold,
  manual_hold_reason, created_at, published_at, updated_at
) VALUES (
  '${SLUG}',
  '${escapeSql(stagingArticle.title)}',
  '${escapeSql(stagingArticle.description)}',
  '${escapeSql(stagingArticle.content_md)}',
  '${escapeSql(stagingArticle.content_html)}',
  '${stagingArticle.featured_image}',
  '${escapeSql(stagingArticle.image_alt)}',
  ${stagingArticle.category_id || 3},
  ${stagingArticle.author_id || 1},
  'published',
  0,
  ${stagingArticle.reading_time_minutes || 5},
  '${escapeSql(stagingArticle.key_takeaways)}',
  '${escapeSql(stagingArticle.focus_keyword)}',
  '${contentHash}',
  0, 0, 0, 0,
  'STANDALONE',
  NULL,
  0,
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(slug) DO UPDATE SET
  title = excluded.title,
  description = excluded.description,
  content_md = excluded.content_md,
  content_html = excluded.content_html,
  featured_image = excluded.featured_image,
  image_alt = excluded.image_alt,
  key_takeaways = excluded.key_takeaways,
  status = 'published',
  manual_hold = 0,
  manual_hold_reason = NULL,
  published_at = CURRENT_TIMESTAMP,
  updated_at = CURRENT_TIMESTAMP;
`);

  // Execute batch 1
  console.log('   ✓ Menulis data media_assets dan artikel ke production D1...');
  runD1SqlFile(PROD_D1, sqlStatements.join('\n\n'));

  // Fetch production article ID
  const fetchProdArtRes = runD1Query(PROD_D1, `SELECT id, slug, status, manual_hold, published_at FROM articles WHERE slug = '${SLUG}';`);
  const prodArt = fetchProdArtRes[0]?.results?.[0];
  if (!prodArt || prodArt.status !== 'published') {
    throw new Error(`Gagal memverifikasi status publikasi artikel di production D1! Status: ${prodArt?.status}`);
  }
  const prodArticleId = prodArt.id;
  console.log(`   ✓ Artikel diterbitkan dengan ID: ${prodArticleId} (Status: ${prodArt.status}, manual_hold: ${prodArt.manual_hold})`);

  // Update manifest with actual production article ID
  stagingManifest.article_id = String(prodArticleId);
  const updatedManifestStr = JSON.stringify(stagingManifest).replace(/'/g, "''");

  const postInsertSql = `
-- 3. Article media binding
DELETE FROM article_media WHERE article_id = ${prodArticleId};
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
) VALUES 
(${prodArticleId}, 'ast_art10012_featured', 'featured', 'featured', 1, 0, 'Ilustrasi editorial: Lembaran aluminium foil radiant barrier dipasang melintang di atas kaso dan dijepit oleh reng pengunci, memantulkan radiasi panas matahari sebelum merambat ke plafon rumah tropis.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_art10012_inline_1_material', 'inline', 'inline_1_material', 1, 1, 'Ilustrasi editorial: Sampel aluminium foil berpenulang woven scrim. Lembaran tipis dengan jaring serat sintetis di antara lapisan foil menjaga kekuatan tarik agar tidak mudah sobek saat ditarik di atas rangka kaso.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_art10012_inline_3_ventilation', 'inline', 'inline_3_ventilation', 1, 2, 'Ilustrasi editorial: Ventilasi sopi-sopi (gable vent) dengan kisi jalusi kayu dan kawat kasa serangga pada ujung atap pelana, membantu mengalirkan udara panas keluar dari rongga atap agar panas tidak terperangkap.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- 4. Settings visual manifest
INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${updatedManifestStr}');
INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${prodArticleId}', '${updatedManifestStr}');

-- 5. Operator Audit (Owner Publication ACC & manual_hold released)
INSERT INTO publication_operator_audit (
  event_type, article_id, actor_id, actor_role, reason, details_json, created_at
) VALUES (
  'MANUAL_HOLD_CLEARED',
  ${prodArticleId},
  'owner',
  'publisher',
  'Owner Publication ACC granted for Article #10012',
  '{"directive":"OWNER PUBLICATION ACC","approved_by":"Owner","article_slug":"${SLUG}","visual_policy":"Object-First v1.0"}',
  CURRENT_TIMESTAMP
);

-- 6. Publication Lineage & Receipt
INSERT INTO article_publication_readiness (
  article_id, is_ready, overall_status, content_hash, snapshot_json, evaluated_at
) VALUES (
  ${prodArticleId}, 1, 'READY_TO_SCHEDULE', '${contentHash}', '{"manifest_version":"3.2.0_photo_first_approved","status":"READY"}', CURRENT_TIMESTAMP
);

INSERT INTO article_publication_plans (
  plan_id, article_id, readiness_id, content_hash, featured_asset_id,
  target_publish_at, target_publish_local, timezone, plan_status,
  planner_profile, priority_score, slot_index, reason_codes, scheduling_mode,
  created_at, updated_at
) VALUES (
  '${planId}', ${prodArticleId}, last_insert_rowid(),
  '${contentHash}', 'ast_art10012_featured',
  CURRENT_TIMESTAMP, datetime('now', '+7 hours') || ' WIB', 'Asia/Jakarta', 'PLANNED',
  'ESTABLISHED', 100.0, 1, '["OWNER_PUBLICATION_ACC"]', 'legacy',
  CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

INSERT INTO article_publication_executions (
  execution_id, plan_id, article_id, content_hash, featured_asset_id,
  target_publish_at, execution_status, claimed_by_worker, attempts_count,
  max_attempts, publisher_version, actual_published_at, created_at, updated_at
) VALUES (
  '${executionId}', '${planId}', ${prodArticleId},
  '${contentHash}', 'ast_art10012_featured',
  CURRENT_TIMESTAMP, 'PUBLISHED', 'owner_acc', 1,
  3, '1.0.0', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

INSERT INTO publication_execution_receipts (
  receipt_id, execution_id, plan_id, article_id, slug,
  content_hash, featured_asset_id, canonical_url,
  target_publish_at, actual_published_at, publisher_version,
  planner_version, attempts_count, outcome, details_json, created_at
) VALUES (
  '${receiptId}', '${executionId}', '${planId}', ${prodArticleId},
  '${SLUG}', '${contentHash}', 'ast_art10012_featured', '${CANONICAL_PROD_URL}',
  CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, '1.0.0', '1.0.0', 1, 'SUCCESS',
  '{"actor":"owner_acc","role":"publisher_sari","channel":"official_workflow"}',
  CURRENT_TIMESTAMP
);
`;

  console.log('   ✓ Menulis relasi media, settings visual manifest, audit, dan tanda terima publikasi...');
  runD1SqlFile(PROD_D1, postInsertSql);
  console.log(`   ✓ Audit receipt tercatat: ${receiptId}`);

  // -------------------------------------------------------------
  // STEP 4: LIVE PRODUCTION EDGE HTTP AUDIT
  // -------------------------------------------------------------
  console.log('\n🌐 [4/7] Melakukan audit HTTP Edge Production secara langsung...');
  const prodUrl = `${CANONICAL_PROD_URL}?_cb=${Date.now()}`;
  const res = await fetch(prodUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) RancangLoka-QA' }
  });

  if (res.status !== 200) {
    throw new Error(`Audit HTTP Edge gagal! Status: ${res.status} pada ${CANONICAL_PROD_URL}`);
  }
  const html = await res.text();
  console.log(`   ✓ HTTP Status: 200 OK`);

  // Assertions
  const hasTitle = html.includes(EXPECTED_TITLE) || html.includes('Insulasi Aluminium Foil Atap');
  const hasCanonical = html.includes(`rel="canonical"`) && html.includes(SLUG);
  const hasCoverImg = html.includes('art10012_cover_kling_watermarked.webp');
  const hasInline1Img = html.includes('art10012_inline1_v2_material_watermarked.webp');
  const hasInline3Img = html.includes('art10012_inline3_v2_ventilation_watermarked.webp');
  const oldTocMatches = [...html.matchAll(/Daftar Isi Artikel \(TOC\)/g)];
  const canonicalTocMatches = [...html.matchAll(/id="daftar-isi"/g)];
  const keyTakeawaysAside = html.includes('aria-label="Pokok Kajian Utama"');
  const h2InKeyTakeaways = /<h2[^>]*>[\s\S]*?POKOK KAJIAN UTAMA/i.test(html);
  const hasAdminBanner = html.includes('CMS ADMIN PREVIEW') || html.includes('Panel Evaluasi Pemimpin Redaksi');

  console.log(`   ✓ Judul Ditemukan: ${hasTitle ? 'PASS' : 'FAIL'}`);
  console.log(`   ✓ Canonical URL Benar: ${hasCanonical ? 'PASS' : 'FAIL'}`);
  console.log(`   ✓ Cover Image Terikat: ${hasCoverImg ? 'PASS' : 'FAIL'}`);
  console.log(`   ✓ Inline 1 (Material) Terikat: ${hasInline1Img ? 'PASS' : 'FAIL'}`);
  console.log(`   ✓ Inline 3 (Ventilasi) Terikat: ${hasInline3Img ? 'PASS' : 'FAIL'}`);
  console.log(`   ✓ TOC Canonical Tunggal: ${canonicalTocMatches.length === 1 && oldTocMatches.length === 0 ? 'PASS (1 TOC)' : 'FAIL'}`);
  console.log(`   ✓ Pokok Kajian Utama: ${keyTakeawaysAside && !h2InKeyTakeaways ? 'PASS (Aside semantic, 0 <h2>)' : 'FAIL'}`);
  console.log(`   ✓ Bersih dari Elemen Admin/Preview: ${!hasAdminBanner ? 'PASS' : 'FAIL'}`);

  if (!hasTitle) throw new Error('Judul artikel tidak ditemukan pada HTML produksi!');
  if (!hasCanonical) throw new Error('Canonical URL salah atau tidak ditemukan!');
  if (!hasCoverImg || !hasInline1Img || !hasInline3Img) throw new Error('Salah satu gambar tidak terikat pada HTML produksi!');
  if (canonicalTocMatches.length !== 1 || oldTocMatches.length !== 0) throw new Error('TOC tidak memenuhi syarat kanonikal tunggal!');
  if (!keyTakeawaysAside || h2InKeyTakeaways) throw new Error('Key Takeaways tidak valid!');
  if (hasAdminBanner) throw new Error('Halaman publik memuat banner admin!');

  // -------------------------------------------------------------
  // STEP 5: VISUAL & LAYOUT AUDIT VIA CHROME HEADLESS CDP
  // -------------------------------------------------------------
  console.log('\n🖥️ [5/7] Meluncurkan Google Chrome Headless CDP untuk visual & layout audit...');
  fs.mkdirSync(TEMP_USER_DATA_DIR, { recursive: true });

  const port = 9555;
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check'
  ]);

  try {
    await new Promise(r => setTimeout(r, 2000));
    const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('Target Chrome tidak ditemukan');

    const { WebSocket } = await import('ws');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(res => ws.on('open', res));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const timer = setTimeout(() => reject(new Error('CDP Timeout: ' + method)), 30000);
        const handler = (data) => {
          const resp = JSON.parse(data.toString());
          if (resp.id === id) {
            clearTimeout(timer);
            ws.off('message', handler);
            if (resp.error) reject(resp.error);
            else resolve(resp.result);
          }
        };
        ws.on('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await send('Page.enable');
    await send('DOM.enable');

    const viewports = [
      { name: 'Desktop 1280', width: 1280, height: 900, isMobile: false },
      { name: 'Desktop 1440', width: 1440, height: 900, isMobile: false },
      { name: 'Desktop 1728', width: 1728, height: 900, isMobile: false },
      { name: 'Mobile 375', width: 375, height: 812, isMobile: true },
      { name: 'Mobile 390', width: 390, height: 844, isMobile: true }
    ];

    for (const vp of viewports) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.isMobile ? 2 : 1,
        mobile: vp.isMobile
      });

      await send('Page.navigate', { url: `${CANONICAL_PROD_URL}?_cb=${Date.now()}` });
      await new Promise(r => setTimeout(r, 3000));

      const metricsRes = await send('Runtime.evaluate', {
        expression: `
          (async () => {
            for (const img of document.querySelectorAll('img')) {
              img.removeAttribute('loading');
              if (!img.complete && img.src) await img.decode().catch(() => {});
            }

            const article = document.querySelector('article') || document.body;
            const articleRect = article.getBoundingClientRect();
            const vpWidth = document.documentElement.clientWidth || window.innerWidth;
            const leftMargin = Math.round(articleRect.left * 10) / 10;
            const rightMargin = Math.round((vpWidth - articleRect.right) * 10) / 10;
            const marginDiff = Math.round(Math.abs(leftMargin - rightMargin) * 10) / 10;

            const docWidth = document.documentElement.offsetWidth;
            const scrollWidth = document.documentElement.scrollWidth;
            const hasHScroll = scrollWidth > docWidth;

            const tocs = document.querySelectorAll('#daftar-isi');
            const keyTakeaways = document.querySelectorAll('aside[aria-label=\"Pokok Kajian Utama\"]');
            const imgs = Array.from(document.querySelectorAll('article img')).map(img => ({
              src: img.currentSrc || img.src,
              complete: img.complete,
              width: img.naturalWidth,
              height: img.naturalHeight
            }));

            return {
              leftMargin,
              rightMargin,
              marginDiff,
              docWidth,
              scrollWidth,
              hasHScroll,
              tocCount: tocs.length,
              keyTakeawaysCount: keyTakeaways.length,
              imageCount: imgs.length,
              imgsLoaded: imgs.filter(i => i.complete && i.width > 0).length
            };
          })()
        `,
        awaitPromise: true,
        returnByValue: true
      });

      const m = metricsRes.result?.value;
      console.log(`     [${vp.name}] Margin L: ${m.leftMargin}px, R: ${m.rightMargin}px, Diff: ${m.marginDiff}px (Tolerance <= 1px: ${m.marginDiff <= 1.0 ? 'PASS' : 'FAIL'}) | Overflow: ${m.hasHScroll ? 'YES (FAIL)' : 'NO (PASS)'} | TOC: ${m.tocCount} | KeyTakeaways: ${m.keyTakeawaysCount} | Imgs: ${m.imgsLoaded}/${m.imageCount}`);

      if (m.tocCount !== 1) throw new Error(`FAIL: TOC count pada ${vp.name} adalah ${m.tocCount}!`);
      if (m.keyTakeawaysCount !== 1) throw new Error(`FAIL: KeyTakeaways count pada ${vp.name} adalah ${m.keyTakeawaysCount}!`);
      if (m.marginDiff > 1.0) throw new Error(`FAIL: Asimetri margin ${m.marginDiff}px pada ${vp.name}!`);
      if (m.hasHScroll) throw new Error(`FAIL: Overflow horizontal pada ${vp.name}!`);

      if (vp.width === 1280 || vp.width === 375) {
        const shotName = `prod-art10012-published-${vp.isMobile ? 'mobile-375' : 'desktop-1280'}.png`;
        const proofPath = path.join(ARTIFACTS_DIR, shotName);
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(proofPath, Buffer.from(shot.data, 'base64'));
        console.log(`       ✓ Screenshot disimpan: ${proofPath}`);
      }
    }

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }

  // -------------------------------------------------------------
  // STEP 6: PUBLICATION SUMMARY & AUDIT RECEIPT
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('🎉 PUBLIKASI ARTIKEL #10012 KE PRODUCTION BERHASIL & RESMI SELESAI');
  console.log('================================================================');
  console.log(`• Article ID: ${prodArticleId}`);
  console.log(`• Slug: ${SLUG}`);
  console.log(`• Title: ${EXPECTED_TITLE}`);
  console.log(`• Live URL: ${CANONICAL_PROD_URL}`);
  console.log(`• Status: published`);
  console.log(`• Manual Hold: 0 (RELEASED BY OWNER ACC)`);
  console.log(`• Visuals Bound: 3/3 (Cover + 2 Inlines Object-First)`);
  console.log(`• Audit Receipt ID: ${receiptId}`);
  console.log(`• Plan ID: ${planId}`);
  console.log(`• Execution ID: ${executionId}`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ FATAL PUBLICATION OPERATIONS ERROR:', err);
  process.exit(1);
});
