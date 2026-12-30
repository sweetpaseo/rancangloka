import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const sqlPath = path.resolve('scripts/apply-day6b-reservation.sql');
const sqlContent = fs.readFileSync(sqlPath, 'utf8');

// Split SQL content into individual statements
const statements = sqlContent
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0 && !s.startsWith('--'));

console.log(`Executing ${statements.length} statements on Staging D1 via Wrangler...`);

for (let i = 0; i < statements.length; i++) {
  const stmt = statements[i];
  console.log(`\nExecuting statement ${i + 1}/${statements.length}...`);
  try {
    const out = execFileSync('npx', [
      'wrangler',
      'd1',
      'execute',
      'DB',
      '--env',
      'staging',
      '--remote',
      '--command',
      stmt
    ], {
      encoding: 'utf8',
      shell: true,
      timeout: 30000
    });
    console.log(`✅ Statement ${i + 1} SUCCESS:\n${out.trim()}`);
  } catch (err) {
    console.error(`❌ Statement ${i + 1} FAILED:`, err.stdout || err.message);
    process.exit(1);
  }
}

console.log('\n🎉 ALL RESERVATION STATEMENTS APPLIED CLEANLY TO STAGING D1!');
