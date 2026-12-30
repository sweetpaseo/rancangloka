import { createAdminSessionToken } from '../src/lib/auth.ts';

async function testTokenInUrl() {
  const token = await createAdminSessionToken();
  const readerUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah?mode=reader&token=${token}`;
  const res = await fetch(readerUrl, { redirect: 'manual' });
  console.log('Reader Preview with ?token=... Status:', res.status);
  const text = await res.text();
  console.log('Reader Preview Has Article Title?', text.includes('Lantai SPC vs Vinyl (LVP)'));
  console.log('Reader Preview Has 404?', text.includes('Halaman Tidak Ditemukan'));
  console.log('Reader Preview Has id="article-body"?', text.includes('id="article-body"'));

  const publicUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah?token=${token}`;
  const resPub = await fetch(publicUrl, { redirect: 'manual' });
  console.log('Public URL with ?token=... Status:', resPub.status);
  const textPub = await resPub.text();
  console.log('Public URL Has Article Title?', textPub.includes('Lantai SPC vs Vinyl (LVP)'));
  console.log('Public URL Has 404?', textPub.includes('Halaman Tidak Ditemukan'));
  console.log('Public URL Has id="article-body"?', textPub.includes('id="article-body"'));
}

testTokenInUrl();
