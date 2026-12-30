import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

async function main() {
  console.log('=== STARTING ART10017 STAGING CONSISTENCY FIX ===');

  const manuscriptPath = path.resolve('storage/masters/art10017/manuscript_clean_revised.md');
  let content = fs.readFileSync(manuscriptPath, 'utf8');

  // 1. Precise STC tested assembly (GA-600 / ASTM E90) and clarification that STC is not field dB
  const oldStcBlock = 'Namun, kamu perlu memahami batas realistisnya. Dalam pengujian laboratorium standar seperti ASTM E90, susunan partisi gipsum berinsulasi meraih peringkat Sound Transmission Class (STC) 45 hingga 48. Perlu dicatat, STC adalah angka peringkat mutu rambatan suara laboratorium, bukan desibel peredaman langsung di lapangan.';
  const newStcBlock = 'Namun, kamu perlu memahami batas realistisnya. Dalam pengujian laboratorium akustik berstandar ASTM E90 (seperti katalog GA-600 Gypsum Association), susunan partisi rangka baja ringan 75 milimeter dengan insulasi wol mineral 50 milimeter serta penutup papan gipsum 12 milimeter di kedua sisi teruji meraih peringkat Sound Transmission Class (STC) 45 hingga 48. Perlu dicatat, STC adalah angka indeks komparasi di ruang uji kedap laboratorium, bukan desibel peredaman langsung di lapangan.';

  // 2. Structural safety correction: remove automatic safety claim, require professional verification
  const oldStructuralBlock = 'Bobot ini jauh lebih ringan dibandingkan dinding pasangan bata merah setengah batu berplester aci tebal 15 sentimeter yang mencapai 150 hingga 200 kg/m², atau bata ringan terplester sekitar 80 kg/m². Penghematan beban struktural ini membuat renovasi loteng atau lantai dua jauh lebih aman.';
  const newStructuralBlock = 'Bobot ini jauh lebih ringan dibandingkan dinding pasangan bata merah setengah batu berplester aci tebal 15 sentimeter yang mencapai 150 hingga 200 kg/m², atau bata ringan terplester sekitar 80 kg/m². Kendati bobotnya jauh lebih ringan, pengurangan beban ini tidak otomatis menjamin renovasi lantai atas aman tanpa perhitungan. Daya dukung struktur balok dan pelat lantai eksisting tetap memerlukan verifikasi teknis tenaga ahli atau insinyur struktur sebelum pekerjaan dimulai.';

  if (!content.includes(oldStcBlock)) {
    console.warn('WARNING: oldStcBlock not found exactly as expected. Checking content...');
  }
  if (!content.includes(oldStructuralBlock)) {
    console.warn('WARNING: oldStructuralBlock not found exactly as expected. Checking content...');
  }

  content = content.replace(oldStcBlock, newStcBlock);
  content = content.replace(oldStructuralBlock, newStructuralBlock);

  fs.writeFileSync(manuscriptPath, content, 'utf8');
  console.log('1. Local manuscript updated.');

  // Render HTML and compute canonical hash
  const renderedHtml = await renderArticleMarkdownSafely(content);
  const contentHash = computeCanonicalContentHash(content);

  const takeaways = JSON.stringify([
    'Partisi drywall kedap suara bekerja dengan sistem massa-rongga-massa yang menyerap getaran suara, bukan mengandalkan dinding tunggal yang beresonansi.',
    'Pengisian rongga rangka menggunakan wol mineral (rockwool atau glasswool 40–60 kg/m³) meniadakan efek resonansi kotak drum dan secara signifikan meningkatkan peringkat redam suara partisi.',
    'Pemasangan resilient channel atau rangka bertingkat (staggered stud) memutus rambatan getaran mekanis langsung antar-sisi dinding.',
    'Penyegelan keliling perimeter menggunakan non-hardening acoustic sealant elastis mencegah kebocoran suara udara yang bisa merusak efektivitas akustik secara drastis.'
  ]);

  const desc = 'Panduan teknis partisi drywall kedap suara antarkamar: prinsip massa-rongga-massa, wol peredam, pemutus jembatan suara, dan segel perimeter tanpa tembok bata.';

  // Generate SQL
  const sqlFile = path.resolve('storage/masters/art10017/fix_consistency_patch.sql');
  const sql = [
    `UPDATE articles SET`,
    `  content_md = '${content.replace(/'/g, "''")}',`,
    `  content_html = '${renderedHtml.replace(/'/g, "''")}',`,
    `  key_takeaways = '${takeaways.replace(/'/g, "''")}',`,
    `  description = '${desc.replace(/'/g, "''")}',`,
    `  content_hash = '${contentHash}',`,
    `  status = 'draft',`,
    `  manual_hold = 1,`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE id = 17;`,
    ``,
    `UPDATE settings SET`,
    `  value = json_set(value, '$.content_hash', '${contentHash}'),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:cara-membuat-partisi-drywall-kedap-suara-antarkamar');`
  ].join('\n');

  fs.writeFileSync(sqlFile, sql, 'utf8');
  console.log('2. SQL patch written to:', sqlFile);

  console.log('3. Applying patch to remote D1 staging database...');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}" --yes`, { stdio: 'inherit' });
  console.log('D1 staging patched successfully.');

  // 4. Verify live HTTP response from signed preview
  console.log('4. Minting signed Reader Preview token and verifying live HTTP response...');
  const token = await createReaderPreviewToken('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 17);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-membuat-partisi-drywall-kedap-suara-antarkamar?preview_token=${token}`;
  console.log('Live Preview URL:', previewUrl);

  const res = await fetch(previewUrl, { headers: { 'Cache-Control': 'no-cache' } });
  const html = await res.text();
  console.log('HTTP Status:', res.status);

  const oldClaimPresent = html.includes('Penghematan beban struktural ini membuat renovasi loteng atau lantai dua jauh lebih aman');
  const newClaimPresent = html.includes('Daya dukung struktur balok dan pelat lantai eksisting tetap memerlukan verifikasi teknis');
  const newStcPresent = html.includes('katalog GA-600 Gypsum Association');

  console.log('\n--- VERIFICATION CHECKS ---');
  console.log('Old structural safety claim in live HTML:', oldClaimPresent ? 'FAIL (STILL PRESENT)' : 'PASS (REMOVED)');
  console.log('New structural verification claim in live HTML:', newClaimPresent ? 'PASS (PRESENT)' : 'FAIL (MISSING)');
  console.log('New STC tested assembly (GA-600) in live HTML:', newStcPresent ? 'PASS (PRESENT)' : 'FAIL (MISSING)');

  // 5. Verify all 5 image URLs from live HTML
  console.log('\n--- IMAGE VERIFICATION FROM LIVE HTML ---');
  const imgMatches = [...html.matchAll(/<img[^>]+src="([^">]+)"[^>]*alt="([^">]*)"/g)];
  console.log(`Found ${imgMatches.length} <img> tags in rendered HTML.`);
  
  const articleImgs = imgMatches.filter(m => m[1].includes('/media/articles/10017/derivatives/'));
  console.log(`Found ${articleImgs.length} article #10017 images:`);
  
  for (let i = 0; i < articleImgs.length; i++) {
    const src = articleImgs[i][1];
    const alt = articleImgs[i][2];
    const fullUrl = src.startsWith('http') ? src : `https://rancangloka-staging.chandrajoyko.workers.dev${src}`;
    const imgRes = await fetch(fullUrl);
    console.log(`[Slot ${i + 1}] HTTP ${imgRes.status} (${imgRes.headers.get('content-length')} bytes) - URL: ${fullUrl}`);
    console.log(`  Alt: ${alt.substring(0, 60)}...`);
  }

  console.log('\n=== COMPLETE ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
