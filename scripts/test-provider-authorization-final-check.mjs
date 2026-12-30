/**
 * test-provider-authorization-final-check.mjs
 *
 * Focused final check for the single-dispatch authorization contract.
 * Six invariants:
 *
 *  1. One grant => at most ONE potentially billable external dispatch.
 *  2. Every real transport requires authorization, regardless of apiKey.
 *  3. No retry bypass through alternate provider config (e.g. env maxRetries).
 *  4. No implicit aggregate-budget bypass (estimate > budgetUsd denied, 0 dispatch).
 *  5. Injected mock transport is used exclusively — no real network access.
 *  6. Pilot remains maxRetries: 0 (asserted from the runner source).
 *
 * Mock transports only. No real network, no credentials.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { createTestGrant } from './fixtures/test-paid-authorization-fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..');

const replayDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-final-'));
process.env.RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR = replayDir;

const key = createTestGrant({ topic: 'final-check', focusKeyword: '' });
const fresh = (budgetUsd) => createTestGrant({ topic: 'final-check', focusKeyword: '', publicKeyPem: key.publicKeyPem, privateKey: key.privateKey, budgetUsd });
const grantFor = (budgetUsd) => ({
  token: fresh(budgetUsd).token,
  operation: 'editorial.v2.text-only-pilot',
  topic: 'final-check',
  focusKeyword: ''
});

let pass = 0;
function ok(n) { pass++; console.log(`PASS  ${n}`); }

// 1 + 3: one grant, env-inflated maxRetries, transport fails -> exactly 1 dispatch.
{
  process.env.EDITORIAL_LLM_MAX_RETRIES = '9'; // attempt env-based retry inflation
  let calls = 0;
  const provider = new EditorialLlmProvider({
    apiKey: 'k', authorizationPublicKeyPem: key.publicKeyPem,
    fetchFn: async () => { calls++; return new Response('x', { status: 500 }); }
  }); // no explicit maxRetries -> uses env
  await provider.generate({ messages: [{ role: 'user', content: 'x' }], paidAuthorization: grantFor(0.05) });
  assert.equal(calls, 1, `env maxRetries=9 must not produce extra dispatches (got ${calls})`);
  delete process.env.EDITORIAL_LLM_MAX_RETRIES;
  ok('1+3: grant + env maxRetries=9 => exactly 1 dispatch (no config bypass)');
}

// 2: apiKey present, no grant -> zero dispatch, fail closed.
{
  let calls = 0;
  const provider = new EditorialLlmProvider({ apiKey: 'k', fetchFn: async () => { calls++; return new Response('{}', { status: 200 }); } });
  const r = await provider.generate({ messages: [{ role: 'user', content: 'x' }] });
  assert.equal(r.success, false);
  assert.equal(r.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED');
  assert.equal(calls, 0);
  ok('2: apiKey without grant => fail closed, 0 dispatch');
}

// 4: budgetUsd too small for estimate -> denied before dispatch.
{
  let calls = 0;
  const provider = new EditorialLlmProvider({
    apiKey: 'k', authorizationPublicKeyPem: key.publicKeyPem,
    fetchFn: async () => { calls++; return new Response('{}', { status: 200 }); }
  });
  // a huge prompt with a tiny budget
  const big = 'x'.repeat(20000);
  const r = await provider.generate({ messages: [{ role: 'user', content: big }], paidAuthorization: grantFor(0.000001) });
  assert.equal(r.success, false);
  assert.equal(calls, 0, 'estimate exceeding budgetUsd must deny before dispatch');
  ok('4: estimate > budgetUsd => denied, 0 dispatch (no implicit budget bypass)');
}

// 5: injected mock is used exclusively; globalThis.fetch must NOT be called.
{
  let mockCalls = 0;
  const realFetch = globalThis.fetch;
  let realCalls = 0;
  globalThis.fetch = (...a) => { realCalls++; return realFetch(...a); };
  try {
    const provider = new EditorialLlmProvider({
      apiKey: 'k', authorizationPublicKeyPem: key.publicKeyPem,
      fetchFn: async () => {
        mockCalls++;
        return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'ok' } }] }),
          { status: 200, headers: { 'content-type': 'application/json' } });
      }
    });
    const r = await provider.generate({ messages: [{ role: 'user', content: 'x' }], paidAuthorization: grantFor(0.05) });
    assert.equal(r.success, true);
    assert.equal(mockCalls, 1);
    assert.equal(realCalls, 0, 'injected mock transport must not touch real global fetch');
  } finally {
    globalThis.fetch = realFetch;
  }
  ok('5: injected mock used exclusively, real network NOT accessed');
}

// 6: pilot remains maxRetries: 0 (read runner source).
{
  const src = fs.readFileSync(path.join(PROJECT_ROOT, 'scripts', 'hermes-eu-autonomous-runner.mjs'), 'utf8');
  const m = src.match(/maxRetries\s*:\s*(\d+)/g) || [];
  assert.ok(m.length > 0, 'runner must declare maxRetries');
  assert.ok(m.every(s => /0$/.test(s.trim())), `runner maxRetries must be 0 (found ${m.join(', ')})`);
  ok(`6: pilot runner maxRetries: 0 (${m.join(', ')})`);
}

fs.rmSync(replayDir, { recursive: true, force: true });
console.log(`\nRESULT: ${pass} final-check invariants passed`);
process.exit(0);