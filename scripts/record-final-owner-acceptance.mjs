import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_record_acceptance_${Date.now()}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    return execSync(`npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

async function main() {
  console.log('====================================================================');
  console.log('🏛️ RANCANGLOKA — RECORDING FINAL OWNER EDITORIAL ACCEPTANCE');
  console.log('   Articles: #10030, #10031, #10032, #10033');
  console.log('   Invariants: manual_hold = 1, AUTO_PUBLISH = OFF, JEV_MODE = shadow');
  console.log('====================================================================\n');

  // Update Staging D1 records to mark final Owner acceptance
  const sql = `
UPDATE articles 
SET manual_hold = 1,
    manual_hold_reason = 'OWNER_EDITORIAL_ACCEPTED: Awaiting explicit Owner publication authorization',
    updated_at = CURRENT_TIMESTAMP
WHERE id IN (10030, 10031, 10032, 10033);
`;

  runD1SqlFile('DB --env staging', sql);
  console.log('✓ Successfully recorded OWNER_EDITORIAL_ACCEPTED in Staging D1 for #10030, #10031, #10032, #10033.');

  // Verify status in Staging D1
  const rawOut = execSync('npx wrangler d1 execute DB --env staging --remote --json --command="SELECT id, title, slug, manual_hold, manual_hold_reason, updated_at FROM articles WHERE id IN (10030, 10031, 10032, 10033);"', { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  const results = JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0]?.results || [];

  console.log('\nVerified Records in Staging D1:');
  for (const r of results) {
    console.log(`- [${r.id}] ${r.title.slice(0, 45)}...`);
    console.log(`    Slug : ${r.slug}`);
    console.log(`    Hold : ${r.manual_hold} (${r.manual_hold_reason})`);
    console.log(`    Time : ${r.updated_at}`);
  }
}

main().catch(console.error);
