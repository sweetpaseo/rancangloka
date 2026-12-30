/**
 * Test Suite: LokaBridge Shared Editorial Gateway & Service
 * File: scripts/test-lokabridge-gateway.mjs
 */

import assert from 'node:assert';
import { execSync } from 'node:child_process';
import {
  getEditorialContext,
  checkKeywordCannibalization,
  validateArticlePackage,
  ingestDraftArticle
} from '../src/lib/bridge/editorial-gateway-service.ts';

console.log('================================================================');
console.log('🧪 RANCANGLOKA — LOKABRIDGE V1: GATEWAY SERVICE TEST SUITE');
console.log('================================================================\n');

// -------------------------------------------------------------
// TEST 1: Editorial Context Retrieval
// -------------------------------------------------------------
console.log('[Test 1] Verifying Editorial Context & Golden Benchmark...');
const ctx = getEditorialContext();
assert.strictEqual(ctx.version, '1.0.0');
assert.ok(ctx.voice_and_tone.standard.includes('Conversational Editorial 2.1'));
assert.strictEqual(ctx.golden_article_benchmark.id, 9993);
assert.ok(ctx.golden_article_benchmark.title.includes('Dinding Rembes'));
assert.strictEqual(ctx.visual_guidelines.cover_image.aspect_ratio, '1315:660');
assert.strictEqual(ctx.visual_guidelines.inline_images.count, 4);
assert.strictEqual(ctx.seo_and_structure_rules.title_min_chars, 40);
assert.strictEqual(ctx.seo_and_structure_rules.title_max_chars, 65);
assert.ok(ctx.categories.length >= 6);
console.log('  ✓ Editorial Context loaded successfully with Golden #9993 and strict rules.');

// -------------------------------------------------------------
// TEST 2: Title Length & DoD Gate A Validation
// -------------------------------------------------------------
console.log('\n[Test 2] Verifying Gate A Validation & Anti-Gaming Rules...');

// 2A: Short title (< 40 chars)
const shortPkg = {
  idempotency_key: 'test_short',
  title: 'Judul Terlalu Pendek', // 20 chars
  focus_keyword: 'plafon pvc minimalis',
  content_md: '# Judul Terlalu Pendek\n\n' + 'kata '.repeat(850),
  external_source: { platform: 'chatgpt_plus' }
};
const resShort = validateArticlePackage(shortPkg);
assert.strictEqual(resShort.isValid, false);
assert.ok(resShort.errors.some(e => e.includes('target kanonikal SEO (wajib 40–65 karakter)')));
console.log('  ✓ Short title (< 40 chars) correctly rejected.');

// 2B: Long title (> 65 chars)
const longPkg = {
  idempotency_key: 'test_long',
  title: 'Papan Gipsum vs GRC Board untuk Plafon dan Partisi Rumah: Mana yang Lebih Tahan Lembap?', // 87 chars
  focus_keyword: 'plafon pvc minimalis',
  content_md: '# Judul Terlalu Panjang...\n\n' + 'kata '.repeat(850),
  external_source: { platform: 'chatgpt_plus' }
};
const resLong = validateArticlePackage(longPkg);
assert.strictEqual(resLong.isValid, false);
assert.ok(resLong.errors.some(e => e.includes('target kanonikal SEO (wajib 40–65 karakter)')));
console.log('  ✓ Long title (> 65 chars) correctly rejected.');

// 2C: Valid Package
const validTopic = 'Plafon Drop Ceiling Gypsum: Cara Mencegah Retak Sambungan'; // 57 chars
const validKeyword = 'plafon drop ceiling gypsum';

const firstSentence = `Dalam pemasangan ${validKeyword}, sambungan papan sering menjadi titik paling rawan retak rambut.`;
const bodyParagraphs = Array.from({ length: 30 }, (_, i) => `Paragraf ${i + 1} menguraikan secara rinci aspek teknis pemasangan rangka hollow galvanis, penggunaan sekrup drywall dengan jarak teratur, aplikasi paper tape bertulang pada celah pertemuan, serta pelapisan kompon plester elastis bertahap agar bidang langit-langit interior hunian tetap rata sempurna tanpa bayangan retakan.`);
const lastSentence = `Dengan penanganan teliti sejak awal, ${validKeyword} akan bertahan rapi tanpa perlu perbaikan berulang kali.`;

const validContentMd = [
  `# ${validTopic}`,
  '',
  firstSentence,
  '',
  '## 1. Mengapa Drop Ceiling Sering Retak?',
  bodyParagraphs.slice(0, 10).join('\n\n'),
  '',
  '## 2. Pemilihan Bahan Rangka dan Sambungan',
  bodyParagraphs.slice(10, 20).join('\n\n'),
  '',
  '## 3. Langkah Pencegahan dan Perawatan Berkala',
  bodyParagraphs.slice(20, 30).join('\n\n'),
  '',
  lastSentence
].join('\n');

const validPkg = {
  idempotency_key: `test_bridge_valid_${Date.now()}`,
  title: validTopic,
  slug: 'plafon-drop-ceiling-gypsum-mencegah-retak-sambungan',
  focus_keyword: validKeyword,
  description: 'Panduan teknis memasang plafon drop ceiling gypsum agar bebas retak sambungan di rumah tinggal.',
  category_id: 8,
  content_md: validContentMd,
  key_takeaways: [
    'Rangka hollow galvanis harus cukup kaku untuk menahan lendutan beban.',
    'Gunakan paper tape dan kompon berpori fleksibel pada celah sambungan.'
  ],
  external_source: {
    platform: 'chatgpt_plus',
    model: 'gpt-4o'
  }
};

const resValid = validateArticlePackage(validPkg);
assert.strictEqual(resValid.isValid, true, `Validation errors: ${resValid.errors.join(', ')}`);
assert.strictEqual(resValid.dodResult.gateA.status, 'PASS');
console.log(`  ✓ Valid editorial package passed Gate A (Score: ${resValid.dodResult.gateA.score}/100).`);

// -------------------------------------------------------------
// TEST 3: Staging D1 Ingestion & Idempotency Replay
// -------------------------------------------------------------
console.log('\n[Test 3] Testing Idempotent Ingestion on Staging D1...');

const testIdempotencyKey = `bridge_test_idemp_${Date.now()}`;
const ingestPkg = {
  ...validPkg,
  idempotency_key: testIdempotencyKey,
  slug: `test-bridge-draft-${Date.now()}`
};

// Clean up any stale records from previous test runs first
try {
  executeRemoteD1(`DELETE FROM bridge_ingest_receipts WHERE idempotency_key LIKE 'bridge_test_idemp_%';`);
} catch (_) {}

// Mock D1 context executing via wrangler CLI for realistic staging roundtrip
const d1Executor = {
  prepare(sql) {
    return {
      _sql: sql,
      _bindings: [],
      bind(...args) {
        this._bindings = args;
        return this;
      },
      async first() {
        const fullSql = formatSqlWithBindings(this._sql, this._bindings);
        const res = executeRemoteD1(fullSql);
        return res[0]?.results?.[0] || null;
      },
      async all() {
        const fullSql = formatSqlWithBindings(this._sql, this._bindings);
        const res = executeRemoteD1(fullSql);
        return { results: res[0]?.results || [] };
      },
      async run() {
        const fullSql = formatSqlWithBindings(this._sql, this._bindings);
        return executeRemoteD1(fullSql);
      }
    };
  }
};

function formatSqlWithBindings(sql, bindings) {
  let idx = 0;
  return sql.replace(/\?/g, () => {
    const val = bindings[idx++];
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'number') return String(val);
    return `'${String(val).replace(/'/g, "''")}'`;
  });
}

import { writeFileSync, unlinkSync } from 'node:fs';

function executeRemoteD1(sql) {
  const sanitized = sql.replace(/\r?\n/g, ' ').trim();
  const isSelect = /^select/i.test(sanitized);

  if (isSelect) {
    const cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --command="${sanitized.replace(/"/g, '\\"')}"`;
    const out = execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
    const jsonStart = out.indexOf('[');
    if (jsonStart === -1) return [];
    return JSON.parse(out.slice(jsonStart));
  } else {
    const tmpFile = `./scripts/temp_d1_test_${Date.now()}.sql`;
    writeFileSync(tmpFile, sanitized, 'utf-8');
    try {
      const cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --file=${tmpFile}`;
      const out = execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
      const jsonStart = out.indexOf('[');
      if (jsonStart === -1) return [];
      return JSON.parse(out.slice(jsonStart));
    } finally {
      try { unlinkSync(tmpFile); } catch (_) {}
    }
  }
}

// 3A: First Ingestion
console.log('   Executing initial ingestDraftArticle...');
const ingestResult1 = await ingestDraftArticle(
  d1Executor,
  { SITE_URL: 'https://rancangloka-staging.chandrajoyko.workers.dev' },
  ingestPkg,
  'dev_bridge_unit_test'
);

assert.strictEqual(ingestResult1.status, 'success');
assert.strictEqual(ingestResult1.d1_status, 'draft');
assert.strictEqual(ingestResult1.manual_hold, 1);
assert.strictEqual(ingestResult1.dod_gate_a, 'PASS');
assert.ok(ingestResult1.reader_preview_url.includes('preview_token='));
console.log(`   ✓ Draft article #${ingestResult1.article_id} created with status 'draft' and manual_hold = 1.`);
console.log(`   ✓ Signed Reader Preview URL: ${ingestResult1.reader_preview_url.slice(0, 90)}...`);

// 3B: Idempotent Replay
console.log('   Executing idempotent replay with same idempotency_key...');
const ingestResult2 = await ingestDraftArticle(
  d1Executor,
  { SITE_URL: 'https://rancangloka-staging.chandrajoyko.workers.dev' },
  ingestPkg,
  'dev_bridge_unit_test'
);

assert.strictEqual(ingestResult2.status, 'replayed');
assert.strictEqual(ingestResult2.article_id, ingestResult1.article_id);
assert.strictEqual(ingestResult2.receipt_id, ingestResult1.receipt_id);
assert.strictEqual(ingestResult2.reader_preview_url, ingestResult1.reader_preview_url);
console.log('   ✓ Exact idempotent replay confirmed: Zero duplicate articles created.');

// 3C: Clean up test article from staging D1
console.log('   Cleaning up unit test draft and receipt from staging D1...');
executeRemoteD1(`DELETE FROM bridge_ingest_receipts WHERE idempotency_key = '${testIdempotencyKey}'; DELETE FROM articles WHERE id = ${ingestResult1.article_id};`);
console.log('   ✓ Test records cleaned up successfully.');

console.log('\n================================================================');
console.log('🎉 ALL LOKABRIDGE GATEWAY SERVICE TESTS PASSED CLEANLY (100%)');
console.log('================================================================');
