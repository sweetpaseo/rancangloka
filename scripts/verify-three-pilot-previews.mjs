import http from 'node:http';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const adminToken = await createAdminSessionToken();

const slugs = [
  { id: 10000, slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap', expectedFigures: 2 },
  { id: 9999, slug: '7-ide-menata-balkon-rumah-kecil-agar-nyaman', expectedFigures: 2 },
  { id: 9992, slug: 'panduan-desain-interior-japandi-ruang-minimalis', expectedFigures: 1 }
];

function fetchUrl(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 4321,
      path: path,
      method: 'GET',
      headers: {
        'Cookie': `admin_session=${adminToken}`
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

console.log('=============================================================');
console.log('  RancangLoka — Verifying 3 Pilot Articles in Live Server');
console.log('=============================================================');

let allPassed = true;

for (const item of slugs) {
  console.log(`\nTesting Article #${item.id} (${item.slug})...`);
  
  // 1. Reader Mode
  const readerPath = `/admin/preview/${item.slug}?mode=reader`;
  const resReader = await fetchUrl(readerPath);
  
  if (resReader.statusCode !== 200) {
    console.error(`  [FAIL] Reader mode returned status ${resReader.statusCode}`);
    allPassed = false;
    continue;
  }
  
  const h1Matches = resReader.body.match(/<h1[^>]*>[\s\S]*?<\/h1>/gi) || [];
  if (h1Matches.length !== 1) {
    console.error(`  [FAIL] Reader mode has ${h1Matches.length} <h1> tags (expected 1)`);
    allPassed = false;
  } else {
    console.log(`  [PASS] Single <h1> tag: ${h1Matches[0].replace(/<[^>]+>/g, '').trim()}`);
  }
  
  const figureMatches = resReader.body.match(/<figure[^>]*class="rl-media-slot[^"]*"[^>]*>/gi) || [];
  console.log(`  [INFO] Found ${figureMatches.length} inline <figure class="rl-media-slot"> (expected ${item.expectedFigures})`);
  if (figureMatches.length !== item.expectedFigures) {
    console.error(`  [FAIL] Expected ${item.expectedFigures} inline figures, found ${figureMatches.length}`);
    allPassed = false;
  } else {
    console.log(`  [PASS] All ${item.expectedFigures} inline figures placed successfully`);
  }
  
  const hasCoverImg = resReader.body.includes('Foto ruang keluarga') ||
                      resReader.body.includes('Balkon kecil') ||
                      resReader.body.includes('Ruang tamu tenang');
  if (hasCoverImg) {
    console.log(`  [PASS] Featured cover image present`);
  } else {
    console.log(`  [WARN] Featured cover alt text not found in reader body`);
  }
  
  const hasApprovalPanelInReader = resReader.body.includes('Panel Evaluasi Pemimpin Redaksi') ||
                                   resReader.body.includes('Chief Editor Approval');
  if (hasApprovalPanelInReader) {
    console.error(`  [FAIL] Approval panel leaked into Reader Mode`);
    allPassed = false;
  } else {
    console.log(`  [PASS] Reader mode is completely clean (zero approval panel)`);
  }
  
  // 2. Approval Mode
  const approvalPath = `/admin/preview/${item.slug}`;
  const resApproval = await fetchUrl(approvalPath);
  const hasApprovalPanel = resApproval.body.includes('Panel Evaluasi Pemimpin Redaksi') ||
                           resApproval.body.includes('Chief Editor Approval');
  if (hasApprovalPanel) {
    console.log(`  [PASS] Approval mode has Panel Evaluasi Pemimpin Redaksi controls`);
  } else {
    console.error(`  [FAIL] Approval controls missing in approval mode`);
    allPassed = false;
  }
}

console.log('\n=============================================================');
if (allPassed) {
  console.log('  ALL 3 PILOT ARTICLES LIVE PREVIEW TESTS PASSED! (100%)');
} else {
  console.log('  SOME TESTS FAILED!');
}
console.log('=============================================================');
