/**
 * Shared deterministic fixture for paid-execution authorization tests.
 *
 * Produces an ephemeral Ed25519 key pair, a correctly scoped short-lived grant
 * for the editorial text-only pilot operation, and the provider options needed to
 * validate it. Nothing here touches the production trust anchor, the network, or
 * any credential.
 */
import { generateKeyPairSync, sign } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const OP = 'editorial.v2.text-only-pilot';

export function createTestGrant(options = {}) {
  const topic = options.topic || 'Atap Metal Terasa Panas: Apakah Insulasi Foil Cukup atau Perlu Ventilasi Atap?';
  const focusKeyword = options.focusKeyword ?? 'atap metal panas';
  const model = options.model || undefined;

  const { publicKey, privateKey } = options.privateKey && options.publicKeyPem
    ? { publicKey: null, privateKey: options.privateKey }
    : generateKeyPairSync('ed25519');
  const publicKeyPem = options.publicKeyPem
    || publicKey.export({ type: 'spki', format: 'pem' }).toString();

  const claims = {
    version: 1,
    authorizationId: options.authorizationId || `test_auth_${Math.random().toString(36).slice(2)}`,
    executionId: options.executionId || `test_exec_${Math.random().toString(36).slice(2)}`,
    operation: OP,
    identity: 'deterministic-test-fixture',
    // Must match the effective model the provider will use when the request does
    // not specify one. Callers may override with options.model.
    model: model || 'google/gemini-2.0-flash-001',
    scope: { topic, focusKeyword },
    budgetUsd: options.budgetUsd ?? 0.05,
    maxDispatches: 1,
    issuedAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt: new Date(Date.now() + 60_000).toISOString()
  };
  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const token = `${encoded}.${sign(null, Buffer.from(encoded), privateKey).toString('base64url')}`;

  const replayDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-runtime-grant-replay-'));
  process.env.RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR = replayDir;

  return {
    token,
    publicKeyPem,
    privateKey,
    topic,
    focusKeyword,
    claims,
    replayDir,
    /** Provider options that allow the fixture grant to verify. */
    providerOptions: { authorizationPublicKeyPem: publicKeyPem },
    cleanup() {
      try { fs.rmSync(replayDir, { recursive: true, force: true }); } catch {}
    }
  };
}