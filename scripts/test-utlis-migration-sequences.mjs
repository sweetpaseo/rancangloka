import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

process.argv[2] = '--self-test';
const { assessSchemaCompatibility, collectMigrationSchemaRequirements } =
  await import('./check-d1-migration-readiness.mjs');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const migrationDir = path.join(root, 'db', 'migrations');
const articleBaseline = `
  CREATE TABLE articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    content_md TEXT NOT NULL,
    content_html TEXT NOT NULL,
    featured_image TEXT,
    image_alt TEXT,
    category_id INTEGER,
    author_id INTEGER,
    status TEXT DEFAULT 'published' CHECK(status IN ('draft','published','scheduled')),
    views INTEGER DEFAULT 0,
    reading_time_minutes INTEGER DEFAULT 3,
    key_takeaways TEXT,
    focus_keyword TEXT,
    content_hash TEXT,
    is_featured INTEGER DEFAULT 0,
    is_trending INTEGER DEFAULT 0,
    published_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_sponsored INTEGER DEFAULT 0,
    disable_internal_links INTEGER DEFAULT 0,
    created_at DATETIME,
    manual_hold INTEGER NOT NULL DEFAULT 0,
    manual_hold_reason TEXT DEFAULT NULL,
    manual_hold_at DATETIME DEFAULT NULL,
    manual_hold_by TEXT DEFAULT NULL
  );
  CREATE TABLE publication_execution_receipts (receipt_id TEXT PRIMARY KEY);
`;

const pending = {
  staging: [
    '0033_internal_link_engine.sql', '0034_article_publication_dna.sql',
    '0035_product_decision_engine.sql', '0036_product_review_desk.sql',
    '0037_reference_url_intake.sql', '0038_lokabridge_ingest_receipts.sql',
    '0039_lokabridge_studio_orchestrator.sql', '0040_modular_article_architecture.sql',
    '0041_staff_meetings_and_decisions.sql', '0042_unified_topic_lifecycle.sql'
  ],
  production: [
    '0037_reference_url_intake.sql', '0038_lokabridge_ingest_receipts.sql',
    '0039_lokabridge_studio_orchestrator.sql', '0040_modular_article_architecture.sql',
    '0041_staff_meetings_and_decisions.sql', '0042_unified_topic_lifecycle.sql'
  ]
};
const stageObjectsPresentOutsideLedger = [
  '0033_internal_link_engine.sql', '0034_article_publication_dna.sql',
  '0037_reference_url_intake.sql', '0038_lokabridge_ingest_receipts.sql',
  '0039_lokabridge_studio_orchestrator.sql', '0040_modular_article_architecture.sql',
  '0041_staff_meetings_and_decisions.sql', '0042_unified_topic_lifecycle.sql'
];

function migrationSql(name) {
  return fs.readFileSync(path.join(migrationDir, name), 'utf8');
}

function apply(db, name) {
  db.exec(migrationSql(name));
}

function seedArticle(db, { id, slug }) {
  db.prepare(`
    INSERT INTO articles (id, slug, title, content_md, content_html, status, focus_keyword, content_hash)
    VALUES (?, ?, ?, ?, ?, 'published', ?, ?)
  `).run(id, slug, `TEST FIXTURE ONLY ${slug}`, 'synthetic test body', '<p>synthetic test body</p>', 'fixture keyword', 'fixture-hash');
}

function articleFingerprint(db, id) {
  return db.prepare('SELECT id, slug, title, content_md, content_html, status, focus_keyword, content_hash FROM articles WHERE id = ?').get(id);
}

function verifyEnvironment(environment) {
  const db = new DatabaseSync(':memory:');
  db.exec(articleBaseline);

  const sentinel = environment === 'production'
    ? { id: 61, slug: 'production-preservation-fixture' }
    : { id: 11, slug: 'staging-preservation-fixture' };

  if (environment === 'production') {
    for (const name of [
      '0033_internal_link_engine.sql', '0034_article_publication_dna.sql',
      '0035_product_decision_engine.sql', '0036_product_review_desk.sql'
    ]) apply(db, name);
    seedArticle(db, sentinel);
    const before = articleFingerprint(db, sentinel.id);
    for (const name of pending.production) apply(db, name);
    assert.deepEqual(articleFingerprint(db, sentinel.id), before, 'production article row must survive pending migrations');
    const articleColumns = new Set(db.prepare('PRAGMA table_info(articles)').all().map((r) => r.name));
    for (const column of ['topic_id', 'canonical_article_uid']) assert.ok(articleColumns.has(column));
    for (const table of ['editorial_topics', 'topic_reservations', 'global_article_identity_map', 'research_evidence_packs']) {
      assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table));
    }
    const names = [...new Set([...pending.staging, ...pending.production])];
    const requirements = collectMigrationSchemaRequirements(Object.fromEntries(names.map((name) => [name, migrationSql(name)])));
    const actualSchema = db.prepare("SELECT type AS kind, name, sql FROM sqlite_master WHERE type IN ('table','index') AND name NOT LIKE 'sqlite_%'").all();
    assert.equal(assessSchemaCompatibility(actualSchema, requirements), true, 'complete migration sequence must satisfy actual schema requirements');
    assert.throws(() => assessSchemaCompatibility(actualSchema.filter((row) => row.name !== 'editorial_topics'), requirements), /Schema incompatible/,
      'complete migration ledger cannot mask missing schema objects');
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    db.close();
    return {
      environment, migrations: pending.production.length,
      migration_sequence: 'PASS', article_preserved: true, integrity: 'ok'
    };
  }

  // Staging's observed D1 schema has these objects although its d1_migrations
  // ledger stops at 0032. Reproduce that drift locally without applying pending files.
  for (const name of stageObjectsPresentOutsideLedger) apply(db, name);
  seedArticle(db, sentinel);
  const before = articleFingerprint(db, sentinel.id);
  const articleColumns = new Set(db.prepare('PRAGMA table_info(articles)').all().map((r) => r.name));
  const duplicateColumnMigrations = [];
  for (const migration of ['0033_internal_link_engine.sql', '0042_unified_topic_lifecycle.sql']) {
    const sql = migrationSql(migration);
    for (const match of sql.matchAll(/ALTER\s+TABLE\s+articles\s+ADD\s+COLUMN\s+(\w+)/gi)) {
      if (articleColumns.has(match[1])) duplicateColumnMigrations.push(`${migration}:${match[1]}`);
    }
  }
  assert.deepEqual(duplicateColumnMigrations, [
    '0033_internal_link_engine.sql:pillar_role',
    '0033_internal_link_engine.sql:parent_pillar_id',
    '0042_unified_topic_lifecycle.sql:topic_id',
    '0042_unified_topic_lifecycle.sql:canonical_article_uid'
  ]);
  const existingUtlisTables = ['editorial_topics', 'topic_reservations', 'global_article_identity_map', 'research_evidence_packs'];
  for (const table of existingUtlisTables) assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table));
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.deepEqual(articleFingerprint(db, sentinel.id), before, 'staging preflight must not change article rows');
  db.close();
  return {
    environment, pending_migrations: pending.staging.length,
    migration_sequence: 'BLOCKED_UNTRACKED_SCHEMA',
    duplicate_column_migrations: duplicateColumnMigrations,
    existing_utlis_tables: existingUtlisTables.length,
    article_preserved: true, integrity: 'ok'
  };
}

function verifyMigrationSafety() {
  const names = [...new Set([...pending.staging, ...pending.production])];
  for (const name of names) {
    const sql = migrationSql(name).replace(/--[^\n]*/g, '');
    assert.doesNotMatch(sql, /\bDROP\s+(TABLE|COLUMN)\b|\bTRUNCATE\b|\bDELETE\s+FROM\b/i, `${name} contains destructive DDL/DML`);
  }
}

verifyMigrationSafety();
console.log('MIGRATION_SEQUENCE_RESULTS=' + JSON.stringify([
  verifyEnvironment('staging'), verifyEnvironment('production')
]));
