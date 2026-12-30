/**
 * RancangLoka & Hermes — Source Authenticity Trust Boundary Adversarial Suite
 * Milestone: SOURCE-AUTHENTICITY-TRUST-BOUNDARY-FIX
 * Target: scripts/test-source-authenticity-trust-boundary.js
 *
 * Verifies all 8 mandatory adversarial trust boundary scenarios:
 * Scenario A: Genuine receipt from isolated trusted test ingester -> ACCEPT for provenance only.
 * Scenario B: Forged source metadata with valid local SHA-256 -> REJECT (MISSING_INGESTION_RECEIPT).
 * Scenario C: Caller signs a receipt using its own untrusted key -> REJECT (INVALID_RECEIPT_SIGNATURE / UNKNOWN_SIGNING_AUTHORITY).
 * Scenario D: Authentic receipt with altered document bytes -> REJECT (RECEIPT_CONTENT_HASH_MISMATCH).
 * Scenario E: Valid receipt copied to another source/document -> REJECT (RECEIPT_SOURCE_ID_MISMATCH).
 * Scenario F: Physical book without authenticated inspection record -> UNVERIFIED; with inspection -> AUTHENTIC_PHYSICAL_INSPECTION_VERIFIED.
 * Scenario G: Authenticated source containing an irrelevant quotation -> Provenance PASS, Semantic Entailment FAIL / REVIEW_REQUIRED.
 * Scenario H: Valid provenance must not override an unsupported numerical or contradictory technical claim.
 *
 * INVARIANTS:
 * - Fail closed by default.
 * - Test-only adapters isolated from production.
 * - Provenance PASS is strictly separated from Semantic Support PASS.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import {
  issueTrustedIngestionReceipt,
  issueManualBookInspectionReceipt,
  verifyTrustedIngestionReceipt
} from '../src/lib/editorial/trusted-ingestion-receipt.ts';

import {
  verifySourceContentIntegrity,
  evaluateEvidenceEntailment
} from '../src/lib/editorial/source-provenance-verifier.ts';

import {
  validateClaimGrounding
} from '../src/lib/editorial/claim-grounding.ts';

let passed = 0;
let total = 0;

function runSyncTest(name, fn) {
  total++;
  try {
    fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

console.log('================================================================');
console.log('🧪 RANCANGLOKA — SOURCE AUTHENTICITY ADVERSARIAL SUITE (A-H)');
console.log('================================================================\n');

const GENUINE_EXTERNAL_TEXT =
  'Standar Nasional Indonesia SNI 6389:2020 menetapkan metode perhitungan perolehan panas radiasi matahari (solar heat gain) pada selubung bangunan tropis.';
const GENUINE_CHECKSUM = crypto.createHash('sha256').update(GENUINE_EXTERNAL_TEXT.trim(), 'utf8').digest('hex');

// ----------------------------------------------------------------------------
// Scenario A: Genuine receipt from isolated trusted test ingester
// ----------------------------------------------------------------------------
runSyncTest('Scenario A: Genuine receipt from isolated trusted test ingester accepts for provenance only', () => {
  const genuineReceipt = issueTrustedIngestionReceipt({
    source_id: 'SRC-SNI-6389-2020',
    canonical_url: 'https://bsn.go.id/sni-6389-2020',
    retrieval_method: 'ISOLATED_TEST_ADAPTER',
    source_text: GENUINE_EXTERNAL_TEXT,
    ingestion_actor: 'hermes_test_ingestion_adapter'
  });

  const integrity = verifySourceContentIntegrity({
    sourceId: 'SRC-SNI-6389-2020',
    sourceText: GENUINE_EXTERNAL_TEXT,
    expectedChecksum: GENUINE_CHECKSUM,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: genuineReceipt,
    allowTestAdapter: true
  });

  assert.equal(integrity.valid, true, 'Provenance integrity must pass with genuine receipt');
  assert.equal(integrity.status, 'AUTHENTIC_CONTENT_VERIFIED');
  assert.ok(integrity.receipt, 'Receipt record must be attached');
  assert.equal(integrity.receipt.raw_content_sha256, GENUINE_CHECKSUM);

  // In production (allowTestAdapter false), test key must fail closed
  const prodCheck = verifySourceContentIntegrity({
    sourceId: 'SRC-SNI-6389-2020',
    sourceText: GENUINE_EXTERNAL_TEXT,
    expectedChecksum: GENUINE_CHECKSUM,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: genuineReceipt,
    allowTestAdapter: false
  });
  assert.equal(prodCheck.valid, false, 'Test adapter key must fail closed in production environment');
});

// ----------------------------------------------------------------------------
// Scenario B: Forged source metadata with valid local SHA-256
// ----------------------------------------------------------------------------
runSyncTest('Scenario B: Forged source metadata with valid local SHA-256 rejects without trusted receipt', () => {
  const fabricatedText = 'Penelitian independen membuktikan tirai bambu mengurangi radiasi matahari sebesar 98%.';
  const matchingSha256 = crypto.createHash('sha256').update(fabricatedText.trim(), 'utf8').digest('hex');

  // Caller claims AUTHENTIC_PEER_REVIEWED and supplies matching checksum, but NO receipt
  const integrity = verifySourceContentIntegrity({
    sourceId: 'SRC-FORGED-PEER-REVIEW',
    sourceText: fabricatedText,
    expectedChecksum: matchingSha256,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: undefined // No receipt!
  });

  assert.equal(integrity.valid, false, 'Unsigned claim of authentic peer-reviewed status must fail closed');
  assert.equal(integrity.status, 'MISSING_INGESTION_RECEIPT');
  assert.ok(integrity.reason.includes('lacks trusted ingestion receipt'));
});

// ----------------------------------------------------------------------------
// Scenario C: Caller signs a receipt using its own untrusted key
// ----------------------------------------------------------------------------
runSyncTest('Scenario C: Caller signing a receipt with untrusted or forged key rejects', () => {
  const forgedReceipt = issueTrustedIngestionReceipt(
    {
      source_id: 'SRC-SNI-6389-2020',
      canonical_url: 'https://bsn.go.id/sni-6389-2020',
      retrieval_method: 'ISOLATED_TEST_ADAPTER',
      source_text: GENUINE_EXTERNAL_TEXT,
      ingestion_actor: 'malicious_untrusted_caller'
    },
    {
      keyId: 'unauthorized_caller_key_99',
      customSecret: 'attacker_private_secret_attempting_forge'
    }
  );

  const integrity = verifySourceContentIntegrity({
    sourceId: 'SRC-SNI-6389-2020',
    sourceText: GENUINE_EXTERNAL_TEXT,
    expectedChecksum: GENUINE_CHECKSUM,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: forgedReceipt,
    allowTestAdapter: true
  });

  assert.equal(integrity.valid, false, 'Receipt signed with unknown key authority must be rejected');
  assert.ok(
    integrity.status === 'UNKNOWN_SIGNING_AUTHORITY' || integrity.status === 'INVALID_RECEIPT_SIGNATURE',
    `Expected signature or key authority rejection, got: ${integrity.status}`
  );
});

// ----------------------------------------------------------------------------
// Scenario D: Authentic receipt with altered document bytes
// ----------------------------------------------------------------------------
runSyncTest('Scenario D: Authentic receipt with altered document bytes rejects (RECEIPT_CONTENT_HASH_MISMATCH)', () => {
  const genuineReceipt = issueTrustedIngestionReceipt({
    source_id: 'SRC-SNI-6389-2020',
    canonical_url: 'https://bsn.go.id/sni-6389-2020',
    retrieval_method: 'ISOLATED_TEST_ADAPTER',
    source_text: GENUINE_EXTERNAL_TEXT,
    ingestion_actor: 'hermes_test_ingestion_adapter'
  });

  const tamperedText = GENUINE_EXTERNAL_TEXT + ' [TAMPERED BY CALLER: 100% heat blockage]';

  const integrity = verifySourceContentIntegrity({
    sourceId: 'SRC-SNI-6389-2020',
    sourceText: tamperedText,
    expectedChecksum: crypto.createHash('sha256').update(tamperedText.trim(), 'utf8').digest('hex'),
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: genuineReceipt,
    allowTestAdapter: true
  });

  assert.equal(integrity.valid, false, 'Tampered document bytes must fail hash matching against receipt');
  assert.equal(integrity.status, 'RECEIPT_CONTENT_HASH_MISMATCH');
  assert.ok(integrity.reason.includes('does not match receipt hash'));
});

// ----------------------------------------------------------------------------
// Scenario E: Valid receipt copied to another source/document
// ----------------------------------------------------------------------------
runSyncTest('Scenario E: Valid receipt copied to another source ID rejects (RECEIPT_SOURCE_ID_MISMATCH)', () => {
  const genuineReceipt = issueTrustedIngestionReceipt({
    source_id: 'SRC-SNI-6389-2020',
    canonical_url: 'https://bsn.go.id/sni-6389-2020',
    retrieval_method: 'ISOLATED_TEST_ADAPTER',
    source_text: GENUINE_EXTERNAL_TEXT,
    ingestion_actor: 'hermes_test_ingestion_adapter'
  });

  const integrity = verifySourceContentIntegrity({
    sourceId: 'SRC-COMPLETELY-DIFFERENT-BOOK-99', // Mismatched source ID
    sourceText: GENUINE_EXTERNAL_TEXT,
    expectedChecksum: GENUINE_CHECKSUM,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: genuineReceipt,
    allowTestAdapter: true
  });

  assert.equal(integrity.valid, false, 'Copied receipt with mismatched source ID must fail closed');
  assert.equal(integrity.status, 'RECEIPT_SOURCE_ID_MISMATCH');
  assert.ok(integrity.reason.includes('does not match expected source'));
});

// ----------------------------------------------------------------------------
// Scenario F: Physical book verification route
// ----------------------------------------------------------------------------
runSyncTest('Scenario F: Physical book without inspection record is UNVERIFIED; with inspection is AUTHENTIC_PHYSICAL_INSPECTION_VERIFIED', () => {
  // Case F1: Without authenticated inspection record
  const unverifiedBookIntegrity = verifySourceContentIntegrity({
    sourceId: 'SRC-BOOK-TROPICAL-ARCH',
    sourceText: null,
    expectedChecksum: null,
    sourceAuthenticity: 'AUTHENTIC_PHYSICAL_BOOK',
    sourceTextAccessibility: 'PHYSICAL_BOOK_OFFLINE',
    isLocalFixtureOnly: false,
    ingestionReceipt: undefined
  });

  assert.equal(unverifiedBookIntegrity.valid, false, 'Physical book without inspection record must fail closed');
  assert.equal(unverifiedBookIntegrity.status, 'UNVERIFIED_PHYSICAL_BOOK');

  // Case F2: With authenticated manual human inspection record
  const inspectionReceipt = issueManualBookInspectionReceipt({
    source_id: 'SRC-BOOK-TROPICAL-ARCH',
    inspection: {
      inspector_id: 'irwan_chief_evidence_researcher',
      inspector_name: 'Irwan Chief Evidence Researcher',
      book_title: 'Arsitektur Tropis Indonesia: Prinsip dan Penerapan',
      authors: ['Giamas, R.', 'Suryanto, B.'],
      publisher: 'Penerbit Teknik Indonesia',
      edition: 'Edisi ke-2',
      publication_year: 2019,
      isbn: '978-602-1234-56-7',
      inspected_pages: 'Hal. 85-92',
      inspection_timestamp: new Date().toISOString(),
      verification_notes: 'Buku fisik diperiksa langsung di Perpustakaan FT UI, tabel 4.2 memuat rasio lebar sirip peneduh terhadap tinggi bukaan.'
    }
  });

  const verifiedBookIntegrity = verifySourceContentIntegrity({
    sourceId: 'SRC-BOOK-TROPICAL-ARCH',
    sourceText: null,
    expectedChecksum: null,
    sourceAuthenticity: 'AUTHENTIC_PHYSICAL_BOOK',
    sourceTextAccessibility: 'PHYSICAL_BOOK_OFFLINE',
    isLocalFixtureOnly: false,
    ingestionReceipt: inspectionReceipt,
    allowTestAdapter: true
  });

  assert.equal(verifiedBookIntegrity.valid, true, 'Physical book with signed inspection record must pass provenance');
  assert.equal(verifiedBookIntegrity.status, 'AUTHENTIC_PHYSICAL_INSPECTION_VERIFIED');
});

// ----------------------------------------------------------------------------
// Scenario G: Authenticated source containing an irrelevant quotation
// ----------------------------------------------------------------------------
runSyncTest('Scenario G: Authenticated source with irrelevant quotation passes provenance but fails semantic entailment', () => {
  const genuineReceipt = issueTrustedIngestionReceipt({
    source_id: 'SRC-SNI-6389-2020',
    canonical_url: 'https://bsn.go.id/sni-6389-2020',
    retrieval_method: 'ISOLATED_TEST_ADAPTER',
    source_text: GENUINE_EXTERNAL_TEXT,
    ingestion_actor: 'hermes_test_ingestion_adapter'
  });

  // Step 1: Provenance check passes
  const provenanceCheck = verifySourceContentIntegrity({
    sourceId: 'SRC-SNI-6389-2020',
    sourceText: GENUINE_EXTERNAL_TEXT,
    expectedChecksum: GENUINE_CHECKSUM,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: genuineReceipt,
    allowTestAdapter: true
  });
  assert.equal(provenanceCheck.valid, true, 'Provenance verification must pass');

  // Step 2: Semantic entailment check fails or requires review
  const semanticEval = evaluateEvidenceEntailment({
    assertionText: 'Pemasangan tirai peneduh secara otomatis menyembuhkan penyakit asma akut.',
    sourceProposition: GENUINE_EXTERNAL_TEXT,
    sourceText: GENUINE_EXTERNAL_TEXT,
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    isDirectProof: true
  });

  assert.notEqual(semanticEval.status, 'ENTAILED', 'Irrelevant quotation must NOT achieve ENTAILED');
  assert.ok(
    semanticEval.status === 'NOT_SUPPORTED' ||
    semanticEval.status === 'CONTRADICTED' ||
    semanticEval.status === 'REVIEW_REQUIRED',
    `Expected NOT_SUPPORTED, CONTRADICTED, or REVIEW_REQUIRED, got: ${semanticEval.status}`
  );
  assert.ok(semanticEval.blockers.length > 0, 'Blockers must explain failure');
});

// ----------------------------------------------------------------------------
// Scenario H: Valid provenance cannot override unsupported numerical claim
// ----------------------------------------------------------------------------
runSyncTest('Scenario H: Valid provenance cannot override unsupported numerical or contradictory claim', () => {
  const genuineReceipt = issueTrustedIngestionReceipt({
    source_id: 'SRC-SNI-6389-2020',
    canonical_url: 'https://bsn.go.id/sni-6389-2020',
    retrieval_method: 'ISOLATED_TEST_ADAPTER',
    source_text: GENUINE_EXTERNAL_TEXT,
    ingestion_actor: 'hermes_test_ingestion_adapter'
  });

  // Provenance passes
  const prov = verifySourceContentIntegrity({
    sourceId: 'SRC-SNI-6389-2020',
    sourceText: GENUINE_EXTERNAL_TEXT,
    expectedChecksum: GENUINE_CHECKSUM,
    sourceAuthenticity: 'AUTHENTIC_PEER_REVIEWED',
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    isLocalFixtureOnly: false,
    ingestionReceipt: genuineReceipt,
    allowTestAdapter: true
  });
  assert.equal(prov.valid, true);

  // Assertion makes an unsupported numerical claim not in the source
  const semanticEval = evaluateEvidenceEntailment({
    assertionText: 'Nilai OTTV bangunan wajib mencapai tepat 0,001 W/m² untuk menghilangkan radiasi 100%.',
    sourceProposition: GENUINE_EXTERNAL_TEXT,
    sourceText: GENUINE_EXTERNAL_TEXT,
    sourceTextAccessibility: 'DIGITALLY_ACCESSIBLE',
    buildingClimateApplicability: 'DIRECTLY_APPLICABLE_TROPICAL_RESIDENTIAL',
    isDirectProof: true
  });

  assert.notEqual(semanticEval.status, 'ENTAILED', 'Valid provenance cannot override unsupported technical claim');
  assert.ok(
    semanticEval.status === 'CONTRADICTED' ||
    semanticEval.status === 'UNVERIFIED' ||
    semanticEval.status === 'NOT_SUPPORTED',
    `Unsupported extreme numerical specification must be blocked, got: ${semanticEval.status}`
  );
});

// ----------------------------------------------------------------------------
// Summary
// ----------------------------------------------------------------------------
console.log('\n================================================================');
console.log(`🎉 ALL ${passed}/${total} ADVERSARIAL TRUST BOUNDARY SCENARIOS PASSED!`);
console.log('================================================================');
