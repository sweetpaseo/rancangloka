/**
 * RancangLoka — Staff Audit Remediation Regression Suite
 * Milestone: HERMES-STAFF-AUDIT-REMEDIATION-V1 (F-01, F-02, F-03, F-07)
 *
 * Deterministic, zero paid inference, zero network. Verifies:
 *   F-01: genuine JEV shadow supervision is invoked (spy) and never fabricates a
 *         PASS when JEV is disabled / errors (SKIPPED_DISABLED / NOT_EXECUTED).
 *   F-02: Maya + SEON topic gate runs in both modes; Owner topic never replaced.
 *   F-03: API-key presence NEVER authorizes paid execution.
 *   F-07: Budi media pipeline mock is fail-closed unless explicitly opted in.
 */
import assert from 'node:assert/strict';

let passed = 0;
let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log('  ✅ PASS: ' + name);
    passed++;
  } catch (err) {
    console.log('  ❌ FAIL: ' + name + ' :: ' + (err?.message || err));
    failed++;
  }
}

function wordCount(md) {
  return (md || '').split(/\s+/).filter(Boolean);
}

async function main() {
  console.log('🧪 Staff Audit Remediation Regression Suite (F-01/F-02/F-03/F-07)...\n');

  const {
    executeMayaSeonTopicGate
  } = await import('../src/lib/editorial/maya-seon-topic-gate.ts');
  const {
    executeBudiMediaPipeline
  } = await import('../src/lib/editorial/budi-media-pipeline.ts');
  const {
    observeCandidateShadowDecision
  } = await import('../src/lib/decision/index.ts');

  // ============================================================
  // F-02 — Topic Gate: OWNER_SELECTED_TOPIC preserves topic verbatim
  // ============================================================
  console.log('--- F-02: Maya + SEON topic gate ---');

  await test('F-02/A: OWNER mode preserves Owner topic verbatim; both staff run', () => {
    const res = executeMayaSeonTopicGate({
      mode: 'OWNER_SELECTED_TOPIC',
      ownerTopic: 'Kusen Aluminium vs uPVC untuk Rumah Tropis',
      ownerFocusKeyword: 'kusen aluminium',
      ownerRequestedTitle: 'Kusen Aluminium vs uPVC untuk Rumah Tropis',
      ownerCategoryId: 'material'
    });
    assert.strictEqual(res.mode, 'OWNER_SELECTED_TOPIC');
    assert.strictEqual(res.topic, 'Kusen Aluminium vs uPVC untuk Rumah Tropis', 'Owner topic must be preserved verbatim');
    assert.strictEqual(res.productionChannel, 'manual_owner');
    assert.strictEqual(res.receipts.length, 2, 'Maya + SEON must each emit a receipt');
    const mayaR = res.receipts.find((r) => r.staff_machine_id === 'maya');
    const seonR = res.receipts.find((r) => r.staff_machine_id === 'seo_specialist_lead');
    assert.ok(mayaR, 'Maya receipt present');
    assert.ok(seonR, 'SEON receipt present');
    assert.strictEqual(mayaR.publishing_authority, 0);
    assert.strictEqual(seonR.publishing_authority, 0);
    assert.ok(['DETERMINISTIC_EXECUTED', 'NOT_EXECUTED'].includes(mayaR.status));
    assert.ok(['DETERMINISTIC_EXECUTED', 'NOT_EXECUTED'].includes(seonR.status));
  });

  await test('F-02/B: OWNER mode never silently replaces topic even when blocked', () => {
    // Owner keyword contains a forbidden conjunction -> SEON blocks, topic preserved.
    const res = executeMayaSeonTopicGate({
      mode: 'OWNER_SELECTED_TOPIC',
      ownerTopic: 'Panduan Lengkap Kusen Rumah',
      ownerFocusKeyword: 'kusen / jendela / pintu',
      ownerRequestedTitle: 'Panduan Lengkap Kusen Rumah'
    });
    assert.strictEqual(res.topic, 'Panduan Lengkap Kusen Rumah', 'Topic must still be the Owner topic');
    if (!res.eligible) {
      assert.ok(res.blockedReason, 'Blocked result must explain why');
      assert.ok(res.topic === 'Panduan Lengkap Kusen Rumah');
    }
  });

  await test('F-02/C: AUTONOMOUS mode selects an eligible topic or fails closed honestly', () => {
    const res = executeMayaSeonTopicGate({ mode: 'AUTONOMOUS_TOPIC_SELECTION' });
    assert.strictEqual(res.mode, 'AUTONOMOUS_TOPIC_SELECTION');
    assert.strictEqual(res.productionChannel, 'hermes');
    assert.strictEqual(res.receipts.length, 2, 'Maya + SEON must each emit a receipt');
    const mayaR = res.receipts.find((r) => r.staff_machine_id === 'maya');
    assert.strictEqual(mayaR.authority, 'SELECTION');
    if (res.eligible) {
      assert.ok(res.topic, 'Eligible autonomous result must carry a selected topic');
    } else {
      assert.ok(res.blockedReason, 'Ineligible result must explain why (no fabrication)');
    }
  });

  await test('F-02/D: MODE A missing owner topic fails closed, no fabrication', () => {
    const res = executeMayaSeonTopicGate({ mode: 'OWNER_SELECTED_TOPIC' });
    assert.strictEqual(res.topic, null);
    assert.strictEqual(res.eligible, false);
    assert.match(String(res.blockedReason), /OWNER_TOPIC_MISSING/);
    assert.strictEqual(res.receipts.length, 0, 'No staff receipts when input invalid');
  });

  // ============================================================
  // F-01 — Genuine JEV shadow supervision: invocation-spy + negative paths
  // ============================================================
  console.log('\n--- F-01: genuine JEV shadow supervision ---');

  await test('F-01/A: JEV observer is INVOKED via spy provider and result recorded', async () => {
    let invoked = 0;
    let seenState = null;
    const spyProvider = {
      async evaluate(state) {
        invoked++;
        seenState = state;
        return {
          nextAction: 'continue',
          needsHumanReview: 0.1,
          publicationRisk: 'low'
        };
      }
    };
    const signals = {
      project: 'RancangLoka',
      articleId: 4242,
      slug: 'spy-article',
      articleGenerationCompleted: true,
      editorialValidationPassed: true,
      referencesPresent: true,
      heroImagePresent: true,
      duplicateSlug: false,
      readinessStatus: 'READY_TO_SCHEDULE'
    };
    const obs = await observeCandidateShadowDecision(signals, {
      provider: spyProvider,
      env: { JEV_ENABLED: 'true', JEV_MODE: 'shadow' }
    });
    assert.strictEqual(invoked, 1, 'JEV provider must be invoked exactly once');
    assert.ok(seenState, 'JEV must receive the minimal-state signals');
    assert.ok(obs, 'Observation must be produced');
    assert.notStrictEqual(obs.status, 'FALLBACK', 'Shadow observation must NOT be a fallback when provider works');
    assert.strictEqual(String(obs.authoritative_decision), 'continue', 'Deterministic authority remains continue (advisory only)');
  });

  await test('F-01/B: JEV disabled -> FALLBACK/SKIPPED_DISABLED (no fabricated PASS)', async () => {
    const spyProvider = { async evaluate() { throw new Error('should not be called when disabled'); } };
    const signals = {
      project: 'RancangLoka', articleId: 1, slug: 'x',
      articleGenerationCompleted: true, editorialValidationPassed: true,
      referencesPresent: false, heroImagePresent: false, duplicateSlug: false
    };
    const obs = await observeCandidateShadowDecision(signals, {
      config: { enabled: false, mode: 'disabled', provider: 'openrouter', model: 'typesafe/jev-1.13', timeoutMs: 1, endpoint: 'http://x' }
    });
    assert.strictEqual(obs.status, 'FALLBACK', 'Disabled JEV must report FALLBACK, not PASS');
    assert.strictEqual(obs.fallbackReason, 'JEV_DISABLED');
  });

  await test('F-01/C: JEV never alters authoritative publishing decision', async () => {
    const spyProvider = {
      async evaluate() {
        // JEV tries to say "stop" — but it must NOT change authoritative decision.
        return { nextAction: 'stop', needsHumanReview: 1, publicationRisk: 'critical' };
      }
    };
    const signals = {
      project: 'RancangLoka', articleId: 9, slug: 'y',
      articleGenerationCompleted: true, editorialValidationPassed: true,
      referencesPresent: true, heroImagePresent: true, duplicateSlug: false
    };
    const obs = await observeCandidateShadowDecision(signals, {
      provider: spyProvider,
      env: { JEV_ENABLED: 'true', JEV_MODE: 'shadow' },
      authoritativeDecision: 'continue'
    });
    assert.strictEqual(String(obs.authoritative_decision), 'continue', 'JEV (stop) MUST NOT override deterministic authority');
  });

  // ============================================================
  // F-03 — Authorization safety: API key presence never = consent
  // ============================================================
  console.log('\n--- F-03: authorization safety ---');

  await test('F-03/A: autonomous-workflow no longer authorizes paid LLM by key presence', async () => {
    const src = await import('node:fs').then((m) => m.promises.readFile('src/lib/editorial/autonomous-workflow.ts', 'utf8'));
    // Strip single-line comments before scanning so documentation mentions don't
    // create false positives/negatives.
    const code = src.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    assert.ok(!code.includes('Boolean(process.env.SUMOPOD_API_KEY)'), 'Legacy key-presence authorization must be removed from executable code');
    assert.ok(!code.includes('process.env.AUTHORIZE_PAID_EDITORIAL_LLM ==='), 'Legacy env-flag-in-default must be removed from executable code');
    assert.ok(code.includes('allowPaidExecution: input.options?.allowPaidLlm === true'), 'Paid LLM must require explicit opt-in');
  });

  await test('F-03/B: expired grant => verifyPaidExecutionAuthorization returns null (zero dispatch authority)', async () => {
    const { verifyPaidExecutionAuthorization }
      = await import('../src/lib/editorial/paid-execution-authorization.ts');
    const { createTestGrant } = await import('./fixtures/test-paid-authorization-fixture.mjs');
    const { sign } = await import('node:crypto');
    try {
      const grant = createTestGrant({ budgetUsd: 0.35 });
      // Re-sign an EXPIRED token using the same ephemeral private key.
      const expiredClaims = { ...grant.claims, expiresAt: new Date(Date.now() - 1000).toISOString() };
      const enc = Buffer.from(JSON.stringify(expiredClaims)).toString('base64url');
      const token = `${enc}.${sign(null, Buffer.from(enc), grant.privateKey).toString('base64url')}`;
      const result = verifyPaidExecutionAuthorization(token, {
        operation: grant.claims.operation,
        model: grant.claims.model,
        topic: grant.topic,
        focusKeyword: grant.focusKeyword
      }, grant.publicKeyPem);
      assert.strictEqual(result, null, 'Expired grant must be rejected (null) => zero dispatch');
    } finally {
      // fixture cleanup handled per-grant; nothing persistent here
    }
  });

  await test('F-03/C: scope mismatch grant => rejected (topic/model/operation must match)', async () => {
    const { verifyPaidExecutionAuthorization }
      = await import('../src/lib/editorial/paid-execution-authorization.ts');
    const { createTestGrant } = await import('./fixtures/test-paid-authorization-fixture.mjs');
    const grant = createTestGrant({ budgetUsd: 0.35 });
    try {
      const result = verifyPaidExecutionAuthorization(grant.token, {
        operation: grant.claims.operation,
        model: grant.claims.model,
        topic: 'Atap Baja Ringan Yang Salah Scope',
        focusKeyword: 'atap baja ringan'
      }, grant.publicKeyPem);
      assert.strictEqual(result, null, 'Out-of-scope grant must be rejected => zero dispatch');
    } finally {
      grant.cleanup();
    }
  });

  await test('F-03/D: missing trust anchor (no public key) => rejected', async () => {
    const { verifyPaidExecutionAuthorization }
      = await import('../src/lib/editorial/paid-execution-authorization.ts');
    const { createTestGrant } = await import('./fixtures/test-paid-authorization-fixture.mjs');
    const grant = createTestGrant({ budgetUsd: 0.35 });
    try {
      // Pass an empty public key PEM override -> signature cannot be verified.
      const result = verifyPaidExecutionAuthorization(grant.token, {
        operation: grant.claims.operation,
        model: grant.claims.model,
        topic: grant.topic,
        focusKeyword: grant.focusKeyword
      }, '');
      assert.strictEqual(result, null, 'Missing trust anchor must reject the grant => zero dispatch');
    } finally {
      grant.cleanup();
    }
  });

  // ============================================================
  // F-07 — Budi media mock fail-closed
  // ============================================================
  console.log('\n--- F-07: media mock fail-closed ---');

  const fakeStoryboard = {
    article_id: 7777,
    article_slug: 'fake-article',
    article_title: 'Fake Article',
    cover: { suggested_alt_text: 'alt', educational_goal: 'g', main_idea: 'm' },
    inline_slots: [
      { slot_key: 'inline_context_1', visual_media_type: 'TECHNICAL_DIAGRAM_SVG', suggested_alt_text: 'a' }
    ]
  };
  const fakeDb = { prepare: () => ({ run: () => {}, get: () => null }) };

  await test('F-07/A: missing asset WITHOUT explicit mock opt-in => FAIL-CLOSED (PAID_GENERATION_UNAUTHORIZED)', async () => {
    const res = await executeBudiMediaPipeline(fakeDb, fakeStoryboard, '# Body\n\ntext', {
      allowPaidGeneration: false,
      rootDir: process.cwd() + '/nonexistent-root-for-test'
    });
    assert.strictEqual(res.success, false, 'Must fail closed when asset missing and mock not authorized');
    assert.strictEqual(res.error, 'PAID_GENERATION_UNAUTHORIZED', 'Default must NOT silently mock');
    assert.strictEqual(res.totalSpendUsd, 0, 'Zero spend');
  });

  await test('F-07/B: explicit mock opt-in => mock allowed (test/experimental only), zero spend', async () => {
    const res = await executeBudiMediaPipeline(fakeDb, fakeStoryboard, '# Body\n\ntext', {
      allowPaidGeneration: false,
      allowMockWhenMissing: true,
      rootDir: process.cwd() + '/nonexistent-root-for-test'
    });
    assert.strictEqual(res.totalSpendUsd, 0, 'Mock path must never spend');
    // Mock candidates point to experimental paths and carry a warning.
    assert.ok(Array.isArray(res.warnings) && res.warnings.some((w) => /referensi visual aman|Zero Paid Spend/i.test(w)), 'Mock must be explicitly warned');
  });

  await test('F-07/C: source default is fail-closed (allowMockWhenMissing === true, not ?? true)', async () => {
    const src = await import('node:fs').then((m) => m.promises.readFile('src/lib/editorial/budi-media-pipeline.ts', 'utf8'));
    assert.ok(src.includes('options.allowMockWhenMissing === true'), 'Default must be strict true-only opt-in');
    assert.ok(!src.includes('allowMockWhenMissing ?? true'), 'Legacy permissive default must be removed');
  });

  console.log('\n' + '='.repeat(56));
  console.log(`RESULT: ${passed} passed, ${failed} failed`);
  console.log('='.repeat(56));
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});