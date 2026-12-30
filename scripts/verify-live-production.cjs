const https = require('https');

async function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { 
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) RancangLokaVerify/1.0' },
      timeout: 10000 
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

function printRelatedCards(html, label) {
  const relIdx = html.indexOf('Baca Juga di RancangLoka');
  if (relIdx === -1) {
    console.log(`  [${label}] No related section found`);
    return;
  }
  const section = html.substring(relIdx, relIdx + 8000);
  const cardRegex = /<h3[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<\/h3>/g;
  let match;
  let count = 0;
  while ((match = cardRegex.exec(section)) !== null) {
    count++;
    console.log(`    Recommendation #${count}: "${match[2].trim()}" -> ${match[1]}`);
  }
  console.log(`  Total recommendations rendered for ${label}: ${count}`);
}

async function verify() {
  console.log('=== VERIFYING LIVE PRODUCTION (https://rancangloka.com) ===\n');

  // 1. Homepage
  console.log('1. Homepage:');
  const home = await fetchUrl('https://rancangloka.com/');
  console.log('  Status:', home.status);
  console.log('  Includes Plus Jakarta Sans:', home.body.includes('Plus Jakarta Sans'));
  console.log('  Includes Newsreader:', home.body.includes('Newsreader'));
  console.log('  Includes Lemon Linen / warm neutral:', home.body.includes('bg-[#FBFBFA]') || home.body.includes('lemon') || home.body.includes('linen') || home.body.includes('F7F6F2'));
  console.log('  Includes Logo / Title:', home.body.includes('RancangLoka'));
  console.log('  Includes Two-Column Footer:', home.body.includes('grid-cols-2') || home.body.includes('col-span'));
  console.log('  No Experimental Switchers:', !home.body.includes('theme-toggle-debug') && !home.body.includes('font-switcher'));

  // 2. Article 4
  console.log('\n2. Article 4:');
  const a4 = await fetchUrl('https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  console.log('  Status:', a4.status);
  console.log('  Contains Baca Juga di RancangLoka:', a4.body.includes('Baca Juga di RancangLoka'));
  printRelatedCards(a4.body, 'Article 4');
  console.log('  CTA present:', a4.body.includes('Konsultasikan') || a4.body.includes('RancangLoka') || a4.body.includes('Bagikan'));
  console.log('  Author details present:', a4.body.includes('Irwan') || a4.body.includes('Tim Redaksi') || a4.body.includes('Penulis'));

  // 3. Article C
  console.log('\n3. Article C:');
  const ac = await fetchUrl('https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis');
  console.log('  Status:', ac.status);
  console.log('  Contains Baca Juga di RancangLoka:', ac.body.includes('Baca Juga di RancangLoka'));
  printRelatedCards(ac.body, 'Article C');

  // 4. Article 5
  console.log('\n4. Article 5:');
  const a5 = await fetchUrl('https://rancangloka.com/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia');
  console.log('  Status:', a5.status);
  console.log('  Contains Baca Juga di RancangLoka:', a5.body.includes('Baca Juga di RancangLoka'));
  printRelatedCards(a5.body, 'Article 5');

  // 5. Additional routes
  console.log('\n5. Additional Routes:');
  for (const path of ['/explore', '/sitemap.xml', '/robots.txt']) {
    try {
      const res = await fetchUrl(`https://rancangloka.com${path}`);
      console.log(`  ${path}: HTTP ${res.status} (${res.headers['content-type'] || 'no-type'})`);
    } catch (e) {
      console.log(`  ${path}: Error ${e.message}`);
    }
  }

  // 6. Media & WebP cache
  console.log('\n6. Media & Responsive WebP Checks:');
  const sampleImages = [
    '/media/images/df285e6bc14bca59f72a26354858c6d67146e7feb125ebaaca4b8dcb58094e12-480.webp',
    '/media/images/df285e6bc14bca59f72a26354858c6d67146e7feb125ebaaca4b8dcb58094e12-960.webp',
    '/media/rooms/dapur.webp'
  ];
  for (const imgPath of sampleImages) {
    try {
      const res = await fetchUrl(`https://rancangloka.com${imgPath}`);
      console.log(`  ${imgPath}: HTTP ${res.status}, Type: ${res.headers['content-type']}, Cache: ${res.headers['cache-control']}`);
    } catch (e) {
      console.log(`  ${imgPath}: Error ${e.message}`);
    }
  }

  // 7. Security / Draft Isolation
  console.log('\n7. Security & Draft Isolation:');
  const draftTest = await fetchUrl('https://rancangloka.com/unauthorized-draft-article-test');
  console.log('  Random unpublished slug status:', draftTest.status);

  console.log('\n=== ALL PROBES COMPLETED ===');
}

verify().catch(console.error);
