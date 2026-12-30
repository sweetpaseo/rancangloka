/**
 * Comprehensive Deterministic Test Suite for Extended Canonical Hermes Runner
 * Tests dynamic parameterization, strict text-only boundaries, dry-run contract,
 * and execution integrity invariants.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseCommandLineArgs,
  buildRoofingEvidencePack,
  executeHermesRunner
} from './hermes-eu-autonomous-runner.mjs';
import { validateExecutionClaim, CANONICAL_STAFF_MACHINE_IDS } from '../src/lib/safety/safety-types.ts';
import { getStaffDefinitions, registerAllCanonicalStaffMembers } from '../src/lib/mission-control/staff-registry.ts';
import { installTestTrustAnchors, createTestProviderOptions } from './fixtures/test-host-attestation.mjs';

console.log('===========================================================');
console.log('🧪 TEST SUITE: CANONICAL HERMES RUNNER PARAMETERIZATION');
console.log('===========================================================');

let passedCount = 0;
let totalCount = 0;

function test(title, fn) {
  totalCount++;
  try {
    fn();
    console.log(`  [PASS] T${String(totalCount).padStart(2, '0')}: ${title}`);
    passedCount++;
  } catch (err) {
    console.error(`  [FAIL] T${String(totalCount).padStart(2, '0')}: ${title}`);
    console.error(`         ${err.message}`);
    throw err;
  }
}

async function asyncTest(title, fn) {
  totalCount++;
  try {
    await fn();
    console.log(`  [PASS] T${String(totalCount).padStart(2, '0')}: ${title}`);
    passedCount++;
  } catch (err) {
    console.error(`  [FAIL] T${String(totalCount).padStart(2, '0')}: ${title}`);
    console.error(`         ${err.message}`);
    throw err;
  }
}

// ----------------------------------------------------------------------------
// Test 1: Dynamic topic and focus keyword resolve correctly
// ----------------------------------------------------------------------------
test('Dynamic topic and focus keyword resolve correctly', () => {
  const parsed = parseCommandLineArgs([
    '--topic', 'Atap Spandek vs Genteng Pasir',
    '--focus-keyword', 'atap spandek vs genteng pasir',
    '--text-only',
    '--dry-run'
  ]);

  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.topic, 'Atap Spandek vs Genteng Pasir');
  assert.equal(parsed.focusKeyword, 'atap spandek vs genteng pasir');
  assert.equal(parsed.textOnly, true);
  assert.equal(parsed.dryRun, true);
});

// ----------------------------------------------------------------------------
// Test 2: Missing or invalid parameters fail closed
// ----------------------------------------------------------------------------
test('Missing or invalid parameters fail closed', () => {
  // Missing focus keyword
  const p1 = parseCommandLineArgs(['--topic', 'Atap Spandek vs Genteng Pasir']);
  assert.ok(p1.errors.some(e => e.includes('MISSING_REQUIRED_PARAMETER: --focus-keyword')));

  // Missing topic
  const p2 = parseCommandLineArgs(['--focus-keyword', 'atap spandek']);
  assert.ok(p2.errors.some(e => e.includes('MISSING_REQUIRED_PARAMETER: --topic')));

  // Empty topic value
  const p3 = parseCommandLineArgs(['--topic', '--focus-keyword', 'test']);
  assert.ok(p3.errors.some(e => e.includes('MISSING_ARG_VALUE')));

  // Text-only without topic
  const p4 = parseCommandLineArgs(['--text-only']);
  assert.ok(p4.errors.some(e => e.includes('MISSING_REQUIRED_PARAMETER: --topic and --focus-keyword')));
});

// ----------------------------------------------------------------------------
// Test 3: Unknown arguments are rejected
// ----------------------------------------------------------------------------
test('Unknown arguments are rejected', () => {
  const p = parseCommandLineArgs(['--arbitrary-flag', '--unknown-option=123']);
  assert.equal(p.errors.length, 2);
  assert.ok(p.errors[0].includes('UNKNOWN_ARGUMENT: --arbitrary-flag'));
  assert.ok(p.errors[1].includes('UNKNOWN_ARGUMENT: --unknown-option=123'));
});

// ----------------------------------------------------------------------------
// Test 4: Hosted pilot mode rejects Windows-local execution
// ----------------------------------------------------------------------------
await asyncTest('Hosted pilot mode rejects Windows-local execution', async () => {
  if (process.platform === 'win32') {
    let rejected = false;
    try {
      await executeHermesRunner([
        '--topic', 'Atap Spandek vs Genteng Pasir',
        '--focus-keyword', 'atap spandek vs genteng pasir',
        '--text-only'
      ], {
        throwOnError: true,
        allowLocalExecutionForTesting: false
      });
    } catch (err) {
      if (err.message.includes('HOSTED_EXECUTION_REQUIRED')) {
        rejected = true;
      }
    }
    assert.equal(rejected, true, 'Must fail closed with HOSTED_EXECUTION_REQUIRED on Windows');
  } else {
    assert.ok(true);
  }
});

// ----------------------------------------------------------------------------
// Test 5: Dry-run makes zero paid inference calls
// ----------------------------------------------------------------------------
await asyncTest('Dry-run makes zero paid inference calls ($0.00 spend)', async () => {
  let dryRunCompleted = false;
  let reportedSpend = -1;

  const res = await executeHermesRunner([
    '--topic', 'Atap Spandek vs Genteng Pasir',
    '--focus-keyword', 'atap spandek vs genteng pasir',
    '--text-only',
    '--dry-run'
  ], {
    onDryRunComplete: (meta) => {
      dryRunCompleted = true;
      reportedSpend = meta.spendUsd;
    }
  });

  assert.equal(dryRunCompleted, true);
  assert.equal(reportedSpend, 0.00);
  assert.equal(res.status, 'DRY_RUN_VERIFIED_READY_FOR_OWNER_EXECUTION');
});

// ----------------------------------------------------------------------------
// Test-only trust anchors and the deterministic text-only run harness.
// Ephemeral Ed25519 keys live in a temp directory owned by this process. The
// production attestation/authorization gates are untouched and still enforce
// real Owner signatures; these keys only satisfy those gates inside this test.
// ----------------------------------------------------------------------------
const TEST_ANCHORS = installTestTrustAnchors();
if (!process.env.SUMOPOD_API_KEY) {
  process.env.SUMOPOD_API_KEY = 'test-only-transport-placeholder';
}

const TEXT_ONLY_TOPIC = 'Atap Spandek vs Genteng Pasir';
const TEXT_ONLY_KEYWORD = 'atap spandek vs genteng pasir';
const FIXTURE_TEXT = '# Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?\n\nAtap spandek vs genteng pasir memiliki karakter berbeda saat dipasang di atap rumah. Pilihan akhir tetap menyesuaikan atap spandek vs genteng pasir.';
const TRIALS_ROOT = path.resolve(process.cwd(), 'scripts/content-bootstrap/trials/text-only-runs');

function cleanupTrialArtifacts(executionId) {
  try {
    if (executionId && /^[A-Za-z0-9_-]+$/.test(executionId)) {
      fs.rmSync(path.join(TRIALS_ROOT, executionId), { recursive: true, force: true });
    }
  } catch {}
}

function buildTextOnlyRunOptions(onTextOnlyComplete) {
  const grant = TEST_ANCHORS.mintPaidGrant({ topic: TEXT_ONLY_TOPIC, focusKeyword: TEXT_ONLY_KEYWORD });
  process.env.HERMES_HOST_ATTESTATION = TEST_ANCHORS.mintAttestation();
  process.env.EDITORIAL_PAID_AUTHORIZATION = grant.token;
  const evidencePack = buildRoofingEvidencePack();
  return {
    grant,
    options: {
      throwOnError: true,
      allowLocalExecutionForTesting: true,
      allowTestAdapter: true,
      llmOptions: createTestProviderOptions({ text: FIXTURE_TEXT }),
      researchJobExecutor: TEST_ANCHORS.createResearchExecutorStub(evidencePack),
      testSeamAuthorization: TEST_ANCHORS.mintTestSeamAuthorization([
        'test_adapter',
        'llm_transport',
        'research_job_executor'
      ]),
      onTextOnlyComplete
    }
  };
}

// ----------------------------------------------------------------------------
// Test 6: Text-only mode invokes zero media generation operations
// ----------------------------------------------------------------------------
await asyncTest('Text-only mode invokes zero media generation operations', async () => {
  let mediaInvoked = true;
  const { grant, options } = buildTextOnlyRunOptions((meta) => { mediaInvoked = meta.mediaInvoked; });
  try {
    const res = await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);
    assert.equal(mediaInvoked, false, 'Media must NEVER be invoked in text-only mode');
    assert.equal(res.mode, 'TEXT_ONLY');
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

// ----------------------------------------------------------------------------
// Test 7: Text-only mode constructs no visual manifest
// ----------------------------------------------------------------------------
await asyncTest('Text-only mode constructs no visual manifest', async () => {
  let manifestConstructed = true;
  const { grant, options } = buildTextOnlyRunOptions((meta) => { manifestConstructed = meta.visualManifestConstructed; });
  try {
    await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);
    assert.equal(manifestConstructed, false, 'Visual manifest must NOT be constructed');
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

// ----------------------------------------------------------------------------
// Test 8: Text-only mode performs zero ingestion requests
// ----------------------------------------------------------------------------
await asyncTest('Text-only mode performs zero ingestion requests', async () => {
  let ingestInvoked = true;
  const { grant, options } = buildTextOnlyRunOptions((meta) => { ingestInvoked = meta.ingestInvoked; });
  try {
    await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);
    assert.equal(ingestInvoked, false, 'Staging ingestion must NOT be invoked in text-only mode');
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

// ----------------------------------------------------------------------------
// Test 9: Text-only mode performs zero D1 or R2 write operations
// ----------------------------------------------------------------------------
await asyncTest('Text-only mode performs zero D1 or R2 write operations', async () => {
  let mutationsCount = -1;
  const { grant, options } = buildTextOnlyRunOptions((meta) => { mutationsCount = meta.dbMutations; });
  try {
    await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);
    assert.equal(mutationsCount, 0, 'Database mutations must strictly be 0');
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

// ----------------------------------------------------------------------------
// Test 10: Publication and scheduling remain disabled
// ----------------------------------------------------------------------------
test('Publication and scheduling remain disabled (Publishing Authority = 0)', () => {
  const claim = validateExecutionClaim({
    environment: 'HOSTED_SUMOPOD_EU',
    agent_identity: 'publication_dispatcher_core',
    staff_id: 'publication_dispatcher_core',
    requested_operation: 'publish_article_to_production',
    actual_operation: 'publish_article_to_production',
    timestamp_iso: new Date().toISOString(),
    status: 'VERIFIED',
    exit_code: 0
  });

  // Automated direct publication is disabled
  assert.equal(claim.valid, false);
});

// ----------------------------------------------------------------------------
// Test 11: Actual canonical staff identity resolution is preserved
// ----------------------------------------------------------------------------
test('Actual canonical staff identity resolution is preserved', () => {
  registerAllCanonicalStaffMembers();
  const staff = getStaffDefinitions();
  const staffIds = staff.map(s => s.agent_id);

  assert.ok(staffIds.includes('audience_language_editor'), 'Nadia must be registered');
  assert.ok(staffIds.includes('content_writer_primary'), 'Joko must be registered');
  assert.ok(staffIds.includes('editorial_qa_primary'), 'Rina must be registered');
  assert.ok(staffIds.includes('evidence_researcher_lead'), 'Irwan must be registered');
  assert.ok(staffIds.includes('telemetry_observer_jev'), 'Dimas must be registered');
  assert.ok(staffIds.includes('management_advisor_jefry'), 'Jefry must be registered');

  for (const id of staffIds) {
    assert.ok(CANONICAL_STAFF_MACHINE_IDS.includes(id), `${id} must be in CANONICAL_STAFF_MACHINE_IDS`);
  }
});

// ----------------------------------------------------------------------------
// Test 12: Hardcoded research fixtures cannot masquerade as genuine research
// ----------------------------------------------------------------------------
test('Hardcoded research fixtures cannot masquerade as genuine research', () => {
  const result = validateExecutionClaim({
    environment: 'LOCAL_WINDOWS',
    agent_identity: 'evidence_researcher_lead',
    staff_id: 'evidence_researcher_lead',
    evidence_provenance: 'HARDCODED_FIXTURE',
    requested_operation: 'LIVE_RESEARCH_ACQUISITION',
    actual_operation: 'LIVE_RESEARCH_ACQUISITION',
    timestamp_iso: new Date().toISOString(),
    status: 'VERIFIED',
    exit_code: 0
  });

  assert.equal(result.valid, false);
  assert.equal(result.rejection_reason, 'FIXTURE_CANNOT_CLAIM_LIVE_RESEARCH');
});

// ----------------------------------------------------------------------------
// Test 13: Original QA decisions cannot be promoted by unauthorized normal workflow operations
// ----------------------------------------------------------------------------
test('Original QA decisions cannot be promoted by unauthorized normal workflow operations', () => {
  const claim = validateExecutionClaim({
    environment: 'LOCAL_WINDOWS',
    agent_identity: 'editorial_qa_primary',
    staff_id: 'editorial_qa_primary',
    requested_operation: 'editorial_qa_verification',
    actual_operation: 'editorial_qa_verification',
    timestamp_iso: new Date().toISOString(),
    status: 'VERIFIED',
    original_qa_decision: 'HUMAN_WRITING_PASS',
    exit_code: 0
  }, {
    previousDecision: 'HUMAN_WRITING_REWRITE'
  });

  assert.equal(claim.valid, false);
  assert.equal(claim.rejection_reason, 'RECEIPT_STATUS_PROMOTION_PROHIBITED');
});

// ----------------------------------------------------------------------------
// Test 14: Raw and refined manuscripts remain separately preserved
// ----------------------------------------------------------------------------
await asyncTest('Raw and refined manuscripts remain separately preserved', async () => {
  let savedRawPath = '';
  let savedRefinedPath = '';

  const { grant, options } = buildTextOnlyRunOptions((meta) => {
    savedRawPath = meta.rawDraftPath;
    savedRefinedPath = meta.refinedDraftPath;
  });

  try {
    await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);

    assert.ok(savedRawPath.endsWith('raw_joko_draft.md'), `Unexpected raw path: ${savedRawPath}`);
    assert.ok(savedRefinedPath.endsWith('nadia_refined_draft.md'), `Unexpected refined path: ${savedRefinedPath}`);
    assert.notEqual(savedRawPath, savedRefinedPath, 'Raw and refined paths must be distinct');
    assert.ok(fs.existsSync(savedRawPath), 'Raw draft file must exist on disk');
    assert.ok(fs.existsSync(savedRefinedPath), 'Refined draft file must exist on disk');
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

// ----------------------------------------------------------------------------
// Test 15: Existing legitimate workflows remain compatible
// ----------------------------------------------------------------------------
test('Existing legitimate workflows remain compatible', () => {
  // Legacy dry run parsing
  const legacyDryRun = parseCommandLineArgs(['--dry-run']);
  assert.equal(legacyDryRun.errors.length, 0);
  assert.equal(legacyDryRun.dryRun, true);

  // Legacy test ingest parsing
  const legacyTestIngest = parseCommandLineArgs(['--test-ingest']);
  assert.equal(legacyTestIngest.errors.length, 0);
  assert.equal(legacyTestIngest.testIngest, true);

  // Legacy replay parsing
  const legacyReplay = parseCommandLineArgs(['--replay']);
  assert.equal(legacyReplay.errors.length, 0);
  assert.equal(legacyReplay.replay, true);

  // Legacy canary parsing
  const legacyCanary = parseCommandLineArgs(['--canary']);
  assert.equal(legacyCanary.errors.length, 0);
  assert.equal(legacyCanary.canary, true);
});

// ----------------------------------------------------------------------------
// Test 16: No unauthorized paid retry occurs
// ----------------------------------------------------------------------------
await asyncTest('No unauthorized paid retry occurs', async () => {
  let callCount = 0;

  const { grant, options } = buildTextOnlyRunOptions();
  options.llmOptions = createTestProviderOptions({
    text: () => {
      callCount++;
      return 'Naskah gagal QA karena tidak memuat kata kunci pembuka.';
    }
  });

  try {
    const res = await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);

    // Since maxRetries is capped or unauthorized, exactly 1 call or fail-closed
    assert.ok(callCount <= 2, `Call count was ${callCount}, expected no infinite or unauthorized retry`);
    assert.ok(res.rinaDecision !== 'HUMAN_WRITING_PASS', 'Failing draft must NOT be promoted to PASS');
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

// ----------------------------------------------------------------------------
// Test 17: Role-scoped OLCI consumption is reported by surface, not by counts
// ----------------------------------------------------------------------------
await asyncTest('Role-scoped OLCI consumption is reported by surface for every staff role', async () => {
  const flag = parseCommandLineArgs(['--olci-writeback']);
  assert.equal(flag.errors.length, 0);
  assert.equal(flag.olciWriteback, true);

  let meta = null;
  const { grant, options } = buildTextOnlyRunOptions((payload) => { meta = payload; });
  try {
    await executeHermesRunner([
      '--topic', TEXT_ONLY_TOPIC,
      '--focus-keyword', TEXT_ONLY_KEYWORD,
      '--text-only'
    ], options);

    assert.ok(Array.isArray(meta?.experienceConsultations), 'consumption must be reported');
    assert.ok(Array.isArray(meta?.olciWriteBack), 'write-back log must be reported');
    const consulted = meta.experienceConsultations;
    assert.ok(consulted.length >= 8, `expected at least 8 staff surfaces, got ${consulted.length}`);

    const surfaces = new Set(consulted.map((entry) => entry.surface));
    for (const surface of surfaces) {
      assert.ok(['PROMPT_INJECTED', 'TASK_CONTEXT', 'ADVISORY_QUEUE'].includes(surface));
    }
    for (const entry of consulted) {
      assert.ok(typeof entry.staffId === 'string' && entry.staffId.length > 0);
      assert.ok(Number.isInteger(entry.consulted) && entry.consulted >= 0);
      assert.ok(typeof entry.delivered === 'string' && entry.delivered.length > 0);
    }
    // Without the explicit flag, no memory write may happen.
    assert.equal(meta.olciWriteBack.length, 0);
  } finally {
    cleanupTrialArtifacts(grant.claims.executionId);
  }
});

console.log('===========================================================');
console.log(`SUITE COMPLETE: ${passedCount}/${totalCount} TESTS PASSED (100%)`);
console.log('===========================================================');
