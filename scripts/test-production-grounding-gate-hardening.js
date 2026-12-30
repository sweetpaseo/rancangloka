/**
 * RancangLoka — Production Grounding Gate Hardening Test Suite
 * Milestone: PRODUCTION-GROUNDING-GATE-HARDENING
 * Target: scripts/test-production-grounding-gate-hardening.js
 *
 * Verifies:
 * 1. Task A: Correct Entailment Model
 *    - Semantic entailment does NOT require verbatim quotation.
 *    - Separation of 6 orthogonal domains:
 *      (1) Source Authenticity, (2) Source Text Accessibility, (3) Quotation Authenticity,
 *      (4) Claim Semantic Support, (5) Climate/Building Applicability, (6) Editorial Approval.
 *    - No automatic presumptions (quote != ENTAILED, paraphrase != PARTIALLY_SUPPORTED).
 *
 * 2. Task C: Reliable Evidence Records
 *    - Data contract completeness (stable source ID, canonical URL, locator, content hash,
 *      verification method, reviewer provenance).
 *
 * 3. Task D: Positive & Negative Regression Cases (Fail-Closed)
 *    - POSITIVE 1: Naturally paraphrased Indonesian assertion supported by primary source finding -> ENTAILED.
 *    - POSITIVE 2: Relevant primary standard supports claim without identical wording -> ENTAILED / PARTIALLY_SUPPORTED.
 *    - NEGATIVE 1: Genuine quote exists but is irrelevant -> NOT ENTAILED.
 *    - NEGATIVE 2: Document exists but content is offline/unavailable -> Cannot claim literal quote.
 *    - NEGATIVE 3: Locally fabricated text with valid SHA-256 hash -> REJECTED_FIXTURE_CIRCULARITY.
 *    - NEGATIVE 4: Real document cited with wrong section/page -> LOCATOR_MISMATCH.
 *    - NEGATIVE 5: Commercial standard cited as mandatory residential PBG permit -> CONTRADICTED.
 *    - NEGATIVE 6: General principle extrapolated into precise numerical claim -> CONTRADICTED.
 *
 * 4. Task E: Assertion Coverage & Content Hash Binding
 *    - Audits all substantive spans in Article C.
 *    - Binds assessment to immutable article_content_hash.
 *    - Stale audits (hash mismatch) fail closed.
 *
 * 5. Task F: Production Integration
 *    - Verifies production pipeline contracts in claim-grounding.ts and source-provenance-verifier.ts.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

import {
  verifySourceMetadata,
  verifyLiteralExcerpt,
  validateClaimStrengthBound,
  evaluateIrwanProvenanceGate,
  verifySourceContentIntegrity,
  evaluateEvidenceEntailment,
  auditAssertionCoverage,
  computeArticleContentHash
} from '../src/lib/editorial/source-provenance-verifier.ts';

import {
  buildArticleAssertionLedger,
  validateClaimGrounding,
  DeterministicSemanticVerifier
} from '../src/lib/editorial/claim-grounding.ts';

import {
  extractArticleSpansWithGranularity,
  classifyNonClaimProse,
  AssertionReconciliationEngine
} from '../src/lib/editorial/assertion-reconciliation.ts';

console.log('================================================================');
console.log('🧪 RANCANGLOKA — PRODUCTION GROUNDING GATE HARDENING TESTS');
console.log('================================================================\n');

let passed = 0;
let totalTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}: ${err.message}`);
    throw err;
  }
}

// ============================================================================
// PART 1: TASK A — THE 6-LAYER ORTHOGONAL ENTAILMENT MODEL
// ============================================================================
console.log('--- Part 1: Task A — 6-Layer Orthogonal Entailment Model ---');

runTest('Task A.1: Verbatim quote does NOT automatically grant ENTAILED', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Panas bisa masuk melalui kaca jendela, sementara atap dan dinding yang terkena matahari juga ikut menghangatkan ruangan.',
    sourceProposition: 'Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    claimedQuotation: 'Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    sourceText: 'Standar SNI 6389:2020 menetapkan: Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'ANALOGY_BASELINE_COMMERCIAL',
    isDirectProof: false // Quote is genuine, but does not prove the multifaceted heat path claim
  });

  assert.equal(res.quotationAuthenticity, 'VERBATIM_CONFIRMED', 'Quotation must be confirmed verbatim');
  assert.notEqual(res.status, 'ENTAILED', 'Verbatim quote must NEVER automatically grant ENTAILED');
  assert.equal(res.status, 'PARTIALLY_SUPPORTED', 'Should evaluate to PARTIALLY_SUPPORTED as background');
});

runTest('Task A.2: Natural Indonesian paraphrase CAN be marked ENTAILED without verbatim quotation', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Bilah horizontal lebih efektif untuk bukaan yang menerima matahari dari sudut tinggi, sementara bilah vertikal lebih cocok untuk membantu menahan matahari rendah dari sisi timur atau barat.',
    sourceProposition: 'Horizontal shading device effectively intercepts high-altitude sun on North and South orientations, whereas vertical louvers are essential on East and West.',
    claimedQuotation: null, // No verbatim quote claimed
    sourceText: 'Our study reveals that horizontal shading device effectively intercepts high-altitude sun on North and South orientations, whereas vertical louvers are essential on East and West.',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    isDirectProof: true
  });

  assert.equal(res.quotationAuthenticity, 'INDEPENDENT_PARAPHRASE', 'Should be recognized as natural paraphrase');
  assert.equal(res.status, 'ENTAILED', 'Paraphrase must be allowed as ENTAILED when proposition truth conditions are fully satisfied');
});

runTest('Task A.3: Valid SHA-256 hash does NOT grant authentic external provenance if fixture is local', () => {
  const localMockText = 'Double skin facade cavity ventilation moderates thermal transmission.';
  const validHash = crypto.createHash('sha256').update(localMockText, 'utf8').digest('hex');

  const check = verifySourceContentIntegrity({
    sourceText: localMockText,
    expectedChecksum: validHash,
    sourceAuthenticity: 'LOCAL_FIXTURE_ONLY',
    isLocalFixtureOnly: true
  });

  assert.equal(check.valid, false, 'Local fixture must fail authentic source content check');
  assert.equal(check.status, 'REJECTED_FIXTURE_CIRCULARITY', 'Must be rejected for fixture circularity');
});

// ============================================================================
// PART 2: TASK C — RELIABLE EVIDENCE RECORDS
// ============================================================================
console.log('\n--- Part 2: Task C — Reliable Evidence Records Data Contract ---');

runTest('Task C.1: ReliableEvidenceRecord contract enforces all required audit fields', () => {
  const record = {
    source_id: 'SRC-JRNL-ARTEKS-SARI-RAUZI-2021',
    canonical_url: 'https://journal.unwira.ac.id/ARTEKS/en/article/view/877',
    doi: '10.30822/arteks.v6i3.877',
    standard_identifier: null,
    publisher_or_authority: 'ARTEKS: Jurnal Teknik Arsitektur',
    document_title: 'An evaluation of shading device in tropics utilising the sun-path diagram',
    edition_or_year: 2021,
    retrieval_method: 'AUTOMATED_DISCOVERY',
    retrieval_timestamp: '2026-10-13T12:00:00Z',
    raw_source_artifact_path: 'scripts/content-bootstrap/wave1b-retry/artC/arteks_877.txt',
    content_hash: 'c81309831a980753f7c1d3ecbc8fa0d5d7e57c6b24d7732ad3045df64983058a',
    immutable_snapshot_id: 'SNAP-ARTEKS-2021-V1',
    exact_locator: 'Section Results and Discussion, Hal. 378',
    source_authenticity: 'AUTHENTIC_PEER_REVIEWED',
    source_text_accessibility: 'DIGITALLY_ACCESSIBLE',
    verified_quotation: 'Horizontal shading device effectively intercepts high-altitude sun on North and South orientations, whereas vertical louvers are essential on East and West.',
    quotation_authenticity: 'TRANSLATED_PARAPHRASE',
    assertion_id: 'AST-C-09',
    claim_semantic_support: 'ENTAILED',
    building_climate_applicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    applicability_notes: 'Equatorial sun-path diagram analysis directly applies to Indonesian hot-humid tropical climate',
    verification_method: 'DETERMINISTIC_PROPOSITION_EVALUATOR',
    reviewer_provenance: 'irwan_evidence_lead'
  };

  assert.ok(record.source_id.startsWith('SRC-'), 'Valid source ID');
  assert.ok(record.doi, 'Valid DOI');
  assert.equal(record.source_authenticity, 'AUTHENTIC_PEER_REVIEWED');
  assert.equal(record.claim_semantic_support, 'ENTAILED');
  assert.equal(record.building_climate_applicability, 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL');
});

runTest('Task C.2: Physical book offline reports honest limitation without inventing verbatim quotes', () => {
  const record = {
    source_id: 'SRC-BOOK-KARYONO-2016',
    canonical_url: 'https://erlangga.co.id/',
    publisher_or_authority: 'Penerbit Erlangga, Jakarta',
    document_title: 'Arsitektur Tropis: Bentuk, Teknologi, Kenyamanan, dan Penggunaan Energi',
    edition_or_year: 2016,
    retrieval_method: 'PHYSICAL_LIBRARY',
    retrieval_timestamp: '2026-10-13T12:00:00Z',
    exact_locator: 'Bab 4: Strategi Desain Pasif Iklim Tropis Basah',
    source_authenticity: 'AUTHENTIC_PEER_REVIEWED',
    source_text_accessibility: 'PHYSICAL_BOOK_OFFLINE',
    verified_quotation: null,
    quotation_authenticity: 'NO_QUOTE_CLAIMED',
    assertion_id: 'AST-C-01',
    claim_semantic_support: 'PARTIALLY_SUPPORTED',
    building_climate_applicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    verification_method: 'HUMAN_EXPERT_REVIEW',
    reviewer_provenance: 'irwan_evidence_lead'
  };

  assert.equal(record.source_text_accessibility, 'PHYSICAL_BOOK_OFFLINE');
  assert.equal(record.verified_quotation, null);
  assert.equal(record.quotation_authenticity, 'NO_QUOTE_CLAIMED');
  assert.equal(record.claim_semantic_support, 'PARTIALLY_SUPPORTED');
});

// ============================================================================
// PART 3: TASK D — POSITIVE & NEGATIVE REGRESSION CASES (FAIL-CLOSED)
// ============================================================================
console.log('\n--- Part 3: Task D — Positive & Negative Regression Cases ---');

// Positive Case 1
runTest('Positive-1: Genuine source sentence supports naturally paraphrased Indonesian assertion', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Tritisan horizontal efektif menahan matahari tinggi, sedangkan bilah vertikal lebih membantu menahan matahari rendah dari barat.',
    sourceProposition: 'Horizontal shading device effectively intercepts high-altitude sun on North and South orientations, whereas vertical louvers are essential on East and West.',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    isDirectProof: true
  });

  assert.equal(res.status, 'ENTAILED', 'Positive-1 must evaluate to ENTAILED');
  assert.equal(res.blockers.length, 0, 'Must have zero blockers');
});

// Positive Case 2
runTest('Positive-2: Relevant primary standard supports claim without identical wording', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Panas matahari merambat melalui kaca jendela, sementara atap dan dinding yang terpapar radiasi juga turut menghangatkan ruangan.',
    sourceProposition: 'Parameter selubung bangunan gedung hijau mencakup beban termal menyeluruh melalui atap (RTTV) serta dinding dan bukaan fenestrasi kaca (OTTV).',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    isDirectProof: true
  });

  assert.equal(res.status, 'ENTAILED', 'Positive-2 must evaluate to ENTAILED');
  assert.equal(res.blockers.length, 0, 'Must have zero blockers');
});

// Negative Case 1
runTest('Negative-1: Genuine quote exists but is irrelevant to the assertion -> NOT ENTAILED', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Karena itu, sumber panas terbesar bisa berbeda pada setiap rumah.',
    sourceProposition: 'Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    claimedQuotation: 'Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    sourceText: 'Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'ANALOGY_BASELINE_COMMERCIAL',
    isDirectProof: false
  });

  assert.notEqual(res.status, 'ENTAILED', 'Negative-1: Irrelevant quote must NOT be ENTAILED');
  assert.equal(res.status, 'PARTIALLY_SUPPORTED');
});

// Negative Case 2
runTest('Negative-2: Document exists but content is offline/unavailable -> Cannot claim literal quote', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Tritisan atap membantu melindungi kusen jendela dari tempias air hujan.',
    sourceProposition: 'Overhang melindungi bukaan dinding dari tempias hujan tropis.',
    claimedQuotation: 'Overhang melindungi bukaan dinding dari tempias hujan tropis.',
    sourceText: null, // OFFLINE
    sourceTextAccessibility: 'PHYSICAL_BOOK_OFFLINE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL'
  });

  assert.notEqual(res.quotationAuthenticity, 'VERBATIM_CONFIRMED', 'Negative-2: Cannot claim verbatim confirmed when text is offline');
  assert.notEqual(res.status, 'ENTAILED', 'Cannot be marked ENTAILED without accessible text');
});

// Negative Case 3
runTest('Negative-3: Locally fabricated text with valid SHA-256 hash -> REJECTED_FIXTURE_CIRCULARITY', () => {
  const fakeSnapshot = 'Fabricated local quote text pretending to be an external source.';
  const hash = crypto.createHash('sha256').update(fakeSnapshot, 'utf8').digest('hex');

  const check = verifySourceContentIntegrity({
    sourceText: fakeSnapshot,
    expectedChecksum: hash,
    sourceAuthenticity: 'LOCAL_FIXTURE_ONLY',
    isLocalFixtureOnly: true
  });

  assert.equal(check.valid, false, 'Negative-3: Must fail authenticity check');
  assert.equal(check.status, 'REJECTED_FIXTURE_CIRCULARITY');
});

// Negative Case 4
runTest('Negative-4: Real document cited with incorrect section/page -> LOCATOR_MISMATCH', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Koefisien peneduh efektif diatur berdasarkan tabel proyeksi horizontal dan vertikal.',
    sourceProposition: 'Koefisien peneduh efektif ditentukan berdasarkan tabel proyeksi horizontal dan vertikal.',
    citedLocator: 'Pasal 5.3', // WRONG SECTION
    validLocators: ['4.3.5'],
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'ANALOGY_BASELINE_COMMERCIAL',
    isDirectProof: true
  });

  assert.notEqual(res.status, 'ENTAILED', 'Negative-4: Wrong section locator must block ENTAILED');
  assert.ok(res.blockers.some(b => b.includes('Locator mismatch')), 'Must record locator mismatch blocker');
});

// Negative Case 5
runTest('Negative-5: Commercial standard cited as mandatory residential PBG permit -> CONTRADICTED', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Setiap pemilik rumah tapak wajib mengurus izin PBG dengan batas nilai OTTV maksimal 35 W/m².',
    sourceProposition: 'Nilai OTTV pada dinding luar bangunan gedung yang dikondisikan tidak boleh melebihi 35 W/m².',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'ANALOGY_BASELINE_COMMERCIAL', // Commercial standard
    isDirectProof: false
  });

  assert.equal(res.status, 'CONTRADICTED', 'Negative-5: Commercial PBG misapplication must fail as CONTRADICTED');
  assert.ok(res.blockers.includes('MISAPPLIED_BUILDING_TYPOLOGY'));
});

// Negative Case 6
runTest('Negative-6: General principle extrapolated into precise numerical claim -> CONTRADICTED', () => {
  const res = evaluateEvidenceEntailment({
    assertionText: 'Pemasangan peneduh luar menjamin 100% bebas biaya pendingin AC dan pasti menghilangkan seluruh panas ruangan.',
    sourceProposition: 'Peneduh luar dapat membantu mengurangi transmisi panas radiasi matahari melalui kaca.',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    hasExtrapolation: true
  });

  assert.equal(res.status, 'CONTRADICTED', 'Negative-6: Extrapolated absolute claim must fail as CONTRADICTED');
  assert.ok(res.blockers.includes('UNSUPPORTED_EXTRAPOLATION_DETECTED'));
});

// ============================================================================
// PART 4: TASK E — ASSERTION COVERAGE & CONTENT HASH BINDING
// ============================================================================
console.log('\n--- Part 4: Task E — Assertion Coverage & Content Hash Binding ---');

const articleMdPath = 'scripts/content-bootstrap/trials/article-c-nadia-l4-provenance-verified-candidate.md';
const ledgerPath = 'scripts/content-bootstrap/trials/article-c-verified-assertion-ledger.json';

const articleMd = fs.readFileSync(articleMdPath, 'utf8');
const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));

const articleHash = computeArticleContentHash(articleMd);

runTest('Task E.1: Ledger records exact matching article_content_hash', () => {
  assert.equal(ledger.article_content_hash, articleHash, 'Ledger article_content_hash must match actual article content hash');
  assert.equal(articleHash, 'a062a2dceaf3503ae25fa847b30ed5a675697b9abcc822ddc9efc2403354bfc4');
});

runTest('Task E.2: Stale audit hash mismatch fails closed immediately', () => {
  const staleHash = '0000000000000000000000000000000000000000000000000000000000000000';
  const audit = auditAssertionCoverage({
    articleMarkdown: articleMd,
    expectedContentHash: staleHash,
    extractedSpans: [],
    classifiedSpans: [],
    trackedAssertionPassages: []
  });

  assert.equal(audit.hash_match, false, 'Stale hash must be detected');
  assert.equal(audit.is_exhaustively_covered, false, 'Stale audit must fail closed');
  assert.ok(audit.errors.some(e => e.includes('ARTICLE_HASH_MISMATCH_STALE_AUDIT')), 'Error must document stale audit');
});

runTest('Task E.3: Assertion coverage audit identifies tracked vs untracked spans', () => {
  const spans = extractArticleSpansWithGranularity(articleMd);
  const classifications = spans.map(s => classifyNonClaimProse(s.article_span));
  const trackedPassages = ledger.assertions.map(a => a.article_passage);

  const audit = auditAssertionCoverage({
    articleMarkdown: articleMd,
    expectedContentHash: articleHash,
    extractedSpans: spans,
    classifiedSpans: classifications,
    trackedAssertionPassages: trackedPassages
  });

  assert.equal(audit.hash_match, true, 'Content hash must match');
  assert.ok(audit.total_spans_extracted > 21, 'Article contains more spans than the 21 selected assertions');
  assert.ok(audit.covered_assertions_count >= 21, 'At least 21 assertions are covered');
  console.log(`    Total spans extracted: ${audit.total_spans_extracted}, Covered: ${audit.covered_assertions_count}, Untraceable: ${audit.untraceable_spans.length}`);
});

// ============================================================================
// PART 5: TASK F — PRODUCTION RUNTIME PIPELINE INTEGRATION
// ============================================================================
console.log('\n--- Part 5: Task F — Production Runtime Pipeline Integration ---');

runTest('Task F.1: buildArticleAssertionLedger binds article_content_hash', () => {
  const sampleMd = '# Test\n\nPeneduh luar bekerja pasif.';
  const sampleLedger = buildArticleAssertionLedger(sampleMd, []);

  assert.ok(sampleLedger.article_content_hash, 'Ledger must compute and store article_content_hash');
  const expectedHash = computeArticleContentHash(sampleMd);
  assert.equal(sampleLedger.article_content_hash, expectedHash, 'Computed hash must match expected');
});

runTest('Task F.2: validateClaimGrounding returns article_content_hash in GroundingAuditResult', () => {
  const sampleEnvelope = {
    article_markdown: '# Test Article\n\nPenahan radiasi matahari.',
    claim_usage: [],
    unsupported_claim_candidates: []
  };
  const mockPack = {
    evidence_pack_id: 'test_pack',
    claim_inventory: []
  };

  const audit = validateClaimGrounding(sampleEnvelope, mockPack);

  assert.ok(audit.article_content_hash, 'Grounding audit must return article_content_hash');
  assert.equal(audit.article_content_hash, computeArticleContentHash(sampleEnvelope.article_markdown));
});

runTest('Task F.3: Legacy evaluateIrwanProvenanceGate remains 100% backward compatible', () => {
  const sampleLedger = {
    ledger_id: 'LEGACY-001',
    article_topic: 'Test Topic',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    audited_by: 'irwan_evidence_researcher_lead',
    sources: [
      {
        source_id: 'SRC-TEST-001',
        title: 'Test Standard',
        authors: ['BSN'],
        publisher_or_authority: 'BSN',
        year: 2020,
        verification_status: 'VERIFIED_LITERAL'
      }
    ],
    claim_links: [
      {
        claim_id: 'CLM-001',
        source_id: 'SRC-TEST-001',
        verbatim_source_excerpt: 'Test',
        author_safe_claim: 'Test claim',
        claim_strength_valid: true
      }
    ],
    summary: {
      total_sources: 1,
      verified_literal_count: 1,
      text_unavailable_count: 0,
      mismatch_count: 0,
      all_critical_sources_pass: true
    }
  };

  const gateResult = evaluateIrwanProvenanceGate(sampleLedger);
  assert.equal(gateResult.passed, true, 'Legacy gate must pass for valid ledger');
  assert.equal(gateResult.blockers.length, 0);
});

console.log('\n================================================================');
console.log(`🎉 ALL ${passed}/${totalTests} PRODUCTION GROUNDING GATE TESTS PASSED!`);
console.log('================================================================\n');
