import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';

async function updateStaging() {
  const manuscriptPath = path.resolve('storage/masters/art10017/manuscript_clean_revised.md');
  let content = fs.readFileSync(manuscriptPath, 'utf8');

  const p11Old = 'Namun, kamu perlu memahami batas realistisnya. Sistem drywall berinsulasi baik di hunian umumnya mencapai Sound Transmission Class (STC) 45 hingga 48 dB, yang efektif meredam percakapan biasa, tetapi dentuman bas musik frekuensi sangat rendah tetap memerlukan mitigasi khusus.';
  const p11New = 'Namun, kamu perlu memahami batas realistisnya. Dalam pengujian laboratorium standar seperti ASTM E90, susunan partisi gipsum berinsulasi meraih peringkat Sound Transmission Class (STC) 45 hingga 48. Perlu dicatat, STC adalah angka peringkat mutu rambatan suara laboratorium, bukan desibel peredaman langsung di lapangan.\n\nNilai peringkat tersebut sangat efektif menyamarkan suara percakapan biasa antarkamar tidur. Namun, getaran dentuman bas frekuensi rendah dari pengeras suara tetap membutuhkan pemutusan rambatan mekanis yang lebih menyeluruh.';

  const p15Old = 'Langkah yang paling menentukan keberhasilan peredaman adalah penyegelan perimeter sambungan partisi dengan lantai, plafon, dan dinding bata eksisting. Celah sekecil satu persen saja di sekeliling partisi dapat menurunkan efektivitas insulasi suara keseluruhan hingga separuhnya.';
  const p15New = 'Langkah yang menentukan keberhasilan peredaman adalah penyegelan perimeter sambungan partisi dengan lantai, plafon, dan dinding eksisting. Dalam kajian akustik bangunan (seperti panduan BRE Digest), celah tanpa segel sekitar satu persen dari luas bidang dapat memangkas potensi insulasi partisi secara drastis karena suara melintas bebas lewat celah udara tersebut.';

  const p23Old = 'Partisi drywall kedap suara sangat layak dipilih saat kamu merenovasi kamar tidur di lantai atas tanpa ingin membebani struktur pelat lantai beton eksisting. Dengan bobot berkisar 25 hingga 35 kg/m², drywall jauh lebih ringan dibandingkan tembok bata yang mencapai 120 kg/m².';
  const p23New = 'Partisi drywall kedap suara sangat layak dipilih saat kamu merenovasi kamar tidur di lantai atas tanpa ingin membebani struktur pelat lantai beton eksisting. Pada luas dinding yang setara, sistem partisi drywall dua lapis berinsulasi berbobot mati sekitar 25 hingga 35 kg/m².\n\nBobot ini jauh lebih ringan dibandingkan dinding pasangan bata merah setengah batu berplester aci tebal 15 sentimeter yang mencapai 150 hingga 200 kg/m², atau bata ringan terplester sekitar 80 kg/m². Penghematan beban struktural ini membuat renovasi loteng atau lantai dua jauh lebih aman.';

  content = content.replace(p11Old, p11New).replace(p15Old, p15New).replace(p23Old, p23New);
  fs.writeFileSync(manuscriptPath, content);
  console.log('Manuscript updated with precise physical claims.');

  const renderedHtml = await renderArticleMarkdownSafely(content);
  const contentHash = computeCanonicalContentHash(content);

  const title = 'Partisi Drywall Kedap Suara: Cara Mengurangi Suara Bising Antarkamar Tanpa Membangun Tembok Bata';
  const slug = 'cara-membuat-partisi-drywall-kedap-suara-antarkamar';

  const desc = 'Panduan teknis partisi drywall kedap suara antarkamar: prinsip massa-rongga-massa, wol peredam, pemutus jembatan suara, dan segel perimeter tanpa tembok bata.';
  const takeaways = JSON.stringify([
    'Partisi drywall kedap suara bekerja dengan sistem massa-rongga-massa yang menyerap getaran suara, bukan mengandalkan dinding tunggal yang beresonansi.',
    'Pengisian rongga rangka menggunakan wol mineral (rockwool atau glasswool 40–60 kg/m³) meniadakan efek kotak drum dan meningkatkan nilai peringkat STC hingga 45-48.',
    'Pemasangan resilient channel atau rangka bertingkat (staggered stud) memutus rambatan getaran mekanis langsung antar-sisi dinding.',
    'Penyegelan keliling perimeter menggunakan non-hardening acoustic sealant elastis mencegah kebocoran suara udara yang bisa merusak efektivitas akustik secara drastis.'
  ]);

  const sqlStatements = [
    `-- Update Factual Prose & Takeaways for Article #10017`,
    `UPDATE articles SET`,
    `  content_md = '${content.replace(/'/g, "''")}',`,
    `  content_html = '${renderedHtml.replace(/'/g, "''")}',`,
    `  key_takeaways = '${takeaways.replace(/'/g, "''")}',`,
    `  description = '${desc.replace(/'/g, "''")}',`,
    `  content_hash = '${contentHash}',`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE id = 17;`,
    ``,
    `-- Correct source_type and provenance for all 5 Kling assets to manual_upload`,
    `UPDATE media_assets SET`,
    `  source_type = 'manual_upload',`,
    `  provenance_json = json_set(provenance_json, '$.pipeline', 'Hermes Master Autonomous Orchestrator (Kling Image 3.0 2K Native)')`,
    `WHERE asset_id LIKE 'ast_cand_10017_%';`,
    ``,
    `-- Update visual manifest content_hash`,
    `UPDATE settings SET`,
    `  value = json_set(value, '$.content_hash', '${contentHash}'),`,
    `  updated_at = CURRENT_TIMESTAMP`,
    `WHERE key IN ('visual_manifest:article:17', 'visual_manifest:slug:cara-membuat-partisi-drywall-kedap-suara-antarkamar');`
  ];

  const sqlFile = path.resolve('storage/masters/art10017/patch_art10017_facts_and_provenance.sql');
  fs.writeFileSync(sqlFile, sqlStatements.join('\n'));

  console.log('Executing SQL patch on staging D1...');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`, { stdio: 'inherit' });
  console.log('Staging updated successfully.');
}

updateStaging().catch(console.error);
