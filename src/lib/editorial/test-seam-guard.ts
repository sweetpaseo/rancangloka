/**
 * Test-Seam Guard — fail-closed authorization for injected execution seams.
 * File: src/lib/editorial/test-seam-guard.ts
 *
 * Why this exists
 * ---------------
 * The runner exposes runtime-only seams (injected LLM transport, provider
 * instance, research executor) so deterministic suites can exercise the real
 * orchestration without network calls or spend. Those seams must never become a
 * way to substitute production execution: the CLI supplies no runtimeOptions,
 * and a caller that *does* inject them must prove it is a test-scoped run.
 *
 * How it fails closed
 * -------------------
 * The authorization is an Ed25519 token verified against a trust anchor that
 * lives on Owner-controlled persistent storage. In production that anchor is
 * absent, so `readFileSync` throws and every injected seam is rejected. Tests
 * install an ephemeral anchor in a temp directory (see
 * scripts/fixtures/test-host-attestation.mjs). This mirrors the hosted
 * attestation gate rather than adding a new trust surface.
 *
 * Invariants
 * ----------
 * - No seam lifted without a valid, unexpired, seam-scoped token.
 * - Tokens are short-lived (<= 15 minutes) and cannot be reused across seams.
 * - No network, no spend, no fallback to caller-supplied keys.
 */
import { createPublicKey, verify as verifySignature } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const TEST_SEAM_FORBIDDEN = 'TEST_SEAM_FORBIDDEN' as const;

export const TEST_SEAM_AUTHORITY_KEY_PATH_ENV = 'HERMES_TEST_SEAM_AUTHORITY_PUBLIC_KEY';
const DEFAULT_TEST_SEAM_AUTHORITY_KEY_PATH =
  '/opt/data/rancangloka/secrets/hermes-test-seam-public.pem';

export interface TestSeamClaims {
  version: 1;
  kind: 'HERMES_TEST_SEAM';
  seams: string[];
  nonce: string;
  issuedAt: string;
  expiresAt: string;
}

/** Canonical seam names accepted by the guard. */
export const TEST_SEAM_NAMES = Object.freeze([
  'llm_transport',
  'provider_instance',
  'nadia_provider_instance',
  'research_job_executor',
  'research_runtime_options',
  'test_adapter'
] as const);

export type TestSeamName = (typeof TEST_SEAM_NAMES)[number];

function anchorPath(): string {
  return process.env[TEST_SEAM_AUTHORITY_KEY_PATH_ENV] || DEFAULT_TEST_SEAM_AUTHORITY_KEY_PATH;
}

function decodeBase64Url(value: string): Buffer {
  return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

/**
 * Verify a test-seam token. Returns false on any malformed, unsigned, expired,
 * out-of-scope, or anchor-unavailable condition. Never throws.
 */
export function verifyTestSeamAuthorization(
  token: unknown,
  requiredSeams: readonly string[],
  now = Date.now()
): boolean {
  try {
    if (typeof token !== 'string' || !token) return false;
    if (!Array.isArray(requiredSeams) || requiredSeams.length === 0) return false;

    const anchor = readFileSync(anchorPath(), 'utf8');
    const key = createPublicKey(anchor);
    if (key.asymmetricKeyType !== 'ed25519') return false;

    const [encodedClaims, encodedSignature, extra] = token.split('.');
    if (!encodedClaims || !encodedSignature || extra !== undefined) return false;
    if (!verifySignature(null, Buffer.from(encodedClaims), key, decodeBase64Url(encodedSignature))) {
      return false;
    }

    const claims = JSON.parse(decodeBase64Url(encodedClaims).toString('utf8')) as TestSeamClaims;
    if (claims.version !== 1 || claims.kind !== 'HERMES_TEST_SEAM') return false;
    if (typeof claims.nonce !== 'string' || claims.nonce.length < 8) return false;
    if (!Array.isArray(claims.seams)) return false;
    if (!requiredSeams.every((seam) => claims.seams.includes(seam))) return false;

    const issued = Date.parse(claims.issuedAt);
    const expires = Date.parse(claims.expiresAt);
    if (!Number.isFinite(issued) || !Number.isFinite(expires)) return false;
    if (issued > now) return false;
    if (expires <= now) return false;
    if (expires - issued > 15 * 60_000) return false;

    return true;
  } catch {
    return false;
  }
}

/**
 * Enforce the guard. A caller that supplies no seams is production-normal and
 * passes. Any injected seam requires a token that covers every seam in use.
 */
export function assertTestSeamsAuthorized(
  seams: readonly (string | null | undefined)[],
  token: unknown
): void {
  const required = Array.from(new Set(seams.filter((s): s is string => Boolean(s)))).sort();
  if (required.length === 0) return;
  if (!verifyTestSeamAuthorization(token, required)) {
    throw new Error(
      `${TEST_SEAM_FORBIDDEN}: injected execution seams (${required.join(', ')}) require a valid test-seam authorization. ` +
        'Production execution must not supply runtime seams.'
    );
  }
}