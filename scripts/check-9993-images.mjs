import { createAdminSessionToken } from '../src/lib/auth.ts';

const token = await createAdminSessionToken();

const slug = 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah';
const url = `http://127.0.0.1:4321/admin/preview/${slug}?mode=reader`;
const res = await fetch(url, { headers: { Cookie: `admin_session=${token}` } });
const html = await res.text();

console.log(`SLUG: ${slug} (HTTP ${res.status})`);
const imgMatches = html.match(/<img[^>]+>/gi) || [];
console.log(`Total <img> tags: ${imgMatches.length}`);
imgMatches.forEach((img, i) => {
  const srcMatch = img.match(/src=["']([^"']+)["']/i);
  const altMatch = img.match(/alt=["']([^"']+)["']/i);
  console.log(`  [Img #${i + 1}] src: ${srcMatch ? srcMatch[1] : 'NONE'} | alt: ${altMatch ? altMatch[1].slice(0, 50) : 'NONE'}`);
});
