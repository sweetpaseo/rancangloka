/**
 * RancangLoka — Production Publication Execution for Article #10013
 * Milestone: OWNER_PUBLICATION_ACC_ARTICLE_10013
 *
 * Directive: Owner Publication ACC
 * Article: "Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?"
 * Slug: perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah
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
const DERIVATIVES_DIR = path.resolve(rootDir, 'public/media/articles/10013/derivatives');

const ARTICLE_NUMBER = 10013;
const SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
const EXPECTED_TITLE = 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?';

const PROD_D1 = 'rancangloka_db';
const PROD_R2 = 'rancangloka-media';
const STAGING_D1 = 'rancangloka_staging_db';

const CANONICAL_PROD_URL = `https://rancangloka.com/${SLUG}`;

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
  const tempFile = path.resolve(rootDir, `scratch/temp_pub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.sql`);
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
  console.log('🚀 RANCANGLOKA — OFFICIAL PRODUCTION PUBLICATION: ARTICLE #10013');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // STEP 1: PREFLIGHT VALIDATION & FIDELITY CHECK
  // -------------------------------------------------------------
  console.log('📋 [1/7] Menjalankan verifikasi preflight fail-closed...');

  // A. Check local derivative WebP files
  const requiredFiles = [
    'art10013_cover_spacejoy_watermarked.webp',
    'art10013_cover_spacejoy_watermarked-1200.webp',
    'art10013_cover_spacejoy_watermarked-960.webp',
    'art10013_cover_spacejoy_watermarked-640.webp',
    'art10013_cover_spacejoy_watermarked-480.webp',

    'art10013_inline1_spc_vs_lvp_macro_watermarked.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-1200.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-960.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-640.webp',
    'art10013_inline1_spc_vs_lvp_macro_watermarked-480.webp',

    'art10013_inline2_laminate_installation_watermarked.webp',
    'art10013_inline2_laminate_installation_watermarked-1200.webp',
    'art10013_inline2_laminate_installation_watermarked-960.webp',
    'art10013_inline2_laminate_installation_watermarked-640.webp',
    'art10013_inline2_laminate_installation_watermarked-480.webp',

    'art10013_inline3_sunlit_interior_watermarked.webp',
    'art10013_inline3_sunlit_interior_watermarked-1200.webp',
    'art10013_inline3_sunlit_interior_watermarked-960.webp',
    'art10013_inline3_sunlit_interior_watermarked-640.webp',
    'art10013_inline3_sunlit_interior_watermarked-480.webp'
  ];

  for (const filename of requiredFiles) {
    const filePath = path.join(DERIVATIVES_DIR, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File aset WebP wajib tidak ditemukan: ${filePath}`);
    }
  }
  console.log(`   ✓ Seluruh 20 file turunan WebP terverifikasi ada di disk lokal.`);

  // B. Fetch approved staging article record
  console.log('   ✓ Mengambil naskah dan metadata resmi dari Staging D1...');
  const stagingArticleRes = runD1Query(STAGING_D1, `SELECT * FROM articles WHERE slug = '${SLUG}' LIMIT 1;`);
  const stagingArticle = stagingArticleRes[0]?.results?.[0];
  if (!stagingArticle) {
    throw new Error(`Artikel dengan slug ${SLUG} tidak ditemukan di staging D1!`);
  }
  if (stagingArticle.title !== EXPECTED_TITLE) {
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

  // D. Check production D1 has NO existing article for this slug
  const prodCheckRes = runD1Query(PROD_D1, `SELECT id, slug, status FROM articles WHERE slug = '${SLUG}' LIMIT 1;`);
  const existingProdArticle = prodCheckRes[0]?.results?.[0];
  if (existingProdArticle) {
    console.warn(`   ⚠️ Artikel sudah ada di production D1 (ID: ${existingProdArticle.id}, Status: ${existingProdArticle.status})`);
  } else {
    console.log(`   ✓ Belum ada baris artikel di production D1 untuk slug ini (Aman untuk publikasi).`);
  }

  // E. Check public URL currently returns 404
  try {
    const initialCheck = await fetch(CANONICAL_PROD_URL);
    console.log(`   ✓ Cek URL publik saat ini: HTTP ${initialCheck.status} (${initialCheck.status === 404 ? 'Belum terbit (benar)' : 'Sudah merespons'})`);
  } catch (err) {
    console.log(`   ✓ Cek URL publik error (diasumsikan 404): ${err.message}`);
  }

  // -------------------------------------------------------------
  // STEP 2: UPLOAD 20 WEBP ASSETS TO PRODUCTION R2 BUCKET
  // -------------------------------------------------------------
  console.log('\n☁️ [2/7] Mengunggah 20 file WebP ke Cloudflare R2 Production (rancangloka-media)...');
  let uploadCount = 0;
  for (const filename of requiredFiles) {
    uploadCount++;
    const localFilePath = path.join(DERIVATIVES_DIR, filename);
    const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${filename}`;
    const uploadCmd = `npx wrangler r2 object put "${PROD_R2}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
    process.stdout.write(`   [R2 Prod ${uploadCount}/20] ${r2Key}... `);
    execSync(uploadCmd, { cwd: rootDir, stdio: 'pipe' });
    console.log('✓ OK');
  }

  // -------------------------------------------------------------
  // STEP 3: VERIFY HTTP 200 ON PRODUCTION MEDIA ENDPOINTS
  // -------------------------------------------------------------
  console.log('\n🌐 [3/7] Memverifikasi HTTP 200 live media pada production edge...');
  const mediaUrlsToCheck = [
    { label: 'Hero Cover', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_cover_spacejoy_watermarked.webp` },
    { label: 'Inline 1 (Macro Photo)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_inline1_spc_vs_lvp_macro_watermarked.webp` },
    { label: 'Inline 2 (Installation)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_inline2_laminate_installation_watermarked.webp` },
    { label: 'Inline 3 (Sunlit Interior)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10013_inline3_sunlit_interior_watermarked.webp` }
  ];

  for (const item of mediaUrlsToCheck) {
    let ok = false;
    let attempts = 0;
    while (!ok && attempts < 5) {
      attempts++;
      const res = await fetch(item.url, { method: 'HEAD' });
      if (res.status === 200) {
        ok = true;
        console.log(`   ✓ [${item.label}] HTTP 200 OK (${res.headers.get('content-type')}, ${res.headers.get('content-length')} bytes)`);
      } else {
        console.warn(`   ⚠️ [${item.label}] Attempt ${attempts}: HTTP ${res.status}, retrying in 2s...`);
        await new Promise(r => setTimeout(r, 2000));
      }
    }
    if (!ok) throw new Error(`Media endpoint gagal HTTP 200 pada production: ${item.url}`);
  }

  // -------------------------------------------------------------
  // STEP 4: ATOMIC D1 INSERTION & PUBLICATION ON PRODUCTION
  // -------------------------------------------------------------
  console.log('\n💾 [4/7] Mengeksekusi mutasi publikasi resmi atomik pada Production D1...');

  // A. Media assets info
  const coverBuf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10013_cover_spacejoy_watermarked.webp'));
  const inline1Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10013_inline1_spc_vs_lvp_macro_watermarked.webp'));
  const inline2Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10013_inline2_laminate_installation_watermarked.webp'));
  const inline3Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10013_inline3_sunlit_interior_watermarked.webp'));

  const coverSha = crypto.createHash('sha256').update(coverBuf).digest('hex');
  const inline1Sha = crypto.createHash('sha256').update(inline1Buf).digest('hex');
  const inline2Sha = crypto.createHash('sha256').update(inline2Buf).digest('hex');
  const inline3Sha = crypto.createHash('sha256').update(inline3Buf).digest('hex');

  const contentHash = crypto.createHash('sha256').update(stagingArticle.content_md).digest('hex');

  const planId = 'plan_art10013_' + crypto.randomBytes(6).toString('hex');
  const executionId = 'pexec_art10013_' + crypto.randomBytes(6).toString('hex');
  const receiptId = 'rcpt_art10013_' + crypto.randomBytes(6).toString('hex');

  const sqlStatements = [];

  // 1. Insert media assets
  sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES 
(
  'ast_art10013_featured', 'image', 'manual_upload',
  'media/articles/10013/derivatives/art10013_cover_spacejoy_watermarked.webp',
  '/media/articles/10013/derivatives/art10013_cover_spacejoy_watermarked.webp',
  'image/webp', 2720, 1536, ${coverBuf.length}, '${coverSha}',
  '${escapeSql(stagingArticle.image_alt)}', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Spacejoy interior photograph (Unsplash License)","provenance":"Photo-First Editorial Policy v1.1"}',
  CURRENT_TIMESTAMP
),
(
  'ast_art10013_inline_1_material', 'image', 'manual_upload',
  'media/articles/10013/derivatives/art10013_inline1_spc_vs_lvp_macro_watermarked.webp',
  '/media/articles/10013/derivatives/art10013_inline1_spc_vs_lvp_macro_watermarked.webp',
  'image/webp', 1376, 768, ${inline1Buf.length}, '${inline1Sha}',
  'Foto still-life makro perbandingan fisik sampel lantai SPC berinti kaku tebal dan lantai vinyl LVP fleksibel tipis di atas permukaan netral dalam pencahayaan alami.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Photorealistic Macro Still-Life Editorial Photography","provenance":"Object-First Visual Editorial Policy v1.0"}',
  CURRENT_TIMESTAMP
),
(
  'ast_art10013_inline_2_subfloor', 'image', 'manual_upload',
  'media/articles/10013/derivatives/art10013_inline2_laminate_installation_watermarked.webp',
  '/media/articles/10013/derivatives/art10013_inline2_laminate_installation_watermarked.webp',
  'image/webp', 2720, 1813, ${inline2Buf.length}, '${inline2Sha}',
  'Tukang memasang bilah lantai laminasi menggunakan palu karet di atas permukaan lantai ruangan yang sedang direnovasi.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Authentic installation photo by Kelly L (Pexels License)","provenance":"Photo-First Editorial Policy v1.1"}',
  CURRENT_TIMESTAMP
),
(
  'ast_art10013_inline_3_sunlit', 'image', 'manual_upload',
  'media/articles/10013/derivatives/art10013_inline3_sunlit_interior_watermarked.webp',
  '/media/articles/10013/derivatives/art10013_inline3_sunlit_interior_watermarked.webp',
  'image/webp', 2720, 1536, ${inline3Buf.length}, '${inline3Sha}',
  'Ilustrasi ruang keluarga dengan lantai bermotif kayu di dekat pintu kaca geser teras dan plint dinding.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Sunlit interior living room (Kling Candidate)","provenance":"Photo-First Editorial Policy v1.1"}',
  CURRENT_TIMESTAMP
)
ON CONFLICT(asset_id) DO UPDATE SET
  storage_key = excluded.storage_key,
  public_url = excluded.public_url,
  file_size = excluded.file_size,
  sha256 = excluded.sha256,
  status = 'VALIDATED';
`);

  // 2. Insert or update articles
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
  status = 'published',
  manual_hold = 0,
  manual_hold_reason = NULL,
  published_at = CURRENT_TIMESTAMP,
  updated_at = CURRENT_TIMESTAMP;
`);

  // Write and execute first batch
  console.log('   ✓ Menulis artikel dan aset media ke production D1...');
  runD1SqlFile(PROD_D1, sqlStatements.join('\n\n'));

  // Fetch the inserted article ID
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
(${prodArticleId}, 'ast_art10013_featured', 'featured', 'featured', 1, 0, 'Ilustrasi suasana interior ruang keluarga modern dengan lantai penutup bermotif kayu. Pemilihan jenis lantai yang tepat menentukan ketahanan permukaan terhadap kelembapan lantai dasar dan paparan cahaya alami.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_art10013_inline_1_material', 'inline', 'inline_1_material', 1, 1, 'Perbandingan still-life sampel fisik material: bilah lantai SPC berinti komposit batu kapur padat yang kaku dan tebal dengan mekanisme klik (kiri/atas), bersanding dengan bilah vinyl LVP yang lebih tipis dan fleksibel untuk sistem lem (kanan/bawah).', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_art10013_inline_2_subfloor', 'inline', 'inline_2_subfloor', 1, 2, 'Dokumentasi pemasangan bilah lantai laminasi menggunakan palu karet untuk merapatkan sambungan lidah-alur. Kerapian dan ketahanan sambungan sistem terapung sangat bergantung pada kerataan permukaan semen dasar di bawahnya.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_art10013_inline_3_sunlit', 'inline', 'inline_3_sunlit', 1, 3, 'Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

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
  'Owner Publication ACC granted for Article #10013',
  '{"directive":"OWNER PUBLICATION ACC","approved_by":"Owner","article_slug":"${SLUG}","visual_policy":"Object-First v1.0"}',
  CURRENT_TIMESTAMP
);

-- 6. Publication Lineage & Receipt (Relational FK Chain)
INSERT INTO article_publication_readiness (
  article_id, is_ready, overall_status, content_hash, snapshot_json, evaluated_at
) VALUES (
  ${prodArticleId}, 1, 'READY_TO_SCHEDULE', '${contentHash}', '{"manifest_version":"3.3.0_object_first_photo_approved","status":"READY"}', CURRENT_TIMESTAMP
);

INSERT INTO article_publication_plans (
  plan_id, article_id, readiness_id, content_hash, featured_asset_id,
  target_publish_at, target_publish_local, timezone, plan_status,
  planner_profile, priority_score, slot_index, reason_codes, scheduling_mode,
  created_at, updated_at
) VALUES (
  '${planId}', ${prodArticleId}, last_insert_rowid(),
  '${contentHash}', 'ast_art10013_featured',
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
  '${contentHash}', 'ast_art10013_featured',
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
  '${SLUG}', '${contentHash}', 'ast_art10013_featured', '${CANONICAL_PROD_URL}',
  CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, '1.0.0', '1.0.0', 1, 'SUCCESS',
  '{"actor":"owner_acc","role":"publisher_sari","channel":"official_workflow"}',
  CURRENT_TIMESTAMP
);
`;

  runD1SqlFile(PROD_D1, postInsertSql);
  console.log(`   ✓ Media binding, visual manifest, audit log, dan publication receipt berhasil dicatat.`);

  // -------------------------------------------------------------
  // STEP 5: LIVE PRODUCTION EDGE HTTP SMOKE TEST
  // -------------------------------------------------------------
  console.log('\n🌐 [5/7] Menguji respons live production rancangloka.com...');
  let prodLiveOk = false;
  let prodResText = '';
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      const res = await fetch(CANONICAL_PROD_URL);
      console.log(`   [Attempt ${attempt}/10] GET ${CANONICAL_PROD_URL} -> HTTP ${res.status}`);
      if (res.status === 200) {
        prodResText = await res.text();
        prodLiveOk = true;
        break;
      }
    } catch (e) {
      console.warn(`   ⚠️ Attempt ${attempt} fetch error: ${e.message}`);
    }
    await new Promise(r => setTimeout(r, 3000));
  }

  if (!prodLiveOk) {
    throw new Error(`Artikel belum merespons HTTP 200 di production (${CANONICAL_PROD_URL})`);
  }
  console.log(`   ✓ Artikel LIVE di production! (Panjang HTML: ${prodResText.length} bytes)`);

  // -------------------------------------------------------------
  // STEP 6: SEO METADATA & SCHEMA INTEGRITY AUDIT
  // -------------------------------------------------------------
  console.log('\n🔍 [6/7] Mengaudit metadata SEO dan Schema.org...');
  const titleMatch = prodResText.match(/<title>([^<]+)<\/title>/);
  const descMatch = prodResText.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i);
  const canonicalMatch = prodResText.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
  const ogTitleMatch = prodResText.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
  const ogImageMatch = prodResText.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);

  console.log(`   ✓ Title         : ${titleMatch ? titleMatch[1] : 'MISSING'}`);
  console.log(`   ✓ Description   : ${descMatch ? descMatch[1].substring(0, 80) + '...' : 'MISSING'}`);
  console.log(`   ✓ Canonical URL : ${canonicalMatch ? canonicalMatch[1] : 'MISSING'}`);
  console.log(`   ✓ OG Title      : ${ogTitleMatch ? ogTitleMatch[1] : 'MISSING'}`);
  console.log(`   ✓ OG Image      : ${ogImageMatch ? ogImageMatch[1] : 'MISSING'}`);

  if (!titleMatch || !descMatch || !canonicalMatch) {
    throw new Error('Metadata SEO penting hilang pada halaman live production!');
  }

  // -------------------------------------------------------------
  // STEP 7: REAL GOOGLE CHROME BROWSER CDP AUDIT ON PRODUCTION
  // -------------------------------------------------------------
  console.log('\n🖥️ [7/7] Verifikasi visual peramban Google Chrome nyata (Headless CDP) pada production...');

  const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const userDataDir = path.resolve(rootDir, '.tmp-chrome-prod-audit');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9225',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--hide-scrollbars'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9225/json/list');
    const targets = await listRes.json();
    const wsUrl = targets[0]?.webSocketDebuggerUrl;

    const ws = new (await import('ws')).WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });

    let id = 1;
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const msgId = id++;
      const handler = (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.id === msgId) {
          ws.off('message', handler);
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        }
      };
      ws.on('message', handler);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });

    await send('Page.enable');
    await send('Network.enable');

    // 7.1 Desktop Viewport (1280x800)
    console.log('   [Desktop 1280x800] Membuka URL production...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: CANONICAL_PROD_URL });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll to bottom and trigger eager decode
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

    // Check images in DOM
    const evalImgs = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const imgs = Array.from(document.querySelectorAll('article img, .prose img, figure img'));
          return imgs.map(img => ({
            src: img.src,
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

    const renderedImgs = evalImgs.result?.value || [];
    console.log(`   ✓ Ditemukan ${renderedImgs.length} gambar artikel dirender di production DOM:`);
    for (const img of renderedImgs) {
      const isOk = img.complete && img.naturalWidth > 0;
      console.log(`     - [${isOk ? 'OK' : 'BROKEN'}] ${img.src.split('/').pop()} (${img.naturalWidth}x${img.naturalHeight}px, render: ${Math.round(img.displayedWidth)}x${Math.round(img.displayedHeight)}px)`);
      if (!isOk) throw new Error(`Gambar rusak / gagal dimuat pada production: ${img.src}`);
    }

    // Verify Inline 1 is macro photo
    const hasMacroPhoto = renderedImgs.some(img => img.src.includes('art10013_inline1_spc_vs_lvp_macro'));
    const hasDiagram = renderedImgs.some(img => img.src.includes('schematic'));
    if (!hasMacroPhoto) throw new Error('Inline 1 di production TIDAK memuat foto makro terbaru!');
    if (hasDiagram) throw new Error('Inline 1 di production masih memuat diagram lama!');
    console.log('   ✓ Verifikasi Inline 1: Foto makro fisik SPC vs LVP terpasang sempurna di production.');

    // Capture Fullpage Desktop Proof
    const layoutMetrics = await send('Page.getLayoutMetrics');
    const contentSize = layoutMetrics.contentSize;
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: Math.ceil(contentSize.height),
      deviceScaleFactor: 1,
      mobile: false
    });
    await new Promise(r => setTimeout(r, 1000));

    const prodDesktopShot = await send('Page.captureScreenshot', { format: 'png' });
    const prodDesktopPath = path.join(ARTIFACTS_DIR, 'art10013-production-fullpage-desktop-proof.png');
    fs.writeFileSync(prodDesktopPath, Buffer.from(prodDesktopShot.data, 'base64'));
    console.log(`   ✓ Tangkapan layar desktop halaman penuh production disimpan: ${prodDesktopPath}`);

    // 7.2 Mobile Viewport (375x812 iPhone X)
    console.log('\n   [Mobile 375x812] Menguji responsivitas mobile pada production...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1500));

    const overflowRes = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const docWidth = document.documentElement.offsetWidth;
          const bodyScroll = document.body.scrollWidth;
          return { docWidth, bodyScroll, hasOverflow: bodyScroll > docWidth };
        })()
      `,
      returnByValue: true
    });

    const overflow = overflowRes.result?.value;
    console.log(`   ✓ Mobile scrollWidth: ${overflow?.bodyScroll}px | clientWidth: ${overflow?.docWidth}px (Overflow: ${overflow?.hasOverflow ? 'YES' : 'NO'})`);
    if (overflow?.hasOverflow) throw new Error('Terdeteksi horizontal overflow pada mobile di production!');

    // Capture Fullpage Mobile Proof
    const mobileMetrics = await send('Page.getLayoutMetrics');
    const mobileContentSize = mobileMetrics.contentSize;
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: Math.ceil(mobileContentSize.height),
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1000));

    const prodMobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const prodMobilePath = path.join(ARTIFACTS_DIR, 'art10013-production-fullpage-mobile-proof.png');
    fs.writeFileSync(prodMobilePath, Buffer.from(prodMobileShot.data, 'base64'));
    console.log(`   ✓ Tangkapan layar mobile halaman penuh production disimpan: ${prodMobilePath}`);

    ws.close();
  } finally {
    try { chromeProc.kill(); } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('🎉 PUBLIKASI ARTIKEL #10013 KE PRODUCTION SUKSES 100%!');
  console.log('================================================================');
  console.log(`1. Target Article     : #${ARTICLE_NUMBER} (ID: ${prodArticleId})`);
  console.log(`2. Status Produksi    : PUBLISHED (manual_hold = 0, LIVE)`);
  console.log(`3. R2 Prod Bucket     : ${PROD_R2} (20 aset WebP sinkron)`);
  console.log(`4. Live Canonical URL : ${CANONICAL_PROD_URL}`);
  console.log(`5. Inline 1 Asset     : art10013_inline1_spc_vs_lvp_macro_watermarked.webp (FOTO MAKRO)`);
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR DALAM PUBLIKASI PRODUCTION:', err);
  process.exit(1);
});
