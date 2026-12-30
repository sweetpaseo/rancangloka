import { execSync } from 'node:child_process';
import fs from 'node:fs';

const targets = [
  { name: 'Homepage (Desktop)', url: 'http://127.0.0.1:8788/', formFactor: 'desktop' },
  { name: 'Homepage (Mobile)', url: 'http://127.0.0.1:8788/', formFactor: 'mobile' },
  { name: 'Article 4 (Desktop)', url: 'http://127.0.0.1:8788/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis', formFactor: 'desktop' },
  { name: 'Article 4 (Mobile)', url: 'http://127.0.0.1:8788/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis', formFactor: 'mobile' },
  { name: 'Article C (Desktop)', url: 'http://127.0.0.1:8788/memilih-sistem-shading-luar-rumah-tropis', formFactor: 'desktop' },
  { name: 'Article C (Mobile)', url: 'http://127.0.0.1:8788/memilih-sistem-shading-luar-rumah-tropis', formFactor: 'mobile' },
  { name: 'Category Hub (Desktop)', url: 'http://127.0.0.1:8788/category/arsitektur-renovasi', formFactor: 'desktop' },
  { name: 'Category Hub (Mobile)', url: 'http://127.0.0.1:8788/category/arsitektur-renovasi', formFactor: 'mobile' },
  { name: 'Explore Archive (Desktop)', url: 'http://127.0.0.1:8788/explore', formFactor: 'desktop' },
  { name: 'Search Results (Desktop)', url: 'http://127.0.0.1:8788/search?q=atap', formFactor: 'desktop' }
];

const results = [];

for (let i = 0; i < targets.length; i++) {
  const t = targets[i];
  const outPath = `./scratch/lh_opt_${i}_${t.formFactor}.json`;
  console.log(`\n[${i + 1}/${targets.length}] Running Lighthouse on ${t.name}...`);
  
  const flag = t.formFactor === 'desktop' ? '--preset=desktop' : '--form-factor=mobile';
  const cmd = `npx lighthouse "${t.url}" --chrome-flags="--headless" ${flag} --output=json --output-path=${outPath} --quiet`;
  try {
    execSync(cmd, { stdio: 'inherit' });
    const raw = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    const cats = raw.categories;
    const audits = raw.audits;

    const items = audits['network-requests']?.details?.items || [];
    let jsSize = 0, cssSize = 0, imgSize = 0, imgCount = 0;
    for (const item of items) {
      if (item.resourceType === 'Script') jsSize += (item.transferSize || 0);
      if (item.resourceType === 'Stylesheet') cssSize += (item.transferSize || 0);
      if (item.resourceType === 'Image') {
        imgSize += (item.transferSize || 0);
        imgCount++;
      }
    }

    const summary = {
      name: t.name,
      url: t.url,
      formFactor: t.formFactor,
      performance: Math.round((cats.performance?.score || 0) * 100),
      accessibility: Math.round((cats.accessibility?.score || 0) * 100),
      bestPractices: Math.round((cats['best-practices']?.score || 0) * 100),
      seo: Math.round((cats.seo?.score || 0) * 100),
      lcp: audits['largest-contentful-paint']?.displayValue || 'N/A',
      lcpNum: audits['largest-contentful-paint']?.numericValue || 0,
      cls: audits['cumulative-layout-shift']?.displayValue || '0',
      clsNum: audits['cumulative-layout-shift']?.numericValue || 0,
      tbt: audits['total-blocking-time']?.displayValue || '0 ms',
      tbtNum: audits['total-blocking-time']?.numericValue || 0,
      ttfb: audits['server-response-time']?.displayValue || 'N/A',
      totalWeight: audits['total-byte-weight']?.displayValue || 'N/A',
      jsKb: Math.round(jsSize / 1024),
      cssKb: Math.round(cssSize / 1024),
      imgCount,
      imgKb: Math.round(imgSize / 1024)
    };

    results.push(summary);
    console.log(`✅ ${t.name}: Perf ${summary.performance} | A11y ${summary.accessibility} | BP ${summary.bestPractices} | SEO ${summary.seo} | LCP: ${summary.lcp} | CLS: ${summary.cls} | TBT: ${summary.tbt} | Img: ${summary.imgKb}KB | Total: ${summary.totalWeight}`);
  } catch (err) {
    console.error(`❌ Failed ${t.name}:`, err.message);
  }
}

fs.writeFileSync('./scratch/optimized_performance_summary.json', JSON.stringify(results, null, 2));
console.log('\n=== AUDIT FINISHED: Saved to ./scratch/optimized_performance_summary.json ===');
