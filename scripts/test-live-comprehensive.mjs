import https from 'node:https';

const DOMAIN = 'https://rancangloka.com';

async function fetchUrl(url, headers = {}) {
  const start = Date.now();
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
      ...headers
    }
  });
  const duration = Date.now() - start;
  const body = await res.text();
  return {
    url,
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    body,
    duration
  };
}

async function runLiveVerification() {
  console.log('================================================================');
  console.log('  RancangLoka Magazine 2.1 RC1 — Live Domain Verification Suite');
  console.log('================================================================\n');

  const report = [];

  // 1. Homepage & Mobile Header/Footer
  console.log('1. Checking Homepage & Mobile Navigation/Footer...');
  const home = await fetchUrl(`${DOMAIN}/`, { 'Cache-Control': 'no-cache' });
  const h1Match = home.body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : '';
  const hasLemonVars = home.body.includes('--lemon');
  const hasSingleColumnH1 = h1 === 'Rumah yang lebih baik, dimulai dari ide sederhana.';
  const has2ColMobileFooter = home.body.includes('col-span-2 md:col-span-1 lg:col-span-2');
  const hasEditorialLinks = (/Standar Editorial/).test(home.body) && (/Metodologi Riset/).test(home.body);
  const hasMosaic = home.body.includes('mosaic');

  console.log(`   Status: ${home.status} (${home.duration}ms)`);
  console.log(`   H1: "${h1}"`);
  console.log(`   CSS Lemon Linen Variables: ${hasLemonVars}`);
  console.log(`   Balanced 2-Col Mobile Footer: ${has2ColMobileFooter}`);
  console.log(`   Editorial & Standards 6 Links: ${hasEditorialLinks}`);
  console.log(`   Mosaic Section: ${hasMosaic}`);

  report.push({
    item: 'Homepage Status 200 OK',
    pass: home.status === 200
  });
  report.push({
    item: 'Magazine 2.1 Single-Column Headline (Exact match)',
    pass: hasSingleColumnH1
  });
  report.push({
    item: 'Balanced 2-Column Mobile Footer Grid',
    pass: has2ColMobileFooter && hasEditorialLinks
  });
  report.push({
    item: 'Mosaic Hero Story Section Present',
    pass: hasMosaic
  });

  // 2. Homepage Media & Image Delivery
  console.log('\n2. Checking Homepage Hero Mosaic Media Delivery...');
  const mediaUrls = [...home.body.matchAll(/src="(\/media\/[^\"]+)"/g)].map(m => m[1]);
  console.log(`   Found ${mediaUrls.length} media asset(s) on homepage`);
  let mediaPass = true;
  for (const m of mediaUrls.slice(0, 3)) {
    const mRes = await fetchUrl(`${DOMAIN}${m}`);
    console.log(`   Asset ${m} -> HTTP ${mRes.status} (${mRes.headers['content-type']})`);
    if (mRes.status !== 200) mediaPass = false;
  }
  report.push({
    item: 'Hero Mosaic Media Assets Deliver HTTP 200 OK',
    pass: mediaUrls.length > 0 && mediaPass
  });

  // 3. Article 4
  console.log('\n3. Checking Article 4 (/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis)...');
  const art4 = await fetchUrl(`${DOMAIN}/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`);
  const art4H1Count = [...art4.body.matchAll(/<h1[^>]*>/gi)].length;
  console.log(`   Status: ${art4.status} (${art4.duration}ms), <h1> Count: ${art4H1Count}`);
  report.push({
    item: 'Article 4 Status 200 OK',
    pass: art4.status === 200
  });
  report.push({
    item: 'Article 4 Exactly 1 Semantic H1',
    pass: art4H1Count === 1
  });

  // 4. Article C
  console.log('\n4. Checking Article C (/memilih-sistem-shading-luar-rumah-tropis)...');
  const artC = await fetchUrl(`${DOMAIN}/memilih-sistem-shading-luar-rumah-tropis`);
  const artCH1Count = [...artC.body.matchAll(/<h1[^>]*>/gi)].length;
  console.log(`   Status: ${artC.status} (${artC.duration}ms), <h1> Count: ${artCH1Count}`);
  report.push({
    item: 'Article C Status 200 OK',
    pass: artC.status === 200
  });
  report.push({
    item: 'Article C Exactly 1 Semantic H1',
    pass: artCH1Count === 1
  });

  // 5. Article 5
  console.log('\n5. Checking Article 5 (/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia)...');
  const art5 = await fetchUrl(`${DOMAIN}/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia`);
  const art5H1Count = [...art5.body.matchAll(/<h1[^>]*>/gi)].length;
  console.log(`   Status: ${art5.status} (${art5.duration}ms), <h1> Count: ${art5H1Count}`);
  report.push({
    item: 'Article 5 Status 200 OK',
    pass: art5.status === 200
  });
  report.push({
    item: 'Article 5 Exactly 1 Semantic H1',
    pass: art5H1Count === 1
  });

  // 6. Category, Search, Sitemap, RSS
  console.log('\n6. Checking Routes: Category, Search, Sitemap, and RSS...');
  const cat = await fetchUrl(`${DOMAIN}/category/arsitektur`);
  console.log(`   /category/arsitektur: HTTP ${cat.status}`);
  report.push({ item: 'Category Route 200 OK', pass: cat.status === 200 });

  const search = await fetchUrl(`${DOMAIN}/search?q=atap`);
  console.log(`   /search?q=atap: HTTP ${search.status}`);
  report.push({ item: 'Search Route 200 OK', pass: search.status === 200 });

  const sitemapXml = await fetchUrl(`${DOMAIN}/sitemap.xml`);
  console.log(`   /sitemap.xml: HTTP ${sitemapXml.status} (${sitemapXml.headers['content-type']})`);
  report.push({
    item: 'Sitemap XML 200 OK',
    pass: sitemapXml.status === 200 && (sitemapXml.headers['content-type'] || '').includes('xml')
  });

  const sitemapHtml = await fetchUrl(`${DOMAIN}/sitemap`);
  console.log(`   /sitemap: HTTP ${sitemapHtml.status} (${sitemapHtml.headers['content-type']})`);
  report.push({
    item: 'Sitemap HTML 200 OK',
    pass: sitemapHtml.status === 200 && (sitemapHtml.headers['content-type'] || '').includes('html')
  });

  const rss = await fetchUrl(`${DOMAIN}/rss.xml`);
  console.log(`   /rss.xml: HTTP ${rss.status}`);
  report.push({ item: 'RSS XML 200 OK', pass: rss.status === 200 });

  // 7. Security Headers & 404 Quarantine
  console.log('\n7. Checking Security Headers & 404 Boundary...');
  const notFound = await fetchUrl(`${DOMAIN}/route-that-does-not-exist-at-all-404`);
  console.log(`   404 Fallback: HTTP ${notFound.status}`);
  report.push({ item: '404 Invariant Protected', pass: notFound.status === 404 });

  const h = home.headers;
  const hasHsts = Boolean(h['strict-transport-security']);
  const hasNosniff = h['x-content-type-options'] === 'nosniff';
  const hasSameOrigin = h['x-frame-options'] === 'SAMEORIGIN';
  console.log(`   HSTS: ${h['strict-transport-security']}`);
  console.log(`   X-Content-Type-Options: ${h['x-content-type-options']}`);
  console.log(`   X-Frame-Options: ${h['x-frame-options']}`);
  report.push({
    item: 'Active Security Headers (HSTS, nosniff, SAMEORIGIN)',
    pass: hasHsts && hasNosniff && hasSameOrigin
  });

  // Summary
  console.log('\n================================================================');
  console.log('  LIVE PRODUCTION VERIFICATION SUMMARY');
  console.log('================================================================');
  let allPass = true;
  for (const r of report) {
    console.log(`  ${r.pass ? '✅ PASS' : '❌ FAIL'}: ${r.item}`);
    if (!r.pass) allPass = false;
  }
  console.log('================================================================\n');

  if (allPass) {
    console.log('🚀 RESULT: ALL LIVE PRODUCTION VERIFICATIONS PASSED (100%)');
  } else {
    console.error('❌ RESULT: SOME VERIFICATIONS FAILED');
    process.exit(1);
  }
}

runLiveVerification().catch(err => {
  console.error('VERIFICATION CRASH:', err);
  process.exit(1);
});
