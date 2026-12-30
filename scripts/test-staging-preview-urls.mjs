/**
 * scripts/test-staging-preview-urls.mjs
 * Test generation and fetch of Staging Reader Preview URLs for all 4 articles.
 */

import { createReaderPreviewToken } from '../src/lib/auth.ts';

const articles = [
  { id: 10030, slug: 'panduan-memilih-smart-lock-pintu-utama-rumah', title: 'Smart Lock' },
  { id: 10031, slug: 'cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan', title: 'Layering Pencahayaan' },
  { id: 10032, slug: 'panduan-teknik-mengecat-color-drenching-ruang-tamu', title: 'Color Drenching' },
  { id: 10033, slug: 'tips-memilih-sofa-ruang-keluarga-tahan-lama-dan-nyaman', title: 'Sofa Ruang Keluarga' }
];

console.log('Generating tokens and testing HTTP status against staging worker...\n');

for (const a of articles) {
  // Use 7-day TTL (604800s) so Owner has ample time to review
  const token = await createReaderPreviewToken(a.slug, a.id, undefined, 604800);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${a.slug}?preview_token=${token}`;
  
  console.log(`Checking [${a.id}] ${a.title}:`);
  console.log(`URL: ${previewUrl}`);
  
  try {
    const res = await fetch(previewUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    console.log(`Status: ${res.status} ${res.statusText}`);
    const text = await res.text();
    console.log(`Response length: ${text.length} chars`);
    
    // Check if it's the article or a 404 or login redirect
    const hasTitle = text.includes(a.slug) || text.includes(a.title) || text.toLowerCase().includes(a.title.toLowerCase().slice(0, 20));
    const isLogin = text.includes('Login') && text.includes('password');
    const is404 = res.status === 404 || text.includes('Halaman Tidak Ditemukan');
    
    console.log(`Has Title/Slug in Body: ${hasTitle}`);
    console.log(`Is Login Page: ${isLogin}`);
    console.log(`Is 404 Page: ${is404}`);
  } catch (err) {
    console.error(`Fetch error:`, err.message);
  }
  console.log('----------------------------------------------------------------\n');
}
