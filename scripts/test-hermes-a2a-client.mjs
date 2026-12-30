/**
 * Test & Verification Suite: Native Hermes A2A Client Integration
 * File: scripts/test-hermes-a2a-client.mjs
 *
 * Validates:
 * 1. Unauthenticated Agent Card Discovery
 * 2. Unauthenticated Request Rejection (NO_TOKEN -> -32050 unauthorized)
 * 3. Invalid Credential Rejection (INVALID_TOKEN -> -32050 unauthorized)
 * 4. Authenticated Tasks/Get (VALID_GRAVY_TOKEN -> -32001 task not found)
 * 5. Dual Transport Parity (Node fetch vs Curl)
 * 6. Safety Invariant: Unauthorized inference blocking
 * 7. Security Invariant: Strict HTTPS enforcement
 */

import { HermesA2AClient } from '../src/lib/a2a/hermes-a2a-client.ts';

async function runTestSuite() {
  console.log('===========================================================');
  console.log(' RANCANGLOKA & HERMES A2A INTEGRATION VERIFICATION');
  console.log('===========================================================\n');

  const peerId = process.env.HERMES_A2A_PEER || 'gravy';
  const client = new HermesA2AClient({ peerId });
  const tokenMeta = client.getTokenMetadata();

  console.log(`[CONFIG] Endpoint: https://hermes-iklme1-9900.eu6.sumopod.my.id/`);
  console.log(`[CONFIG] Peer Profile: ${peerId}`);
  console.log(`[CONFIG] Token Present: ${tokenMeta.present ? 'YES' : 'NO'}`);
  if (tokenMeta.present) {
    console.log(`[CONFIG] Token Source: ${tokenMeta.source}`);
  } else {
      console.log(`[CONFIG] Note: Run 'node scripts/setup-a2a-credential.mjs --peer ${peerId}' to configure token.`);
  }
  console.log('');

  let passed = 0;
  let total = 0;

  // Test 1: Unauthenticated Agent Card Discovery
  total++;
  try {
    process.stdout.write('Test 1: Unauthenticated Agent Card Discovery... ');
    const card = await client.discoverAgentCard();
    if (card.name === 'rancangloka-hermes' && card.supportedInterfaces?.[0]?.protocolBinding === 'JSONRPC') {
      console.log('PASS');
      console.log(`  - Agent Name: ${card.name}`);
      console.log(`  - Version: ${card.version}`);
      console.log(`  - Description: ${card.description}`);
      console.log(`  - Skills registered: ${card.skills?.length || 0}`);
      passed++;
    } else {
      console.log('FAIL: Unexpected card schema');
      console.log(card);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 2: Unauthenticated Request Rejection (NO_TOKEN)
  total++;
  try {
    process.stdout.write('Test 2: Unauthenticated Request Rejection (NO_TOKEN)... ');
    const response = await client.callRpc('tasks/get', { id: 'nonexistent-id' }, { overrideToken: '' });
    if (response.error && response.error.code === -32050) {
      console.log('PASS');
      console.log(`  - Returned JSON-RPC error code: ${response.error.code} (${response.error.message})`);
      passed++;
    } else {
      console.log('FAIL: Expected -32050 unauthorized error');
      console.log(response);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 3: Invalid Credential Rejection (INVALID_TOKEN)
  total++;
  try {
    process.stdout.write('Test 3: Invalid Credential Rejection (INVALID_TOKEN)... ');
    const response = await client.callRpc('tasks/get', { id: 'nonexistent-id' }, { overrideToken: 'dummy-invalid-key-9988' });
    if (response.error && response.error.code === -32050) {
      console.log('PASS');
      console.log(`  - Returned JSON-RPC error code: ${response.error.code} (${response.error.message})`);
      passed++;
    } else {
      console.log('FAIL: Expected -32050 unauthorized error');
      console.log(response);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 4: Authenticated Tasks/Get (Nonexistent Task ID)
  total++;
  if (tokenMeta.present) {
    try {
      process.stdout.write('Test 4: Authenticated Tasks/Get (Valid Token, Nonexistent Task)... ');
      const response = await client.testTaskInspection('nonexistent-audit-task-001');
      if (response.error && response.error.code === -32001) {
        console.log('PASS');
        console.log(`  - Returned expected task-not-found error code: ${response.error.code}`);
        console.log(`  - Message: "${response.error.message}"`);
        console.log(`  - Authenticated A2A handshake: CONFIRMED`);
        passed++;
      } else {
        console.log('FAIL: Unexpected response');
        console.log(response);
      }
    } catch (err) {
      console.log(`FAIL: ${err.message}`);
    }
  } else {
    console.log('Test 4: Authenticated Tasks/Get... SKIPPED (Token not configured yet)');
    console.log(`  -> Owner action required: run node scripts/setup-a2a-credential.mjs --peer ${peerId}`);
  }

  // Test 5: Dual Transport Parity (Curl Transport Test)
  total++;
  try {
    process.stdout.write('Test 5: Dual Transport Parity (Curl Engine)... ');
    const curlResult = await client.callRpcWithCurl('tasks/get', { id: 'nonexistent-id' }, { overrideToken: '' });
    if (curlResult.httpCode === 401 && curlResult.body.error?.code === -32050) {
      console.log('PASS');
      console.log(`  - Curl HTTP Code: ${curlResult.httpCode}`);
      console.log(`  - Curl Body Code: ${curlResult.body.error.code} (${curlResult.body.error.message})`);
      passed++;
    } else {
      console.log('FAIL: Curl transport discrepancy');
      console.log(curlResult);
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 6: Safety Invariant — Block unauthorized inference dispatch
  total++;
  try {
    process.stdout.write('Test 6: Safety Invariant (Block unauthorized inference dispatch)... ');
    let caught = false;
    try {
      await client.callRpc('message/send', { text: 'hello' });
    } catch (safetyErr) {
      if (safetyErr.message.includes('SAFETY_INVARIANT')) {
        caught = true;
      }
    }
    if (caught) {
      console.log('PASS');
      console.log('  - Blocked inference method dispatch without explicit allowInference flag.');
      passed++;
    } else {
      console.log('FAIL: Inference method was not blocked');
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 7: Security Invariant — Reject unencrypted HTTP
  total++;
  try {
    process.stdout.write('Test 7: Security Invariant (Strict HTTPS enforcement)... ');
    let httpRejected = false;
    try {
      new HermesA2AClient({ endpoint: 'http://hermes-iklme1-9900.eu6.sumopod.my.id/' });
    } catch (secErr) {
      if (secErr.message.includes('SECURITY')) {
        httpRejected = true;
      }
    }
    if (httpRejected) {
      console.log('PASS');
      console.log('  - Unencrypted HTTP endpoint rejected at instantiation.');
      passed++;
    } else {
      console.log('FAIL: Unencrypted HTTP was accepted');
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 8: Peer Isolation — opencode must NOT fall back to the gravy secret file
  total++;
  try {
    process.stdout.write('Test 8: Peer Isolation (no cross-peer secret fallback)... ');
    const opencodeClient = new HermesA2AClient({ peerId: 'opencode' });
    const gravyClient = new HermesA2AClient({ peerId: 'gravy' });
    const oMeta = opencodeClient.getTokenMetadata();
    const gMeta = gravyClient.getTokenMetadata();
    // Each peer must resolve its own source; opencode must not report the gravy file.
    const opencodeUsesGravyFile = oMeta.present && /gravy/i.test(String(oMeta.source));
    if (opencodeUsesGravyFile) {
      console.log(`FAIL: opencode resolved the gravy credential (source=${oMeta.source})`);
    } else if (peerId === 'opencode' && !oMeta.present) {
      console.log('FAIL: opencode token not present; cannot assert isolation positively');
    } else {
      console.log('PASS');
      console.log(`  - opencode source: ${oMeta.present ? oMeta.source : 'ABSENT (independent)'}`);
      console.log(`  - gravy source:    ${gMeta.present ? gMeta.source : 'ABSENT'}`);
      passed++;
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  // Test 9: Gravy access preserved (regression guard)
  total++;
  try {
    process.stdout.write('Test 9: Gravy access preserved... ');
    const gravyClient = new HermesA2AClient({ peerId: 'gravy' });
    const gMeta = gravyClient.getTokenMetadata();
    if (!gMeta.present) {
      console.log('FAIL: gravy credential unexpectedly absent');
    } else {
      const response = await gravyClient.testTaskInspection('nonexistent-audit-task-001');
      if (response.error && response.error.code === -32001) {
        console.log('PASS');
        console.log('  - gravy authenticated (expected -32001 task-not-found).');
        passed++;
      } else {
        console.log('FAIL: gravy auth regression');
        console.log(response);
      }
    }
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
  }

  console.log('\n===========================================================');
  console.log(`SUMMARY: ${passed}/${total} TESTS PASSED`);
  console.log('===========================================================');

  if (passed === total || (!tokenMeta.present && passed === total - 1)) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
