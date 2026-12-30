/**
 * Test Suite: Phase 2B Cross-Lingual Semantic Grounding & Regression Set
 * Milestone: PHASE-2B-CROSS-LINGUAL-GROUNDING
 */

import { GOLDEN_REGRESSION_SET } from '../src/lib/editorial/golden-regression-set.ts';
import {
  evaluateBilingualPropositionEntailment,
  extractPropositionComponents,
  extractStructuredNumbers
} from '../src/lib/editorial/bilingual-normalizer.ts';
import {
  classifyNonClaimProse,
  evaluateEditorialInference
} from '../src/lib/editorial/assertion-reconciliation.ts';

console.log('================================================================');
console.log('🧪 TEST: PHASE 2B CROSS-LINGUAL GROUNDING & GOLDEN REGRESSION');
console.log('================================================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failedTests++;
    console.error(`  ❌ FAIL: ${testName} - ${details}`);
  }
}

// -----------------------------------------------------------------------------
// 1. GOLDEN REGRESSION TEST CASES
// -----------------------------------------------------------------------------
console.log('[SECTION 1] Golden Regression Test Cases...');

for (const tc of GOLDEN_REGRESSION_SET) {
  if (tc.claimStatement && !tc.claimStatement.startsWith('N/A')) {
    const res = evaluateBilingualPropositionEntailment(tc.articleExcerpt, tc.claimStatement);
    assert(
      res.result === tc.goldenExpectedVerdict,
      `${tc.id} (${tc.category})`,
      `Expected ${tc.goldenExpectedVerdict}, got ${res.result}. Reason: ${res.reason}`
    );
  }
}

// -----------------------------------------------------------------------------
// 2. HOMOGRAPH DISAMBIGUATION (INDONESIAN "air" vs ENGLISH "air")
// -----------------------------------------------------------------------------
console.log('\n[SECTION 2] Language-Dependent Homograph Disambiguation...');

const idWaterProp = extractPropositionComponents('Kusen basah karena tetesan air yang menumpuk di sambungan.');
assert(
  idWaterProp.concepts.has('CONCEPT_LIQUID_WATER'),
  'Indonesian "air" maps to CONCEPT_LIQUID_WATER',
  'Concepts found: ' + Array.from(idWaterProp.concepts).join(', ')
);
assert(
  !idWaterProp.concepts.has('CONCEPT_ATMOSPHERIC_AIR'),
  'Indonesian "air" DOES NOT map to CONCEPT_ATMOSPHERIC_AIR',
  'Atmospheric air should not be detected for Indonesian liquid water'
);

const idUdaraProp = extractPropositionComponents('Ventilasi silang mengalirkan udara segar ke dalam ruangan.');
assert(
  idUdaraProp.concepts.has('CONCEPT_ATMOSPHERIC_AIR'),
  'Indonesian "udara" maps to CONCEPT_ATMOSPHERIC_AIR',
  'Concepts found: ' + Array.from(idUdaraProp.concepts).join(', ')
);

const enAirProp = extractPropositionComponents('Warm moist air rises towards the ceiling.');
assert(
  enAirProp.concepts.has('CONCEPT_ATMOSPHERIC_AIR'),
  'English "air" maps to CONCEPT_ATMOSPHERIC_AIR',
  'Concepts found: ' + Array.from(enAirProp.concepts).join(', ')
);

// -----------------------------------------------------------------------------
// 3. STRICT NUMERIC CONSISTENCY
// -----------------------------------------------------------------------------
console.log('\n[SECTION 3] Strict Numeric Consistency & Contradiction Guard...');

const numPass = evaluateBilingualPropositionEntailment(
  'Kelembapan 90% meningkatkan konduktivitas termal rockwool sebesar 2%.',
  'Changing humidity from 0% to 90-95% increased thermal conductivity by 2% for rockwool.'
);
assert(numPass.result === 'ENTAILED', 'Matching numbers pass entailment', numPass.reason);

const numFail = evaluateBilingualPropositionEntailment(
  'Kelembapan 90% meningkatkan konduktivitas termal rockwool sebesar 50%.',
  'Changing humidity from 0% to 90-95% increased thermal conductivity by 2% for rockwool.'
);
assert(numFail.result === 'NOT_ENTAILED', 'Contradictory number (50% vs 2%) is rejected', numFail.reason);

// -----------------------------------------------------------------------------
// 4. ASSERTION RECONCILIATION: AST-034 & AST-047
// -----------------------------------------------------------------------------
console.log('\n[SECTION 4] Assertion Reconciliation: AST-034 & AST-047...');

// AST-047 without technical facts should be exempt as procedural action
const ast47 = 'Langkah keempat adalah memperbaiki penyebab yang paling jelas terlebih dahulu.';
const ast47Check = classifyNonClaimProse(ast47);
assert(
  ast47Check.isExempt === true && ast47Check.proseType === 'PROCEDURAL_ACTION',
  'AST-047 is classified as NON_CLAIM_PROSE (procedural action)',
  `Got isExempt=${ast47Check.isExempt}, proseType=${ast47Check.proseType}, reason=${ast47Check.reason}`
);

// Procedural statement WITH technical numbers MUST NOT be exempt!
const astProceduralWithFact = 'Langkah keempat adalah memasang sealant silikon setebal 12mm yang dijamin menurunkan suhu sebesar 8°C.';
const astProceduralWithFactCheck = classifyNonClaimProse(astProceduralWithFact);
assert(
  astProceduralWithFactCheck.isExempt === false,
  'Procedural sequencing with technical facts/numbers is NOT exempt',
  `Got isExempt=${astProceduralWithFactCheck.isExempt}, reason=${astProceduralWithFactCheck.reason}`
);

// AST-034 diagnostic framing
const ast34 = 'Embun, kebocoran hujan, dan rembesan dinding sama-sama menghasilkan air di sekitar kusen, tetapi penanganannya berbeda.';
const mockVerifiedClaims = [
  { claim_id: 'CLM-009', statement: 'Condensation occurs when moist air touches cold surface.' },
  { claim_id: 'CLM-011', statement: 'Dew point is the temperature at which condensation begins.' }
];
const ast34Inference = evaluateEditorialInference(ast34, mockVerifiedClaims);
assert(
  ast34Inference.isEditorialInference === true,
  'AST-034 is classified as EDITORIAL_INFERENCE (diagnostic differential framing)',
  `Got isEditorialInference=${ast34Inference.isEditorialInference}, reason=${ast34Inference.reason}`
);

console.log('\n================================================================');
console.log(`📊 TEST RESULTS: Total=${totalTests}, Passed=${passedTests}, Failed=${failedTests}`);
console.log('================================================================');

if (failedTests > 0) {
  process.exit(1);
}
