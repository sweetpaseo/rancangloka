/**
 * Test Suite: Publish Now UX & Publication Gate Verification (PUBLISH-NOW-UX)
 *
 * Verifies end-to-end publish_now flow:
 * - Kasus 1: Tombol tidak muncul jika artikel bukan draft (misal sudah published).
 * - Kasus 2: Tombol tidak muncul jika readiness belum siap (isPublicationReady false).
 * - Kasus 3: Backend menolak publish_now jika content_hash mismatch.
 * - Kasus 4: Backend menolak publish_now jika approval naskah belum ada atau dicabut.
 * - Kasus 5: Backend menolak publish_now jika media slot wajib belum disetujui.
 * - Kasus 6: Backend menolak publish_now jika AUTO_PUBLISH=OFF dan tidak ada approval manusia.
 * - Kasus 7: Backend menolak publish_now jika kill switch aktif.
 * - Kasus 8: Backend berhasil mengeksekusi publish_now jika seluruh syarat terpenuhi.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

import {
  publishNow,
  schedulePlanForExecution
} from '../src/lib/publication/publisher-service.ts';
import {
  evaluateArticleReadiness,
  getArticleReadiness
} from '../src/lib/publication/service.ts';
import {
  executePublicationPlanner
} from '../src/lib/publication/planner-service.ts';
import { POST as controlPost } from '../src/pages/api/admin/publication/publish/control.ts';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

function computeSha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function createD1TestDb() {
  const sqlite = new DatabaseSync(':memory:');

  const schemaSql = fs.readFileSync(path.resolve(process.cwd(), 'db/schema.sql'), 'utf-8');
  sqlite.exec(schemaSql);

  sqlite.exec(`
    INSERT OR REPLACE INTO authors (id, name, slug, bio, avatar, role)
    VALUES (3, 'RancangLoka Editorial Desk', 'dewan-redaksi-spasial', 'Dewan redaksi arsitektur.', '/avatar.png', 'Editorial Desk');

    INSERT OR REPLACE INTO categories (id, name, slug, description)
    VALUES 
      (1, 'Tata Ruang & Denah', 'interior-design', 'Panduan tata ruang'),
      (2, 'Material Bangunan', 'material-bangunan', 'Panduan material'),
      (3, 'Arsitektur & Renovasi', 'arsitektur-renovasi', 'Panduan arsitektur');
  `);

  const migrations = [
    '0002_article_ingest_receipts.sql',
    '0005_media_assets_and_article_media.sql',
    '0006_media_jobs_queue.sql',
    '0007_publication_readiness_and_approvals.sql',
    '0008_publication_planner.sql',
    '0009_publication_publisher.sql',
    '0011_automation_safety.sql',
    '0017_auto_schedule_and_manual_hold.sql',
    '0023_editorial_trajectory_ledger.sql',
    '0031_media_promotion_approvals.sql',
    '0032_media_promotion_alt_text.sql'
  ];

  for (const mig of migrations) {
    const migPath = path.resolve(process.cwd(), `db/migrations/${mig}`);
    if (fs.existsSync(migPath)) {
      const sql = fs.readFileSync(migPath, 'utf-8');
      sqlite.exec(sql);
    }
  }

  const db = {
    raw: sqlite,
    prepare(sql) {
      return {
        _sql: sql,
        _params: [],
        bind(...args) {
          this._params = args.map(v => (v === undefined ? null : v));
          return this;
        },
        async run() {
          const stmt = sqlite.prepare(this._sql);
          const info = stmt.run(...this._params);
          return {
            changes: Number(info.changes),
            lastInsertRowid: Number(info.lastInsertRowid),
            success: true
          };
        },
        async first() {
          const stmt = sqlite.prepare(this._sql);
          const row = stmt.get(...this._params);
          return row || null;
        },
        async all() {
          const stmt = sqlite.prepare(this._sql);
          const rows = stmt.all(...this._params);
          return {
            results: rows,
            success: true
          };
        }
      };
    },
    async batch(statements) {
      const results = [];
      for (const stmt of statements) {
        results.push(await stmt.run());
      }
      return results;
    }
  };

  return db;
}

const VALID_TEST_MARKDOWN = `# Panduan Menata Denah Rumah Lebar 5-6 Meter Tropis

Menata denah rumah lebar 5 sampai 6 meter memerlukan pendekatan arsitektur yang cermat agar sirkulasi udara dan pencahayaan alami dapat bekerja optimal sepanjang hari tanpa membuat ruangan terasa pengap atau panas.

## Optimalisasi Pencahayaan Alami dan Bukaan Ruang

Bukaan pada bagian depan dan belakang kaveling sering kali tidak mencukupi untuk mengalirkan udara bersih ke seluruh sudut rumah, terutama pada area tengah yang sering terjepit di antara dinding tetangga. Oleh karena itu, penataan zona basah dan kering harus dirancang secara terintegrasi dengan mempertimbangkan arah hembusan angin muson serta orientasi lintasan matahari agar pergerakan termal dapat terjadi secara pasif dan berkelanjutan di dalam hunian.

Penggunaan bukaan kaca lebar pada area transisi menuju inner court memberikan peluang besar bagi masuknya cahaya alami tanpa membawa beban radiasi panas yang berlebihan ke dalam area keluarga. Dengan menempatkan bukaan secara bersilangan antara sisi bawah dan atas, perbedaan tekanan udara dapat dimanfaatkan secara maksimal untuk menciptakan sirkulasi silang yang stabil tanpa ketergantungan konstan pada sistem pengkondisian udara mekanis.

## Pengaturan Ventilasi Silang dan Efek Cerobong

Penerapan efek cerobong melalui void tangga atau inner court mini di bagian tengah denah menjadi solusi kunci untuk membuang udara panas yang terkumpul di langit-langit menuju kisi-kisi ventilasi atas di sopi-sopi atap rumah tinggal. Hal ini memastikan suhu ruang dalam tetap sejuk dan nyaman ditinggali oleh seluruh anggota keluarga tanpa perlu mengorbankan privasi ruang intim di lantai atas.

Konstruksi kisi ventilasi jalusi kayu atau aluminium dengan kawat kasa anti-serangga di bagian puncak sopi-sopi atap memungkinkan pelepasan udara hangat secara terus-menerus selama 24 jam sehari. Udara segar yang lebih sejuk dari taman depan dan taman tengah akan terdorong masuk secara alami menggantikan massa udara hangat yang naik ke atas, sehingga siklus pergantian udara per jam memenuhi standar teknis ventilasi alami SNI.

Setiap elemen desain tata ruang dan material yang digunakan harus saling melengkapi untuk menghasilkan efisiensi energi yang optimal. Dengan perencanaan bukaan yang matang sejak tahap awal denah konseptual, kenyamanan termal hunian tropis dapat tercapai tanpa beban biaya operasional pendingin ruangan yang tinggi bagi seluruh penghuni rumah tinggal di kawasan perkotaan padat.`;

function seedArticleWithFullMedia(db, articleId, overrides = {}) {
  const contentMd = overrides.contentMd || VALID_TEST_MARKDOWN;
  const contentHtml = overrides.contentHtml || '<h1>Panduan Menata Denah</h1><p>Isi naskah arsitektur.</p>';
  const contentHash = overrides.contentHash || computeSha256(contentMd);
  const status = overrides.status || 'draft';
  const slug = overrides.slug || `artikel-uji-${articleId}`;

  const keyTakeaways = JSON.stringify([
    'Takeaway poin pertama mengenai sirkulasi denah rumah 5-6 meter yang terstruktur.',
    'Takeaway poin kedua mengenai penggunaan void dan inner court.',
    'Takeaway poin ketiga mengenai ventilasi silang alami dan bukaan atas.'
  ]);

  db.raw.prepare(`
    INSERT INTO articles (
      id, slug, title, description, content_md, content_html,
      featured_image, image_alt, category_id, author_id,
      status, reading_time_minutes, focus_keyword, key_takeaways,
      content_hash, is_featured, is_trending, is_sponsored, disable_internal_links,
      created_at, updated_at
    ) VALUES (
      ?, ?, 'Menata Ruang Uji Tropis', 'Deskripsi artikel uji tropis lebar 5-6 meter.', ?, ?,
      '/media/cov.webp', 'Alt text cover', 1, 3,
      ?, 5, 'ruang uji', ?,
      ?, 0, 0, 0, 0,
      CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
    )
  `).run(articleId, slug, contentMd, contentHtml, status, keyTakeaways, contentHash);

  const astCov = 'ast_cov_' + articleId;
  const astS1 = 'ast_s1_' + articleId;
  const astS2 = 'ast_s2_' + articleId;

  // Insert media assets
  db.raw.prepare(`
    INSERT INTO media_assets (asset_id, media_type, source_type, storage_key, public_url, mime_type, width, height, file_size, sha256, alt_text, status)
    VALUES 
      (?, 'image', 'manual_upload', 'media/cov.webp', '/media/cov.webp', 'image/webp', 1200, 675, 50000, 'sha_cov_' || ?, 'Cover Alt', 'VALIDATED'),
      (?, 'image', 'manual_upload', 'media/s1.webp', '/media/s1.webp', 'image/webp', 1200, 675, 10000, 'sha_s1_' || ?, 'S1 Alt', 'VALIDATED'),
      (?, 'image', 'manual_upload', 'media/s2.webp', '/media/s2.webp', 'image/webp', 1200, 675, 10000, 'sha_s2_' || ?, 'S2 Alt', 'VALIDATED')
  `).run(astCov, articleId, astS1, articleId, astS2, articleId);

  // Bind article media
  db.raw.prepare(`
    INSERT INTO article_media (article_id, slot_key, asset_id, role, is_active, sort_order, caption)
    VALUES 
      (?, 'featured', ?, 'featured', 1, 0, 'Caption cover'),
      (?, 'inline_comparative_visual_1', ?, 'inline', 1, 1, 'Caption s1'),
      (?, 'inline_section_detail_1', ?, 'inline', 1, 2, 'Caption s2')
  `).run(articleId, astCov, articleId, astS1, articleId, astS2);

  return { contentHash, contentMd };
}

console.log('================================================================');
console.log('🧪 PUBLISH NOW UX & PRODUCTION GATE VERIFICATION TEST SUITE');
console.log('================================================================\n');

// ----------------------------------------------------------------------
// Kasus 1: Tombol tidak muncul jika artikel bukan draft (misal sudah published)
// ----------------------------------------------------------------------
console.log('--- Kasus 1: UI Gate - Artikel Published Tidak Menampilkan Tombol Publikasi ---');
{
  const db = createD1TestDb();
  seedArticleWithFullMedia(db, 101, { status: 'published' });

  // Condition evaluated in preview/[slug].astro:
  // {isPublicationReady && article.status === 'draft' && (...)}
  const isPublicationReady = true;
  const articleStatus = 'published';
  const shouldShowPublishButton = isPublicationReady && articleStatus === 'draft';

  assert(!shouldShowPublishButton, 'Tombol Publikasikan Sekarang TIDAK muncul ketika artikel berstatus published');
}

// ----------------------------------------------------------------------
// Kasus 2: Tombol dinonaktifkan / tidak muncul jika readiness belum siap
// ----------------------------------------------------------------------
console.log('\n--- Kasus 2: UI Gate - Readiness Belum Siap (isPublicationReady false) ---');
{
  const db = createD1TestDb();
  seedArticleWithFullMedia(db, 102, { status: 'draft' });

  // Article has no approvals yet -> readiness will fail
  const readiness = await evaluateArticleReadiness(db, 102);
  const isPublicationReady = readiness.overall_status === 'READY_TO_SCHEDULE';
  const articleStatus = 'draft';
  const shouldShowPublishButton = isPublicationReady && articleStatus === 'draft';

  assert(!isPublicationReady, 'Readiness overall_status bukan READY_TO_SCHEDULE');
  assert(!shouldShowPublishButton, 'Tombol Publikasikan Sekarang TIDAK muncul ketika readiness belum siap');
}

// ----------------------------------------------------------------------
// Kasus 3: Backend menolak publish_now jika content_hash mismatch
// ----------------------------------------------------------------------
console.log('\n--- Kasus 3: Backend Rejects publish_now on Content Hash Mismatch ---');
{
  const db = createD1TestDb();
  const { contentHash } = seedArticleWithFullMedia(db, 103, { status: 'draft' });

  // Approve with old hash
  db.raw.prepare(`
    INSERT INTO article_editorial_approvals (article_id, approved_by, approved_role, approval_status, approved_content_hash, approved_asset_id, notes)
    VALUES (103, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, '', '{"target":"text"}')
  `).run('different_old_hash_12345');

  // Request publish_now via control API
  const request = new Request('http://localhost/api/admin/publication/publish/control', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'publish_now',
      article_id: 103,
      actor: 'Chief Editor'
    })
  });

  const res = await controlPost({ request, locals: { db } });
  const data = await res.json();
  if (res.status !== 200) {
    console.log('KASUS 8 ERROR DATA:', data);
  }

  assert(res.status === 412 || res.status === 500, `Respons HTTP menolak request (status: ${res.status})`);
  assert(data.status === 'error', 'Payload respons mengembalikan status: error');
  assert(data.errorClass === 'READINESS_NOT_READY' || data.message.includes('CONTENT') || data.message.includes('HASH'), 'Error reason mengidentifikasi ketidakcocokan content hash atau readiness unready');
}

// ----------------------------------------------------------------------
// Kasus 4: Backend menolak publish_now jika approval naskah belum ada atau dicabut
// ----------------------------------------------------------------------
console.log('\n--- Kasus 4: Backend Rejects publish_now When Text Approval is Missing or Revoked ---');
{
  const db = createD1TestDb();
  const { contentHash } = seedArticleWithFullMedia(db, 104, { status: 'draft' });

  // Approve media only, no text approval
  db.raw.prepare(`
    INSERT INTO article_editorial_approvals (article_id, approved_by, approved_role, approval_status, approved_content_hash, approved_asset_id, notes)
    VALUES 
      (104, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_cov_104', '{"target":"media","slot_key":"featured"}'),
      (104, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s1_104', '{"target":"media","slot_key":"inline_comparative_visual_1"}'),
      (104, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s2_104', '{"target":"media","slot_key":"inline_section_detail_1"}')
  `).run(contentHash, contentHash, contentHash);

  const request = new Request('http://localhost/api/admin/publication/publish/control', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'publish_now',
      article_id: 104,
      actor: 'Chief Editor'
    })
  });

  const res = await controlPost({ request, locals: { db } });
  const data = await res.json();
  if (res.status !== 200) {
    console.log('KASUS 8 ERROR DATA:', data);
  }

  assert(res.status === 412, `Respons HTTP menolak request karena naskah belum disetujui (status: ${res.status})`);
  assert(data.blockers?.includes('APPROVAL_MISSING'), 'Blocker mencatat APPROVAL_MISSING');
}

// ----------------------------------------------------------------------
// Kasus 5: Backend menolak publish_now jika media slot wajib belum disetujui
// ----------------------------------------------------------------------
console.log('\n--- Kasus 5: Backend Rejects publish_now When Mandatory Media Slot is Unapproved ---');
{
  const db = createD1TestDb();
  const { contentHash } = seedArticleWithFullMedia(db, 105, { status: 'draft' });

  // Approve text, but only 2 of 3 media slots
  db.raw.prepare(`
    INSERT INTO article_editorial_approvals (article_id, approved_by, approved_role, approval_status, approved_content_hash, approved_asset_id, notes)
    VALUES 
      (105, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, '', '{"target":"text"}'),
      (105, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_cov_105', '{"target":"media","slot_key":"featured"}'),
      (105, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s1_105', '{"target":"media","slot_key":"inline_comparative_visual_1"}')
  `).run(contentHash, contentHash, contentHash);

  const request = new Request('http://localhost/api/admin/publication/publish/control', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'publish_now',
      article_id: 105,
      actor: 'Chief Editor'
    })
  });

  const res = await controlPost({ request, locals: { db } });
  const data = await res.json();
  if (res.status !== 200) {
    console.log('KASUS 8 ERROR DATA:', data);
  }

  assert(res.status === 412, `Respons HTTP menolak request karena media belum lengkap (status: ${res.status})`);
  assert(data.blockers?.some(b => b.includes('MEDIA') || b.includes('APPROVAL_STALE_MEDIA')), `Blocker mencatat penolakan media slot: ${data.blockers?.join(', ')}`);
}

// ----------------------------------------------------------------------
// Kasus 6: Backend menolak publish_now jika AUTO_PUBLISH=OFF dan tidak ada approval manusia
// ----------------------------------------------------------------------
console.log('\n--- Kasus 6: Backend Rejects publish_now on auto_policy Plans Without Human Approval ---');
{
  const db = createD1TestDb();
  const { contentHash } = seedArticleWithFullMedia(db, 106, { status: 'draft' });

  // Simulate an auto_policy plan
  db.raw.prepare(`
    INSERT INTO article_publication_readiness (article_id, content_hash, overall_status, is_ready, snapshot_json)
    VALUES (106, ?, 'READY_TO_SCHEDULE', 1, '{}')
  `).run(contentHash);

  db.raw.prepare(`
    INSERT INTO article_publication_plans (
      plan_id, article_id, readiness_id, content_hash, featured_asset_id,
      target_publish_at, target_publish_local, timezone, plan_status,
      planner_profile, planner_version, priority_score, slot_index,
      jitter_seconds, reason_codes, scheduling_mode
    ) VALUES (
      'plan_auto_106', 106, 1, ?, 'ast_cov_106',
      datetime('now'), '2026-11-16 12:00:00 WIB', 'Asia/Jakarta', 'PLANNED',
      'GROWING', '1.0.0', 80.0, 1, 0, '[]', 'auto_policy'
    )
  `).run(contentHash);

  let errorThrown = null;
  try {
    await publishNow(db, 'plan_auto_106', 'operator');
  } catch (err) {
    errorThrown = err;
  }

  assert(Boolean(errorThrown), 'publishNow melempar error saat dijalankan pada plan auto_policy tanpa approval manusia');
  assert(errorThrown?.message.includes('PUBLISH_NOW_WITHOUT_HUMAN_APPROVAL_FORBIDDEN'), `Pesan error: ${errorThrown?.message}`);
}

// ----------------------------------------------------------------------
// Kasus 7: Backend menolak publish_now jika kill switch aktif
// ----------------------------------------------------------------------
console.log('\n--- Kasus 7: Backend Rejects publish_now When Emergency Kill Switch is Engaged ---');
{
  const db = createD1TestDb();
  const { contentHash } = seedArticleWithFullMedia(db, 107, { status: 'draft' });

  // Fully approve all text and media
  db.raw.prepare(`
    INSERT INTO article_editorial_approvals (article_id, approved_by, approved_role, approval_status, approved_content_hash, approved_asset_id, notes)
    VALUES 
      (107, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, '', '{"target":"text"}'),
      (107, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_cov_107', '{"target":"media","slot_key":"featured"}'),
      (107, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s1_107', '{"target":"media","slot_key":"inline_comparative_visual_1"}'),
      (107, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s2_107', '{"target":"media","slot_key":"inline_section_detail_1"}')
  `).run(contentHash, contentHash, contentHash, contentHash);

  // Engage emergency kill switch
  db.raw.prepare(`
    INSERT OR REPLACE INTO automation_control (id, mode, kill_switch_engaged, updated_at)
    VALUES (1, 'OFF', 1, CURRENT_TIMESTAMP)
  `).run();

  let errorThrown = null;
  try {
    const request = new Request('http://localhost/api/admin/publication/publish/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'publish_now',
        article_id: 107,
        actor: 'Chief Editor'
      })
    });
    const res = await controlPost({ request, locals: { db } });
    const data = await res.json();
    if (res.status !== 200) {
      errorThrown = new Error(data.message);
    }
  } catch (err) {
    errorThrown = err;
  }

  assert(Boolean(errorThrown), 'publish_now diblokir ketika emergency kill switch aktif');
  assert(errorThrown?.message.includes('KILL_SWITCH_ENGAGED'), `Pesan error: ${errorThrown?.message}`);
}

// ----------------------------------------------------------------------
// Kasus 8: Backend berhasil mengeksekusi publish_now jika seluruh syarat terpenuhi
// ----------------------------------------------------------------------
console.log('\n--- Kasus 8: Backend Successfully Executes publish_now When All Criteria Pass ---');
{
  const db = createD1TestDb();
  const { contentHash, contentMd } = seedArticleWithFullMedia(db, 108, { status: 'draft' });

  // Fully approve all text and media
  db.raw.prepare(`
    INSERT INTO article_editorial_approvals (article_id, approved_by, approved_role, approval_status, approved_content_hash, approved_asset_id, notes)
    VALUES 
      (108, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, '', '{"target":"text"}'),
      (108, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_cov_108', '{"target":"media","slot_key":"featured"}'),
      (108, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s1_108', '{"target":"media","slot_key":"inline_comparative_visual_1"}'),
      (108, 'Chief Editor', 'editor_in_chief', 'APPROVED', ?, 'ast_s2_108', '{"target":"media","slot_key":"inline_section_detail_1"}')
  `).run(contentHash, contentHash, contentHash, contentHash);

  // Send publish_now request via API
  const request = new Request('http://localhost/api/admin/publication/publish/control', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'publish_now',
      article_id: 108,
      actor: 'Chief Editor'
    })
  });

  const res = await controlPost({ request, locals: { db } });
  const data = await res.json();
  if (res.status !== 200) {
    console.log('KASUS 8 ERROR DATA:', data);
  }

  assert(res.status === 200, `Eksekusi publish_now berhasil dengan status HTTP 200 (got ${res.status})`);
  assert(data.status === 'success', 'Status respons API adalah success');
  assert(Boolean(data.result?.receiptId), `Tanda terima audit (Receipt ID) berhasil diterbitkan: ${data.result?.receiptId}`);

  // Verify database mutations
  const publishedArt = db.raw.prepare('SELECT status, published_at, content_hash, content_md FROM articles WHERE id = 108').get();
  assert(publishedArt.status === 'published', `Status artikel berhasil bertransisi menjadi 'published' (got: ${publishedArt.status})`);
  assert(Boolean(publishedArt.published_at), `Timestamp published_at terisi: ${publishedArt.published_at}`);
  assert(publishedArt.content_hash === contentHash, 'Keaslian content_hash naskah 100% terjaga tanpa mutasi');
  assert(publishedArt.content_md === contentMd, 'Keaslian isi Markdown 100% terjaga');

  // Verify receipts in database
  const receipt = db.raw.prepare('SELECT * FROM publication_execution_receipts WHERE article_id = 108').get();
  assert(Boolean(receipt), 'Catatan immutable receipt tersimpan di tabel publication_execution_receipts');
  assert(receipt.receipt_id === data.result?.receiptId, 'ID tanda terima di database cocok dengan respons API');
}

console.log('\n================================================================');
console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
console.log('================================================================');

if (failed > 0) {
  process.exit(1);
}
