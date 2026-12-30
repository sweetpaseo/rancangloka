import { createAdminSessionToken } from '../src/lib/auth.ts';

async function testImages() {
  const token = await createAdminSessionToken();
  const url = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah?mode=reader';
  const res = await fetch(url, { headers: { 'Cookie': 'admin_session=' + token } });
  const html = await res.text();
  console.log('HTTP Status:', res.status);
  
  const imgMatches = [...html.matchAll(/<img[^>]+src="([^"]+)"[^>]*>/g)].map(m => m[1]);
  console.log('Total img tags in preview:', imgMatches.length);
  imgMatches.forEach((src, idx) => console.log(`  [${idx + 1}] ${src}`));

  const hasCover = html.includes('art10013_cover_spacejoy_watermarked.webp');
  const hasInline1 = html.includes('art10013_inline1_spc_vs_lvp_macro_watermarked.webp');
  const hasInline2 = html.includes('art10013_inline2_laminate_installation_watermarked.webp');
  const hasInline3 = html.includes('art10013_inline3_sunlit_interior_watermarked.webp');
  const has404 = html.includes('Halaman Tidak Ditemukan');
  const hasTitle = html.includes('Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?');

  console.log('Has Title?', hasTitle);
  console.log('Has 404 text?', has404);
  console.log('Has Cover?', hasCover);
  console.log('Has Inline 1?', hasInline1);
  console.log('Has Inline 2?', hasInline2);
  console.log('Has Inline 3?', hasInline3);
}

testImages();
