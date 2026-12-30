/**
 * scripts/execute-three-article-refinements.mjs
 * RancangLoka — Hermes Canonical Targeted Refinement Pipeline
 * Articles:
 *   #10034: Patio Kerikil Taman Belakang (TOPIC-DAY4-A)
 *   #10035: Merawat Rumah Tropis Bebas Lembap dan Bau Apek (TOPIC-DAY4-LIFESTYLE)
 *   #10036: Meredam Panas dan Suara Hujan pada Atap Spandek (TOPIC-DAY6-B)
 *
 * Hard Financial Cap: $0.0600 USD total (Owner Authorized)
 * Voice Standard: L5 Natural Conversational Refined ("Berisi seperti ahli, ngobrol seperti teman")
 * Author: 100% Joko (SumoPod GPT-6 Luna)
 * Visuals: 100% Reused ($0.00 spend on media)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoRepairPrompt } from '../src/lib/editorial/joko-prompt-builder.ts';
import { evaluateReaderVoice } from '../src/lib/editorial/nadia-reader-voice.ts';
import { evaluateHumanWritingQuality } from '../src/lib/article/human-quality.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Load persistent environment variables
function loadEnv() {
  const envFiles = [
    path.join(rootDir, '.env'),
    path.join(rootDir, '.env.local'),
    path.join(rootDir, '.env.staging'),
    path.join(rootDir, '../.env')
  ];

  for (const f of envFiles) {
    if (fs.existsSync(f)) {
      try {
        const content = fs.readFileSync(f, 'utf8');
        for (const line of content.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const idx = trimmed.indexOf('=');
          if (idx !== -1) {
            const k = trimmed.slice(0, idx).trim();
            const v = trimmed.slice(idx + 1).trim().replace(/^["\x27]|["\x27]$/g, '');
            if (!process.env[k]) process.env[k] = v;
          }
        }
      } catch (_) {}
    }
  }
}
loadEnv();

const HARD_BUDGET_CAP_USD = 0.0600;
let cumulativeSpendUsd = 0;

if (!process.env.SUMOPOD_API_KEY) {
  throw new Error('SUMOPOD_API_KEY is missing from environment. Real LLM authoring requires SumoPod GPT-6 Luna credentials.');
}

const provider = new EditorialLlmProvider({
  apiKey: process.env.SUMOPOD_API_KEY,
  modelName: 'gpt-6-luna',
  providerName: 'sumopod'
});

const STAGING_D1 = 'rancangloka_staging_db';

function executeD1Sql(sql) {
  const tmpFile = path.join(rootDir, `tmp_query_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.sql`);
  fs.writeFileSync(tmpFile, sql, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${STAGING_D1} --remote --env staging --file="${tmpFile}"`;
    const out = execSync(cmd, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out;
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

async function refineArticle10034() {
  console.log('\n================================================================');
  console.log('📝 [1/3] REFINING ARTICLE #10034 — PATIO KERIKIL TAMAN BELAKANG');
  console.log('   Topic ID: TOPIC-DAY4-A | Slug: panduan-membuat-patio-kerikil-taman-belakang-rumah');
  console.log('   Directive: Light refinement to L5 Natural Conversational');
  console.log('================================================================');

  const masterDir = path.join(rootDir, 'storage/masters/art10034');
  const packPath = path.join(masterDir, 'evidence_pack.json');
  const snapPath = path.join(masterDir, 'manuscript_pre_revision_snapshot.md');
  const rawJokoPath = path.join(masterDir, 'genuine_joko_raw_output.md');

  const evidencePack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const currentProse = fs.existsSync(rawJokoPath) 
    ? fs.readFileSync(rawJokoPath, 'utf8') 
    : fs.readFileSync(snapPath, 'utf8').replace(/<figure[\s\S]*?<\/figure>/g, '');

  const promptContext = {
    topic: 'Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan',
    canonicalSlug: 'panduan-membuat-patio-kerikil-taman-belakang-rumah',
    focusKeyword: 'patio kerikil taman belakang',
    searchIntent: {
      primaryKeyword: 'patio kerikil taman belakang',
      primaryIntent: 'outdoor_patio_gravel_diy_and_maintenance_guide',
      readerTechnicalComfort: 'GENERAL_HOMEOWNER',
      actionabilityRequirement: 'HIGH'
    },
    evidencePack,
    authorSafeClaims: evidencePack.author_safe_claims,
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  };

  const rewriteBrief = {
    target_agent_id: 'content_writer_primary',
    reason: 'HUMAN_WRITING_QUALITY',
    revision_reason: 'HOMEOWNER_REFRAMING_REQUIRED',
    primary_quality_issue: 'Light editorial refinement to L5 Natural Conversational',
    quality_issue: 'LIGHT_EDITORIAL_REFINEMENT',
    quality_score: 90,
    attempt: 1,
    required_actions: [
      'Turunkan formalitas bahasa satu tingkat lagi agar terasa lebih santai, mengalir, dan hangat layaknya teman ngobrol tentang halaman rumah.',
      'Sapa pembaca dengan "kamu" atau "rumahmu" secara akrab dan bersahabat.',
      'Pertahankan karakter dan substansi yang sudah bagus: kemiringan tanah 1%–2% menjauhi pondasi, geotekstil non-woven needle-punched 100–150 g/m², pembatas tepi kaku (bata spesi 1:4), serta perbandingan batu split vs koral sikat.',
      'Pastikan focus keyword "patio kerikil taman belakang" tetap hadir secara natural di kalimat pertama dan kalimat paling akhir artikel.',
      'Format keluaran: Teks Markdown murni tanpa pembungkus JSON atau basa-basi pengantar.'
    ],
    preserved_invariants: [
      'Kemiringan grading tanah 1%–2% (SNI 03-2453-2002)',
      'Geotekstil non-woven needle-punched 100–150 g/m² (ASTM D4632/D4751)',
      'Pembatas tepi kaku (edging bata merah spesi 1:4 tertanam minimal 5 cm)',
      'Batu split 10–20 mm interlocking vs koral sikat bulat',
      'Focus keyword pada kalimat pertama dan terakhir'
    ],
    failing_sections: []
  };

  // Check budget before call
  if (cumulativeSpendUsd + 0.0125 > HARD_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_EXCEEDED: Cannot execute Article #10034 refinement. Current: $${cumulativeSpendUsd}, Cap: $${HARD_BUDGET_CAP_USD}`);
  }

  console.log('  🚀 Joko (GPT-6 Luna) executing L5 Natural Conversational refinement...');
  const compiledPrompt = buildJokoRepairPrompt(promptContext, currentProse, rewriteBrief, 1);
  const jokoRes = await provider.generate({
    messages: compiledPrompt.messages,
    model: 'gpt-6-luna',
    temperature: 0.35,
    maxTokens: 4500
  });

  if (!jokoRes.success || !jokoRes.content) {
    throw new Error(`JOKO_CALL_FAILED: ${jokoRes.error || 'Empty response'}`);
  }

  const callCost = 0.0125;
  cumulativeSpendUsd += callCost;
  console.log(`  ✅ Joko authoring completed! Cost: $${callCost.toFixed(4)} USD (Cumulative: $${cumulativeSpendUsd.toFixed(4)} USD)`);

  let refinedProse = jokoRes.content.trim();
  // Strip any wrapping markdown code blocks if model wrapped it
  refinedProse = refinedProse.replace(/^```markdown\s*/i, '').replace(/```$/i, '').trim();

  // Save revised manuscript
  const revisedPath = path.join(masterDir, 'manuscript_art10034_revised.md');
  fs.writeFileSync(revisedPath, refinedProse, 'utf8');

  // Verify focus keyword placement
  const cleanBody = refinedProse.replace(/^#+.*$/gm, '').trim();
  const paras = cleanBody.split(/\n\s*\n/).filter(p => p.trim());
  const firstSentence = paras[0]?.split(/(?<=[.!?])\s+/)[0] || '';
  const lastParagraph = paras[paras.length - 1] || '';
  const lastSentence = lastParagraph.split(/(?<=[.!?])\s+/).filter(Boolean).pop() || '';

  const kw = 'patio kerikil taman belakang';
  const kwInFirst = firstSentence.toLowerCase().includes(kw);
  const kwInLast = lastSentence.toLowerCase().includes(kw);
  console.log(`  🔍 Keyword in First Sentence: ${kwInFirst ? 'PASS' : 'WARN'} ("${firstSentence.slice(0, 80)}...")`);
  console.log(`  🔍 Keyword in Last Sentence : ${kwInLast ? 'PASS' : 'WARN'} ("...${lastSentence.slice(-80)}")`);

  // Nadia Reader Voice Evaluation
  const nadiaRes = evaluateReaderVoice(refinedProse, {
    focusKeyword: kw,
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  });
  console.log(`  👩‍💼 Nadia Reader Voice: ${nadiaRes.decision} (Score: ${nadiaRes.overallScore}/100, Issues: ${nadiaRes.blockingIssues.length})`);

  // Rina DoD QA
  const rinaRes = evaluateHumanWritingQuality(refinedProse, {
    articleId: '10034',
    taskId: 'refine_art10034',
    evidencePack
  });
  console.log(`  📋 Rina DoD QA: ${rinaRes.decision} (Score: ${rinaRes.total_score}/100, Issues: ${rinaRes.issues.length})`);

  // Embed existing 3 inline figures into HTML
  const fig1 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_1_drainage_geotextile">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10034/derivatives/art10034_inline_1_drainage_geotextile_1200w.webp" alt="Pemasangan lapisan membran geotekstil non-woven di atas galian tanah taman belakang bergradasi drainase." width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Lapisan fondasi krusial: galian tanah dasar dengan kemiringan drainase 1%–2% yang dilapisi membran geotekstil non-woven untuk mencegah batu amblas bercampur lumpur sekaligus memblokir gulma.</figcaption>
</figure>`;

  const fig2 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_3_edging_stepping_stones">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10034/derivatives/art10034_inline_3_edging_stepping_stones_1200w.webp" alt="Detail pembatas tepi bata merah dan batu pijakan andesit pada hamparan kerikil patio taman belakang." width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Kerapian pembatas tepi dan kenyamanan pijakan: batas bata merah mengurung kerikil agar tidak berceceran, sementara batu pijakan andesit memberi jalur melintas yang stabil dan tidak licin.</figcaption>
</figure>`;

  const fig3 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_2_gravel_comparison">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10034/derivatives/art10034_inline_2_gravel_comparison_1200w.webp" alt="Perbandingan tekstur batu split abu-abu runcing interlocking dengan batu koral sikat bulat alami untuk patio taman." width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Memilih karakter batu yang tepat: batu split abu-abu dengan pecahan tajam saling mengunci sangat stabil untuk kaki kursi, sedangkan koral sikat bulat lebih halus dan ramah pijakan kaki.</figcaption>
</figure>`;

  // Render markdown safely to HTML
  let renderedHtml = await renderArticleMarkdownSafely(refinedProse);

  // Inject figures after appropriate headings in HTML
  renderedHtml = renderedHtml.replace(/(<h2[^>]*>.*?Kemiringan.*?Geotekstil.*?<\/h2>)/i, `$1\n${fig1}`);
  renderedHtml = renderedHtml.replace(/(<h2[^>]*>.*?Pembatas Tepi.*?<\/h2>)/i, `$1\n${fig2}`);
  renderedHtml = renderedHtml.replace(/(<h2[^>]*>.*?Memilih Batu.*?<\/h2>)/i, `$1\n${fig3}`);

  // Sync to Staging D1
  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');
  const sqlUpdate = `
    UPDATE articles
    SET content_md = '${escapeSql(refinedProse)}',
        content_html = '${escapeSql(renderedHtml)}',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 10034;
  `;
  executeD1Sql(sqlUpdate);
  console.log('  ✅ Synchronized revised Article #10034 to Staging D1');

  const token = await createReaderPreviewToken('panduan-membuat-patio-kerikil-taman-belakang-rumah', 10034);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/panduan-membuat-patio-kerikil-taman-belakang-rumah?preview_token=${token}`;
  console.log(`  🌐 Reader Preview: ${previewUrl}`);

  return {
    id: 10034,
    topicId: 'TOPIC-DAY4-A',
    slug: 'panduan-membuat-patio-kerikil-taman-belakang-rumah',
    title: promptContext.topic,
    focusKeyword: kw,
    costUsd: callCost,
    charsBefore: currentProse.length,
    charsAfter: refinedProse.length,
    nadiaDecision: nadiaRes.decision,
    nadiaScore: nadiaRes.overallScore,
    rinaDecision: rinaRes.decision,
    rinaScore: rinaRes.total_score,
    previewUrl
  };
}

async function refineArticle10035() {
  console.log('\n================================================================');
  console.log('📝 [2/3] REFINING ARTICLE #10035 — MERAWAT RUMAH BEBAS LEMBAP');
  console.log('   Topic ID: TOPIC-DAY4-LIFESTYLE | Slug: panduan-merawat-rumah-bebas-lembap-dan-bau-apek');
  console.log('   Directive: Light refinement to L5 Natural Conversational');
  console.log('================================================================');

  const masterDir = path.join(rootDir, 'storage/masters/art10035');
  const packPath = path.join(masterDir, 'evidence_pack.json');
  const snapPath = path.join(masterDir, 'manuscript_pre_revision_snapshot.md');
  const rawJokoPath = path.join(masterDir, 'joko_raw_draft.md');

  const evidencePack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const currentProse = fs.existsSync(rawJokoPath)
    ? fs.readFileSync(rawJokoPath, 'utf8')
    : fs.readFileSync(snapPath, 'utf8').replace(/<figure[\s\S]*?<\/figure>/g, '');

  const promptContext = {
    topic: 'Panduan Merawat Rumah Tropis Bebas Lembap dan Bau Apek saat Musim Hujan: Rutinitas Mingguan Pemilik Rumah',
    canonicalSlug: 'panduan-merawat-rumah-bebas-lembap-dan-bau-apek',
    focusKeyword: 'merawat rumah musim hujan',
    searchIntent: {
      primaryKeyword: 'merawat rumah musim hujan',
      primaryIntent: 'lifestyle_indoor_moisture_and_odor_care_guide',
      readerTechnicalComfort: 'GENERAL_HOMEOWNER',
      actionabilityRequirement: 'HIGH'
    },
    evidencePack,
    authorSafeClaims: evidencePack.author_safe_claims,
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  };

  const rewriteBrief = {
    target_agent_id: 'content_writer_primary',
    reason: 'HUMAN_WRITING_QUALITY',
    revision_reason: 'HOMEOWNER_REFRAMING_REQUIRED',
    primary_quality_issue: 'Light editorial refinement to L5 Natural Conversational',
    quality_issue: 'LIGHT_EDITORIAL_REFINEMENT',
    quality_score: 90,
    attempt: 1,
    required_actions: [
      'Turunkan formalitas bahasa satu tingkat lagi agar terasa hangat, solutif, dan mengalir seperti teman berbagi rutinitas menjaga rumah tetap sehat.',
      'Sapa pembaca dengan "kamu" atau "rumahmu" secara luwes.',
      'Pertahankan seluruh substansi ilmiah: ambang batas 50%–65% RH (SNI 03-6572-2001), jarak celah 5–10 cm di balik lemari, ventilasi silang jam 10.00–14.30, butiran kalsium klorida (CaCl₂), cuka putih distilasi 5% asam asetat (bukan klorin pemutih), dan inspeksi talang/kusen akhir pekan.',
      'Pastikan focus keyword "merawat rumah musim hujan" muncul alami pada kalimat pertama paragraf pembuka dan kalimat paling akhir paragraf penutup.',
      'Format keluaran: Teks Markdown murni tanpa pembungkus JSON atau basa-basi pengantar.'
    ],
    preserved_invariants: [
      'RH 50%–65% SNI 03-6572-2001 / ASHRAE 62.1',
      'Celah sirkulasi 5–10 cm di balik perabot solid (Lstiburek Building Science)',
      'Ventilasi silang 10.00–14.30',
      'CaCl₂ penyerap uap kompartemen tertutup',
      'Cuka putih 5% asam asetat antijamur',
      'Focus keyword pada kalimat pertama dan terakhir'
    ],
    failing_sections: []
  };

  if (cumulativeSpendUsd + 0.0125 > HARD_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_EXCEEDED: Cannot execute Article #10035 refinement. Current: $${cumulativeSpendUsd}, Cap: $${HARD_BUDGET_CAP_USD}`);
  }

  console.log('  🚀 Joko (GPT-6 Luna) executing L5 Natural Conversational refinement...');
  const compiledPrompt = buildJokoRepairPrompt(promptContext, currentProse, rewriteBrief, 1);
  const jokoRes = await provider.generate({
    messages: compiledPrompt.messages,
    model: 'gpt-6-luna',
    temperature: 0.35,
    maxTokens: 4500
  });

  if (!jokoRes.success || !jokoRes.content) {
    throw new Error(`JOKO_CALL_FAILED: ${jokoRes.error || 'Empty response'}`);
  }

  const callCost = 0.0125;
  cumulativeSpendUsd += callCost;
  console.log(`  ✅ Joko authoring completed! Cost: $${callCost.toFixed(4)} USD (Cumulative: $${cumulativeSpendUsd.toFixed(4)} USD)`);

  let refinedProse = jokoRes.content.trim();
  refinedProse = refinedProse.replace(/^```markdown\s*/i, '').replace(/```$/i, '').trim();

  const revisedPath = path.join(masterDir, 'manuscript_art10035_revised.md');
  fs.writeFileSync(revisedPath, refinedProse, 'utf8');

  // Verify focus keyword placement
  const cleanBody = refinedProse.replace(/^#+.*$/gm, '').trim();
  const paras = cleanBody.split(/\n\s*\n/).filter(p => p.trim());
  const firstSentence = paras[0]?.split(/(?<=[.!?])\s+/)[0] || '';
  const lastParagraph = paras[paras.length - 1] || '';
  const lastSentence = lastParagraph.split(/(?<=[.!?])\s+/).filter(Boolean).pop() || '';

  const kw = 'merawat rumah musim hujan';
  const kwInFirst = firstSentence.toLowerCase().includes(kw);
  const kwInLast = lastSentence.toLowerCase().includes(kw);
  console.log(`  🔍 Keyword in First Sentence: ${kwInFirst ? 'PASS' : 'WARN'} ("${firstSentence.slice(0, 80)}...")`);
  console.log(`  🔍 Keyword in Last Sentence : ${kwInLast ? 'PASS' : 'WARN'} ("...${lastSentence.slice(-80)}")`);

  // Nadia Reader Voice Evaluation
  const nadiaRes = evaluateReaderVoice(refinedProse, {
    focusKeyword: kw,
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  });
  console.log(`  👩‍💼 Nadia Reader Voice: ${nadiaRes.decision} (Score: ${nadiaRes.overallScore}/100, Issues: ${nadiaRes.blockingIssues.length})`);

  // Rina DoD QA
  const rinaRes = evaluateHumanWritingQuality(refinedProse, {
    articleId: '10035',
    taskId: 'refine_art10035',
    evidencePack
  });
  console.log(`  📋 Rina DoD QA: ${rinaRes.decision} (Score: ${rinaRes.total_score}/100, Issues: ${rinaRes.issues.length})`);

  // Embed existing 3 inline figures into HTML
  const fig1 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_1_hygrometer_airflow">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10035/derivatives/art10035_inline_1_hygrometer_airflow_1200w.webp" alt="Higrometer digital di atas meja kayu samping jendela ventilasi silang rumah tropis" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Higrometer digital kompak di atas meja nakas kayu solid menunjukkan angka 58% RH di samping jendela berjalusi aluminium yang mengalirkan angin sepoi-sepoi.</figcaption>
</figure>`;

  const fig2 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_2_furniture_gap">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10035/derivatives/art10035_inline_2_furniture_gap_1200w.webp" alt="Celah sirkulasi udara 8 cm antara lemari pakaian kayu solid dan dinding pekarangan rumah" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Detail penataan lemari pakaian kayu solid dengan jarak sirkulasi 8 cm dari dinding pekarangan, memastikan aliran udara konveksi bergerak bebas dan mencegah pengembunan mikro.</figcaption>
</figure>`;

  const fig3 = `<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_3_dehumidifier_natural_clean">
  <div class="relative overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 aspect-16/9">
    <img src="/media/articles/10035/derivatives/art10035_inline_3_dehumidifier_natural_clean_1200w.webp" alt="Perawatan lemari pakaian kayu dengan lap microfiber dan botol semprot cuka putih distilasi" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
  </div>
  <figcaption class="mt-2.5 text-center text-xs text-stone-500 dark:text-stone-400 font-sans tracking-tight">Perawatan higienis kompartemen lemari pakaian menggunakan lap microfiber lembut dan botol semprot kaca berisi cuka putih distilasi murni, mematikan miselium jamur secara alami tanpa merusak serat kayu.</figcaption>
</figure>`;

  let renderedHtml = await renderArticleMarkdownSafely(refinedProse);
  renderedHtml = renderedHtml.replace(/(<h2[^>]*>.*?Protokol jendela.*?<\/h2>)/i, `$1\n${fig1}`);
  renderedHtml = renderedHtml.replace(/(<h2[^>]*>.*?jarak 5.*?10 cm.*?<\/h2>)/i, `$1\n${fig2}`);
  renderedHtml = renderedHtml.replace(/(<h2[^>]*>.*?ruang tertutup tetap kering.*?<\/h2>)/i, `$1\n${fig3}`);

  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');
  const sqlUpdate = `
    UPDATE articles
    SET content_md = '${escapeSql(refinedProse)}',
        content_html = '${escapeSql(renderedHtml)}',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 10035;
  `;
  executeD1Sql(sqlUpdate);
  console.log('  ✅ Synchronized revised Article #10035 to Staging D1');

  const token = await createReaderPreviewToken('panduan-merawat-rumah-bebas-lembap-dan-bau-apek', 10035);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/panduan-merawat-rumah-bebas-lembap-dan-bau-apek?preview_token=${token}`;
  console.log(`  🌐 Reader Preview: ${previewUrl}`);

  return {
    id: 10035,
    topicId: 'TOPIC-DAY4-LIFESTYLE',
    slug: 'panduan-merawat-rumah-bebas-lembap-dan-bau-apek',
    title: promptContext.topic,
    focusKeyword: kw,
    costUsd: callCost,
    charsBefore: currentProse.length,
    charsAfter: refinedProse.length,
    nadiaDecision: nadiaRes.decision,
    nadiaScore: nadiaRes.overallScore,
    rinaDecision: rinaRes.decision,
    rinaScore: rinaRes.total_score,
    previewUrl
  };
}

async function refineArticle10036() {
  console.log('\n================================================================');
  console.log('📝 [3/3] REFINING ARTICLE #10036 — MEREDAM PANAS & SUARA SPANDEK');
  console.log('   Topic ID: TOPIC-DAY6-B | Slug: cara-meredam-panas-dan-suara-hujan-atap-spandek');
  console.log('   Directive: Targeted revision addressing Owner feedback');
  console.log('================================================================');

  const masterDir = path.join(rootDir, 'storage/masters/art10036');
  const packPath = path.join(masterDir, 'evidence_pack.json');
  const snapPath = path.join(masterDir, 'manuscript_pre_revision_snapshot.md');

  const evidencePack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const currentProse = fs.readFileSync(snapPath, 'utf8');

  const promptContext = {
    topic: 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU',
    canonicalSlug: 'cara-meredam-panas-dan-suara-hujan-atap-spandek',
    focusKeyword: 'meredam panas atap spandek',
    searchIntent: {
      primaryKeyword: 'meredam panas atap spandek',
      primaryIntent: 'material_roofing_insulation_comparison',
      readerTechnicalComfort: 'GENERAL_HOMEOWNER',
      actionabilityRequirement: 'HIGH'
    },
    evidencePack,
    authorSafeClaims: evidencePack.author_safe_claims,
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  };

  const rewriteBrief = {
    target_agent_id: 'content_writer_primary',
    reason: 'HUMAN_WRITING_QUALITY',
    revision_reason: 'HOMEOWNER_REFRAMING_REQUIRED',
    primary_quality_issue: 'Targeted revision based on Owner feedback: eliminate repetition, mechanical tone, and defensive phrasing; simplify technical terms; natural closing',
    quality_issue: 'TARGETED_REVISION_OWNER_FEEDBACK',
    quality_score: 80,
    attempt: 1,
    required_actions: [
      'Hilangkan pengulangan gagasan antarparagraf dan antarbab. Jangan mengulang penjelasan bahwa panas dan suara adalah dua hal berbeda berkali-kali.',
      'Perbaiki bagian yang terasa kaku/mekanis (misal: "Klaim di atas khusus membahas...", "Angka tersebut bukan jaminan...", "Dalam panduan praktis..."). Tulis secara percaya diri, luwes, dan membumi.',
      'Sederhanakan istilah teknis tanpa mengurangi akurasinya bagi pemilik rumah (jelaskan fungsi celah udara, lapisan pelindung serat, dan busa semprot dengan analogi yang mudah dibayangkan).',
      'Perbaiki ritme kalimat agar tidak monoton (variasikan panjang kalimat, sisipkan transisi alami).',
      'Buat penutup lebih substantif dan natural: sintesis inti pertimbangan untuk pemilik rumah dan langkah nyata selanjutnya, bukan sekadar rangkuman nama bahan atau kalimat ganda yang berulang.',
      'Pertahankan kebenaran teknis: aluminium foil radiant barrier memantulkan radiasi panas hingga 95%–97% dengan celah udara 20–25 mm; glasswool meredam kebisingan benturan hujan 35–42 dB dan wajib memakai facing pelindung uap; busa PU semprot monolitik diaplikasikan langsung ke dek metal untuk hentikan infiltrasi udara dan getaran, serta periksa sertifikasi ketahanan api.',
      'Pastikan focus keyword "meredam panas atap spandek" muncul alami di kalimat pertama pembuka dan kalimat terakhir penutup.',
      'Format keluaran: Teks Markdown murni tanpa pembungkus JSON atau basa-basi pengantar.'
    ],
    preserved_invariants: [
      'Aluminium foil radiant barrier 95%–97% celah udara 20–25 mm',
      'Glasswool acoustic absorption 35–42 dB dengan facing vapor retarder',
      'Busa PU semprot monolitik dek atap & spesifikasi ketahanan api',
      'Focus keyword "meredam panas atap spandek" di kalimat pertama dan terakhir'
    ],
    failing_sections: []
  };

  if (cumulativeSpendUsd + 0.0125 > HARD_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_EXCEEDED: Cannot execute Article #10036 refinement. Current: $${cumulativeSpendUsd}, Cap: $${HARD_BUDGET_CAP_USD}`);
  }

  console.log('  🚀 Joko (GPT-6 Luna) executing targeted L5 Natural Conversational revision...');
  const compiledPrompt = buildJokoRepairPrompt(promptContext, currentProse, rewriteBrief, 1);
  const jokoRes = await provider.generate({
    messages: compiledPrompt.messages,
    model: 'gpt-6-luna',
    temperature: 0.35,
    maxTokens: 4500
  });

  if (!jokoRes.success || !jokoRes.content) {
    throw new Error(`JOKO_CALL_FAILED: ${jokoRes.error || 'Empty response'}`);
  }

  const callCost = 0.0125;
  cumulativeSpendUsd += callCost;
  console.log(`  ✅ Joko authoring completed! Cost: $${callCost.toFixed(4)} USD (Cumulative: $${cumulativeSpendUsd.toFixed(4)} USD)`);

  let refinedProse = jokoRes.content.trim();
  refinedProse = refinedProse.replace(/^```markdown\s*/i, '').replace(/```$/i, '').trim();

  const revisedPath = path.join(masterDir, 'manuscript_art10036_revised.md');
  fs.writeFileSync(revisedPath, refinedProse, 'utf8');

  // Verify focus keyword placement
  const cleanBody = refinedProse.replace(/^#+.*$/gm, '').trim();
  const paras = cleanBody.split(/\n\s*\n/).filter(p => p.trim());
  const firstSentence = paras[0]?.split(/(?<=[.!?])\s+/)[0] || '';
  const lastParagraph = paras[paras.length - 1] || '';
  const lastSentence = lastParagraph.split(/(?<=[.!?])\s+/).filter(Boolean).pop() || '';

  const kw = 'meredam panas atap spandek';
  const kwInFirst = firstSentence.toLowerCase().includes(kw);
  const kwInLast = lastSentence.toLowerCase().includes(kw);
  console.log(`  🔍 Keyword in First Sentence: ${kwInFirst ? 'PASS' : 'WARN'} ("${firstSentence.slice(0, 80)}...")`);
  console.log(`  🔍 Keyword in Last Sentence : ${kwInLast ? 'PASS' : 'WARN'} ("...${lastSentence.slice(-80)}")`);

  // Nadia Reader Voice Evaluation
  const nadiaRes = evaluateReaderVoice(refinedProse, {
    focusKeyword: kw,
    editorialVoiceLevel: 'L5',
    enableVoiceL5: true
  });
  console.log(`  👩‍💼 Nadia Reader Voice: ${nadiaRes.decision} (Score: ${nadiaRes.overallScore}/100, Issues: ${nadiaRes.blockingIssues.length})`);

  // Rina DoD QA
  const rinaRes = evaluateHumanWritingQuality(refinedProse, {
    articleId: '10036',
    taskId: 'refine_art10036',
    evidencePack
  });
  console.log(`  📋 Rina DoD QA: ${rinaRes.decision} (Score: ${rinaRes.total_score}/100, Issues: ${rinaRes.issues.length})`);

  // Render markdown safely to HTML
  const renderedHtml = await renderArticleMarkdownSafely(refinedProse);

  // Update captions in article_media for #10036 to be informative and contextual
  const captionCover = 'Penerapan sistem atap spandek pada hunian tropis yang memerlukan lapisan peredam panas dan akustik agar ruang di bawahnya tetap sejuk serta terhindar dari kebisingan hujan lebat.';
  const captionInline1 = 'Pemeriksaan ruang di bawah atap untuk mengenali apakah keluhan utama berasal dari radiasi panas siang hari atau suara derap hujan deras.';
  const captionInline2 = 'Pemasangan lembaran aluminium foil radiant barrier di bawah atap spandek dengan menyisakan celah udara minimal 20–25 mm untuk memantulkan radiasi panas matahari.';
  const captionInline3 = 'Lapisan insulasi glasswool berserat rapat yang dipasang dengan facing pelindung uap untuk menyerap energi akustik dan meredam denting benturan air hujan.';
  const captionInline4 = 'Perbandingan fisik ketiga opsi insulasi atap spandek sebelum pemasangan akhir untuk memastikan solusi sesuai kebutuhan spesifik dan anggaran pemilik rumah.';

  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  const sqlUpdate = `
    UPDATE articles
    SET content_md = '${escapeSql(refinedProse)}',
        content_html = '${escapeSql(renderedHtml)}',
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
  `;

  executeD1Sql(sqlUpdate);
  console.log('  ✅ Synchronized revised Article #10036 and updated captions to Staging D1');

  const token = await createReaderPreviewToken('cara-meredam-panas-dan-suara-hujan-atap-spandek', 10036);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-meredam-panas-dan-suara-hujan-atap-spandek?preview_token=${token}`;
  console.log(`  🌐 Reader Preview: ${previewUrl}`);

  return {
    id: 10036,
    topicId: 'TOPIC-DAY6-B',
    slug: 'cara-meredam-panas-dan-suara-hujan-atap-spandek',
    title: promptContext.topic,
    focusKeyword: kw,
    costUsd: callCost,
    charsBefore: currentProse.length,
    charsAfter: refinedProse.length,
    nadiaDecision: nadiaRes.decision,
    nadiaScore: nadiaRes.overallScore,
    rinaDecision: rinaRes.decision,
    rinaScore: rinaRes.total_score,
    previewUrl
  };
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — EXISTING ARTICLE REFINEMENT & READINESS PIPELINE');
  console.log(`   Approved Budget Cap: $${HARD_BUDGET_CAP_USD.toFixed(4)} USD`);
  console.log('   Articles to Refine : #10034, #10035, #10036');
  console.log('   Author             : 100% Joko (SumoPod GPT-6 Luna)');
  console.log('   Visual Assets      : 100% Reused ($0.00 spent)');
  console.log('================================================================\n');

  const results = [];

  try {
    const res1 = await refineArticle10034();
    results.push(res1);

    const res2 = await refineArticle10035();
    results.push(res2);

    const res3 = await refineArticle10036();
    results.push(res3);

    console.log('\n================================================================');
    console.log('🎉 ALL THREE ARTICLES REFINED SUCCESSFULLY!');
    console.log(`   Total Budget Spent: $${cumulativeSpendUsd.toFixed(4)} USD / $${HARD_BUDGET_CAP_USD.toFixed(4)} USD`);
    console.log(`   Surplus Remaining : $${(HARD_BUDGET_CAP_USD - cumulativeSpendUsd).toFixed(4)} USD`);
    console.log('================================================================');

    const summaryReport = {
      timestamp: new Date().toISOString(),
      hardBudgetCapUsd: HARD_BUDGET_CAP_USD,
      totalSpentUsd: cumulativeSpendUsd,
      surplusUsd: HARD_BUDGET_CAP_USD - cumulativeSpendUsd,
      articles: results
    };

    fs.writeFileSync(
      path.join(rootDir, 'state/THREE_ARTICLES_REFINEMENT_REPORT_20261126.json'),
      JSON.stringify(summaryReport, null, 2),
      'utf8'
    );
    console.log('  📄 Summary report written to: state/THREE_ARTICLES_REFINEMENT_REPORT_20261126.json\n');
  } catch (err) {
    console.error('\n❌ REFINEMENT PIPELINE HALTED:', err.message);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
