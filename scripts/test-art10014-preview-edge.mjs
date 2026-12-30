import { createReaderPreviewToken } from '../src/lib/auth.ts';

const SLUG = 'menata-dapur-segitiga-kerja-rumah-mungil';
const ID = 13;

async function main() {
  const token = await createReaderPreviewToken(SLUG, ID, { ENVIRONMENT: 'staging' }, 86400);
  console.log('Created Reader Preview Token for #10014:', token);

  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?preview_token=${token}&mode=reader`;
  console.log('Testing Preview URL for #10014:', previewUrl);

  const res = await fetch(previewUrl, { redirect: 'manual' });
  console.log('HTTP Status:', res.status);
  const text = await res.text();

  console.log('\nContent Checks for #10014:');
  console.log('- Contains Title ("Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien")?:', text.includes('Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien'));
  console.log('- Contains 404 / "Halaman Tidak Ditemukan"?:', text.includes('Halaman Tidak Ditemukan'));
  console.log('- Contains id="article-body"?:', text.includes('id="article-body"'));
  console.log('- Contains First Sentence with Keyword?:', text.includes('menata dapur segitiga kerja'));
  console.log('- Contains Closing Sentence with Keyword?:', text.includes('keberhasilan menata dapur segitiga kerja'));
  console.log('- Featured Image in D1:', text.includes('featured-image') ? 'Present' : 'Not set (Expected, waiting for media)');
}

main().catch(console.error);
