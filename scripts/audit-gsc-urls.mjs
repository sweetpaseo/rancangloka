import fetch from 'node:http';

const urls = [
  'https://rancangloka.com/smart-lighting-sensor-keberadaan-lokal',
  'https://rancangloka.com/sistem-keamanan-rumah-privasi-lokal',
  'https://rancangloka.com/desain-home-office-ergonomis-wfh-produktif',
  'https://rancangloka.com/efek-cerobong-void-rumah-sempit-36',
  'https://rancangloka.com/panduan-material-fasad-kisi-ulin-vs-louver',
  'https://rancangloka.com/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman',
  'https://rancangloka.com/kamar-tidur-yang-benar-benar-mengistirahatkan',
  'https://rancangloka.com/solusi?problem=panas',
  'https://rancangloka.com/category/renovasi',
  'https://rancangloka.com/komparasi',
  'https://rancangloka.com/category-sitemap.xml',
  'https://rancangloka.com/sitemap.xml',
  'https://rancangloka.com/category/eksterior-lanskap',
  'https://rancangloka.com/category/interior-design',
  'https://rancangloka.com/category/material-finishing',
  'https://rancangloka.com/category/sistem-konstruksi-rumah',
  'https://rancangloka.com/category/smart-home',
  'https://rancangloka.com/kebijakan-privasi',
  'https://rancangloka.com/search?q=plafon'
];

async function checkUrl(url) {
  try {
    const res = await globalThis.fetch(url, {
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }
    });
    const xRobots = res.headers.get('x-robots-tag');
    const location = res.headers.get('location');
    const contentType = res.headers.get('content-type');
    const text = await res.text();
    
    // Extract <meta name="robots" ...>
    const metaRobotsMatch = text.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i) 
      || text.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']robots["']/i);
    const metaRobots = metaRobotsMatch ? metaRobotsMatch[1] : null;

    // Extract canonical
    const canonicalMatch = text.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i)
      || text.match(/<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["']/i);
    const canonical = canonicalMatch ? canonicalMatch[1] : null;

    // Title
    const titleMatch = text.match(/<title>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : null;

    // Is it XML?
    const isXml = contentType && contentType.includes('xml');

    return {
      url: url.replace('https://rancangloka.com', ''),
      status: res.status,
      contentType,
      location,
      xRobots,
      metaRobots,
      canonical,
      title: title ? title.slice(0, 50) : null,
      length: text.length
    };
  } catch (err) {
    return { url, error: err.message };
  }
}

async function run() {
  const results = [];
  for (const u of urls) {
    results.push(await checkUrl(u));
  }
  console.log(JSON.stringify(results, null, 2));
}

run();
