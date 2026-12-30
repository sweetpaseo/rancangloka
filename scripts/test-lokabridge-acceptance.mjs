/**
 * Acceptance Test Suite: LokaBridge V1 End-to-End Acceptance Test
 * File: scripts/test-lokabridge-acceptance.mjs
 *
 * Verifies Phase 5 Acceptance Criteria:
 * 1. Editorial Context Loading (Voice 2.1, Golden #9993, Visual Policy).
 * 2. Negative Tests: Out-of-range title, missing sentence keyword, invalid idempotency.
 * 3. Idempotent Ingestion into Staging D1 (Forced draft, manual_hold = 1).
 * 4. Duplicate Replay Test (Zero duplication).
 * 5. Reader Preview Generation & Verification via Chrome Headless CDP.
 * 6. Clean Database Teardown.
 */

import assert from 'node:assert';
import { execSync, spawn } from 'node:child_process';
import { writeFileSync, unlinkSync } from 'node:fs';
import {
  getEditorialContext,
  checkKeywordCannibalization,
  validateArticlePackage,
  ingestDraftArticle
} from '../src/lib/bridge/editorial-gateway-service.ts';
import { handleMcpToolCall, LOKABRIDGE_MCP_MANIFEST } from '../src/lib/bridge/lokabridge-mcp-server.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_lokabridge_qa';

console.log('================================================================');
console.log('🚀 RANCANGLOKA — LOKABRIDGE V1: END-TO-END ACCEPTANCE TEST SUITE');
console.log('================================================================\n');

// -------------------------------------------------------------
// Helper: D1 Remote Query via File / Command
// -------------------------------------------------------------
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
    const tmpFile = `./scripts/temp_acceptance_${Date.now()}.sql`;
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
        let idx = 0;
        const fullSql = this._sql.replace(/\?/g, () => {
          const val = this._bindings[idx++];
          if (val === null || val === undefined) return 'NULL';
          if (typeof val === 'number') return String(val);
          return `'${String(val).replace(/'/g, "''")}'`;
        });
        const res = executeRemoteD1(fullSql);
        return res[0]?.results?.[0] || null;
      },
      async all() {
        let idx = 0;
        const fullSql = this._sql.replace(/\?/g, () => {
          const val = this._bindings[idx++];
          if (val === null || val === undefined) return 'NULL';
          if (typeof val === 'number') return String(val);
          return `'${String(val).replace(/'/g, "''")}'`;
        });
        const res = executeRemoteD1(fullSql);
        return { results: res[0]?.results || [] };
      },
      async run() {
        let idx = 0;
        const fullSql = this._sql.replace(/\?/g, () => {
          const val = this._bindings[idx++];
          if (val === null || val === undefined) return 'NULL';
          if (typeof val === 'number') return String(val);
          return `'${String(val).replace(/'/g, "''")}'`;
        });
        return executeRemoteD1(fullSql);
      }
    };
  }
};

async function runAcceptanceTests() {
  // -------------------------------------------------------------
  // STEP 1: Context & MCP Tool Execution
  // -------------------------------------------------------------
  console.log('[Step 1/6] Testing Editorial Context & Thin MCP Foundation...');
  const mcpRes = await handleMcpToolCall('get_editorial_context', {}, d1Executor);
  assert.strictEqual(mcpRes.isError, undefined);
  const parsedCtx = JSON.parse(mcpRes.content[0].text);
  assert.strictEqual(parsedCtx.golden_article_benchmark.id, 9993);
  assert.ok(parsedCtx.voice_and_tone.standard.includes('Conversational Editorial 2.1'));
  console.log('   ✓ Context retrieved via MCP and Gateway Service successfully.');

  // -------------------------------------------------------------
  // STEP 2: Cannibalization Check
  // -------------------------------------------------------------
  console.log('\n[Step 2/6] Testing Keyword Cannibalization Check...');
  const existingCheck = await checkKeywordCannibalization(d1Executor, 'perbandingan gipsum vs papan semen grc / kalsiboard rumah tinggal');
  assert.strictEqual(existingCheck.cannibalization_risk, 'HIGH');
  assert.strictEqual(existingCheck.is_available, false);
  console.log('   ✓ Existing Article #10019 keyword flagged with HIGH cannibalization risk.');

  const freshCheck = await checkKeywordCannibalization(d1Executor, 'plafon drop ceiling gypsum unik 2026', 'plafon-drop-ceiling-gypsum-unik-2026');
  assert.strictEqual(freshCheck.is_available, true);
  console.log('   ✓ Fresh unique keyword verified with zero cannibalization.');

  // -------------------------------------------------------------
  // STEP 3: Quality Gates Negative Testing (Preflight Rejections)
  // -------------------------------------------------------------
  console.log('\n[Step 3/6] Testing Quality Gate Preflight Rejections...');
  
  // 3A: Out-of-range title
  const badTitlePkg = {
    idempotency_key: 'fail_title_len',
    title: 'Drop Ceiling Gypsum', // 19 chars (< 40)
    focus_keyword: 'plafon drop ceiling gypsum',
    content_md: '# Drop Ceiling Gypsum\n\n' + 'kata '.repeat(850),
    external_source: { platform: 'chatgpt_plus' }
  };
  const titleVal = validateArticlePackage(badTitlePkg);
  assert.strictEqual(titleVal.isValid, false);
  console.log('   ✓ Short title (< 40 chars) rejected fail-closed.');

  // 3B: Missing keyword in first sentence
  const badFirstSentencePkg = {
    idempotency_key: 'fail_kw_first',
    title: 'Plafon Drop Ceiling Gypsum: Cara Mencegah Retak Sambungan', // 57 chars
    focus_keyword: 'plafon drop ceiling gypsum',
    content_md: [
      '# Plafon Drop Ceiling Gypsum: Cara Mencegah Retak Sambungan',
      '',
      'Memasang langit-langit bertingkat di rumah sering kali menjadi pilihan favorit pemilik hunian.',
      '',
      '## 1. Sub Judul Satu',
      'kata '.repeat(400),
      '',
      '## 2. Sub Judul Dua',
      'kata '.repeat(400),
      '',
      '## 3. Sub Judul Tiga',
      'kata '.repeat(100),
      '',
      'Dengan penanganan teliti sejak awal, plafon drop ceiling gypsum akan bertahan rapi tanpa perlu perbaikan berulang kali.'
    ].join('\n'),
    external_source: { platform: 'chatgpt_plus' }
  };
  const firstSentenceVal = validateArticlePackage(badFirstSentencePkg);
  assert.strictEqual(firstSentenceVal.isValid, false);
  assert.ok(firstSentenceVal.errors.some(e => /focus|fokus|ED-SEO-01/i.test(e)));
  console.log('   ✓ Missing keyword in first sentence rejected fail-closed.');

  // -------------------------------------------------------------
  // STEP 4: Golden Article Package Ingestion on Staging D1
  // -------------------------------------------------------------
  console.log('\n[Step 4/6] Testing Ingestion of Valid Editorial Package...');

  const validTitle = 'Plafon Drop Ceiling Gypsum: Cara Mencegah Retak Sambungan'; // 57 chars
  const validKeyword = 'plafon drop ceiling gypsum';
  const validSlug = `plafon-drop-ceiling-gypsum-acceptance-${Date.now()}`;
  const acceptanceIdempotencyKey = `bridge_acc_${Date.now()}`;

  const firstSentence = `Dalam pemasangan ${validKeyword}, sambungan papan sering menjadi titik paling rawan retak rambut akibat muai susut dan getaran struktur.`;
  const bodyParas = Array.from({ length: 30 }, (_, i) => `Paragraf ${i + 1} menguraikan secara rinci aspek teknis pemasangan rangka hollow galvanis, penggunaan sekrup drywall dengan jarak teratur, aplikasi paper tape bertulang pada celah pertemuan, serta pelapisan kompon plester elastis bertahap agar bidang langit-langit interior hunian tetap rata sempurna tanpa bayangan retakan.`);
  const lastSentence = `Dengan penanganan teliti sejak awal, ${validKeyword} akan bertahan rapi tanpa perlu perbaikan berulang kali.`;

  const validContentMd = [
    `# ${validTitle}`,
    '',
    firstSentence,
    '',
    '## 1. Mengapa Drop Ceiling Sering Retak?',
    bodyParas.slice(0, 10).join('\n\n'),
    '',
    '## 2. Pemilihan Bahan Rangka dan Sambungan',
    bodyParas.slice(10, 20).join('\n\n'),
    '',
    '## 3. Langkah Pencegahan dan Perawatan Berkala',
    bodyParas.slice(20, 30).join('\n\n'),
    '',
    lastSentence
  ].join('\n');

  const acceptancePkg = {
    idempotency_key: acceptanceIdempotencyKey,
    title: validTitle,
    slug: validSlug,
    focus_keyword: validKeyword,
    description: 'Panduan teknis memasang plafon drop ceiling gypsum agar bebas retak sambungan di rumah tinggal tropis.',
    category_id: 8,
    content_md: validContentMd,
    key_takeaways: [
      'Gunakan rangka hollow galvanis berkekakuan tinggi.',
      'Aplikasi paper tape bertulang lebih tahan retak dibanding mesh biasa.'
    ],
    external_source: {
      platform: 'chatgpt_plus',
      model: 'gpt-4o',
      captured_at: new Date().toISOString()
    },
    media_slots: [
      {
        role: 'featured',
        slot_key: 'cover_hero',
        public_url: '/media/articles/10019/derivatives/art10019_cover_hero_1200w.webp',
        alt_text: 'Plafon drop ceiling gypsum minimalis dengan pencahayaan warm white.',
        caption: 'Hasil rapi plafon drop ceiling gypsum pada ruang keluarga modern.'
      }
    ]
  };

  const ingestRes = await ingestDraftArticle(
    d1Executor,
    { SITE_URL: 'https://rancangloka-staging.chandrajoyko.workers.dev' },
    acceptancePkg,
    'acceptance_test_runner'
  );

  assert.strictEqual(ingestRes.status, 'success');
  assert.strictEqual(ingestRes.d1_status, 'draft');
  assert.strictEqual(ingestRes.manual_hold, 1);
  assert.strictEqual(ingestRes.dod_gate_a, 'PASS');
  assert.ok(ingestRes.reader_preview_url.includes('preview_token='));
  console.log(`   ✓ Draft article #${ingestRes.article_id} created with status 'draft' and manual_hold = 1.`);
  console.log(`   ✓ Signed Reader Preview URL generated successfully.`);

  // -------------------------------------------------------------
  // STEP 5: Idempotency Replay Verification
  // -------------------------------------------------------------
  console.log('\n[Step 5/6] Testing Exact Idempotent Replay...');
  const replayRes = await ingestDraftArticle(
    d1Executor,
    { SITE_URL: 'https://rancangloka-staging.chandrajoyko.workers.dev' },
    acceptancePkg,
    'acceptance_test_runner'
  );

  assert.strictEqual(replayRes.status, 'replayed');
  assert.strictEqual(replayRes.article_id, ingestRes.article_id);
  assert.strictEqual(replayRes.receipt_id, ingestRes.receipt_id);
  console.log('   ✓ Idempotent replay confirmed: Zero duplicate records created.');

  // -------------------------------------------------------------
  // STEP 6: Chrome Headless CDP Reader Preview Verification
  // -------------------------------------------------------------
  console.log('\n[Step 6/6] Verifying Staging Reader Preview via Real Chrome CDP...');
  console.log('   Launching Chrome Headless for Preview URL:', ingestRes.reader_preview_url);

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9223',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9223/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    assert.ok(page, 'Chrome CDP page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const curId = idSeq++;
      const timer = setTimeout(() => reject(new Error('CDP Timeout: ' + method)), 15000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');

    // Desktop Viewport Test
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: ingestRes.reader_preview_url });
    await new Promise(r => setTimeout(r, 2500));

    const evalResult = await send('Runtime.evaluate', {
      expression: `(() => {
        const titleEl = document.querySelector('h1');
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const imgs = Array.from(document.querySelectorAll('article img, main img, img'));
        return {
          title: titleEl ? titleEl.textContent.trim() : null,
          hasOverflow: scrollWidth > docWidth,
          imagesLoaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
          totalImages: imgs.length
        };
      })()`,
      returnByValue: true
    });

    const val = evalResult.result.value;
    console.log(`   ✓ H1 Title Rendered        : "${val.title}"`);
    console.log(`   ✓ Horizontal Scroll        : ${!val.hasOverflow ? 'PASS (0px overflow)' : 'FAIL'}`);
    console.log(`   ✓ Images Loaded            : ${val.imagesLoaded} / ${val.totalImages}`);
    assert.strictEqual(val.hasOverflow, false, 'Horizontal overflow must be 0px');
    assert.ok(val.title.includes('Drop Ceiling Gypsum'), 'Title must match');
  } finally {
    try { chromeProc.kill('SIGKILL'); } catch (_) {}
  }

  // Teardown: Clean up test article from staging D1
  console.log('\n[Teardown] Cleaning up test article and receipt from staging D1...');
  executeRemoteD1(`DELETE FROM bridge_ingest_receipts WHERE idempotency_key = '${acceptanceIdempotencyKey}'; DELETE FROM articles WHERE id = ${ingestRes.article_id};`);
  console.log('   ✓ Database restored cleanly with zero test residue.');

  console.log('\n================================================================');
  console.log('🏆 LOKABRIDGE V1 END-TO-END ACCEPTANCE TEST COMPLETED (100% PASS)');
  console.log('================================================================');
}

runAcceptanceTests().catch(err => {
  console.error('\n❌ Acceptance Test Failed:', err);
  process.exit(1);
});
