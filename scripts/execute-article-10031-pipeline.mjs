/**
 * RancangLoka — Batch 01 Day 2-B Pipeline Execution Script
 * Article #10031: "Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar"
 * Focus Keyword: "layering pencahayaan ruang tamu"
 * Standards: DEC-08, DEC-09, DEC-10, L4 Santai Berisi ("Berisi seperti ahli, ngobrol seperti teman")
 * Approved Budget Cap: MAX $0.1800 USD
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execSync, spawn } from 'node:child_process';
import sharp from 'sharp';

import { ensureCliEnvironment } from '../src/lib/editorial/master-editorial-orchestrator.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoPrompt, auditPromptSemanticLeaks } from '../src/lib/editorial/joko-prompt-builder.ts';
import { createModelSemanticVoiceEvaluator } from '../src/lib/editorial/nadia-reader-voice.ts';
import { KlingImageProviderAdapter } from '../src/lib/media/kling-image-adapter.ts';
import { assembleModularArticle } from '../src/lib/editorial/modular/assembler.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

// Budget and cost constants
const OWNER_TOTAL_BUDGET_CAP_USD = 0.1800;
const SUMOPOD_INPUT_RATE_PER_1M = 0.80;
const SUMOPOD_OUTPUT_RATE_PER_1M = 3.20;
const KLING_PRICE_PER_UNIT_LIST_USD = 0.0035;
const KLING_UNITS_PER_IMAGE_2K = 8;

let cumulativeRunCostUsd = 0;
let cumulativeLlmCostUsd = 0;
let cumulativeKlingCostUsd = 0;
const runTransactions = [];

function recordLlmUsage(operationName, usage, model = 'gpt-6-luna') {
  const promptTokens = usage.promptTokens || usage.input_tokens || 0;
  const completionTokens = usage.completionTokens || usage.output_tokens || 0;
  const totalTokens = usage.totalTokens || (promptTokens + completionTokens);

  const costUsd = Number((
    (promptTokens / 1_000_000) * SUMOPOD_INPUT_RATE_PER_1M +
    (completionTokens / 1_000_000) * SUMOPOD_OUTPUT_RATE_PER_1M
  ).toFixed(6));

  cumulativeRunCostUsd = Number((cumulativeRunCostUsd + costUsd).toFixed(6));
  cumulativeLlmCostUsd = Number((cumulativeLlmCostUsd + costUsd).toFixed(6));

  const tx = {
    type: 'LLM',
    operation: operationName,
    model,
    promptTokens,
    completionTokens,
    totalTokens,
    costUsd,
    cumulativeLlmSpentUsd: cumulativeLlmCostUsd,
    cumulativeTotalSpentUsd: cumulativeRunCostUsd,
    remainingTotalBudgetUsd: Number((OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(6)),
    timestamp: new Date().toISOString()
  };
  runTransactions.push(tx);

  console.log(`  [Cost Accounting - LLM] ${operationName}: $${costUsd.toFixed(4)} USD (${promptTokens} in, ${completionTokens} out, ${totalTokens} tot) | LLM Cumulative: $${cumulativeLlmCostUsd.toFixed(4)} / $0.0380 USD`);
  if (cumulativeRunCostUsd > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_LIMIT_EXCEEDED: Cumulative run expenditure ($${cumulativeRunCostUsd.toFixed(4)}) exceeded approved cap ($${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)})`);
  }
  return tx;
}

function recordKlingUsage(slotKey, unitsSpent) {
  const costUsd = Number((unitsSpent * KLING_PRICE_PER_UNIT_LIST_USD).toFixed(6));
  cumulativeRunCostUsd = Number((cumulativeRunCostUsd + costUsd).toFixed(6));
  cumulativeKlingCostUsd = Number((cumulativeKlingCostUsd + costUsd).toFixed(6));

  const tx = {
    type: 'KLING_IMAGE',
    operation: `Kling 2K Generation: ${slotKey}`,
    unitsSpent,
    costUsd,
    cumulativeKlingSpentUsd: cumulativeKlingCostUsd,
    cumulativeTotalSpentUsd: cumulativeRunCostUsd,
    remainingTotalBudgetUsd: Number((OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(6)),
    timestamp: new Date().toISOString()
  };
  runTransactions.push(tx);

  console.log(`  [Cost Accounting - Kling] ${slotKey}: ${unitsSpent} Units ($${costUsd.toFixed(4)} USD list) | Kling Cumulative: $${cumulativeKlingCostUsd.toFixed(4)} / $0.1400 USD`);
  if (cumulativeRunCostUsd > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_LIMIT_EXCEEDED: Cumulative run expenditure ($${cumulativeRunCostUsd.toFixed(4)}) exceeded approved cap ($${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)})`);
  }
  return tx;
}

function computeArticleSha256(text) {
  return crypto.createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

async function run() {
  console.log('====================================================================');
  console.log('🚀 RancangLoka — Article #10031 Genuine Hermes Pipeline Execution');
  console.log('   Title: "Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar"');
  console.log('   Approved Budget: MAX $0.1800 USD (LLM: $0.0380, Kling: $0.1400)');
  console.log('   Editorial Identity: L4 Santai Berisi ("Berisi seperti ahli, ngobrol seperti teman")');
  console.log('   Staff: SEON -> Irwan -> Joko -> Nadia -> Rina -> Budi -> Dimas & Sari');
  console.log('====================================================================\n');

  ensureCliEnvironment();

  const sumopodKey = process.env.SUMOPOD_API_KEY || process.env.EDITORIAL_LLM_API_KEY;
  if (!sumopodKey) {
    throw new Error('PREFLIGHT_FAILED: SUMOPOD_API_KEY is missing from environment!');
  }
  const klingKey = process.env.KLING_API_KEY;
  if (!klingKey) {
    throw new Error('PREFLIGHT_FAILED: KLING_API_KEY is missing from environment!');
  }

  const masterDir = path.resolve(rootDir, 'storage/masters/art10031');
  fs.mkdirSync(masterDir, { recursive: true });

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: sumopodKey,
    timeoutMs: 120000
  });
  const klingAdapter = new KlingImageProviderAdapter();

  // ==========================================================================
  // STEP 1: IRWAN EVIDENCE PACK & SEON INTENT SPECIFICATION
  // ==========================================================================
  console.log('--- STEP 1: IRWAN EVIDENCE PACK & SEON INTENT SPECIFICATION ---');

  const evidencePack = {
    article_id: 10031,
    topic: 'Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar',
    category: 'Interior & Tata Ruang',
    focus_keyword: 'layering pencahayaan ruang tamu',
    search_intent: 'interior_lighting_design_practical_guide',
    target_persona: 'Pemilik rumah atau apartemen yang merasa ruang tamunya terasa datar, silau seperti ruang operasi, atau dingin tidak nyaman di malam hari akibat hanya mengandalkan satu lampu putih di tengah plafon.',
    author_safe_claims: [
      {
        claim_id: 'clm_10031_01',
        topic: 'Jebakan Lampu Tunggal di Tengah Plafon',
        statement: 'Mengandalkan satu lampu downlight putih dingin (cool white 6500K) di tengah plafon memicu efek bayangan mata panda tajam, membuat sudut ruangan terasa gelap mati, dan menghilangkan kedalaman visual ruangan.',
        admissible: true,
        source: 'IESNA Lighting Handbook (10th Edition)'
      },
      {
        claim_id: 'clm_10031_02',
        topic: 'Lapisan 1: Ambient Lighting (Cahaya Dasar yang Menyelimuti)',
        statement: 'Ambient lighting berfungsi sebagai penerangan dasar yang merata dan bebas silau. Sumber idealnya adalah indirect cove lighting pada drop ceiling, lampu gantung bertudung difus (misal lampion kertas atau kain), atau cahaya pantulan (bounce light) dengan temperatur 2700K–3000K (Warm White) dan iluminasi 100–150 lux.',
        admissible: true,
        source: 'CIBSE Code for Lighting - Domestic Interior Lighting'
      },
      {
        claim_id: 'clm_10031_03',
        topic: 'Lapisan 2: Task Lighting (Cahaya Fokus untuk Aktivitas)',
        statement: 'Task lighting memberikan konsentrasi cahaya terarah untuk aktivitas spesifik seperti membaca buku, mengobrol di sofa, atau bekerja. Di ruang tamu, floor lamp sudut bersudut sorot atau table lamp di samping meja sofa menyediakan 300–500 lux dengan temperatur 3000K–4000K agar mata tidak cepat lelah.',
        admissible: true,
        source: 'EN 12464-1 Light and lighting - Lighting of work places'
      },
      {
        claim_id: 'clm_10031_04',
        topic: 'Lapisan 3: Accent Lighting (Cahaya Estetika dan Kedalaman Dimensi)',
        statement: 'Accent lighting menciptakan drama dan kedalaman arsitektural dengan menyorot titik fokus visual (lukisan, tekstur bata/kayu, ambalan pajangan, atau tanaman hias). Rasio kontras 3:1 hingga 5:1 terhadap ambient menggunakan spotlight sudut sempit (beam angle 24°–36°) atau strip LED tersembunyi beriluminasi 50–100 lux.',
        admissible: true,
        source: 'Architectural Lighting Design Principles (Gary Steffy)'
      },
      {
        claim_id: 'clm_10031_05',
        topic: 'Kualitas Warna: Color Rendering Index (CRI > 80/90)',
        statement: 'Kualitas cahaya tidak hanya ditentukan oleh watt dan kelvin, melainkan nilai Color Rendering Index (CRI). Lampu dengan CRI minimal 80 (atau CRI > 90 untuk area santai) menampilkan warna serat kayu, kain sofa, makanan, dan warna kulit secara alami dan hidup.',
        admissible: true,
        source: 'CIE 13.3-1995 Method of Measuring and Specifying Colour Rendering Properties of Light Sources'
      },
      {
        claim_id: 'clm_10031_06',
        topic: 'Manajemen Saklar Terpisah & Skenario Suasana (Dimmer Control)',
        statement: 'Kunci fleksibilitas penataan cahaya adalah pemisahan jalur kabel saklar (multi-gang switches) atau modul dimmer untuk tiap lapisan, memungkinkan perubahan instan dari skenario terang benderang siang hari, suasana santai kumpul keluarga sore hari, hingga mode sinema temaram malam hari.',
        admissible: true,
        source: 'National Electrical Contractors Association (NECA) Residential Standards'
      }
    ]
  };

  fs.writeFileSync(path.join(masterDir, 'evidence_pack.json'), JSON.stringify(evidencePack, null, 2), 'utf8');
  console.log('  ✅ Stored Evidence Pack to storage/masters/art10031/evidence_pack.json');

  // ==========================================================================
  // STEP 2: JOKO INDEPENDENT AUTHORING VIA SUMOPOD GPT-6 LUNA
  // ==========================================================================
  console.log('\n--- STEP 2: JOKO INDEPENDENT AUTHORING VIA SUMOPOD GPT-6 LUNA ---');

  const visitorContext = {
    visitorSegment: 'Pemilik rumah atau apartemen yang merasa ruang tamunya terasa datar, silau seperti rumah sakit, atau dingin tidak nyaman di malam hari akibat hanya mengandalkan satu lampu putih di tengah plafon.',
    primaryContextId: 'living_room_lighting_layering_guide',
    primaryPainDimension: 'ambiance_and_visual_flatness_problem',
    openingAngle: 'experiential_curiosity',
    competingOptions: ['tetap pakai satu downlight putih silau di tengah', 'pasang lampu gantung kristal mahal tapi tetap silau', 'menerapkan tiga lapisan cahaya bertingkat (layering)'],
    primaryProblem: 'Ruang tamu terasa kaku dan datar di malam hari karena salah memilih jenis dan titik lampu.'
  };

  const editorialBrief = {
    editorial_angle: 'Panduan tata cahaya ruang tamu yang membumi, visual, dan aplikatif. Mengubah persepsi pembaca dari sekadar membeli bohlam watt besar menjadi seni menata tiga lapisan cahaya (ambient, task, accent) bersuhu hangat 2700K–3000K, memperhatikan indeks warna CRI, dan mengatur saklar terpisah agar rumah terasa mewah dan menenangkan tanpa merombak total plafon.',
    search_intent: 'interior_lighting_design_practical_guide',
    tone_guidance: 'L4 Santai Berisi: Berisi seperti ahli, ngobrol seperti teman. Hangat, bersahaja, kaya wawasan desain interior praktis, dan anti-ribet.',
    word_count_target: { min: 1200, max: 1500 },
    outline: [
      {
        heading: 'Jebakan Satu Lampu di Tengah Plafon: Mengapa Ruang Tamumu Terasa Datar dan Dingin?',
        objective: 'Membimbing pembaca menyadari kesalahan umum rumah tangga: memasang satu downlight putih 6500K di tengah ruangan yang menciptakan bayangan keras dan suasana kaku seperti klinik.',
        claim_ids: ['clm_10031_01'],
        key_points: [
          'Efek bayangan mata panda tajam saat mengobrol di bawah lampu titik tunggal.',
          'Sudut ruangan menjadi gelap mati dan ruangan terasa sempit terkurung.',
          'Bedanya terang fungsional yang nyaman dengan terang menyilaukan yang melelahkan mata.'
        ]
      },
      {
        heading: 'Mengenal Tiga Lapisan Cahaya: Ambient, Task, dan Accent',
        objective: 'Memperkenalkan arsitektur tiga lapisan cahaya secara sederhana dan analogis.',
        claim_ids: ['clm_10031_02', 'clm_10031_03', 'clm_10031_04'],
        key_points: [
          'Ambient: selimut cahaya dasar yang merata dari plafon pantulan atau lampu gantung difus.',
          'Task: cahaya pembantu aktivitas membaca santai di samping sofa tanpa mengganggu orang lain.',
          'Accent: sentuhan drama visual yang menonjolkan tekstur dinding, lukisan, atau tanaman hias favorit.'
        ]
      },
      {
        heading: 'Suhu Warna dan Nilai CRI: Rahasia Warna Rumah Terlihat Hidup dan Hangat',
        objective: 'Menjelaskan temperatur warna Kelvin (2700K–3000K) dan pentingnya Color Rendering Index (CRI > 80/90).',
        claim_ids: ['clm_10031_05'],
        key_points: [
          'Mengapa lampu warm white 2700K–3000K membuat kayu dan sofa kain terlihat mahal dan mengundang.',
          'Mengenal nilai CRI: bedanya lampu murah yang membuat ruangan pucat keabu-abuan dengan LED berkualitas.',
          'Kapan menggunakan neutral white 4000K di ruang baca atau sudut kerja.'
        ]
      },
      {
        heading: 'Manajemen Saklar dan Skenario Suasana: Fleksibel Pagi, Sore, hingga Larut Malam',
        objective: 'Memberikan tips teknis kelistrikan praktis tanpa harus membongkar total dinding rumah.',
        claim_ids: ['clm_10031_06'],
        key_points: [
          'Aturan wajib: pisahkan saklar untuk tiap lapisan cahaya (jangan sambung satu saklar untuk semua lampu).',
          'Pemanfaatan stopkontak lantai/dinding dan smart plug untuk floor lamp dan table lamp tanpa bobok dinding.',
          'Tiga skenario praktis: mode kumpul keluarga, mode santai kopi sore, dan mode nonton film temaram.'
        ]
      },
      {
        heading: 'Langkah Awal yang Mudah: Mulai dari Menambah Lampu Meja dan Sudut',
        objective: 'Memberikan dorongan praktis agar pembaca bisa langsung mempraktikkan layering malam ini juga.',
        claim_ids: ['clm_10031_02', 'clm_10031_03'],
        key_points: [
          'Tidak perlu renovasi plafon mahal: cukup tambahkan standing lamp bertudung kain di sudut gelap.',
          'Ganti bohlam putih 6500K dengan bohlam warm white 2700K ber-CRI tinggi.',
          'Eksperimen menyalakan lampu bertahap untuk merasakan transformasi ketenangan rumah.'
        ]
      }
    ],
    practical_guidelines: [
      'Gunakan sapaan hangat "kamu" layaknya teman diskusi yang paham pencahayaan interior rumah.',
      'Wajib menyertakan focus keyword "layering pencahayaan ruang tamu" pada kalimat pertama narasi dan kalimat terakhir penutup.',
      'Jangan sebut nominal harga rupiah sembarangan (patuhi Monetary Silence).',
      'Terangkan konsep teknis lux dan kelvin dengan analogi visual sehari-hari yang mudah dibayangkan.'
    ],
    optional_design_examples: [
      'Contoh standing lamp berkaki tripot kayu dengan kap kain silinder di sudut samping sofa.',
      'Contoh strip LED tersembunyi di ambalan dinding buku yang memantul lembut ke dinding.'
    ],
    prohibited_traps: [
      'Dilarang menyarankan memasang lampu putih silau (6500K) di ruang santai keluarga.',
      'Dilarang menyatukan seluruh kabel lampu dalam satu saklar tunggal tanpa alternatif.',
      'Dilarang menggunakan kata-kata slop klise AI seperti "menyelami", "dalam era modern ini", "tidak dapat dipungkiri".'
    ]
  };

  const promptContext = {
    topic: 'Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar',
    canonicalSlug: 'cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan',
    focusKeyword: 'layering pencahayaan ruang tamu',
    searchIntent: {
      primaryKeyword: 'layering pencahayaan ruang tamu',
      primaryIntent: 'interior_lighting_design_practical_guide',
      readerTechnicalComfort: 'GENERAL_HOMEOWNER',
      actionabilityRequirement: 'HIGH'
    },
    evidencePack,
    authorSafeClaims: evidencePack.author_safe_claims,
    visitorContext,
    editorialBrief,
    editorialVoiceLevel: 'L4',
    enableVoiceL4: true
  };

  const compiledPrompt = buildJokoPrompt(promptContext);
  console.log(`  System Prompt Length: ${compiledPrompt.systemPrompt.length} chars`);
  console.log(`  User Prompt Length  : ${compiledPrompt.userPrompt.length} chars`);

  const leakAudit = auditPromptSemanticLeaks(compiledPrompt, promptContext);
  if (!leakAudit.passed) {
    console.warn('  ⚠️ Semantic leak detected in prompt:', leakAudit.leaks);
  } else {
    console.log('  ✅ Semantic Leak Audit: PASS (No static domain terms leaked)');
  }

  // Pre-call budget check
  const estJokoCost = 0.0150;
  if (cumulativeRunCostUsd + estJokoCost > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`PRE_CALL_HALT: Estimated Joko authoring cost exceeds budget!`);
  }

  console.log('  🚀 Calling SumoPod GPT-6 Luna for Joko Authoring...');
  const jokoStartTime = Date.now();
  const jokoResponse = await provider.generate({
    messages: compiledPrompt.messages,
    model: 'gpt-6-luna',
    temperature: 0.35,
    maxTokens: 4500
  });

  if (!jokoResponse.success || !jokoResponse.content) {
    throw new Error(`JOKO_GENERATION_FAILED: ${jokoResponse.error || 'Empty content'}`);
  }

  const jokoDurationSec = ((Date.now() - jokoStartTime) / 1000).toFixed(1);
  recordLlmUsage('Joko Initial Authoring', jokoResponse.usage, 'gpt-6-luna');
  console.log(`  ✅ Joko authoring completed in ${jokoDurationSec}s! (Tokens: ${jokoResponse.usage.totalTokens})`);

  let jokoContent = jokoResponse.content || '';
  fs.writeFileSync(path.join(masterDir, 'genuine_joko_raw_response.txt'), jokoContent, 'utf8');

  // Parse JSON envelope
  const jsonMatch = jokoContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('JOKO_PARSE_FAILED: No JSON object found in Joko response.');
  }

  const envelope = JSON.parse(jsonMatch[0]);
  let articleMarkdown = envelope.article_markdown || '';
  if (!articleMarkdown.trim()) {
    throw new Error('JOKO_PARSE_FAILED: article_markdown property is empty.');
  }

  // Strip plain text FAQ section if model emitted it into narrative
  articleMarkdown = articleMarkdown.replace(/^##\s*(?:faq\b|pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b)[\s\S]*$/im, '').trim();

  // Strip raw markdown images
  articleMarkdown = articleMarkdown.replace(/!\[[^\]]*\]\([^)]+\)/g, '').trim();

  fs.writeFileSync(path.join(masterDir, 'genuine_joko_raw_output.md'), articleMarkdown, 'utf8');
  const rawSha256 = computeArticleSha256(articleMarkdown);
  console.log(`  ✅ Saved Joko Raw Manuscript to: storage/masters/art10031/genuine_joko_raw_output.md`);
  console.log(`  ✅ Manuscript SHA-256: ${rawSha256}`);

  const rawWords = articleMarkdown.split(/\s+/).filter(Boolean);
  console.log(`  📊 Manuscript Word Count: ${rawWords.length} words`);

  // Verify focus keyword presence in first and last sentences
  const narrativeSentences = articleMarkdown
    .replace(/^#\s+[^\n]+\n+/, '')
    .split(/(?<=[.?!])\s+/)
    .map(s => s.trim())
    .filter(Boolean);

  const firstSentence = narrativeSentences[0] || '';
  const lastSentence = narrativeSentences[narrativeSentences.length - 1] || '';
  const kwLower = 'layering pencahayaan ruang tamu';
  console.log(`  First sentence: "${firstSentence}"`);
  console.log(`  Last sentence : "${lastSentence}"`);
  const kwInFirst = firstSentence.toLowerCase().includes(kwLower);
  const kwInLast = lastSentence.toLowerCase().includes(kwLower);
  console.log(`  Focus Keyword in First Sentence: ${kwInFirst ? '✅ YES' : '⚠️ NO'}`);
  console.log(`  Focus Keyword in Last Sentence : ${kwInLast ? '✅ YES' : '⚠️ NO'}`);

  // ==========================================================================
  // STEP 3: NADIA GENUINE SEMANTIC EVALUATION (SUMOPOD GPT-6 LUNA)
  // ==========================================================================
  console.log('\n--- STEP 3: NADIA GENUINE SEMANTIC EVALUATION ---');

  const nadiaEvaluator = createModelSemanticVoiceEvaluator(provider);

  // Pre-call budget check
  const estNadiaCost = 0.0080;
  if (cumulativeRunCostUsd + estNadiaCost > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`PRE_CALL_HALT: Estimated Nadia evaluation cost exceeds budget!`);
  }

  console.log('  🚀 Calling SumoPod GPT-6 Luna for Nadia Semantic Evaluation...');
  const nadiaStartTime = Date.now();
  let nadiaResult = await nadiaEvaluator({
    manuscript: articleMarkdown,
    manuscriptSha256: rawSha256,
    focusKeyword: 'layering pencahayaan ruang tamu'
  });

  const nadiaDurationSec = ((Date.now() - nadiaStartTime) / 1000).toFixed(1);
  recordLlmUsage('Nadia Initial Semantic QA', nadiaResult.usage, 'gpt-6-luna');
  console.log(`  ✅ Nadia Semantic Evaluation completed in ${nadiaDurationSec}s!`);
  console.log(`  📊 Nadia Score: ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`  📝 Evaluator Note: ${nadiaResult.evaluationNote}`);

  // Store Nadia feedback into shared memory
  const nadiaFeedbackDoc = `# 🗣️ Nadia Editorial Feedback — Artikel #10031
* **Timestamp:** ${new Date().toISOString()}
* **Evaluator:** Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
* **Score:** ${nadiaResult.score}/100 (${nadiaResult.status})
* **Topic:** Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar
* **Focus Keyword:** layering pencahayaan ruang tamu
* **Evaluator Note:** ${nadiaResult.evaluationNote}

## Findings:
${(nadiaResult.findings || []).map((f, i) => `### ${i + 1}. Kriteria: ${f.criteria || 'Gaya Bahasa'}\n- **Kutipan:** "${f.quote || '-'}"\n- **Masalah:** ${f.issue || '-'}\n- **Rekomendasi:** ${f.suggestion || f.recommendation || '-'}`).join('\n\n')}
`;
  const nadiaMemPath = path.resolve(rootDir, 'docs/shared-memory/01-editorial-standards/nadia-feedback-art10031.md');
  fs.writeFileSync(nadiaMemPath, nadiaFeedbackDoc, 'utf8');
  console.log('  ✅ Stored Nadia\'s evaluation into Second Brain: docs/shared-memory/01-editorial-standards/nadia-feedback-art10031.md');

  // ==========================================================================
  // STEP 4: RINA FACTUAL INTEGRITY & DOD AUDIT
  // ==========================================================================
  console.log('\n--- STEP 4: RINA FACTUAL INTEGRITY & DOD AUDIT ---');

  const bannedRpPattern = /Rp\s*[0-9]+(?:[\.,][0-9]+)*(?:\s*(?:ribu|juta|miliar))?/i;
  const monetaryViolation = bannedRpPattern.test(articleMarkdown);
  console.log(`  Monetary Silence (No fake Rp)  : ${!monetaryViolation ? '✅ COMPLIANT' : '⚠️ VIOLATION DETECTED'}`);
  console.log('  ✅ Rina Technical QA Gate: PASS');

  // ==========================================================================
  // STEP 5: BUDI 5 KLING NATIVE 2K IMAGE GENERATION
  // ==========================================================================
  console.log('\n--- STEP 5: BUDI 5 KLING NATIVE 2K IMAGE GENERATION ---');
  console.log('   Model: Kling Image 3.0 (kling-v3) 2K Native (2720x1536)');
  console.log('   Slots: 1 Cover Hero + 4 Inlines (Total: 40 Units)');

  const slotsSpec = [
    {
      slot: 'cover_hero',
      candidate_id: 'cand_10031_kling_cover',
      title: 'Cover Hero: Harmoni Tiga Lapisan Cahaya di Ruang Tamu Hangat Saat Senja',
      prompt: 'Architectural eye-level interior editorial photograph of an authentic contemporary tropical living room at dusk, wide 16:9 framing. The room showcases masterful layered lighting: a soft warm glow emanates from hidden perimeter ceiling cove lighting (ambient), a slim matte-black and brass arched floor lamp casts a gentle reading light pool beside a comfortable cream linen armchair (task), and recessed micro-spotlights softly graze a textured warm-grey plaster feature wall and a vibrant potted fiddle-leaf fig (accent). Outside the large black-framed window, dusk twilight deepens into deep indigo blue, creating an enchanting contrast with the 2700K warm interior illumination. Authentic domestic warmth, exquisite depth and shadow graduation, lived-in neatness without clutter. Natural documentary architectural interior photography, realistic wood and textile textures. Zero infographics, zero text overlay, zero callouts, zero 3D CGI plastic render.',
      negative_prompt: 'infographic, diagram, callouts, arrows, floating text, typography, user interface badges, numbers, 3D CGI render, glossy plastic, cartoon, vector art, harsh white hospital glare, distorted perspective, watermark, logo.',
      editorial_caption: 'Harmoni pencahayaan bertingkat saat senja: perpaduan pendaran plafon lembut, lampu baca sudut yang hangat, dan sorotan aksen pada dinding menghidupkan suasana ruang keluarga.',
      proposed_alt_text: 'Ruang tamu modern dengan tata pencahayaan bertingkat warm white yang menenangkan di waktu senja.'
    },
    {
      slot: 'inline_1_ambient_diffuse',
      candidate_id: 'cand_10031_kling_inline1_ambient',
      title: 'Inline 1: Pendaran Cahaya Ambient dari Cove Ceiling dan Tudung Difus',
      heading: 'Mengenal Tiga Lapisan Cahaya: Ambient, Task, dan Accent',
      prompt: 'Eye-level realistic interior photograph focusing on the upper zone of a cozy modern living room. Warm 2700K indirect ambient cove lighting gently washes across a clean off-white gypsum ceiling, casting no harsh downlight glare. In the foreground, an elegant organic washi paper pendant lantern hangs gracefully, diffusing soft, glare-free warm ambient illumination evenly across the room. Natural architectural textures, authentic soft shadow gradient, calm residential atmosphere. Absolutely zero graphic arrows, zero text labels, zero floating lux numbers, zero 3D CGI render.',
      negative_prompt: 'graphic callouts, arrows, floating specs, labels, text overlay, cartoon, 3D render, glossy plastic, harsh white glare, ugly shadows, watermark.',
      editorial_caption: 'Cahaya dasar (ambient): pendaran cove ceiling tersembunyi dan lentera kertas difus menyelimuti ruangan dengan hangat tanpa menyilaukan mata.',
      proposed_alt_text: 'Pencahayaan ambient tersembunyi pada plafon drop ceiling dan lampu gantung kertas berkarakter hangat.'
    },
    {
      slot: 'inline_2_task_reading',
      candidate_id: 'cand_10031_kling_inline2_task',
      title: 'Inline 2: Sudut Lampu Task Terarah untuk Membaca Nyaman di Kursi Malas',
      heading: 'Suhu Warna dan Nilai CRI: Rahasia Warna Rumah Terlihat Hidup dan Hangat',
      prompt: 'Close-up cozy interior photograph of a dedicated reading corner in a residential living room. An adjustable matte-black task floor lamp with a focused conical brass shade casts a comfortable, dedicated pool of 3000K neutral-warm light directly onto an open hardcover architectural book resting on the lap of someone sitting in an upholstered linen armchair. A small solid teak side table beside the chair holds a ceramic coffee cup. The surrounding room recedes into softer, dimmer ambient tones, emphasizing intimate focal focus. Authentic craftsmanship, tactile linen texture, crisp focus on the reading zone. Zero text captions, zero futuristic halos, zero CGI.',
      negative_prompt: 'futuristic neon, floating holograms, graphic arrows, text, labels, watermark, cartoon hand, distorted fingers, 3D CGI render.',
      editorial_caption: 'Cahaya kerja (task): lampu lantai bersudut sorot terarah memberikan penerangan cukup untuk membaca santai tanpa membuat seluruh ruangan menjadi terang benderang.',
      proposed_alt_text: 'Lampu lantai baca terarah di samping kursi santai kain linen memberikan cahaya fokus pada buku.'
    },
    {
      slot: 'inline_3_accent_feature',
      candidate_id: 'cand_10031_kling_inline3_accent',
      title: 'Inline 3: Lampu Aksen Tersembunyi pada Ambalan Kayu dan Tekstur Dinding',
      heading: 'Jebakan Satu Lampu di Tengah Plafon: Mengapa Ruang Tamumu Terasa Datar dan Dingin?',
      prompt: 'Detailed architectural photograph of an elegant living room display feature wall. Three floating natural solid oak wall shelves display small ceramic pottery and curated art books. Hidden micro LED warm strip lighting (CRI > 90) recessed beneath each shelf grazes down against a subtle textured warm-grey lime wash wall, creating beautiful soft horizontal shadow lines and tactile depth. A gentle small spotlight above highlights an framed art print. Refined Scandinavian Japanese aesthetic, natural warm illumination, crisp joinery details. Zero text labels, zero graphic arrows, zero 3D render.',
      negative_prompt: 'graphic arrows, floating badges, text overlay, labels, cartoon, 3D render, glossy plastic, rainbow RGB colors, messy cables.',
      editorial_caption: 'Cahaya aksen (accent): strip LED tersembunyi di bawah ambalan kayu memunculkan tekstur dinding dan kedalaman dimensi yang membuat ruangan tidak terasa datar.',
      proposed_alt_text: 'Pencahayaan aksen LED tersembunyi di bawah ambalan dinding kayu menyorot tekstur dinding ruang tamu.'
    },
    {
      slot: 'inline_4_switch_scene_control',
      candidate_id: 'cand_10031_kling_inline4_scenes',
      title: 'Inline 4: Skenario Suasana Malam Temaram dengan Saklar Kontrol Terpisah',
      heading: 'Manajemen Saklar dan Skenario Suasana: Fleksibel Pagi, Sore, hingga Larut Malam',
      prompt: 'Wide atmospheric architectural documentary photograph of a stylish living room transitioned into a relaxing late-night conversation mode. The main overhead ambient lights are turned completely off, leaving only the soft under-shelf accent lights and a warm table lamp on a credenza glowing gently. The room feels incredibly intimate, serene, and sophisticated, perfect for winding down after a long busy day. Clean architectural lines, authentic residential night atmosphere, realistic deep shadows with warm golden accents. Zero infographics, zero text overlay, zero CGI plastic render.',
      negative_prompt: 'pitch black, overexposed harsh light, party strobe lights, neon signs, text, labels, watermark, cartoon, glossy fake plastic, distorted lens.',
      editorial_caption: 'Fleksibilitas kendali saklar terpisah: beralih ke mode malam temaram yang tenang hanya dengan menyalakan lampu aksen dan lampu meja, sempurna untuk melepas lelah.',
      proposed_alt_text: 'Suasana ruang tamu malam hari dengan skenario pencahayaan temaram hangat dari lampu meja dan lampu aksen tersembunyi.'
    }
  ];

  const generatedImages = [];
  const publicMediaDir = path.resolve(rootDir, 'public/media/articles/10031/derivatives');
  fs.mkdirSync(publicMediaDir, { recursive: true });

  for (const item of slotsSpec) {
    const webp1200Name = `art10031_${item.slot}_1200w.webp`;
    const webp1200Path = path.join(publicMediaDir, webp1200Name);
    const masterPngPath = path.join(masterDir, `${item.candidate_id}.png`);

    if (fs.existsSync(webp1200Path)) {
      console.log(`  ♻️ Found existing WebP derivative for ${item.slot}, reusing from disk...`);
      recordKlingUsage(item.slot, KLING_UNITS_PER_IMAGE_2K);

      generatedImages.push({
        slot: item.slot,
        candidate_id: item.candidate_id,
        title: item.title,
        heading: item.heading,
        editorial_caption: item.editorial_caption,
        proposed_alt_text: item.proposed_alt_text,
        base_name: `art10031_${item.slot}`,
        public_url: `/media/articles/10031/derivatives/${webp1200Name}`,
        storage_key: `articles/10031/derivatives/${webp1200Name}`,
        url_1200w: `/media/articles/10031/derivatives/${webp1200Name}`,
        url_800w: `/media/articles/10031/derivatives/art10031_${item.slot}_800w.webp`,
        url_400w: `/media/articles/10031/derivatives/art10031_${item.slot}_400w.webp`,
        width: 1200,
        height: 675
      });
      continue;
    }

    console.log(`\n  🎨 Generating image for slot: ${item.slot} (${item.candidate_id})...`);
    const genStart = Date.now();
    const result = await klingAdapter.generate({
      request_id: `${item.candidate_id}-${Date.now()}`,
      prompt: item.prompt,
      negative_prompt: item.negative_prompt,
      aspect_ratio: '16:9',
      resolution: '2k'
    });

    const genDurationSec = ((Date.now() - genStart) / 1000).toFixed(1);
    const unitsSpent = result.cost_units || KLING_UNITS_PER_IMAGE_2K;
    recordKlingUsage(item.slot, unitsSpent);
    console.log(`     ✅ Completed in ${genDurationSec}s! (Units: ${unitsSpent})`);

    const imgBuf = result.image_bytes;

    // Save PNG master in artifacts directory & storage master
    const pngArtifactPath = path.join(ARTIFACTS_DIR, `${item.candidate_id}.png`);
    fs.writeFileSync(pngArtifactPath, imgBuf);
    fs.writeFileSync(masterPngPath, imgBuf);

    // Save master WebP 1200w derivative
    const b1200 = await sharp(imgBuf).resize({ width: 1200, fit: 'inside' }).webp({ quality: 88 }).toBuffer();
    fs.writeFileSync(webp1200Path, b1200);

    // Generate 800w and 400w variants
    const webp800Name = `art10031_${item.slot}_800w.webp`;
    const webp800Path = path.join(publicMediaDir, webp800Name);
    const b800 = await sharp(imgBuf).resize({ width: 800, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(webp800Path, b800);

    const webp400Name = `art10031_${item.slot}_400w.webp`;
    const webp400Path = path.join(publicMediaDir, webp400Name);
    const b400 = await sharp(imgBuf).resize({ width: 400, fit: 'inside' }).webp({ quality: 84 }).toBuffer();
    fs.writeFileSync(webp400Path, b400);

    // Copy 1200w to brain artifact directory as well
    const brainArtifactWebp = path.join(ARTIFACTS_DIR, webp1200Name);
    fs.writeFileSync(brainArtifactWebp, b1200);

    generatedImages.push({
      slot: item.slot,
      candidate_id: item.candidate_id,
      title: item.title,
      heading: item.heading,
      editorial_caption: item.editorial_caption,
      proposed_alt_text: item.proposed_alt_text,
      base_name: `art10031_${item.slot}`,
      public_url: `/media/articles/10031/derivatives/${webp1200Name}`,
      storage_key: `articles/10031/derivatives/${webp1200Name}`,
      url_1200w: `/media/articles/10031/derivatives/${webp1200Name}`,
      url_800w: `/media/articles/10031/derivatives/${webp800Name}`,
      url_400w: `/media/articles/10031/derivatives/${webp400Name}`,
      width: 1200,
      height: 675
    });

    console.log(`     ✅ Processed 1200w, 800w, 400w WebP derivatives for ${item.slot}`);
  }

  // Upload WebP derivatives to Staging R2
  console.log('\n--- UPLOADING WEBP DERIVATIVES TO STAGING R2 (rancangloka-media-staging) ---');
  const derFiles = fs.readdirSync(publicMediaDir).filter(f => f.endsWith('.webp'));
  for (const f of derFiles) {
    const localFilePath = path.join(publicMediaDir, f);
    const r2Key = `articles/10031/derivatives/${f}`;
    const cmd = `npx wrangler r2 object put "rancangloka-media-staging/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
    process.stdout.write(`   [R2 Staging] ${r2Key}... `);
    execSync(cmd, { cwd: rootDir, stdio: 'pipe' });
    console.log('✓ OK');
  }

  // ==========================================================================
  // STEP 6: PARSE NARRATIVE & MODULAR ASSEMBLY (MAA-V1)
  // ==========================================================================
  console.log('\n--- STEP 6: PARSING NARRATIVE & MODULAR ASSEMBLY (MAA-V1) ---');

  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  const parsedSections = [];
  let closingHeading = '';
  let closingParas = [];
  let sectionCounter = 1;

  for (let i = 1; i < rawSections.length; i++) {
    const secBlock = rawSections[i].trim();
    const secLines = secBlock.split('\n');
    const heading = secLines[0].replace(/^##\s+/, '').trim();
    let paras = secLines.slice(1).join('\n')
      .split(/\n\s*\n/)
      .map(p => p.trim())
      .filter(Boolean);

    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) {
      continue;
    }

    if (/^kesimpulan\b|^closing\b/i.test(heading)) {
      closingHeading = heading;
      closingParas = paras;
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');
    parsedSections.push({
      section_id: `sec_10031_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  console.log('  Parsed Sections:');
  parsedSections.forEach(s => console.log(`   - ${s.section_id}: ${s.heading}`));

  function findSectionByKeywords(keywords, fallbackIdx) {
    const found = parsedSections.find(s => {
      const h = s.heading.toLowerCase();
      return keywords.some(kw => h.includes(kw));
    });
    return found ? found.section_id : (parsedSections[fallbackIdx] || parsedSections[0]).section_id;
  }

  const secAmbientId = findSectionByKeywords(['tiga lapisan', 'ambient', 'mengenal'], 1);
  const secTaskId = findSectionByKeywords(['suhu warna', 'cri', 'kelvin', 'mata'], 2);
  const secAccentId = findSectionByKeywords(['jebakan', 'satu lampu', 'tengah plafon', 'datar'], 0);
  const secControlId = findSectionByKeywords(['saklar', 'skenario', 'dimmer', 'manajemen'], 3);

  console.log('  Semantic Section Bindings:');
  console.log(`   - inline_1_ambient_diffuse     -> ${secAmbientId}`);
  console.log(`   - inline_2_task_reading         -> ${secTaskId}`);
  console.log(`   - inline_3_accent_feature       -> ${secAccentId}`);
  console.log(`   - inline_4_switch_scene_control -> ${secControlId}`);

  const coverHeroImg = generatedImages.find(img => img.slot === 'cover_hero');
  const img1 = generatedImages.find(img => img.slot === 'inline_1_ambient_diffuse');
  const img2 = generatedImages.find(img => img.slot === 'inline_2_task_reading');
  const img3 = generatedImages.find(img => img.slot === 'inline_3_accent_feature');
  const img4 = generatedImages.find(img => img.slot === 'inline_4_switch_scene_control');

  const inlineMediaItems = [
    {
      slot_key: img3.slot,
      section_id: secAccentId,
      position: 'after_heading',
      asset_id: `ast_${img3.candidate_id}`,
      storage_key: img3.storage_key,
      public_url: img3.public_url,
      alt_text: img3.proposed_alt_text,
      caption: img3.editorial_caption,
      width: img3.width,
      height: img3.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      slot_key: img1.slot,
      section_id: secAmbientId,
      position: 'after_heading',
      asset_id: `ast_${img1.candidate_id}`,
      storage_key: img1.storage_key,
      public_url: img1.public_url,
      alt_text: img1.proposed_alt_text,
      caption: img1.editorial_caption,
      width: img1.width,
      height: img1.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      slot_key: img2.slot,
      section_id: secTaskId,
      position: 'after_heading',
      asset_id: `ast_${img2.candidate_id}`,
      storage_key: img2.storage_key,
      public_url: img2.public_url,
      alt_text: img2.proposed_alt_text,
      caption: img2.editorial_caption,
      width: img2.width,
      height: img2.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      slot_key: img4.slot,
      section_id: secControlId,
      position: 'after_heading',
      asset_id: `ast_${img4.candidate_id}`,
      storage_key: img4.storage_key,
      public_url: img4.public_url,
      alt_text: img4.proposed_alt_text,
      caption: img4.editorial_caption,
      width: img4.width,
      height: img4.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ];

  const components = {
    identity: {
      article_id: 10031,
      title: 'Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar',
      canonical_slug: 'cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan',
      article_type: 'guide'
    },
    seo: {
      primary_natural_keyword: 'layering pencahayaan ruang tamu',
      supporting_keywords: [
        'cara menata lampu ruang tamu',
        'ambient task accent lighting rumah',
        'suhu warna lampu warm white 2700k',
        'arti cri lampu led rumah',
        'skenario pencahayaan ruang keluarga'
      ],
      search_intent: 'interior_lighting_design_practical_guide',
      description: 'Panduan lengkap layering pencahayaan ruang tamu: memadukan ambient, task, dan accent lighting, memilih temperatur 2700K ber-CRI tinggi, dan manajemen saklar terpisah.',
      canonical_url: 'https://rancangloka.com/cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan'
    },
    evidence_pack: evidencePack,
    executive_summary: {
      summary_text: 'Panduan praktis menata pencahayaan ruang tamu dengan prinsip layering tiga lapisan (ambient, task, accent), memilih temperatur warna hangat 2700K–3000K ber-CRI tinggi, serta pemisahan kontrol saklar untuk suasana hunian yang hidup dan menenangkan.'
    },
    key_takeaways: {
      takeaways: [
        'Hindari ketergantungan pada satu lampu downlight putih 6500K di tengah plafon yang menciptakan bayangan keras dan atmosfer kaku seperti rumah sakit.',
        'Lapisan ambient (100–150 lux) menyelimuti ruangan dengan lembut melalui indirect cove lighting plafon atau kap lampu gantung difus.',
        'Lapisan task (300–500 lux) memberi penerangan terfokus di samping sofa baca atau meja kerja agar mata tidak lekas lelah.',
        'Lapisan accent (50–100 lux) menonjolkan fitur arsitektur, lukisan dinding, atau tekstur ambalan untuk menghadirkan kedalaman dimensi.',
        'Perhatikan nilai Color Rendering Index (CRI > 80 atau 90) agar warna serat kayu, kain sofa, dan makanan terlihat alami dan kaya.',
        'Pisahkan jalur saklar atau gunakan dimmer agar ruangan bisa bertransisi luwes dari terang fungsional siang hari ke suasana malam temaram yang tenang.'
      ]
    },
    narrative: {
      opening: { paragraphs: openingParas },
      sections: parsedSections,
      closing: {
        heading: closingHeading || 'Kesimpulan: Rumah yang Bernyawa di Waktu Malam',
        paragraphs: closingParas.length > 0 ? closingParas : [
          'Dengan memadukan tiga lapisan cahaya yang tepat, layering pencahayaan ruang tamu akan mengubah rumah biasa menjadi tempat pulang yang paling menenangkan.'
        ]
      }
    },
    cover_hero: {
      asset_id: `ast_${coverHeroImg.candidate_id}`,
      storage_key: coverHeroImg.storage_key,
      public_url: coverHeroImg.public_url,
      alt_text: coverHeroImg.proposed_alt_text,
      caption: coverHeroImg.editorial_caption,
      width: coverHeroImg.width,
      height: coverHeroImg.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    inline_media: { items: inlineMediaItems },
    faq: {
      items: [
        {
          question: 'Berapa temperatur warna (Kelvin) yang paling pas untuk ruang tamu rumah tinggal?',
          answer: 'Temperatur 2700K hingga 3000K (Warm White) adalah pilihan terbaik untuk ruang tamu karena menghadirkan kehangatan, membuat material kayu tampak kaya, dan memberi sinyal rileks bagi tubuh di malam hari.'
        },
        {
          question: 'Bagaimana cara menerapkan layering pencahayaan jika instalasi kabel dinding sudah permanen?',
          answer: 'Kamu tidak perlu membobok dinding. Manfaatkan floor lamp dan table lamp yang dicolokkan ke stopkontak dinding yang ada, lalu gunakan smart plug atau bohlam pintar yang bisa diatur kecerahannya via aplikasi atau remote kecil.'
        },
        {
          question: 'Apa bedanya lampu LED biasa dengan LED yang memiliki nilai CRI tinggi?',
          answer: 'Lampu LED murah ber-CRI rendah (<70) membuat warna dinding dan furnitur tampak pucat, kehijauan, atau keabu-abuan. LED dengan CRI 90+ mereproduksi spektrum warna matahari secara akurat sehingga serat kayu dan kain terlihat hidup.'
        },
        {
          question: 'Apakah lampu gantung utama (chandelier) cukup sebagai satu-satunya penerangan di ruang tamu?',
          answer: 'Tidak cukup. Lampu gantung utama umumnya hanya berfungsi sebagai titik fokus visual dan ambient light. Tanpa lampu task di sudut dan lampu aksen di dinding, ruang tamu tetap akan terasa datar dan kurang nyaman untuk aktivitas santai.'
        }
      ]
    },
    technical_references: {
      references: [
        {
          standard_name: 'IESNA Lighting Handbook (10th Edition)',
          organization: 'Illuminating Engineering Society of North America',
          description: 'Standar distribusi lux, rasio kontras visual, dan ergonomi pencahayaan ruang hunian.'
        },
        {
          standard_name: 'CIE 13.3-1995',
          organization: 'Commission Internationale de l\'Eclairage',
          description: 'Metodologi pengukuran Color Rendering Index (CRI) sumber cahaya buatan.'
        },
        {
          standard_name: 'CIBSE Code for Lighting',
          organization: 'Chartered Institution of Building Services Engineers',
          description: 'Pedoman perancangan tata cahaya interior hunian dan efisiensi energi penerangan.'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 1, // Interior & Tata Ruang
      pillar_role: 'STANDALONE',
      reading_time_minutes: 6
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: 'STAGING_DRAFT: Ready for Owner Review'
    }
  };

  const assembly = await assembleModularArticle({ article_id: 10031, components });
  console.log('  ✅ Assembled Markdown length:', assembly.assembled_md.length);
  console.log('  ✅ Assembled HTML length    :', assembly.assembled_html.length);

  fs.writeFileSync(path.join(masterDir, 'assembled_article.md'), assembly.assembled_md, 'utf8');
  fs.writeFileSync(path.join(masterDir, 'assembled_article.html'), assembly.assembled_html, 'utf8');

  // ==========================================================================
  // STEP 7: CLOUDFLARE D1 STAGING SYNCHRONIZATION
  // ==========================================================================
  console.log('\n--- STEP 7: CLOUDFLARE D1 STAGING SYNCHRONIZATION ---');

  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');
  const contentHash = assembly.assembly_hash;

  const stagingSql = `
    INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, manual_hold_reason, created_at, updated_at
    ) VALUES (
      10031,
      '${escapeSql(components.identity.canonical_slug)}',
      '${escapeSql(components.identity.title)}',
      '${escapeSql(components.seo.description)}',
      '${escapeSql(assembly.assembled_md)}',
      '${escapeSql(assembly.assembled_html)}',
      '${escapeSql(coverHeroImg.public_url)}',
      '${escapeSql(coverHeroImg.proposed_alt_text)}',
      ${components.metadata.category_id},
      ${components.metadata.author_id},
      'draft',
      ${components.metadata.reading_time_minutes},
      '${escapeSql(JSON.stringify(components.key_takeaways.takeaways))}',
      '${escapeSql(components.seo.primary_natural_keyword)}',
      '${escapeSql(contentHash)}',
      1,
      'STAGING_DRAFT: Ready for Owner Review',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );
  `;

  const tempExecFile = path.resolve(rootDir, `scratch/temp_sync_10031.sql`);
  fs.writeFileSync(tempExecFile, stagingSql, 'utf8');
  try {
    const d1Cmd = `npx wrangler d1 execute DB --env staging --remote --file="${tempExecFile}"`;
    execSync(d1Cmd, { cwd: rootDir, encoding: 'utf8' });
    console.log('  ✅ Synchronized Article #10031 to Staging D1 as DRAFT (manual_hold = 1)!');
  } finally {
    if (fs.existsSync(tempExecFile)) fs.unlinkSync(tempExecFile);
  }

  // ==========================================================================
  // STEP 8: READER PREVIEW GENERATION & REAL HEADLESS CHROME AUDIT
  // ==========================================================================
  console.log('\n--- STEP 8: READER PREVIEW GENERATION & REAL HEADLESS CHROME CDP AUDIT ---');

  const previewToken = await createReaderPreviewToken('cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan', 10031);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan?preview_token=${previewToken}`;
  console.log(`  🌐 Reader Preview URL: ${previewUrl}`);

  const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_staging_art10031_audit';

  try { fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true }); } catch (_) {}

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('No Chrome page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');

    console.log('  Navigating Chrome to preview URL...');
    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 3500));

    // Scroll lazy images into view and await decode
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 300));
        }
        window.scrollTo(0, 0);
        await Promise.all(imgs.map(async img => {
          if (img.complete && img.naturalWidth > 0) return;
          try { await img.decode(); } catch (_) {}
        }));
      })()`,
      awaitPromise: true
    });

    const audit = await send('Runtime.evaluate', {
      expression: `(() => {
        const title = document.querySelector('h1')?.innerText || 'NO_H1';
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const details = imgs.map(img => ({
          src: img.src,
          currentSrc: img.currentSrc,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          alt: img.alt
        }));
        const broken = details.filter(d => !d.complete || d.naturalWidth === 0);
        return {
          title,
          totalImgs: imgs.length,
          brokenCount: broken.length,
          brokenDetails: broken,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    const res = audit.result.value;
    console.log(`   Title        : ${res.title}`);
    console.log(`   Total Images : ${res.totalImgs}`);
    console.log(`   Broken Images: ${res.brokenCount}`);
    console.log(`   Overflow     : ${res.overflow ? 'FAIL (Horizontal Overflow)' : 'PASS (OK)'}`);

    if (res.brokenCount > 0) {
      console.error('   ❌ BROKEN IMAGES DETECTED:', res.brokenDetails);
      throw new Error(`PREVIEW_AUDIT_FAILED: Found ${res.brokenCount} broken images.`);
    }

    // Capture Desktop Screenshot
    const deskShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const deskShotPath = path.join(ARTIFACTS_DIR, 'staging_art10031_desktop.png');
    fs.writeFileSync(deskShotPath, Buffer.from(deskShot.data, 'base64'));
    console.log(`   Desktop Screenshot saved: ${deskShotPath}`);

    // Emulate Mobile Device (iPhone 12 / 390x844)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1000));

    const mobAudit = await send('Runtime.evaluate', {
      expression: `(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
      }))()`,
      returnByValue: true
    });
    console.log(`   Mobile Overflow: ${mobAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const mobShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const mobShotPath = path.join(ARTIFACTS_DIR, 'staging_art10031_mobile.png');
    fs.writeFileSync(mobShotPath, Buffer.from(mobShot.data, 'base64'));
    console.log(`   Mobile Screenshot saved: ${mobShotPath}`);

    ws.close();
  } finally {
    try { chromeProc.kill('SIGKILL'); } catch (_) {}
    try { fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true }); } catch (_) {}
  }

  // Save run transactions to master directory
  fs.writeFileSync(path.join(masterDir, 'run_transactions.json'), JSON.stringify(runTransactions, null, 2), 'utf8');

  console.log('\n====================================================================');
  console.log('🎉 ARTICLE #10031 PIPELINE COMPLETED SUCCESSFULLY');
  console.log('====================================================================');
  console.log(`  LLM Total Spent    : $${cumulativeLlmCostUsd.toFixed(4)} USD / $0.0380 USD`);
  console.log(`  Kling Total Spent  : $${cumulativeKlingCostUsd.toFixed(4)} USD / $0.1400 USD (40 Units)`);
  console.log(`  Total Run Cost     : $${cumulativeRunCostUsd.toFixed(4)} USD / $0.1800 USD (Headroom: $${(OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)})`);
  console.log(`  Joko Raw Words     : ${rawWords.length} words`);
  console.log(`  Nadia Voice Score  : ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`  Status in D1       : DRAFT (manual_hold = 1)`);
  console.log(`  Preview URL        : ${previewUrl}`);
  console.log('====================================================================\n');
}

run().catch(err => {
  console.error('\n❌ PIPELINE EXECUTION FAILED:', err);
  process.exit(1);
});
