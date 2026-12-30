import { createAdminSessionToken } from '../src/lib/auth.ts';

async function testStaging() {
  const token = await createAdminSessionToken();
  const slug = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${slug}?mode=reader`;
  console.log('Testing staging preview URL:', previewUrl);

  const res = await fetch(previewUrl, {
    headers: { Cookie: `admin_session=${token}` }
  });

  console.log('HTTP Status:', res.status, res.statusText);
  const text = await res.text();
  console.log('Response length:', text.length);

  const titleMatch = text.match(/<title>([^<]+)<\/title>/);
  console.log('Title:', titleMatch ? titleMatch[1] : 'NONE');

  const imgMatches = [...text.matchAll(/<img[^>]+src=["']([^"']+)["']/g)].map(m => m[1]);
  console.log('Images found in preview HTML (' + imgMatches.length + '):');
  for (const src of imgMatches) {
    console.log(' - ' + src);
  }

  // Also check direct public article route just in case
  const publicUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/${slug}`;
  const pubRes = await fetch(publicUrl);
  console.log('\nPublic URL Status (should be 404 since DRAFT):', pubRes.status);
}

testStaging().catch(e => console.error(e));
