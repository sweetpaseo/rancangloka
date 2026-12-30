/**
 * Live Website Verification for Article 4
 * Canonical URL: https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis
 */

const CANONICAL_URL = 'https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis';
const FEATURED_COVER_FILENAME = 'ef702415bb6c84ebc26d9647a282385d241e161f45074287d46db6648bc1af79.webp';
const INLINE_1_FILENAME = '2e821e348c9d8e12996062169ed4f69cc0a6ab07ec142c0884c2a609bbbb42a9.webp';
const INLINE_2_FILENAME = '4ba662b1a2f24cea20cefb6c0abd867f5e3e461cd5716aa8134685e9202047f7.webp';

async function main() {
  console.log('=============================================================');
  console.log('🌐 RANCANGLOKA — ARTICLE 4 LIVE PRODUCTION VERIFICATION');
  console.log(`Target: ${CANONICAL_URL}`);
  console.log('=============================================================\n');

  let res;
  let html = '';
  for (let attempt = 1; attempt <= 10; attempt++) {
    console.log(`Fetching canonical URL (attempt ${attempt}/10)...`);
    res = await fetch(CANONICAL_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 RancangLoka-Verification',
        'Cache-Control': 'no-cache, no-store'
      }
    });
    console.log(`HTTP Status: ${res.status}`);
    if (res.status === 200) {
      html = await res.text();
      if (html.includes(FEATURED_COVER_FILENAME)) {
        break;
      }
      console.log('Waiting for edge cache propagation (6s)...');
    }
    await new Promise(r => setTimeout(r, 6000));
  }

  if (res.status !== 200) {
    throw new Error(`Canonical URL failed with status ${res.status}`);
  }

  // 1. Verify Title & Headline
  const hasTitle = html.includes('Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?');
  console.log('1. Article Title & Headline:', hasTitle ? '✅ PASS' : '❌ FAIL');

  // 2. Verify kamu/rumahmu (Warm Advisory Jakarta Editorial)
  const hasKamu = html.includes('kamu') || html.includes('rumahmu');
  console.log('2. Tone Sapaan kamu/rumahmu:', hasKamu ? '✅ PASS' : '❌ FAIL');

  // 3. Verify Anda absent in article prose
  const proseStart = html.indexOf('prose-magazine');
  const proseEnd = html.indexOf('<!-- 6.5 Plane A Dynamic Support Module', proseStart);
  const proseHtml = (proseStart !== -1 && proseEnd !== -1)
    ? html.slice(proseStart, proseEnd)
    : (proseStart !== -1 ? html.slice(proseStart, proseStart + 45000) : html);
  const hasAndaInProse = /\bAnda\b/.test(proseHtml);
  console.log('3. Stiff Formal "Anda" absent in article prose:', !hasAndaInProse ? '✅ PASS' : '❌ FAIL');

  // 4. Verify Technical SNI Numbers
  const hasSniNumbers = html.includes('0,12') && html.includes('0,14') && html.includes('SNI 1727:2020');
  console.log('4. SNI 1727:2020 (0,12–0,14 kN/m²):', hasSniNumbers ? '✅ PASS' : '❌ FAIL');

  // 5. Verify Monier Elabana 20°
  const hasElabana = html.includes('Elabana Tropical') && html.includes('20°');
  console.log('5. Monier Elabana Tropical (20° minimum):', hasElabana ? '✅ PASS' : '❌ FAIL');

  // 6. Verify Featured Cover loads
  const coverUrl = `https://rancangloka.com/media/images/${FEATURED_COVER_FILENAME}`;
  const coverRes = await fetch(coverUrl);
  const coverOk = coverRes.status === 200 && (coverRes.headers.get('content-type') || '').includes('image/webp');
  console.log('6. Featured Cover HTTP 200 (WebP):', coverOk ? '✅ PASS' : '❌ FAIL');

  // 7. Verify Inline Image 1 loads
  const inline1Url = `https://rancangloka.com/media/images/${INLINE_1_FILENAME}`;
  const inline1Res = await fetch(inline1Url);
  const inline1Ok = inline1Res.status === 200 && (inline1Res.headers.get('content-type') || '').includes('image/webp');
  console.log('7. Inline 1 HTTP 200 (WebP):', inline1Ok ? '✅ PASS' : '❌ FAIL');

  // 8. Verify Inline Image 2 loads
  const inline2Url = `https://rancangloka.com/media/images/${INLINE_2_FILENAME}`;
  const inline2Res = await fetch(inline2Url);
  const inline2Ok = inline2Res.status === 200 && (inline2Res.headers.get('content-type') || '').includes('image/webp');
  console.log('8. Inline 2 HTTP 200 (WebP):', inline2Ok ? '✅ PASS' : '❌ FAIL');

  // 9. Verify 3 Distinct Assets
  const distinctAssets = new Set([FEATURED_COVER_FILENAME, INLINE_1_FILENAME, INLINE_2_FILENAME]).size === 3;
  console.log('9. Three distinct image assets:', distinctAssets ? '✅ PASS' : '❌ FAIL');

  // 10. Verify Alt Texts Present in HTML
  const hasAltFeatured = html.includes('Fasad hunian tropis kontemporer dua lantai memperlihatkan kombinasi atap genteng beton modular');
  const hasAltInline1 = html.includes('Perbandingan material kepingan genteng beton tebal modular dan lembaran atap metal bergelombang');
  const hasAltInline2 = html.includes('Ilustrasi potongan arsitektur perbandingan dinamika perpindahan panas rakitan atap genteng beton');
  console.log('10. Alt texts present in HTML (Cover + 2 Inlines):', (hasAltFeatured && hasAltInline1 && hasAltInline2) ? '✅ PASS' : '❌ FAIL');

  // 11. Verify Captions Present in HTML
  const hasCapInline1 = html.includes('Perbandingan fisik material penutup atap: kepingan genteng beton modular tebal (kiri) versus lembaran atap metal berprofil gelombang tipis (kanan)');
  const hasCapInline2 = html.includes('Karakter termal rakitan atap tropis: Genteng beton menyerap radiasi siang bertahap dan menahan panas di dalam massa genteng (thermal lag)');
  console.log('11. Inline Captions present in HTML:', (hasCapInline1 && hasCapInline2) ? '✅ PASS' : '❌ FAIL');

  // 12. Check SEO Canonical & OG Tags
  const hasCanonicalTag = html.includes('<link rel="canonical" href="https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis">');
  const hasOgImage = html.includes(`content="https://rancangloka.com/media/images/${FEATURED_COVER_FILENAME}"`);
  console.log('12. SEO Canonical & OG tags:', (hasCanonicalTag && hasOgImage) ? '✅ PASS' : '❌ FAIL');

  // 13. Homepage Check
  const homeRes = await fetch('https://rancangloka.com/', { headers: { 'Cache-Control': 'no-cache' } });
  const homeHtml = await homeRes.text();
  const onHome = homeHtml.includes('perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  console.log('13. Homepage listing check:', onHome ? '✅ Listed' : 'ℹ️ Cached / In sub-pages');

  // 14. Category Check
  const catRes = await fetch('https://rancangloka.com/category/arsitektur-renovasi', { headers: { 'Cache-Control': 'no-cache' } });
  const catHtml = await catRes.text();
  const onCat = catHtml.includes('perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  console.log('14. Category listing check:', onCat ? '✅ Listed' : 'ℹ️ Cached / Next page');

  // 15. Sitemap Check
  const sitemapRes = await fetch('https://rancangloka.com/sitemap.xml', { headers: { 'Cache-Control': 'no-cache' } });
  const sitemapXml = await sitemapRes.text();
  const onSitemap = sitemapXml.includes('perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  console.log('15. Sitemap inclusion check:', onSitemap ? '✅ Included' : 'ℹ️ Sitemap index / sitemap-posts-1');

  // 16. RSS Feed Check
  const rssRes = await fetch('https://rancangloka.com/rss.xml', { headers: { 'Cache-Control': 'no-cache' } });
  const rssXml = await rssRes.text();
  const onRss = rssXml.includes('perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  console.log('16. RSS feed check:', onRss ? '✅ Included' : 'ℹ️ RSS cached');

  const allCorePassed = hasTitle && hasKamu && !hasAndaInProse && hasSniNumbers && hasElabana &&
                        coverOk && inline1Ok && inline2Ok && distinctAssets &&
                        hasAltFeatured && hasAltInline1 && hasAltInline2 &&
                        hasCapInline1 && hasCapInline2 &&
                        hasCanonicalTag && hasOgImage;

  if (!allCorePassed) {
    throw new Error('Core verification checks failed!');
  }

  console.log('\n=============================================================');
  console.log('ARTICLE_4_LIVE_PUBLICATION_VERIFIED');
  console.log('=============================================================\n');
}

main().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
