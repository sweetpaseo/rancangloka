import { createReaderPreviewToken } from '../src/lib/auth.ts';

const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';
const ID = 11;

async function main() {
  const token = await createReaderPreviewToken(SLUG, ID, { ENVIRONMENT: 'staging' }, 86400);
  console.log('Created Reader Preview Token:', token);

  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?preview_token=${token}&mode=reader`;
  console.log('Testing Preview URL:', previewUrl);

  const res = await fetch(previewUrl, { redirect: 'manual' });
  console.log('HTTP Status:', res.status);
  const text = await res.text();

  console.log('Headers:');
  for (const [k, v] of res.headers.entries()) {
    if (k.toLowerCase().includes('cache') || k.toLowerCase().includes('robots') || k.toLowerCase().includes('referrer')) {
      console.log(`  ${k}: ${v}`);
    }
  }

  console.log('\nContent Checks:');
  console.log('- Contains Title ("Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia?")?:', text.includes('Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia?'));
  console.log('- Contains 404 / "Halaman Tidak Ditemukan"?:', text.includes('Halaman Tidak Ditemukan'));
  console.log('- Contains id="article-body"?:', text.includes('id="article-body"'));
  console.log('- Contains First Sentence with Keyword?:', text.includes('Insulasi aluminium foil atap berfungsi menahan panas'));
  console.log('- Contains Closing Sentence with Keyword?:', text.includes('efektivitas insulasi aluminium foil atap'));
  console.log('- Contains Cover Image (/media/articles/10012/derivatives/art10012_cover_kling_watermarked.webp)?:', text.includes('/media/articles/10012/derivatives/art10012_cover_kling_watermarked.webp'));
  console.log('- Contains Inline 1 Image (art10012_inline1_v2_material_watermarked.webp)?:', text.includes('art10012_inline1_v2_material_watermarked.webp'));
  console.log('- Contains Inline 3 Image (art10012_inline3_v2_ventilation_watermarked.webp)?:', text.includes('art10012_inline3_v2_ventilation_watermarked.webp'));
  console.log('- Strictly Excludes Rejected Inline 2?:', !text.includes('inline2'));
}

main().catch(console.error);
