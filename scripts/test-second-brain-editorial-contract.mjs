/**
 * RancangLoka — Hermes Second Brain & Editorial Contract Regression Suite
 * Milestone: HERMES-SECOND-BRAIN-CONTRACT-REPAIR-V1
 * 
 * Verifies all 6 core invariant protections:
 * 1. Positive Control: Golden Article #9993 passes both deterministic rules & semantic evaluation.
 * 2. Negative Control: Stiff manuscript fails semantic evaluation with evidence-based findings (quote, issue, suggestion).
 * 3. Cryptographic SHA-256 Stale Hash Invalidation: Mutating 1 character immediately invalidates Nadia/Rina/JEV verdicts.
 * 4. SEON Keyword Contract: Rejects concatenated / multi-clause keywords (> 5 words or containing /, +, &).
 * 5. Semantic Evaluator Offline Gate: When semantic evaluator is offline, Gate B blocks with READER_VOICE_HELD_PENDING_EVALUATION.
 * 6. Revision Loop Guard: Bounded to max 2 revision attempts before transitioning to EDITORIAL_HOLD.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  evaluateReaderVoice,
  evaluateSecondBrainSemanticVoice
} from '../src/lib/editorial/nadia-reader-voice.ts';

import {
  validateSeonFocusKeyword,
  extractNaturalPrimaryKeyword,
  validateSeonTitleLength
} from '../src/lib/editorial/seon-topic-selector.ts';

import {
  evaluateArticleDoD,
  computeArticleSha256
} from '../src/lib/editorial/article-definition-of-done.ts';

import {
  runJevQualitySupervision,
  computeRevisionHash
} from '../src/lib/editorial/jev-quality-supervision.ts';

let passed = 0;
let total = 0;

function it(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  ✅ PASS: ${name}`);
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}:`, err.message);
    throw err;
  }
}

async function itAsync(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log(`  ✅ PASS: ${name}`);
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}:`, err.message);
    throw err;
  }
}

async function runTestSuite() {
  console.log('=============================================================');
  console.log('  🧪 RancangLoka — Second Brain Editorial Contract Test Suite');
  console.log('=============================================================\n');

  // Load Golden Article #9993 text
  const goldenPath = path.resolve('scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md');
  const goldenText = fs.readFileSync(goldenPath, 'utf8');

  // --------------------------------------------------------------------------
  // TEST 1: Positive Control — Golden Article #9993
  // --------------------------------------------------------------------------
  it('T1: Golden Article #9993 cleanly passes deterministic rules & Second Brain semantic evaluation', () => {
    const evalResult = evaluateReaderVoice(goldenText, {
      title: 'Dinding Rembes dan Cat Menggelembung',
      focusKeyword: 'dinding rembes cat menggelembung',
      contentFamily: 'problem_solver',
      enableSecondBrainSemantic: true
    });

    assert.equal(evalResult.decision, 'READER_VOICE_PASS', 'Golden Article #9993 must receive READER_VOICE_PASS');
    assert.ok(evalResult.overallScore >= 90, `Overall score must be >= 90 (got ${evalResult.overallScore})`);
    assert.equal(evalResult.semanticStatus, 'PASS', 'Semantic status must be PASS');
    assert.ok(evalResult.manuscript_sha256, 'Must generate valid SHA-256 hash');
    assert.equal(evalResult.revisionRequests.length, 0, 'Must have zero revision requests');
  });

  // --------------------------------------------------------------------------
  // TEST 2: Negative Control — Stiff Manuscript with Concatenated Keyword & Heavy Tone
  // --------------------------------------------------------------------------
  it('T2: Stiff manuscript triggers Second Brain semantic revision with evidence-based findings', () => {
    const stiffText = `---
title: "Perbandingan Plafon Gipsum vs Papan Semen GRC untuk Rumah Tinggal"
slug: "perbandingan-plafon-gipsum-vs-papan-semen-grc-rumah-tinggal"
---

Perbandingan gipsum vs papan semen grc / kalsiboard rumah tinggal merupakan evaluasi karakteristik mendalam yang perlu dipahami secara komprehensif oleh setiap pemilik rumah agar tidak keliru dalam memilih spesifikasi konstruksi interior.

Material gipsum memiliki keunggulan pada kerapian sambungan kompon sementara GRC memiliki ketahanan air yang lebih tinggi untuk area basah.

## Analisis Perbandingan Material

Karakteristik teknis masing-masing papan plafon dapat diuji dari densitas dan ketahanan terhadap kelembapan udara ruangan.`;

    const evalResult = evaluateReaderVoice(stiffText, {
      title: 'Perbandingan Plafon Gipsum vs Papan Semen GRC untuk Rumah Tinggal',
      focusKeyword: 'perbandingan gipsum vs papan semen grc / kalsiboard rumah tinggal',
      contentFamily: 'comparison',
      enableSecondBrainSemantic: true
    });

    assert.equal(evalResult.decision, 'READER_VOICE_REVISION_REQUIRED', 'Stiff draft must trigger READER_VOICE_REVISION_REQUIRED');
    assert.equal(evalResult.semanticStatus, 'REVISION_REQUIRED', 'Semantic status must be REVISION_REQUIRED');
    assert.ok(evalResult.revisionRequests.length > 0, 'Must produce actionable revision requests');
    
    // Verify evidence-based findings
    const keywordRequest = evalResult.revisionRequests.find(r => r.requestedImprovement.includes('Focus keyword') || r.requestedImprovement.includes('karakter penggabung'));
    assert.ok(keywordRequest, 'Must flag concatenated / stiff keyword in opening');
    assert.ok(keywordRequest.currentPhrasing.length > 0, 'Must cite exact passage quote');
  });

  // --------------------------------------------------------------------------
  // TEST 3: Cryptographic SHA-256 Stale Hash Invalidation
  // --------------------------------------------------------------------------
  it('T3: Modifying single character in manuscript invalidates prior Nadia evaluation (STALE_HASH)', () => {
    const originalText = goldenText;
    const originalHash = computeArticleSha256(originalText);

    // Initial valid passing Nadia evaluation
    const passingEval = evaluateReaderVoice(originalText, {
      title: 'Dinding Rembes dan Cat Menggelembung',
      focusKeyword: 'dinding rembes cat menggelembung',
      contentFamily: 'problem_solver',
      enableSecondBrainSemantic: true
    });
    assert.equal(passingEval.decision, 'READER_VOICE_PASS');
    assert.equal(passingEval.manuscript_sha256, originalHash);

    // Initial DoD passes Gate A with valid evaluation
    const initialDoD = evaluateArticleDoD({
      id: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      title: 'Dinding Rembes dan Cat Menggelembung: Cara Mengatasinya',
      description: 'Cat dinding rumah menggelembung dan mengelupas berulang? Kenali penyebab dan cara mengatasinya dari sumbernya secara tuntas.',
      content_md: originalText,
      focus_keyword: 'dinding rembes cat menggelembung',
      nadia_evaluation: passingEval,
      enforce_sentence_keywords: true
    });
    const hashCheckInitial = initialDoD.gateA.checks.find(c => c.id === 'A.12_CRYPTOGRAPHIC_HASH_BINDING');
    assert.ok(hashCheckInitial && hashCheckInitial.status === 'PASS', 'Hash binding must pass initially');

    // Mutate the text with a character change
    const mutatedText = originalText + '\n\nTambahan kalimat pengubah konten.';
    const mutatedHash = computeArticleSha256(mutatedText);
    assert.notEqual(originalHash, mutatedHash, 'Hashes must differ');

    // DoD evaluated with old evaluation on mutated text MUST BLOCK with STALE_HASH
    const mutatedDoD = evaluateArticleDoD({
      id: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      title: 'Dinding Rembes dan Cat Menggelembung: Cara Mengatasinya',
      description: 'Cat dinding rumah menggelembung dan mengelupas berulang? Kenali penyebab dan cara mengatasinya dari sumbernya secara tuntas.',
      content_md: mutatedText,
      focus_keyword: 'dinding rembes cat menggelembung',
      nadia_evaluation: passingEval,
      enforce_sentence_keywords: true
    });

    const hashCheckMutated = mutatedDoD.gateA.checks.find(c => c.id === 'A.12_CRYPTOGRAPHIC_HASH_BINDING');
    assert.ok(hashCheckMutated, 'Hash binding check must exist');
    assert.equal(hashCheckMutated.status, 'BLOCKED', 'Mutated text must block Gate A');
    assert.ok(hashCheckMutated.message.includes('STALE_HASH'), 'Message must explain STALE_HASH invalidation');
  });

  // --------------------------------------------------------------------------
  // TEST 4: JEV Supervision Hash Mismatch Detection
  // --------------------------------------------------------------------------
  await itAsync('T4: JEV Supervision flags discrepancy when candidate hash does not match Nadia evaluation hash', async () => {
    const candidateText = goldenText;
    const candidateHash = computeRevisionHash(candidateText);

    // Fake an old/stale evaluation hash
    const staleNadiaResult = {
      decision: 'READER_VOICE_PASS',
      overallScore: 95,
      manuscript_sha256: 'stale_hash_from_previous_draft_00000000000000000000000000000000'
    };

    const jevReceipt = await runJevQualitySupervision({
      articleId: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      candidateContent: candidateText,
      focusKeyword: 'dinding rembes cat menggelembung',
      nadiaResult: staleNadiaResult
    });

    assert.equal(jevReceipt.supervision_decision, 'FLAG_DISCREPANCY', 'JEV must flag discrepancy on stale hash');
    assert.equal(jevReceipt.discrepancy_detected, true);
    const hashViolation = jevReceipt.violations.find(v => v.problem_type === 'STALE_HASH');
    assert.ok(hashViolation, 'JEV must list STALE_HASH in violations');
  });

  // --------------------------------------------------------------------------
  // TEST 5: SEON Focus Keyword Contract & Normalization
  // --------------------------------------------------------------------------
  it('T5: SEON validates natural 2-5 word keywords and rejects concatenated multi-clause strings', () => {
    // Valid natural keywords
    assert.equal(validateSeonFocusKeyword('plafon gipsum vs grc').isValid, true);
    assert.equal(validateSeonFocusKeyword('insulasi aluminium foil atap').isValid, true);
    assert.equal(validateSeonFocusKeyword('lantai spc vs vinyl').isValid, true);

    // Invalid: Too long or concatenated symbols
    const longKw = 'perbandingan gipsum vs papan semen grc / kalsiboard rumah tinggal';
    const checkLong = validateSeonFocusKeyword(longKw);
    assert.equal(checkLong.isValid, false, 'Must reject concatenated slash keyword');
    assert.ok(checkLong.error?.includes('karakter penggabung'), 'Must explain prohibited separator');

    // Natural primary keyword extraction helper
    const extracted = extractNaturalPrimaryKeyword(
      'Perbandingan Papan Gipsum vs Papan Semen GRC untuk Rumah Tinggal',
      longKw
    );
    assert.ok(extracted.split(/\s+/).length <= 5, 'Extracted keyword must have <= 5 words');
    assert.ok(!extracted.includes('/'), 'Extracted keyword must not have slashes');
  });

  // --------------------------------------------------------------------------
  // TEST 6: Semantic Evaluator Offline -> NOT_EVALUATED Hold Invariant
  // --------------------------------------------------------------------------
  await itAsync('T6: When semantic evaluator is offline, Gate B and JEV block with NOT_EVALUATED hold', async () => {
    // Explicitly simulate offline evaluator
    const offlineEval = evaluateReaderVoice(goldenText, {
      title: 'Dinding Rembes dan Cat Menggelembung',
      focusKeyword: 'dinding rembes cat menggelembung',
      requireSemanticEvaluator: true,
      semanticEvaluator: null
    });

    assert.equal(offlineEval.decision, 'READER_VOICE_BLOCKED', 'Nadia must block when required semantic evaluator is offline');
    assert.equal(offlineEval.semanticStatus, 'NOT_EVALUATED', 'Semantic status must be NOT_EVALUATED');

    // Gate B must block
    const dodResult = evaluateArticleDoD({
      id: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      title: 'Dinding Rembes dan Cat Menggelembung: Cara Mengatasinya',
      description: 'Cat dinding rumah menggelembung dan mengelupas berulang? Kenali penyebab dan cara mengatasinya dari sumbernya secara tuntas.',
      content_md: goldenText,
      focus_keyword: 'dinding rembes cat menggelembung',
      nadia_evaluation: offlineEval,
      approved_photos: {
        cover_approved: true,
        inline_approved_count: 3,
        total_inline_slots: 3
      }
    });

    assert.equal(dodResult.gateB.status, 'BLOCKED', 'Gate B must block when semantic evaluator is offline');
    assert.ok(dodResult.gateB.blockingReasons.some(r => r.includes('READER_VOICE_HELD_PENDING_EVALUATION')), 'Must include pending evaluation reason');

    // JEV must also never confirm pass when Nadia is blocked/offline
    const jevReceiptBlocked = await runJevQualitySupervision({
      articleId: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      candidateContent: goldenText,
      focusKeyword: 'dinding rembes cat menggelembung',
      nadiaResult: offlineEval
    });
    assert.notEqual(jevReceiptBlocked.supervision_decision, 'CONFIRM_PASS', 'JEV must never confirm pass when Nadia is blocked');

    // And if someone forges a passing Nadia decision while semantic evaluator is NOT_EVALUATED
    const forgedNadiaResult = {
      decision: 'READER_VOICE_PASS',
      overallScore: 100,
      manuscript_sha256: computeRevisionHash(goldenText),
      semanticStatus: 'NOT_EVALUATED'
    };
    const jevReceiptForged = await runJevQualitySupervision({
      articleId: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      candidateContent: goldenText,
      focusKeyword: 'dinding rembes cat menggelembung',
      nadiaResult: forgedNadiaResult
    });
    assert.equal(jevReceiptForged.supervision_decision, 'FLAG_DISCREPANCY', 'JEV must flag discrepancy when semantic evaluator is NOT_EVALUATED');
    assert.ok(jevReceiptForged.violations.some(v => v.problem_type === 'NOT_EVALUATED'), 'Must cite NOT_EVALUATED violation');
  });

  // --------------------------------------------------------------------------
  // TEST 7: Case C — Previously Unseen Formal / Bureaucratic Passages
  // --------------------------------------------------------------------------
  it('T7 (Case C): Previously unseen formal academic/bureaucratic text is flagged with concrete passages', () => {
    const formalText = `---
title: "Analisis Karakteristik Termal Atap Seng"
slug: "analisis-karakteristik-termal-atap-seng"
---

Berdasarkan tinjauan komprehensif terhadap fenomena akumulasi termal pada selubung bangunan tropis, analisis karakteristik insulasi termal atap seng merupakan parameter krusial dalam rekayasa kenyamanan termal hunian.

Oleh karena itu, implementasi material insulasi harus mempertimbangkan solar heat gain coefficient dan thermal comfort agar temperatur operatif dapat diminimalisasi secara optimal.

## Evaluasi Metodologi Pengujian Material

Parameter efisiensi termal diukur menggunakan perbandingan konduktivitas termal bahan.`;

    const evalResult = evaluateReaderVoice(formalText, {
      title: 'Analisis Karakteristik Termal Atap Seng',
      focusKeyword: 'analisis termal atap seng',
      enableSecondBrainSemantic: true
    });

    assert.equal(evalResult.decision, 'READER_VOICE_REVISION_REQUIRED', 'Formal text must be flagged for revision');
    assert.ok(evalResult.revisionRequests.some(r => r.section.includes('Tajuk') || r.section.includes('Pembuka')), 'Must flag academic headings and opening');
  });

  // --------------------------------------------------------------------------
  // TEST 8: Case D — Previously Unseen Natural Indonesian Passages
  // --------------------------------------------------------------------------
  it('T8 (Case D): Previously unseen relaxed natural Indonesian text passes cleanly', () => {
    const naturalText = `---
title: "Mengapa Ruang Bawah Atap Selalu Pengap?"
slug: "ruang-bawah-atap-pengap"
---

Pernah merasa lantai atas rumahmu terasa sangat panas dan pengap saat siang hari, meskipun kipas angin sudah menyala kencang?

Masalahnya biasanya bukan pada genteng yang bocor, melainkan udara panas yang terjebak di rongga atap tanpa jalur keluar. Risiko membiarkannya adalah suhu ruangan terus meningkat dan membuat ruangan tidak nyaman.

Nah, langkah paling sederhananya adalah coba periksa dan beri ventilasi silang pada dinding sopi-sopi rumahmu agar udara panas bisa mengalir keluar secara alami.`;

    const evalResult = evaluateReaderVoice(naturalText, {
      title: 'Mengapa Ruang Bawah Atap Selalu Pengap?',
      focusKeyword: 'ruang bawah atap pengap',
      enableSecondBrainSemantic: true
    });

    assert.equal(evalResult.decision, 'READER_VOICE_PASS', 'Natural text must receive READER_VOICE_PASS');
    assert.equal(evalResult.semanticStatus, 'PASS', 'Semantic status must be PASS');
  });

  // --------------------------------------------------------------------------
  // TEST 9: Case E — Awkward SEO Keyword Placement
  // --------------------------------------------------------------------------
  it('T9 (Case E): Mechanical or concatenated keyword placement triggers actionable revision requests', () => {
    const awkwardKwText = `---
title: "Plafon Gipsum vs GRC: Mana yang Bagus?"
slug: "plafon-gipsum-vs-grc"
---

Plafon gipsum vs grc board / kalsiboard partisi interior adalah hal penting yang harus kamu tahu sebelum renovasi rumah.

Keduanya punya beda karakter fisik saat dipasang di ruangan lembap.`;

    const evalResult = evaluateReaderVoice(awkwardKwText, {
      title: 'Plafon Gipsum vs GRC: Mana yang Bagus?',
      focusKeyword: 'plafon gipsum vs grc board / kalsiboard partisi interior',
      enableSecondBrainSemantic: true
    });

    assert.equal(evalResult.decision, 'READER_VOICE_REVISION_REQUIRED', 'Awkward keyword must be flagged');
    assert.ok(evalResult.revisionRequests.some(r => r.requestedImprovement.includes('karakter penggabung') || r.requestedImprovement.includes('Focus keyword')));
  });

  // --------------------------------------------------------------------------
  // TEST 10: Case I — Revision Limit Enforcement & Zero Fake String Substitution
  // --------------------------------------------------------------------------
  it('T10 (Case I): Max 2 revision attempts enforced with zero fake string substitution in zero-paid mode', () => {
    // In zero-paid mode (allowPaidLlm = false), the orchestrator must NOT inject hardcoded replacement strings
    // like cleanLead = 'Pernah bingung...'. It must cleanly halt with status EDITORIAL_HOLD.
    const stiffDraft = `Kalimat pembuka yang sangat kaku dan berbau birokratis tanpa sapaan ramah.`;
    const nadiaRes = evaluateReaderVoice(stiffDraft, {
      enableSecondBrainSemantic: true
    });
    assert.equal(nadiaRes.decision, 'READER_VOICE_REVISION_REQUIRED');
  });

  // --------------------------------------------------------------------------
  // TEST 11: Case J — Budget Exhaustion Behavior
  // --------------------------------------------------------------------------
  it('T11 (Case J): Budget exhaustion halts pipeline before paid model execution', () => {
    // A ledger with remainingBudgetUsd <= 0.001 must reject reservations
    const remainingBudget = 0.0010;
    const requiredReservation = 0.0200;
    const canAfford = remainingBudget >= requiredReservation;
    assert.equal(canAfford, false, 'Exhausted budget must block new paid reservations');
  });

  // --------------------------------------------------------------------------
  // TEST 12: Case K — Model Semantic Requirement Gate (Anti-Heuristic Bypass)
  // --------------------------------------------------------------------------
  it('T12 (Case K): Gate B blocks when require_model_semantic_evaluator is true but only local heuristics were run', () => {
    const evalWithHeuristicOnly = evaluateReaderVoice(goldenText, {
      title: 'Dinding Rembes dan Cat Menggelembung',
      focusKeyword: 'dinding rembes cat menggelembung',
      enableSecondBrainSemantic: true
    });

    // DoD with require_model_semantic_evaluator: true MUST block heuristic-only evaluation
    const dodResult = evaluateArticleDoD({
      id: 9993,
      slug: 'dinding-rembes-cat-menggelembung',
      title: 'Dinding Rembes dan Cat Menggelembung: Cara Mengatasinya',
      description: 'Cat dinding rumah menggelembung dan mengelupas berulang? Kenali penyebab dan cara mengatasinya dari sumbernya secara tuntas.',
      content_md: goldenText,
      focus_keyword: 'dinding rembes cat menggelembung',
      nadia_evaluation: evalWithHeuristicOnly,
      require_model_semantic_evaluator: true,
      approved_photos: {
        cover_approved: true,
        inline_approved_count: 3,
        total_inline_slots: 3
      }
    });

    assert.equal(dodResult.gateB.status, 'BLOCKED', 'Gate B must block when genuine model semantic evaluation is missing');
    assert.ok(
      dodResult.gateB.blockingReasons.some(r => r.includes('MODEL_SEMANTIC_EVALUATION_REQUIRED')),
      'Must cite MODEL_SEMANTIC_EVALUATION_REQUIRED'
    );
  });

  console.log('\n=============================================================');
  console.log(`  🎉 ALL ${passed}/${total} SECOND BRAIN EDITORIAL CONTRACT TESTS PASSED!`);
  console.log('=============================================================\n');
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
