import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import crypto from 'node:crypto';

const D1_DB_PATH = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const OLD_DEVICE_ID = 'dev_local_human_operator';
const NEW_DEVICE_ID = 'dev_local_human_operator_v2';
const NEW_DEVICE_NAME = 'Local Human Acceptance Operator V2';
const SCOPE = 'media:device';

const db = new DatabaseSync(D1_DB_PATH);

// 1. Revoke old local acceptance device (preserve forensic record in local D1)
const oldDevice = db.prepare('SELECT device_id, status FROM media_devices WHERE device_id = ?').get(OLD_DEVICE_ID);
if (oldDevice) {
  db.prepare("UPDATE media_devices SET status = 'REVOKED' WHERE device_id = ?").run(OLD_DEVICE_ID);
  console.log(`[REVOKED] Old device '${OLD_DEVICE_ID}' has been marked status = 'REVOKED' in local D1.`);
}

// 2. Clean previous instance of v2 if rerun
db.prepare('DELETE FROM media_devices WHERE device_id = ?').run(NEW_DEVICE_ID);

// 3. Generate 256-bit cryptographically secure token for v2
const rawBytes = crypto.randomBytes(32);
const rawToken = `lkmd_${rawBytes.toString('hex')}`;
const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

// 4. Insert hash-only into local D1
db.prepare(`
  INSERT INTO media_devices (device_id, device_name, token_hash, scope, status, created_at)
  VALUES (?, ?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP)
`).run(NEW_DEVICE_ID, NEW_DEVICE_NAME, tokenHash, SCOPE);

// 5. Transfer token directly into Windows clipboard via stdin (never in process arguments or logs)
try {
  const res = spawnSync('powershell.exe', ['-NoProfile', '-Command', '$Input | Set-Clipboard'], {
    input: rawToken,
    stdio: ['pipe', 'ignore', 'ignore']
  });
  if (res.status === 0) {
    console.log('[PROVISIONED] Fresh acceptance device registered in local D1.');
    console.log(`Device ID: ${NEW_DEVICE_ID}`);
    console.log(`Device Name: ${NEW_DEVICE_NAME}`);
    console.log(`Scope: ${SCOPE}`);
    console.log(`Status: ACTIVE`);
    console.log('Plaintext token securely placed into Windows clipboard via standard input.');
    console.log('Paste it directly into LokaMedia configuration in your acceptance Chrome profile.');
  } else {
    console.error('Failed to pipe token to clipboard.');
  }
} catch (err) {
  console.error('Failed to copy token to clipboard:', err.message);
}
