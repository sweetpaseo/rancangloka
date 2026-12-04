export async function growthBearerTokenMatches(authorization, expected) {
  if (!expected) return false;
  const match = String(authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  const supplied = match[1];
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(supplied)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let mismatch = supplied.length === expected.length ? 0 : 1;
  for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ b[i];
  return mismatch === 0 && supplied.length > 0;
}
