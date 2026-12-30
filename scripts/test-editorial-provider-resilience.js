#!/usr/bin/env node
/**
 * RancangLoka Editorial Provider Resilience & Diagnostic Test Suite
 * Milestone: EDITORIAL-PROVIDER-RESILIENCE-1
 *
 * REVISED for the bounded-dispatch authorization contract.
 *
 * ARCHITECTURAL FACT (verified, see note below):
 *   The provider's strict authorization gate means a dispatch is ONLY possible
 *   when a valid Owner grant is present (an apiKey alone, with no grant, fails
 *   closed with AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED; no apiKey fails with
 *   CONFIG_MISSING). Since a single-use grant authorizes exactly ONE billable
 *   dispatch, the retry loop can never perform more than one real external POST.
 *
 *   Therefore:
 *     - "Resilience classification" (which errors are retryable) is validated
 *       as an independent, deterministic property of the provider — not by
 *       forcing multiple real dispatches.
 *     - Every GRANTED dispatch is asserted to perform EXACTLY ONE transport call,
 *       for every error class, because each extra call would be a fresh billable
 *       dispatch requiring a new grant.
 *
 * No real production provider calls. Mock transports only, no network.
 */

import assert from 'node:assert';
import {
  EditorialLlmProvider,
  isRetryableProviderError
} from '../src/lib/editorial/editorial-llm-provider.ts';
import { createTestGrant } from './fixtures/test-paid-authorization-fixture.mjs';

async function runTests() {
  const grantKey = createTestGrant({ topic: 'provider-resilience', focusKeyword: '' });
  const freshGrant = () => createTestGrant({ topic: 'provider-resilience', focusKeyword: '', publicKeyPem: grantKey.publicKeyPem, privateKey: grantKey.privateKey });
  console.log('🧪 Starting Editorial Provider Resilience & Diagnostic Suite (EDITORIAL-PROVIDER-RESILIENCE-1)...\n');

  let passed = 0;
  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(err);
      process.exit(1);
    }
  }

  function grantedProvider(fetchFn, extra = {}) {
    return new EditorialLlmProvider({
      apiKey: 'test-key',
      fetchFn,
      authorizationPublicKeyPem: grantKey.publicKeyPem,
      ...extra
    });
  }
  const grantArg = () => ({
    paidAuthorization: {
      token: freshGrant().token,
      operation: 'editorial.v2.text-only-pilot',
      topic: 'provider-resilience',
      focusKeyword: ''
    }
  });

  // =========================================================================
  // B. AUTHORIZATION CONTRACT: every granted dispatch = exactly ONE POST
  // =========================================================================

  await test('B1. GRANTED + 200 valid => SUCCESS, exactly 1 dispatch', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      return new Response(JSON.stringify({
        id: 'chatcmpl-test-01', model: 'gpt-5.6-luna',
        choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Artikel draf lengkap yang valid.' } }],
        usage: { prompt_tokens: 150, completion_tokens: 50, total_tokens: 200 }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }, { maxRetries: 5 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis artikel' }] });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.content, 'Artikel draf lengkap yang valid.');
    assert.strictEqual(callCount, 1, 'One grant = one billable dispatch');
  });

  await test('B2. GRANTED + 429 => exactly 1 dispatch (no billable retry)', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => { callCount++; return new Response('Rate limit reached', { status: 429 }); }, { maxRetries: 2 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(callCount, 1, 'One grant must authorize exactly one billable dispatch, even on 429');
    assert.strictEqual(res.attempts, 1);
  });

  await test('B3. GRANTED + 502 => exactly 1 dispatch (no billable retry)', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => { callCount++; return new Response('Bad Gateway', { status: 502 }); }, { maxRetries: 2 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_HTTP_ERROR');
    assert.strictEqual(callCount, 1, 'One grant must authorize exactly one billable dispatch, even on 502');
  });

  await test('B4. GRANTED + 500 retry-exhausted => exactly 1 dispatch, fail-closed', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => { callCount++; return new Response('Server Error', { status: 500 }); }, { maxRetries: 2 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_HTTP_ERROR');
    assert.strictEqual(callCount, 1, 'Must NOT burn the budget with retries under one grant');
    assert.strictEqual(res.attempts, 1);
  });

  await test('B5. GRANTED + timeout => exactly 1 dispatch (timeout may already be billed)', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      const abortErr = new Error('The operation was aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }, { maxRetries: 1, timeoutMs: 50 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_TIMEOUT');
    assert.strictEqual(callCount, 1, 'A timeout does not prove the request was unbilled; one grant = one dispatch');
  });

  await test('B6. GRANTED + 200 empty content => PROVIDER_EMPTY_RESPONSE, exactly 1 dispatch', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      return new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: '   \n  \t ' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } });
    }, { maxRetries: 1 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis artikel' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_EMPTY_RESPONSE');
    assert.strictEqual(res.canonicalCategory, 'PROVIDER_EMPTY_RESPONSE');
    assert.strictEqual(res.httpStatus, 200);
    assert.strictEqual(res.content, null);
    assert.strictEqual(callCount, 1, 'One grant = one billable dispatch, even on empty 200');
    assert.strictEqual(res.attempts, 1);
  });

  await test('B7. GRANTED + 200 missing choices => PROVIDER_MISSING_CONTENT, exactly 1 dispatch', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      return new Response(JSON.stringify({ choices: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }, { maxRetries: 1 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis artikel' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_MISSING_CONTENT');
    assert.strictEqual(callCount, 1, 'One grant = one billable dispatch, even on missing choices');
  });

  await test('B8. GRANTED + 200 null content => PROVIDER_MISSING_CONTENT, exactly 1 dispatch', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      return new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: null } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } });
    }, { maxRetries: 0 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_MISSING_CONTENT');
    assert.strictEqual(callCount, 1);
  });

  await test('B9. GRANTED + 401 => PROVIDER_AUTH_ERROR, exactly 1 dispatch (fail fast)', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => { callCount++; return new Response('Invalid API Key', { status: 401 }); }, { maxRetries: 2 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_AUTH_ERROR');
    assert.strictEqual(res.canonicalCategory, 'PROVIDER_AUTH_ERROR');
    assert.strictEqual(callCount, 1);
  });

  await test('B10. GRANTED + context-length => PROVIDER_CONTEXT_LIMIT, exactly 1 dispatch', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      return new Response(JSON.stringify({
        error: { message: "This model's maximum context length is 16385 tokens. However, your messages resulted in 18000 tokens.",
          type: 'invalid_request_error', code: 'context_length_exceeded' }
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }, { maxRetries: 2 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_CONTEXT_LIMIT');
    assert.strictEqual(callCount, 1);
  });

  await test('B11. GRANTED + invalid JSON body => PROVIDER_INVALID_JSON, exactly 1 dispatch', async () => {
    let callCount = 0;
    const provider = grantedProvider(async () => {
      callCount++;
      return new Response('<html>502 Bad Gateway Proxy Error</html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    }, { maxRetries: 1 });
    const res = await provider.generate({ ...grantArg(), messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'PROVIDER_INVALID_JSON');
    assert.strictEqual(callCount, 1);
  });

  // =========================================================================
  // C. FAIL-CLOSED INVARIANTS: no dispatch without a valid grant
  // =========================================================================

  await test('C1. apiKey but NO grant => AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED, zero dispatches', async () => {
    let callCount = 0;
    const provider = new EditorialLlmProvider({ apiKey: 'test-key', maxRetries: 3, fetchFn: async () => { callCount++; return new Response('{}', { status: 200 }); } });
    const res = await provider.generate({ messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED');
    assert.strictEqual(callCount, 0, 'Real apiKey without grant must never dispatch');
  });

  await test('C2. no apiKey => CONFIG_MISSING, zero dispatches', async () => {
    let callCount = 0;
    const provider = new EditorialLlmProvider({ maxRetries: 2, fetchFn: async () => { callCount++; return new Response('{}', { status: 200 }); } });
    const res = await provider.generate({ messages: [{ role: 'user', content: 'Tulis' }] });
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.errorCategory, 'CONFIG_MISSING');
    assert.strictEqual(callCount, 0);
  });

  // =========================================================================
  // D. RESILIENCE CLASSIFICATION (deterministic, dispatch-free)
  // =========================================================================

  await test('D1. isRetryableProviderError classifies transient vs terminal', async () => {
    // Transient classes are documented as retryable; the grant bound simply
    // prevents them from producing a second billable dispatch.
    assert.strictEqual(isRetryableProviderError('PROVIDER_RATE_LIMIT'), true);
    assert.strictEqual(isRetryableProviderError('PROVIDER_HTTP_ERROR'), true);
    assert.strictEqual(isRetryableProviderError('PROVIDER_TIMEOUT'), true);
    assert.strictEqual(isRetryableProviderError('PROVIDER_AUTH_ERROR'), false);
    assert.strictEqual(isRetryableProviderError('PROVIDER_CONTEXT_LIMIT'), false);
  });

  console.log(`\n🎉 All ${passed} tests in Editorial Provider Resilience Suite passed successfully!`);
}

runTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});