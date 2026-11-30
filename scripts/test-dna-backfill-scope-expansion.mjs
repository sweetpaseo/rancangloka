import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { computeCanonicalContentHash } from '../src/lib/content-protection/publication-dna.ts';
import { runPublicationDnaBackfill } from './backfill-publication-dna.js';

const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE articles (
    id INTEGER PRIMARY KEY, slug TEXT NOT NULL, status TEXT NOT NULL,
    content_hash TEXT NOT NULL, content_md TEXT NOT NULL, published_at TEXT NOT NULL
  );
  CREATE TABLE article_editorial_approvals (
    id INTEGER PRIMARY KEY, article_id INTEGER, approval_status TEXT,
    approved_content_hash TEXT, approved_asset_id TEXT, created_at TEXT
  );
  CREATE TABLE publication_execution_receipts (
    receipt_id TEXT, execution_id TEXT, article_id INTEGER, content_hash TEXT,
    actual_published_at TEXT, featured_asset_id TEXT
  );
`);
const markdown = 'TEST FIXTURE ONLY. A genuinely hashed local article body for a DNA planner test. '.repeat(4);
const contentHash = computeCanonicalContentHash(markdown);
db.prepare('INSERT INTO articles VALUES (?, ?, ?, ?, ?, ?)')
  .run(202, 'dna-planner-fixture', 'published', contentHash, markdown, '2026-01-01T00:00:00Z');
db.prepare('INSERT INTO article_editorial_approvals VALUES (?, ?, ?, ?, ?, ?)')
  .run(1, 202, 'APPROVED', contentHash, null, '2026-01-02T00:00:00Z');
db.prepare('INSERT INTO publication_execution_receipts VALUES (?, ?, ?, ?, ?, ?)')
  .run('receipt-fixture-202', 'exec-fixture-202', 202, contentHash, '2026-01-03T00:00:00Z', null);
db.prepare('INSERT INTO articles VALUES (?, ?, ?, ?, ?, ?)')
  .run(203, 'draft-dna-fixture', 'draft', contentHash, markdown, '2026-01-04T00:00:00Z');

const noManifest = await runPublicationDnaBackfill({ db, articleIds: [202] });
assert.equal(noManifest.plans.length, 1);
assert.equal(noManifest.plans[0].planned_action, 'BLOCKED_PROVENANCE_MANIFEST_MISSING');
assert.equal(noManifest.allValid, false);

const manifest = [{
  article_id: 202,
  provenance_class: 'FULL_PROVENANCE',
  content_hash_contract: 'canonical-markdown-sha256-v1'
}];
const planned = await runPublicationDnaBackfill({ db, articleIds: [202], provenanceManifest: manifest });
assert.equal(planned.plans.length, 1);
assert.equal(planned.plans[0].planned_action, 'WOULD_INSERT');
assert.equal(planned.plans[0].hash_verification, 'PASS_BYTE_EXACT_MATCH');
assert.equal(planned.plans[0].version_key, 'receipt:receipt-fixture-202');
assert.equal(planned.mode, 'DRY_RUN');
const revalidationMarkdown = 'TEST FIXTURE ONLY: current article content with a transparently retained historical hash discrepancy. '.repeat(4);
const revalidationCurrentHash = computeCanonicalContentHash(revalidationMarkdown);
const revalidationHistoricalHash = 'b'.repeat(64);
db.prepare('INSERT INTO articles VALUES (?, ?, ?, ?, ?, ?)')
  .run(204, 'current-content-revalidation-fixture', 'published', revalidationHistoricalHash,
    revalidationMarkdown, '2026-01-05T00:00:00Z');
const revalidationPlan = await runPublicationDnaBackfill({
  db,
  articleIds: [204],
  provenanceManifest: [{
    article_id: 204,
    provenance_class: 'CURRENT_CONTENT_REVALIDATION',
    content_hash_contract: 'canonical-markdown-sha256-v1'
  }]
});
assert.equal(revalidationPlan.plans[0].planned_action, 'WOULD_INSERT');
assert.equal(revalidationPlan.plans[0].provenance_class, 'CURRENT_CONTENT_REVALIDATION');
assert.equal(revalidationPlan.plans[0].current_content_hash, revalidationCurrentHash);
assert.equal(revalidationPlan.plans[0].historical_content_hash, revalidationHistoricalHash);
assert.equal(revalidationPlan.plans[0].snapshot.approvedContentHash, null);
assert.equal(revalidationPlan.plans[0].snapshot.receiptId, null);
assert.match(revalidationPlan.plans[0].version_key, /:prior:b{64}$/);
assert.equal(revalidationPlan.mode, 'DRY_RUN');
const draftPlan = await runPublicationDnaBackfill({
  db,
  articleIds: [203],
  provenanceManifest: [{
    article_id: 203,
    provenance_class: 'FULL_PROVENANCE',
    content_hash_contract: 'canonical-markdown-sha256-v1'
  }]
});
assert.equal(draftPlan.plans[0].planned_action, 'BLOCKED_NOT_PUBLISHED');
assert.equal(draftPlan.plans[0].hash_verification, 'NOT_RUN');
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name='article_dna_signatures'").get().n, 0,
  'planner must not create or write signature rows');

console.log('DNA_BACKFILL_SCOPE_TEST=PASS explicit_scope=required provenance_manifest=required content_hash_verified=PASS draft_ineligible=PASS dry_run_only=PASS');
db.close();
