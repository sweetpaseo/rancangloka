/**
 * test-provider-retry-dispatch-bound.mjs
 *
 * PROVES the bounded-dispatch invariant:
 *   A single-use paid grant authorizes EXACTLY ONE potentially billable HTTP
 *   dispatch. Even when the provider is configured with maxRetries > 0, a
 *   granted call must NOT perform more than one transport POST — because each
 *   retry is a fresh billable dispatch that the one grant did not authorize.
 *
 * We inject a test trust anchor via `authorizationPublicKeyPem`, issue a valid
 * scoped grant, and make the transport FAIL on every call to try to force
 * retries. The transport-call counter must equal exactly 1.
 *
 * No real credentials, no network. Dummy keys and mock transport only.
 */
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';

const replayDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rancangloka-retry-bound-'));
process.env.RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR = replayDir;

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();

let authorizationSeq = 0;
function makeGrant() {
  authorizationSeq++;
  const claims = {
    version: 1,
    authorizationId: `owner-retry-${authorizationSeq}`,
    executionId: `run-retry-${authorizationSeq}`,
    operation: 'editorial.v2.text-only-pilot',
    identity: 'owner-reviewed-host',
    model: 'gpt-6-luna',
    scope: { topic: 'Ventilasi dapur', focusKeyword: 'ventilasi dapur' },
    budgetUsd: 0.05,
    maxDispatches: 1,
    issuedAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt: new Date(Date.now() + 60_000).toISOString()
  };
  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const token = `${encoded}.${sign(null, Buffer.from(encoded), privateKey).toString('base64url')}`;
  return {
    token,
    operation: claims.operation,
    topic: claims.scope.topic,
    focusKeyword: claims.scope.focusKeyword
  };
}

let pass = 0;
function ok(name) { pass++; console.log(`PASS  ${name}`); }

// ---------------------------------------------------------------------------
// CASE A: maxRetries = 5, transport always fails 500 -> exactly ONE POST.
// ---------------------------------------------------------------------------
{
  let calls = 0;
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: 'test-only-key',
    maxRetries: 5, // deliberately > 0 to try to trigger retries
    authorizationPublicKeyPem: publicKeyPem,
    fetchFn: async () => {
      calls++;
      return new Response('{"error":"transient"}', { status: 500, headers: { 'content-type': 'application/json' } });
    }
  });
  const grant = makeGrant();
  const result = await provider.generate({
    messages: [{ role: 'user', content: 'retry bound test' }],
    maxTokens: 20,
    taskId: 'retry-bound-A',
    paidAuthorization: grant
  });
  assert.equal(calls, 1, `maxRetries=5 must still issue exactly 1 billable dispatch (got ${calls})`);
  assert.equal(result.success, false);
  ok('A: maxRetries=5 + failing transport => exactly 1 dispatch');
}

// ---------------------------------------------------------------------------
// CASE B: maxRetries = 3, transport throws (network error) -> exactly ONE POST.
// ---------------------------------------------------------------------------
{
  let calls = 0;
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: 'test-only-key',
    maxRetries: 3,
    authorizationPublicKeyPem: publicKeyPem,
    fetchFn: async () => {
      calls++;
      throw new Error('simulated network reset');
    }
  });
  const grant = makeGrant();
  const result = await provider.generate({
    messages: [{ role: 'user', content: 'network throw bound test' }],
    maxTokens: 20,
    taskId: 'retry-bound-B',
    paidAuthorization: grant
  });
  assert.equal(calls, 1, `maxRetries=3 + throwing transport must issue exactly 1 dispatch (got ${calls})`);
  assert.equal(result.success, false);
  ok('B: maxRetries=3 + throwing transport => exactly 1 dispatch');
}

// ---------------------------------------------------------------------------
// CASE C: maxRetries = 5, transport succeeds first try -> exactly ONE POST.
// ---------------------------------------------------------------------------
{
  let calls = 0;
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: 'test-only-key',
    maxRetries: 5,
    authorizationPublicKeyPem: publicKeyPem,
    fetchFn: async () => {
      calls++;
      return new Response(JSON.stringify({
        id: 'ok', model: 'gpt-6-luna',
        choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 5, completion_tokens: 2, total_tokens: 7 }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
  });
  const grant = makeGrant();
  const result = await provider.generate({
    messages: [{ role: 'user', content: 'success bound test' }],
    maxTokens: 20,
    taskId: 'retry-bound-C',
    paidAuthorization: grant
  });
  assert.equal(calls, 1, `successful granted call must be exactly 1 dispatch (got ${calls})`);
  assert.equal(result.success, true);
  ok('C: maxRetries=5 + successful transport => exactly 1 dispatch');
}

// ---------------------------------------------------------------------------
// CASE D: no grant -> zero dispatches regardless of maxRetries.
// ---------------------------------------------------------------------------
{
  let calls = 0;
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: 'test-only-key',
    maxRetries: 5,
    authorizationPublicKeyPem: publicKeyPem,
    fetchFn: async () => { calls++; return new Response('{}', { status: 200 }); }
  });
  const result = await provider.generate({
    messages: [{ role: 'user', content: 'no grant' }],
    maxTokens: 20,
    taskId: 'retry-bound-D'
  });
  assert.equal(calls, 0, 'no grant must yield zero dispatches');
  assert.equal(result.success, false);
  ok('D: no grant + maxRetries=5 => zero dispatches');
}

fs.rmSync(replayDir, { recursive: true, force: true });
console.log(`\nRESULT: ${pass} dispatch-bound cases passed`);
process.exit(0);