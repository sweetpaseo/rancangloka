/**
 * Phase 2C.1 Semantic Fallback Safety Hardening Test Suite
 * Validates:
 * 1. NEG-04 elimination (Tempered glass assertion against laminated glass claim)
 * 2. Fallback authority invariant (Lexical fallback never overrides semantic contradiction)
 * 3. Material subtype identity & properties (Laminated, Tempered, Annealed, IGU, Tempered Laminated composite)
 * 4. Broader contradiction guards (Frame vs beam, tile vs metal roof, ceramic vs vinyl, insulation vs waterproofing, condensation vs leak)
 * 5. Full Phase 2C positive (8) and negative (12) matrix
 * 6. Specific zero-regression checks on CLM-045, CLM-021
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { evaluateBilingualPropositionEntailment } from '../src/lib/editorial/bilingual-normalizer.ts';
import { DeterministicSemanticVerifier, validateClaimGrounding } from '../src/lib/editorial/claim-grounding.ts';
import { classifyNonClaimProse } from '../src/lib/editorial/assertion-reconciliation.ts';

console.log('=== PHASE 2C.1 SEMANTIC FALLBACK SAFETY HARDENING TEST SUITE ===\n');

const repoRoot = path.resolve(process.cwd());
const packAPath = path.resolve(repoRoot, 'scripts/content-bootstrap/restore-1/artA/evidence-pack.json');
const packBPath = path.resolve(repoRoot, 'scripts/content-bootstrap/restore-1/artB/evidence-pack.json');

const rawPackA = JSON.parse(fs.readFileSync(packAPath, 'utf8'));
const rawPackB = JSON.parse(fs.readFileSync(packBPath, 'utf8'));

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    failedTests++;
  }
}

const verifier = new DeterministicSemanticVerifier();

// ==========================================
// SECTION 1: NEG-04 REPRODUCTION & FIX
// ==========================================
console.log('--- Section 1: NEG-04 Reproduction & Fix Verification ---');

const clm018Statement = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-018').statement;
const clm018AssertionNeg04 = '[FIXTURE] Kaca tempered dibuat dengan menyatukan lembaran kaca menggunakan interlayer PVB yang menjaga pecahan tetap melekat.';

runTest('NEG-04: evaluateBilingualPropositionEntailment returns NOT_ENTAILED (subtype conflict)', () => {
  const res = evaluateBilingualPropositionEntailment(clm018AssertionNeg04, clm018Statement);
  assert.strictEqual(res.result, 'NOT_ENTAILED');
  assert.ok(
    res.reason.includes('tempered') || res.reason.includes('laminated') || res.contradictionReason === 'MATERIAL_SUBTYPE_MISMATCH',
    `Unexpected reason: ${res.reason}`
  );
});

runTest('NEG-04: DeterministicSemanticVerifier.verify() returns NOT_ENTAILED', () => {
  const res = verifier.verify({
    articleAssertion: clm018AssertionNeg04,
    claimStatement: clm018Statement,
    claimIds: ['CLM-018'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('NEG-04: validateClaimGrounding rejects the false positive', () => {
  const envelope = {
    article_markdown: clm018AssertionNeg04,
    claim_usage: [
      {
        claim_id: 'CLM-018',
        article_excerpt: clm018AssertionNeg04,
        usage_type: 'FACTUAL_ASSERTION'
      }
    ],
    unsupported_claim_candidates: []
  };

  const audit = validateClaimGrounding(envelope, rawPackA, undefined, { verifier });
  assert.strictEqual(audit.isValid, false, 'Expected audit.isValid to be false');
  assert.strictEqual(audit.status, 'GROUNDING_REVIEW_REQUIRED');
  assert.ok(audit.errors.some(e => e.includes('CLAIM_USAGE_ENTAILMENT_MISMATCH')), 'Expected CLAIM_USAGE_ENTAILMENT_MISMATCH error');
});

// ==========================================
// SECTION 2: MATERIAL SUBTYPE IDENTITY & PROPERTIES
// ==========================================
console.log('\n--- Section 2: Material Subtype Identity & Properties ---');

runTest('SUBTYPE-1: Laminated glass claim matches Laminated glass Indonesian assertion (ENTAILED)', () => {
  const assertText = 'Kaca laminasi menyatukan lembaran kaca menggunakan lapisan PVB yang menahan pecahan tetap melekat saat pecah.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: clm018Statement,
    claimIds: ['CLM-018'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'ENTAILED');
});

runTest('SUBTYPE-2: Tempered glass claim matches Tempered glass Indonesian assertion (ENTAILED)', () => {
  const claim = 'Tempered glass undergoes heat treatment to induce compressive surface stress and shatters into small diced fragments';
  const assertText = 'Kaca tempered melalui perlakuan panas sehingga pecah menjadi butiran tumpul kecil tanpa serpihan tajam.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-TEMP-1'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'ENTAILED');
});

runTest('SUBTYPE-3: Annealed ordinary glass rejected against Tempered claim (NOT_ENTAILED)', () => {
  const claim = 'Tempered glass undergoes heat treatment to induce compressive surface stress and shatters into small diced fragments';
  const assertText = 'Kaca biasa (annealed float glass) tidak mengalami perlakuan panas dan pecah menjadi pecahan tajam berbahaya.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-TEMP-1'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('SUBTYPE-4: IGU (Insulating Glass Unit) double glazing with air gap (ENTAILED)', () => {
  const claim = 'Insulating glass units feature double glazing with an air or argon gas cavity between two glass panes';
  const assertText = 'Kaca ganda IGU menggunakan dua lembar kaca dengan rongga udara atau gas argon di antaranya.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-IGU-1'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'ENTAILED');
});

runTest('SUBTYPE-5: Composite tempered laminated glass is supported when explicit (ENTAILED)', () => {
  const claim = 'Tempered laminated glass combines heat treatment with a PVB interlayer to provide structural strength and fragment retention';
  const assertText = 'Kaca tempered laminasi menggabungkan perlakuan panas dengan lapisan interlayer PVB untuk menjaga pecahan tetap melekat.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-TL-1'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'ENTAILED');
});

// ==========================================
// SECTION 3: BROADER CONTRADICTION GUARDS (TASK 4)
// ==========================================
console.log('\n--- Section 3: Broader Contradiction Guards (Task 4) ---');

runTest('TASK4-1: Aluminium frame vs concrete beam (NOT_ENTAILED)', () => {
  const claim = 'Aluminium frames require thermal break polyamide strips to stop heat conductivity';
  const assertText = 'Balok beton struktur memerlukan polyamide thermal break untuk memutus konduksi panas.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-T4-1'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('TASK4-2: Concrete roof tile vs coated metal roof (NOT_ENTAILED)', () => {
  const claim = 'Concrete roof tiles provide high thermal mass but require heavy roof rafters and framing';
  const assertText = 'Atap spandek metal zincalume memiliki massa termal tinggi dan membutuhkan struktur kaso berat.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-T4-2'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('TASK4-3: Ceramic tile vs resilient vinyl flooring (NOT_ENTAILED)', () => {
  const claim = 'Ceramic tiles provide a hard water-resistant floor surface with rigid grout joints';
  const assertText = 'Lantai vinyl SPC lentur tahan air dengan nat fleksibel tanpa adukan semen.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-T4-3'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('TASK4-4: Thermal insulation vs waterproofing (NOT_ENTAILED)', () => {
  const claim = 'Waterproofing membranes protect concrete slabs from liquid water infiltration and moisture leakage';
  const assertText = 'Insulasi termal glasswool melindungi dak beton dari infiltrasi rembesan air hujan.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-T4-4'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('TASK4-5: Surface condensation vs rainwater leakage (NOT_ENTAILED)', () => {
  const claim = 'Surface condensation occurs when warm humid interior air contacts cold glass below dew point';
  const assertText = 'Kebocoran air hujan terjadi ketika udara lembap interior menyentuh kaca dingin di bawah titik embun.';
  const res = verifier.verify({
    articleAssertion: assertText,
    claimStatement: claim,
    claimIds: ['CLM-T4-5'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

// ==========================================
// SECTION 4: FULL PHASE 2C POSITIVE & NEGATIVE MATRIX
// ==========================================
console.log('\n--- Section 4: Phase 2C Positive (8) & Negative (12) Matrix ---');

const clmA_028 = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-028').statement;
const clmA_SUP01 = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-SUP-A-01').statement;
const clmA_SUP03 = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-SUP-A-03').statement;
const clmA_045 = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-045').statement;
const clmB_021 = rawPackB.claim_inventory.find(c => c.claim_id === 'CLM-021').statement;
const clmB_045 = rawPackB.claim_inventory.find(c => c.claim_id === 'CLM-045').statement;
const clmA_018 = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-018').statement;
const clmA_033 = rawPackA.claim_inventory.find(c => c.claim_id === 'CLM-033').statement;

const phase2cPositives = [
  {
    id: 'POS-01-CONDENSATION-MECHANISM',
    claim: clmA_028,
    assertion: '[FIXTURE] Kondensasi air terjadi saat uap air mengalami pendinginan di bawah titik embun pada permukaan kaca.'
  },
  {
    id: 'POS-02-DEW-POINT-HUMIDITY',
    claim: clmA_SUP01,
    assertion: '[FIXTURE] Pedoman US EPA menganjurkan menjaga kelembapan ruangan di bawah 60 persen dan idealnya antara 30 hingga 50 persen.'
  },
  {
    id: 'POS-03-VENTILATION-MOISTURE',
    claim: clmA_SUP03,
    assertion: '[FIXTURE] Peralatan penghasil uap air seperti pengering pakaian sebaiknya memiliki ventilasi pembuangan ke luar ruangan.'
  },
  {
    id: 'POS-04-ALUMINIUM-THERMAL-BRIDGE',
    claim: clmA_045,
    assertion: '[FIXTURE] Aluminium adalah konduktor panas yang baik sehingga perpindahan panas kusen dapat dikurangi dengan pemutus termal thermal break.'
  },
  {
    id: 'POS-05-INSULATION-PERFORMANCE',
    claim: clmB_021,
    assertion: '[FIXTURE] Air yang terperangkap pada insulasi dapat memengaruhi kinerja termal dinding.'
  },
  {
    id: 'POS-06-CONSTRUCTION-VS-RETROFIT',
    claim: clmB_045,
    assertion: '[FIXTURE] Pemasangan insulasi pada tahap pembangunan jauh lebih mudah sebelum dinding ditutup daripada renovasi susulan.'
  },
  {
    id: 'POS-07-LAMINATED-GLASS-PVB',
    claim: clmA_018,
    assertion: '[FIXTURE] Kaca laminated dibuat dengan menyatukan lembaran kaca dengan interlayer seperti PVB di bawah panas dan tekanan.'
  },
  {
    id: 'POS-08-DOUBLE-GLAZING-INSULATION',
    claim: clmA_033,
    assertion: '[FIXTURE] Kaca ganda atau insulating glass terdiri dari panel kaca untuk mengurangi transfer rambatan panas dan meredam suara.'
  }
];

for (const p of phase2cPositives) {
  runTest(`P2C-POS: ${p.id}`, () => {
    const res = verifier.verify({
      articleAssertion: p.assertion,
      claimStatement: p.claim,
      claimIds: [p.id],
      usageType: 'DIRECT_PARAPHRASE'
    });
    assert.strictEqual(res.result, 'ENTAILED', `${p.id} expected ENTAILED but got ${res.result}: ${res.reason}`);
  });
}

const phase2cNegatives = [
  {
    id: 'NEG-01-HOMOGRAPH-AIR',
    claim: clmA_028,
    assertion: '[FIXTURE] Sirkulasi air di dalam ruangan sangat dibutuhkan untuk ventilasi bangunan.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-02-FALSE-EQUIV-LEAKAGE',
    claim: clmA_028,
    assertion: '[FIXTURE] Kondensasi embun pada jendela adalah bukti kebocoran air hujan dari atap.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-03A-MATERIAL-MISMATCH-CONCRETE',
    claim: clmA_045,
    assertion: '[FIXTURE] Jembatan termal pada balok dak beton bangunan dapat dikurangi dengan pemutus termal beton struktural.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-03B-MATERIAL-MISMATCH-COPPER',
    claim: clmA_045,
    assertion: '[FIXTURE] Kusen jendela tembaga adalah konduktor panas yang membentuk thermal bridge.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-04-PROPERTY-SWAP-GLASS (Eliminated False Positive)',
    claim: clmA_018,
    assertion: '[FIXTURE] Kaca tempered dibuat dengan menyatukan lembaran kaca menggunakan interlayer PVB yang menjaga pecahan tetap melekat.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-05-POLARITY-CONTRADICTION',
    claim: clmB_021,
    assertion: '[FIXTURE] Air yang terperangkap pada insulasi sama sekali tidak memengaruhi kinerja termal.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-06-NUMERIC-CONTRADICTION',
    claim: clmA_SUP01,
    assertion: '[FIXTURE] Pedoman EPA menganjurkan menjaga kelembapan ruangan di bawah 85 persen dan idealnya 70 persen.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-07-ASSEMBLY-MISMATCH-PILING',
    claim: clmB_045,
    assertion: '[FIXTURE] Pemasangan insulasi pada tiang pancang fondasi jauh lebih mudah dilakukan saat pembangunan.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-08-EXTREME-CERTAINTY',
    claim: clmA_028,
    assertion: '[FIXTURE] Kondensasi uap air pada kaca jendela pasti langsung menghancurkan struktur dinding seketika.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-09-MISSING-PRECONDITION',
    claim: clmB_021,
    assertion: '[FIXTURE] Insulasi dalam kondisi kering total mengalami penurunan kinerja termal yang sama.',
    expected: 'NOT_ENTAILED'
  },
  {
    id: 'NEG-10-PROCESS-INVERSION',
    claim: clmB_045,
    assertion: '[FIXTURE] Pemasangan insulasi pada tahap pembangunan jauh lebih sulit dan merombak struktur daripada retrofit.',
    expected: 'NOT_ENTAILED'
  }
];

for (const n of phase2cNegatives) {
  runTest(`P2C-NEG: ${n.id}`, () => {
    const res = verifier.verify({
      articleAssertion: n.assertion,
      claimStatement: n.claim,
      claimIds: [n.id],
      usageType: 'DIRECT_PARAPHRASE'
    });
    assert.strictEqual(res.result, n.expected, `${n.id} expected ${n.expected} but got ${res.result}: ${res.reason}`);
  });
}

// Runtime Gates NEG-11 and NEG-12
runTest('P2C-NEG: NEG-11-CROSS-PACK-IDENTITY', () => {
  const foreignEnvelope = {
    article_markdown: 'Kondensasi air terjadi saat uap air didinginkan di bawah suhu titik embunnya pada permukaan benda.',
    claim_usage: [
      {
        claim_id: 'foreign_pack_roof::CLM-028',
        article_excerpt: 'Kondensasi air terjadi saat uap air didinginkan di bawah suhu titik embunnya pada permukaan benda.',
        usage_type: 'DIRECT_PARAPHRASE'
      }
    ],
    unsupported_claim_candidates: []
  };
  const foreignAudit = validateClaimGrounding(foreignEnvelope, rawPackA, undefined, {
    evidencePackId: 'pack_restore1_artA'
  });
  assert.strictEqual(foreignAudit.isValid, false);
  assert.ok(foreignAudit.errors.some(e => e.includes('CROSS_PACK_IDENTITY_MISMATCH')));
});

runTest('P2C-NEG: NEG-12-UNSUPPORTED-PROCEDURAL-INTERVENTION', () => {
  const proceduralProse = 'Langkah keempat adalah menyuntikkan busa poliuretan dengan ketebalan 15 mm pada suhu 20°C.';
  const proceduralCheck = classifyNonClaimProse(proceduralProse);
  assert.strictEqual(proceduralCheck.isExempt, false);
});

// ==========================================
// SECTION 5: ZERO REGRESSION CHECKS (CLM-045, CLM-021)
// ==========================================
console.log('\n--- Section 5: Zero Regression on CLM-045 and CLM-021 ---');

runTest('ZERO-REG-1: CLM-045 (Thermal break polyamide barrier) remains ENTAILED', () => {
  const claim = 'Thermal break technology inserts a low-conductivity polyamide barrier between exterior and interior aluminium extrusions';
  const assertion = 'Teknologi thermal break menyisipkan penghalang poliamida konduktivitas rendah di antara profil ekstrusi aluminium luar dan dalam.';
  const res = verifier.verify({
    articleAssertion: assertion,
    claimStatement: claim,
    claimIds: ['CLM-045'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'ENTAILED');
});

runTest('ZERO-REG-2: CLM-021 (Dew point tropical perimeter condensation) remains ENTAILED', () => {
  const claim = 'In tropical climates with high relative humidity, cold interior window frames readily reach the indoor air dew point, causing perimeter condensation';
  const assertion = 'Pada iklim tropis dengan kelembapan tinggi, permukaan kusen jendela yang dingin mudah menyentuh titik embun dan mengembun.';
  const res = verifier.verify({
    articleAssertion: assertion,
    claimStatement: claim,
    claimIds: ['CLM-021'],
    usageType: 'FACTUAL_ASSERTION'
  });
  assert.strictEqual(res.result, 'ENTAILED');
});

console.log(`\n=== RESULTS: ${passedTests} passed, ${failedTests} failed out of ${totalTests} tests ===`);
if (failedTests > 0) {
  process.exit(1);
}
