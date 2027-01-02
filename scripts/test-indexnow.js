import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  INDEXNOW_KEY,
  INDEXNOW_KEY_LOCATION,
  buildIndexNowPayload,
  notifyIndexNow
} from '../src/lib/seo/indexnow.ts';

// 1. Key file exists in public/ and matches INDEXNOW_KEY
const keyFileText = fs.readFileSync(`public/${INDEXNOW_KEY}.txt`, 'utf8').trim();
assert.equal(keyFileText, INDEXNOW_KEY, 'public key file must match INDEXNOW_KEY');

// 2. Payload normalization and deduplication
const payload = buildIndexNowPayload(['/artikel-satu/', 'artikel-dua', 'artikel-satu', '']);
assert.equal(payload.host, 'rancangloka.com');
assert.equal(payload.key, INDEXNOW_KEY);
assert.equal(payload.keyLocation, INDEXNOW_KEY_LOCATION);
assert.deepEqual(payload.urlList, [
  'https://rancangloka.com/artikel-satu',
  'https://rancangloka.com/artikel-dua'
]);

// 3. Empty list skips fetch
const emptyRes = await notifyIndexNow([], {
  fetchFn: async () => {
    throw new Error('should not call fetch');
  }
});
assert.equal(emptyRes.ok, true);
assert.equal(emptyRes.skipped, true);
assert.equal(emptyRes.submitted, 0);

// 4. Successful fetch submission
let capturedUrl = null;
let capturedBody = null;
const okRes = await notifyIndexNow(['uji-indexnow'], {
  fetchFn: async (url, init) => {
    capturedUrl = url;
    capturedBody = JSON.parse(init.body);
    return new Response('', { status: 202 });
  }
});
assert.equal(okRes.ok, true);
assert.equal(okRes.status, 202);
assert.equal(okRes.submitted, 1);
assert.equal(capturedUrl, 'https://api.indexnow.org/indexnow');
assert.deepEqual(capturedBody.urlList, ['https://rancangloka.com/uji-indexnow']);

// 5. Non-fatal on network error
const errRes = await notifyIndexNow(['uji-error'], {
  fetchFn: async () => {
    throw new Error('network down');
  }
});
assert.equal(errRes.ok, false);
assert.equal(errRes.error, 'network down');

// 6. ctx.waitUntil support
let waited = null;
const ctxRes = await notifyIndexNow(['uji-ctx'], {
  ctx: {
    waitUntil: p => {
      waited = p;
    }
  },
  fetchFn: async () => new Response('', { status: 200 })
});
assert.equal(ctxRes.ok, true);
assert.ok(waited instanceof Promise);
const awaited = await waited;
assert.equal(awaited.status, 200);

console.log('INDEXNOW_TESTS_PASS (6/6)');
