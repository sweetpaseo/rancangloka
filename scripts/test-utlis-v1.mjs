/**
 * scripts/test-utlis-v1.mjs
 * Targeted Verification Suite for UTLIS-V1 (Cases A through H + Reconciliation Preview)
 * Uses real SQLite engine via node:sqlite executing 0042_unified_topic_lifecycle.sql.
 * Zero paid API calls. Zero production DB writes.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

import {
  APPROVED_EDITORIAL_BACKLOG,
  PUBLISHED_ARTICLES_TAXONOMY_MAP,
  getContentStrategyCenterState,
  getDispatchableBacklogQueue,
  dispatchStrategyTaskPersistent
} from '../src/lib/editorial/content-strategy-center.ts';
import {
  previewInventoryReconciliation,
  reconcileUnifiedInventoryToD1,
  registerOrUpdateEditorialTopic,
  reserveTopicAtomically,
  recoverExpiredReservations,
  recordOwnerDuplicateOverride
} from '../src/lib/editorial/topic-registry-service.ts';
import { screenTopicCandidateWithD1 } from '../src/lib/editorial/duplicate-prevention-service.ts';
import {
  indexResearchEvidencePack,
  searchResearchRepository,
  recordResearchReuse
} from '../src/lib/editorial/research-repository-service.ts';
import { selectNextEligibleTopicFromD1 } from '../src/lib/editorial/seon-topic-selector.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

/**
 * Thin D1-compatible adapter over node:sqlite DatabaseSync.
 */
function createD1SqliteAdapter(sqliteDb) {
  return {
    prepare(sql) {
      const stmt = sqliteDb.prepare(sql);
      let boundArgs = [];
      const runner = {
        bind(...args) {
          boundArgs = args;
          return runner;
        },
        async first() {
          return stmt.get(...boundArgs) || null;
        },
        async all() {
          return { results: stmt.all(...boundArgs) || [], success: true };
        },
        async run() {
          const info = stmt.run(...boundArgs);
          return { success: true, meta: { changes: Number(info.changes || 0) } };
        }
      };
      return runner;
    }
  };
}

async function run() {
  console.log('🧪 Starting UTLIS-V1 Targeted Case Validation (Cases A–H)...\n');

  const sqlite = new DatabaseSync(':memory:');
  // Minimal base tables required by 0042 ALTER TABLE
  sqlite.exec(`
    CREATE TABLE articles (
      id INTEGER PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT,
      content_md TEXT NOT NULL DEFAULT '',
      content_html TEXT NOT NULL DEFAULT '',
      featured_image TEXT,
      image_alt TEXT,
      category_id INTEGER DEFAULT 1,
      author_id INTEGER DEFAULT 1,
      status TEXT DEFAULT 'draft',
      focus_keyword TEXT,
      content_hash TEXT,
      manual_hold INTEGER NOT NULL DEFAULT 0,
      published_at DATETIME,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE bridge_import_jobs (job_id TEXT PRIMARY KEY);
    CREATE TABLE article_dna_signatures (
      dna_id TEXT PRIMARY KEY,
      article_id INTEGER NOT NULL,
      minhash_signature_json TEXT NOT NULL
    );
  `);

  const migrationSql = fs.readFileSync(
    path.join(rootDir, 'db/migrations/0042_unified_topic_lifecycle.sql'),
    'utf8'
  );
  sqlite.exec(migrationSql);
  const db = createD1SqliteAdapter(sqlite);

  // Load real audit dumps + #10034 staging + 21 published taxonomy map
  const prodDump = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'storage/masters/audit_prod_articles_dump.json'), 'utf8')
  );
  const stagingDump = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'storage/masters/audit_staging_articles_dump.json'), 'utf8')
  );

  const prodSources = [
    ...prodDump.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      focus_keyword: null,
      category_id: a.category_id || 1,
      status: a.status,
      environment: 'production'
    })),
    ...PUBLISHED_ARTICLES_TAXONOMY_MAP.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      focus_keyword: a.keyword,
      category_id: a.categoryId,
      topic_family: a.topicFamily,
      status: 'published',
      environment: 'production'
    }))
  ];

  const stagingSources = [
    ...stagingDump.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      focus_keyword: null,
      category_id: a.category_id || 1,
      status: a.status,
      manual_hold: 1,
      environment: 'staging'
    })),
    {
      id: 10034,
      title: 'Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan',
      slug: 'panduan-membuat-patio-kerikil-taman-belakang-rumah',
      focus_keyword: 'patio kerikil taman belakang',
      category_id: 7,
      topic_family: 'gardening',
      status: 'draft',
      manual_hold: 1,
      environment: 'staging'
    }
  ];

  // Preview Reconciliation first
  console.log('1. Reconciliation Preview & Idempotent Backfill...');
  const preview = previewInventoryReconciliation({
    productionArticles: prodSources,
    stagingArticles: stagingSources,
    backlogTopics: APPROVED_EDITORIAL_BACKLOG,
    researchPacksCount: 1
  });
  assert.ok(preview.fixtures_isolated_count >= 5, 'Test fixtures/smoke tests must be isolated');
  assert.ok(
    preview.proposed_staged_in_review.includes('panduan-membuat-patio-kerikil-taman-belakang-rumah'),
    'Article #10034 must be detected as STAGED_IN_REVIEW'
  );

  // Load #10034 evidence pack for Phase 3 Research Repository check
  const pack10034 = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'storage/masters/art10034/evidence_pack.json'), 'utf8')
  );

  const backlogInputs = APPROVED_EDITORIAL_BACKLOG.map((b) => ({
    topic_id: b.topicId,
    category_id: b.categoryId,
    topic_family: b.topicFamily,
    candidate_title: b.title,
    canonical_slug: b.slug,
    focus_keyword: b.focusKeyword,
    search_intent: b.intentType,
    content_angle: b.archetype,
    seasonality: b.seasonality,
    estimated_word_count: b.estimatedWordCount,
    epis_score: b.topicId === 'TOPIC-DAY4-LIFESTYLE' ? 94.0 : 60.0
  }));

  const researchPackInput = {
    research_id: 'RES-10034-PATIO-KERIKIL',
    topic_id: 'TOPIC-DAY4-A',
    research_domain: 'EXTERIOR_PERMEABLE_DRAINAGE',
    topic_keywords: 'patio kerikil, geotekstil, resapan air hujan, sni 03-2453-2002',
    evidence_claims: (pack10034.claim_inventory || []).map((c) => ({
      claim_id: c.claim_id,
      statement: c.statement,
      support_level: c.support_level,
      standard_ref: c.source_id
    })),
    source_references: (pack10034.primary_sources || []).map((s) => ({
      source_id: s.source_id,
      title: s.title,
      publisher: s.publisher
    })),
    source_provenance: 'VERIFIED_PRIMARY',
    artifact_reference: 'storage/masters/art10034/evidence_pack.json'
  };

  // Run reconciliation twice to verify 100% idempotency
  const rec1 = await reconcileUnifiedInventoryToD1(db, {
    productionArticles: prodSources,
    stagingArticles: stagingSources,
    backlogTopics: backlogInputs,
    researchPacks: [researchPackInput]
  });
  const rec2 = await reconcileUnifiedInventoryToD1(db, {
    productionArticles: prodSources,
    stagingArticles: stagingSources,
    backlogTopics: backlogInputs,
    researchPacks: [researchPackInput]
  });
  assert.equal(rec1.identity_maps_upserted, rec2.identity_maps_upserted, 'Backfill must be idempotent');
  console.log(`   ✅ PASS: Reconciled ${rec1.topics_upserted} topics, ${rec1.identity_maps_upserted} global article identities, ${rec1.fixtures_isolated} fixtures isolated.`);

  // CASE A: TOPIC-DAY4-A / Article #10034 must be STAGED_IN_REVIEW from D1 & never re-dispatched
  console.log('Case A: TOPIC-DAY4-A / #10034 STAGED_IN_REVIEW Persistence & Non-Dispatch');
  const strategyState = await getContentStrategyCenterState(db, { ENVIRONMENT: 'staging' });
  const day4aQueueItem = strategyState.priorityQueue.find((q) => q.topicId === 'TOPIC-DAY4-A');
  assert.equal(day4aQueueItem?.pipelineStage, 'STAGED_IN_REVIEW', 'TOPIC-DAY4-A must be STAGED_IN_REVIEW from D1');
  const dispatchable = getDispatchableBacklogQueue(strategyState.priorityQueue);
  assert.ok(!dispatchable.some((d) => d.topicId === 'TOPIC-DAY4-A'), 'TOPIC-DAY4-A must be excluded from dispatchable queue');
  const retryReserveA = await reserveTopicAtomically(db, {
    topic_id: 'TOPIC-DAY4-A',
    task_id: 'task-retry-a',
    production_channel: 'hermes',
    lease_owner: 'maya',
    idempotency_key: 'idemp_case_a_retry'
  });
  assert.equal(retryReserveA.reserved, false, 'TOPIC-DAY4-A cannot be reserved or re-dispatched after restart/retry');
  console.log('   ✅ PASS: TOPIC-DAY4-A locked as STAGED_IN_REVIEW in D1 and blocked from re-dispatch.');

  // CASE B: TOPIC-DAY6-A vs Production ID #6 (Rekayasa Ventilasi Silang Alami)
  console.log('Case B: TOPIC-DAY6-A Duplicate Screening against Production ID #6');
  const day6Screening = await screenTopicCandidateWithD1(db, {
    title: 'Ventilasi Silang Rumah Tropis: Menata Posisi Jendela dan Ventilasi Udara agar Sejuk Tanpa AC',
    slug: 'prinsip-ventilasi-silang-rumah-tropis-alami',
    focus_keyword: 'ventilasi silang rumah tropis',
    search_intent: 'Informational',
    content_angle: 'Troubleshooting'
  });
  assert.ok(!day6Screening.is_allowed, 'TOPIC-DAY6-A must be flagged (REVIEW or BLOCK) against Prod ID #6');
  assert.ok(
    day6Screening.matched_title?.toLowerCase().includes('ventilasi silang'),
    `Matched title must point to Prod ID #6, got: ${day6Screening.matched_title}`
  );
  console.log(`   ✅ PASS: TOPIC-DAY6-A flagged (${day6Screening.action}) against "${day6Screening.matched_title}" (score=${day6Screening.highest_similarity_score}).`);

  // CASE C: TOPIC-DAY4-LIFESTYLE screened against ALL inventory (prod + staging + drafts)
  console.log('Case C: TOPIC-DAY4-LIFESTYLE Full Corpus Screening');
  const lifestyleScreening = await screenTopicCandidateWithD1(db, {
    topic_id: 'TOPIC-DAY4-LIFESTYLE',
    title: 'Panduan Merawat Rumah Tropis Bebas Lembap dan Bau Apek saat Musim Hujan: Rutinitas Mingguan Pemilik Rumah',
    slug: 'panduan-merawat-rumah-bebas-lembap-dan-bau-apek',
    focus_keyword: 'merawat rumah musim hujan',
    search_intent: 'Practical How-To',
    content_angle: 'Rutinitas Mingguan Pemilik Rumah'
  });
  assert.equal(lifestyleScreening.action, 'ALLOW', 'TOPIC-DAY4-LIFESTYLE must be ALLOW against full inventory');
  console.log('   ✅ PASS: TOPIC-DAY4-LIFESTYLE cleared full corpus (Production + Staging + Drafts) as ALLOW.');

  // CASE D: Concurrent Dispatch from Hermes and Loka Bridge -> Only ONE active reservation allowed
  console.log('Case D: Concurrent Dispatch Atomic Reservation (Hermes vs Loka Bridge)');
  const [resHermes, resBridge] = await Promise.all([
    reserveTopicAtomically(db, {
      topic_id: 'TOPIC-DAY4-LIFESTYLE',
      task_id: 'task-hermes-lifestyle-1',
      production_channel: 'hermes',
      lease_owner: 'maya',
      idempotency_key: 'idemp_concurrent_hermes_1'
    }),
    reserveTopicAtomically(db, {
      topic_id: 'TOPIC-DAY4-LIFESTYLE',
      task_id: 'task-bridge-lifestyle-2',
      production_channel: 'loka_bridge',
      lease_owner: 'loka_bridge_device',
      idempotency_key: 'idemp_concurrent_bridge_2'
    })
  ]);
  const successCount = [resHermes.reserved, resBridge.reserved].filter(Boolean).length;
  assert.equal(successCount, 1, 'Exactly ONE concurrent reservation must succeed');
  console.log(`   ✅ PASS: Concurrent race resolved cleanly (Hermes=${resHermes.reserved}, LokaBridge=${resBridge.reserved}).`);

  // CASE E: Multi-Angle Editorial Policy (same keyword, distinct intent & angle, up to 5)
  console.log('Case E: Multi-Angle Editorial Policy (Same Keyword, Distinct Angle & Intent)');
  const angle2Reg = await registerOrUpdateEditorialTopic(
    db,
    {
      topic_id: 'TOPIC-PATIO-KERIKIL-ANGLE-2',
      canonical_topic_key: 'patio-kerikil-taman-belakang',
      angle_key: 'budget_material_comparison',
      angle_index: 2,
      category_id: 5,
      topic_family: 'gardening',
      candidate_title: 'Perbandingan Jenis Batu Koral Sikat vs Batu Split untuk Teras Halaman Belakang',
      canonical_slug: 'perbandingan-batu-koral-sikat-vs-batu-split-teras',
      focus_keyword: 'patio kerikil taman belakang',
      search_intent: 'Commercial Investigation',
      content_angle: 'Perbandingan Ketahanan & Perawatan Material Batu'
    },
    'seon'
  );
  assert.equal(angle2Reg.success, true, 'Legitimate distinct angle on same keyword must be ALLOWED');
  console.log('   ✅ PASS: Distinct multi-angle candidate accepted without false-positive block.');

  // CASE F: Irwan Research Repository Discovery, Freshness & Reuse
  console.log('Case F: Irwan Research Repository Discovery, Freshness & Reuse');
  const foundResearch = await searchResearchRepository(db, { query: 'geotekstil' });
  assert.equal(foundResearch.length, 1, 'Research pack RES-10034 must be discoverable by claim/keyword');
  assert.equal(foundResearch[0].freshness_status, 'FRESH', 'Research pack must be FRESH');
  const reuseRes = await recordResearchReuse(db, 'RES-10034-PATIO-KERIKIL', 'TOPIC-PATIO-KERIKIL-ANGLE-2', 'irwan', 'Reused gravel grading references for Angle 2');
  assert.equal(reuseRes.allowed, true, 'Fresh research must be reusable');
  assert.equal(reuseRes.reuse_count, 1, 'Reuse count must increment to 1');
  console.log('   ✅ PASS: Research pack indexed, verified FRESH, and reused with audit trail.');

  // CASE G: Stale Lease Recovery & Active Lease Protection
  console.log('Case G: Lease Recovery & Active Lease Protection');
  // Unexpired active lease must NOT be recovered
  const prematureRecover = await recoverExpiredReservations(db, 'recovery_worker', new Date().toISOString());
  assert.equal(prematureRecover.recovered_count, 0, 'Active unexpired reservation must NOT be released');
  // Simulated future time beyond 120-min TTL MUST recover expired lease
  const futureIso = new Date(Date.now() + 180 * 60 * 1000).toISOString();
  const expiredRecover = await recoverExpiredReservations(db, 'recovery_worker', futureIso);
  assert.equal(expiredRecover.recovered_count, 1, 'Expired stale lease must be recovered safely');
  console.log('   ✅ PASS: Active leases protected; expired stale leases safely recovered.');

  // CASE H: Manual Owner Article + Override Audit Trail
  console.log('Case H: Manual Owner Article & Duplicate Override Audit');
  const ownerManual = await registerOrUpdateEditorialTopic(
    db,
    {
      topic_id: 'TOPIC-OWNER-MANUAL-1',
      category_id: 4,
      candidate_title: 'Catatan Pemilik: Memilih Tanaman Indoor Pembersih Udara untuk Ruang Tamu',
      canonical_slug: 'tanaman-indoor-pembersih-udara-ruang-tamu',
      focus_keyword: 'tanaman indoor ruang tamu',
      discovery_source: 'MANUAL_OWNER',
      proposing_staff: 'owner',
      lifecycle_status: 'EDITORIAL_REVIEW'
    },
    'owner'
  );
  assert.equal(ownerManual.success, true, 'Manual Owner topic must register cleanly');
  const overrideRes = await recordOwnerDuplicateOverride(db, 'TOPIC-OWNER-MANUAL-1', 'owner', 'Manual Owner editorial priority exception');
  assert.equal(overrideRes.success, true, 'Owner override must be recorded in decision history');
  console.log('   ✅ PASS: Manual Owner article integrated into Topic Registry with override audit trail.');

  console.log('\n======================================================');
  console.log('🎉 ALL UTLIS-V1 CASES (A–H) VERIFIED 100%!');
  console.log('======================================================');
}

run().catch((err) => {
  console.error('❌ UTLIS-V1 Test Failed:', err);
  process.exit(1);
});
