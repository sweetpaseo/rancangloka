/**
 * Test Suite: Execution Integrity Governance & Receipt Validation (Hardened)
 * File: scripts/test-execution-integrity-governance.mjs
 *
 * Validates:
 * 1. Non-zero exit code cannot claim VERIFIED
 * 2. Fabricated or invalid server task ID is rejected
 * 3. Future timestamps (>60s skew) are rejected
 * 4. Invalid timestamp format is rejected
 * 5. Non-A2A hosted operation without artifact fingerprints is rejected
 * 6. Live freshness gate rejects stale receipts (>5m)
 * 7. Authentic A2A receipt passes validation cleanly
 */

import { validateExecutionClaim } from '../src/lib/safety/safety-types.ts';

async function runGovernanceTests() {
  console.log('===========================================================');
  console.log(' EXECUTION INTEGRITY GOVERNANCE & RECEIPT VALIDATION SUITE');
  console.log('===========================================================\n');

  let passed = 0;
  let total = 0;

  // Test 1: Non-zero exit code cannot claim VERIFIED
  total++;
  try {
    process.stdout.write('Test 1: Reject VERIFIED claim with non-zero exit code... ');
    const claim = {
      requested_operation: 'a2a_echo_challenge',
      actual_operation: 'message_send_challenge_echo',
      status: 'VERIFIED',
      exit_code: 1,
      environment: 'HOSTED_SUMOPOD_EU',
      timestamp_iso: new Date().toISOString(),
      server_task_id: 'task-2cd0872ac2f34e59',
      context_id: 'ctx-13ac6c18b97248ae'
    };
    const res = validateExecutionClaim(claim);
    if (!res.valid && res.classified_status === 'FAILED' && res.rejection_reason === 'NON_ZERO_EXIT_CODE_1') {
      console.log('PASS');
      console.log(`  - Correctly downgraded claim to FAILED: ${res.rejection_reason}`);
      passed++;
    } else {
      console.log('FAIL: Did not reject non-zero exit code');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 2: Fabricated task ID is rejected (blind spot closed)
  total++;
  try {
    process.stdout.write('Test 2: Reject fabricated or malformed server task ID... ');
    const claim = {
      requested_operation: 'a2a_echo_challenge',
      actual_operation: 'message_send_challenge_echo',
      status: 'VERIFIED',
      exit_code: 0,
      environment: 'HOSTED_SUMOPOD_EU',
      timestamp_iso: new Date().toISOString(),
      server_task_id: 'task-fake-id-123', // Fabricated string!
      context_id: 'ctx-13ac6c18b97248ae'
    };
    const res = validateExecutionClaim(claim);
    if (!res.valid && res.classified_status === 'UNVERIFIED' && res.rejection_reason === 'FABRICATED_OR_INVALID_SERVER_TASK_ID') {
      console.log('PASS');
      console.log(`  - Correctly caught fabricated task ID: ${res.rejection_reason}`);
      passed++;
    } else {
      console.log('FAIL: Allowed fabricated task ID');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 3: Future timestamp is rejected
  total++;
  try {
    process.stdout.write('Test 3: Reject future timestamp (>60s skew)... ');
    const claim = {
      requested_operation: 'a2a_echo_challenge',
      actual_operation: 'message_send_challenge_echo',
      status: 'VERIFIED',
      exit_code: 0,
      environment: 'HOSTED_SUMOPOD_EU',
      timestamp_iso: new Date(Date.now() + 120000).toISOString(), // 2 minutes in future
      server_task_id: 'task-2cd0872ac2f34e59',
      context_id: 'ctx-13ac6c18b97248ae'
    };
    const res = validateExecutionClaim(claim);
    if (!res.valid && res.classified_status === 'FAILED' && res.rejection_reason === 'FUTURE_TIMESTAMP_REJECTED') {
      console.log('PASS');
      console.log(`  - Correctly rejected future timestamp: ${res.rejection_reason}`);
      passed++;
    } else {
      console.log('FAIL: Did not reject future timestamp');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 4: Invalid timestamp format is rejected
  total++;
  try {
    process.stdout.write('Test 4: Reject unparseable timestamp format... ');
    const claim = {
      requested_operation: 'a2a_echo_challenge',
      actual_operation: 'message_send_challenge_echo',
      status: 'VERIFIED',
      exit_code: 0,
      environment: 'HOSTED_SUMOPOD_EU',
      timestamp_iso: 'invalid-date-string',
      server_task_id: 'task-2cd0872ac2f34e59',
      context_id: 'ctx-13ac6c18b97248ae'
    };
    const res = validateExecutionClaim(claim);
    if (!res.valid && res.classified_status === 'FAILED' && res.rejection_reason === 'INVALID_TIMESTAMP_FORMAT') {
      console.log('PASS');
      console.log(`  - Correctly rejected invalid timestamp: ${res.rejection_reason}`);
      passed++;
    } else {
      console.log('FAIL: Did not reject invalid timestamp format');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 5: Non-A2A hosted operation without artifact fingerprints is rejected
  total++;
  try {
    process.stdout.write('Test 5: Reject non-A2A hosted operation lacking artifact fingerprints... ');
    const claim = {
      requested_operation: 'build_article_bundle',
      actual_operation: 'build_article_bundle',
      status: 'VERIFIED',
      exit_code: 0,
      environment: 'HOSTED_SUMOPOD_EU',
      timestamp_iso: new Date().toISOString(),
      artifact_fingerprints: [] // Empty!
    };
    const res = validateExecutionClaim(claim);
    if (!res.valid && res.classified_status === 'UNVERIFIED' && res.rejection_reason === 'HOSTED_OPERATION_LACKS_ARTIFACT_FINGERPRINTS') {
      console.log('PASS');
      console.log(`  - Correctly rejected hosted script lacking artifacts: ${res.rejection_reason}`);
      passed++;
    } else {
      console.log('FAIL: Did not reject hosted script lacking artifacts');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 6: Freshness distinction — Reject stale evidence for live operational dispatch
  total++;
  try {
    process.stdout.write('Test 6: Reject stale evidence when live freshness is required... ');
    const claim = {
      requested_operation: 'a2a_echo_challenge',
      actual_operation: 'message_send_challenge_echo',
      status: 'VERIFIED',
      exit_code: 0,
      environment: 'HOSTED_SUMOPOD_EU',
      timestamp_iso: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
      server_task_id: 'task-2cd0872ac2f34e59',
      context_id: 'ctx-13ac6c18b97248ae'
    };
    const res = validateExecutionClaim(claim, { requireLiveFreshness: true, maxAgeMs: 300000 }); // Max 5m
    if (!res.valid && res.classified_status === 'UNVERIFIED' && res.rejection_reason === 'STALE_FOR_LIVE_DISPATCH') {
      console.log('PASS');
      console.log(`  - Correctly rejected 10m old evidence for live dispatch: ${res.rejection_reason}`);
      passed++;
    } else {
      console.log('FAIL: Did not reject stale live evidence');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 7: Authentic A2A server-backed receipt passes validation
  total++;
  try {
    process.stdout.write('Test 7: Authentic server-backed receipt passes validation... ');
    const validClaim = {
      requested_operation: 'a2a_echo_challenge',
      actual_operation: 'message_send_challenge_echo',
      task_id: 'CHALLENGE-1795794076726-2F6BE20A',
      status: 'VERIFIED',
      exit_code: 0,
      environment: 'HOSTED_SUMOPOD_EU',
      server_task_id: 'task-2cd0872ac2f34e59',
      context_id: 'ctx-13ac6c18b97248ae',
      timestamp_iso: new Date().toISOString(),
      latency_ms: 842
    };
    const res = validateExecutionClaim(validClaim);
    if (res.valid && res.classified_status === 'VERIFIED') {
      console.log('PASS');
      console.log('  - Authentic claim accepted with status VERIFIED.');
      passed++;
    } else {
      console.log('FAIL: Valid claim was rejected');
      console.log(res);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  console.log('\n===========================================================');
  console.log(`GOVERNANCE SUITE SUMMARY: ${passed}/${total} TESTS PASSED`);
  console.log('===========================================================');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runGovernanceTests().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
