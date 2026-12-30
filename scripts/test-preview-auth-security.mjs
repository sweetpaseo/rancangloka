/**
 * Automated Security Regression Suite: Reader Preview Auth Hardening
 * Tests all required security invariants for scoped preview tokens and session protection.
 */
import {
  createAdminSessionToken,
  verifyAdminSession,
  isValidAdminSession,
  createReaderPreviewToken,
  verifyReaderPreviewToken,
  REVOKED_SESSION_IDS
} from '../src/lib/auth.ts';

const TEST_SECRET = 'rancangloka-test-secret-min-32-chars-long-123456';
const mockEnv = {
  RANCANGLOKA_ADMIN_SESSION_SECRET: TEST_SECRET
};

const TARGET_SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
const OTHER_SLUG = 'rumah-tropis-yang-tidak-takut-matahari';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('=== TEST SUITE: Reader Preview Auth & Session Hardening ===\n');

  // Test 1: Valid Reader Preview Token verification on target slug
  console.log('1. Valid Preview Token on Target Slug');
  const validToken = await createReaderPreviewToken(TARGET_SLUG, 12, mockEnv, 3600);
  const verifyRes = await verifyReaderPreviewToken(validToken, TARGET_SLUG, mockEnv);
  assert(verifyRes.valid === true, 'Valid preview token verified successfully');
  assert(verifyRes.payload?.slug === TARGET_SLUG, 'Payload slug matches target article slug');
  assert(verifyRes.payload?.type === 'reader_preview', 'Payload type is strictly "reader_preview"');
  assert(verifyRes.payload?.scope === 'read_only', 'Payload scope is strictly "read_only"');

  // Test 2: Expired Reader Preview Token
  console.log('\n2. Expired Preview Token Rejection');
  const expiredToken = await createReaderPreviewToken(TARGET_SLUG, 12, mockEnv, -100);
  const expiredRes = await verifyReaderPreviewToken(expiredToken, TARGET_SLUG, mockEnv);
  assert(expiredRes.valid === false, 'Expired token is rejected');
  assert(expiredRes.reason === 'preview_token_expired', 'Rejection reason is preview_token_expired');

  // Test 3: Tampered Signature Preview Token
  console.log('\n3. Tampered Signature Rejection');
  const [encPayload, encSig] = validToken.split('.');
  const tamperedSig = encSig.slice(0, -2) + (encSig.endsWith('a') ? 'b' : 'a') + encSig.slice(-1);
  const tamperedToken = `${encPayload}.${tamperedSig}`;
  const tamperedRes = await verifyReaderPreviewToken(tamperedToken, TARGET_SLUG, mockEnv);
  assert(tamperedRes.valid === false, 'Tampered token is rejected');
  assert(tamperedRes.reason === 'signature_mismatch', 'Rejection reason is signature_mismatch');

  // Test 4: Slug Bounding / Slug Mismatch Protection
  console.log('\n4. Cross-Slug Access Rejection (Slug Bounding)');
  const crossSlugRes = await verifyReaderPreviewToken(validToken, OTHER_SLUG, mockEnv);
  assert(crossSlugRes.valid === false, 'Token for slug A cannot be used on slug B');
  assert(crossSlugRes.reason === 'slug_mismatch', 'Rejection reason is slug_mismatch');

  // Test 5: Privilege Escalation Prevention - Preview Token CANNOT be used as Admin Session
  console.log('\n5. Privilege Escalation Prevention (Preview Token -> Admin Session)');
  const adminSessionRes = await verifyAdminSession(validToken, mockEnv);
  assert(adminSessionRes.valid === false, 'Preview token is strictly rejected by verifyAdminSession');
  assert(adminSessionRes.reason === 'preview_token_cannot_be_admin_session', 'Rejection reason is preview_token_cannot_be_admin_session');
  const isValidAdmin = await isValidAdminSession(validToken, mockEnv);
  assert(isValidAdmin === false, 'isValidAdminSession returns false for preview token');

  // Test 6: Revoked Leaked Admin Session ID Rejection
  console.log('\n6. Revoked Leaked Session Invalidation');
  const leakedSid = '92811851a5719635ba01d1ff33a884da025b5cd33522a243';
  assert(REVOKED_SESSION_IDS.has(leakedSid), 'Leaked session ID is in REVOKED_SESSION_IDS blacklist');

  // Synthesize an admin token with the leaked session ID
  const nowSec = Math.floor(Date.now() / 1000);
  const leakedPayload = {
    v: 1,
    sid: leakedSid,
    iat: nowSec,
    exp: nowSec + 3600
  };
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(TEST_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
  function b64Url(str) {
    return Buffer.from(str).toString('base64url');
  }
  const encLeakedPayload = b64Url(JSON.stringify(leakedPayload));
  const leakedSigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(encLeakedPayload));
  const encLeakedSig = Buffer.from(leakedSigBuffer).toString('base64url');
  const leakedToken = `${encLeakedPayload}.${encLeakedSig}`;

  const leakedRes = await verifyAdminSession(leakedToken, mockEnv);
  assert(leakedRes.valid === false, 'Leaked session token is rejected by verifyAdminSession');
  assert(leakedRes.reason === 'revoked_session', 'Rejection reason is revoked_session');
  const isLeakedValid = await isValidAdminSession(leakedToken, mockEnv);
  assert(isLeakedValid === false, 'isValidAdminSession returns false for leaked session ID');

  // Test 7: Normal Admin Session Token Still Works
  console.log('\n7. Normal Admin Session Token Validity');
  const normalAdminToken = await createAdminSessionToken(mockEnv, 3600);
  const normalRes = await verifyAdminSession(normalAdminToken, mockEnv);
  assert(normalRes.valid === true, 'Unrevoked admin session is valid');
  assert(typeof normalRes.payload?.sid === 'string' && normalRes.payload.sid.length > 0, 'Admin session has valid random sid');

  // Test 8: Empty & Malformed Tokens
  console.log('\n8. Malformed and Null Token Rejections');
  assert((await verifyReaderPreviewToken('', TARGET_SLUG, mockEnv)).valid === false, 'Empty string token rejected');
  assert((await verifyReaderPreviewToken(null, TARGET_SLUG, mockEnv)).valid === false, 'Null token rejected');
  assert((await verifyReaderPreviewToken('invalid.token', TARGET_SLUG, mockEnv)).valid === false, 'Invalid format rejected');

  console.log(`\n=== Test Results: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
