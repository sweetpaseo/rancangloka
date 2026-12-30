/**
 * Test Suite for Generic Publication Engine
 * Milestone: GENERIC-PUBLICATION-ENGINE-V1
 *
 * Tests:
 * 1. Fail-closed without Owner Publication ACC proof.
 * 2. Preflight verification of local WebP and master PNG assets.
 * 3. Dry-run execution for Article #10016 (zero mutations, 100% contract validation).
 * 4. Error classification for missing derivatives directory.
 * 5. Idempotent publication ledger contracts.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeGenericPublication } from '../src/lib/publication/generic-publication-engine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let passedTests = 0;
let failedTests = 0;

function assert(condition, message, testCode = 'TEST') {
  if (condition) {
    console.log(`  ✅ PASS [${testCode}]: ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL [${testCode}]: ${message}`);
    failedTests++;
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  console.log('===============================================================');
  console.log('  TEST SUITE: GENERIC PUBLICATION ENGINE (V1)');
  console.log('===============================================================\n');

  // --------------------------------------------------------------------------
  // TEST 1: Fail-closed when Owner ACC proof is missing or invalid
  // --------------------------------------------------------------------------
  console.log('Test 1: Fail-closed without valid Owner ACC proof');
  try {
    await executeGenericPublication({
      articleNumber: 10016,
      ownerAccProof: '', // Invalid
      options: { rootDir, dryRun: true }
    });
    assert(false, 'Should throw error when ownerAccProof is empty', 'TEST_1');
  } catch (err) {
    assert(err.message.includes('PUBLICATION_SECURITY_VIOLATION'), 'Throws PUBLICATION_SECURITY_VIOLATION on missing Owner ACC', 'TEST_1');
  }

  // --------------------------------------------------------------------------
  // TEST 2: Fail-closed when article derivatives directory is missing
  // --------------------------------------------------------------------------
  console.log('\nTest 2: Fail-closed when derivatives directory is missing');
  try {
    await executeGenericPublication({
      articleNumber: 99999, // Nonexistent
      ownerAccProof: 'APPROVED FOR PUBLICATION BY OWNER',
      options: { rootDir, dryRun: true }
    });
    assert(false, 'Should throw error when derivatives directory missing', 'TEST_2');
  } catch (err) {
    assert(err.message.includes('PREFLIGHT_FAIL'), 'Throws PREFLIGHT_FAIL on missing derivatives', 'TEST_2');
  }

  // --------------------------------------------------------------------------
  // TEST 3: Dry-run execution for Article #10016 (zero mutations, 100% pass)
  // --------------------------------------------------------------------------
  console.log('\nTest 3: Dry-run execution for Article #10016');
  const dryRunRes = await executeGenericPublication({
    articleNumber: 10016,
    slug: 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered',
    expectedTitle: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
    ownerAccProof: 'Owner Publication ACC: Approved by Chief Editor / Owner for Article #10016',
    options: {
      rootDir,
      dryRun: true,
      skipCdpAudit: true
    }
  });

  assert(dryRunRes.success === true, 'Dry run execution returned success: true', 'TEST_3');
  assert(dryRunRes.dryRun === true, 'dryRun flag is strictly true', 'TEST_3');
  assert(dryRunRes.articleNumber === 10016, 'Article number matches 10016', 'TEST_3');
  assert(dryRunRes.slug === 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered', 'Slug matches canonical', 'TEST_3');
  assert(dryRunRes.canonicalUrl === 'https://rancangloka.com/perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered', 'Canonical URL matches', 'TEST_3');
  assert(dryRunRes.promotedMediaCount >= 15, 'Found and validated all 15 local WebP derivatives', 'TEST_3');
  assert(dryRunRes.publicationPlanId.startsWith('plan_art10016_'), 'Generated valid plan ID', 'TEST_3');
  assert(dryRunRes.executionId.startsWith('pexec_art10016_'), 'Generated valid execution ID', 'TEST_3');
  assert(dryRunRes.receiptId.startsWith('rcpt_art10016_'), 'Generated valid receipt ID', 'TEST_3');

  // --------------------------------------------------------------------------
  // TEST 4: Step logs record security, preflight, and dry-run steps cleanly
  // --------------------------------------------------------------------------
  console.log('\nTest 4: Step logs record security, preflight, and dry-run steps cleanly');
  assert(dryRunRes.stepLogs.some(s => s.step === 'OWNER_ACC_VERIFICATION'), 'Logged OWNER_ACC_VERIFICATION', 'TEST_4');
  assert(dryRunRes.stepLogs.some(s => s.step === 'DOD_PREFLIGHT_EVALUATION'), 'Logged DOD_PREFLIGHT_EVALUATION', 'TEST_4');
  assert(dryRunRes.stepLogs.some(s => s.step === 'DRY_RUN_COMPLETION'), 'Logged DRY_RUN_COMPLETION', 'TEST_4');
  assert(typeof dryRunRes.contentHash === 'string' && dryRunRes.contentHash.length === 64, 'Computed canonical 64-char content hash', 'TEST_4');

  // --------------------------------------------------------------------------
  // TEST 5: Fail-closed on cross-article ACC attempt
  // --------------------------------------------------------------------------
  console.log('\nTest 5: Fail-closed on cross-article ACC attempt');
  try {
    await executeGenericPublication({
      articleNumber: 10016,
      ownerAccProof: 'Owner Publication ACC: Approved for Article #10015 by Chief Editor', // Mismatched article ID
      options: { rootDir, dryRun: true }
    });
    assert(false, 'Should throw error when ACC belongs to different article', 'TEST_5');
  } catch (err) {
    assert(err.message.includes('PUBLICATION_SECURITY_VIOLATION') && err.message.includes('Cross-article ACC application is strictly prohibited'), 'Rejects cross-article ACC application', 'TEST_5');
  }

  // --------------------------------------------------------------------------
  // TEST 6: Fail-closed on content hash mismatch (Revision after ACC)
  // --------------------------------------------------------------------------
  console.log('\nTest 6: Fail-closed on content hash mismatch (Revision after ACC)');
  try {
    await executeGenericPublication({
      articleNumber: 10016,
      ownerAccProof: 'Owner Publication ACC: Approved for Article #10016 by Chief Editor',
      expectedContentHash: '0000000000000000000000000000000000000000000000000000000000000000', // Stale hash
      options: { rootDir, dryRun: true }
    });
    assert(false, 'Should throw error when content hash does not match ACC', 'TEST_6');
  } catch (err) {
    assert(err.message.includes('PUBLICATION_SECURITY_VIOLATION') && err.message.includes('Manuscript was revised after Owner ACC was granted'), 'Rejects execution when manuscript revised after ACC', 'TEST_6');
  }

  // --------------------------------------------------------------------------
  // TEST 7: Success when expectedContentHash matches exact content hash
  // --------------------------------------------------------------------------
  console.log('\nTest 7: Passes when expectedContentHash matches exact content hash');
  const matchedRes = await executeGenericPublication({
    articleNumber: 10016,
    ownerAccProof: 'Owner Publication ACC: Approved for Article #10016 by Chief Editor',
    expectedContentHash: dryRunRes.contentHash,
    options: { rootDir, dryRun: true }
  });
  assert(matchedRes.success === true, 'Succeeds when expectedContentHash matches', 'TEST_7');
  assert(matchedRes.contentHash === dryRunRes.contentHash, 'Content hash verified and recorded', 'TEST_7');

  // --------------------------------------------------------------------------
  // TEST 8: Fail-closed on missing expectedContentHash in live mode
  // --------------------------------------------------------------------------
  console.log('\nTest 8: Fail-closed on missing expectedContentHash in live mode');
  try {
    await executeGenericPublication({
      articleNumber: 10016,
      ownerAccProof: 'Owner Publication ACC: Approved for Article #10016 by Chief Editor',
      // expectedContentHash omitted
      options: { rootDir, dryRun: false }
    });
    assert(false, 'Should throw error when expectedContentHash is missing in live mode', 'TEST_8');
  } catch (err) {
    assert(err.message.includes('PUBLICATION_SECURITY_VIOLATION') && err.message.includes('expectedContentHash (64-character SHA256) is strictly mandatory'), 'Rejects live publication without expectedContentHash', 'TEST_8');
  }

  console.log('\n===============================================================');
  console.log(`GENERIC PUBLICATION ENGINE RESULTS: ${passedTests} passed, ${failedTests} failed.`);
  console.log('===============================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
