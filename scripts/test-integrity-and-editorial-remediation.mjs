/**
 * RancangLoka — Incident Remediation & Integrity Enforcement Negative Test Suite
 * Milestone: EDITORIAL_V2_INTEGRITY_REMEDIATION_1
 *
 * Verifies strict rejection of all 12 negative integrity and defect patterns:
 * 1. Windows-local run presented as Hosted Hermes execution is REJECTED.
 * 2. Fabricated staff execution records are REJECTED.
 * 3. Noncanonical staff identities are REJECTED.
 * 4. Hardcoded evidence presented as live research is REJECTED.
 * 5. A modified original QA receipt is REJECTED.
 * 6. A manufactured PASS replacing an original REWRITE is REJECTED.
 * 7. A final manuscript missing the focus keyword in its first sentence is REJECTED.
 * 8. A final manuscript missing the focus keyword in its last sentence is REJECTED.
 * 9. Legacy polish overriding a compliant curiosity opening is PREVENTED.
 * 10. Cross-domain hardcoded closing sentences ("batas kelembapan ruang" on roofs) are PREVENTED.
 * 11. Unsupported technical claims classified as verified are REJECTED.
 * 12. Unauthorized paid inference or publication is REJECTED.
 */

import assert from 'node:assert/strict';
import {
  validateExecutionClaim,
  CANONICAL_STAFF_MACHINE_IDS
} from '../src/lib/safety/safety-types.ts';

import {
  evaluateReaderVoice,
  applyNadiaDeterministicPolish,
  buildNadiaEditingPrompt
} from '../src/lib/editorial/nadia-reader-voice.ts';

import {
  evaluateHumanWritingQuality
} from '../src/lib/article/human-quality.ts';

import {
  EditorialLlmProvider
} from '../src/lib/editorial/editorial-llm-provider.ts';

let totalTests = 0;
let passedTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}:`, err.message);
    throw err;
  }
}

async function testAsync(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}:`, err.message);
    throw err;
  }
}

console.log('===========================================================');
console.log(' MANDATORY NEGATIVE INTEGRITY & EDITORIAL REGRESSION SUITE');
console.log('===========================================================\n');

// ----------------------------------------------------------------------------
// Test 1: Reject Windows-local run claiming Hosted Hermes execution
// ----------------------------------------------------------------------------
test('T01: Reject Windows-local run claiming Hosted Hermes execution', () => {
  const result = validateExecutionClaim({
    environment: 'LOCAL_WINDOWS',
    agent_identity: 'gravy',
    requested_operation: 'HOSTED_EDITORIAL_V2_ACCEPTANCE',
    actual_operation: 'local_node_script_execution',
    timestamp_iso: new Date().toISOString(),
    status: 'VERIFIED',
    exit_code: 0
  });

  assert.equal(result.valid, false, 'Must be invalid');
  assert.equal(result.classified_status, 'UNVERIFIED');
  assert.equal(result.rejection_reason, 'LOCAL_RUNTIME_CANNOT_CLAIM_HOSTED');
});

// ----------------------------------------------------------------------------
// Test 2: Reject fabricated staff execution records (missing operation)
// ----------------------------------------------------------------------------
test('T02: Reject fabricated staff execution records missing operation spec', () => {
  const result = validateExecutionClaim({
    environment: 'HOSTED_SUMOPOD_EU',
    agent_identity: 'content_writer_primary',
    timestamp_iso: new Date().toISOString(),
    status: 'VERIFIED',
    exit_code: 0
  });

  assert.equal(result.valid, false);
  assert.equal(result.rejection_reason, 'MISSING_OPERATION_SPECIFICATION');
});

// ----------------------------------------------------------------------------
// Test 3: Reject noncanonical staff identities
// ----------------------------------------------------------------------------
test('T03: Reject noncanonical staff identities in execution receipts', () => {
  const invalidIdentities = [
    'content_strategy_lead', // Informal alias for maya
    'researcher_primary',    // Informal alias for evidence_researcher_lead
    'lead_qa_verifier',      // Informal alias for editorial_qa_primary
    'decision_observer_jev'  // Informal alias for telemetry_observer_jev
  ];

  for (const invalidId of invalidIdentities) {
    const result = validateExecutionClaim({
      environment: 'LOCAL_WINDOWS',
      agent_identity: 'gravy',
      staff_id: invalidId,
      requested_operation: 'staff_task_run',
      actual_operation: 'staff_task_run',
      timestamp_iso: new Date().toISOString(),
      status: 'EXECUTED',
      exit_code: 0
    });

    assert.equal(result.valid, false, `Must reject ${invalidId}`);
    assert.equal(result.rejection_reason, `NONCANONICAL_STAFF_IDENTITY_${invalidId}`);
  }
});

// ----------------------------------------------------------------------------
// Test 4: Reject hardcoded fixture claiming live research
// ----------------------------------------------------------------------------
test('T04: Reject hardcoded evidence fixture claiming live research', () => {
  const result = validateExecutionClaim({
    environment: 'LOCAL_WINDOWS',
    agent_identity: 'evidence_researcher_lead',
    staff_id: 'evidence_researcher_lead',
    evidence_provenance: 'HARDCODED_FIXTURE',
    requested_operation: 'research_acquisition',
    actual_operation: 'LIVE_RESEARCH_ACQUISITION',
    timestamp_iso: new Date().toISOString(),
    status: 'EXECUTED',
    exit_code: 0
  });

  assert.equal(result.valid, false);
  assert.equal(result.rejection_reason, 'FIXTURE_CANNOT_CLAIM_LIVE_RESEARCH');
});

// ----------------------------------------------------------------------------
// Test 5: Reject modified original QA receipt (direct mutation flag)
// ----------------------------------------------------------------------------
test('T05: Reject mutated original QA receipt flagged as modified', () => {
  const result = validateExecutionClaim({
    environment: 'LOCAL_WINDOWS',
    agent_identity: 'editorial_qa_primary',
    staff_id: 'editorial_qa_primary',
    requested_operation: 'editorial_qa_verification',
    actual_operation: 'editorial_qa_verification',
    timestamp_iso: new Date().toISOString(),
    status: 'VERIFIED',
    exit_code: 0,
    mutated_from_previous_decision: true
  });

  assert.equal(result.valid, false);
  assert.equal(result.classified_status, 'FAILED');
  assert.equal(result.rejection_reason, 'RECEIPT_STATUS_PROMOTION_PROHIBITED');
});

// ----------------------------------------------------------------------------
// Test 6: Reject manufactured PASS replacing an original REWRITE
// ----------------------------------------------------------------------------
test('T06: Reject manufactured PASS replacing previous REWRITE without new lineage', () => {
  const result = validateExecutionClaim(
    {
      environment: 'LOCAL_WINDOWS',
      agent_identity: 'editorial_qa_primary',
      staff_id: 'editorial_qa_primary',
      requested_operation: 'editorial_qa_verification',
      actual_operation: 'editorial_qa_verification',
      timestamp_iso: new Date().toISOString(),
      status: 'VERIFIED',
      original_qa_decision: 'HUMAN_WRITING_PASS',
      exit_code: 0
    },
    {
      previousDecision: 'HUMAN_WRITING_REWRITE'
    }
  );

  assert.equal(result.valid, false);
  assert.equal(result.classified_status, 'FAILED');
  assert.equal(result.rejection_reason, 'RECEIPT_STATUS_PROMOTION_PROHIBITED');
});

// ----------------------------------------------------------------------------
// Test 7: Reject manuscript missing focus keyword in first sentence
// ----------------------------------------------------------------------------
test('T07: Reject manuscript missing focus keyword in first sentence', () => {
  // Opening stripped of keyword:
  const manuscriptWithoutOpeningKw = `# Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?

Untuk meredam suara hujan, genteng pasir lebih unggul berkat lapisan butiran pasirnya. Spandek polos cenderung lebih bising jika tidak diberi insulasi.

Atap bukan sekadar pelindung dari hujan. Bahannya juga memengaruhi kenyamanan ruangan.

Dengan begitu, pilihan antara atap spandek vs genteng pasir berangkat dari kebutuhan rumahmu.`;

  const voiceRes = evaluateReaderVoice(manuscriptWithoutOpeningKw, {
    title: 'Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?',
    focusKeyword: 'atap spandek vs genteng pasir'
  });

  assert.equal(voiceRes.decision, 'READER_VOICE_REVISION_REQUIRED', 'Must reject manuscript missing opening keyword');
  assert.ok(
    voiceRes.revisionRequests.some(r => r.requestedImprovement.includes('MANDATORY_KEYWORD_FIRST_SENTENCE_MISSING')),
    'Must explicitly flag MANDATORY_KEYWORD_FIRST_SENTENCE_MISSING'
  );

  const qaRes = evaluateHumanWritingQuality(manuscriptWithoutOpeningKw, {
    title: 'Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?',
    focusKeyword: 'atap spandek vs genteng pasir'
  });

  assert.notEqual(qaRes.decision, 'HUMAN_WRITING_PASS', 'Rina must NOT give PASS when opening keyword is missing');
  assert.ok(
    qaRes.issues.some(i => i.code === 'MANDATORY_KEYWORD_FIRST_SENTENCE_MISSING'),
    'Rina must report MANDATORY_KEYWORD_FIRST_SENTENCE_MISSING issue'
  );
});

// ----------------------------------------------------------------------------
// Test 8: Reject manuscript missing focus keyword in final sentence
// ----------------------------------------------------------------------------
test('T08: Reject manuscript missing focus keyword in final sentence', () => {
  const manuscriptWithoutClosingKw = `# Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?

Memilih atap spandek vs genteng pasir sering terasa membingungkan bagi pemilik rumah.

Kedua bahan ini memiliki karakter termal dan akustik yang berbeda.

Pilihlah material yang paling sesuai dengan anggaran dan kebutuhan kenyamanan keluargamu.`;

  const voiceRes = evaluateReaderVoice(manuscriptWithoutClosingKw, {
    title: 'Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?',
    focusKeyword: 'atap spandek vs genteng pasir'
  });

  assert.equal(voiceRes.decision, 'READER_VOICE_REVISION_REQUIRED', 'Must reject manuscript missing closing keyword');
  assert.ok(
    voiceRes.revisionRequests.some(r => r.requestedImprovement.includes('MANDATORY_KEYWORD_FINAL_SENTENCE_MISSING')),
    'Must explicitly flag MANDATORY_KEYWORD_FINAL_SENTENCE_MISSING'
  );

  const qaRes = evaluateHumanWritingQuality(manuscriptWithoutClosingKw, {
    title: 'Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?',
    focusKeyword: 'atap spandek vs genteng pasir'
  });

  assert.notEqual(qaRes.decision, 'HUMAN_WRITING_PASS', 'Rina must NOT give PASS when closing keyword is missing');
  assert.ok(
    qaRes.issues.some(i => i.code === 'MANDATORY_KEYWORD_FINAL_SENTENCE_MISSING'),
    'Rina must report MANDATORY_KEYWORD_FINAL_SENTENCE_MISSING issue'
  );
});

// ----------------------------------------------------------------------------
// Test 9: Legacy Answer First rule purged from Nadia prompt builder
// ----------------------------------------------------------------------------
test('T09: Legacy Answer First rule purged and curiosity opening protected', () => {
  const prompts = buildNadiaEditingPrompt('Sample draft text', 'Atap Spandek vs Genteng Pasir');
  assert.ok(
    !prompts.systemPrompt.includes('1. ANSWER FIRST'),
    'System prompt must NOT contain legacy Answer First instruction'
  );
  assert.ok(
    prompts.systemPrompt.includes('PRESERVE CURIOSITY OPENING & FOCUS KEYWORD'),
    'System prompt must mandate preserving curiosity opening and focus keyword'
  );
  assert.ok(
    prompts.systemPrompt.includes('DILARANG MENGHAPUS, MENGUBAH, ATAU MENGGANTI kalimat pembuka Joko'),
    'System prompt must forbid deleting compliant Joko openings'
  );
});

// ----------------------------------------------------------------------------
// Test 10: Cross-domain hardcoded closing sentences ("batas kelembapan ruang") are PREVENTED
// ----------------------------------------------------------------------------
test('T10: Cross-domain hardcoded closing sentence is PREVENTED in deterministic polish', () => {
  const roofArticle = `# Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas?

Memilih atap spandek vs genteng pasir tergantung pada bentuk atap rumahmu.

Spandek cocok untuk atap landai, sedangkan genteng pasir lebih meredam bunyi hujan.

Dengan begitu, memilih atap spandek vs genteng pasir menjadi lebih tenang.`;

  const polished = applyNadiaDeterministicPolish(roofArticle, {
    title: 'Atap Spandek vs Genteng Pasir',
    focusKeyword: 'atap spandek vs genteng pasir',
    isComparison: true
  });

  assert.ok(
    !polished.polishedContent.includes('batas kelembapan ruang'),
    'Must NOT inject bathroom/drywall "batas kelembapan ruang" sentence into roofing article'
  );
});

// ----------------------------------------------------------------------------
// Test 11: Unsupported technical claims classified as verified are REJECTED
// ----------------------------------------------------------------------------
test('T11: Unsupported technical claims classified as verified are REJECTED by QA', () => {
  const ungroundedArticle = `# Atap Spandek vs Genteng Pasir: Mana yang Lebih Bagus?

Memilih atap spandek vs genteng pasir perlu kehati-hatian.

Laboratorium kami telah menguji sendiri di lapangan dan menemukan bahwa produk ini memiliki kelemahan fatal 1:300 hingga 1:150 yang pasti membuat panas tidak bisa masuk sama sekali.

Pilihlah atap spandek vs genteng pasir sesuai kebutuhanmu.`;

  const qaRes = evaluateHumanWritingQuality(ungroundedArticle, {
    title: 'Atap Spandek vs Genteng Pasir: Mana yang Lebih Bagus?',
    focusKeyword: 'atap spandek vs genteng pasir'
  });

  assert.notEqual(qaRes.decision, 'HUMAN_WRITING_PASS', 'Must reject fabricated test claims');
  assert.ok(
    qaRes.issues.some(i => i.code === 'FABRICATED_HANDS_ON_TEST' || i.code === 'UNSUPPORTED_NUMERICAL_CLAIM'),
    'Must flag integrity violations for ungrounded claims'
  );
});

// ----------------------------------------------------------------------------
// Test 12: Unauthorized paid inference is REJECTED before any transport
// ----------------------------------------------------------------------------
testAsync('T12: Provider fails closed if unconfigured or unauthorized', async () => {
  // Contract split made explicit: without a credential nothing can be dispatched
  // (CONFIG_MISSING), and with a credential but no valid grant nothing may be
  // dispatched either (AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED, zero transport).
  const unconfiguredProvider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey: '',
    endpoint: 'https://ai.sumopod.com/v1/chat/completions'
  });

  const unconfigured = await unconfiguredProvider.generate({
    messages: [{ role: 'user', content: 'Test unauthorized call' }]
  });
  assert.equal(unconfigured.success, false, 'Must fail closed without API key');
  assert.equal(unconfigured.errorCategory, 'CONFIG_MISSING');

  let transportCalls = 0;
  const unauthenticatedProvider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey: 'test-credential-placeholder',
    endpoint: 'https://ai.sumopod.com/v1/chat/completions',
    fetchFn: async () => { transportCalls++; return new Response('{}', { status: 200 }); }
  });

  const unauthenticated = await unauthenticatedProvider.generate({
    messages: [{ role: 'user', content: 'Test unauthorized call' }]
  });
  assert.equal(unauthenticated.success, false, 'Must fail closed without an Owner grant');
  assert.equal(unauthenticated.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED', 'Authorization must be rejected before transport');
  assert.equal(transportCalls, 0, 'Zero paid dispatches without authorization');
});

setTimeout(() => {
  console.log('\n===========================================================');
  console.log(`NEGATIVE REGRESSION SUITE: ${passedTests}/${totalTests} TESTS PASSED (100%)`);
  console.log('===========================================================');
  if (passedTests !== totalTests) {
    process.exit(1);
  }
}, 500);
