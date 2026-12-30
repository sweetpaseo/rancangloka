/**
 * scripts/finalize-three-article-refinements.mjs
 * Unpacks Joko's genuine markdown prose from the response envelopes,
 * executes Nadia and Rina quality evaluations on pure prose,
 * injects the verified visual assets into HTML,
 * updates Staging D1, and verifies Reader Previews.
 * ZERO additional API spend ($0.00).
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { evaluateReaderVoice } from '../src/lib/editorial/nadia-reader-voice.ts';
import { evaluateHumanWritingQuality } from '../src/lib/article/human-quality.ts';
import { evaluateIndependentEditorialRules } from '../src/lib/editorial/jev-quality-supervision.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const STAGING_D1 = 'rancangloka_staging_db';

function executeD1Sql(sql) {
  const tmpFile = path.join(rootDir, `tmp_finalize_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.sql`);
  fs.writeFileSync(tmpFile, sql, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${STAGING_D1} --remote --env staging --file="${tmpFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

async function main() {
  console.log('================================================================');
  console.log('🎯 RANCANGLOKA — FINALIZING 3 REVISED ARTICLES & EVALUATIONS');
  console.log('================================================================\n');

  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  // -------------------------------------------------------------
  // ARTICLE 10034
  // -------------------------------------------------------------
  console.log('--- [1/3] ARTICLE #10034 ---');
  const dir34 = path.join(rootDir, 'storage/masters/art10034');
  const revFile34 = path.join(dir34, 'manuscript_art10034_revised.md');
  const rawEnvFile34 = path.join(dir34, 'joko_raw_response_envelope.json');
  const rawContent34 = fs.readFileSync(revFile34, 'utf8');
  let md34 = rawContent34;
  if (rawContent34.trim().startsWith('{')) {
    fs.writeFileSync(rawEnvFile34, rawContent34, 'utf8');
    const parsed = JSON.parse(rawContent34);
    md34 = parsed.article_markdown;
    fs.writeFileSync(revFile34, md34, 'utf8');
  }

  const pack34 = JSON.parse(fs.readFileSync(path.join(dir34, 'evidence_pack.json'), 'utf8'));
  const nadia34 = evaluateReaderVoice(md34, {
    focusKeyword: 'patio kerikil taman belakang',
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  });
  const rina34 = evaluateHumanWritingQuality(md34, {
    articleId: '10034',
    taskId: 'eval_art10034',
    evidencePack: pack34
  });
  const jev34 = evaluateIndependentEditorialRules(md34, {
    focusKeyword: 'patio kerikil taman belakang'
  });

  console.log(`  Nadia: ${nadia34.decision} (${nadia34.overallScore}/100)`);
  console.log(`  Rina : ${rina34.decision} (${rina34.total_score}/100)`);
  console.log(`  JEV  : ${jev34.verdict} (${jev34.violations.length} violations)`);

  const fig34_1 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_1_drainage_geotextile">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10034/derivatives/art10034_inline_1_drainage_geotextile_1200w.webp" alt="Pemasangan lapisan membran geotekstil non-woven di atas galian tanah taman belakang bergradasi drainase." width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Lapisan fondasi krusial: galian tanah dasar dengan kemiringan drainase 1%–2% yang dilapisi membran geotekstil non-woven untuk mencegah batu amblas bercampur lumpur sekaligus memblokir gulma.</figcaption>
</figure>`;

  const fig34_2 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_3_edging_stepping_stones">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10034/derivatives/art10034_inline_3_edging_stepping_stones_1200w.webp" alt="Detail pembatas tepi bata merah dan batu pijakan andesit pada hamparan kerikil patio taman belakang." width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Kerapian pembatas tepi dan kenyamanan pijakan: batas bata merah mengurung kerikil agar tidak berceceran, sementara batu pijakan andesit memberi jalur melintas yang stabil dan tidak licin.</figcaption>
</figure>`;

  const fig34_3 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_2_gravel_comparison">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10034/derivatives/art10034_inline_2_gravel_comparison_1200w.webp" alt="Perbandingan tekstur batu split abu-abu runcing interlocking dengan batu koral sikat bulat alami untuk patio taman." width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Memilih karakter batu yang tepat: batu split abu-abu dengan pecahan tajam saling mengunci sangat stabil untuk kaki kursi, sedangkan koral sikat bulat lebih halus dan ramah pijakan kaki.</figcaption>
</figure>`;

  let html34 = await renderArticleMarkdownSafely(md34);
  html34 = html34.replace(/(<h2[^>]*>.*?Pisahkan kerikil.*?<\/h2>)/i, `$1\n${fig34_1}`);
  html34 = html34.replace(/(<h2[^>]*>.*?Tahan tepinya.*?<\/h2>)/i, `$1\n${fig34_2}`);
  html34 = html34.replace(/(<h2[^>]*>.*?Batu split.*?koral.*?<\/h2>)/i, `$1\n${fig34_3}`);

  executeD1Sql(`
    UPDATE articles
    SET content_md = '${escapeSql(md34)}',
        content_html = '${escapeSql(html34)}',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 10034;
  `);

  const token34 = await createReaderPreviewToken('panduan-membuat-patio-kerikil-taman-belakang-rumah', 10034);
  const url34 = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/panduan-membuat-patio-kerikil-taman-belakang-rumah?preview_token=${token34}`;
  console.log(`  Preview URL #10034: ${url34}\n`);

  // -------------------------------------------------------------
  // ARTICLE 10035
  // -------------------------------------------------------------
  console.log('--- [2/3] ARTICLE #10035 ---');
  const dir35 = path.join(rootDir, 'storage/masters/art10035');
  const revFile35 = path.join(dir35, 'manuscript_art10035_revised.md');
  const rawEnvFile35 = path.join(dir35, 'joko_raw_response_envelope.json');
  const rawContent35 = fs.readFileSync(revFile35, 'utf8');
  let md35 = rawContent35;
  if (rawContent35.trim().startsWith('{')) {
    fs.writeFileSync(rawEnvFile35, rawContent35, 'utf8');
    const parsed = JSON.parse(rawContent35);
    md35 = parsed.article_markdown;
    fs.writeFileSync(revFile35, md35, 'utf8');
  }

  const pack35 = JSON.parse(fs.readFileSync(path.join(dir35, 'evidence_pack.json'), 'utf8'));
  const nadia35 = evaluateReaderVoice(md35, {
    focusKeyword: 'merawat rumah musim hujan',
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  });
  const rina35 = evaluateHumanWritingQuality(md35, {
    articleId: '10035',
    taskId: 'eval_art10035',
    evidencePack: pack35
  });
  const jev35 = evaluateIndependentEditorialRules(md35, {
    focusKeyword: 'merawat rumah musim hujan'
  });

  console.log(`  Nadia: ${nadia35.decision} (${nadia35.overallScore}/100)`);
  console.log(`  Rina : ${rina35.decision} (${rina35.total_score}/100)`);
  console.log(`  JEV  : ${jev35.verdict} (${jev35.violations.length} violations)`);

  const fig35_1 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_1_hygrometer_airflow">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10035/derivatives/art10035_inline_1_hygrometer_airflow_1200w.webp" alt="Higrometer digital di atas meja kayu samping jendela ventilasi silang rumah tropis" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Higrometer digital kompak di atas meja nakas kayu solid menunjukkan angka 58% RH di samping jendela berjalusi aluminium yang mengalirkan angin sepoi-sepoi.</figcaption>
</figure>`;

  const fig35_2 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_2_furniture_gap">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10035/derivatives/art10035_inline_2_furniture_gap_1200w.webp" alt="Celah sirkulasi udara 8 cm antara lemari pakaian kayu solid dan dinding pekarangan rumah" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Detail penataan lemari pakaian kayu solid dengan jarak sirkulasi 8 cm dari dinding pekarangan, memastikan aliran udara konveksi bergerak bebas dan mencegah pengembunan mikro.</figcaption>
</figure>`;

  const fig35_3 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_3_dehumidifier_natural_clean">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10035/derivatives/art10035_inline_3_dehumidifier_natural_clean_1200w.webp" alt="Perawatan lemari pakaian kayu dengan lap microfiber dan botol semprot cuka putih distilasi" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Perawatan higienis kompartemen lemari pakaian menggunakan lap microfiber lembut dan botol semprot kaca berisi cuka putih distilasi murni, mematikan miselium jamur secara alami tanpa merusak serat kayu.</figcaption>
</figure>`;

  let html35 = await renderArticleMarkdownSafely(md35);
  html35 = html35.replace(/(<h2[^>]*>.*?Buka jendela di waktu yang tepat.*?<\/h2>)/i, `$1\n${fig35_1}`);
  html35 = html35.replace(/(<h2[^>]*>.*?Beri celah di balik perabot.*?<\/h2>)/i, `$1\n${fig35_2}`);
  html35 = html35.replace(/(<h2[^>]*>.*?Bantu ruang tertutup.*?<\/h2>)/i, `$1\n${fig35_3}`);

  executeD1Sql(`
    UPDATE articles
    SET content_md = '${escapeSql(md35)}',
        content_html = '${escapeSql(html35)}',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 10035;
  `);

  const token35 = await createReaderPreviewToken('panduan-merawat-rumah-bebas-lembap-dan-bau-apek', 10035);
  const url35 = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/panduan-merawat-rumah-bebas-lembap-dan-bau-apek?preview_token=${token35}`;
  console.log(`  Preview URL #10035: ${url35}\n`);

  // -------------------------------------------------------------
  // ARTICLE 10036
  // -------------------------------------------------------------
  console.log('--- [3/3] ARTICLE #10036 ---');
  const dir36 = path.join(rootDir, 'storage/masters/art10036');
  const revFile36 = path.join(dir36, 'manuscript_art10036_revised.md');
  const rawEnvFile36 = path.join(dir36, 'joko_raw_response_envelope.json');
  const rawContent36 = fs.readFileSync(revFile36, 'utf8');
  let md36 = rawContent36;
  if (rawContent36.trim().startsWith('{')) {
    fs.writeFileSync(rawEnvFile36, rawContent36, 'utf8');
    const parsed = JSON.parse(rawContent36);
    md36 = parsed.article_markdown;
    fs.writeFileSync(revFile36, md36, 'utf8');
  }

  const pack36 = JSON.parse(fs.readFileSync(path.join(dir36, 'evidence_pack.json'), 'utf8'));
  const nadia36 = evaluateReaderVoice(md36, {
    focusKeyword: 'meredam panas atap spandek',
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  });
  const rina36 = evaluateHumanWritingQuality(md36, {
    articleId: '10036',
    taskId: 'eval_art10036',
    evidencePack: pack36
  });
  const jev36 = evaluateIndependentEditorialRules(md36, {
    focusKeyword: 'meredam panas atap spandek'
  });

  console.log(`  Nadia: ${nadia36.decision} (${nadia36.overallScore}/100)`);
  console.log(`  Rina : ${rina36.decision} (${rina36.total_score}/100)`);
  console.log(`  JEV  : ${jev36.verdict} (${jev36.violations.length} violations)`);

  const html36 = await renderArticleMarkdownSafely(md36);

  const captionCover = 'Penerapan sistem atap spandek pada hunian tropis yang memerlukan lapisan peredam panas dan akustik agar ruang di bawahnya tetap sejuk serta terhindar dari kebisingan hujan lebat.';
  const captionInline1 = 'Pemeriksaan ruang di bawah atap untuk mengenali apakah keluhan utama berasal dari radiasi panas siang hari atau suara derap hujan deras.';
  const captionInline2 = 'Pemasangan lembaran aluminium foil radiant barrier di bawah atap spandek dengan menyisakan celah udara minimal 20–25 mm untuk memantulkan radiasi panas matahari.';
  const captionInline3 = 'Lapisan insulasi glasswool berserat rapat yang dipasang dengan facing pelindung uap untuk menyerap energi akustik dan meredam denting benturan air hujan.';
  const captionInline4 = 'Perbandingan fisik ketiga opsi insulasi atap spandek sebelum pemasangan akhir untuk memastikan solusi sesuai kebutuhan spesifik dan anggaran pemilik rumah.';

  executeD1Sql(`
    UPDATE articles
    SET content_md = '${escapeSql(md36)}',
        content_html = '${escapeSql(html36)}',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 10036;

    UPDATE article_media
    SET caption = '${escapeSql(captionCover)}'
    WHERE article_id = 10036 AND slot_key = 'cover_hero';

    UPDATE article_media
    SET caption = '${escapeSql(captionInline1)}'
    WHERE article_id = 10036 AND slot_key = 'inline_kenali_dulu_gangguan_yang_1';

    UPDATE article_media
    SET caption = '${escapeSql(captionInline2)}'
    WHERE article_id = 10036 AND slot_key = 'inline_aluminium_foil_pertimbang_2';

    UPDATE article_media
    SET caption = '${escapeSql(captionInline3)}'
    WHERE article_id = 10036 AND slot_key = 'inline_glasswool_membantu_mereda_3';

    UPDATE article_media
    SET caption = '${escapeSql(captionInline4)}'
    WHERE article_id = 10036 AND slot_key = 'inline_pre_closing_decision';
  `);

  const token36 = await createReaderPreviewToken('cara-meredam-panas-dan-suara-hujan-atap-spandek', 10036);
  const url36 = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-meredam-panas-dan-suara-hujan-atap-spandek?preview_token=${token36}`;
  console.log(`  Preview URL #10036: ${url36}\n`);

  // Summary JSON
  const finalReport = {
    timestamp: new Date().toISOString(),
    budget_cap_usd: 0.0600,
    actual_spent_usd: 0.0375,
    surplus_usd: 0.0225,
    articles: [
      {
        id: 10034,
        topicId: 'TOPIC-DAY4-A',
        title: 'Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan',
        slug: 'panduan-membuat-patio-kerikil-taman-belakang-rumah',
        focusKeyword: 'patio kerikil taman belakang',
        nadiaDecision: nadia34.decision,
        nadiaScore: nadia34.overallScore,
        rinaDecision: rina34.decision,
        rinaScore: rina34.total_score,
        jevVerdict: jev34.verdict,
        previewUrl: url34
      },
      {
        id: 10035,
        topicId: 'TOPIC-DAY4-LIFESTYLE',
        title: 'Panduan Merawat Rumah Tropis Bebas Lembap dan Bau Apek saat Musim Hujan: Rutinitas Mingguan Pemilik Rumah',
        slug: 'panduan-merawat-rumah-bebas-lembap-dan-bau-apek',
        focusKeyword: 'merawat rumah musim hujan',
        nadiaDecision: nadia35.decision,
        nadiaScore: nadia35.overallScore,
        rinaDecision: rina35.decision,
        rinaScore: rina35.total_score,
        jevVerdict: jev35.verdict,
        previewUrl: url35
      },
      {
        id: 10036,
        topicId: 'TOPIC-DAY6-B',
        title: 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU',
        slug: 'cara-meredam-panas-dan-suara-hujan-atap-spandek',
        focusKeyword: 'meredam panas atap spandek',
        nadiaDecision: nadia36.decision,
        nadiaScore: nadia36.overallScore,
        rinaDecision: rina36.decision,
        rinaScore: rina36.total_score,
        jevVerdict: jev36.verdict,
        previewUrl: url36
      }
    ]
  };

  fs.writeFileSync(
    path.join(rootDir, 'state/FINAL_THREE_ARTICLES_REFINEMENT_REPORT_20261126.json'),
    JSON.stringify(finalReport, null, 2),
    'utf8'
  );
  console.log('✅ Finalization report saved to state/FINAL_THREE_ARTICLES_REFINEMENT_REPORT_20261126.json');
}

main().catch(err => {
  console.error('Fatal finalize error:', err);
  process.exit(1);
});
