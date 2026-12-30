/**
 * Test-only trust anchors for hosted-attestation and Owner-authorization gates.
 *
 * WHY THIS EXISTS
 * ---------------
 * The production gates verify an Ed25519 signature against a public key that the
 * host administrator provisions read-only (never from caller-supplied env). That
 * is correct and must not change. To exercise the text-only runner boundary
 * (T06-T09) locally we need *ephemeral, test-scoped* keys that live in a temp
 * directory owned by the test process.
 *
 * HARD BOUNDARIES
 * ---------------
 * - No production private key is read, used, or written.
 * - No production trust-anchor path is touched.
 * - Nothing here reaches the network or spends money: the adapter is a local
 *   transport stub, not a provider call.
 * - The minted grants are single-use and expire in <= 15 minutes; the replay
 *   directory is a fresh temp directory per invocation.
 *
 * This module is a test harness. A successful run here is NOT evidence of hosted
 * execution and must never be reported as a remote receipt.
 */
import { generateKeyPairSync, sign, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const TEST_ATTESTATION_AUDIENCE = 'rancangloka-hermes-eu';
export const TEST_EDITORIAL_OPERATION = 'editorial.v2.text-only-pilot';
export const TEST_EDITORIAL_MODEL = 'gpt-6-luna';

function mintToken(claims, privateKey) {
  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = sign(null, Buffer.from(encoded), privateKey).toString('base64url');
  return `${encoded}.${signature}`;
}

/**
 * Install ephemeral trust anchors for a single test process.
 * Sets:
 *   HERMES_HOST_ATTESTATION_PUBLIC_KEY
 *   RANCANGLOKA_EDITORIAL_AUTHORIZATION_PUBLIC_KEY
 *   RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR
 */
export function installTestTrustAnchors() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-test-trust-'));

  const host = generateKeyPairSync('ed25519');
  const hostPublicPath = path.join(dir, 'host-attestation-public.pem');
  fs.writeFileSync(hostPublicPath, host.publicKey.export({ type: 'spki', format: 'pem' }).toString(), 'utf8');

  const owner = generateKeyPairSync('ed25519');
  const ownerPublicPath = path.join(dir, 'editorial-authorization-public.pem');
  fs.writeFileSync(ownerPublicPath, owner.publicKey.export({ type: 'spki', format: 'pem' }).toString(), 'utf8');

  // Test-seam anchor: authorizes injection of runtime execution seams that the
  // production CLI never supplies. Absent in production, so seams fail closed.
  const seam = generateKeyPairSync('ed25519');
  const seamPublicPath = path.join(dir, 'test-seam-public.pem');
  fs.writeFileSync(seamPublicPath, seam.publicKey.export({ type: 'spki', format: 'pem' }).toString(), 'utf8');

  const replayDir = fs.mkdtempSync(path.join(dir, 'replay-'));

  process.env.HERMES_HOST_ATTESTATION_PUBLIC_KEY = hostPublicPath;
  process.env.RANCANGLOKA_EDITORIAL_AUTHORIZATION_PUBLIC_KEY = ownerPublicPath;
  process.env.RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR = replayDir;
  process.env.HERMES_TEST_SEAM_AUTHORITY_PUBLIC_KEY = seamPublicPath;

  let counter = 0;

  return {
    dir,
    replayDir,
    hostPublicPath,
    ownerPublicPath,
    seamPublicPath,

    /** Short-lived host attestation signed by the ephemeral host key. */
    mintAttestation(overrides = {}) {
      const now = Date.now();
      const claims = {
        audience: TEST_ATTESTATION_AUDIENCE,
        hostIdentity: 'test-fixture-host',
        testOnly: true,
        issuedAt: new Date(now - 1000).toISOString(),
        expiresAt: new Date(now + 5 * 60_000).toISOString(),
        ...overrides
      };
      return mintToken(claims, host.privateKey);
    },

    /**
     * Short-lived authorization for injected execution seams. Only valid while
     * the ephemeral test anchor is installed in this process.
     */
    mintTestSeamAuthorization(seams, overrides = {}) {
      const now = Date.now();
      const claims = {
        version: 1,
        kind: 'HERMES_TEST_SEAM',
        seams: Array.isArray(seams) ? seams : [seams],
        nonce: randomUUID().replace(/-/g, ''),
        issuedAt: new Date(now - 1000).toISOString(),
        expiresAt: new Date(now + 5 * 60_000).toISOString(),
        testOnly: true,
        ...overrides
      };
      return mintToken(claims, seam.privateKey);
    },

    /** Single-use, correctly scoped Owner grant signed by the ephemeral key. */
    mintPaidGrant({ topic, focusKeyword, budgetUsd = 0.05, overrides = {} }) {
      const now = Date.now();
      counter += 1;
      const suffix = `${counter}_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
      const claims = {
        version: 1,
        authorizationId: `test_auth_${suffix}`,
        executionId: `test_exec_${suffix}`,
        operation: TEST_EDITORIAL_OPERATION,
        identity: 'test-fixture-owner',
        model: TEST_EDITORIAL_MODEL,
        scope: { topic, focusKeyword },
        budgetUsd,
        maxDispatches: 1,
        issuedAt: new Date(now - 1000).toISOString(),
        expiresAt: new Date(now + 5 * 60_000).toISOString(),
        testOnly: true,
        ...overrides
      };
      return {
        token: mintToken(claims, owner.privateKey),
        claims
      };
    },

    /**
     * Deterministic research-executor stub for the runner's injected seam.
     * It reuses the runner's own canonical roofing evidence pack and reports a
     * test-scoped job id. It is a local run, not a retrieval claim.
     */
    createResearchExecutorStub(evidencePack, options = {}) {
      return async () => ({
        jobId: `fixture_research_${options.suffix || randomUUID().replace(/-/g, '').slice(0, 10)}`,
        status: 'COMPLETED',
        isTestFixture: true,
        researchRuntime: {
          execution_type: 'REAL_RUNTIME_EXECUTION',
          runtime_label: 'LOCAL_TEST_SEAM_NOT_HOSTED'
        },
        lifecycleMetrics: {
          authentic_source_count:
            options.authenticSourceCount ??
            (Array.isArray(evidencePack?.claim_inventory) ? evidencePack.claim_inventory.length : 0)
        },
        evidencePack,
        retrievedDocuments: (evidencePack?.claim_inventory || []).map((c) => ({
          source_id: (c.sources && c.sources[0] && c.sources[0].source_id) || c.claim_id,
          url: 'test://local-fixture/' + c.claim_id,
          content_hash: 'test-fixture-only',
          title: c.claim_id
        }))
      });
    },

    cleanup() {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  };
}

/**
 * Provider options for a LOCAL transport stub.
 *
 * The provider is constructed with a non-empty key so the Owner-authorization
 * gate still applies (it is not bypassed). The injected fetchFn answers locally
 * with the supplied text, so no network request and no spend occur.
 */
export function createTestProviderOptions({ text, provider = 'sumopod', apiKey = 'test-transport-placeholder' }) {
  return {
    provider,
    apiKey,
    model: TEST_EDITORIAL_MODEL,
    maxTokens: 512,
    fetchFn: async (_input, init) => {
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
      const content = typeof text === 'function' ? text(body) : text;
      return new Response(
        JSON.stringify({
          choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 }
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
  };
}