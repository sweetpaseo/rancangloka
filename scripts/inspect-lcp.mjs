import fs from 'node:fs';

function inspectLcp(file, title) {
  console.log(`\n========================================`);
  console.log(`=== ${title} ===`);
  console.log(`========================================`);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const audits = raw.audits;
  
  const lcp = audits['largest-contentful-paint-element'];
  console.log('LCP Element Details:');
  console.log('Items:', JSON.stringify(lcp?.details?.items, null, 2));

  console.log('\nLCP Breakdown (diagnostic):');
  const lcpBreakdown = audits['lcp-breakdown']?.details?.items || [];
  console.log(JSON.stringify(lcpBreakdown, null, 2));

  console.log('\nRender-blocking resources:');
  const rb = audits['render-blocking-resources']?.details?.items || [];
  console.log(JSON.stringify(rb, null, 2));

  console.log('\nOpportunities / Diagnostics:');
  for (const [k, v] of Object.entries(audits)) {
    if (v.details && v.details.type === 'opportunity' && v.numericValue > 100) {
      console.log(`- ${k}: ${v.title} -> savings: ${v.displayValue} (${v.numericValue}ms)`);
    }
  }
}

inspectLcp('./scratch/lh_prod_1_mobile.json', 'HOMEPAGE MOBILE LCP');
inspectLcp('./scratch/lh_prod_3_mobile.json', 'ARTICLE 4 MOBILE LCP');
