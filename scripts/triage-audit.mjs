import { execSync } from 'node:child_process';
import fs from 'node:fs';

function runAudit(cmd) {
  try {
    return JSON.parse(execSync(cmd, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }));
  } catch (err) {
    if (err.stdout) {
      try {
        return JSON.parse(err.stdout);
      } catch (e) {
        console.error('Failed to parse stdout JSON:', e.message);
      }
    }
    throw err;
  }
}

console.log('Running npm audit --omit=dev --json...');
const omitDev = runAudit('npm audit --omit=dev --json');
fs.writeFileSync('./scratch/audit-omit-dev-clean.json', JSON.stringify(omitDev, null, 2));

console.log('Running npm audit --json...');
const allDev = runAudit('npm audit --json');
fs.writeFileSync('./scratch/audit-all-clean.json', JSON.stringify(allDev, null, 2));

console.log('\n========================================');
console.log('=== 1. AUDIT OMIT DEV METADATA (RUNTIME ONLY) ===');
console.log('========================================');
console.log(omitDev.metadata?.vulnerabilities);

console.log('\n=== 2. AUDIT OMIT DEV VULNERABILITIES LIST ===');
const omitVulns = omitDev.vulnerabilities || {};
for (const [name, info] of Object.entries(omitVulns)) {
  console.log(`\nPackage: ${name} [${info.severity.toUpperCase()}]`);
  console.log(`  Range: ${info.range}`);
  console.log(`  IsDirect: ${info.isDirect}`);
  console.log(`  Nodes:`, info.nodes);
  console.log(`  Effects:`, info.effects);
  console.log(`  Via:`, typeof info.via[0] === 'string' ? info.via : info.via.map(v => typeof v === 'string' ? v : `${v.source || v.name}: ${v.title} (${v.url})`));
}

console.log('\n========================================');
console.log('=== 3. AUDIT ALL METADATA (DEV + RUNTIME) ===');
console.log('========================================');
console.log(allDev.metadata?.vulnerabilities);

console.log('\n=== 4. AUDIT ALL VULNERABILITIES LIST (CRITICAL & HIGH) ===');
const allVulns = allDev.vulnerabilities || {};
for (const [name, info] of Object.entries(allVulns)) {
  if (info.severity === 'critical' || info.severity === 'high') {
    console.log(`\nPackage: ${name} [${info.severity.toUpperCase()}]`);
    console.log(`  Range: ${info.range}`);
    console.log(`  IsDirect: ${info.isDirect}`);
    console.log(`  Nodes:`, info.nodes);
    console.log(`  Effects:`, info.effects);
    console.log(`  Via:`, typeof info.via[0] === 'string' ? info.via : info.via.map(v => typeof v === 'string' ? v : `${v.source || v.name}: ${v.title} (${v.url})`));
    console.log(`  FixAvailable:`, JSON.stringify(info.fixAvailable));
  }
}
