import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { evaluateArticleDoD } from '../../src/lib/editorial/article-definition-of-done.ts';
import { renderArticleMarkdownSafely } from '../../src/lib/article/renderer.ts';

const BATCH2_DIR = 'scripts/content-bootstrap/batch-2-morning-production';

// 1. FAQS FOR ARTICLE 11 (Insulasi Foil Atap)
const FAQ_ART11 = [
  {
    question: "Apakah aluminium foil bisa menurunkan suhu ruangan tanpa AC?",
    answer: "Bisa membantu menurunkan suhu ruangan sekitar 2–3°C dengan cara memantulkan radiasi panas matahari dari atap agar tidak merambat ke plafon, asalkan dipasang dengan celah udara minimal 20–25 mm dan rongga atap memiliki ventilasi silang yang lancar."
  },
  {
    question: "Mengapa aluminium foil tidak boleh ditempelkan langsung ke bawah genteng?",
    answer: "Jika ditempel langsung tanpa celah udara, panas dari genteng akan berpindah secara konduksi fisik langsung ke lapisan foil. Aluminium adalah konduktor panas yang sangat baik, sehingga panas justru akan langsung diteruskan ke ruangan di bawahnya."
  },
  {
    question: "Mana yang lebih baik, aluminium foil single side atau double side?",
    answer: "Double side memiliki daya tahan mekanis dan umur pakai yang lebih lama. Namun jika menggunakan single side, pasang sisi mengkilap menghadap ke bawah (ke arah rongga plafon) agar kemampuan memantulkan radiasinya tidak tertutup debu yang mengendap di sisi atas."
  },
  {
    question: "Apakah insulasi atap bisa memicu kelembapan atau kondensasi di plafon?",
    answer: "Bisa terjadi jika rongga atap tertutup rapat tanpa lubang ventilasi keluar (nok berventilasi atau sopi-sopi). Udara lembap tropis yang terperangkap dapat mengembun di permukaan dingin saat malam hari. Kuncinya adalah menjaga ventilasi pembuangan udara panas tetap terbuka."
  }
];

// 2. FAQS FOR ARTICLE 12 (SPC vs Vinyl)
const FAQ_ART12 = [
  {
    question: "Apakah lantai SPC benar-benar 100 persen tahan air dan aman dari banjir?",
    answer: "Secara material, inti batu kapur SPC memang 100 persen kedap air dan tidak akan melengkung atau lapuk saat terendam air. Namun, air yang menggenang tetap bisa merembes melalui celah nat sambungan ke bawah lantai semen dasar dan memicu bau lembap atau jamur jika tidak segera dikeringkan."
  },
  {
    question: "Bolehkah memasang lantai vinyl atau SPC langsung di atas lantai semen yang bergelombang?",
    answer: "Sangat tidak disarankan. Baik SPC maupun vinyl membutuhkan permukaan semen yang rata dengan toleransi kemiringan maksimal 2–3 mm per rentang 2 meter. Lantai dasar yang bergelombang akan membuat lidah pengunci click-lock SPC patah atau membuat vinyl lem bergelombang dan cepat lepas."
  },
  {
    question: "Mengapa lantai SPC bisa melengkung di dekat jendela kaca besar?",
    answer: "Meskipun inti batu kapur SPC stabil, paparan panas sinar matahari langsung (efek rumah kaca) yang mencapai suhu di atas 50°C dapat memicu pemuaian termal. Jika celah muai (expansion gap) 8–10 mm di sepanjang dinding tertutup rapat oleh plint atau semen, papan SPC akan saling menekan dan terangkat ke atas."
  },
  {
    question: "Mana yang lebih tahan terhadap goresan cakar hewan peliharaan atau gesekan furnitur?",
    answer: "Ketahanan gores ditentukan oleh ketebalan wear layer transparan (biasanya 0,3 mm hingga 0,5 mm) dan lapisan pelindung UV, bukan ketebalan total papan. Pilihlah SPC atau LVP dengan wear layer minimal 0,3 mm untuk hunian bertingkat atau 0,5 mm jika kamu memiliki hewan peliharaan aktif."
  }
];

function formatFaqComment(faqs) {
  return `\n\n<!-- FAQ_START -->\n${JSON.stringify(faqs, null, 2)}\n<!-- FAQ_END -->\n`;
}

async function run() {
  console.log('=== APPLYING CANONICAL DEFINITION OF DONE TO PILOT ARTICLES ===\n');

  // Whitelist of published slugs
  const publishedSlugs = new Set([
    'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia',
    'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge',
    'atap-spandek-berisik-peredam-suara-panas-hujan',
    'dak-beton-bocor-waterproofing-cementitious-polyurethane',
    'dinding-retak-rambut-penyebab-plesteran-aci-solusi',
    'menata-denah-rumah-tumbuh-efisien-tahapan-struktur'
  ]);

  // --- ARTICLE 11: Insulasi Foil Atap ---
  const art11Path = path.join(BATCH2_DIR, 'article-01-insulasi-foil-atap.md');
  let art11Md = fs.readFileSync(art11Path, 'utf-8');
  // Strip existing FAQ block if any
  art11Md = art11Md.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim();
  art11Md += formatFaqComment(FAQ_ART11);
  fs.writeFileSync(art11Path, art11Md, 'utf-8');

  const art11Html = await renderArticleMarkdownSafely(art11Md);

  const evalArt11 = evaluateArticleDoD({
    id: 11,
    slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
    title: 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?',
    description: 'Insulasi aluminium foil efektif meredam panas jika dipasang dengan celah udara minimal 20-25 mm. Pelajari cara kerja radiasi vs konduksi dan kesalahan umum pemasangannya.',
    content_md: art11Md,
    content_html: art11Html,
    featured_image: null, // explicitly null
    image_alt: null,
    category_id: 3,
    author_id: 1,
    status: 'draft',
    manual_hold: 1,
    key_takeaways: [
      'Aluminium foil memantulkan radiasi panas matahari 95-97%, bukan menyerap panas.',
      'Wajib ada celah udara (air gap) minimal 20-25 mm antara foil dan penutup atap.',
      'Menempelkan foil langsung ke genteng memicu konduksi kontak langsung yang membatalkan fungsi insulasi.',
      'Rongga atap harus memiliki ventilasi (sopi-sopi/nok) agar panas yang dipantulkan bisa mengalir keluar.'
    ],
    approved_photos: {
      cover_approved: false,
      inline_approved_count: 0,
      total_inline_slots: 3
    },
    published_slugs_whitelist: publishedSlugs
  });

  console.log('--- EVALUATION ARTICLE #10012 (ID 11) ---');
  console.log(`Gate A (Editorial Draft Ready): ${evalArt11.gateA.status} (Score: ${evalArt11.gateA.score}%)`);
  evalArt11.gateA.checks.forEach(c => console.log(`  [${c.status}] ${c.id}: ${c.message}`));
  console.log(`Gate B (Publication Ready): ${evalArt11.gateB.status} (Score: ${evalArt11.gateB.score}%)`);
  evalArt11.gateB.checks.forEach(c => console.log(`  [${c.status}] ${c.id}: ${c.message}`));
  console.log(`Blocking Reasons B: ${evalArt11.gateB.blockingReasons.join('; ')}`);
  console.log(`Next Required Action: ${evalArt11.summary.nextRequiredAction}\n`);

  // --- ARTICLE 12: SPC vs Vinyl ---
  const art12Path = path.join(BATCH2_DIR, 'article-02-lantai-spc-vs-vinyl.md');
  let art12Md = fs.readFileSync(art12Path, 'utf-8');
  // Strip existing FAQ block if any
  art12Md = art12Md.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim();
  art12Md += formatFaqComment(FAQ_ART12);
  fs.writeFileSync(art12Path, art12Md, 'utf-8');

  const art12Html = await renderArticleMarkdownSafely(art12Md);

  const evalArt12 = evaluateArticleDoD({
    id: 12,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
    description: 'Panduan lengkap memilih antara lantai SPC dan vinyl LVP untuk rumah tropis. Perbandingan ketahanan air, paparan panas matahari, kelembapan semen dasar, dan estimasi biaya.',
    content_md: art12Md,
    content_html: art12Html,
    featured_image: null, // explicitly null
    image_alt: null,
    category_id: 3,
    author_id: 1,
    status: 'draft',
    manual_hold: 1,
    key_takeaways: [
      'Inti batu kapur pada SPC memberikan stabilitas bentuk tinggi dan tidak melengkung akibat panas matahari langsung.',
      'Vinyl LVP lebih lentur dan empuk di telapak kaki, namun membutuhkan lantai semen dasar yang benar-benar rata sempurna.',
      'Ketahanan goresan kedua material ditentukan oleh ketebalan lapisan aus (wear layer), bukan tebal total papan.',
      'Kedua material 100% tahan air, namun lantai dasar yang lembap berisiko melarutkan lem pada vinyl tipe glue-down.'
    ],
    approved_photos: {
      cover_approved: false,
      inline_approved_count: 0,
      total_inline_slots: 3
    },
    published_slugs_whitelist: publishedSlugs
  });

  console.log('--- EVALUATION ARTICLE #10013 (ID 12) ---');
  console.log(`Gate A (Editorial Draft Ready): ${evalArt12.gateA.status} (Score: ${evalArt12.gateA.score}%)`);
  evalArt12.gateA.checks.forEach(c => console.log(`  [${c.status}] ${c.id}: ${c.message}`));
  console.log(`Gate B (Publication Ready): ${evalArt12.gateB.status} (Score: ${evalArt12.gateB.score}%)`);
  evalArt12.gateB.checks.forEach(c => console.log(`  [${c.status}] ${c.id}: ${c.message}`));
  console.log(`Blocking Reasons B: ${evalArt12.gateB.blockingReasons.join('; ')}`);
  console.log(`Next Required Action: ${evalArt12.summary.nextRequiredAction}\n`);

  // --- UPDATE CLOUDFLARE STAGING D1 ---
  console.log('--- UPDATING STAGING D1 (Zero Production Mutation) ---');
  const escapeSql = (str) => String(str || '').replace(/'/g, "''");

  const sqlFile = path.join(BATCH2_DIR, 'update_staging_dod.sql');
  const sqlContent = `
-- Update Article 11
UPDATE articles SET
  content_md = '${escapeSql(art11Md)}',
  content_html = '${escapeSql(art11Html)}',
  featured_image = NULL,
  image_alt = NULL,
  status = 'draft',
  manual_hold = 1,
  manual_hold_reason = 'EDITORIAL_DRAFT_READY; Gate B blocked pending approved photo package',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 11;

-- Update Article 12
UPDATE articles SET
  content_md = '${escapeSql(art12Md)}',
  content_html = '${escapeSql(art12Html)}',
  featured_image = NULL,
  image_alt = NULL,
  status = 'draft',
  manual_hold = 1,
  manual_hold_reason = 'EDITORIAL_DRAFT_READY; Gate B blocked pending approved photo package',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 12;
  `.trim();

  fs.writeFileSync(sqlFile, sqlContent, 'utf-8');
  console.log(`Wrote SQL update script: ${sqlFile}`);

  console.log('Executing SQL against Staging D1 (rancangloka_staging_db)...');
  const d1Output = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`, {
    encoding: 'utf-8'
  });
  console.log(d1Output);
  fs.unlinkSync(sqlFile);

  // Verification query
  const verifyOutput = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --command="SELECT id, title, slug, status, manual_hold, featured_image, manual_hold_reason FROM articles WHERE id IN (11, 12);"`, {
    encoding: 'utf-8'
  });
  console.log('Staging D1 Verification:');
  console.log(verifyOutput);
}

run().catch(err => {
  console.error('DoD Evaluation or Staging Update Failed:', err);
  process.exit(1);
});
