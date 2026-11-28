import { createHash, createPublicKey, verify as verifySignature } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';

// The trust anchor lives on persistent Owner-controlled storage. Container
// recreation commonly discards /etc, so the path is configurable and defaults to
// the persistent SumoPod volume. The public key may live on the persistent
// volume; the Owner's PRIVATE key must never be stored there or in the repo.
const OWNER_AUTHORITY_KEY_PATH =
  process.env.RANCANGLOKA_EDITORIAL_AUTHORIZATION_PUBLIC_KEY
  || '/opt/data/rancangloka/secrets/editorial-authorization-public.pem';

export const PAID_AUTHORIZATION_ERROR = 'AUTHORITATIVE_PAID_AUTHORIZATION_REQUIRED' as const;
export interface PaidExecutionAuthorization {
  version: 1;
  authorizationId: string;
  executionId: string;
  operation: string;
  identity: string;
  model: string;
  scope: { topic: string; focusKeyword: string };
  budgetUsd: number;
  maxDispatches: 1;
  issuedAt: string;
  expiresAt: string;
}

function decodeBase64Url(value: string): Buffer {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('invalid base64url');
  return Buffer.from(value, 'base64url');
}

/** Verify Owner-signed Ed25519 authorization. API keys and runner flags are never authority. */
export function verifyPaidExecutionAuthorization(
  token: string | undefined,
  expected: { operation: string; model: string; topic: string; focusKeyword: string; now?: number },
  publicKeyPem?: string
): PaidExecutionAuthorization | null {
  try {
    let hostAnchorPem: string | null = null;
    try {
      hostAnchorPem = readFileSync(OWNER_AUTHORITY_KEY_PATH, 'utf8');
    } catch {
      hostAnchorPem = null;
    }

    // A caller-supplied trust anchor must never supersede the host-provisioned
    // Owner key. It is honored only when it is byte-identical to the host
    // anchor, or when no host anchor exists (local dev without provisioned
    // secrets). Production therefore cannot accept an injected key.
    if (publicKeyPem && hostAnchorPem && publicKeyPem.trim() !== hostAnchorPem.trim()) return null;

    const trustedKey = publicKeyPem ?? hostAnchorPem;
    if (!token || !trustedKey) return null;
    const [encodedClaims, encodedSignature, extra] = token.split('.');
    if (!encodedClaims || !encodedSignature || extra !== undefined) return null;
    const claims = JSON.parse(decodeBase64Url(encodedClaims).toString('utf8')) as PaidExecutionAuthorization;
    const signature = decodeBase64Url(encodedSignature);
    const key = createPublicKey(trustedKey);
    if (key.asymmetricKeyType !== 'ed25519' || !verifySignature(null, Buffer.from(encodedClaims), key, signature)) return null;
    const now = expected.now ?? Date.now();
    const issued = Date.parse(claims.issuedAt);
    const expires = Date.parse(claims.expiresAt);
    if (claims.version !== 1 || !/^[A-Za-z0-9_-]{1,128}$/.test(claims.authorizationId) ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(claims.executionId) || typeof claims.identity !== 'string' || !claims.identity.trim()) return null;
    if (claims.operation !== expected.operation || claims.model !== expected.model) return null;
    if (claims.scope?.topic !== expected.topic || claims.scope?.focusKeyword !== expected.focusKeyword) return null;
    if (!Number.isFinite(claims.budgetUsd) || claims.budgetUsd <= 0 || claims.budgetUsd > 0.05 || claims.maxDispatches !== 1) return null;
    if (!Number.isFinite(issued) || !Number.isFinite(expires) || issued > now || expires <= now || expires - issued > 15 * 60_000) return null;
    return claims;
  } catch {
    return null;
  }
}

/** Atomically persist a single-use grant claim before dispatch. Missing/unavailable storage fails closed. */
export async function consumePaidExecutionAuthorization(
  authorization: PaidExecutionAuthorization,
  replayDirectory = process.env.RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR
): Promise<boolean> {
  if (!replayDirectory || !/^[A-Za-z0-9_-]{1,128}$/.test(authorization.authorizationId)) return false;
  const filename = `${createHash('sha256').update(authorization.authorizationId).digest('hex')}.json`;
  let handle;
  try {
    // O_CREAT | O_EXCL is atomic across processes and survives process restarts.
    // Do not create the directory here: its ownership and permissions are host policy.
    handle = await open(path.join(replayDirectory, filename), 'wx', 0o600);
    const evidence = {
      version: 1,
      authorizationId: authorization.authorizationId,
      executionId: authorization.executionId,
      operation: authorization.operation,
      identity: authorization.identity,
      model: authorization.model,
      scope: authorization.scope,
      consumedAt: new Date().toISOString()
    };
    await handle.writeFile(`${JSON.stringify(evidence)}\n`, 'utf8');
    await handle.sync();
    await handle.close();
    return true;
  } catch {
    try { await handle?.close(); } catch {}
    return false;
  }
}
