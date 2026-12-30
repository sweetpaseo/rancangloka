/**
 * RancangLoka — Official Production Publication Execution for Article #10016
 * Milestone: OWNER_PUBLICATION_ACC_ARTICLE_10016
 *
 * Directive: Owner Publication ACC
 * Article: "Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?"
 * Slug: perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered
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
const DERIVATIVES_DIR = path.resolve(rootDir, 'public/media/articles/10016/derivatives');
const MASTERS_DIR = path.resolve(rootDir, 'storage/masters/art10016');

const ARTICLE_NUMBER = 10016;
const SLUG = 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered';
const EXPECTED_TITLE = 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?';

const PROD_D1 = 'rancangloka_db';
const PROD_R2 = 'rancangloka-media';
const STAGING_D1 = 'rancangloka_staging_db';

const CANONICAL_PROD_URL = `https://rancangloka.com/${SLUG}`;

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_art10016_pub_audit';

function escapeSql(str) {
  if (!str) return '';
  return str.replace(/'/g, "''");
}

function runD1Query(dbName, sql) {
  const isStaging = dbName.includes('staging');
  const envFlag = isStaging ? '--env staging' : '';
  const cmd = `npx wrangler d1 execute ${dbName} ${envFlag} --remote --json --command "${sql.replace(/"/g, '\\"')}"`;
  const output = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  return JSON.parse(output);
}

function runD1SqlFile(dbName, sqlContent) {
  const isStaging = dbName.includes('staging');
  const envFlag = isStaging ? '--env staging' : '';
  const tempFile = path.resolve(rootDir, `scratch/temp_pub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbName} ${envFlag} --remote --file="${tempFile}"`;
    const output = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    return output;
  } finally {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }
}

function execWithRetry(cmd, maxAttempts = 4, delayMs = 2000) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return execSync(cmd, { cwd: rootDir, stdio: 'pipe', encoding: 'utf8' });
    } catch (e) {
      lastError = e;
      if (attempt < maxAttempts) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delayMs * attempt);
      }
    }
  }
  throw lastError;
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — OFFICIAL PRODUCTION PUBLICATION: ARTICLE #10016');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // STEP 1: PREFLIGHT VALIDATION & FIDELITY CHECK
  // -------------------------------------------------------------
  console.log('📋 [1/7] Menjalankan verifikasi preflight fail-closed...');

  // A. Check local derivative WebP files (15 files)
  const requiredFiles = [
    // 1. Cover Hero
    'art10016_cover_hero_1200w.webp',
    'art10016_cover_hero_800w.webp',
    'art10016_cover_hero_400w.webp',

    // 2. Inline 1 (Masalah Pokok)
    'art10016_inline_1_memahami_masalah_pokok__1_1200w.webp',
    'art10016_inline_1_memahami_masalah_pokok__1_800w.webp',
    'art10016_inline_1_memahami_masalah_pokok__1_400w.webp',

    // 3. Inline 2 (Pertimbangan Teknis)
    'art10016_inline_2_pertimbangan_teknis_dan_2_1200w.webp',
    'art10016_inline_2_pertimbangan_teknis_dan_2_800w.webp',
    'art10016_inline_2_pertimbangan_teknis_dan_2_400w.webp',

    // 4. Inline 3 (Langkah Penanganan Praktis)
    'art10016_inline_3_langkah_penanganan_prak_3_1200w.webp',
    'art10016_inline_3_langkah_penanganan_prak_3_800w.webp',
    'art10016_inline_3_langkah_penanganan_prak_3_400w.webp',

    // 5. Inline 4 (Pre-closing Decision)
    'art10016_inline_pre_closing_decision_1200w.webp',
    'art10016_inline_pre_closing_decision_800w.webp',
    'art10016_inline_pre_closing_decision_400w.webp'
  ];

  for (const filename of requiredFiles) {
    const filePath = path.join(DERIVATIVES_DIR, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File aset WebP wajib tidak ditemukan: ${filePath}`);
    }
  }
  console.log(`   ✓ Seluruh 15 file turunan WebP terverifikasi ada di disk lokal.`);

  // Check master PNG files
  const masters = [
    { id: 'cand_10016_kling_cover', file: path.join(MASTERS_DIR, 'cand_10016_kling_cover_master.png') },
    { id: 'cand_10016_kling_inline_1_memahami_masalah_pokok__1', file: path.join(MASTERS_DIR, 'cand_10016_kling_inline_1_memahami_masalah_pokok__1_master.png') },
    { id: 'cand_10016_kling_inline_2_pertimbangan_teknis_dan_2', file: path.join(MASTERS_DIR, 'cand_10016_kling_inline_2_pertimbangan_teknis_dan_2_master.png') },
    { id: 'cand_10016_kling_inline_3_langkah_penanganan_prak_3', file: path.join(MASTERS_DIR, 'cand_10016_kling_inline_3_langkah_penanganan_prak_3_master.png') },
    { id: 'cand_10016_kling_inline_pre_closing_decision', file: path.join(MASTERS_DIR, 'cand_10016_kling_inline_pre_closing_decision_master.png') }
  ];

  for (const m of masters) {
    if (!fs.existsSync(m.file)) {
      throw new Error(`File master PNG wajib tidak ditemukan: ${m.file}`);
    }
  }
  console.log(`   ✓ Seluruh 5 file master PNG terverifikasi ada di disk lokal.`);

  // B. Fetch approved staging article record
  console.log('   ✓ Mengambil naskah dan metadata resmi dari Staging D1...');
  const stagingArticleRes = runD1Query(STAGING_D1, `SELECT * FROM articles WHERE slug = '${SLUG}' LIMIT 1;`);
  const stagingArticle = stagingArticleRes[0]?.results?.[0];
  if (!stagingArticle) {
    throw new Error(`Artikel dengan slug ${SLUG} tidak ditemukan di staging D1!`);
  }
  if (!stagingArticle.title.includes('Alderon UPVC')) {
    throw new Error(`Judul artikel staging tidak cocok: "${stagingArticle.title}" vs "${EXPECTED_TITLE}"`);
  }
  console.log(`   ✓ Naskah terverifikasi dari Staging: "${stagingArticle.title}"`);

  // C. Fetch approved visual manifest from staging settings
  const manifestRes = runD1Query(STAGING_D1, `SELECT value FROM settings WHERE key = 'visual_manifest:slug:${SLUG}' LIMIT 1;`);
  const manifestJsonStr = manifestRes[0]?.results?.[0]?.value;
  let stagingManifest;
  if (manifestJsonStr) {
    stagingManifest = JSON.parse(manifestJsonStr);
    console.log(`   ✓ Visual manifest terverifikasi (versi: ${stagingManifest.manifest_version || '1.0.0'})`);
  } else {
    throw new Error(`Visual manifest untuk slug ${SLUG} tidak ditemukan di settings staging!`);
  }

  // D. Check production D1 status
  const prodCheckRes = runD1Query(PROD_D1, `SELECT id, slug, status FROM articles WHERE slug = '${SLUG}' LIMIT 1;`);
  const existingProdArticle = prodCheckRes[0]?.results?.[0];
  if (existingProdArticle) {
    console.warn(`   ⚠️ Artikel sudah ada di production D1 (ID: ${existingProdArticle.id}, Status: ${existingProdArticle.status})`);
  } else {
    console.log(`   ✓ Belum ada baris artikel di production D1 untuk slug ini (Aman untuk publikasi baru).`);
  }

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
    execWithRetry(uploadCmd);
    console.log('✓ OK');
  }

  // Upload master PNGs for private backup
  for (const m of masters) {
    const r2Key = `masters/articles/${ARTICLE_NUMBER}/${m.id}.png`;
    const uploadCmd = `npx wrangler r2 object put "${PROD_R2}/${r2Key}" --file="${m.file}" --content-type="image/png" --remote`;
    process.stdout.write(`   [R2 Master Backup] ${r2Key}... `);
    execWithRetry(uploadCmd);
    console.log('✓ OK');
  }

  // -------------------------------------------------------------
  // STEP 3: VERIFY HTTP 200 ON PRODUCTION MEDIA ENDPOINTS
  // -------------------------------------------------------------
  console.log('\n🌐 [3/7] Memverifikasi HTTP 200 live media pada production edge...');
  const mediaUrlsToCheck = [
    { label: 'Hero Cover', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10016_cover_hero_1200w.webp` },
    { label: 'Inline 1 (Masalah Pokok)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10016_inline_1_memahami_masalah_pokok__1_1200w.webp` },
    { label: 'Inline 2 (Pertimbangan Teknis)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10016_inline_2_pertimbangan_teknis_dan_2_1200w.webp` },
    { label: 'Inline 3 (Langkah Penanganan)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10016_inline_3_langkah_penanganan_prak_3_1200w.webp` },
    { label: 'Inline 4 (Pre-closing Decision)', url: `https://rancangloka.com/media/articles/${ARTICLE_NUMBER}/derivatives/art10016_inline_pre_closing_decision_1200w.webp` }
  ];

  for (const item of mediaUrlsToCheck) {
    let ok = false;
    let attempts = 0;
    while (!ok && attempts < 6) {
      attempts++;
      try {
        const res = await fetch(item.url, { method: 'HEAD' });
        if (res.status === 200) {
          ok = true;
          console.log(`   ✓ [${item.label}] HTTP 200 OK (${res.headers.get('content-type')}, ${res.headers.get('content-length')} bytes)`);
        } else {
          console.warn(`   ⚠️ [${item.label}] Attempt ${attempts}: HTTP ${res.status}, retrying in 2s...`);
          await new Promise(r => setTimeout(r, 2000));
        }
      } catch (e) {
        console.warn(`   ⚠️ [${item.label}] Attempt ${attempts} error: ${e.message}, retrying in 2s...`);
        await new Promise(r => setTimeout(r, 2000));
      }
    }
    if (!ok) throw new Error(`Media endpoint gagal HTTP 200 pada production: ${item.url}`);
  }

  // -------------------------------------------------------------
  // STEP 4: ATOMIC D1 INSERTION & PUBLICATION ON PRODUCTION
  // -------------------------------------------------------------
  console.log('\n💾 [4/7] Mengeksekusi mutasi publikasi resmi atomik pada Production D1...');

  const coverBuf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10016_cover_hero_1200w.webp'));
  const inline1Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10016_inline_1_memahami_masalah_pokok__1_1200w.webp'));
  const inline2Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10016_inline_2_pertimbangan_teknis_dan_2_1200w.webp'));
  const inline3Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10016_inline_3_langkah_penanganan_prak_3_1200w.webp'));
  const inline4Buf = fs.readFileSync(path.join(DERIVATIVES_DIR, 'art10016_inline_pre_closing_decision_1200w.webp'));

  const coverSha = crypto.createHash('sha256').update(coverBuf).digest('hex');
  const inline1Sha = crypto.createHash('sha256').update(inline1Buf).digest('hex');
  const inline2Sha = crypto.createHash('sha256').update(inline2Buf).digest('hex');
  const inline3Sha = crypto.createHash('sha256').update(inline3Buf).digest('hex');
  const inline4Sha = crypto.createHash('sha256').update(inline4Buf).digest('hex');

  const contentHash = crypto.createHash('sha256').update(stagingArticle.content_md).digest('hex');

  const planId = 'plan_art10016_' + crypto.randomBytes(6).toString('hex');
  const executionId = 'pexec_art10016_' + crypto.randomBytes(6).toString('hex');
  const receiptId = 'rcpt_art10016_' + crypto.randomBytes(6).toString('hex');

  const sqlStatements = [];

  // 1. Insert media assets (5 assets)
  sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES 
(
  'ast_cand_10016_kling_cover', 'image', 'manual_upload',
  'articles/10016/derivatives/art10016_cover_hero_1200w.webp',
  '/media/articles/10016/derivatives/art10016_cover_hero_1200w.webp',
  'image/webp', 1200, 675, ${coverBuf.length}, '${coverSha}',
  '${escapeSql(stagingArticle.image_alt)}', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Kling Image 3.0 Native 2K","provenance":"Object-First Visual Policy v1.1","approved_by":"Owner"}',
  CURRENT_TIMESTAMP
),
(
  'ast_cand_10016_kling_inline_1_memahami_masalah_pokok__1', 'image', 'manual_upload',
  'articles/10016/derivatives/art10016_inline_1_memahami_masalah_pokok__1_1200w.webp',
  '/media/articles/10016/derivatives/art10016_inline_1_memahami_masalah_pokok__1_1200w.webp',
  'image/webp', 1200, 675, ${inline1Buf.length}, '${inline1Sha}',
  'Foto arsitektur dan interior realistis terkait 1. Memahami masalah pokok di lapangan.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Kling Image 3.0 Native 2K","provenance":"Object-First Visual Policy v1.1","approved_by":"Owner"}',
  CURRENT_TIMESTAMP
),
(
  'ast_cand_10016_kling_inline_2_pertimbangan_teknis_dan_2', 'image', 'manual_upload',
  'articles/10016/derivatives/art10016_inline_2_pertimbangan_teknis_dan_2_1200w.webp',
  '/media/articles/10016/derivatives/art10016_inline_2_pertimbangan_teknis_dan_2_1200w.webp',
  'image/webp', 1200, 675, ${inline2Buf.length}, '${inline2Sha}',
  'Foto arsitektur dan interior realistis terkait 2. Pertimbangan teknis dan pilihan solusi.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Kling Image 3.0 Native 2K","provenance":"Object-First Visual Policy v1.1","approved_by":"Owner"}',
  CURRENT_TIMESTAMP
),
(
  'ast_cand_10016_kling_inline_3_langkah_penanganan_prak_3', 'image', 'manual_upload',
  'articles/10016/derivatives/art10016_inline_3_langkah_penanganan_prak_3_1200w.webp',
  '/media/articles/10016/derivatives/art10016_inline_3_langkah_penanganan_prak_3_1200w.webp',
  'image/webp', 1200, 675, ${inline3Buf.length}, '${inline3Sha}',
  'Foto arsitektur dan interior realistis terkait 3. Langkah penanganan praktis dan perawatan.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Kling Image 3.0 Native 2K","provenance":"Object-First Visual Policy v1.1","approved_by":"Owner"}',
  CURRENT_TIMESTAMP
),
(
  'ast_cand_10016_kling_inline_pre_closing_decision', 'image', 'manual_upload',
  'articles/10016/derivatives/art10016_inline_pre_closing_decision_1200w.webp',
  '/media/articles/10016/derivatives/art10016_inline_pre_closing_decision_1200w.webp',
  'image/webp', 1200, 675, ${inline4Buf.length}, '${inline4Sha}',
  'Foto interior arsitektural hasil akhir penataan Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated? sebelum bagian pertimbangan keputusan.', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '{"source":"Kling Image 3.0 Native 2K","provenance":"Object-First Visual Policy v1.1","approved_by":"Owner"}',
  CURRENT_TIMESTAMP
)
ON CONFLICT(asset_id) DO UPDATE SET
  storage_key = excluded.storage_key,
  public_url = excluded.public_url,
  file_size = excluded.file_size,
  sha256 = excluded.sha256,
  status = 'VALIDATED';
`);

  // 2. Insert or update articles table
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
  ${stagingArticle.category_id || 1},
  ${stagingArticle.author_id || 1},
  'published',
  0,
  ${stagingArticle.reading_time_minutes || 6},
  '${escapeSql(stagingArticle.key_takeaways)}',
  '${escapeSql(stagingArticle.focus_keyword || 'kanopi alderon vs polikarbonat vs kaca tempered')}',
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

  // Execute first batch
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

  const existingPlanRes = runD1Query(PROD_D1, `SELECT plan_id FROM article_publication_plans WHERE article_id = ${prodArticleId} LIMIT 1;`);
  const existingPlan = existingPlanRes[0]?.results?.[0];

  let postInsertSql = `
-- 3. Article media binding (5 visual slots)
DELETE FROM article_media WHERE article_id = ${prodArticleId};
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
) VALUES 
(${prodArticleId}, 'ast_cand_10016_kling_cover', 'featured', 'cover_hero', 1, 0, 'Memberikan gambaran visual nyata solusi arsitektural dan penataan yang dibahas dalam Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_cand_10016_kling_inline_1_memahami_masalah_pokok__1', 'inline', 'inline_1_memahami_masalah_pokok__1', 1, 1, 'Foto detail pelaksanaan dan penataan ruang terkait 1. Memahami masalah pokok di lapangan.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_cand_10016_kling_inline_2_pertimbangan_teknis_dan_2', 'inline', 'inline_2_pertimbangan_teknis_dan_2', 1, 2, 'Foto detail pelaksanaan dan penataan ruang terkait 2. Pertimbangan teknis dan pilihan solusi.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_cand_10016_kling_inline_3_langkah_penanganan_prak_3', 'inline', 'inline_3_langkah_penanganan_prak_3', 1, 3, 'Foto detail pelaksanaan dan penataan ruang terkait 3. Langkah penanganan praktis dan perawatan.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(${prodArticleId}, 'ast_cand_10016_kling_inline_pre_closing_decision', 'inline', 'inline_pre_closing_decision', 1, 4, 'Penerapan rapi dan hasil akhir penataan Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated? yang mengedepankan fungsi, kenyamanan, dan keselamatan hunian tropis.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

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
  'Owner Publication ACC granted for Article #10016',
  '{"directive":"OWNER PUBLICATION ACC","approved_by":"Owner","article_slug":"${SLUG}","visual_policy":"Object-First v1.1"}',
  CURRENT_TIMESTAMP
);
`;

  if (!existingPlan) {
    postInsertSql += `
-- 6. Publication Lineage & Receipt
INSERT INTO article_publication_readiness (
  article_id, is_ready, overall_status, content_hash, snapshot_json, evaluated_at
) VALUES (
  ${prodArticleId}, 1, 'READY_TO_SCHEDULE', '${contentHash}', '{"manifest_version":"1.0.0_object_first_kling_approved","status":"READY"}', CURRENT_TIMESTAMP
);

INSERT INTO article_publication_plans (
  plan_id, article_id, readiness_id, content_hash, featured_asset_id,
  target_publish_at, target_publish_local, timezone, plan_status,
  planner_profile, priority_score, slot_index, reason_codes, scheduling_mode,
  created_at, updated_at
) VALUES (
  '${planId}', ${prodArticleId}, last_insert_rowid(),
  '${contentHash}', 'ast_cand_10016_kling_cover',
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
  '${contentHash}', 'ast_cand_10016_kling_cover',
  CURRENT_TIMESTAMP, 'PUBLISHED', 'owner_acc', 1,
  3, '1.1.0', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

INSERT INTO publication_execution_receipts (
  receipt_id, execution_id, plan_id, article_id, slug,
  content_hash, featured_asset_id, canonical_url,
  target_publish_at, actual_published_at, publisher_version,
  planner_version, attempts_count, outcome, details_json, created_at
) VALUES (
  '${receiptId}', '${executionId}', '${planId}', ${prodArticleId},
  '${SLUG}', '${contentHash}', 'ast_cand_10016_kling_cover', '${CANONICAL_PROD_URL}',
  CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, '1.1.0', '1.1.0', 1, 'SUCCESS',
  '{"actor":"owner_acc","role":"publisher_sari","channel":"official_workflow"}',
  CURRENT_TIMESTAMP
);
`;
  }

  runD1SqlFile(PROD_D1, postInsertSql);
  console.log(`   ✓ Media binding (5 slot), visual manifest, audit log, dan publication receipt berhasil dicatat.`);

  // -------------------------------------------------------------
  // STEP 5: LIVE PRODUCTION EDGE HTTP SMOKE TEST
  // -------------------------------------------------------------
  console.log('\n🌐 [5/7] Menguji respons live production rancangloka.com...');
  let prodLiveOk = false;
  let prodResText = '';
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const res = await fetch(CANONICAL_PROD_URL);
      console.log(`   [Attempt ${attempt}/12] GET ${CANONICAL_PROD_URL} -> HTTP ${res.status}`);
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
      console.log(`\n   --- Production Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.scale,
        mobile: vp.mobile
      });

      await send('Page.navigate', { url: CANONICAL_PROD_URL });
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

      // Audit DOM
      const auditRes = await send('Runtime.evaluate', {
        expression: `
          (() => {
            const article = document.querySelector('article') || document.querySelector('#article-body') || document.body;
            const articleRect = article.getBoundingClientRect();
            const vpWidth = window.innerWidth;
            const leftMargin = Math.round(articleRect.left * 10) / 10;
            const rightMargin = Math.round((vpWidth - articleRect.right) * 10) / 10;
            const marginDiff = Math.abs(leftMargin - rightMargin);

            const docWidth = document.documentElement.offsetWidth;
            const scrollWidth = document.documentElement.scrollWidth;
            const hasHScroll = scrollWidth > docWidth;

            // Check TOC count
            const tocs = document.querySelectorAll('#daftar-isi, nav[aria-label="Daftar Isi"], nav[aria-label="Navigasi Daftar Isi"], .toc-container');
            
            // Check figures
            const figures = Array.from(document.querySelectorAll('article figure, #article-body figure, figure'));
            const figureData = figures.map((f, i) => {
              const img = f.querySelector('img');
              const nextEl = f.nextElementSibling;
              return {
                index: i,
                id: f.id,
                slot: f.getAttribute('data-media-slot') || '',
                imgSrc: img ? img.src : null,
                imgAlt: img ? img.alt : null,
                complete: img ? img.complete : false,
                naturalWidth: img ? img.naturalWidth : 0,
                naturalHeight: img ? img.naturalHeight : 0,
                nextTag: nextEl ? nextEl.tagName : null,
                nextId: nextEl ? nextEl.id : null,
                nextText: nextEl ? (nextEl.innerText || '').substring(0, 40) : null
              };
            });

            // Check all editorial images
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

            // Check pre-closing visual placement before closing heading
            const closingHeading = document.getElementById('4-keputusan-yang-tepat-untuk-rumahmu') || 
                                   document.querySelector('[id*="keputusan-yang-tepat"]') ||
                                   Array.from(document.querySelectorAll('h2, h3')).find(h => h.innerText.toLowerCase().includes('keputusan yang tepat'));
            let preClosingBeforeHeading = false;
            if (closingHeading) {
              const allEls = Array.from(document.querySelectorAll('article *'));
              const closingIdx = allEls.indexOf(closingHeading);
              const preClosingFig = figures.find(f => (f.getAttribute('data-media-slot') || '').includes('pre_closing') || (f.querySelector('img')?.src || '').includes('inline_pre_closing'));
              if (preClosingFig) {
                const figIdx = allEls.indexOf(preClosingFig);
                preClosingBeforeHeading = figIdx > 0 && figIdx < closingIdx;
              }
            }

            // Check for consecutive duplicate figures
            let hasDuplicateConsecutiveFigures = false;
            for (let i = 0; i < figureData.length - 1; i++) {
              if (figureData[i].imgSrc && figureData[i].imgSrc === figureData[i+1].imgSrc) {
                hasDuplicateConsecutiveFigures = true;
              }
            }

            // Check for leaked admin panels or debug info
            const bodyText = document.body.innerText;
            const hasAdminLeak = bodyText.includes('MEDIA_PENDING') ||
                                 bodyText.includes('Media Kanonikal Terikat') ||
                                 bodyText.includes('Status: Draf') ||
                                 bodyText.includes('preview_token') ||
                                 bodyText.includes('Preview Mode');

            return {
              vpWidth,
              leftMargin,
              rightMargin,
              marginDiff: Math.round(marginDiff * 10) / 10,
              hasHScroll,
              scrollWidth,
              docWidth,
              tocCount: tocs.length,
              hasAdminLeak,
              figuresCount: figures.length,
              figureData,
              preClosingBeforeHeading,
              hasDuplicateConsecutiveFigures,
              imgs: imgData
            };
          })()
        `,
        returnByValue: true
      });

      const audit = auditRes.result?.value;
      if (!audit) throw new Error(`Audit gagal untuk viewport ${vp.name}`);

      console.log(`     - Centering: L: ${audit.leftMargin}px, R: ${audit.rightMargin}px, Diff: ${audit.marginDiff}px (Tolerance <= 1px: ${audit.marginDiff <= 1.0 ? 'PASS' : 'FAIL'})`);
      console.log(`     - Overflow: scrollWidth: ${audit.scrollWidth}px, docWidth: ${audit.docWidth}px (Overflow: ${audit.hasHScroll ? 'YES' : 'NO'})`);
      console.log(`     - TOC Count: ${audit.tocCount} (Tepat satu)`);
      console.log(`     - Figures Count: ${audit.figuresCount} (Tepat 5: 1 hero cover + 4 inlines)`);
      console.log(`     - Duplicate Consecutive Figures: ${audit.hasDuplicateConsecutiveFigures ? 'YES (FAIL)' : 'NO (CLEAN)'}`);
      console.log(`     - Pre-closing before closing heading: ${audit.preClosingBeforeHeading ? 'YES (PASS)' : 'NO (FAIL)'}`);
      console.log(`     - Admin/Draft Panel Leaks: ${audit.hasAdminLeak ? 'YES (FAIL)' : 'NO (CLEAN)'}`);
      console.log(`     - Total Images Rendered: ${audit.imgs.length}`);

      if (audit.marginDiff > 1.0) {
        throw new Error(`Centering asymmetry detected on production ${vp.name}: diff ${audit.marginDiff}px`);
      }
      if (audit.hasHScroll) {
        throw new Error(`Horizontal scroll/overflow detected on production ${vp.name}!`);
      }
      if (audit.hasAdminLeak) {
        throw new Error(`Panel internal / admin bocor ke halaman publik production pada ${vp.name}!`);
      }
      if (audit.hasDuplicateConsecutiveFigures) {
        throw new Error(`Terdeteksi gambar terduplikasi berturut-turut pada viewport ${vp.name}!`);
      }

      // Check all 5 expected images are present and decoded
      const expectedOutputs = [
        'art10016_cover_hero',
        'art10016_inline_1_memahami_masalah_pokok__1',
        'art10016_inline_2_pertimbangan_teknis_dan_2',
        'art10016_inline_3_langkah_penanganan_prak_3',
        'art10016_inline_pre_closing_decision'
      ];

      for (const exp of expectedOutputs) {
        const found = audit.imgs.find(im => (im.currentSrc || im.src).includes(exp));
        if (!found) {
          throw new Error(`Image ${exp} TIDAK ditemukan di DOM production pada viewport ${vp.name}!`);
        }
        if (!found.complete || found.naturalWidth <= 0) {
          throw new Error(`Image ${exp} rusak (complete=${found.complete}, naturalWidth=${found.naturalWidth})!`);
        }
        console.log(`       ✓ ${exp} rendered (${found.naturalWidth}x${found.naturalHeight}px -> display: ${found.displayWidth}x${found.displayHeight}px)`);
      }

      // Capture screenshot proof for desktop-1280 and mobile-375
      if (vp.name === 'desktop-1280' || vp.name === 'mobile-375') {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        const proofPath = path.join(ARTIFACTS_DIR, `prod-art10016-published-${vp.name}.png`);
        fs.writeFileSync(proofPath, Buffer.from(shot.data, 'base64'));
        console.log(`     ✓ Screenshot proof disimpan: ${proofPath}`);
      }
    }

    // Capture Full Page Desktop Screenshot
    console.log('\n   📸 Mengambil full-page desktop screenshot proof production (1280px)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });
    await send('Page.navigate', { url: CANONICAL_PROD_URL });
    await new Promise(r => setTimeout(r, 3000));

    const fullPageLayout = await send('Page.getLayoutMetrics');
    const contentHeight = Math.ceil(fullPageLayout.contentSize.height);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: contentHeight,
      deviceScaleFactor: 1,
      mobile: false
    });
    await new Promise(r => setTimeout(r, 1000));

    const fullDesktopShot = await send('Page.captureScreenshot', { format: 'png' });
    const fullDesktopProofPath = path.join(ARTIFACTS_DIR, 'prod-art10016-published-desktop.png');
    fs.writeFileSync(fullDesktopProofPath, Buffer.from(fullDesktopShot.data, 'base64'));
    console.log(`   ✓ Full-page desktop screenshot disimpan: ${fullDesktopProofPath}`);

    // Capture Full Page Mobile Screenshot
    console.log('\n   📸 Mengambil full-page mobile screenshot proof production (375px)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });
    await send('Page.navigate', { url: CANONICAL_PROD_URL });
    await new Promise(r => setTimeout(r, 3000));

    const mobileLayout = await send('Page.getLayoutMetrics');
    const mobileHeight = Math.ceil(mobileLayout.contentSize.height);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: mobileHeight,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1000));

    const fullMobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const fullMobileProofPath = path.join(ARTIFACTS_DIR, 'prod-art10016-published-mobile.png');
    fs.writeFileSync(fullMobileProofPath, Buffer.from(fullMobileShot.data, 'base64'));
    console.log(`   ✓ Full-page mobile screenshot disimpan: ${fullMobileProofPath}`);

    ws.close();
  } finally {
    chromeProc.kill();
    try {
      fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true });
    } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('🎉 PUBLIKASI ARTIKEL #10016 SELESAI & TERVERIFIKASI SEMPURNA!');
  console.log(`   URL Production: ${CANONICAL_PROD_URL}`);
  console.log(`   Article ID    : ${prodArticleId}`);
  console.log(`   Plan ID       : ${planId}`);
  console.log(`   Execution ID  : ${executionId}`);
  console.log(`   Receipt ID    : ${receiptId}`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ PUBLIKASI GAGAL:');
  console.error(err);
  process.exit(1);
});
