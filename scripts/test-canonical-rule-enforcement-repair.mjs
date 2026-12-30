/**
 * CANONICAL RULE ENFORCEMENT REPAIR TEST SUITE
 * Phase 4: 12 Controlled Tests for SEO + Hermes Ingestion + Governance Invariants
 * 
 * Verifies:
 * 1. Title >70 chars triggers visible advisory warning (+14 suffix, non-fixed limit explanation).
 * 2. Title >120 chars blocks.
 * 3. Invalid meta description detected (<10 blocks, >200 blocks, <60 or >160 warns).
 * 4. Missing or irrelevant focus keyword flagged (advisory warning).
 * 5. Valid long-form H1 does not fail editorial review (Gate A status PASS, score reflects warnings).
 * 6. Valid SEO metadata passes (all checks PASS, score 100%).
 * 7. Canonical ingest accepts valid authorized fixture.
 * 8. Invalid payload rejected (HTTP 422).
 * 9. Duplicate ingest cannot duplicate articles (HTTP 409 DUPLICATE_CONTENT / IDEMPOTENT).
 * 10. Unauthenticated ingest rejected (HTTP 401).
 * 11. Ingested draft remains protected (manual_hold = 1, manual_hold_reason set).
 * 12. Owner approval remains mandatory (cannot be released without explicit owner action).
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';
import { POST as hermesIngestHandler } from '../src/pages/api/internal/v1/hermes-ingest.ts';
import {
  buildHermesCanonicalString,
  signHermesCanonicalString,
  HERMES_SOURCE,
  HERMES_CONTRACT_VERSION
} from '../src/lib/hermes.ts';

let passedTests = 0;
let failedTests = 0;

function assert(condition, message, code = 'TEST') {
  if (condition) {
    console.log(`  ✅ PASS [${code}]: ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL [${code}]: ${message}`);
    failedTests++;
    throw new Error(`Assertion failed: ${message}`);
  }
}

// Authentic full-length manuscript for testing (1,100+ words)
const FULL_MANUSCRIPT = fs.readFileSync(
  path.join('scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md'),
  'utf-8'
);

const VALID_KEY_TAKEAWAYS = [
  'Aluminium foil memantulkan radiasi panas matahari 95-97%, bukan menyerap panas.',
  'Wajib ada celah udara (air gap) minimal 20-25 mm antara foil dan penutup atap.',
  'Menempelkan foil langsung ke genteng memicu konduksi kontak langsung yang membatalkan fungsi insulasi.',
  'Rongga atap harus memiliki ventilasi (sopi-sopi/nok) agar panas yang dipantulkan bisa mengalir keluar.'
];

const HERMES_VALID_MARKDOWN = `---
title: "Insulasi Aluminium Foil Bawah Atap: Kapan Berfungsi Nyata dan Kapan Menjadi Sia-sia?"
description: "Panduan teknis cara kerja insulasi aluminium foil bawah atap rumah tropis, syarat celah udara, dan teknik pasang yang benar."
category: "Sistem & Konstruksi Rumah"
author: "RancangLoka Editorial Desk"
focus_keyword: "insulasi aluminium foil"
key_takeaways:
  - "Aluminium foil memantulkan radiasi panas matahari 95-97%, bukan menyerap panas."
  - "Wajib ada celah udara (air gap) minimal 20-25 mm antara foil dan penutup atap."
  - "Menempelkan foil langsung ke genteng memicu konduksi kontak langsung yang membatalkan fungsi insulasi."
  - "Rongga atap harus memiliki ventilasi (sopi-sopi/nok) agar panas yang dipantulkan bisa mengalir keluar."
---

${FULL_MANUSCRIPT}
`;

console.log('=== CANONICAL RULE ENFORCEMENT REPAIR: 12 CONTROLLED TESTS ===\n');

// ----------------------------------------------------------------------------
// TEST 1: Title > 70 chars triggers visible advisory warning
// ----------------------------------------------------------------------------
console.log('Test 1: Title > 70 chars triggers visible advisory warning');
{
  const title102 = 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?';
  const res = evaluateArticleDoD({
    id: 101,
    slug: 'insulasi-foil-atap-tropis',
    title: title102,
    description: 'Panduan lengkap cara kerja insulasi aluminium foil bawah atap rumah tropis dan cara pasang yang benar.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });

  const titleCheck = res.gateA.checks.find(c => c.id === 'A.1_TITLE_SLUG');
  assert(Boolean(titleCheck), 'A.1_TITLE_SLUG check present', 'TEST_1');
  assert(titleCheck.status === 'WARNING', 'Status is WARNING for title length 102 (>70)', 'TEST_1');
  assert(titleCheck.message.includes('102 karakter'), 'Message reports title length 102', 'TEST_1');
  assert(titleCheck.message.includes('116 karakter'), 'Message reports estimated HTML title length 116 (+14 suffix)', 'TEST_1');
  assert(titleCheck.message.includes('Google tidak memberlakukan batas karakter kaku'), 'Explains Google does not enforce fixed character limit', 'TEST_1');
  assert(res.gateA.score < 100, `Gate A score is ${res.gateA.score}% (<100%) because of advisory warning`, 'TEST_1');
}

// ----------------------------------------------------------------------------
// TEST 2: Title > 120 chars blocks
// ----------------------------------------------------------------------------
console.log('\nTest 2: Title > 120 chars blocks');
{
  const longTitle = 'A'.repeat(125);
  const res = evaluateArticleDoD({
    id: 102,
    slug: 'insulasi-foil-atap-tropis',
    title: longTitle,
    description: 'Panduan lengkap cara kerja insulasi aluminium foil bawah atap rumah tropis dan cara pasang yang benar.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });

  const titleCheck = res.gateA.checks.find(c => c.id === 'A.1_TITLE_SLUG');
  assert(titleCheck.status === 'BLOCKED', 'Title > 120 characters is strictly BLOCKED', 'TEST_2');
  assert(res.gateA.status === 'BLOCKED', 'Gate A overall status is BLOCKED', 'TEST_2');
}

// ----------------------------------------------------------------------------
// TEST 3: Invalid meta description detected (<10 blocks, >200 blocks, <60 or >160 warns)
// ----------------------------------------------------------------------------
console.log('\nTest 3: Meta description boundaries (<10 blocks, >200 blocks, <60 / >160 warns)');
{
  // 3a. < 10 chars -> BLOCKED
  const resShortBlock = evaluateArticleDoD({
    id: 103,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Rumah Tropis',
    description: 'Pendek',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });
  const descCheckShort = resShortBlock.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  assert(descCheckShort.status === 'BLOCKED', 'Description < 10 chars is BLOCKED', 'TEST_3A');

  // 3b. > 200 chars -> BLOCKED (service.ts alignment)
  const resLongBlock = evaluateArticleDoD({
    id: 103,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Rumah Tropis',
    description: 'D'.repeat(210),
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });
  const descCheckLong = resLongBlock.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  assert(descCheckLong.status === 'BLOCKED', 'Description > 200 chars is BLOCKED (aligned with service.ts invariant)', 'TEST_3B');

  // 3c. 15 chars (between 10 and 60) -> WARNING
  const resWarnShort = evaluateArticleDoD({
    id: 103,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Rumah Tropis',
    description: 'Ringkasan singkat ini valid struktural tapi di bawah 60',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });
  const descCheckWarnShort = resWarnShort.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  assert(descCheckWarnShort.status === 'WARNING', 'Description 10-59 chars is WARNING (suboptimal for SERP)', 'TEST_3C');

  // 3d. 180 chars (between 161 and 200) -> WARNING
  const resWarnLong = evaluateArticleDoD({
    id: 103,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Rumah Tropis',
    description: 'Panduan lengkap mengenai cara memilih insulasi aluminium foil bawah atap rumah tinggal di iklim tropis Indonesia agar suhu plafon tidak memancarkan radiasi panas tinggi ke ruangan.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });
  const descCheckWarnLong = resWarnLong.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  assert(descCheckWarnLong.status === 'WARNING', 'Description 161-200 chars is WARNING (SERP snippet truncation risk)', 'TEST_3D');
}

// ----------------------------------------------------------------------------
// TEST 4: Missing or irrelevant focus keyword flagged (advisory warning)
// ----------------------------------------------------------------------------
console.log('\nTest 4: Missing or irrelevant focus keyword flagged');
{
  // 4a. Missing focus keyword -> WARNING
  const resNoKeyword = evaluateArticleDoD({
    id: 104,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Tropis',
    description: 'Panduan lengkap cara kerja insulasi aluminium foil bawah atap rumah tropis dan cara pasang yang benar.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: ''
  });
  const kwCheckMissing = resNoKeyword.gateA.checks.find(c => c.id === 'A.9_KEYWORD_RELEVANCE');
  assert(kwCheckMissing.status === 'WARNING', 'Missing focus keyword yields WARNING', 'TEST_4A');

  // 4b. Completely irrelevant keyword -> WARNING
  const resIrrelevantKeyword = evaluateArticleDoD({
    id: 104,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Tropis',
    description: 'Panduan lengkap cara kerja insulasi aluminium foil bawah atap rumah tropis dan cara pasang yang benar.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'kolam renang fiberglass minimalis'
  });
  const kwCheckIrrelevant = resIrrelevantKeyword.gateA.checks.find(c => c.id === 'A.9_KEYWORD_RELEVANCE');
  assert(kwCheckIrrelevant.status === 'WARNING', 'Irrelevant focus keyword yields WARNING', 'TEST_4B');
  assert(resIrrelevantKeyword.gateA.status === 'PASS', 'Article is NOT blocked by advisory keyword warning', 'TEST_4B');
}

// ----------------------------------------------------------------------------
// TEST 5: Valid long-form H1 does not fail editorial review
// ----------------------------------------------------------------------------
console.log('\nTest 5: Valid long-form H1 does not fail editorial review');
{
  const res = evaluateArticleDoD({
    id: 105,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?',
    description: 'Panduan lengkap cara kerja insulasi aluminium foil bawah atap rumah tropis dan cara pasang yang benar.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });

  assert(res.gateA.status === 'PASS', 'Gate A status is PASS for rich editorial headline', 'TEST_5');
  assert(res.gateA.score < 100, `Gate A score is ${res.gateA.score}% (warnings prevent false 100% compliance report)`, 'TEST_5');
}

// ----------------------------------------------------------------------------
// TEST 6: Valid SEO metadata passes with 100% score
// ----------------------------------------------------------------------------
console.log('\nTest 6: Valid SEO metadata passes with 100% score');
{
  const cleanTitle = 'Insulasi Aluminium Foil Bawah Atap Rumah Tropis'; // 47 chars <= 70
  const cleanDesc = 'Panduan cara kerja insulasi aluminium foil bawah atap rumah tropis, syarat celah udara, dan teknik pasang yang benar.'; // 118 chars (60-160)
  const res = evaluateArticleDoD({
    id: 106,
    slug: 'insulasi-foil-atap-tropis',
    title: cleanTitle,
    description: cleanDesc,
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    focus_keyword: 'insulasi aluminium foil'
  });

  const titleCheck = res.gateA.checks.find(c => c.id === 'A.1_TITLE_SLUG');
  const descCheck = res.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  const kwCheck = res.gateA.checks.find(c => c.id === 'A.9_KEYWORD_RELEVANCE');

  assert(titleCheck.status === 'PASS', 'Title check is PASS', 'TEST_6');
  assert(descCheck.status === 'PASS', 'Description check is PASS', 'TEST_6');
  assert(kwCheck.status === 'PASS', 'Keyword check is PASS', 'TEST_6');
  assert(res.gateA.status === 'PASS', 'Gate A status is PASS', 'TEST_6');
  assert(res.gateA.score === 100, 'Gate A score is 100% when all checks PASS', 'TEST_6');
}

// ----------------------------------------------------------------------------
// MOCK D1 HELPER FOR HERMES INGEST TESTS 7-12
// ----------------------------------------------------------------------------
function createMockD1ForIngest() {
  const articles = [];
  const receipts = [];
  let nextId = 500;

  return {
    _articles: articles,
    _receipts: receipts,
    prepare(sql) {
      const bound = [];
      return {
        sql,
        bound,
        bind(...args) {
          bound.push(...args);
          return this;
        },
        async first() {
          if (sql.includes('MAX(COALESCE(s.seq, 0)')) {
            return { next_id: nextId + 1 };
          }
          if (sql.includes('FROM article_ingest_receipts WHERE job_id = ?')) {
            const jid = bound[0];
            return receipts.find(r => r.job_id === jid) || null;
          }
          if (sql.includes('FROM article_ingest_receipts WHERE content_sha256 = ? OR article_content_hash = ?')) {
            const csha = bound[0];
            const chash = bound[1];
            return receipts.find(r => r.content_sha256 === csha || r.article_content_hash === chash) || null;
          }
          if (sql.includes('FROM articles WHERE slug = ?')) {
            const slug = bound[0];
            return articles.find(a => a.slug === slug) || null;
          }
          if (sql.includes('FROM articles WHERE content_hash = ?')) {
            const chash = bound[0];
            return articles.find(a => a.content_hash === chash) || null;
          }
          if (sql.includes('WHERE a.id = ?') || sql.includes('WHERE id = ?')) {
            const id = bound[0];
            const found = articles.find(a => a.id === id);
            if (found) {
              return {
                ...found,
                category_name: 'Sistem & Konstruksi Rumah',
                category_slug: 'sistem-konstruksi-rumah',
                author_name: 'RancangLoka Editorial Desk',
                author_role: 'Editorial Desk'
              };
            }
            return null;
          }
          if (sql.includes('FROM categories WHERE name = ?') || sql.includes('FROM categories WHERE slug = ?')) {
            return { id: 6, name: 'Sistem & Konstruksi Rumah', slug: 'sistem-konstruksi-rumah' };
          }
          if (sql.includes('FROM authors WHERE name = ?')) {
            return { id: 1, name: 'RancangLoka Editorial Desk', slug: 'dewan-redaksi-spasial' };
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM authors')) {
            return {
              results: [{ id: 1, name: 'RancangLoka Editorial Desk', slug: 'dewan-redaksi-spasial', bio: 'Tim editorial', role: 'Editorial Desk' }]
            };
          }
          if (sql.includes('FROM categories')) {
            return {
              results: [
                { id: 1, name: 'Arsitektur & Renovasi', slug: 'arsitektur-renovasi' },
                { id: 2, name: 'Interior & Tata Ruang', slug: 'interior-tata-ruang' },
                { id: 3, name: 'Material & Finishing', slug: 'material-finishing' },
                { id: 4, name: 'Kenyamanan Rumah', slug: 'kenyamanan-rumah' },
                { id: 5, name: 'Eksterior & Lanskap', slug: 'eksterior-lanskap' },
                { id: 6, name: 'Sistem & Konstruksi Rumah', slug: 'sistem-konstruksi-rumah' }
              ]
            };
          }
          return { results: [] };
        },
        async run() {
          return { success: true };
        }
      };
    },
    async batch(statements) {
      for (const stmt of statements) {
        if (stmt.sql?.includes('INSERT INTO articles')) {
          const bound = stmt.bound || [];
          nextId++;
          const newArt = {
            id: bound[0] || nextId,
            slug: bound[1],
            title: bound[2],
            description: bound[3],
            content_md: bound[4],
            content_html: bound[5],
            featured_image: bound[6],
            image_alt: bound[7],
            category_id: bound[8],
            author_id: bound[9],
            status: bound[10],
            reading_time_minutes: bound[11],
            key_takeaways: bound[12],
            focus_keyword: bound[13],
            content_hash: bound[14],
            is_featured: bound[15],
            is_trending: bound[16],
            is_sponsored: bound[17],
            disable_internal_links: bound[18],
            manual_hold: bound[19],
            manual_hold_reason: bound[20],
            published_at: bound[21],
            updated_at: bound[22]
          };
          articles.push(newArt);
        } else if (stmt.sql?.includes('INSERT INTO article_ingest_receipts')) {
          const bound = stmt.bound || [];
          receipts.push({
            job_id: bound[0],
            source: bound[1],
            source_article_id: bound[2],
            content_sha256: bound[3],
            article_content_hash: bound[4],
            article_id: bound[5],
            contract_version: bound[6]
          });
        }
      }
      return [{ success: true }, { success: true }];
    }
  };
}

const TEST_SECRET = 'hermes-secret-current-test-only-minimum-32-chars-long';
const TEST_KEY_ID = 'hermes-key-2026-v1';

async function createAuthorizedHeaders(bodyStr, jobId = 'job_test_ingest_1234567890abcdef', requestId = 'req_test_ingest_1234567890abcdef') {
  const timestamp = Math.floor(Date.now() / 1000);
  const rawBodyBytes = new TextEncoder().encode(bodyStr);
  const rawBodySha256 = crypto.createHash('sha256').update(rawBodyBytes).digest('hex');
  const canonicalString = buildHermesCanonicalString(timestamp, jobId, requestId, rawBodySha256);
  const signatureHex = await signHermesCanonicalString(canonicalString, TEST_SECRET);

  const headers = new Headers();
  headers.set('Content-Type', 'application/json');
  headers.set('Content-Length', String(rawBodyBytes.byteLength));
  headers.set('X-RL-Signature-Version', 'v1');
  headers.set('X-RL-Timestamp', String(timestamp));
  headers.set('X-RL-Job-ID', jobId);
  headers.set('X-RL-Request-ID', requestId);
  headers.set('X-RL-Key-ID', TEST_KEY_ID);
  headers.set('X-RL-Signature', `sha256=${signatureHex}`);
  return headers;
}

// ----------------------------------------------------------------------------
// TEST 7: Canonical ingest accepts valid authorized fixture
// ----------------------------------------------------------------------------
console.log('\nTest 7: Canonical ingest accepts valid authorized fixture');
{
  const mockDb = createMockD1ForIngest();
  const validPayload = {
    source: HERMES_SOURCE,
    contract_version: HERMES_CONTRACT_VERSION,
    article_id: 'art_test_fixture_1234567890abcdef',
    markdown: HERMES_VALID_MARKDOWN
  };
  const bodyStr = JSON.stringify(validPayload);
  const headers = await createAuthorizedHeaders(bodyStr, 'job_test_fixture_1234567890abcdef', 'req_test_fixture_1234567890abcdef');

  const request = new Request('http://localhost/api/internal/v1/hermes-ingest', {
    method: 'POST',
    headers,
    body: bodyStr
  });

  const locals = {
    runtime: {
      env: {
        DB: mockDb,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT_ID: TEST_KEY_ID,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT: TEST_SECRET
      }
    }
  };

  const response = await hermesIngestHandler({
    request,
    url: new URL('http://localhost/api/internal/v1/hermes-ingest'),
    locals
  });

  const resJson = await response.json();
  assert(response.status === 201, `HTTP status is 201 Created (got ${response.status})`, 'TEST_7');
  assert(resJson.status === 'success', 'Response status is success', 'TEST_7');
  assert(mockDb._articles.length === 1, 'Article row inserted into database', 'TEST_7');
  assert(mockDb._receipts.length === 1, 'Receipt row inserted into database', 'TEST_7');
}

// ----------------------------------------------------------------------------
// TEST 8: Invalid payload rejected
// ----------------------------------------------------------------------------
console.log('\nTest 8: Invalid payload rejected (HTTP 422)');
{
  const mockDb = createMockD1ForIngest();
  const invalidPayload = {
    source: HERMES_SOURCE,
    contract_version: HERMES_CONTRACT_VERSION,
    article_id: 'art_test_short_1234567890abcdef',
    markdown: '# Too Short\n\nNot enough content.'
  };
  const bodyStr = JSON.stringify(invalidPayload);
  const headers = await createAuthorizedHeaders(bodyStr, 'job_test_short_1234567890abcdef', 'req_test_short_1234567890abcdef');

  const request = new Request('http://localhost/api/internal/v1/hermes-ingest', {
    method: 'POST',
    headers,
    body: bodyStr
  });

  const locals = {
    runtime: {
      env: {
        DB: mockDb,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT_ID: TEST_KEY_ID,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT: TEST_SECRET
      }
    }
  };

  const response = await hermesIngestHandler({
    request,
    url: new URL('http://localhost/api/internal/v1/hermes-ingest'),
    locals
  });

  assert(response.status === 422, `HTTP status is 422 Unprocessable (got ${response.status})`, 'TEST_8');
  assert(mockDb._articles.length === 0, 'No article written on invalid payload', 'TEST_8');
}

// ----------------------------------------------------------------------------
// TEST 9: Duplicate ingest cannot duplicate articles
// ----------------------------------------------------------------------------
console.log('\nTest 9: Duplicate ingest cannot duplicate articles');
{
  const mockDb = createMockD1ForIngest();
  const validPayload = {
    source: HERMES_SOURCE,
    contract_version: HERMES_CONTRACT_VERSION,
    article_id: 'art_test_dup_1234567890abcdef',
    markdown: HERMES_VALID_MARKDOWN
  };
  const bodyStr = JSON.stringify(validPayload);

  const makeReq = async () => new Request('http://localhost/api/internal/v1/hermes-ingest', {
    method: 'POST',
    headers: await createAuthorizedHeaders(bodyStr, 'job_test_dup_1234567890abcdef', 'req_test_dup_1234567890abcdef'),
    body: bodyStr
  });

  const locals = {
    runtime: {
      env: {
        DB: mockDb,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT_ID: TEST_KEY_ID,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT: TEST_SECRET
      }
    }
  };

  // First request: success 201
  const res1 = await hermesIngestHandler({ request: await makeReq(), url: new URL('http://localhost/api/internal/v1/hermes-ingest'), locals });
  assert(res1.status === 201, 'First ingest succeeds (201)', 'TEST_9');

  // Second request: exact same job -> idempotent replay (200) without new row
  const res2 = await hermesIngestHandler({ request: await makeReq(), url: new URL('http://localhost/api/internal/v1/hermes-ingest'), locals });
  const res2Json = await res2.json();
  assert(res2.status === 200, 'Replayed ingest returns 200 idempotent replay', 'TEST_9');
  assert(res2Json.code === 'IDEMPOTENT_REPLAY', 'Replay code is IDEMPOTENT_REPLAY', 'TEST_9');
  assert(mockDb._articles.length === 1, 'Articles count remains strictly 1 (no duplicate)', 'TEST_9');

  // Third request: different job but identical content -> 409 DUPLICATE_CONTENT
  const diffJobPayload = { ...validPayload, article_id: 'art_test_dup2_1234567890abcdef' };
  const diffBodyStr = JSON.stringify(diffJobPayload);
  const diffReq = new Request('http://localhost/api/internal/v1/hermes-ingest', {
    method: 'POST',
    headers: await createAuthorizedHeaders(diffBodyStr, 'job_test_diff_1234567890abcdef', 'req_test_diff_1234567890abcdef'),
    body: diffBodyStr
  });
  const res3 = await hermesIngestHandler({ request: diffReq, url: new URL('http://localhost/api/internal/v1/hermes-ingest'), locals });
  assert(res3.status === 409, 'Different job with duplicate content returns 409 Conflict', 'TEST_9');
  assert(mockDb._articles.length === 1, 'Articles count remains strictly 1', 'TEST_9');
}

// ----------------------------------------------------------------------------
// TEST 10: Unauthenticated ingest rejected
// ----------------------------------------------------------------------------
console.log('\nTest 10: Unauthenticated ingest rejected (HTTP 401)');
{
  const mockDb = createMockD1ForIngest();
  const bodyStr = JSON.stringify({
    source: HERMES_SOURCE,
    contract_version: HERMES_CONTRACT_VERSION,
    article_id: 'art_test_unauth_1234567890abcdef',
    markdown: HERMES_VALID_MARKDOWN
  });
  const badHeaders = new Headers({
    'Content-Type': 'application/json',
    'X-RL-Signature-Version': 'v1',
    'X-RL-Timestamp': String(Math.floor(Date.now() / 1000)),
    'X-RL-Signature': 'sha256=' + '0'.repeat(64), // Invalid signature
    'X-RL-Key-ID': TEST_KEY_ID,
    'X-RL-Job-ID': 'job_test_unauth_1234567890abcdef',
    'X-RL-Request-ID': 'req_test_unauth_1234567890abcdef'
  });

  const request = new Request('http://localhost/api/internal/v1/hermes-ingest', {
    method: 'POST',
    headers: badHeaders,
    body: bodyStr
  });

  const locals = {
    runtime: {
      env: {
        DB: mockDb,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT_ID: TEST_KEY_ID,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT: TEST_SECRET
      }
    }
  };

  const response = await hermesIngestHandler({
    request,
    url: new URL('http://localhost/api/internal/v1/hermes-ingest'),
    locals
  });

  assert(response.status === 401, `Unauthenticated request returns 401 Unauthorized (got ${response.status})`, 'TEST_10');
  assert(mockDb._articles.length === 0, 'Zero writes on unauthenticated request', 'TEST_10');
}

// ----------------------------------------------------------------------------
// TEST 11: Draft remains protected (manual_hold = 1)
// ----------------------------------------------------------------------------
console.log('\nTest 11: Ingested draft remains protected (manual_hold = 1)');
{
  const mockDb = createMockD1ForIngest();
  const validPayload = {
    source: HERMES_SOURCE,
    contract_version: HERMES_CONTRACT_VERSION,
    article_id: 'art_test_hold_1234567890abcdef',
    markdown: HERMES_VALID_MARKDOWN
  };
  const bodyStr = JSON.stringify(validPayload);
  const headers = await createAuthorizedHeaders(bodyStr, 'job_test_hold_1234567890abcdef', 'req_test_hold_1234567890abcdef');

  const request = new Request('http://localhost/api/internal/v1/hermes-ingest', {
    method: 'POST',
    headers,
    body: bodyStr
  });

  const locals = {
    runtime: {
      env: {
        DB: mockDb,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT_ID: TEST_KEY_ID,
        RANCANGLOKA_HERMES_INGEST_KEY_CURRENT: TEST_SECRET
      }
    }
  };

  const response = await hermesIngestHandler({
    request,
    url: new URL('http://localhost/api/internal/v1/hermes-ingest'),
    locals
  });

  assert(response.status === 201, 'Ingest successful (201)', 'TEST_11');
  const insertedArticle = mockDb._articles[0];
  assert(Boolean(insertedArticle), 'Article exists in mock DB', 'TEST_11');
  assert(insertedArticle.status === 'draft', 'Article status is strictly forced draft', 'TEST_11');
  assert(insertedArticle.manual_hold === 1, 'Article manual_hold is strictly 1 (Protected from auto-release)', 'TEST_11');
  assert(insertedArticle.manual_hold_reason === 'HERMES_M2M_INGEST_AWAITING_OWNER_APPROVAL', 'manual_hold_reason explains owner approval requirement', 'TEST_11');
}

// ----------------------------------------------------------------------------
// TEST 12: Owner approval remains mandatory
// ----------------------------------------------------------------------------
console.log('\nTest 12: Owner approval remains mandatory');
{
  const res = evaluateArticleDoD({
    id: 112,
    slug: 'insulasi-foil-atap-tropis',
    title: 'Insulasi Aluminium Foil Bawah Atap Rumah Tropis',
    description: 'Panduan lengkap cara kerja insulasi aluminium foil bawah atap rumah tropis dan cara pasang yang benar.',
    content_md: FULL_MANUSCRIPT,
    key_takeaways: VALID_KEY_TAKEAWAYS,
    manual_hold: 1, // Held
    has_editorial_approval: false, // Not approved by owner
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 3,
      total_inline_slots: 3
    }
  });

  assert(res.gateA.status === 'PASS', 'Gate A passes', 'TEST_12');
  assert(res.gateB.status === 'PASS', 'Gate B passes', 'TEST_12');
  assert(res.ownerAuthorization.isAuthorized === false, 'Owner authorization is FALSE when manual_hold=1 and no editorial approval', 'TEST_12');
  assert(res.summary.isPublicationReady === false, 'isPublicationReady is FALSE without owner authorization', 'TEST_12');
  assert(res.ownerAuthorization.blockingReasons.some(r => r.includes('MANUAL_HOLD_ENGAGED')), 'Blocking reason includes MANUAL_HOLD_ENGAGED', 'TEST_12');
}

console.log('\n===============================================================');
console.log(`CANONICAL RULE ENFORCEMENT REPAIR RESULTS: ${passedTests} passed, ${failedTests} failed.`);
console.log('===============================================================\n');

if (failedTests > 0) {
  process.exit(1);
}
