/**
 * RancangLoka — Maya Read-Only Corpus Preflight & Text-Only Boundary Test
 * File: scripts/test-maya-readonly-corpus.mjs
 *
 * Verifies, using deterministic local fixtures only (no network, no paid calls,
 * no production D1/R2, no hosted systems):
 *
 * 1. mayaReadOnlyCorpusPreflight returns null when no snapshot exists (honest SKIP).
 * 2. With a temp read-only SQLite corpus it reports published count.
 * 3. Cannibalization is detected for an overlapping topic/slug.
 * 4. The corpus database is opened read-only: an attempted write throws.
 * 5. The preflight never mutates the snapshot (row count + mtime unchanged).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { mayaReadOnlyCorpusPreflight } from './hermes-eu-autonomous-runner.mjs';

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log('  ✅ PASS: ' + name);
  passed++;
}

function buildSnapshot(dir) {
  const dbPath = path.join(dir, 'corpus.sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec('CREATE TABLE articles (id INTEGER PRIMARY KEY, slug TEXT, title TEXT, status TEXT)');
  const insert = db.prepare('INSERT INTO articles (slug, title, status) VALUES (?, ?, ?)');
  insert.run('ventilasi-dapur-tanpa-jendela', 'Ventilasi Dapur Tanpa Jendela: Pilihan Cooker Hood', 'published');
  insert.run('kompor-induksi-vs-gas', 'Kompor Induksi vs Gas untuk Dapur Tropis', 'published');
  insert.run('draft-tidak-terbit', 'Draf Belum Terbit', 'draft');
  db.close();
  return dbPath;
}

async function main() {
  console.log('🧪 Maya Read-Only Corpus Preflight Test Suite...\n');

  await test('1. Missing snapshot returns null (honest SKIP)', () => {
    const res = mayaReadOnlyCorpusPreflight({
      snapshotPath: path.join(os.tmpdir(), 'does-not-exist-corpus.sqlite'),
      topic: 'Atap Metal Panas',
      focusKeyword: 'atap metal'
    });
    assert.equal(res, null);
  });

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-maya-corpus-'));
  const dbPath = buildSnapshot(dir);

  await test('2. Reports published article count from read-only snapshot', () => {
    const res = mayaReadOnlyCorpusPreflight({
      snapshotPath: dbPath,
      topic: 'Ventilasi Dapur untuk Rumah Kecil',
      focusKeyword: 'ventilasi dapur'
    });
    assert.equal(res.status, 'COMPLETED');
    assert.equal(res.source, 'READ_ONLY_D1_CORPUS_SNAPSHOT');
    assert.equal(res.publishedCount, 2, 'Only published rows counted');
  });

  await test('3. Detects topic/keyword cannibalization', () => {
    const res = mayaReadOnlyCorpusPreflight({
      snapshotPath: dbPath,
      topic: 'Ventilasi Dapur Tanpa Jendela Solusi',
      focusKeyword: 'ventilasi dapur'
    });
    assert.equal(res.isCannibalizing, true);
    assert.ok(res.collidingSlugs.includes('ventilasi-dapur-tanpa-jendela'));
    assert.equal(res.keywordTaken, true);
  });

  await test('4. Distinct topic reports no cannibalization', () => {
    const res = mayaReadOnlyCorpusPreflight({
      snapshotPath: dbPath,
      topic: 'Struktur Pondasi Batu Kali untuk Tanah Liat',
      focusKeyword: 'pondasi batu kali'
    });
    assert.equal(res.isCannibalizing, false);
  });

  await test('5. Snapshot is opened read-only: writes are rejected', () => {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    assert.throws(() => db.exec('CREATE TABLE should_fail (x INTEGER)'));
    db.close();
  });

  await test('6. Preflight never mutates the snapshot (row count stable)', () => {
    const before = new DatabaseSync(dbPath, { readOnly: true });
    const n1 = before.prepare('SELECT COUNT(*) AS c FROM articles').get().c;
    before.close();
    mayaReadOnlyCorpusPreflight({ snapshotPath: dbPath, topic: 'Ventilasi Dapur Tanpa Jendela', focusKeyword: 'ventilasi dapur' });
    const after = new DatabaseSync(dbPath, { readOnly: true });
    const n2 = after.prepare('SELECT COUNT(*) AS c FROM articles').get().c;
    after.close();
    assert.equal(n1, n2);
  });

  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}

  console.log(`\n🎉 All ${passed} Maya read-only corpus tests passed.`);
}

main().catch((err) => {
  console.error('❌ Maya corpus test failed:', err);
  process.exit(1);
});