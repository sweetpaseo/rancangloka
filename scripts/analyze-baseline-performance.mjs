import fs from 'node:fs';
import path from 'node:path';

function analyzeReport(filePath, name) {
  if (!fs.existsSync(filePath)) {
    console.log(`Report ${filePath} does not exist`);
    return null;
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const audits = data.audits;
  const categories = data.categories;

  console.log(`\n======================================================`);
  console.log(`  ANALYSIS: ${name} (${filePath})`);
  console.log(`======================================================`);
  console.log(`Environment: Lighthouse ${data.lighthouseVersion}`);
  console.log(`Form Factor: ${data.configSettings?.formFactor}`);
  console.log(`Throttling: ${JSON.stringify(data.configSettings?.throttling)}`);
  console.log(`Overall Scores:`);
  console.log(`  - Performance:    ${Math.round((categories.performance?.score || 0) * 100)}`);
  console.log(`  - Accessibility:  ${Math.round((categories.accessibility?.score || 0) * 100)}`);
  console.log(`  - Best Practices: ${Math.round((categories['best-practices']?.score || 0) * 100)}`);
  console.log(`  - SEO:            ${Math.round((categories.seo?.score || 0) * 100)}`);

  console.log(`Core Web Vitals:`);
  console.log(`  - LCP: ${audits['largest-contentful-paint']?.displayValue} (numeric: ${audits['largest-contentful-paint']?.numericValue?.toFixed(1)}ms)`);
  console.log(`  - CLS: ${audits['cumulative-layout-shift']?.displayValue} (numeric: ${audits['cumulative-layout-shift']?.numericValue})`);
  console.log(`  - TBT: ${audits['total-blocking-time']?.displayValue} (numeric: ${audits['total-blocking-time']?.numericValue?.toFixed(1)}ms)`);
  console.log(`  - FCP: ${audits['first-contentful-paint']?.displayValue}`);
  console.log(`  - Speed Index: ${audits['speed-index']?.displayValue}`);

  // LCP Breakdown
  const lcpBreakdown = audits['lcp-breakdown-insight'];
  if (lcpBreakdown && lcpBreakdown.details && lcpBreakdown.details.items) {
    console.log(`LCP Subpart Breakdown:`);
    const table = lcpBreakdown.details.items.find(i => i.type === 'table');
    if (table && table.items) {
      for (const sub of table.items) {
        console.log(`    * ${sub.label}: ${sub.duration.toFixed(1)}ms`);
      }
    }
    const node = lcpBreakdown.details.items.find(i => i.type === 'node');
    if (node) {
      console.log(`  LCP Element Selector: ${node.selector}`);
      console.log(`  LCP Snippet: ${node.snippet?.slice(0, 120)}...`);
    }
  }

  // Network & Payload
  const totalByteWeight = audits['total-byte-weight'];
  console.log(`Payload & Requests:`);
  console.log(`  - Total Weight: ${totalByteWeight?.displayValue}`);
  if (totalByteWeight?.details?.items) {
    const topItems = totalByteWeight.details.items.slice(0, 5);
    console.log(`  - Top 5 Heaviest Resources:`);
    for (const item of topItems) {
      console.log(`      * ${item.url.slice(-50)}: ${(item.totalBytes / 1024).toFixed(1)} KB`);
    }
  }

  // Render blocking
  const renderBlocking = audits['render-blocking-resources'];
  console.log(`Render-Blocking Resources: ${renderBlocking?.displayValue || 'None'}`);
  if (renderBlocking?.details?.items?.length) {
    for (const item of renderBlocking.details.items) {
      console.log(`    * ${item.url}: ${item.wastedMs}ms potential saving, ${(item.totalBytes / 1024).toFixed(1)} KB`);
    }
  }

  // Layout shifts
  const layoutShifts = audits['layout-shifts'];
  console.log(`Layout Shift Clusters:`);
  if (layoutShifts?.details?.items?.length) {
    for (const item of layoutShifts.details.items) {
      console.log(`    * Score: ${item.score}, Element: ${item.node?.selector || 'root'}`);
    }
  } else {
    console.log(`    (No layout shift clusters captured in this local headless run)`);
  }

  // Oversized images
  const oversized = audits['uses-responsive-images'];
  console.log(`Oversized Images (uses-responsive-images): ${oversized?.displayValue || 'Passed'}`);
  if (oversized?.details?.items?.length) {
    for (const item of oversized.details.items) {
      console.log(`    * ${item.url.slice(-50)}: Wasted ${(item.wastedBytes / 1024).toFixed(1)} KB`);
    }
  }

  // Modern formats
  const modernFormats = audits['modern-image-formats'];
  console.log(`Modern Image Formats: ${modernFormats?.displayValue || 'Passed'}`);
  if (modernFormats?.details?.items?.length) {
    for (const item of modernFormats.details.items) {
      console.log(`    * ${item.url.slice(-50)}: Wasted ${(item.wastedBytes / 1024).toFixed(1)} KB`);
    }
  }

  // Font display
  const fontDisplay = audits['font-display'];
  console.log(`Font Display: ${fontDisplay?.score === 1 ? 'Passed' : 'Needs attention'}`);

  return {
    filePath,
    name,
    performance: Math.round((categories.performance?.score || 0) * 100),
    lcp: audits['largest-contentful-paint']?.displayValue,
    lcpNum: audits['largest-contentful-paint']?.numericValue,
    cls: audits['cumulative-layout-shift']?.displayValue,
    tbt: audits['total-blocking-time']?.displayValue,
    totalWeight: totalByteWeight?.displayValue
  };
}

analyzeReport('scratch/lh_prod_1_mobile.json', 'Homepage Mobile Baseline');
analyzeReport('scratch/lh_prod_0_desktop.json', 'Homepage Desktop Baseline');
analyzeReport('scratch/lh_prod_3_mobile.json', 'Article 4 Mobile Baseline');
analyzeReport('scratch/lh_prod_2_desktop.json', 'Article 4 Desktop Baseline');
