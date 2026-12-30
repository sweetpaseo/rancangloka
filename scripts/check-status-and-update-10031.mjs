/**
 * scripts/check-status-and-update-10031.mjs
 * Verify Article #10031 and inspect all batch articles in Staging D1.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function runD1Sql(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

// 1. Update #10031 manual_hold_reason to READY_FOR_OWNER_PUBLICATION_REVIEW
console.log('Updating Article #10031 manual_hold_reason in Staging D1...');
const updateSql = `
UPDATE articles 
SET manual_hold = 1, 
    manual_hold_reason = 'READY_FOR_OWNER_PUBLICATION_REVIEW' 
WHERE id = 10031;
`;
runD1Sql('DB --env staging', updateSql);
console.log('✅ Article #10031 updated in Staging D1.');

// 2. Query all batch articles in Staging D1
console.log('\nQuerying articles 10028..10033 in Staging D1...');
const querySql = `
SELECT id, title, slug, status, manual_hold, manual_hold_reason 
FROM articles 
WHERE id IN (10028, 10029, 10030, 10031, 10032, 10033) 
ORDER BY id ASC;
`;
const result = runD1Sql('DB --env staging', querySql);
console.log(result);
