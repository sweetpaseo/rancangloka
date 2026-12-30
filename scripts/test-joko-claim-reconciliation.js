/**
 * RancangLoka — Joko Claim Reconciliation & Taxonomy Regression Test Suite
 * Milestone: JOKO-CLAIM-RECONCILIATION-1
 *
 * Verifies:
 * 1. Missing claim_usage with genuine source support (auto-reconciles to VERIFIED_FACT).
 * 2. Unsupported numeric or safety claims (remains UNSUPPORTED_CLAIM / fail-closed).
 * 3. Supported practical guidance (maintenance, drainage, installation precautions matching brief or craft).
 * 4. Optional design examples (non-dogmatic starting points, e.g. 80-120cm overhang, louvers, roster).
 * 5. Editorial interpretation (decision framing, transitions, connective prose).
 * 6. Preserved raw text and audit trails (provenance, span hashes, metrics completeness).
 */

import assert from 'node:assert/strict';
import {
  AssertionReconciliationEngine,
  evaluatePracticalGuidance,
  evaluateOptionalDesignExample,
  classifyNonClaimProse,
  evaluateEditorialInference
} from '../src/lib/editorial/assertion-reconciliation.ts';

import {
  buildArticleAssertionLedger,
  validateClaimGrounding,
  DeterministicSemanticVerifier
} from '../src/lib/editorial/claim-grounding.ts';

console.log('================================================================');
console.log('🧪 JOKO CLAIM RECONCILIATION & TAXONOMY REGRESSION TEST SUITE');
console.log('================================================================\n');

// Mock Evidence Pack & Safe Claims
const mockSafeClaims = [
  {
    claim_id: 'CLM-SOLAR-01',
    statement: 'External shading devices reduce solar radiation passing through glazing.',
    allowed_for_authoring: true,
    support_level: 'SUPPORTED',
    evidence_passage_ids: ['PASS-01']
  },
  {
    claim_id: 'CLM-SOLAR-02',
    statement: 'Overhangs and louvers intercept direct solar heat before it reaches the glass.',
    allowed_for_authoring: true,
    support_level: 'SUPPORTED',
    evidence_passage_ids: ['PASS-02']
  },
  {
    claim_id: 'CLM-SHGC-03',
    statement: 'Solar Heat Gain Coefficient measures the fraction of solar radiation admitted through windows.',
    allowed_for_authoring: true,
    support_level: 'SUPPORTED',
    evidence_passage_ids: ['PASS-03']
  }
];

const mockBrief = {
  brief_id: 'brief_test_shading',
  editorial_angle: 'Peneduh eksterior tropis',
  search_intent: 'Cara memilih peneduh luar rumah',
  tone_guidance: 'Dewasa dan santai',
  word_count_target: { min: 1200, max: 1500 },
  outline: [
    { heading: 'Fungsi Peneduh Luar', objective: 'Jelaskan cara kerja', key_points: ['Radiasi matahari'] }
  ],
  practical_guidelines: [
    'Pastikan kisi-kisi atau kanopi memiliki sudut kemiringan agar air hujan tidak menggenang.',
    'Sediakan akses pembersihan debu secara berkala terutama pada area yang sulit dijangkau.',
    'Periksa kekuatan dinding dan gunakan fischer atau dynabolt yang memadai.',
    'Posisikan bilah horizontal untuk matahari atas dan bilah vertikal untuk matahari samping.'
  ],
  optional_design_examples: [
    'Overhang 80–120 cm sebagai titik awal patokan teritisan.',
    'Bata roster beton atau secondary facade expanded metal mesh.',
    'Kisi-kisi kayu solid atau aluminium.'
  ],
  prohibited_traps: ['Jangan mengarang diskon listrik']
};

const engine = new AssertionReconciliationEngine(new DeterministicSemanticVerifier());

// --------------------------------------------------------------------------
// TEST 1: Missing claim_usage with Genuine Source Support -> VERIFIED_FACT
// --------------------------------------------------------------------------
console.log('Test 1: Missing claim_usage with Genuine Source Support');
{
  const span = 'Peneduh eksterior menahan radiasi panas matahari sebelum menyentuh kaca jendela.';
  const res = engine.reconcile({
    article_markdown: `# Uji\n\n${span}`,
    claim_usage: [], // Joko forgot claim_usage
    authorSafeClaims: mockSafeClaims,
    editorialBrief: mockBrief
  });

  const entry = res.entries.find(e => e.article_span === span);
  assert.ok(entry, 'Span must be present in ledger');
  assert.equal(entry.classification, 'EVIDENCE_BACKED');
  assert.equal(entry.taxonomy_kind, 'VERIFIED_FACT');
  assert.equal(entry.resolution_source, 'DETERMINISTIC_RECONCILIATION');
  assert.ok(entry.supporting_claim_ids.includes('CLM-SOLAR-01') || entry.supporting_claim_ids.includes('CLM-SOLAR-02'));
  console.log('  ✅ PASS: Unmapped span correctly reconciled to VERIFIED_FACT via cross-lingual stem matching.');
}

// --------------------------------------------------------------------------
// TEST 2: Unsupported Numeric or Safety Claims -> UNSUPPORTED_CLAIM
// --------------------------------------------------------------------------
console.log('\nTest 2: Unsupported Numeric or Safety Claims');
{
  const span = 'Pemasangan kanopi ini terbukti menurunkan tagihan listrik AC hingga 78% setiap bulan.';
  const res = engine.reconcile({
    article_markdown: `# Uji\n\n${span}`,
    claim_usage: [],
    authorSafeClaims: mockSafeClaims,
    editorialBrief: mockBrief
  });

  const entry = res.entries.find(e => e.article_span === span);
  assert.ok(entry, 'Span must be present');
  assert.equal(entry.classification, 'UNRESOLVED');
  assert.equal(entry.taxonomy_kind, 'UNSUPPORTED_CLAIM');
  assert.ok(res.unresolved_spans.includes(span));
  assert.equal(res.is_complete, false);
  console.log('  ✅ PASS: Unverified numeric percentage remains strictly BLOCKED / UNSUPPORTED_CLAIM.');
}

// --------------------------------------------------------------------------
// TEST 3: Supported Practical Guidance -> SUPPORTED_PRACTICAL_GUIDANCE
// --------------------------------------------------------------------------
console.log('\nTest 3: Supported Practical Guidance');
{
  const span = 'Pastikan kanopi memiliki kemiringan yang cukup agar air hujan tidak menggenang di permukaan.';
  const res = engine.reconcile({
    article_markdown: `# Uji\n\n${span}`,
    claim_usage: [],
    authorSafeClaims: mockSafeClaims,
    editorialBrief: mockBrief
  });

  const entry = res.entries.find(e => e.article_span === span);
  assert.ok(entry, 'Span must be present');
  assert.equal(entry.classification, 'SUPPORTED_PRACTICAL_GUIDANCE');
  assert.equal(entry.taxonomy_kind, 'SUPPORTED_PRACTICAL_GUIDANCE');
  assert.equal(entry.resolution_source, 'PRACTICAL_GUIDANCE_POLICY');
  assert.ok(entry.guideline_matched?.includes('kemiringan'));
  console.log('  ✅ PASS: Drainage slope maintenance guidance correctly classified as SUPPORTED_PRACTICAL_GUIDANCE.');
}

// --------------------------------------------------------------------------
// TEST 4: Optional Design Examples -> OPTIONAL_DESIGN_EXAMPLE
// --------------------------------------------------------------------------
console.log('\nTest 4: Optional Design Examples');
{
  const span = 'Sebagai titik awal, teritisan overhang antara 80–120 cm dapat menjadi patokan yang baik.';
  const res = engine.reconcile({
    article_markdown: `# Uji\n\n${span}`,
    claim_usage: [],
    authorSafeClaims: mockSafeClaims,
    editorialBrief: mockBrief
  });

  const entry = res.entries.find(e => e.article_span === span);
  assert.ok(entry, 'Span must be present');
  assert.equal(entry.classification, 'OPTIONAL_DESIGN_EXAMPLE');
  assert.equal(entry.taxonomy_kind, 'OPTIONAL_DESIGN_EXAMPLE');
  assert.equal(entry.resolution_source, 'OPTIONAL_DESIGN_POLICY');
  console.log('  ✅ PASS: Non-dogmatic overhang heuristic correctly classified as OPTIONAL_DESIGN_EXAMPLE.');
}

// --------------------------------------------------------------------------
// TEST 5: Editorial Interpretation & Decision Framing
// --------------------------------------------------------------------------
console.log('\nTest 5: Editorial Interpretation & Decision Framing');
{
  const span = 'Tidak ada sistem yang paling tepat untuk semua rumah tropis, karena pilihan terbaik selalu bergantung pada kondisi bukaan Anda.';
  const res = engine.reconcile({
    article_markdown: `# Uji\n\n${span}`,
    claim_usage: [],
    authorSafeClaims: mockSafeClaims,
    editorialBrief: mockBrief
  });

  const entry = res.entries.find(e => e.article_span === span);
  assert.ok(entry, 'Span must be present');
  assert.equal(entry.taxonomy_kind, 'EDITORIAL_INTERPRETATION');
  assert.ok(entry.classification === 'EDITORIAL_INFERENCE' || entry.classification === 'NON_CLAIM_PROSE');
  console.log('  ✅ PASS: Warm advisory decision handoff correctly classified as EDITORIAL_INTERPRETATION.');
}

// --------------------------------------------------------------------------
// TEST 6: Preservation of Raw Text and Audit Trail
// --------------------------------------------------------------------------
console.log('\nTest 6: Preservation of Raw Text and Audit Trail');
{
  const rawArticle = `# Panduan Peneduh\n\nPeneduh eksterior menahan radiasi panas matahari sebelum menyentuh kaca jendela.\n\nPastikan kanopi memiliki kemiringan yang cukup agar air hujan tidak menggenang di permukaan.`;
  const ledger = buildArticleAssertionLedger(rawArticle, [], {
    approvedClaims: mockSafeClaims,
    authorSafeClaims: mockSafeClaims,
    editorialBrief: mockBrief
  });

  assert.equal(ledger.entries.length, 2);
  assert.equal(ledger.unaccounted_count, 0);
  assert.equal(ledger.evidence_backed_count, 1);
  assert.equal(ledger.practical_guidance_count, 1);
  assert.ok(ledger.entries[0].span_hash, 'Span hash must be generated');
  assert.ok(ledger.entries[0].char_start >= 0, 'Character offset start must be recorded');
  assert.ok(ledger.entries[0].char_end > ledger.entries[0].char_start, 'Character offset end must be recorded');
  console.log('  ✅ PASS: Complete audit ledger preserves character offsets, hashes, and taxonomy metrics.');
}

// --------------------------------------------------------------------------
// TEST 7: Conflicting Sources & Incompatible Metrics
// --------------------------------------------------------------------------
console.log('\nTest 7: Conflicting Sources & Incompatible Metrics');
{
  const span = 'Tritisan selebar 1 meter memantulkan 90 persen radiasi inframerah langsung.';
  const conflictingSafeClaims = [
    {
      claim_id: 'CLM-CONF-01',
      statement: 'Overhangs reflect up to 30 percent of infrared radiation depending on surface material.',
      support_level: 'SUPPORTED',
      applicability: 'UNIVERSAL_PHYSICS',
      claim_class: 'technical_consensus',
      allowed_for_authoring: true,
      evidence_status: 'VERIFIED',
      evidence_passage_ids: ['pas_conf_1']
    },
    {
      claim_id: 'CLM-CONF-02',
      statement: 'Unprotected overhangs absorb heat and reflect less than 40 percent of direct radiation.',
      support_level: 'SUPPORTED',
      applicability: 'UNIVERSAL_PHYSICS',
      claim_class: 'technical_consensus',
      allowed_for_authoring: true,
      evidence_status: 'VERIFIED',
      evidence_passage_ids: ['pas_conf_2']
    }
  ];

  const res = engine.reconcile({
    article_markdown: `# Uji\n\n${span}`,
    claim_usage: [],
    authorSafeClaims: conflictingSafeClaims,
    editorialBrief: mockBrief
  });

  const entry = res.entries.find(e => e.article_span === span);
  assert.ok(entry, 'Span must be present in ledger');
  assert.notEqual(entry.classification, 'EVIDENCE_BACKED', 'Conflicting / incompatible numeric assertion must NOT be EVIDENCE_BACKED');
  assert.equal(entry.classification, 'UNRESOLVED', 'Must remain UNRESOLVED / UNSUPPORTED_CLAIM');
  assert.equal(entry.taxonomy_kind, 'UNSUPPORTED_CLAIM');
  console.log('  ✅ PASS: Numeric assertion with conflicting / incompatible source metrics remains strictly UNRESOLVED.');
}

console.log('\n================================================================');
console.log('🎉 ALL 7 JOKO CLAIM RECONCILIATION REGRESSION TESTS PASSED!');
console.log('================================================================\n');
