/**
 * BOUNDARY-NEGATIVE-1
 * Focused negative tests for the money, transport, media and text-only boundaries:
 *   A. Aggregate budget cap + single-use grant consumption
 *   B. Alternate transport / model / operation / scope rejection
 *   C. Unapproved (mock) visual cannot be bound into production render
 *   D. Text-only mode cannot reach external mutation paths
 *
 * Test-only Ed25519 trust anchors; no production key, no network, no spend.
 * Exit code 0 means every negative case was actually rejected.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateKeyPairSync } from 'node:crypto';

import { installTestTrustAnchors, createTestProviderOptions, TEST_EDITORIAL_MODEL } from './fixtures/test-host-attestation.mjs';

// Trust anchors MUST be installed BEFORE the authorization module is loaded:
// that module resolves its trust-anchor path at import time.
const ANCHORS = installTestTrustAnchors();
process.env.SUMOPOD_API_KEY = 'test-only-transport-placeholder';

const { verifyPaidExecutionAuthorization, consumePaidExecutionAuthorization } =
  await import('../src/lib/editorial/paid-execution-authorization.ts');
const { EditorialLlmProvider } = await import('../src/lib/editorial/editorial-llm-provider.ts');
const { resolveVisualPlacements } = await import('../src/lib/media/anchor-resolver.ts');

const OWNER_PEM = fs.readFileSync(ANCHORS.ownerPublicPath, 'utf8');

const TOPIC = 'Atap Spandek vs Genteng Pasir';
const KEYWORD = 'atap spandek vs genteng pasir';
const OPERATION = 'editorial.v2.text-only-pilot';

let passed = 0;
let total = 0;

async function test(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    process.exitCode = 1;
  }
}

function expectations(overrides = {}) {
  return { operation: OPERATION, model: TEST_EDITORIAL_MODEL, topic: TOPIC, focusKeyword: KEYWORD, ...overrides };
}

function provider(fetchFn, overrides = {}) {
  return new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey: 'test-transport-placeholder',
    model: TEST_EDITORIAL_MODEL,
    maxTokens: 512,
    fetchFn,
    authorizationPublicKeyPem: fs.readFileSync(ANCHORS.ownerPublicPath, 'utf8'),
    ...overrides
  });
}

function request(token) {
  return {
    messages: [{ role: 'user', content: 'Tulis draf pendek.' }],
    paidAuthorization: { token, operation: OPERATION, topic: TOPIC, focusKeyword: KEYWORD }
  };
}

console.log('===========================================================');
console.log('BOUNDARY NEGATIVE — MONEY, TRANSPORT, MEDIA, MUTATION');
console.log('===========================================================');

// ---------------------------------------------------------------------------
// A. Aggregate budget cap
// ---------------------------------------------------------------------------
await test('A1. A grant above the aggregate budget ceiling is rejected', () => {
  const over = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD, budgetUsd: 0.06 });
  assert.equal(verifyPaidExecutionAuthorization(over.token, expectations(), OWNER_PEM), null);
});

await test('A2. A grant at the ceiling verifies, then can only be consumed once', async () => {
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD, budgetUsd: 0.05 });
  const claims = verifyPaidExecutionAuthorization(grant.token, expectations(), OWNER_PEM);
  assert.ok(claims);
  assert.equal(await consumePaidExecutionAuthorization(claims), true);
  assert.equal(await consumePaidExecutionAuthorization(claims), false,
    'a second dispatch must not be authorized by the same single-use grant');
});

await test('A3. A request whose conservative estimate exceeds the budget never dispatches and never burns the grant', async () => {
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD, budgetUsd: 0.05 });
  const replayFilesBefore = fs.readdirSync(ANCHORS.replayDir).length;
  let transportCalls = 0;

  const stub = createTestProviderOptions({ text: '# Draf uji\n\nIsi draf uji.' });
  const llm = provider(async (input, init) => {
    transportCalls++;
    return stub.fetchFn(input, init);
  });

  const huge = 'x'.repeat(600_000);
  const res = await llm.generate({
    messages: [{ role: 'user', content: huge }],
    paidAuthorization: { token: grant.token, operation: OPERATION, topic: TOPIC, focusKeyword: KEYWORD }
  });

  assert.equal(res.success, false);
  assert.equal(res.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED');
  assert.equal(transportCalls, 0, 'no billable transport call may occur over budget');
  assert.equal(fs.readdirSync(ANCHORS.replayDir).length, replayFilesBefore, 'the grant must not be consumed');

  // The unspent grant must still be usable for an in-budget request.
  const control = await llm.generate(request(grant.token));
  assert.equal(control.success, true, control.error);
  assert.equal(transportCalls, 1, 'exactly one billable dispatch is allowed by the grant');
});

await test('A4. A consumed grant cannot fund a second dispatch (no aggregate overrun)', async () => {
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD, budgetUsd: 0.05 });
  const stub = createTestProviderOptions({ text: '# Draf uji\n\nIsi draf uji.' });
  let transportCalls = 0;
  const llm = provider(async (input, init) => {
    transportCalls++;
    return stub.fetchFn(input, init);
  });

  const first = await llm.generate(request(grant.token));
  assert.equal(first.success, true, first.error);
  const second = await llm.generate(request(grant.token));
  assert.equal(second.success, false, 'the same grant must not fund a second billable dispatch');
  assert.equal(second.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED');
  assert.equal(transportCalls, 1, 'total dispatches must stay at one');
});

// ---------------------------------------------------------------------------
// B. Alternate transport / model / operation / scope
// ---------------------------------------------------------------------------
await test('B1. A grant scoped to another model does not authorize this transport', () => {
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });
  assert.equal(verifyPaidExecutionAuthorization(grant.token, expectations({ model: 'gpt-5.6-luna' }), OWNER_PEM), null);
});

await test('B2. A grant scoped to another operation does not authorize this transport', () => {
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });
  assert.equal(verifyPaidExecutionAuthorization(grant.token, expectations({ operation: 'media.image.generate' }), OWNER_PEM), null);
});

await test('B3. A grant scoped to another topic or keyword does not authorize this transport', () => {
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });
  assert.equal(verifyPaidExecutionAuthorization(grant.token, expectations({ topic: 'Topik Lain' }), OWNER_PEM), null);
  assert.equal(verifyPaidExecutionAuthorization(grant.token, expectations({ focusKeyword: 'kata kunci lain' }), OWNER_PEM), null);
});

await test('B4. Expired, unbounded, or replay-capable grants are rejected', () => {
  const now = Date.now();
  const expired = ANCHORS.mintPaidGrant({
    topic: TOPIC, focusKeyword: KEYWORD,
    overrides: {
      issuedAt: new Date(now - 20 * 60_000).toISOString(),
      expiresAt: new Date(now - 60_000).toISOString()
    }
  });
  assert.equal(verifyPaidExecutionAuthorization(expired.token, expectations(), OWNER_PEM), null);

  const tooLong = ANCHORS.mintPaidGrant({
    topic: TOPIC, focusKeyword: KEYWORD,
    overrides: {
      issuedAt: new Date(now - 1000).toISOString(),
      expiresAt: new Date(now + 30 * 60_000).toISOString()
    }
  });
  assert.equal(verifyPaidExecutionAuthorization(tooLong.token, expectations(), OWNER_PEM), null);

  const multiDispatch = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD, overrides: { maxDispatches: 5 } });
  assert.equal(verifyPaidExecutionAuthorization(multiDispatch.token, expectations(), OWNER_PEM), null);
});

await test('B5. An alternate transport with a valid API key but no grant is rejected before dispatch', async () => {
  let transportCalls = 0;
  const llm = provider(async () => {
    transportCalls++;
    throw new Error('transport must not be reached without a grant');
  });

  const res = await llm.generate({ messages: [{ role: 'user', content: 'Tulis draf pendek.' }] });
  assert.equal(res.success, false);
  assert.equal(res.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED');
  assert.equal(transportCalls, 0);
});

await test('B6. A forged bearer token is rejected even over an injected mock transport', async () => {
  let transportCalls = 0;
  const llm = provider(async () => {
    transportCalls++;
    throw new Error('transport must not be reached with a forged token');
  });

  const res = await llm.generate({
    messages: [{ role: 'user', content: 'Tulis draf pendek.' }],
    paidAuthorization: {
      token: `${Buffer.from(JSON.stringify({ version: 1 })).toString('base64url')}.AAAA`,
      operation: OPERATION,
      topic: TOPIC,
      focusKeyword: KEYWORD
    }
  });
  assert.equal(res.success, false);
  assert.equal(transportCalls, 0);
});

// ---------------------------------------------------------------------------
// C. Mock / unapproved visual binding
// ---------------------------------------------------------------------------
const MANIFEST_BASE = {
  manifest_version: '1.0',
  article_id: '10030',
  article_slug: 'uji-anchor',
};

function visualItem(overrides = {}) {
  return {
    visual_id: 'vis_mock_1',
    slot_key: 'inline_context_1',
    media_type: 'photograph',
    priority: 'helpful',
    placement: {
      target_heading_text: 'Pertimbangan Utama',
      position: 'after_heading'
    },
    visual_purpose: 'Menunjukkan kondisi atap rumah.',
    visual_brief: {
      prompt_indonesian: 'Foto atap rumah tropis.',
      storytelling_class: 'context',
      aspect_ratio: '16:9',
      intended_width: 1312,
      intended_height: 672
    },
    caption: 'Atap rumah.',
    alt_text: 'Atap rumah tropis.',
    asset_id: 'ast_mock_1',
    storage_key: 'media/mock-1.webp',
    review_status: 'PENDING',
    editorial_approval: 'PENDING',
    ...overrides
  };
}

const ARTICLE_HTML = '<h2>Pertimbangan Utama</h2><p>Isi paragraf pertama.</p><p>Isi paragraf kedua.</p>';

await test('C1. An unapproved mock visual is never bound into the production render', () => {
  const result = resolveVisualPlacements(ARTICLE_HTML, {
    ...MANIFEST_BASE,
    visual_items: [visualItem()]
  }, { allowUnapprovedInPreview: false });

  const unapproved = result.warnings.filter((w) => w.code === 'UNAPPROVED_MEDIA');
  assert.equal(unapproved.length, 1, 'the unapproved item must be reported');
  assert.equal(result.placedCount, 0, 'no unapproved visual may be placed');
  assert.ok(!result.html.includes('media/mock-1.webp'), 'no unapproved asset may leak into the HTML');
  assert.equal(result.html, ARTICLE_HTML);
});

await test('C2. The same visual binds only after explicit editorial approval (control)', () => {
  const result = resolveVisualPlacements(ARTICLE_HTML, {
    ...MANIFEST_BASE,
    visual_items: [visualItem({ editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION' })]
  }, { allowUnapprovedInPreview: false });

  assert.equal(result.warnings.filter((w) => w.code === 'UNAPPROVED_MEDIA').length, 0);
  assert.equal(result.placedCount, 1);
  assert.ok(result.html.includes('media/mock-1.webp'));
});

await test('C3. A preview flag never promotes an unapproved visual into the published render path', () => {
  const preview = resolveVisualPlacements(ARTICLE_HTML, {
    ...MANIFEST_BASE,
    visual_items: [visualItem()]
  }, { allowUnapprovedInPreview: true });
  assert.equal(preview.placedCount, 1, 'preview may render it');

  const production = resolveVisualPlacements(ARTICLE_HTML, {
    ...MANIFEST_BASE,
    visual_items: [visualItem()]
  }, { allowUnapprovedInPreview: false });
  assert.equal(production.placedCount, 0, 'production must still refuse it');
});

// ---------------------------------------------------------------------------
// D. Text-only external mutation
// ---------------------------------------------------------------------------
await test('D1. Text-only run cannot reach an external mutation path', async () => {
  const { executeHermesRunner, buildRoofingEvidencePack } = await import('./hermes-eu-autonomous-runner.mjs');

  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });
  process.env.HERMES_HOST_ATTESTATION = ANCHORS.mintAttestation();
  process.env.EDITORIAL_PAID_AUTHORIZATION = grant.token;

  const realFetch = globalThis.fetch;
  let externalCalls = 0;
  globalThis.fetch = (() => {
    externalCalls++;
    throw new Error('TEXT_ONLY_EXTERNAL_MUTATION_BLOCKED');
  });

  const trialsRoot = path.resolve(process.cwd(), 'scripts/content-bootstrap/trials/text-only-runs');
  try {
    const res = await executeHermesRunner(
      ['--topic', TOPIC, '--focus-keyword', KEYWORD, '--text-only'],
      {
        throwOnError: true,
        allowLocalExecutionForTesting: true,
        allowTestAdapter: true,
        llmOptions: createTestProviderOptions({
          text: '# Atap Spandek vs Genteng Pasir: Pertimbangan Atap\n\nAtap spandek vs genteng pasir punya karakter berbeda pada atap rumah tropis.'
        }),
        researchJobExecutor: ANCHORS.createResearchExecutorStub(buildRoofingEvidencePack()),
        testSeamAuthorization: ANCHORS.mintTestSeamAuthorization([
          'test_adapter',
          'llm_transport',
          'research_job_executor'
        ]),
        sideEffectSpies: {
          get media() { throw new Error('MEDIA_DISPATCH_TOUCHED_IN_TEXT_ONLY'); },
          get visualManifest() { throw new Error('VISUAL_MANIFEST_TOUCHED_IN_TEXT_ONLY'); },
          get ingest() { throw new Error('INGEST_TOUCHED_IN_TEXT_ONLY'); },
          get r2() { throw new Error('R2_TOUCHED_IN_TEXT_ONLY'); },
          get publish() { throw new Error('PUBLISH_TOUCHED_IN_TEXT_ONLY'); },
          get schedule() { throw new Error('SCHEDULE_TOUCHED_IN_TEXT_ONLY'); }
        }
      }
    );

    assert.equal(externalCalls, 0, 'text-only mode must not perform any external network mutation');
    assert.equal(res.mode, 'TEXT_ONLY');
    assert.equal(res.editorialJobResult.publicationStatus, 'DRAFT');
    assert.equal((res.editorialJobResult.dispatchedMediaJobs || []).length, 0);
    assert.notEqual(res.editorialJobResult.humanStopGateStatus, 'PUBLISHED');
  } finally {
    globalThis.fetch = realFetch;
    try {
      if (grant.claims.executionId && /^[A-Za-z0-9_-]+$/.test(grant.claims.executionId)) {
        fs.rmSync(path.join(trialsRoot, grant.claims.executionId), { recursive: true, force: true });
      }
    } catch {}
  }
});

// ---------------------------------------------------------------------------
// E. Injected execution seams require a test-seam authorization (fail-closed)
// ---------------------------------------------------------------------------
await test('E1. Runtime seam injection without test-seam authorization is rejected', async () => {
  const { executeHermesRunner } = await import('./hermes-eu-autonomous-runner.mjs');
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });
  process.env.EDITORIAL_PAID_AUTHORIZATION = grant.token;
  process.env.HERMES_HOST_ATTESTATION = ANCHORS.mintAttestation();

  let rejected = false;
  try {
    await executeHermesRunner(
      ['--topic', TOPIC, '--focus-keyword', KEYWORD, '--text-only'],
      {
        throwOnError: true,
        allowLocalExecutionForTesting: true,
        allowTestAdapter: true,
        llmOptions: createTestProviderOptions({ text: '# Fixture seam text' })
      }
    );
  } catch (err) {
    rejected = /TEST_SEAM_FORBIDDEN/.test(String(err?.message));
  }

  assert.equal(rejected, true, 'Seam injection without a token must fail closed');
});

await test('E2. Test-seam token scoped to different seams cannot lift execution seams', async () => {
  const { executeHermesRunner } = await import('./hermes-eu-autonomous-runner.mjs');
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });
  process.env.EDITORIAL_PAID_AUTHORIZATION = grant.token;
  process.env.HERMES_HOST_ATTESTATION = ANCHORS.mintAttestation();

  let rejected = false;
  try {
    await executeHermesRunner(
      ['--topic', TOPIC, '--focus-keyword', KEYWORD, '--text-only'],
      {
        throwOnError: true,
        allowLocalExecutionForTesting: true,
        allowTestAdapter: true,
        llmOptions: createTestProviderOptions({ text: '# Fixture seam text' }),
        testSeamAuthorization: ANCHORS.mintTestSeamAuthorization(['research_job_executor'])
      }
    );
  } catch (err) {
    rejected = /TEST_SEAM_FORBIDDEN/.test(String(err?.message));
  }

  assert.equal(rejected, true, 'A token that does not cover llm_transport must be rejected');
});

await test('E3. Caller-supplied trust anchor cannot supersede the host Owner anchor', async () => {
  const foreign = generateKeyPairSync('ed25519');
  const foreignPem = foreign.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const grant = ANCHORS.mintPaidGrant({ topic: TOPIC, focusKeyword: KEYWORD });

  const expected = { operation: OPERATION, model: TEST_EDITORIAL_MODEL, topic: TOPIC, focusKeyword: KEYWORD };
  assert.equal(
    verifyPaidExecutionAuthorization(grant.token, expected, foreignPem),
    null,
    'A foreign trust anchor must be rejected even when supplied by the caller'
  );
  assert.ok(
    verifyPaidExecutionAuthorization(grant.token, expected, OWNER_PEM),
    'The host anchor itself remains accepted'
  );
});

ANCHORS.cleanup();

console.log('===========================================================');
console.log(`SUITE COMPLETE: ${passed}/${total} TESTS PASSED`);
console.log('===========================================================');
process.exit(process.exitCode || 0);