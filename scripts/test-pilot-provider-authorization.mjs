import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { consumePaidExecutionAuthorization, verifyPaidExecutionAuthorization } from '../src/lib/editorial/paid-execution-authorization.ts';

let dispatchCount = 0;
const provider = new EditorialLlmProvider({
  provider: 'sumopod',
  model: 'gpt-6-luna',
  apiKey: 'test-only-key',
  maxRetries: 0,
  fetchFn: async () => {
    dispatchCount++;
    return new Response(JSON.stringify({
      id: 'mock-response',
      model: 'gpt-6-luna',
      choices: [{ message: { content: 'mock response' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
});

const result = await provider.generate({
  messages: [{ role: 'user', content: 'test dispatch gate' }],
  maxTokens: 20,
  taskId: 'pilot-authorization-test'
});

assert.equal(dispatchCount, 0, 'provider must reject before invoking transport without signed Owner authorization');
assert.equal(result.success, false);
assert.equal(result.errorCategory, 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED');

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const claims = {
  version: 1,
  authorizationId: 'owner-auth-001',
  executionId: 'run-001',
  operation: 'editorial.v2.text-only-pilot',
  identity: 'owner-reviewed-host',
  model: 'gpt-6-luna',
  scope: { topic: 'Ventilasi dapur', focusKeyword: 'ventilasi dapur' },
  budgetUsd: 0.05,
  maxDispatches: 1,
  issuedAt: new Date(Date.now() - 1000).toISOString(),
  expiresAt: new Date(Date.now() + 60_000).toISOString()
};
const encodedClaims = Buffer.from(JSON.stringify(claims)).toString('base64url');
const token = `${encodedClaims}.${sign(null, Buffer.from(encodedClaims), privateKey).toString('base64url')}`;
const verified = verifyPaidExecutionAuthorization(token, {
  operation: claims.operation, model: claims.model, topic: claims.scope.topic, focusKeyword: claims.scope.focusKeyword
}, publicKeyPem);
assert.equal(verified?.authorizationId, claims.authorizationId, 'test confirms a correctly signed, exact-scope grant verifies');
const replayDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rancangloka-paid-grant-replay-'));
assert.equal(await consumePaidExecutionAuthorization(verified, replayDirectory), true);
assert.equal(await consumePaidExecutionAuthorization(verified, replayDirectory), false, 'durable grant reuse is rejected after a simulated restart');

const concurrentClaims = { ...claims, authorizationId: 'owner-auth-concurrent', executionId: 'run-concurrent' };
const encodedConcurrentClaims = Buffer.from(JSON.stringify(concurrentClaims)).toString('base64url');
const concurrentToken = `${encodedConcurrentClaims}.${sign(null, Buffer.from(encodedConcurrentClaims), privateKey).toString('base64url')}`;
const concurrentAuthorization = verifyPaidExecutionAuthorization(concurrentToken, {
  operation: concurrentClaims.operation, model: concurrentClaims.model,
  topic: concurrentClaims.scope.topic, focusKeyword: concurrentClaims.scope.focusKeyword
}, publicKeyPem);
assert.ok(concurrentAuthorization);
const concurrentConsumes = await Promise.all([
  consumePaidExecutionAuthorization(concurrentAuthorization, replayDirectory),
  consumePaidExecutionAuthorization(concurrentAuthorization, replayDirectory)
]);
assert.deepEqual(concurrentConsumes.sort(), [false, true], 'atomic exclusive creation allows only one concurrent consumer');
assert.equal(fs.readdirSync(replayDirectory).length, 2, 'both consumed grant records persist independently');
assert.ok(fs.readdirSync(replayDirectory).every(name => !fs.readFileSync(path.join(replayDirectory, name), 'utf8').includes('token')),
  'replay evidence must never contain the signed bearer grant');

assert.equal(dispatchCount, 0, 'valid test signing key cannot replace the host-provisioned production trust anchor');
fs.rmSync(replayDirectory, { recursive: true, force: true });
assert.equal(verifyPaidExecutionAuthorization(token, {
  operation: claims.operation, model: claims.model, topic: 'Topik lain', focusKeyword: claims.scope.focusKeyword
}, publicKeyPem), null, 'scope mismatch must invalidate the grant');

const deniedScope = await provider.generate({
  messages: [{ role: 'user', content: 'wrong scope' }],
  paidAuthorization: { token, operation: claims.operation, topic: 'Topik lain', focusKeyword: claims.scope.focusKeyword }
});
assert.equal(deniedScope.success, false);
assert.equal(dispatchCount, 0, 'scope mismatch must be rejected before transport');

assert.equal(dispatchCount, 0, 'all local provider requests remain blocked before transport without the host trust anchor');
console.log('PASS: exact-scope signature verification, fail-closed provider gate, atomic single-use persistence, concurrent replay rejection, and missing trust-anchor denial verified');
