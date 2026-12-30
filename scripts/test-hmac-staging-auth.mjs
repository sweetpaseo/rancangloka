import crypto from 'node:crypto';

const secret = 'a73b49583d6f3b4a515d8846ed2262b69d6746a335ec93e439b7a35942eebd57';
const keyId = 'hermes_staging_key_v1';
const endpoint = 'https://rancangloka-staging.chandrajoyko.workers.dev/api/internal/v1/hermes-ingest';

async function testHmac(name, tsOffset, corruptSig) {
  const ts = Math.floor(Date.now() / 1000) + tsOffset;
  const jobId = 'job_' + crypto.randomBytes(12).toString('hex');
  const reqId = 'req_' + crypto.randomBytes(12).toString('hex');
  const rawBody = JSON.stringify({ test: true });
  const rawHash = crypto.createHash('sha256').update(rawBody).digest('hex');
  const canonical = ['v1', 'POST', '/api/internal/v1/hermes-ingest', String(ts), jobId, reqId, rawHash].join('\n');
  let sig = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
  if (corruptSig) sig = '0000000000000000000000000000000000000000000000000000000000000000';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-RL-Signature-Version': 'v1',
      'X-RL-Timestamp': String(ts),
      'X-RL-Job-ID': jobId,
      'X-RL-Request-ID': reqId,
      'X-RL-Key-ID': keyId,
      'X-RL-Signature': 'sha256=' + sig
    },
    body: rawBody
  });
  const data = await res.json().catch(() => ({}));
  console.log(`${name} -> HTTP ${res.status}: ${data.code || data.status || JSON.stringify(data)}`);
  return { status: res.status, code: data.code };
}

async function main() {
  console.log('Testing HMAC Security against Staging Edge...');
  const r1 = await testHmac('Case 1: Invalid Signature', 0, true);
  const r2 = await testHmac('Case 2: Replay Protection (-600s)', -600, false);
  const r3 = await testHmac('Case 3: Valid Signature (passes auth)', 0, false);

  if (r1.status === 401 && r1.code === 'SIGNATURE_INVALID' &&
      r2.status === 401 && r2.code === 'TIMESTAMP_OUT_OF_WINDOW' &&
      (r3.status === 400 || r3.status === 422)) {
    console.log('\nALL 3 HMAC VECTORS VERIFIED: PASS (HMAC authentication gate and replay protection functional)');
  } else {
    console.log('\nHMAC TEST FAILED');
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
