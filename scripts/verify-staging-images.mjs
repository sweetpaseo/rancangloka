import { createAdminSessionToken } from '../src/lib/auth.ts';

async function checkUrl(slug, name) {
  const token = await createAdminSessionToken();
  const res = await fetch(`https://rancangloka-staging.chandrajoyko.workers.dev/${slug}`, {
    headers: { 'Cookie': `admin_session=${token}` }
  });
  console.log(`\n=== ${name} (${slug}) ===`);
  console.log(`HTTP Status: ${res.status}`);
  const html = await res.text();
  const figureRegex = /<figure[^>]*>[\s\S]*?<\/figure>/gi;
  const figures = html.match(figureRegex) || [];
  console.log(`Total figures found: ${figures.length}`);

  let idx = 1;
  for (const f of figures) {
    const srcMatch = f.match(/src="([^"]+)"/i);
    const altMatch = f.match(/alt="([^"]+)"/i);
    const src = srcMatch ? srcMatch[1] : null;
    const alt = altMatch ? altMatch[1] : null;
    console.log(`Figure #${idx}:`);
    console.log(`  src: ${src}`);
    console.log(`  alt: ${alt}`);
    if (src) {
      const url = src.startsWith('http') ? src : `https://rancangloka-staging.chandrajoyko.workers.dev${src}`;
      const imgRes = await fetch(url);
      console.log(`  HTTP status: ${imgRes.status} (${imgRes.headers.get('content-type')})`);
    }
    idx++;
  }
}

async function main() {
  await checkUrl('memilih-waterproofing-dak-beton-rumah-bocor', 'Article #10018');
  await checkUrl('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 'Article #10017');
}

main().catch(console.error);
