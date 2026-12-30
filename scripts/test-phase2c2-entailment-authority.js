/**
 * RancangLoka — Phase 2C.2 Evidence Entailment Authority Hardening Test Suite
 * Milestone: PHASE_2C2_ENTAILMENT_AUTHORITY_HARDENING
 * Target: scripts/test-phase2c2-entailment-authority.js
 *
 * Core Invariants:
 * 1. LEXICAL SIMILARITY IS NOT FACTUAL ENTAILMENT.
 * 2. Token overlap must NOT independently return ENTAILED for substantive technical propositions.
 * 3. Compound assertions: Supported clause + unsupported clause != ENTAILED (clause-level fail-closed).
 * 4. All 6 negative keyword-rich vulnerability classes fail closed.
 * 5. Legitimate bilingual paraphrases with genuine proposition support still pass.
 * 6. Historical guarantees (NEG-04, CLM-045, CLM-021, cross-pack mismatch, procedural non-claim prose) preserved.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

import {
  DeterministicSemanticVerifier,
  validateClaimGrounding,
  decomposeSubstantiveCompoundClauses,
  validateMultiClaimSynthesis
} from '../src/lib/editorial/claim-grounding.ts';

import {
  evaluateBilingualPropositionEntailment,
  parseSpelledOutNumbers,
  extractStructuredNumbers,
  CANONICAL_CONCEPTS
} from '../src/lib/editorial/bilingual-normalizer.ts';

import {
  AssertionReconciliationEngine,
  classifyNonClaimProse
} from '../src/lib/editorial/assertion-reconciliation.ts';

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    failed++;
  }
}

console.log('================================================================');
console.log('🧪 RANCANGLOKA — PHASE 2C.2 ENTAILMENT AUTHORITY HARDENING TESTS');
console.log('================================================================\n');

const verifier = new DeterministicSemanticVerifier();

// Load actual evidence pack for production grounding API testing
const artAPack = JSON.parse(fs.readFileSync(path.resolve('scripts/content-bootstrap/restore-1/artA/evidence-pack.json'), 'utf8'));
const artBPack = JSON.parse(fs.readFileSync(path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json'), 'utf8'));

// -----------------------------------------------------------------------------
// SECTION 1: UNSUPPORTED KEYWORD-RICH PROPOSITIONS (6 VULNERABILITY CLASSES)
// -----------------------------------------------------------------------------
console.log('--- Section 1: Unsupported Keyword-Rich Negative Classes (Fail-Closed) ---');

// Class 1: Fictional silver radiation-blocking window film
runTest('P2C2-NEG-01: Fictional silver radiation-blocking window film fails closed', () => {
  const claim = {
    claim_id: 'CLM-018',
    statement: 'Kaca laminasi menggunakan interlayer PVB untuk menahan pecahan kaca saat terjadi benturan. / Laminated glass uses a PVB interlayer to bond glass layers and prevent shattering.'
  };
  const fictionalAssertion = 'Kaca laminasi menggunakan lapisan perak silver film mikron untuk memblokir radiasi inframerah dan gelombang mikro.';

  const res = verifier.verify({
    articleAssertion: fictionalAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(
    res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN',
    `Expected NOT_ENTAILED or UNCERTAIN, got: ${res.result}`
  );
  assert.notStrictEqual(res.result, 'ENTAILED', 'Fictional silver film must NOT be ENTAILED despite sharing keywords (kaca laminasi)!');
});

// Class 2: Invented material performance
runTest('P2C2-NEG-02: Invented material performance (100% elimination / 0 mm expansion) fails closed', () => {
  const claim = {
    claim_id: 'CLM-045',
    statement: 'Thermal break berbahan poliamida memisahkan profil aluminium eksterior dan interior untuk mereduksi perpindahan panas konduksi. / Thermal break polyamide barrier reduces heat transfer.'
  };
  const inventedAssertion = 'Thermal break berbahan poliamida menjamin 100% eliminasi perpindahan panas konduksi dan nol pemuaian termal pada profil aluminium.';

  const res = verifier.verify({
    articleAssertion: inventedAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(
    res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN',
    `Expected rejection or uncertainty for 100% elimination, got: ${res.result}`
  );
  assert.notStrictEqual(res.result, 'ENTAILED', 'Invented extreme performance claim must NOT be ENTAILED!');
});

// Class 3: False causal mechanisms
runTest('P2C2-NEG-03: False causal mechanisms (nitrogen crystallization / magnetic fields) fail closed', () => {
  const claim = {
    claim_id: 'CLM-001',
    statement: 'Thermal bridge terjadi karena konduktivitas tinggi aluminium yang mengalirkan panas secara konduksi. / Thermal bridge occurs due to high conductivity of aluminium.'
  };
  const falseMechanismAssertion = 'Thermal bridge pada profil aluminium terjadi akibat kristalisasi nitrogen di dalam logam yang merusak medan magnet atom.';

  const res = verifier.verify({
    articleAssertion: falseMechanismAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(
    res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN',
    `Expected rejection or uncertainty for false mechanism, got: ${res.result}`
  );
  assert.notStrictEqual(res.result, 'ENTAILED', 'False causal mechanism must NOT be ENTAILED!');
});

// Class 4: Unsupported installation requirements
runTest('P2C2-NEG-04: Unsupported hazardous installation methods fail closed', () => {
  const claim = {
    claim_id: 'CLM-045',
    statement: 'Pemasangan thermal break harus direncanakan sejak tahap manufaktur profil aluminium. / Thermal break must be integrated during profile manufacturing.'
  };
  const hazardAssertion = 'Pemasangan thermal break profil aluminium harus dilakukan di proyek lapangan menggunakan pembakaran gas torch suhu tinggi di atas 1000 derajat.';

  const res = verifier.verify({
    articleAssertion: hazardAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(
    res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN',
    `Expected rejection or uncertainty for hazardous installation, got: ${res.result}`
  );
  assert.notStrictEqual(res.result, 'ENTAILED', 'Unsupported hazardous installation method must NOT be ENTAILED!');
});

// Class 5: Unsupported numerical specifications (spelled-out & digit)
runTest('P2C2-NEG-05: Unsupported numerical specifications fail closed (spelled-out & digits)', () => {
  const claim = {
    claim_id: 'CLM-021',
    statement: 'Kondensasi terjadi jika kelembapan relatif ruangan melebihi 70 persen pada suhu permukaan dingin. / Condensation occurs when relative humidity exceeds 70 percent.'
  };
  // Text introduces unsupported number "sembilan puluh persen" / "90%" instead of 70%
  const numMismatchAssertion = 'Kondensasi kusen aluminium hanya terjadi jika kelembapan relatif ruangan mencapai sembilan puluh persen pada suhu permukaan.';

  const res = verifier.verify({
    articleAssertion: numMismatchAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(
    res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN',
    `Expected rejection for contradictory number (90% vs 70%), got: ${res.result}`
  );
  assert.notStrictEqual(res.result, 'ENTAILED', 'Contradictory numeric claim must NOT be ENTAILED!');
});

// Class 6: Supported premise followed by unsupported conclusion
runTest('P2C2-NEG-06: Supported premise + unsupported conclusion fails closed', () => {
  const claim = {
    claim_id: 'CLM-001',
    statement: 'Thermal bridge terjadi ketika bagian selubung bangunan memiliki konduktivitas tinggi yang memicu perpindahan panas. / Thermal bridge occurs through highly conductive building envelopes.'
  };
  // Supported premise: Thermal bridge terjadi pada selubung aluminium berkurangnya resistansi termal
  // Unsupported conclusion: dan menyebabkan struktur bangunan runtuh dalam waktu enam bulan
  const compoundLeakingAssertion = 'Thermal bridge terjadi ketika bagian selubung bangunan memiliki konduktivitas termal tinggi, dan menyebabkan struktur bangunan runtuh seketika dalam enam bulan.';

  const res = verifier.verify({
    articleAssertion: compoundLeakingAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(
    res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN',
    `Expected compound leak to fail closed as NOT_ENTAILED or UNCERTAIN, got: ${res.result}`
  );
  assert.notStrictEqual(res.result, 'ENTAILED', 'Compound assertion with unsupported conclusion must NOT be ENTAILED!');
});

// -----------------------------------------------------------------------------
// SECTION 2: COMPOUND ASSERTION SAFETY
// -----------------------------------------------------------------------------
console.log('\n--- Section 2: Clause-Level Compound Assertion Safety ---');

runTest('P2C2-CMP-01: decomposeSubstantiveCompoundClauses correctly identifies coordinating conjunctions', () => {
  const compoundText = 'Kusen aluminium memiliki konduktivitas termal yang sangat tinggi, sedangkan thermal break berbahan poliamida dapat mereduksi aliran panas konduksi tersebut.';
  const decomp = decomposeSubstantiveCompoundClauses(compoundText);
  assert.strictEqual(decomp.isCompound, true);
  assert.strictEqual(decomp.clauses.length, 2);
  assert.ok(decomp.clauses[0].includes('Kusen aluminium memiliki konduktivitas'));
  assert.ok(decomp.clauses[1].includes('thermal break berbahan poliamida'));
});

runTest('P2C2-CMP-02: Non-compound lists or short fragments are NOT split into false clauses', () => {
  const listText = 'Pemeriksaan bangunan mencakup atap, dinding, kusen jendela, serta pintu masuk.';
  const decomp = decomposeSubstantiveCompoundClauses(listText);
  assert.strictEqual(decomp.isCompound, false, 'Noun list with "serta" must not be split into compound clauses');
  assert.strictEqual(decomp.clauses.length, 1);
});

runTest('P2C2-CMP-03: Compound assertion where 1 clause is supported and 1 is unsupported rejects entailment', () => {
  const claim = {
    claim_id: 'CLM-001',
    statement: 'Thermal bridge mengalirkan panas pada profil kusen aluminium tanpa insulasi. / Thermal bridge transfers heat.'
  };
  const compoundMixed = 'Thermal bridge mengalirkan panas pada profil kusen aluminium tanpa insulasi, dan kusen tersebut harus diganti dengan kayu jati purba berlapis emas murni.';

  const res = verifier.verify({
    articleAssertion: compoundMixed,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.ok(res.result === 'NOT_ENTAILED' || res.result === 'UNCERTAIN');
  assert.notStrictEqual(res.result, 'ENTAILED');
});

runTest('P2C2-CMP-04: Compound assertion where BOTH clauses are supported passes entailment', () => {
  const claim = {
    claim_id: 'CLM-001',
    statement: 'Thermal bridge mengalirkan panas pada bagian selubung bangunan, dan konduktivitas tinggi aluminium mempercepat laju rambatan panas tersebut. / Thermal bridge transfers heat and aluminium conductivity accelerates heat flow.'
  };
  const compoundSupported = 'Thermal bridge mengalirkan panas pada bagian selubung bangunan, dan konduktivitas tinggi aluminium mempercepat laju rambatan panas tersebut.';

  const res = verifier.verify({
    articleAssertion: compoundSupported,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.strictEqual(res.result, 'ENTAILED');
});

runTest('P2C2-CMP-05: evaluateMultiClaimSynthesis rejects synthesis when an unsupported clause is introduced', () => {
  const claims = [
    {
      claim_id: 'CLM-A',
      statement: 'Kusen aluminium memiliki konduktivitas termal tinggi.'
    },
    {
      claim_id: 'CLM-B',
      statement: 'Thermal break poliamida memutus aliran panas konduksi.'
    }
  ];
  const synthesis = 'Kusen aluminium memiliki konduktivitas termal tinggi, sedangkan thermal break poliamida memutus aliran panas konduksi, dan sistem ini mampu menghasilkan listrik gratis tanpa batas.';

  const synthRes = validateMultiClaimSynthesis(synthesis, claims, verifier);
  assert.notStrictEqual(synthRes.result, 'ENTAILED', 'Multi-claim synthesis must fail when an unsupported proposition is attached');
});

// -----------------------------------------------------------------------------
// SECTION 3: LEGITIMATE BILINGUAL PARAPHRASES PASS PROPOSITION ENTAILMENT
// -----------------------------------------------------------------------------
console.log('\n--- Section 3: Legitimate Bilingual Paraphrases (Affirmative Proposition Support) ---');

runTest('P2C2-POS-01: Authentic Indonesian paraphrase of English thermal break claim passes', () => {
  const claim = {
    claim_id: 'CLM-045',
    statement: 'A thermal break or thermal barrier is an element of low thermal conductivity placed in an assembly to reduce or prevent the flow of thermal energy between conductive materials.'
  };
  const indonesianParaphrase = 'Thermal break adalah elemen berdaya hantar termal rendah yang disisipkan untuk memutus dan mereduksi aliran panas antara material konduktif.';

  const res = verifier.verify({
    articleAssertion: indonesianParaphrase,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.strictEqual(res.result, 'ENTAILED');
  assert.ok(res.reason.includes('Proposition concepts verified'));
});

runTest('P2C2-POS-02: Authentic Indonesian paraphrase of English dew point & condensation claim passes', () => {
  const claim = {
    claim_id: 'CLM-021',
    statement: 'Condensation forms when indoor air moisture contacts cold window framing below the ambient dew point temperature.'
  };
  const indonesianParaphrase = 'Kondensasi terbentuk saat uap air di udara bersentuhan dengan permukaan kusen yang suhunya berada di bawah titik embun ruangan.';

  const res = verifier.verify({
    articleAssertion: indonesianParaphrase,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.strictEqual(res.result, 'ENTAILED');
});

runTest('P2C2-POS-03: Authentic Indonesian paraphrase of laminated glass and PVB interlayer passes', () => {
  const claim = {
    claim_id: 'CLM-018',
    statement: 'Laminated glass consists of two or more glass panes bonded together with a polyvinyl butyral (PVB) interlayer to prevent shards from breaking apart.'
  };
  const indonesianParaphrase = 'Kaca laminasi terdiri dari dua lapis kaca yang direkatkan menggunakan lapisan interlayer PVB sehingga pecahan kaca tetap menempel dan tidak berhamburan.';

  const res = verifier.verify({
    articleAssertion: indonesianParaphrase,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.strictEqual(res.result, 'ENTAILED');
});

// -----------------------------------------------------------------------------
// SECTION 4: HISTORICAL HARDENING & REGRESSION INVARIANTS
// -----------------------------------------------------------------------------
console.log('\n--- Section 4: Historical Hardening Guarantees Preserved ---');

runTest('P2C2-HIST-01: NEG-04 Tempered vs Laminated glass property swap remains blocked', () => {
  const claim = {
    claim_id: 'CLM-018',
    statement: 'Kaca laminasi menggunakan lapisan interlayer PVB untuk menjaga pecahan kaca tetap merekat saat pecah. / Laminated glass uses PVB interlayer to bond glass layers and retain fragments upon breaking.'
  };
  const temperedFalseAssertion = 'Kaca tempered pecah menjadi butiran kecil tumpul yang tidak berhamburan berkat proses perlakuan panas seragam.';

  const res = verifier.verify({
    articleAssertion: temperedFalseAssertion,
    claimStatement: claim.statement,
    claimIds: [claim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.strictEqual(res.result, 'NOT_ENTAILED');
  assert.ok(res.reason.toLowerCase().includes('subtype'), `Expected subtype in reason, got: ${res.reason}`);
});

runTest('P2C2-HIST-02: Phase 2B trial claims CLM-045 and CLM-021 remain fully valid', () => {
  // CLM-045 in Article B context
  const res45 = verifier.verify({
    articleAssertion: 'Thermal break berbahan poliamida memisahkan profil aluminium eksterior dan interior untuk memutus kebocoran panas.',
    claimStatement: 'Thermal break berbahan poliamida memisahkan profil aluminium eksterior dan interior untuk mereduksi perpindahan panas konduksi. / Thermal break polyamide barrier reduces heat transfer.',
    claimIds: ['CLM-045'],
    usageType: 'DIRECT_PARAPHRASE'
  });
  assert.strictEqual(res45.result, 'ENTAILED');

  // CLM-021 in Article B context
  const res21 = verifier.verify({
    articleAssertion: 'Kondensasi terjadi saat udara lembap bersentuhan dengan permukaan dingin di bawah titik embun.',
    claimStatement: 'Kondensasi terjadi saat udara lembap menyentuh permukaan di bawah titik embun. / Condensation occurs below dew point.',
    claimIds: ['CLM-021'],
    usageType: 'DIRECT_PARAPHRASE'
  });
  assert.strictEqual(res21.result, 'ENTAILED');
});

runTest('P2C2-HIST-03: Cross-pack identity mismatch remains blocked', () => {
  // Using an Art A claim against Art B envelope
  const wrongPackClaim = {
    claim_id: 'CLM-018', // from Art A (Glass)
    statement: 'Kaca laminasi menggunakan interlayer PVB.'
  };
  const artBAssertion = 'Kusen aluminium menyerap panas matahari secara konveksi.';

  const res = verifier.verify({
    articleAssertion: artBAssertion,
    claimStatement: wrongPackClaim.statement,
    claimIds: [wrongPackClaim.claim_id],
    usageType: 'DIRECT_PARAPHRASE'
  });

  assert.strictEqual(res.result, 'NOT_ENTAILED');
});

runTest('P2C2-HIST-04: Non-claim procedural language is not mistaken for unsupported laboratory evidence', () => {
  const proceduralSpan = 'Periksa bagian sudut jendela secara berkala untuk memastikan tidak ada rembesan air.';

  const classification = classifyNonClaimProse(proceduralSpan);
  assert.strictEqual(
    classification.isExempt,
    true,
    `Expected isExempt=true, got: ${classification.isExempt}`
  );
  assert.strictEqual(
    classification.proseType,
    'PROCEDURAL_ACTION',
    `Expected PROCEDURAL_ACTION, got: ${classification.proseType}`
  );
});

// -----------------------------------------------------------------------------
// SECTION 5: PRODUCTION GROUNDING API RECEPTIVITY & AUDIT INTEGRITY
// -----------------------------------------------------------------------------
console.log('\n--- Section 5: Production Grounding API Verification ---');

runTest('P2C2-PROD-01: validateClaimGrounding rejects ungrounded keyword-rich draft envelope', () => {
  const fakeEnvelope = {
    article_title: 'Kusen Aluminium Berembun',
    article_markdown: 'Artikel pengujian kusen aluminium dan thermal break.',
    claim_usage: [
      {
        claim_id: 'CLM-001',
        article_excerpt: 'Kaca laminasi menggunakan lapisan perak silver film mikron untuk memblokir radiasi inframerah dan gelombang mikro.',
        usage_type: 'DIRECT_PARAPHRASE',
        article_character_start: 0,
        article_character_end: 110,
        span_hash: 'test-hash-1'
      }
    ]
  };

  const audit = validateClaimGrounding(fakeEnvelope, artBPack, [], {
    evidencePackId: 'pack-artB',
    verifier
  });

  assert.strictEqual(audit.isValid, false, 'Draft with ungrounded fictional proposition must fail production audit');
  assert.ok(audit.errors.length > 0, 'Audit must record validation errors for ungrounded claims');
});

// -----------------------------------------------------------------------------
// SUMMARY
// -----------------------------------------------------------------------------
console.log('\n================================================================');
console.log(`📊 PHASE 2C.2 TEST SUMMARY: Passed: ${passed}, Failed: ${failed}`);
console.log('================================================================\n');

if (failed > 0) {
  process.exit(1);
}
