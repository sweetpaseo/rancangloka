import assert from 'node:assert/strict';
import {
  generateVersionedAssetBasename,
  buildVersionedDerivativePaths,
  normalizeVersionToken,
  verifyImageBinaryIntegrity
} from '../src/lib/media/versioned-asset.ts';

console.log('================================================================');
console.log('🧪 TESTING MEDIA ASSET VERSIONING ARCHITECTURE (DIMAS-MEDIA-V1)');
console.log('================================================================\n');

// Test 1: Normalize version token
assert.equal(normalizeVersionToken(2), 'v2');
assert.equal(normalizeVersionToken('v3'), 'v3');
assert.equal(normalizeVersionToken(undefined, 'b326fef65dcdecca'), 'b326fe');
assert.equal(normalizeVersionToken(), 'v1');
console.log('  ✅ PASS: Test 01: Version tokens normalize correctly');

// Test 2: Generate versioned asset basename
const baseV2 = generateVersionedAssetBasename({
  articleId: 10030,
  slotKey: 'inline_1_mortise_cylinder',
  version: 2
});
assert.equal(baseV2, 'art10030_inline_1_mortise_cylinder_v2');
console.log('  ✅ PASS: Test 02: Explicit version basename generated accurately');

// Test 3: Content-addressed shortId basename
const baseHash = generateVersionedAssetBasename({
  articleId: 10030,
  slotKey: 'inline_1_mortise_cylinder',
  contentSha256: 'b326fef65dcdecca'
});
assert.equal(baseHash, 'art10030_inline_1_mortise_cylinder_b326fe');
console.log('  ✅ PASS: Test 03: Content-addressed shortId basename generated accurately');

// Test 4: Build full derivative paths
const paths = buildVersionedDerivativePaths({
  articleId: 10030,
  slotKey: 'inline_1_mortise_cylinder',
  version: 2
});

assert.equal(paths.filename1200w, 'art10030_inline_1_mortise_cylinder_v2_1200w.webp');
assert.equal(paths.filename800w, 'art10030_inline_1_mortise_cylinder_v2_800w.webp');
assert.equal(paths.filename400w, 'art10030_inline_1_mortise_cylinder_v2_400w.webp');
assert.equal(paths.storageKey1200w, 'articles/10030/derivatives/art10030_inline_1_mortise_cylinder_v2_1200w.webp');
assert.equal(paths.publicUrl1200w, '/media/articles/10030/derivatives/art10030_inline_1_mortise_cylinder_v2_1200w.webp');
console.log('  ✅ PASS: Test 04: Full responsive derivative storage keys and public URLs match 1:1');

// Test 5: Verify binary hash integrity
import crypto from 'node:crypto';
const dummyBuf = Buffer.from('test-image-content-v2');
const dummyHash = crypto.createHash('sha256').update(dummyBuf).digest('hex');
const checkMatch = verifyImageBinaryIntegrity(dummyBuf, dummyHash);
assert.equal(checkMatch.matches, true);

const checkMismatch = verifyImageBinaryIntegrity(dummyBuf, '0000000000000000000000000000000000000000000000000000000000000000');
assert.equal(checkMismatch.matches, false);
console.log('  ✅ PASS: Test 05: Binary integrity verification detects matches and mismatches strictly');

console.log('\n================================================================');
console.log('🎉 ALL 5/5 MEDIA ASSET VERSIONING TESTS PASSED!');
console.log('================================================================\n');
