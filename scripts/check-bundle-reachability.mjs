import fs from 'node:fs';
import { execSync } from 'node:child_process';

const allAudit = JSON.parse(fs.readFileSync('./scratch/audit-all-clean.json', 'utf8'));
const vulns = allAudit.vulnerabilities || {};

// Read the compiled Cloudflare Worker bundle
const workerBundle = fs.readFileSync('./dist/_worker.js/index.js', 'utf8');

const report = [];

for (const [pkgName, data] of Object.entries(vulns)) {
  if (data.severity !== 'critical' && data.severity !== 'high') continue;

  let npmLs = '';
  try {
    npmLs = execSync(`npm ls ${pkgName} --all`, { encoding: 'utf8' });
  } catch (err) {
    npmLs = err.stdout || err.message;
  }

  // Check if pkg name or symbols appear in the compiled Cloudflare Worker bundle
  const bundleMatches = (workerBundle.match(new RegExp(`\\b${pkgName}\\b`, 'gi')) || []).length;

  const advisories = [];
  for (const v of data.via) {
    if (typeof v === 'object') {
      advisories.push({
        id: v.url ? v.url.split('/').pop() : v.source,
        title: v.title,
        url: v.url,
        severity: v.severity,
        range: v.range
      });
    } else {
      advisories.push({ ref: v });
    }
  }

  report.push({
    package: pkgName,
    severity: data.severity,
    installedRange: data.range,
    fixAvailable: data.fixAvailable,
    advisories,
    dependencyChain: npmLs.trim().split('\n').slice(0, 8).join('\n'),
    bundleOccurrences: bundleMatches
  });
}

fs.writeFileSync('./scratch/detailed_vulnerability_reachability.json', JSON.stringify(report, null, 2));
console.log('Saved detailed vulnerability report. Total Critical/High packages:', report.length);
for (const r of report) {
  console.log(`- ${r.package} [${r.severity.toUpperCase()}]: in compiled worker bundle? ${r.bundleOccurrences > 0 ? `YES (${r.bundleOccurrences} refs)` : 'NO (0 refs)'}`);
}
