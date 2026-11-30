import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { computeCanonicalContentHash, generatePublicationDnaMaterial } from '../src/lib/content-protection/publication-dna.ts';
import { screenAuthoredContentWithD1, screenTopicCandidateWithD1 } from '../src/lib/editorial/duplicate-prevention-service.ts';
import { reconcileUnifiedInventoryToD1 } from '../src/lib/editorial/topic-registry-service.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseSchema = `
  CREATE TABLE articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    content_md TEXT NOT NULL,
    content_html TEXT NOT NULL,
    category_id INTEGER,
    author_id INTEGER,
    status TEXT DEFAULT 'published' CHECK(status IN ('draft','published','scheduled')),
    focus_keyword TEXT,
    content_hash TEXT,
    published_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    manual_hold INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE publication_execution_receipts (receipt_id TEXT PRIMARY KEY);
`;

function adapter(sqlite) {
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      let args = [];
      const result = {
        bind(...next) { args = next; return result; },
        async all() { return { success: true, results: statement.all(...args) }; },
        async first() { return statement.get(...args) || null; },
        async run() { const r = statement.run(...args); return { success: true, meta: { changes: Number(r.changes) } }; }
      };
      return result;
    }
  };
}

function createMigratedDb() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(baseSchema);
  sqlite.exec(fs.readFileSync(path.join(root, 'db/migrations/0034_article_publication_dna.sql'), 'utf8'));
  sqlite.exec(fs.readFileSync(path.join(root, 'db/migrations/0042_unified_topic_lifecycle.sql'), 'utf8'));
  return { sqlite, db: adapter(sqlite) };
}

const candidate = {
  title: 'Atap Spandek Alternatif untuk Rumah',
  slug: 'atap-spandek-alternatif-rumah',
  focus_keyword: 'atap spandek pilihan rumah',
  search_intent: 'Informational',
  content_angle: 'Perbandingan material'
};

// A missing source is a blocker, while a complete empty schema is a distinct ALLOW.
const missing = await screenTopicCandidateWithD1(null, candidate);
assert.equal(missing.action, 'BLOCK');
assert.equal(missing.corpus_load_status, 'INCOMPLETE');
assert.equal(missing.conflict_type, 'd1_binding');

const empty = createMigratedDb();
const emptyResult = await screenTopicCandidateWithD1(empty.db, candidate);
assert.equal(emptyResult.action, 'ALLOW');
assert.equal(emptyResult.corpus_load_status, 'COMPLETE');
assert.equal(emptyResult.corpus_record_count, 0);
assert.equal(emptyResult.screening_stage, 'PRE_AUTHORING_METADATA');
empty.sqlite.close();

const invalidResponse = await screenTopicCandidateWithD1({
  prepare() { return { async all() { return { success: false, results: [] }; } }; }
}, candidate);
assert.equal(invalidResponse.action, 'BLOCK');
assert.equal(invalidResponse.corpus_load_status, 'INCOMPLETE');
const missingArticleColumns = await screenTopicCandidateWithD1({
  prepare(sql) {
    return { async all() {
      if (/FROM articles/i.test(sql)) throw new Error('no topic_id column');
      return { success: true, results: [] };
    } };
  }
}, candidate);
assert.equal(missingArticleColumns.action, 'BLOCK');
assert.equal(missingArticleColumns.conflict_type, 'articles');

const { sqlite, db } = createMigratedDb();
const authoredText = 'Atap spandek menghadapi panas dan hujan. Pemeriksaan lapisan, rangka, kemiringan, sambungan, dan ventilasi membantu menilai kebutuhan atap rumah secara tepat. '.repeat(5);
sqlite.prepare(`INSERT INTO articles (id,slug,title,content_md,content_html,status,focus_keyword)
  VALUES (61,?,?,?,?, 'published', ?)`)
  .run('atap-spandek-existing-fixture', 'TEST FIXTURE ONLY: roof article', authoredText, '<p>fixture</p>', 'atap metal fixture');

const metadata = await screenTopicCandidateWithD1(db, { ...candidate, content_md: authoredText });
assert.equal(metadata.action, 'ALLOW');
assert.equal(metadata.screening_stage, 'PRE_AUTHORING_METADATA');
assert.ok(!metadata.matches.some((m) => m.layer === 'LAYER_4_CONTENT_DNA'), 'Pre-authoring screen must not run DNA');

const missingCoverage = await screenAuthoredContentWithD1(db, { ...candidate, content_md: authoredText });
assert.equal(missingCoverage.action, 'BLOCK');
assert.equal(missingCoverage.conflict_type, 'DNA_COVERAGE_INCOMPLETE');

const dna = generatePublicationDnaMaterial(authoredText);
sqlite.prepare('UPDATE articles SET content_hash = ? WHERE id = 61').run(dna.publishedContentHash);
sqlite.prepare(`INSERT INTO article_dna_signatures (
  dna_id, version_key, article_id, provenance_class, content_hash_contract, source_fidelity,
  published_content_hash, canonical_slug, canonical_url, dna_version, normalization_version,
  shingle_version, minhash_version, normalized_text_hash, block_hashes_json,
  minhash_signature_json, structural_signature_json, generator_version
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run('dna-test-61', 'fixture:61', 61, 'FULL_PROVENANCE', 'canonical-markdown-sha256-v1',
    'BYTE_EXACT_HASH_VERIFIED', dna.publishedContentHash, 'atap-spandek-existing-fixture',
    'https://example.invalid/fixture', dna.dnaVersion, dna.normalizationVersion, dna.shingleVersion,
    dna.minhashVersion, dna.normalizedTextHash, dna.blockHashesJson, dna.minhashSignatureJson,
    dna.structuralSignatureJson, dna.generatorVersion);

const authored = await screenAuthoredContentWithD1(db, {
  ...candidate, title: 'Evaluasi material atap tropis', slug: 'evaluasi-material-atap-tropis',
  focus_keyword: 'evaluasi atap tropis', content_md: authoredText
});
assert.equal(authored.action, 'BLOCK');
assert.equal(authored.corpus_load_status, 'COMPLETE');
assert.equal(authored.screening_stage, 'POST_AUTHORING_DNA');
assert.ok(authored.matches.some((m) => m.conflict_type === 'CONTENT_DNA_SHINGLE_OVERLAP'));

sqlite.prepare(`INSERT INTO articles (id,slug,title,content_md,content_html,status,focus_keyword)
  VALUES (62,?,?,?,?, 'draft', ?)`)
  .run('lighting-layout-draft-fixture', 'TEST FIXTURE ONLY: lighting draft',
    'Rencana pencahayaan ruang keluarga mencakup distribusi lampu, temperatur warna, dan kontrol sirkuit. '.repeat(4),
    '<p>fixture</p>', 'pencahayaan ruang');
const publishedCoverageOnly = await screenAuthoredContentWithD1(db, {
  title: 'Tata pencahayaan ruang keluarga', slug: 'tata-pencahayaan-ruang-keluarga',
  focus_keyword: 'pencahayaan ruang keluarga', search_intent: 'Informational',
  content_angle: 'Perencanaan lampu',
  content_md: 'Perencanaan lampu ruang membahas temperatur warna, distribusi luminansi, sakelar, dan pengendalian energi. '.repeat(5)
});
assert.equal(publishedCoverageOnly.corpus_load_status, 'COMPLETE', 'Unpublished drafts do not require publication DNA signatures.');

const staleContent = 'Revisi isi artikel atap tropis dengan pembahasan sambungan dan ventilasi. '.repeat(5);
const staleDna = generatePublicationDnaMaterial(staleContent);
sqlite.prepare(`INSERT INTO articles (id,slug,title,content_md,content_html,status,focus_keyword,content_hash)
  VALUES (63,?,?,?,?, 'published', ?, 'historical-hash-does-not-match-current')`)
  .run('artikel-dengan-dna-kedaluwarsa', 'Artikel dengan DNA kedaluwarsa', staleContent, '<p>fixture</p>', 'atap tropis');
sqlite.prepare(`INSERT INTO article_dna_signatures (
  dna_id, version_key, article_id, provenance_class, content_hash_contract, source_fidelity,
  published_content_hash, canonical_slug, canonical_url, dna_version, normalization_version,
  shingle_version, minhash_version, normalized_text_hash, block_hashes_json,
  minhash_signature_json, structural_signature_json, generator_version
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run('dna-test-stale-63', 'fixture:stale:63', 63, 'PARTIAL_HISTORICAL_PROVENANCE', 'canonical-markdown-sha256-v1',
    'BYTE_EXACT_HASH_VERIFIED', staleDna.publishedContentHash, 'artikel-dengan-dna-kedaluwarsa',
    'https://example.invalid/stale-fixture', staleDna.dnaVersion, staleDna.normalizationVersion,
    staleDna.shingleVersion, staleDna.minhashVersion, staleDna.normalizedTextHash, staleDna.blockHashesJson,
    staleDna.minhashSignatureJson, staleDna.structuralSignatureJson, staleDna.generatorVersion);
const staleCoverage = await screenAuthoredContentWithD1(db, { ...candidate, content_md: authoredText });
assert.equal(staleCoverage.action, 'BLOCK');
assert.equal(staleCoverage.conflict_type, 'DNA_COVERAGE_INCOMPLETE', 'A structurally valid MinHash for older content cannot cover the current article hash.');

// Current-content revalidation covers a historical hash mismatch only while the
// signature still matches the article's current canonical Markdown bytes.
sqlite.prepare("UPDATE articles SET status='draft' WHERE id=63").run();
const revalidatedContent = 'TEST FIXTURE ONLY: Revalidated current article content about seasonal ceramic moisture behavior. '.repeat(5);
const revalidatedHash = computeCanonicalContentHash(revalidatedContent);
const priorHistoricalHash = 'a'.repeat(64);
const revalidatedDna = generatePublicationDnaMaterial(revalidatedContent);
sqlite.prepare(`INSERT INTO articles (id,slug,title,content_md,content_html,status,focus_keyword,content_hash)
  VALUES (64,?,?,?,?, 'published', ?, ?)`)
  .run('current-revalidation-fixture', 'TEST FIXTURE ONLY: seasonal ceramic moisture', revalidatedContent,
    '<p>fixture</p>', 'ceramic moisture fixture', priorHistoricalHash);
sqlite.prepare(`INSERT INTO article_dna_signatures (
  dna_id, version_key, article_id, provenance_class, content_hash_contract, source_fidelity,
  published_content_hash, approved_content_hash, canonical_slug, canonical_url, dna_version,
  normalization_version, shingle_version, minhash_version, normalized_text_hash,
  block_hashes_json, minhash_signature_json, structural_signature_json, generator_version
) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run('dna-test-current-revalidation-64',
    `revalidation:current:64:${revalidatedHash}:prior:${priorHistoricalHash}`, 64,
    'CURRENT_CONTENT_REVALIDATION', 'canonical-markdown-sha256-v1', 'BYTE_EXACT_HASH_VERIFIED',
    revalidatedHash, 'current-revalidation-fixture', 'https://example.invalid/current-revalidation-fixture',
    revalidatedDna.dnaVersion, revalidatedDna.normalizationVersion, revalidatedDna.shingleVersion,
    revalidatedDna.minhashVersion, revalidatedDna.normalizedTextHash, revalidatedDna.blockHashesJson,
    revalidatedDna.minhashSignatureJson, revalidatedDna.structuralSignatureJson, revalidatedDna.generatorVersion);
const currentRevalidationCoverage = await screenAuthoredContentWithD1(db, {
  ...candidate, title: 'TEST FIXTURE ONLY: seasonal ceramic overview', slug: 'seasonal-ceramic-overview-fixture',
  focus_keyword: 'ceramic moisture seasonal fixture', content_md: 'A completely distinct fixture about ceramic moisture and seasonal changes. '.repeat(6)
});
assert.notEqual(currentRevalidationCoverage.conflict_type, 'DNA_COVERAGE_INCOMPLETE',
  'Explicit current-content DNA covers a historical hash mismatch without approval provenance.');
sqlite.prepare('UPDATE articles SET content_md=? WHERE id=64').run(revalidatedContent + ' Changed after revalidation.');
const staleRevalidationCoverage = await screenAuthoredContentWithD1(db, {
  ...candidate, title: 'TEST FIXTURE ONLY: distinct stale revalidation check', slug: 'stale-current-revalidation-check',
  focus_keyword: 'different stale fixture', content_md: 'Different current body for the fail-closed stale revalidation test. '.repeat(6)
});
assert.equal(staleRevalidationCoverage.action, 'BLOCK');
assert.equal(staleRevalidationCoverage.conflict_type, 'DNA_COVERAGE_INCOMPLETE',
  'A revalidation signature cannot cover article content changed after its current hash was calculated.');

// Active reservation and in-flight topic identities both stop matching dispatch.
sqlite.prepare(`INSERT INTO editorial_topics (
  topic_id, canonical_topic_key, category_id, candidate_title, canonical_slug, focus_keyword,
  lifecycle_status, environment_scope, is_test_fixture
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`)
  .run('TOPIC-RESERVED', 'reserved-roof', 1, 'Atap Spandek Pilihan Rumah', 'atap-spandek-pilihan-rumah',
    'atap spandek pilihan rumah', 'RESERVED', 'production');
sqlite.prepare(`INSERT INTO topic_reservations (
  reservation_id, topic_id, canonical_topic_key, angle_key, task_id, production_channel,
  lease_owner, lease_expires_at, idempotency_key, reservation_status
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`)
  .run('reservation-1', 'TOPIC-RESERVED', 'reserved-roof', 'primary', 'task-1', 'hermes',
    'maya', new Date(Date.now() + 60000).toISOString(), 'idempotency-1');
const reserved = await screenTopicCandidateWithD1(db, {
  ...candidate, title: 'Atap Spandek Pilihan Rumah', slug: 'atap-spandek-pilihan-rumah',
  focus_keyword: 'atap spandek pilihan rumah', topic_id: 'TOPIC-RESERVED'
});
assert.equal(reserved.action, 'BLOCK');
assert.equal(reserved.conflict_type, 'ACTIVE_RESERVATION');

sqlite.prepare(`INSERT INTO editorial_topics (
  topic_id, canonical_topic_key, category_id, candidate_title, canonical_slug, focus_keyword,
  lifecycle_status, environment_scope, is_test_fixture
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`)
  .run('TOPIC-IN-FLIGHT', 'inflight-roof', 1, 'Genteng Pasir untuk Atap Hunian', 'genteng-pasir-atap-hunian',
    'genteng pasir atap hunian', 'IN_WRITING', 'production');
const inFlight = await screenTopicCandidateWithD1(db, {
  ...candidate, title: 'Genteng Pasir untuk Atap Hunian', slug: 'genteng-pasir-atap-hunian',
  focus_keyword: 'genteng pasir atap hunian', topic_id: 'TOPIC-IN-FLIGHT'
});
assert.equal(inFlight.action, 'BLOCK');
assert.equal(inFlight.conflict_type, 'IN_FLIGHT_TOPIC_CONFLICT');

// Existing helper assigns a stable identity and only updates a local row on id+slug match.
const reconciliationInput = {
  productionArticles: [
    { id: 61, title: 'TEST FIXTURE ONLY: roof article', slug: 'atap-spandek-existing-fixture',
      focus_keyword: 'atap metal fixture', category_id: 1, status: 'published', environment: 'production' },
    { id: 62, title: 'TEST FIXTURE ONLY: shared roof', slug: 'shared-roof-fixture',
      focus_keyword: 'shared roof', category_id: 1, status: 'published', environment: 'production' }
  ],
  stagingArticles: [{ id: 61, title: 'TEST FIXTURE ONLY: different stage row', slug: 'different-stage-fixture',
    focus_keyword: 'different stage', category_id: 1, status: 'draft', environment: 'staging' },
  { id: 800, title: 'TEST FIXTURE ONLY: shared roof stage', slug: 'shared-roof-fixture',
    focus_keyword: 'shared roof', category_id: 1, status: 'draft', environment: 'staging' }],
  backlogTopics: []
};
const firstBackfill = await reconcileUnifiedInventoryToD1(db, reconciliationInput);
const countsAfterFirst = {
  topics: sqlite.prepare('SELECT COUNT(*) AS n FROM editorial_topics').get().n,
  identities: sqlite.prepare('SELECT COUNT(*) AS n FROM global_article_identity_map').get().n
};
const secondBackfill = await reconcileUnifiedInventoryToD1(db, reconciliationInput);
assert.equal(firstBackfill.identity_maps_upserted, secondBackfill.identity_maps_upserted);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM editorial_topics').get().n, countsAfterFirst.topics);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM global_article_identity_map').get().n, countsAfterFirst.identities);
const articleIdentity = sqlite.prepare('SELECT slug, topic_id, canonical_article_uid FROM articles WHERE id = 61').get();
assert.equal(articleIdentity.slug, 'atap-spandek-existing-fixture');
assert.ok(articleIdentity.topic_id && articleIdentity.canonical_article_uid);
const sharedIdentity = sqlite.prepare('SELECT staging_article_id, production_article_id FROM global_article_identity_map WHERE canonical_slug = ?').get('shared-roof-fixture');
assert.equal(sharedIdentity.production_article_id, 62);
assert.equal(sharedIdentity.staging_article_id, 800);
assert.equal(sqlite.prepare('SELECT topic_id FROM articles WHERE id=61').get().topic_id, articleIdentity.topic_id,
  'Staging ID collision must not overwrite an unrelated local production row');

console.log('UTLIS_REMEDIATION_RESULTS=PASS missing_source=BLOCK missing_column=BLOCK empty_corpus=COMPLETE_ALLOW failed_query=BLOCK preauthoring_skips_DNA=PASS postauthoring_requires_coverage=PASS DNA_match=BLOCK active_reservation=BLOCK in_flight=BLOCK reconciliation_idempotent=PASS environment_ids_separate=PASS');
sqlite.close();
