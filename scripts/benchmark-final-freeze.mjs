import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const targets = [
  { id: 'home_desktop', name: 'Homepage Desktop', url: 'http://127.0.0.1:8788/', formFactor: 'desktop' },
  { id: 'home_mobile', name: 'Homepage Mobile', url: 'http://127.0.0.1:8788/', formFactor: 'mobile' },
  { id: 'art4_desktop', name: 'Article 4 Desktop', url: 'http://127.0.0.1:8788/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis', formFactor: 'desktop' },
  { id: 'art4_mobile', name: 'Article 4 Mobile', url: 'http://127.0.0.1:8788/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis', formFactor: 'mobile' }
];

const runsPerTarget = 3;
const scratchDir = path.resolve('./scratch/benchmark_final');
if (!fs.existsSync(scratchDir)) {
  fs.mkdirSync(scratchDir, { recursive: true });
}

function runLighthouse(url, formFactor, outPath) {
  const flag = formFactor === 'desktop' ? '--preset=desktop' : '--form-factor=mobile';
  const cmd = `npx lighthouse "${url}" --chrome-flags="--headless" ${flag} --output=json --output-path="${outPath}" --quiet`;
  execSync(cmd, { stdio: 'pipe' });
  const raw = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  const audits = raw.audits;
  const cats = raw.categories;

  const items = audits['network-requests']?.details?.items || [];
  let fontBytes = 0;
  let imageBytes = 0;
  let totalBytes = audits['total-byte-weight']?.numericValue || 0;

  for (const item of items) {
    const type = item.resourceType || '';
    const mime = item.mimeType || '';
    if (type === 'Font' || mime.includes('font') || item.url?.includes('woff2') || item.url?.includes('ttf')) {
      fontBytes += (item.transferSize || 0);
    }
    if (type === 'Image' || mime.includes('image')) {
      imageBytes += (item.transferSize || 0);
    }
  }

  return {
    perfScore: Math.round((cats.performance?.score || 0) * 100),
    lcpDisplay: audits['largest-contentful-paint']?.displayValue || 'N/A',
    lcpNum: audits['largest-contentful-paint']?.numericValue || 0,
    clsDisplay: audits['cumulative-layout-shift']?.displayValue || '0',
    clsNum: audits['cumulative-layout-shift']?.numericValue || 0,
    tbtDisplay: audits['total-blocking-time']?.displayValue || '0 ms',
    tbtNum: audits['total-blocking-time']?.numericValue || 0,
    totalBytes,
    totalWeightDisplay: audits['total-byte-weight']?.displayValue || `${Math.round(totalBytes / 1024)} KiB`,
    fontBytes,
    imageBytes
  };
}

const summaryTable = [];

for (const target of targets) {
  console.log(`\n==================================================`);
  console.log(`Evaluating Target: ${target.name} (3-run median)...`);
  const runResults = [];

  for (let run = 1; run <= runsPerTarget; run++) {
    const outPath = path.join(scratchDir, `${target.id}_run${run}.json`);
    process.stdout.write(`  Run ${run}/${runsPerTarget}... `);
    const res = runLighthouse(target.url, target.formFactor, outPath);
    console.log(`Perf: ${res.perfScore} | LCP: ${res.lcpDisplay} | CLS: ${res.clsDisplay} | TBT: ${res.tbtDisplay}`);
    runResults.push(res);
  }

  // Sort by performance score to select median run (index 1 of 3)
  runResults.sort((a, b) => a.perfScore - b.perfScore || a.lcpNum - b.lcpNum);
  const medianRun = runResults[1];

  summaryTable.push({
    target: target.name,
    formFactor: target.formFactor,
    perfScore: medianRun.perfScore,
    lcp: medianRun.lcpDisplay,
    lcpMs: Math.round(medianRun.lcpNum),
    cls: medianRun.clsDisplay,
    clsNum: Number(medianRun.clsNum.toFixed(4)),
    tbt: medianRun.tbtDisplay,
    tbtMs: Math.round(medianRun.tbtNum),
    totalBytes: medianRun.totalBytes,
    totalWeight: medianRun.totalWeightDisplay,
    fontBytes: medianRun.fontBytes,
    fontKb: (medianRun.fontBytes / 1024).toFixed(1) + ' KB',
    imageBytes: medianRun.imageBytes,
    imageKb: (medianRun.imageBytes / 1024).toFixed(1) + ' KB',
    allRuns: runResults.map(r => r.perfScore)
  });
}

const outputPath = path.join(scratchDir, 'final_freeze_lighthouse_summary.json');
fs.writeFileSync(outputPath, JSON.stringify(summaryTable, null, 2));

console.log('\n==================================================');
console.log('FINAL 3-RUN MEDIAN LIGHTHOUSE BENCHMARK RESULTS:');
console.log('==================================================');
console.table(summaryTable.map(s => ({
  'Target': s.target,
  'Perf (Median)': s.perfScore,
  'Runs': s.allRuns.join(', '),
  'LCP': s.lcp,
  'CLS': s.cls,
  'TBT': s.tbt,
  'Total Weight': s.totalWeight,
  'Font KB': s.fontKb,
  'Image KB': s.imageKb
})));
