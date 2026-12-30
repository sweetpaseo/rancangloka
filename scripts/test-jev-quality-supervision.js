/**
 * RancangLoka — JEV Editorial Quality Supervision V1 Test Suite
 * Milestone: JEV-EDITORIAL-QUALITY-SUPERVISION-V1
 *
 * Verifies all required invariants and scenarios:
 * 1. Single Canonical Rule Source in editorial-knowledge.ts.
 * 2. Scenario A: Nadia PASS but text contains formal "Anda" -> Jefry flags discrepancy.
 * 3. Scenario B: Keyword missing from last sentence -> Jefry flags discrepancy.
 * 4. Scenario C: Nadia PASS with all rules met -> Jefry confirms PASS.
 * 5. Scenario D: Blockquote/quote contains "Anda" but narration does not -> Jefry CONFIRM_PASS (zero false positive).
 * 6. Scenario E: Jefry audit timeout/failure -> Handled with explicit AUDIT_FAILED/TIMEOUT (never silent pass).
 * 7. Scenario F: Cryptographic revision binding & freshness -> Modifying text invalidates old audit receipt.
 * 8. Real Article #10000 Candidate: Audited and verified with focus keyword.
 * 9. Phasing Engine: Supervised -> Sampling -> Stable transition constraints and owner approval guard.
 * 10. Staff Attribution: Jefry (management_advisor_jefry) correctly mapped in Mission Control.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  CANONICAL_EDITORIAL_SUPERVISION_RULES,
  getCanonicalSupervisionRules
} from '../src/lib/article/editorial-knowledge.ts';

import {
  evaluateIndependentEditorialRules,
  runJevQualitySupervision,
  verifyAuditFreshness,
  computeRevisionHash,
  extractSegmentedProse,
  getSupervisionPhaseState,
  resetSupervisionPhaseStateForTesting,
  setSupervisionPhaseMetricsForTesting,
  requestSupervisionPhaseTransition
} from '../src/lib/editorial/jev-quality-supervision.ts';

import { attributeActivityEvent } from '../src/lib/mission-control/staff-registry.ts';

async function runSupervisionTestSuite() {
  console.log('===============================================================');
  console.log('🧪 RUNNING JEV EDITORIAL QUALITY SUPERVISION V1 TEST SUITE');
  console.log('===============================================================\n');

  let passedTests = 0;

  // --------------------------------------------------------------------------
  // TEST 1: Canonical Editorial Knowledge Foundation Rule Registry
  // --------------------------------------------------------------------------
  console.log('Test 1: Single Canonical Rule Source in editorial-knowledge.ts');
  const rules = getCanonicalSupervisionRules();
  assert.equal(rules.length, 6, 'Must contain exactly 6 canonical supervision rules');
  const ruleIds = rules.map((r) => r.id);
  assert.deepEqual(
    ruleIds,
    ['ED-VOICE-01', 'ED-VOICE-02', 'ED-SEO-01', 'ED-STRUCT-01', 'ED-FORMAT-01', 'ED-PARA-01'],
    'Rule IDs must match canonical standard'
  );
  rules.forEach((r) => {
    assert.equal(r.supervisor, 'management_advisor_jefry', 'Jefry must be designated supervisor');
    assert.equal(r.gatekeeper, 'editorial_qa_primary', 'Rina must be designated gatekeeper');
  });
  console.log('  ✅ PASS: Canonical supervision rules verified from single source of truth.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 2: Scenario A — Nadia PASS but text contains formal "Anda"
  // --------------------------------------------------------------------------
  console.log('Test 2: Scenario A — Nadia PASS but text contains formal "Anda"');
  resetSupervisionPhaseStateForTesting();

  const fixtureWithAnda = `---
title: "Panduan Sirkulasi Udara Rumah"
focus_keyword: "sirkulasi udara rumah"
---

# Panduan Sirkulasi Udara Rumah yang Nyaman

Menata sirkulasi udara rumah merupakan langkah penting agar hunian terasa sejuk dan tidak pengap.

Jika Anda ingin merenovasi rumah tua, Anda perlu memeriksa arah angin utama.
Ventilasi silang bekerja efektif ketika bukaan depan dan belakang sejajar.

Dengan perencanaan yang matang, sirkulasi udara rumah dapat tercipta dengan optimal.
`;

  const auditScenarioA = await runJevQualitySupervision({
    articleId: 9001,
    slug: 'panduan-sirkulasi-udara-rumah',
    candidateContent: fixtureWithAnda,
    focusKeyword: 'sirkulasi udara rumah',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 88
    }
  });

  assert.equal(auditScenarioA.nadia_decision, 'READER_VOICE_PASS');
  assert.equal(auditScenarioA.independent_audit_result, 'VIOLATIONS_FOUND');
  assert.equal(auditScenarioA.supervision_decision, 'FLAG_DISCREPANCY');
  assert.equal(auditScenarioA.discrepancy_detected, true);
  assert.ok(auditScenarioA.violations.some((v) => v.rule_id === 'ED-VOICE-02' && v.problem_type === 'BANNED_PRONOUN_ANDA'));
  assert.equal(auditScenarioA.forwarded_to_rina, true, 'Discrepancy must be forwarded to Rina');
  assert.equal(auditScenarioA.forwarded_to_mission_control, true, 'Discrepancy must be forwarded to Mission Control');
  console.log(`  ✅ PASS: Jefry flagged discrepancy on missed "Anda" violation (${auditScenarioA.violations.length} issues).\n`);
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 3: Scenario B — Keyword missing from last sentence
  // --------------------------------------------------------------------------
  console.log('Test 3: Scenario B — Keyword missing from last sentence');
  const fixtureMissingLastKw = `---
title: "Tips Balkon Minimalis"
focus_keyword: "balkon rumah kecil"
---

# Tips Menata Balkon Rumah Kecil

Menata balkon rumah kecil membutuhkan pemilihan tanaman dan perabot yang ringkas.

Gunakan kursi lipat dan meja tempel dinding agar lantai tetap leluasa saat kamu bersantai sore.

Semoga hunian semakin asri dan nyaman bagi seluruh keluarga tercinta.
`;

  const auditScenarioB = await runJevQualitySupervision({
    articleId: 9002,
    slug: 'tips-balkon-minimalis',
    candidateContent: fixtureMissingLastKw,
    focusKeyword: 'balkon rumah kecil',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 90
    }
  });

  assert.equal(auditScenarioB.supervision_decision, 'FLAG_DISCREPANCY');
  assert.equal(auditScenarioB.discrepancy_detected, true);
  const kwViolation = auditScenarioB.violations.find((v) => v.problem_type === 'KEYWORD_MISSING_LAST_SENTENCE');
  assert.ok(kwViolation, 'Must flag KEYWORD_MISSING_LAST_SENTENCE');
  assert.equal(kwViolation.rule_id, 'ED-SEO-01');
  console.log('  ✅ PASS: Jefry flagged missing keyword in last sentence.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 4: Scenario C — Nadia PASS with all rules met
  // --------------------------------------------------------------------------
  console.log('Test 4: Scenario C — Nadia PASS with all rules met');
  const fixtureClean = `---
title: "Dinding Rembes dan Solusinya"
focus_keyword: "dinding rembes"
---

# Solusi Mengatasi Dinding Rembes Saat Musim Hujan

Mengatasi dinding rembes memerlukan identifikasi apakah air berasal dari talang atau retak rambut plesteran.

Kamu bisa memeriksa dinding bagian luar saat hujan deras untuk melihat rembesan air tanah.
Gunakan acian kedap air berbahan polimer agar dinding kamu terlindung secara permanen.

Dengan perbaikan dari sumbernya, masalah dinding rembes tidak akan terulang lagi.
`;

  const auditScenarioC = await runJevQualitySupervision({
    articleId: 9003,
    slug: 'dinding-rembes-dan-solusinya',
    candidateContent: fixtureClean,
    focusKeyword: 'dinding rembes',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 95
    }
  });

  assert.equal(auditScenarioC.supervision_decision, 'CONFIRM_PASS');
  assert.equal(auditScenarioC.discrepancy_detected, false);
  assert.equal(auditScenarioC.violations.length, 0);
  assert.equal(auditScenarioC.forwarded_to_rina, false, 'Clean pass requires no escalation');
  console.log('  ✅ PASS: Jefry confirmed Nadia PASS with 0 violations.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 5: Scenario D — Quote/Source document contains "Anda" (Zero False Positive)
  // --------------------------------------------------------------------------
  console.log('Test 5: Scenario D — Quotes/Sources containing "Anda" do NOT trigger false positives');
  const fixtureWithQuotedAnda = `---
title: "Pedoman Standar Ventilasi SNI"
focus_keyword: "ventilasi alami rumah"
---

# Mengatur Ventilasi Alami Rumah Sesuai Standar Teknis

Penerapan ventilasi alami rumah yang tepat membantu menjaga ruangan tetap segar sepanjang hari.

Saat kamu berkonsultasi dengan kontraktor, perhatikan ketentuan standar bangunan berikut:

> SNI 03-6572-2001 Pasal 4.3 menyatakan: "Bukaan ventilasi alami pada bangunan Anda harus memiliki luas bersih minimal 5% dari luas lantai ruangan."

Dalam sebuah wawancara, arsitek senior menegaskan bahwa “rumah Anda harus memiliki jalur lintas angin yang bebas dari hambatan lemari besar.”

Untuk rumahmu sendiri, letakkan jendela masuk di sisi depan dan jendela keluar di sisi belakang.

Konsultasikan desain dengan cermat agar efektivitas ventilasi alami rumah memberikan kenyamanan maksimal.

## Catatan Telaah Teknis dan Rujukan Standar
- Standar SNI 03-6572-2001: Panduan Teknis Ventilasi Gedung Anda dan Bangunan Residensial.
`;

  const auditScenarioD = await runJevQualitySupervision({
    articleId: 9004,
    slug: 'pedoman-standar-ventilasi-sni',
    candidateContent: fixtureWithQuotedAnda,
    focusKeyword: 'ventilasi alami rumah',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 92
    }
  });

  assert.equal(auditScenarioD.supervision_decision, 'CONFIRM_PASS');
  assert.equal(auditScenarioD.discrepancy_detected, false);
  assert.equal(auditScenarioD.violations.length, 0);

  // Verify extraction details
  const segmented = extractSegmentedProse(fixtureWithQuotedAnda);
  assert.ok(segmented.quotesAndSources.length >= 2, 'Must extract blockquote and inline quote');
  assert.ok(segmented.referenceSection.includes('Daftar') || segmented.referenceSection.includes('Catatan Telaah Teknis'));
  assert.ok(!/\bAnda\b/.test(segmented.authorNarrativeProse), 'Author narrative prose must be free from Anda');
  console.log('  ✅ PASS: Direct blockquotes and quoted citations containing "Anda" safely exempted.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 6: Scenario E — Supervision Error or Timeout Handling
  // --------------------------------------------------------------------------
  console.log('Test 6: Scenario E — Supervision Error or Timeout Handling');
  const auditScenarioE = await runJevQualitySupervision({
    articleId: 9005,
    slug: 'timeout-test-article',
    candidateContent: fixtureClean,
    focusKeyword: 'dinding rembes',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 90
    },
    timeoutMs: 0 // Force immediate timeout
  });

  assert.ok(
    auditScenarioE.supervision_decision === 'AUDIT_TIMEOUT' || auditScenarioE.supervision_decision === 'AUDIT_FAILED',
    'Must record explicit timeout/failure'
  );
  assert.equal(auditScenarioE.discrepancy_detected, true, 'Fail closed: timeout is treated as discrepancy requiring review');
  assert.ok(auditScenarioE.violations.some((v) => v.rule_id === 'ED-SYSTEM-FAIL'));
  console.log(`  ✅ PASS: Jefry recorded explicit ${auditScenarioE.supervision_decision} without silent pass.\n`);
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 7: Scenario F — Cryptographic Content Hash & Freshness Invalidation
  // --------------------------------------------------------------------------
  console.log('Test 7: Scenario F — Cryptographic Content Hash & Freshness Invalidation');
  const originalText = '# Judul Asli\n\nNaskah versi awal untuk pengujian revisi.';
  const editedText = '# Judul Asli\n\nNaskah versi revisi setelah disunting kembali.';

  const auditOriginal = await runJevQualitySupervision({
    articleId: 9006,
    slug: 'revisi-freshness-test',
    candidateContent: originalText,
    focusKeyword: 'naskah versi awal',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 85
    }
  });

  // Verify freshness against original
  const freshnessOriginal = verifyAuditFreshness(auditOriginal, originalText);
  assert.equal(freshnessOriginal.isFresh, true, 'Audit receipt must match exact original content');

  // Verify freshness against modified text
  const freshnessEdited = verifyAuditFreshness(auditOriginal, editedText);
  assert.equal(freshnessEdited.isFresh, false, 'Audit receipt must be invalidated when text changes');
  assert.notEqual(freshnessEdited.currentHash, freshnessEdited.auditedHash);
  console.log('  ✅ PASS: Prior audit receipt immediately invalidated upon manuscript modification.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 8: Real Article #10000 Candidate Audit
  // --------------------------------------------------------------------------
  console.log('Test 8: Real Article #10000 Candidate Audit');
  const candidate10000Path = path.resolve('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md');
  assert.ok(fs.existsSync(candidate10000Path), 'Candidate 10000 final corrected file must exist');
  const candidate10000Content = fs.readFileSync(candidate10000Path, 'utf8');

  const auditArt10000 = await runJevQualitySupervision({
    articleId: 10000,
    slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
    candidateContent: candidate10000Content,
    focusKeyword: 'denah rumah lebar 5–6 meter',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 100
    }
  });

  assert.equal(auditArt10000.supervision_decision, 'CONFIRM_PASS');
  assert.equal(auditArt10000.discrepancy_detected, false);
  assert.equal(auditArt10000.violations.length, 0);
  console.log('  ✅ PASS: Article #10000 candidate verified 100% CLEAN by independent Jefry audit.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 9: Supervision Phasing & Owner Approval Boundary
  // --------------------------------------------------------------------------
  console.log('Test 9: Supervision Phasing & Owner Approval Boundary');
  resetSupervisionPhaseStateForTesting();

  // Try transition to SAMPLING without owner approval
  const attemptNoApproval = requestSupervisionPhaseTransition('SAMPLING', 'Laporan 20 artikel', false);
  assert.equal(attemptNoApproval.success, false);
  assert.ok(attemptNoApproval.reason.includes('persetujuan'));

  // Try transition with owner approval but insufficient audit count (<20)
  const attemptUnder20 = requestSupervisionPhaseTransition('SAMPLING', 'Laporan 5 artikel', true);
  assert.equal(attemptUnder20.success, false);
  assert.ok(attemptUnder20.reason.includes('20 artikel'));

  // Simulate 20 audits in Supervised phase
  setSupervisionPhaseMetricsForTesting({
    total_audited: 20,
    nadia_pass_confirmed: 18,
    nadia_pass_violations_found: 2
  });

  // Now transition to SAMPLING with valid evidence and owner approval
  const validTransition = requestSupervisionPhaseTransition('SAMPLING', 'Laporan 20 artikel: 90% agreement, 0 fatal leaks', true);
  assert.equal(validTransition.success, true);
  assert.equal(validTransition.phase, 'SAMPLING');
  console.log('  ✅ PASS: Phasing state engine strictly enforces volume criteria and owner approval.\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 10: Staff Attribution in Mission Control
  // --------------------------------------------------------------------------
  console.log('Test 10: Staff Attribution in Mission Control');
  const attribution = attributeActivityEvent({
    eventType: 'JEV_SUPERVISION_COMPLETED',
    subsystem: 'management'
  });
  assert.equal(attribution.attributedAgentId, 'management_advisor_jefry');
  assert.equal(attribution.attributedStaffName, 'Jefry');
  assert.equal(attribution.confidence, 'HIGH');
  console.log('  ✅ PASS: Event attribution strictly maps to Jefry (Management Decision Advisor).\n');
  passedTests++;

  // --------------------------------------------------------------------------
  // TEST 11: ED-PARA-01 — Short Paragraph Rule Discrepancy Detection
  // --------------------------------------------------------------------------
  console.log('Test 11: ED-PARA-01 — Short Paragraph Rule Discrepancy Detection');
  const longParagraphText = `---
title: "Panduan Ventilasi Alami"
focus_keyword: "ventilasi alami rumah"
---

Pada dasarnya ventilasi alami rumah memerlukan perhatian khusus agar tidak pengap.

Paragraf ini sengaja dibuat sangat panjang sekali untuk menguji apakah sistem deteksi aturan paragraf pendek bekerja dengan baik ketika seorang penulis menghasilkan blok teks yang melebihi batas kanonikal maksimum enam puluh kata dalam satu paragraf tunggal tanpa memecahnya secara wajar sehingga menyulitkan pembaca layar ponsel untuk mencerna gagasan teknis arsitektur yang sebenarnya penting namun tertimbun dalam kepadatan kata yang berlebihan dan tidak proporsional bagi standar kenyamanan membaca media digital Indonesia saat ini.

Pada akhirnya, kunci kenyamanan ventilasi alami rumah adalah menjaga sirkulasi udara mengalir lancar.`;

  const auditParaDiscrepancy = await runJevQualitySupervision({
    articleId: 9011,
    slug: 'para-discrepancy-test',
    candidateContent: longParagraphText,
    focusKeyword: 'ventilasi alami rumah',
    nadiaResult: {
      decision: 'READER_VOICE_PASS',
      overallScore: 90
    }
  });

  assert.equal(auditParaDiscrepancy.supervision_decision, 'FLAG_DISCREPANCY');
  assert.equal(auditParaDiscrepancy.discrepancy_detected, true);
  assert.ok(auditParaDiscrepancy.violations.some((v) => v.rule_id === 'ED-PARA-01'));
  console.log('  ✅ PASS: Jefry flagged discrepancy for paragraph exceeding 60 words (ED-PARA-01).\n');
  passedTests++;

  console.log('===============================================================');
  console.log(`🎉 ALL ${passedTests} JEV QUALITY SUPERVISION V1 TESTS PASSED!`);
  console.log('===============================================================\n');
}

runSupervisionTestSuite().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
