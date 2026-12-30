import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import crypto from 'node:crypto';

const D1_DB_PATH = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const OLD_V2_DEVICE_ID = 'dev_local_human_operator_v2';
const NEW_V3_DEVICE_ID = 'dev_local_human_operator_v3';
const NEW_V3_DEVICE_NAME = 'Local Human Acceptance Operator V3';
const SCOPE = 'media:device';

const db = new DatabaseSync(D1_DB_PATH);

// 1. Revoke v2 device in authoritative local D1
const v2Device = db.prepare('SELECT device_id, status FROM media_devices WHERE device_id = ?').get(OLD_V2_DEVICE_ID);
if (v2Device) {
  db.prepare("UPDATE media_devices SET status = 'REVOKED' WHERE device_id = ?").run(OLD_V2_DEVICE_ID);
  console.log(`[REVOKED] Prior acceptance device '${OLD_V2_DEVICE_ID}' marked status = 'REVOKED' in local D1.`);
}

// 2. Clean previous instance of v3 if rerun
db.prepare('DELETE FROM media_devices WHERE device_id = ?').run(NEW_V3_DEVICE_ID);

// 3. Generate 256-bit cryptographically secure token for v3
const rawBytes = crypto.randomBytes(32);
const rawToken = `lkmd_${rawBytes.toString('hex')}`;
const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

// 4. Insert hash-only into local D1
db.prepare(`
  INSERT INTO media_devices (device_id, device_name, token_hash, scope, status, created_at)
  VALUES (?, ?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP)
`).run(NEW_V3_DEVICE_ID, NEW_V3_DEVICE_NAME, tokenHash, SCOPE);

console.log('[PROVISIONED] Fresh acceptance device registered in local D1.');
console.log(`Device ID: ${NEW_V3_DEVICE_ID}`);
console.log(`Device Name: ${NEW_V3_DEVICE_NAME}`);
console.log(`Scope: ${SCOPE}`);
console.log(`Status: ACTIVE`);

// 5. Transfer token directly into Windows clipboard via stdin (never in process arguments or logs)
try {
  const res = spawnSync('powershell.exe', ['-NoProfile', '-Command', '$Input | Set-Clipboard'], {
    input: rawToken,
    stdio: ['pipe', 'ignore', 'ignore']
  });
  if (res.status === 0) {
    console.log('Plaintext token securely placed into Windows clipboard via standard input.');
    console.log('Paste it directly into LokaMedia configuration in your acceptance Chrome profile.');
  } else {
    console.error('Failed to pipe token to clipboard.');
  }
} catch (err) {
  console.error('Failed to copy token to clipboard:', err.message);
}

// 6. Perform authenticated read-only verification against localhost:4321
async function verifyLiveEndpoint() {
  console.log('\n--- VERIFYING LIVE ENDPOINT AUTHENTICATION ---');
  const targetUrl = 'http://localhost:4321/api/internal/v1/media/articles/resolve?slug=lokamedia-manual-promotion-canary-human-local-only';
  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${rawToken}`,
        'x-rl-scope': 'media:device'
      }
    });

    console.log(`HTTP Status: ${res.status} ${res.statusText}`);
    const data = await res.json();
    console.log('Response status:', data.status);
    console.log('Resolved article id:', data.article?.id);
    console.log('Resolved article slug:', data.article?.slug);

    if (res.status === 200 && data.status === 'success') {
      // Check last_used_at in D1 to verify the server updated the row
      const v3Row = db.prepare('SELECT device_id, status, last_used_at FROM media_devices WHERE device_id = ?').get(NEW_V3_DEVICE_ID);
      console.log(`D1 last_used_at updated: ${Boolean(v3Row.last_used_at)} (${v3Row.last_used_at})`);
      if (v3Row.last_used_at) {
        console.log(`[VERIFIED] Server authenticated request using D1 hash match for device '${NEW_V3_DEVICE_ID}'.`);
      } else {
        console.warn('[WARNING] last_used_at was not updated.');
      }
    } else {
      console.error('[FAILED] Endpoint did not return 200 success:', data);
    }
  } catch (err) {
    console.log('[NOTE] Local dev server might not be running or reachable at localhost:4321:', err.message);
  }
}

await verifyLiveEndpoint();
db.close();
