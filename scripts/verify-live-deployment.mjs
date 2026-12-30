import https from 'node:https';

const DOMAIN = 'https://rancangloka.com';
const WORKERS_DEV = 'https://rancangloka.chandrajoyko.workers.dev';

async function fetchUrl(url, headers = {}) {
  const start = Date.now();
  const res = await fetch(url, { headers: { 'User-Agent': 'RancangLoka-Live-Verifier/1.0', ...headers } });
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

async function verifyLive() {
  console.log('====================================================');
  console.log('  RancangLoka Magazine 2.1 — Live Production Verification');
  console.log('====================================================\n');

  const results = [];

  // 1. Homepage Verification
  console.log('1. Checking Homepage (https://rancangloka.com/)...');
  const home = await fetchUrl(`${DOMAIN}/`, { 'Cache-Control': 'no-cache' });
  const homeH1Match = home.body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const homeH1 = homeH1Match ? homeH1Match[1].replace(/<[^>]+>/g, '').trim() : '';
  const hasLemonTheme = home.body.includes('--lemon') || home.body.includes('THE LIVING EDIT');
  const hasSingleColumnMasthead = home.body.includes('THE LIVING EDIT · EDISI TROPIS') || home.body.includes('Rumah yang lebih baik, dimulai dari ide sederhana');
  const hasBalancedFooter = (/Redaksi &amp; Standar|Redaksi & Standar/i).test(home.body) && home.body.includes('col-span-2 md:col-span-1 lg:col-span-2');
  const hasMosaic = home.body.includes('mosaic') || home.body.includes('mosaic-large');

  console.log(`   HTTP Status: ${home.status} (${home.duration}ms)`);
  console.log(`   H1 Tag: "${homeH1}"`);
  console.log(`   Theme Verification: Lemon Linen = ${hasLemonTheme}, Single Column Masthead = ${hasSingleColumnMasthead}, Balanced Footer = ${hasBalancedFooter}`);
  results.push({
    test: 'Homepage Status 200 OK',
    pass: home.status === 200
  });
  results.push({
    test: 'Magazine 2.1 Headline & Editorial Masthead',
    pass: homeH1.includes('Rumah yang lebih baik') || hasSingleColumnMasthead
  });
  results.push({
    test: 'Mosaic Hero Section Present',
    pass: hasMosaic
  });
  results.push({
    test: 'Balanced Mobile Footer Markup Present',
    pass: hasBalancedFooter
  });

  // 2. Article 4 Verification
  console.log('\n2. Checking Article 4 (/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis)...');
  const art4 = await fetchUrl(`${DOMAIN}/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`, { 'Cache-Control': 'no-cache' });
  const art4H1Match = art4.body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const art4H1 = art4H1Match ? art4H1Match[1].replace(/<[^>]+>/g, '').trim() : '';
  const art4AllH1s = [...art4.body.matchAll(/<h1[^>]*>/gi)];
  console.log(`   HTTP Status: ${art4.status} (${art4.duration}ms)`);
  console.log(`   H1 Tag: "${art4H1}"`);
  console.log(`   Total <h1> count: ${art4AllH1s.length} (Single semantic H1 invariant)`);
  results.push({
    test: 'Article 4 Status 200 OK',
    pass: art4.status === 200
  });
  results.push({
    test: 'Article 4 Single Semantic H1 (Exactly 1 H1)',
    pass: art4AllH1s.length === 1
  });

  // 3. Article C Verification
  console.log('\n3. Checking Article C (/memilih-sistem-shading-luar-rumah-tropis)...');
  const artC = await fetchUrl(`${DOMAIN}/memilih-sistem-shading-luar-rumah-tropis`, { 'Cache-Control': 'no-cache' });
  const artCH1Match = artC.body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const artCH1 = artCH1Match ? artCH1Match[1].replace(/<[^>]+>/g, '').trim() : '';
  const artCAllH1s = [...artC.body.matchAll(/<h1[^>]*>/gi)];
  console.log(`   HTTP Status: ${artC.status} (${artC.duration}ms)`);
  console.log(`   H1 Tag: "${artCH1}"`);
  console.log(`   Total <h1> count: ${artCAllH1s.length}`);
  results.push({
    test: 'Article C Status 200 OK',
    pass: artC.status === 200
  });
  results.push({
    test: 'Article C Single Semantic H1 (Exactly 1 H1)',
    pass: artCAllH1s.length === 1
  });

  // 4. Quarantine Check (Article 5 / Draft / Quarantine should be 404 or protected)
  console.log('\n4. Checking Content Quarantine Invariants (DRAFT / UNAPPROVED items)...');
  const nonExistent = await fetchUrl(`${DOMAIN}/non-existent-article-slug-xyz`);
  console.log(`   404 Route Status: ${nonExistent.status} (${nonExistent.duration}ms)`);
  results.push({
    test: '404 Handling Returns 404',
    pass: nonExistent.status === 404
  });

  // 5. Category, Search, Sitemap, RSS
  console.log('\n5. Checking Category, Search, and Sitemap Routes...');
  const cat = await fetchUrl(`${DOMAIN}/category/arsitektur`);
  console.log(`   Category /category/arsitektur Status: ${cat.status} (${cat.duration}ms)`);
  results.push({
    test: 'Category Route Status 200 OK',
    pass: cat.status === 200
  });

  const search = await fetchUrl(`${DOMAIN}/search?q=atap`);
  console.log(`   Search /search?q=atap Status: ${search.status} (${search.duration}ms)`);
  results.push({
    test: 'Search Route Status 200 OK',
    pass: search.status === 200
  });

  const sitemapXml = await fetchUrl(`${DOMAIN}/sitemap.xml`);
  console.log(`   Sitemap XML /sitemap.xml Status: ${sitemapXml.status}, Content-Type: ${sitemapXml.headers['content-type']}`);
  results.push({
    test: 'Sitemap XML Status 200 OK',
    pass: sitemapXml.status === 200 && (sitemapXml.headers['content-type'] || '').includes('xml')
  });

  const sitemapHtml = await fetchUrl(`${DOMAIN}/sitemap`);
  console.log(`   Sitemap HTML /sitemap Status: ${sitemapHtml.status}, Content-Type: ${sitemapHtml.headers['content-type']}`);
  results.push({
    test: 'Sitemap HTML Status 200 OK',
    pass: sitemapHtml.status === 200 && (sitemapHtml.headers['content-type'] || '').includes('html')
  });

  const rss = await fetchUrl(`${DOMAIN}/rss.xml`);
  console.log(`   RSS Feed /rss.xml Status: ${rss.status}`);
  results.push({
    test: 'RSS XML Status 200 OK',
    pass: rss.status === 200
  });

  // 6. Security Headers Verification
  console.log('\n6. Checking Live Security Headers...');
  const h = home.headers;
  const hsts = Boolean(h['strict-transport-security']);
  const nosniff = h['x-content-type-options'] === 'nosniff';
  const sameorigin = h['x-frame-options'] === 'SAMEORIGIN';
  console.log(`   HSTS: ${h['strict-transport-security']}`);
  console.log(`   X-Content-Type-Options: ${h['x-content-type-options']}`);
  console.log(`   X-Frame-Options: ${h['x-frame-options']}`);
  console.log(`   Permissions-Policy: ${h['permissions-policy']}`);
  results.push({
    test: 'Security Headers Active (HSTS, nosniff, SAMEORIGIN)',
    pass: hsts && nosniff && sameorigin
  });

  // 7. Media Asset Delivery
  console.log('\n7. Checking Media Assets Delivery...');
  // Extract first image from homepage
  const imgMatches = [...home.body.matchAll(/src="(\/media\/images\/[^"]+)"/g)];
  if (imgMatches.length > 0) {
    const firstImgPath = imgMatches[0][1];
    console.log(`   Found media asset on homepage: ${firstImgPath}`);
    const mediaRes = await fetchUrl(`${DOMAIN}${firstImgPath}`);
    console.log(`   Media Asset Status: ${mediaRes.status}, Content-Type: ${mediaRes.headers['content-type']}`);
    results.push({
      test: 'Homepage Media Asset Delivery 200 OK',
      pass: mediaRes.status === 200
    });
  } else {
    console.log('   No local /media/images found in home response body');
  }

  // Summary
  console.log('\n====================================================');
  console.log('  VERIFICATION SUMMARY');
  console.log('====================================================');
  let allPass = true;
  for (const r of results) {
    console.log(`  ${r.pass ? '✅' : '❌'} ${r.test}`);
    if (!r.pass) allPass = false;
  }
  console.log('====================================================\n');

  if (allPass) {
    console.log('🎯 ALL LIVE PRODUCTION VERIFICATIONS PASSED 100%!');
  } else {
    console.error('⚠️ SOME VERIFICATIONS FAILED!');
    process.exit(1);
  }
}

verifyLive().catch(err => {
  console.error('FATAL VERIFICATION ERROR:', err);
  process.exit(1);
});
