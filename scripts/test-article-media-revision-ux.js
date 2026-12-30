/**
 * RancangLoka — CMS Article & Media Revision UX Test Suite
 * Milestone: ARTICLE-MEDIA-REVISION-UX-V1
 *
 * Verifies Test Cases A through H:
 * - Case A: Naskah approved, cover revision requested (COVER_REVISION_REQUIRED).
 * - Case B: Cover approved, naskah revision requested (TEXT_REVISION_REQUIRED).
 * - Case C: Featured approved, inline image #2 revision requested (INLINE_MEDIA_REVISION_REQUIRED).
 * - Case D: New image selected for slot, old approval does NOT apply to new version (STALE / NEEDS_DECISION).
 * - Case E: Naskah and all media approved -> is_ready = 1, can_publish = true.
 * - Case F: Publish blocked if any required media is unapproved.
 * - Case G: Revision requests appear correctly in Approval Inbox projection.
 * - Case H: Audit ledger preserves all historical approval records (append-only).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  getArticleReviewState,
  recordTextApproval,
  recordTextRevisionRequest,
  recordMediaApproval,
  recordMediaRevisionRequest,
  replaceSlotMedia
} from '../src/lib/publication/editorial-review-service.ts';
import { evaluateArticleReadiness } from '../src/lib/publication/service.ts';
import { getApprovalInboxProjection } from '../src/lib/approvals/projection.ts';

function createD1TestDb() {
  const sqlite = new DatabaseSync(':memory:');

  const root = process.cwd();
  const schemaSql = fs.readFileSync(path.resolve(root, 'db/schema.sql'), 'utf-8');
  sqlite.exec(schemaSql);

  const migrations = [
    'db/migrations/0001_category_taxonomy_expansion.sql',
    'db/migrations/0003_canonical_editorial_author.sql',
    'db/migrations/0005_media_assets_and_article_media.sql',
    'db/migrations/0007_publication_readiness_and_approvals.sql',
    // 0017 extends the planner/publisher tables, so their base migrations must
    // be applied first in this isolated schema.
    'db/migrations/0008_publication_planner.sql',
    'db/migrations/0009_publication_publisher.sql',
    'db/migrations/0016_media_assets_derivative_registration.sql',
    // article-definition-of-done.ts reads articles.manual_hold (added by 0017).
    // Without it the DoD query throws and readiness correctly fails closed with
    // DOD_GATE_BLOCKED, which is production behaviour but not what this suite
    // intends to exercise.
    'db/migrations/0017_auto_schedule_and_manual_hold.sql',
    'db/migrations/0031_media_promotion_approvals.sql',
    'db/migrations/0032_media_promotion_alt_text.sql'
  ];

  for (const mig of migrations) {
    const migSql = fs.readFileSync(path.resolve(root, mig), 'utf-8');
    sqlite.exec(migSql);
  }

  return {
    raw: sqlite,
    prepare(sql) {
      return {
        _sql: sql,
        _params: [],
        bind(...args) {
          this._params = args.map((v) => (v === undefined ? null : v));
          return this;
        },
        async run() {
          const stmt = sqlite.prepare(this._sql);
          const info = stmt.run(...this._params);
          return {
            success: true,
            meta: {
              changes: info.changes,
              last_row_id: info.lastInsertRowid
            }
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
            results: rows || [],
            success: true
          };
        }
      };
    }
  };
}

async function seedTestEnvironment(db) {
  // 1. Insert Category & Author
  await db
    .prepare(
      `INSERT OR IGNORE INTO categories (id, name, slug) VALUES (1, 'Arsitektur & Ruang', 'arsitektur-ruang')`
    )
    .run();

  await db
    .prepare(
      `INSERT OR IGNORE INTO authors (id, name, slug, role) VALUES (1, 'Dewan Redaksi Spasial', 'dewan-redaksi-spasial', 'Kurator Tata Ruang')`
    )
    .run();

  // 2. Insert Article
  // The seed must satisfy the canonical Article DoD (Gate A + Gate B), because
  // Case E asserts that readiness becomes true once text and every media slot
  // are approved. A minimal legacy-style seed cannot pass that gate, so the
  // fixture carries a question headline, >=700 words, an editorial FAQ block,
  // and emitted inline figures in the assembled HTML (B.8 integrity).
  const contentMd = `Menata denah rumah lebar 5 sampai 6 meter sering kali memicu kekhawatiran ruang tengah menjadi pengap dan gelap akibat keterbatasan bukaan samping. Banyak pemilik rumah mengira lahan sempit pasti berujung pada ruangan yang menutup sepanjang hari. Kenyataannya, masalah utamanya bukan lebar lahan, melainkan jalur udara dan cahaya yang tidak pernah direncanakan sejak awal.

## Mengatur Bukaan dan Sirkulasi Ruang Tengah

Ketika lahan terbatas pada lebar 5 atau 6 meter, dinding samping umumnya berhimpitan langsung dengan tetangga. Kondisi ini membuat strategi ventilasi konvensional dari arah samping menjadi mustahil diterapkan secara optimal. Sebagai gantinya, kamu perlu merancang bukaan vertikal atau inner court di bagian tengah rumah agar udara segar dapat bergerak bebas dari lantai dasar menuju atap.

Dengan menerapkan void di atas ruang keluarga, udara hangat yang cenderung naik ke atas dapat terdorong keluar melalui kisi-kisi ventilasi atap. Prinsip ventilasi silang bertingkat ini menjaga temperatur ruangan tetap stabil sepanjang hari tanpa bergantung terus-menerus pada pendingin ruangan buatan.

Yang perlu dipahami, ventilasi silang tidak menuntut jendela besar di dua sisi yang berlawanan. Jalur udara bisa dibentuk secara vertikal melalui void, kisi atas pintu, atau celah di antara bidang atap. Selama ada jalan masuk dan jalan keluar, udara tetap dapat mengalir meski dinding samping berdempetan dengan rumah tetangga.

Kesalahan yang sering muncul adalah menutup seluruh sisi atas dengan plafon rapat, lalu berharap pendingin ruangan bekerja sepanjang hari. Pola ini membuat panas terperangkap di dalam ruang dan biaya listrik naik tanpa hasil yang sepadan. Memberi satu jalur pelepasan panas di atas ruang keluarga jauh lebih hemat daripada menambah unit pendingin.

## Menempatkan Inner Court dan Zonasi Spasial

Inner court berukuran minimal 1,5 x 2 meter sudah cukup untuk menghadirkan oasis hijau sekaligus corong sirkulasi udara alami. Letakkan taman kering ini di antara area ruang keluarga dan ruang makan agar kedua zona publik tersebut menerima limpahan cahaya alami tanpa silau berlebih.

Penataan perabot juga harus mendukung aliran angin tanpa hambatan masif seperti lemari penyekat setinggi plafon. Pilihlah partisi semi-transparan seperti kisi kayu vertikal atau tanaman hias dalam pot untuk membedakan fungsi ruang dengan luwes dan lapang.

Ukuran inner court tidak harus luas. Yang lebih menentukan adalah proporsi antara lebar bukaan dan kedalaman ruang di sekitarnya. Taman kering berukuran 1,5 x 2 meter pada rumah selebar 5 meter sudah mampu menjadi sumbu sirkulasi sekaligus sumber cahaya lembut bagi ruang tengah. Perawatan taman kering juga lebih ringan karena tidak membutuhkan genangan air.

Batasi penggunaan dinding penyekat penuh di antara ruang keluarga, ruang makan, dan dapur. Bukaan lebar tanpa daun pintu, atau partisi rendah setinggi pinggang, membuat udara bergerak lebih bebas. Pembagian zona tetap terbaca lewat perbedaan lantai, warna cat, atau penataan perabot, tanpa mengorbankan aliran udara.

## Pengaturan Bukaan Skylight dan Material Atap

Pada bagian atap di atas inner court, gunakan penutup transparan dengan ventilasi louvre di sekelilingnya. Hal ini memungkinkan cahaya matahari tetap masuk menerangi tanaman dan lantai dasar tanpa menciptakan efek rumah kaca yang memerangkap panas. Sirkulasi udara panas akan terbuang lancar melalui celah louvre ke udara luar secara terus menerus.

Pemilihan material dinding berwarna cerah di sekitar area bukaan juga membantu memantulkan cahaya ke sudut-sudut terdalam rumah. Kombinasi ventilasi silang, pencahayaan alami, dan material bernapas ini menciptakan iklim mikro yang nyaman dan hemat energi sepanjang tahun.

Perhatikan arah jatuh air hujan saat memasang skylight. Penutup transparan harus memiliki kemiringan yang cukup dan talang yang rapi agar air tidak merembes ke plafon. Kisi louvre di sekeliling skylight sebaiknya dapat ditutup saat hujan deras untuk mencegah tempias masuk ke area dalam. Detail kecil inilah yang membedakan atap yang bekerja baik dari atap yang menimbulkan masalah baru.

Material dinding yang terlalu rapat menahan uap juga perlu dihindari di area lembap. Pilih cat berbasis air dengan porositas wajar, dan biarkan celah ventilasi kecil tetap bekerja di kamar mandi serta area cuci. Kelembapan yang tidak punya jalan keluar akan berubah menjadi jamur, yang justru merusak tampilan dan kesehatan penghuni.

## Kesimpulan dan Langkah Nyata Desain

Pendekatan tata ruang terpadu ini membuktikan bahwa keterbatasan lebar lahan bukanlah halangan menciptakan hunian tropis yang sejuk dan menenangkan. Kuncinya terletak pada keberanian menyediakan ruang terbuka vertikal di inti denah agar rumah tetap bernapas secara alami sepanjang waktu. Langkah ini memastikan kenyamanan jangka panjang bagi seluruh penghuni rumah.

Sebelum menggambar denah final, cobalah memetakan arah angin dan posisi matahari pada pagi dan sore. Peta sederhana ini membantu menentukan di mana void sebaiknya diletakkan dan seberapa lebar bukaan yang dibutuhkan. Diskusikan juga dengan tukang setempat mengenai material yang tersedia di pasar terdekat agar rancangan tidak berhenti sebagai gambar di atas kertas.

Dengan tiga langkah sederhana, yaitu membuka jalur udara di tengah, menempatkan taman kering sebagai sumbu, dan merawat detail atap, rumah lebar 5 sampai 6 meter tetap bisa terasa lapang dan sejuk.

<!-- FAQ_JSON: [{"question":"Apakah rumah lebar 5 meter tetap bisa memiliki sirkulasi silang?","answer":"Bisa, selama ada jalur masuk dan jalur keluar udara. Void di atas ruang keluarga atau kisi di atas pintu dapat menjadi jalan masuk, sedangkan louvre di atap menjadi jalan keluar panas."},{"question":"Berapa ukuran inner court yang wajar untuk rumah sempit?","answer":"Ukuran 1,5 x 2 meter sudah memadai untuk rumah selebar 5 sampai 6 meter. Yang lebih penting adalah proporsi bukaan terhadap kedalaman ruang di sekitarnya, bukan luas taman itu sendiri."},{"question":"Apakah skylight selalu membuat ruangan panas?","answer":"Tidak, asalkan ada ventilasi louvre di sekelilingnya dan penutup dapat dibuka saat dibutuhkan. Skylight yang tertutup rapat tanpa jalur pelepasan panas justru memerangkap panas di bawahnya."}] -->`;

  const contentHtml = `<p>Menata denah rumah lebar 5-6 meter membutuhkan pemahaman mendalam tentang sirkulasi udara alami dan pencahayaan efektif.</p>
<h2>Mengatur Bukaan dan Sirkulasi Ruang Tengah</h2>
<p>Ventilasi silang bertingkat menjaga temperatur ruangan tetap stabil sepanjang hari.</p>
<figure class="rl-media-slot" data-media-slot="s1_denah"><img src="/media/images/inline_1.jpg" alt="Diagram denah inner court"><figcaption>Denah inner court sebagai sumbu sirkulasi.</figcaption></figure>
<h2>Menempatkan Inner Court dan Zonasi Spasial</h2>
<p>Inner court berukuran 1,5 x 2 meter menjadi sumbu cahaya dan udara.</p>
<h2>Pengaturan Bukaan Skylight dan Material Atap</h2>
<p>Louvre di sekeliling skylight melepaskan panas tanpa memerangkapnya.</p>
<figure class="rl-media-slot" data-media-slot="s2_diagram"><img src="/media/images/inline_2.jpg" alt="Diagram potongan void sirkulasi udara"><figcaption>Potongan void dan aliran udara.</figcaption></figure>
<h2>Kesimpulan dan Langkah Nyata Desain</h2>
<p>Keterbatasan lebar lahan bukan halangan menciptakan hunian tropis yang sejuk.</p>`;

  const contentHash = 'hash_article_10000_v1_abcdef1234567890';
  await db
    .prepare(
      `INSERT INTO articles (
        id, title, slug, description, content_md, content_html, content_hash,
        status, category_id, author_id, featured_image, image_alt, key_takeaways, created_at, updated_at
      ) VALUES (
        10000,
        'Bagaimana Menata Denah Rumah Lebar 5-6 Meter agar Ruang Tengah Tidak Pengap?',
        'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
        'Panduan arsitektur menata denah rumah lebar 5 sampai 6 meter dengan bukaan ruang tengah dan inner court alami.',
        ?,
        ?,
        ?,
        'draft',
        1,
        1,
        '/media/images/cover_v1.jpg',
        'Denah rumah lebar 5-6 meter',
        ?,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )`
    )
    .bind(contentMd, contentHtml, contentHash, JSON.stringify(['Poin 1: Sirkulasi ruang tengah', 'Poin 2: Bukaan inner court', 'Poin 3: Ventilasi vertikal']))
    .run();

  // 3. Insert Media Assets
  const assets = [
    {
      id: 'ast_cover_v1',
      storage_key: 'media/images/sha_cover_v1.jpg',
      url: '/media/images/cover_v1.jpg',
      sha: 'sha_cover_v1_123',
      alt: 'Cover rumah tropis 5 meter'
    },
    {
      id: 'ast_cover_v2_new',
      storage_key: 'media/images/sha_cover_v2.jpg',
      url: '/media/images/cover_v2.jpg',
      sha: 'sha_cover_v2_456',
      alt: 'Cover baru rumah arsitektur tropis'
    },
    {
      id: 'ast_inline_1',
      storage_key: 'media/images/sha_inline_1.jpg',
      url: '/media/images/inline_1.jpg',
      sha: 'sha_inline_1_789',
      alt: 'Diagram denah inner court'
    },
    {
      id: 'ast_inline_2',
      storage_key: 'media/images/sha_inline_2.jpg',
      url: '/media/images/inline_2.jpg',
      sha: 'sha_inline_2_012',
      alt: 'Diagram potongan void sirkulasi udara'
    }
  ];

  for (const a of assets) {
    await db
      .prepare(
        `INSERT INTO media_assets (
          asset_id, media_type, source_type, storage_key, public_url,
          mime_type, width, height, file_size, sha256, alt_text, status
        ) VALUES (?, 'image', 'manual_upload', ?, ?, 'image/jpeg', 1200, 675, 102400, ?, ?, 'VALIDATED')`
      )
      .bind(a.id, a.storage_key, a.url, a.sha, a.alt)
      .run();
  }

  // 4. Attach Media to Article Slots
  // Featured slot
  await db
    .prepare(
      `INSERT INTO article_media (article_id, asset_id, role, slot_key, is_active, sort_order)
       VALUES (10000, 'ast_cover_v1', 'featured', 'featured', 1, 0)`
    )
    .run();

  // Inline Slot 1
  await db
    .prepare(
      `INSERT INTO article_media (article_id, asset_id, role, slot_key, is_active, sort_order)
       VALUES (10000, 'ast_inline_1', 'inline', 's1_denah', 1, 1)`
    )
    .run();

  // Inline Slot 2
  await db
    .prepare(
      `INSERT INTO article_media (article_id, asset_id, role, slot_key, is_active, sort_order)
       VALUES (10000, 'ast_inline_2', 'inline', 's2_diagram', 1, 2)`
    )
    .run();

  return { articleId: 10000, contentHash };
}

async function runTestSuite() {
  console.log('🚀 Running RancangLoka CMS Article & Media Revision UX Test Suite (Cases A-H)...\n');
  const db = createD1TestDb();
  const { articleId, contentHash } = await seedTestEnvironment(db);

  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      passed++;
      console.log(`  ✓ Case ${name}`);
    } catch (err) {
      console.error(`  ✗ Case ${name}:`, err.message);
      throw err;
    }
  }

  // ------------------------------------------------------------------------
  // Case A: Naskah approved, cover revision requested (COVER_REVISION_REQUIRED)
  // ------------------------------------------------------------------------
  console.log('--- Testing Decoupled State & Revision Flows ---');

  await recordTextApproval(db, {
    articleId,
    approvedBy: 'Chief Editor',
    notes: 'Naskah draf sangat lugas dan komprehensif.'
  });

  await recordMediaRevisionRequest(db, {
    articleId,
    slotKey: 'featured',
    requestedBy: 'Owner',
    reason: 'Cover lama ditolak owner: visual terlalu gelap dan kurang mencerminkan arsitektur tropis alami'
  });

  const stateA = await getArticleReviewState(db, articleId);
  const readinessA = await evaluateArticleReadiness(db, articleId);

  test('A: Naskah approved, cover revision requested (COVER_REVISION_REQUIRED)', () => {
    assert.equal(stateA.text.status, 'APPROVED', 'Text should remain APPROVED');
    assert.equal(stateA.media_slots['featured'].status, 'REVISION_REQUESTED', 'Featured cover must be REVISION_REQUESTED');
    assert.equal(stateA.media_slots['featured'].assignee, 'Budi / LokaMedia', 'Assignee must be Budi / LokaMedia');
    assert.equal(stateA.overall.can_publish, false, 'Publish must be blocked');
    assert.ok(stateA.overall.blockers.includes('COVER_REVISION_REQUIRED'), 'Blockers must include COVER_REVISION_REQUIRED');
    assert.equal(readinessA.overall_status, 'BLOCKED', 'Readiness service must report BLOCKED');
    assert.ok(readinessA.blockers.includes('COVER_REVISION_REQUIRED'), 'Failure codes must include COVER_REVISION_REQUIRED');
  });

  // ------------------------------------------------------------------------
  // Case B: Cover approved, naskah revision requested (TEXT_REVISION_REQUIRED)
  // ------------------------------------------------------------------------
  await recordMediaApproval(db, {
    articleId,
    slotKey: 'featured',
    assetId: 'ast_cover_v1',
    approvedBy: 'Chief Editor'
  });

  await recordTextRevisionRequest(db, {
    articleId,
    requestedBy: 'Chief Editor',
    reason: 'Perbaiki paragraf 3, gunakan analogi sirkulasi yang lebih bersahaja.'
  });

  const stateB = await getArticleReviewState(db, articleId);
  const readinessB = await evaluateArticleReadiness(db, articleId);

  test('B: Cover approved, naskah revision requested (TEXT_REVISION_REQUIRED)', () => {
    assert.equal(stateB.text.status, 'REVISION_REQUESTED', 'Text must be REVISION_REQUESTED');
    assert.equal(stateB.text.assignee, 'Joko (Penulis)', 'Assignee must be Joko (Penulis)');
    assert.equal(stateB.media_slots['featured'].status, 'APPROVED', 'Featured cover must be APPROVED');
    assert.equal(stateB.overall.can_publish, false, 'Publish must be blocked');
    assert.ok(stateB.overall.blockers.includes('TEXT_REVISION_REQUIRED'), 'Blockers must include TEXT_REVISION_REQUIRED');
    assert.equal(readinessB.overall_status, 'BLOCKED', 'Readiness service must report BLOCKED');
    assert.ok(readinessB.blockers.includes('TEXT_REVISION_REQUIRED'), 'Failure codes must include TEXT_REVISION_REQUIRED');
  });

  // ------------------------------------------------------------------------
  // Case C: Featured approved, inline image #2 revision requested (INLINE_MEDIA_REVISION_REQUIRED)
  // ------------------------------------------------------------------------
  // First re-approve text and approve inline slot 1
  await recordTextApproval(db, { articleId, approvedBy: 'Chief Editor' });
  await recordMediaApproval(db, { articleId, slotKey: 's1_denah', assetId: 'ast_inline_1', approvedBy: 'Chief Editor' });

  // Request revision on inline slot 2
  await recordMediaRevisionRequest(db, {
    articleId,
    slotKey: 's2_diagram',
    requestedBy: 'Technical Editor',
    reason: 'Arah panah ventilasi silang terbalik pada lantai mezanin.'
  });

  const stateC = await getArticleReviewState(db, articleId);
  const readinessC = await evaluateArticleReadiness(db, articleId);

  test('C: Featured approved, inline image #2 revision requested (INLINE_MEDIA_REVISION_REQUIRED)', () => {
    assert.equal(stateC.text.status, 'APPROVED', 'Text must remain APPROVED');
    assert.equal(stateC.media_slots['featured'].status, 'APPROVED', 'Featured must remain APPROVED');
    assert.equal(stateC.media_slots['s1_denah'].status, 'APPROVED', 'Inline 1 must remain APPROVED');
    assert.equal(stateC.media_slots['s2_diagram'].status, 'REVISION_REQUESTED', 'Inline 2 must be REVISION_REQUESTED');
    assert.equal(stateC.overall.can_publish, false, 'Publish must be blocked');
    assert.ok(stateC.overall.blockers.includes('INLINE_MEDIA_REVISION_REQUIRED'), 'Blockers must include INLINE_MEDIA_REVISION_REQUIRED');
    assert.equal(readinessC.overall_status, 'BLOCKED', 'Readiness service must report BLOCKED');
    assert.ok(readinessC.blockers.includes('INLINE_MEDIA_REVISION_REQUIRED'), 'Failure codes must include INLINE_MEDIA_REVISION_REQUIRED');
  });

  // ------------------------------------------------------------------------
  // Case D: New image selected for slot, old approval does NOT apply to new version
  // ------------------------------------------------------------------------
  // Replace featured cover with ast_cover_v2_new
  await replaceSlotMedia(db, {
    articleId,
    slotKey: 'featured',
    assetId: 'ast_cover_v2_new',
    altText: 'Cover baru arsitektur tropis'
  });

  const stateD = await getArticleReviewState(db, articleId);

  test('D: New image selected for slot, old approval does NOT apply to new version (STALE)', () => {
    // The previous approval was for ast_cover_v1; now active is ast_cover_v2_new
    assert.equal(stateD.media_slots['featured'].active_asset?.asset_id, 'ast_cover_v2_new', 'Active asset must be the new asset');
    assert.equal(stateD.media_slots['featured'].status, 'STALE', 'Slot status must be STALE (needs decision for new version)');
    // Text approval remains completely intact!
    assert.equal(stateD.text.status, 'APPROVED', 'Text approval must NOT be invalidated by changing image');
    // Inline slot 1 remains approved
    assert.equal(stateD.media_slots['s1_denah'].status, 'APPROVED', 'Other slots must not be affected');
    assert.equal(stateD.overall.can_publish, false, 'Publish remains blocked until new cover is approved');
  });

  // ------------------------------------------------------------------------
  // Case E: Naskah and all media approved -> is_ready = 1, can_publish = true
  // ------------------------------------------------------------------------
  // Approve new cover
  await recordMediaApproval(db, { articleId, slotKey: 'featured', assetId: 'ast_cover_v2_new', approvedBy: 'Chief Editor' });
  // Approve inline slot 2 (resolved revision)
  await recordMediaApproval(db, { articleId, slotKey: 's2_diagram', assetId: 'ast_inline_2', approvedBy: 'Chief Editor' });

  const stateE = await getArticleReviewState(db, articleId);
  const readinessE = await evaluateArticleReadiness(db, articleId);
  if (!readinessE.is_ready) {
    console.log('Case E Debug Blockers:', readinessE.blockers, 'Checks:', readinessE.checks);
    const { evaluateArticleDoDFromDb } = await import('../src/lib/editorial/article-definition-of-done.ts');
    const dod = await evaluateArticleDoDFromDb(db, articleId).catch((e) => ({ error: String(e) }));
    console.log('DOD_DEBUG', JSON.stringify({
      error: dod.error,
      gateA: dod.gateA?.status,
      gateB: dod.gateB?.status,
      failA: (dod.gateA?.checks || []).filter((c) => !c.passed).map((c) => `${c.id}|${c.message}`),
      failB: (dod.gateB?.checks || []).filter((c) => !c.passed).map((c) => `${c.id}|${c.message}`),
      reasonsB: dod.gateB?.blockingReasons
    }, null, 2));
  }

  test('E: Naskah and all media approved -> is_ready = 1, can_publish = true', () => {
    assert.equal(stateE.text.status, 'APPROVED', 'Text must be APPROVED');
    assert.equal(stateE.media_slots['featured'].status, 'APPROVED', 'Featured must be APPROVED');
    assert.equal(stateE.media_slots['s1_denah'].status, 'APPROVED', 'Inline 1 must be APPROVED');
    assert.equal(stateE.media_slots['s2_diagram'].status, 'APPROVED', 'Inline 2 must be APPROVED');
    assert.equal(stateE.overall.can_publish, true, 'Overall can_publish must be true');
    assert.equal(stateE.overall.blockers.length, 0, 'There must be zero blockers');
    assert.equal(Boolean(readinessE.is_ready), true, 'Readiness is_ready must be true');
    assert.equal(readinessE.overall_status, 'READY_TO_SCHEDULE', 'Readiness overall_status must be READY_TO_SCHEDULE');
  });

  // ------------------------------------------------------------------------
  // Case F: Publish blocked if any required media is unapproved
  // ------------------------------------------------------------------------
  // Attach a new 3rd inline image that has never been approved
  await db
    .prepare(
      `INSERT INTO article_media (article_id, asset_id, role, slot_key, is_active, sort_order)
       VALUES (10000, 'ast_inline_1', 'inline', 's3_foyer', 1, 3)`
    )
    .run();

  const stateF = await getArticleReviewState(db, articleId);

  test('F: Publish blocked if any required media is unapproved', () => {
    assert.equal(stateF.media_slots['s3_foyer'].status, 'NEEDS_DECISION', 'New unapproved slot must be NEEDS_DECISION');
    assert.equal(stateF.overall.can_publish, false, 'can_publish must be false when slot is unapproved');
    assert.ok(stateF.overall.blockers.includes('MEDIA_NOT_APPROVED'), 'Blockers must include MEDIA_NOT_APPROVED');
  });

  // ------------------------------------------------------------------------
  // Case G: Revision requests appear correctly in Approval Inbox projection
  // ------------------------------------------------------------------------
  // Request revision on s3_foyer
  await recordMediaRevisionRequest(db, {
    articleId,
    slotKey: 's3_foyer',
    requestedBy: 'Owner',
    reason: 'Foto foyer terlalu sempit, ambil sudut bukaan lebih lebar.'
  });

  const inboxProjection = await getApprovalInboxProjection(db, { status: 'REVISION_REQUESTED' });
  const mediaRevisionItem = inboxProjection.items.find(
    (item) => item.type === 'media' && item.status === 'REVISION_REQUESTED'
  );
  const articleRevisionItem = inboxProjection.items.find(
    (item) => item.type === 'article' && item.status === 'REVISION_REQUESTED'
  );

  test('G: Revision requests appear correctly in Approval Inbox', () => {
    assert.ok(mediaRevisionItem, 'Media revision request must appear in Approval Inbox items');
    assert.equal(mediaRevisionItem.type, 'media', 'Item type must be media');
    assert.equal(mediaRevisionItem.status, 'REVISION_REQUESTED', 'Item status must be REVISION_REQUESTED');
    assert.equal(mediaRevisionItem.statusLabel, 'Minta Revisi', "Status label must be 'Minta Revisi'");
    assert.ok(mediaRevisionItem.detailUrl.includes('/admin/preview/'), 'detailUrl must lead to preview page');
    assert.ok(articleRevisionItem, 'Article text revision request also projects to inbox');
  });

  // ------------------------------------------------------------------------
  // Case H: Audit ledger preserves all historical approval records (append-only)
  // ------------------------------------------------------------------------
  const auditRowsRes = await db
    .prepare('SELECT id, article_id, approval_status, notes, created_at FROM article_editorial_approvals WHERE article_id = ? ORDER BY id ASC')
    .bind(articleId)
    .all();
  const auditRows = auditRowsRes.results || [];

  test('H: Audit ledger preserves all historical approval records (append-only)', () => {
    assert.ok(auditRows.length >= 5, `Audit ledger must contain all appended events (found: ${auditRows.length})`);

    const hasApprovedText = auditRows.some((r) => r.approval_status === 'APPROVED' && r.notes?.includes('Naskah'));
    const hasRejectedCover = auditRows.some((r) => r.approval_status === 'REJECTED' && r.notes?.includes('featured'));
    const hasRejectedText = auditRows.some((r) => r.approval_status === 'REJECTED' && r.notes?.includes('Joko'));
    const hasRejectedInline = auditRows.some((r) => r.approval_status === 'REJECTED' && r.notes?.includes('s2_diagram'));

    assert.ok(hasApprovedText, 'Must preserve approved text audit log');
    assert.ok(hasRejectedCover, 'Must preserve rejected cover audit log');
    assert.ok(hasRejectedText, 'Must preserve rejected text audit log');
    assert.ok(hasRejectedInline, 'Must preserve rejected inline audit log');

    // Verify monotonic IDs
    for (let i = 1; i < auditRows.length; i++) {
      assert.ok(auditRows[i].id > auditRows[i - 1].id, 'Audit IDs must be strictly monotonically increasing');
    }
  });

  console.log(`\n🎉 ALL ${passed}/${total} CMS ARTICLE & MEDIA REVISION UX TEST CASES PASSED PERFECTLY!\n`);
}

runTestSuite().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
