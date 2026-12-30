import { createAdminSessionToken } from '../src/lib/auth.ts';

const token = await createAdminSessionToken();

const slugs = [
  'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
  '7-ide-menata-balkon-rumah-kecil-agar-nyaman',
  'panduan-desain-interior-japandi-ruang-minimalis'
];

for (const slug of slugs) {
  const url = `http://127.0.0.1:4321/admin/preview/${slug}?mode=reader`;
  const res = await fetch(url, { headers: { Cookie: `admin_session=${token}` } });
  const html = await res.text();
  
  console.log(`\n======================================================`);
  console.log(`SLUG: ${slug} (HTTP ${res.status})`);
  
  // Find all images
  const imgMatches = html.match(/<img[^>]+>/gi) || [];
  console.log(`Total <img> tags: ${imgMatches.length}`);
  imgMatches.forEach((img, i) => {
    const srcMatch = img.match(/src=["']([^"']+)["']/i);
    const altMatch = img.match(/alt=["']([^"']+)["']/i);
    console.log(`  [Img #${i + 1}] src: ${srcMatch ? srcMatch[1] : 'NONE'} | alt: ${altMatch ? altMatch[1].slice(0, 50) : 'NONE'}`);
  });

  // Find headings
  const hMatches = html.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi) || [];
  console.log(`Total H2/H3 headings: ${hMatches.length}`);
  hMatches.slice(0, 8).forEach(h => {
    console.log(`  - ${h.replace(/<[^>]+>/g, '').trim()}`);
  });
}
