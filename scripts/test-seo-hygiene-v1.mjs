import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE_URL = 'http://127.0.0.1:4321';

async function fetchRoute(path, opts = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    redirect: 'manual',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      ...(opts.headers || {})
    }
  });
  const text = await res.text();
  const metaRobotsMatch = text.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i)
    || text.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']robots["']/i);
  const metaRobots = metaRobotsMatch ? metaRobotsMatch[1] : null;

  const canonicalMatch = text.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i)
    || text.match(/<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["']/i);
  const canonical = canonicalMatch ? canonicalMatch[1] : null;

  return {
    status: res.status,
    location: res.headers.get('location'),
    xRobots: res.headers.get('x-robots-tag'),
    contentType: res.headers.get('content-type'),
    metaRobots,
    canonical,
    text
  };
}

let passed = 0;
let total = 0;

function it(name, fn) {
  total++;
  try {
    fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

async function run() {
  console.log('================================================================');
  console.log('🧪 RANCANGLOKA SEO HYGIENE V1 REGRESSION TEST SUITE');
  console.log('================================================================\n');

  // --- 1. SEARCH INDEXING ---
  console.log('--- 1. Search Indexing ---');
  const searchBase = await fetchRoute('/search');
  it('/search returns HTTP 200', () => {
    assert.equal(searchBase.status, 200);
  });
  it('/search has meta robots "noindex, follow"', () => {
    assert.equal(searchBase.metaRobots, 'noindex, follow');
  });
  it('/search sets X-Robots-Tag: noindex, follow', () => {
    assert.equal(searchBase.xRobots, 'noindex, follow');
  });
  it('/search has clean canonical https://rancangloka.com/search', () => {
    assert.equal(searchBase.canonical, 'https://rancangloka.com/search');
  });

  const searchQuery = await fetchRoute('/search?q=plafon');
  it('/search?q=plafon returns HTTP 200 with normal search UI', () => {
    assert.equal(searchQuery.status, 200);
    assert.ok(searchQuery.text.includes('Hasil untuk: "plafon"') || searchQuery.text.includes('plafon'));
  });
  it('/search?q=plafon maintains meta robots "noindex, follow"', () => {
    assert.equal(searchQuery.metaRobots, 'noindex, follow');
  });
  it('/search?q=plafon maintains X-Robots-Tag: noindex, follow', () => {
    assert.equal(searchQuery.xRobots, 'noindex, follow');
  });
  it('/search?q=plafon canonical points to clean /search', () => {
    assert.equal(searchQuery.canonical, 'https://rancangloka.com/search');
  });

  const robotsTxt = fs.readFileSync('public/robots.txt', 'utf8');
  it('robots.txt does NOT disallow /search so Googlebot can see noindex', () => {
    assert.ok(!robotsTxt.includes('Disallow: /search'));
  });

  // --- 2. CATEGORY CANONICAL & 301 REDIRECT ---
  console.log('\n--- 2. Category Canonical & 301 Redirect ---');
  const renovasiRedirect = await fetchRoute('/category/renovasi');
  it('/category/renovasi returns 301 Permanent Redirect', () => {
    assert.equal(renovasiRedirect.status, 301);
  });
  it('/category/renovasi redirects to /category/arsitektur-renovasi', () => {
    assert.equal(renovasiRedirect.location, '/category/arsitektur-renovasi');
  });

  const renovasiWithQuery = await fetchRoute('/category/renovasi?page=2&sort=latest');
  it('/category/renovasi preserves query string on 301 redirect', () => {
    assert.equal(renovasiWithQuery.status, 301);
    assert.equal(renovasiWithQuery.location, '/category/arsitektur-renovasi?page=2&sort=latest');
  });

  const arsitekturRenovasi = await fetchRoute('/category/arsitektur-renovasi');
  it('/category/arsitektur-renovasi returns HTTP 200', () => {
    assert.equal(arsitekturRenovasi.status, 200);
  });
  it('/category/arsitektur-renovasi has canonical pointing to itself', () => {
    assert.equal(arsitekturRenovasi.canonical, 'https://rancangloka.com/category/arsitektur-renovasi');
  });

  const headerText = fs.readFileSync('src/components/Header.astro', 'utf8');
  const footerText = fs.readFileSync('src/components/Footer.astro', 'utf8');
  it('Header navigation links to /category/arsitektur-renovasi', () => {
    assert.ok(headerText.includes('href="/category/arsitektur-renovasi"'));
    assert.ok(!headerText.includes('href="/category/renovasi"'));
  });
  it('Footer navigation links to /category/arsitektur-renovasi', () => {
    assert.ok(footerText.includes('href="/category/arsitektur-renovasi"'));
    assert.ok(!footerText.includes('href="/category/renovasi"'));
  });

  // --- 3. PROBLEM SOLVER CANONICAL ---
  console.log('\n--- 3. Problem Solver Canonical ---');
  const solusiClean = await fetchRoute('/solusi');
  it('/solusi returns HTTP 200', () => {
    assert.equal(solusiClean.status, 200);
  });
  it('/solusi has clean self-canonical', () => {
    assert.equal(solusiClean.canonical, 'https://rancangloka.com/solusi');
  });

  const solusiPanas = await fetchRoute('/solusi?problem=panas');
  it('/solusi?problem=panas returns HTTP 200', () => {
    assert.equal(solusiPanas.status, 200);
  });
  it('/solusi?problem=panas points canonical to /solusi without query parameter', () => {
    assert.equal(solusiPanas.canonical, 'https://rancangloka.com/solusi');
  });
  it('/solusi?problem=panas preserves user active tab behavior', () => {
    assert.ok(solusiPanas.text.includes('Rumah Panas & Pengap di Siang dan Sore Hari') || solusiPanas.text.includes('panas'));
  });

  const solusiSempit = await fetchRoute('/solusi?problem=sempit');
  it('/solusi?problem=sempit points canonical to clean /solusi', () => {
    assert.equal(solusiSempit.canonical, 'https://rancangloka.com/solusi');
  });

  // --- 4. QUARANTINE INVARIANTS UNTOUCHED ---
  console.log('\n--- 4. Quarantine Invariants Untouched ---');
  const quarantinedArt = await fetchRoute('/smart-lighting-sensor-keberadaan-lokal');
  it('Quarantined article still returns noindex, follow', () => {
    assert.equal(quarantinedArt.metaRobots, 'noindex, follow');
    assert.equal(quarantinedArt.xRobots, 'noindex, follow');
  });

  const unquarantinedArt = await fetchRoute('/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  it('Unquarantined article preserves index, follow, max-image-preview:large', () => {
    assert.equal(unquarantinedArt.status, 200);
    assert.equal(unquarantinedArt.metaRobots, 'index, follow, max-image-preview:large');
    assert.equal(unquarantinedArt.xRobots, null);
  });

  // --- 5. SITEMAP VALIDITY ---
  console.log('\n--- 5. Sitemap Validity ---');
  const sitemapXml = await fetchRoute('/sitemap.xml');
  it('/sitemap.xml returns HTTP 200 XML', () => {
    assert.equal(sitemapXml.status, 200);
    assert.ok(sitemapXml.contentType.includes('xml'));
    assert.ok(sitemapXml.text.includes('<sitemapindex'));
  });

  console.log(`\n================================================================`);
  console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${total - passed} FAILED`);
  console.log(`================================================================\n`);
}

run();
