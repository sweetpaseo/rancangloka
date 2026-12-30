// Run on the Owner's signing machine with existing trusted key files.
// Arguments: private-key path, deployed Owner public-key copy, new token file.
import { createPrivateKey, createPublicKey, randomUUID, sign } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

function main() {
  const [privatePath, publicPath, outputPath, ...extra] = process.argv.slice(2);
  if (!privatePath || !publicPath || !outputPath || extra.length) {
    throw new Error('Provide an existing private key, deployed public key copy, and new output file.');
  }
  const privateKey = createPrivateKey(readFileSync(privatePath));
  const publicKey = createPublicKey(readFileSync(publicPath));
  if (privateKey.asymmetricKeyType !== 'ed25519' ||
      !createPublicKey(privateKey).equals(publicKey)) {
    throw new Error('Owner key does not match the trusted Ed25519 public key.');
  }
  const evidence = JSON.parse(readFileSync(
    new URL('../storage/masters/art10037/evidence_pack.json', import.meta.url), 'utf8'
  ));
  if (typeof evidence.topic !== 'string' || !evidence.topic.trim() ||
      evidence.focus_keyword !== 'smart switch vs smart bulb') {
    throw new Error('Unexpected article evidence scope.');
  }
  const ledger = JSON.parse(readFileSync(
    new URL('../storage/masters/art10037/spending_ledger.json', import.meta.url), 'utf8'
  ));
  const articleCapUsd = 0.13;
  const dispatchCapUsd = 0.02;
  for (const amount of [ledger.actualSpentUsd, ledger.reservedUsd]) {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error('Invalid spending ledger.');
    }
  }
  if (ledger.actualSpentUsd + ledger.reservedUsd + dispatchCapUsd > articleCapUsd + 1e-9) {
    throw new Error('Insufficient approved article budget.');
  }
  const now = Date.now();
  const claims = {
    version: 1,
    authorizationId: randomUUID(),
    executionId: 'art10037-faq-' + randomUUID(),
    operation: 'editorial.v2.targeted-section-revision',
    identity: 'RancangLoka Owner',
    model: 'gpt-6-luna',
    scope: { topic: evidence.topic, focusKeyword: evidence.focus_keyword },
    budgetUsd: dispatchCapUsd,
    maxDispatches: 1,
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 10 * 60_000).toISOString()
  };
  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = sign(null, Buffer.from(encoded), privateKey).toString('base64url');
  writeFileSync(outputPath, encoded + '.' + signature, { flag: 'wx', mode: 0o600 });
  console.log('Grant saved. Expires in 10 minutes. Use the protected runtime handoff.');
}

try {
  main();
} catch {
  console.error('Grant issuance failed. Check evidence, trusted key pair and new output path.');
  process.exitCode = 1;
}
