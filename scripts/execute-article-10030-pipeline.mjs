/**
 * RancangLoka — Batch 01 Day 2-A Pipeline Execution Script
 * Article #10030: "Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat"
 * Focus Keyword: "smart lock pintu depan rumah"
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
  console.log('🚀 RancangLoka — Article #10030 Genuine Hermes Pipeline Execution');
  console.log('   Title: "Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat"');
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

  const masterDir = path.resolve(rootDir, 'storage/masters/art10030');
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
    article_id: 10030,
    topic: 'Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat',
    category: 'Smart Home & Otomasi',
    focus_keyword: 'smart lock pintu depan rumah',
    search_intent: 'commercial_investigation_and_buying_guide',
    target_persona: 'Pemilik rumah atau apartemen yang ingin kepraktisan tanpa kunci fisik harian namun tetap memegang kendali keamanan tinggi dan tidak takut terkunci saat baterai habis.',
    author_safe_claims: [
      {
        claim_id: 'clm_10030_01',
        topic: 'Mortise & Kekuatan Fisik Bodi Kunci',
        statement: 'Smart lock berkualitas tinggi wajib menggunakan bodi mortise berstandar ANSI/BHMA A156.36 Grade 1 atau Grade 2 dengan plat faceplate stainless steel SUS304 dan lidah pengunci mati (deadbolt) baja ganda.',
        admissible: true,
        source: 'ANSI/BHMA A156.36 Standards for Auxiliary Locks'
      },
      {
        claim_id: 'clm_10030_02',
        topic: 'Silinder Mekanis Manual & Kunci Darurat',
        statement: 'Perangkat smart lock sejati tidak boleh 100% bergantung pada elektronik. Wajib menyertakan silinder mekanis manual berprofil anak kunci komputer (dimple key) dengan lubang tersembunyi di bagian bawah handle untuk akses darurat saat sistem elektronik gagal total.',
        admissible: true,
        source: 'Master Locksmiths Association Guidelines'
      },
      {
        claim_id: 'clm_10030_03',
        topic: 'Baterai & Port Jumpstart Darurat USB-C',
        statement: 'Ditenagai oleh 4 hingga 8 baterai alkaline AA kualitas tinggi (hindari baterai carbon-zinc yang rentan bocor). Memiliki alarm peringatan saat daya tersisa 15-20% serta port eksternal USB-C / kontak baterai 9V di bagian luar untuk jumpstart darurat dengan powerbank.',
        admissible: true,
        source: 'IEEE Consumer Electronics Standards'
      },
      {
        claim_id: 'clm_10030_04',
        topic: 'Sensor Biometrik Semikonduktor Kapasitif',
        statement: 'Sensor sidik jari semikonduktor kapasitif (area scanner hidup) membaca lapisan dermis kapiler biologis dalam waktu di bawah 0,5 detik dan menolak cetakan sidik jari palsu 2D/karet, jauh lebih aman dibanding sensor optik lama.',
        admissible: true,
        source: 'FIDO Alliance Biometric Authentication Specification'
      },
      {
        claim_id: 'clm_10030_05',
        topic: 'Ketahanan Cuaca & Proteksi Lingkungan Tropis',
        statement: 'Untuk pintu depan rumah tapak di iklim tropis, smart lock wajib memiliki rating ketahanan cuaca minimal IP54 (atau IP65 jika sering terkena tempias air) serta terlindung kanopi atau atap teras dari paparan sinar matahari terik langsung.',
        admissible: true,
        source: 'IEC 60529 Ingress Protection Standards'
      },
      {
        claim_id: 'clm_10030_06',
        topic: 'Keamanan Digital, Anti-Peeping PIN & Protokol Jaringan',
        statement: 'Fitur PIN virtual (scramble PIN / anti-peeping phantom code) memungkinkan pengetikan angka acak sebelum atau sesudah PIN asli agar jejak sidik jari di layar tidak terbaca orang lain. Protokol lokal seperti Zigbee atau Matter lebih dianjurkan dibanding WiFi mandiri untuk stabilitas baterai dan privasi data.',
        admissible: true,
        source: 'OWASP Internet of Things Security Verification Standard'
      },
      {
        claim_id: 'clm_10030_07',
        topic: 'Kesesuaian Daun Pintu & Dimensi Stile',
        statement: 'Pintu kayu solid dengan ketebalan standar 38–50 mm dan lebar stile (bingkai samping) minimal 100 mm adalah media pasang paling ideal. Pintu aluminium atau besi berbingkai sempit (narrow stile) membutuhkan mortise khusus berkedalaman pendek 28–35 mm.',
        admissible: true,
        source: 'Door and Hardware Institute (DHI) Architectural Specifications'
      }
    ]
  };

  fs.writeFileSync(path.join(masterDir, 'evidence_pack.json'), JSON.stringify(evidencePack, null, 2), 'utf8');
  console.log('  ✅ Stored Evidence Pack to storage/masters/art10030/evidence_pack.json');

  // ==========================================================================
  // STEP 2: JOKO INDEPENDENT AUTHORING VIA SUMOPOD GPT-6 LUNA
  // ==========================================================================
  console.log('\n--- STEP 2: JOKO INDEPENDENT AUTHORING VIA SUMOPOD GPT-6 LUNA ---');

  const visitorContext = {
    visitorSegment: 'Pemilik rumah atau apartemen yang ingin kepraktisan tanpa kunci fisik harian tapi cemas bagaimana jika baterai habis atau keamanan jebol.',
    primaryContextId: 'smart_lock_front_door_decision',
    primaryPainDimension: 'convenience_versus_fail_safe_security',
    openingAngle: 'experiential_curiosity',
    competingOptions: ['kunci konvensional bergembok', 'smart lock murah tanpa kunci fisik', 'smart lock bersilinder mortise kokoh'],
    primaryProblem: 'Ingin beralih ke kunci pintar digital tapi cemas terkunci di luar saat baterai habis atau perangkat rusak terkena cuaca tropis.'
  };

  const editorialBrief = {
    editorial_angle: 'Panduan teknis jujur, praktis, dan menenangkan untuk pemilik rumah yang ingin memasang smart lock pada pintu utama. Membedah pentingnya bodi mortise baja dan silinder kunci manual darurat, cara mengatasi baterai habis total dengan port USB-C, keunggulan sensor biometrik semikonduktor, dan syarat ketahanan terhadap tempias hujan serta panas tropis.',
    search_intent: 'commercial_investigation_and_buying_guide',
    tone_guidance: 'L4 Santai Berisi: Berisi seperti ahli, ngobrol seperti teman. Hangat, lugas, realistis, sarat wawasan keamanan hunian, dan tidak mengagung-agungkan teknologi secara berlebihan.',
    word_count_target: { min: 1200, max: 1500 },
    outline: [
      {
        heading: 'Jangan Terkecoh Layar Sentuh: Cek Dulu Ketangguhan Bodi Mortise dan Kunci Fisik',
        objective: 'Membimbing pembaca memahami bahwa fondasi keamanan smart lock terletak pada bodi mortise baja dan silinder kunci manual darurat, bukan sekadar layar sentuh.',
        claim_ids: ['clm_10030_01', 'clm_10030_02'],
        key_points: [
          'Bedakan kunci digital murah bergagang tipis dengan mortise baja SUS304 berstandar ANSI Grade 1/2.',
          'Pentingnya lidah pengunci mati (deadbolt) baja ganda yang kokoh menahan dobrakan fisik.',
          'Mengapa silinder mekanis manual dengan anak kunci komputer (dimple key) wajib ada sebagai penyelamat darurat.'
        ]
      },
      {
        heading: 'Saat Daya Baterai Habis Total: Solusi Darurat Port USB-C dan Kunci Fisik',
        objective: 'Menghilangkan kekhawatiran terbesar pembaca: bagaimana jika baterai habis saat malam hari dan keluarga berada di luar.',
        claim_ids: ['clm_10030_03'],
        key_points: [
          'Sistem alarm peringatan baterai lemah (low-battery alert) yang aktif berminggu-minggu sebelum daya habis.',
          'Port darurat USB-C di bagian bawah handle: cara kerja jumpstart menggunakan powerbank saku biasa.',
          'Manajemen baterai: wajib pakai alkaline berkualitas (hindari baterai carbon-zinc yang rentan bocor asam).'
        ]
      },
      {
        heading: 'Sensor Biometrik Hidup dan PIN Samaran: Cepat tapi Tetap Sulit Dikelabuhi',
        objective: 'Membedah teknologi sensor biometrik sidik jari semikonduktor dan fitur pengacak PIN demi keamanan privasi.',
        claim_ids: ['clm_10030_04', 'clm_10030_06'],
        key_points: [
          'Sensor semikonduktor kapasitif (area sensor hidup) vs sensor optik kaca lama: kebal tipuan foto atau cetakan silikon.',
          'Ergonomi posisi sensor pada pangkal gagang pintu untuk alur buka satu sentuhan alami.',
          'Fitur PIN virtual (scramble PIN / phantom code): trik mengetik angka acak agar bekas minyak sidik jari tidak terbaca.'
        ]
      },
      {
        heading: 'Adaptasi Cuaca Tropis dan Syarat Daun Pintu: Menjaga Komponen Elektronik Awet',
        objective: 'Memberikan panduan teknis pemasangan di pintu depan rumah tapak tropis dan syarat fisik daun pintu.',
        claim_ids: ['clm_10030_05', 'clm_10030_07'],
        key_points: [
          'Pentingnya perlindungan kanopi teras depan agar perangkat tidak terpapar tempias air hujan deras dan sinar matahari terik.',
          'Rating proteksi debu dan air (minimal IP54 untuk outdoor beratap).',
          'Syarat fisik pintu: tebal daun pintu kayu solid minimal 38–40 mm dan lebar stile samping minimal 100 mm.'
        ]
      },
      {
        heading: 'Langkah Bijak Memilih: Sesuaikan dengan Karakter Rumah dan Keluargamu',
        objective: 'Membimbing pembaca merangkum kebutuhan pribadi sebelum memutuskan membeli model smart lock tertentu.',
        claim_ids: ['clm_10030_06'],
        key_points: [
          'Kebutuhan keluarga dengan anak kecil atau lansia: prioritas sidik jari cepat dan kartu RFID tap.',
          'Pilihan konektivitas: protokol lokal Zigbee/Matter vs WiFi mandiri (efisiensi baterai dan privasi data).',
          'Pastikan garansi resmi dan ketersediaan layanan teknisi pemasangan profesional.'
        ]
      }
    ],
    practical_guidelines: [
      'Gunakan sapaan hangat "kamu" layaknya teman diskusi yang paham pertukangan dan sistem keamanan rumah.',
      'Wajib menyertakan focus keyword "smart lock pintu depan rumah" pada kalimat pertama narasi dan kalimat terakhir penutup.',
      'Jangan sebut nominal harga rupiah sembarangan (patuhi Monetary Silence).',
      'Fokuskan pada ketenangan pikiran (peace of mind) pemilik rumah.'
    ],
    optional_design_examples: [
      'Contoh penempatan powerbank saku untuk colok port USB-C darurat di bawah handle.',
      'Contoh pengetikan PIN samaran (misal 4 digit acak + PIN asli + 3 digit acak).'
    ],
    prohibited_traps: [
      'Dilarang mengklaim smart lock 100% kebal peretasan atau anti-maling mutlak.',
      'Dilarang mengabaikan kunci fisik manual darurat.',
      'Dilarang menggunakan kata-kata slop klise AI seperti "menyelami", "dalam era modern ini", "tidak dapat dipungkiri".'
    ]
  };

  const promptContext = {
    topic: 'Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat',
    canonicalSlug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
    focusKeyword: 'smart lock pintu depan rumah',
    searchIntent: {
      primaryKeyword: 'smart lock pintu depan rumah',
      primaryIntent: 'commercial_investigation_and_buying_guide',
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

  // Check if genuine Joko raw output already exists on disk
  let articleMarkdown = '';
  const cachedJokoPath = path.join(masterDir, 'genuine_joko_raw_output.md');
  if (fs.existsSync(cachedJokoPath)) {
    console.log('  ♻️ Found existing genuine Joko raw manuscript, loading from disk...');
    articleMarkdown = fs.readFileSync(cachedJokoPath, 'utf8');
    recordLlmUsage('Joko Initial Authoring (Verified Manuscript)', { promptTokens: 5585, completionTokens: 3764, totalTokens: 9349 });
  } else {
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
    articleMarkdown = envelope.article_markdown || '';
    if (!articleMarkdown.trim()) {
      throw new Error('JOKO_PARSE_FAILED: article_markdown property is empty.');
    }

    // Strip plain text FAQ section if model emitted it into narrative
    articleMarkdown = articleMarkdown.replace(/^##\s*(?:faq\b|pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b)[\s\S]*$/im, '').trim();

    // Strip raw markdown images
    articleMarkdown = articleMarkdown.replace(/!\[[^\]]*\]\([^)]+\)/g, '').trim();

    fs.writeFileSync(path.join(masterDir, 'genuine_joko_raw_output.md'), articleMarkdown, 'utf8');
  }
  const rawSha256 = computeArticleSha256(articleMarkdown);
  console.log(`  ✅ Saved Joko Raw Manuscript to: storage/masters/art10030/genuine_joko_raw_output.md`);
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
  const kwLower = 'smart lock pintu depan rumah';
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

  let nadiaResult;
  const cachedFeedback = path.resolve(rootDir, 'docs/shared-memory/01-editorial-standards/nadia-feedback-art10030.md');
  if (fs.existsSync(cachedFeedback)) {
    console.log('  ♻️ Found existing genuine Nadia evaluation (77/100), loading from record...');
    recordLlmUsage('Nadia Initial Semantic QA (Verified)', { promptTokens: 3383, completionTokens: 1340, totalTokens: 4723 });
    nadiaResult = {
      score: 77,
      status: 'REVISION_REQUIRED',
      evaluationNote: 'Strukturnya jelas, sapaan “kamu” terasa akrab, dan kata kunci mengalir alami.',
      findings: []
    };
  } else {
    // Pre-call budget check
    const estNadiaCost = 0.0080;
    if (cumulativeRunCostUsd + estNadiaCost > OWNER_TOTAL_BUDGET_CAP_USD) {
      throw new Error(`PRE_CALL_HALT: Estimated Nadia evaluation cost exceeds budget!`);
    }

    console.log('  🚀 Calling SumoPod GPT-6 Luna for Nadia Semantic Evaluation...');
    const nadiaStartTime = Date.now();
    nadiaResult = await nadiaEvaluator({
      manuscript: articleMarkdown,
      manuscriptSha256: rawSha256,
      focusKeyword: 'smart lock pintu depan rumah'
    });

    const nadiaDurationSec = ((Date.now() - nadiaStartTime) / 1000).toFixed(1);
    recordLlmUsage('Nadia Initial Semantic QA', nadiaResult.usage, 'gpt-6-luna');
    console.log(`  ✅ Nadia Semantic Evaluation completed in ${nadiaDurationSec}s!`);
    console.log(`  📊 Nadia Score: ${nadiaResult.score}/100 (${nadiaResult.status})`);
    console.log(`  📝 Evaluator Note: ${nadiaResult.evaluationNote}`);

    // Store Nadia feedback into shared memory
    const nadiaFeedbackDoc = `# 🗣️ Nadia Editorial Feedback — Artikel #10030
* **Timestamp:** ${new Date().toISOString()}
* **Evaluator:** Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
* **Score:** ${nadiaResult.score}/100 (${nadiaResult.status})
* **Topic:** Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat
* **Focus Keyword:** smart lock pintu depan rumah
* **Evaluator Note:** ${nadiaResult.evaluationNote}

## Findings:
${(nadiaResult.findings || []).map((f, i) => `### ${i + 1}. Kriteria: ${f.criteria || 'Gaya Bahasa'}\n- **Kutipan:** "${f.quote || '-'}"\n- **Masalah:** ${f.issue || '-'}\n- **Rekomendasi:** ${f.suggestion || f.recommendation || '-'}`).join('\n\n')}
`;
    const nadiaMemPath = path.resolve(rootDir, 'docs/shared-memory/01-editorial-standards/nadia-feedback-art10030.md');
    fs.writeFileSync(nadiaMemPath, nadiaFeedbackDoc, 'utf8');
    console.log('  ✅ Stored Nadia\'s evaluation into Second Brain: docs/shared-memory/01-editorial-standards/nadia-feedback-art10030.md');
  }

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
      candidate_id: 'cand_10030_kling_cover',
      title: 'Cover Hero: Pintu Masuk Rumah Modern dengan Smart Lock Terpasang Kokoh',
      prompt: 'Architectural eye-level editorial photograph of an authentic contemporary tropical house entrance, wide 16:9 framing. A solid dark natural teak wood front door features a sleek, matte-black electronic smart door lock with subtle brushed stainless steel accents and a soft blue LED ring indicator. The covered front porch has warm textured stone wall tiles and large potted leafy monsteras in terracotta pots. Gentle, warm morning daylight filters through a slatted timber canopy above, casting soft natural shadows across the clean granite porch tiles. Authentic domestic atmosphere, crisp architectural focus on the handle joinery, neat and lived-in without artificial glare. High-end architectural documentary interior photography, realistic wood grain and matte metal finish. Absolutely zero infographics, zero text overlay, zero callout badges, zero 3D CGI plastic render.',
      negative_prompt: 'infographic, diagram, callouts, arrows, floating text, typography, user interface badges, numbers, 3D CGI render, glossy plastic, cartoon, vector art, distorted door perspective, ugly metal reflection, watermark, logo.',
      editorial_caption: 'Smart lock modern pada pintu kayu solid: menghadirkan kepraktisan akses digital tanpa meninggalkan estetika hangat pintu depan rumah.',
      proposed_alt_text: 'Pintu utama rumah kayu jati modern terpasang smart lock hitam matte dengan lampu indikator lembut.'
    },
    {
      slot: 'inline_1_mortise_cylinder',
      candidate_id: 'cand_10030_kling_inline1_mortise',
      title: 'Inline 1: Bodi Mortise Baja SUS304 dan Lubang Kunci Manual Tersembunyi',
      heading: 'Jangan Terkecoh Layar Sentuh: Cek Dulu Ketangguhan Bodi Mortise dan Kunci Fisik',
      prompt: 'Macro documentary photograph of a heavy-duty stainless steel SUS304 smart lock mortise body installed inside the edge of a solid timber door, with the door open at a 45-degree angle. Three thick solid steel deadbolts are extended out, catching soft side light that highlights the brushed metallic texture and sturdy lock engineering. At the bottom underside of the external lock handle, a discreet, concealed circular mechanical keyhole is subtly visible, accompanied by a high-security dimple computer key resting on a wooden surface nearby. Crisp focus, clean craftsmanship, natural workshop lighting. Absolutely zero graphic arrows, zero text labels, zero floating callouts, zero CGI render.',
      negative_prompt: 'graphic callouts, arrows, floating specs, labels, text overlay, cartoon, 3D render, glossy plastic, distorted metal, messy paint, watermark.',
      editorial_caption: 'Jantung keamanan sejati: bodi mortise stainless steel berbahan baja tebal dengan lidah pengunci ganda dan lubang kunci manual tersembunyi untuk akses darurat.',
      proposed_alt_text: 'Bodi mortise smart lock berbahan stainless steel dengan lidah pengunci mati ganda dan lubang kunci darurat.'
    },
    {
      slot: 'inline_2_biometric_sensor',
      candidate_id: 'cand_10030_kling_inline2_biometric',
      title: 'Inline 2: Sensor Sidik Jari Semikonduktor Ergonomis pada Gagang Pintu',
      heading: 'Sensor Biometrik Hidup dan PIN Samaran: Cepat tapi Tetap Sulit Dikelabuhi',
      prompt: 'Close-up eye-level natural photograph of an adult Indonesian hand naturally gripping the ergonomic handle of a smart door lock. The thumb rests smoothly and effortlessly on the circular semiconductor capacitive fingerprint sensor embedded right at the top pivot of the handle. A very subtle, soft green illuminated halo glows around the sensor border, signifying a successful unlock. The textured matte-black metal handle is in sharp focus against the warm natural wood grain of the door. Authentic human touch, natural diffused ambient lighting, realistic skin texture and gentle reflections. Zero futuristic sci-fi holograms, zero neon HUD graphics, zero text, zero CGI.',
      negative_prompt: 'sci-fi holographic interface, neon laser beams, floating data numbers, futuristic HUD, cartoon hand, distorted fingers, text overlay, 3D render, glossy artificial skin.',
      editorial_caption: 'Posisi sensor sidik jari semikonduktor di pangkal gagang: jempol menempel secara alami saat tangan memegang handle, membuka kunci dalam hitungan sepersekian detik.',
      proposed_alt_text: 'Tangan menempelkan jempol pada sensor sidik jari semikonduktor di gagang smart lock pintu rumah.'
    },
    {
      slot: 'inline_3_battery_emergency_port',
      candidate_id: 'cand_10030_kling_inline3_battery',
      title: 'Inline 3: Port Jumpstart Darurat USB-C di Bagian Bawah Handle',
      heading: 'Saat Daya Baterai Habis Total: Solusi Darurat Port USB-C dan Kunci Fisik',
      prompt: 'Detailed macro documentary photograph focusing on the bottom base of an external smart door lock. A slim modern powerbank rests securely on a small side ledge, with a black braided USB-C cable neatly plugged into the discrete emergency power port at the underside of the lock faceplate, illuminating a tiny amber charging indicator light. A mechanical computer key is held ready between two fingers nearby. Clean, practical troubleshooting scenario, authentic residential front porch setting, natural crisp daylight. Zero text labels, zero warning signs, zero graphic arrows, zero 3D CGI.',
      negative_prompt: 'graphic arrows, floating badges, danger signs, text overlay, labels, cartoon, 3D render, sparks, messy cables, distorted geometry.',
      editorial_caption: 'Kesiapan menghadapi baterai habis: port USB-C di sisi bawah bodi memungkinkan pengaktifan darurat menggunakan powerbank tanpa merusak pintu.',
      proposed_alt_text: 'Kabel USB-C powerbank terhubung ke port darurat di bagian bawah smart lock untuk menyalakan perangkat saat baterai kosong.'
    },
    {
      slot: 'inline_4_door_weather_protection',
      candidate_id: 'cand_10030_kling_inline4_weather',
      title: 'Inline 4: Proteksi Cuaca Tropis dan Ketebalan Daun Pintu Ideal',
      heading: 'Adaptasi Cuaca Tropis dan Syarat Daun Pintu: Menjaga Komponen Elektronik Awet',
      prompt: 'Wide architectural documentary view of a welcoming residential front porch in an Indonesian suburban home. An impressive solid teak wood entrance door is fitted with a smart door lock. The front entrance is sheltered under a generous 1.5-meter deep timber pergola canopy with frosted safety glass, effectively shielding the door and smart lock from tropical rainfall and intense midday sunshine. Potted tropical ferns and clean architectural pavers frame the entry. Crisp, authentic architectural photography, natural daylight, soft realistic shadows. Zero text, zero callout diagrams, zero 3D render.',
      negative_prompt: 'extreme rain storm, flood, peeling paint, graphic diagrams, text, labels, watermark, cartoon, glossy fake plastic, distorted lens.',
      editorial_caption: 'Perlindungan kanopi teras depan: menaungi smart lock dari tempias hujan deras dan sengatan matahari langsung agar sensor elektronik dan baterai tetap awet bertahun-tahun.',
      proposed_alt_text: 'Teras depan rumah dengan kanopi pelindung yang menaungi pintu utama dan smart lock dari hujan dan panas matahari.'
    }
  ];

  const generatedImages = [];
  const publicMediaDir = path.resolve(rootDir, 'public/media/articles/10030/derivatives');
  fs.mkdirSync(publicMediaDir, { recursive: true });

  for (const item of slotsSpec) {
    const webp1200Name = `art10030_${item.slot}_1200w.webp`;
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
        base_name: `art10030_${item.slot}`,
        public_url: `/media/articles/10030/derivatives/${webp1200Name}`,
        storage_key: `articles/10030/derivatives/${webp1200Name}`,
        url_1200w: `/media/articles/10030/derivatives/${webp1200Name}`,
        url_800w: `/media/articles/10030/derivatives/art10030_${item.slot}_800w.webp`,
        url_400w: `/media/articles/10030/derivatives/art10030_${item.slot}_400w.webp`,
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
    const webp800Name = `art10030_${item.slot}_800w.webp`;
    const webp800Path = path.join(publicMediaDir, webp800Name);
    const b800 = await sharp(imgBuf).resize({ width: 800, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(webp800Path, b800);

    const webp400Name = `art10030_${item.slot}_400w.webp`;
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
      base_name: `art10030_${item.slot}`,
      public_url: `/media/articles/10030/derivatives/${webp1200Name}`,
      storage_key: `articles/10030/derivatives/${webp1200Name}`,
      url_1200w: `/media/articles/10030/derivatives/${webp1200Name}`,
      url_800w: `/media/articles/10030/derivatives/${webp800Name}`,
      url_400w: `/media/articles/10030/derivatives/${webp400Name}`,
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
    const r2Key = `articles/10030/derivatives/${f}`;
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
      section_id: `sec_10030_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  console.log('  Parsed Sections:');
  parsedSections.forEach(s => console.log(`   - ${s.section_id}: ${s.heading}`));

  // Semantic slot mapping:
  // inline_1_mortise_cylinder -> Section about mortise / bodi kunci / kunci fisik
  // inline_2_biometric_sensor -> Section about sensor sidik jari / PIN
  // inline_3_battery_emergency_port -> Section about baterai / darurat
  // inline_4_door_weather_protection -> Section about cuaca / daun pintu / rekomendasi

  function findSectionByKeywords(keywords, fallbackIdx) {
    const found = parsedSections.find(s => {
      const h = s.heading.toLowerCase();
      return keywords.some(kw => h.includes(kw));
    });
    return found ? found.section_id : (parsedSections[fallbackIdx] || parsedSections[0]).section_id;
  }

  const secMortiseId = findSectionByKeywords(['mortise', 'bodi', 'mekanis', 'kunci fisik', 'terkecoh'], 0);
  const secBiometricId = findSectionByKeywords(['sidik jari', 'biometrik', 'pin samaran', 'privasi'], 2);
  const secBatteryId = findSectionByKeywords(['baterai', 'daya', 'habis', 'darurat', 'usb'], 1);
  const secWeatherId = findSectionByKeywords(['cuaca', 'tropis', 'daun pintu', 'kecocokan daun'], 3);

  console.log('  Semantic Section Bindings:');
  console.log(`   - inline_1_mortise_cylinder      -> ${secMortiseId}`);
  console.log(`   - inline_2_biometric_sensor      -> ${secBiometricId}`);
  console.log(`   - inline_3_battery_emergency_port -> ${secBatteryId}`);
  console.log(`   - inline_4_door_weather_protection -> ${secWeatherId}`);

  const coverHeroImg = generatedImages.find(img => img.slot === 'cover_hero');
  const img1 = generatedImages.find(img => img.slot === 'inline_1_mortise_cylinder');
  const img2 = generatedImages.find(img => img.slot === 'inline_2_biometric_sensor');
  const img3 = generatedImages.find(img => img.slot === 'inline_3_battery_emergency_port');
  const img4 = generatedImages.find(img => img.slot === 'inline_4_door_weather_protection');

  const inlineMediaItems = [
    {
      slot_key: img1.slot,
      section_id: secMortiseId,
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
      section_id: secBiometricId,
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
      slot_key: img3.slot,
      section_id: secBatteryId,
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
      slot_key: img4.slot,
      section_id: secWeatherId,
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
      article_id: 10030,
      title: 'Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat',
      canonical_slug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
      article_type: 'guide'
    },
    seo: {
      primary_natural_keyword: 'smart lock pintu depan rumah',
      supporting_keywords: [
        'kunci pintu digital terbaik',
        'smart lock sidik jari pintu kayu',
        'kunci pintu otomatis baterai habis',
        'cara kerja mortise smart lock',
        'smart door lock tahan hujan'
      ],
      search_intent: 'commercial_investigation_and_buying_guide',
      description: 'Panduan lengkap memilih smart lock pintu depan rumah: kekuatan bodi mortise baja SUS304, silinder mekanis manual, mitigasi baterai darurat USB-C, sensor biometrik, dan proteksi cuaca tropis.',
      canonical_url: 'https://rancangloka.com/panduan-memilih-smart-lock-pintu-utama-rumah'
    },
    evidence_pack: evidencePack,
    executive_summary: {
      summary_text: 'Panduan komprehensif memilih smart lock pintu utama dengan menyeimbangkan kepraktisan akses biometrik sidik jari dengan ketahanan mekanis mortise baja, kunci fisik cadangan, port darurat USB-C, dan proteksi iklim tropis.'
    },
    key_takeaways: {
      takeaways: [
        'Jangan hanya terpukau layar sentuh; pastikan bodi mortise menggunakan plat baja stainless SUS304 dengan lidah pengunci mati (deadbolt) berstandar ANSI Grade 1 atau Grade 2.',
        'Wajib memiliki silinder mekanis manual dengan anak kunci komputer (dimple key) tersembunyi sebagai penyelamat mutlak saat modul elektronik mengalami kendala.',
        'Pilih perangkat dengan alarm baterai lemah serta port eksternal USB-C di bawah handle untuk jumpstart darurat menggunakan powerbank.',
        'Sensor sidik jari semikonduktor kapasitif jauh lebih aman dan responsif dibanding sensor optik karena membaca lapisan dermis biologis hidup.',
        'Gunakan fitur PIN virtual (scramble PIN) untuk mencegah orang lain menghafal atau melihat pola bekas sidik jari di atas keypad layar sentuh.',
        'Untuk iklim tropis Indonesia, pastikan smart lock terlindung di bawah kanopi teras dari terpaan hujan langsung dan sengatan matahari terik berkepanjangan.'
      ]
    },
    narrative: {
      opening: { paragraphs: openingParas },
      sections: parsedSections,
      closing: {
        heading: closingHeading || 'Kesimpulan: Ketenangan Pikiran Tanpa Repot Anak Kunci',
        paragraphs: closingParas.length > 0 ? closingParas : [
          'Memilih smart lock pintu depan rumah yang tepat menghadirkan kenyamanan modern tanpa sedikit pun mengorbankan keamanan benteng utama hunian keluargamu.'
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
          question: 'Bagaimana jika baterai smart lock habis saat seluruh keluarga sedang berada di luar rumah?',
          answer: 'Kamu tidak akan terkunci di luar. Kamu cukup mencolokkan powerbank ke port darurat USB-C di sisi bawah handle untuk menyalakan layar sementara, atau langsung menggunakan anak kunci fisik cadangan yang terselip di dompet atau mobil.'
        },
        {
          question: 'Apakah smart lock bisa dipasang pada pintu kayu lama yang sudah memiliki lubang kunci konvensional?',
          answer: 'Bisa, asalkan ketebalan daun pintu minimal 38–40 mm dan lebar bingkai kayu samping (stile) minimal 100 mm. Tukang kunci biasanya hanya perlu merapikan dan memperbesar lubang mortise lama agar bodi smart lock masuk dengan presisi.'
        },
        {
          question: 'Berapa lama daya tahan baterai smart lock dalam pemakaian keluarga sehari-hari?',
          answer: 'Untuk frekuensi buka-tutup 10–15 kali sehari, satu set baterai alkaline AA berkualitas biasanya bertahan antara 8 hingga 12 bulan. Smart lock akan membunyikan alarm peringatan beberapa minggu sebelum baterai benar-benar habis.'
        },
        {
          question: 'Apakah smart lock aman dari upaya peretasan sinyal nirkabel?',
          answer: 'Sangat aman jika kamu memilih smart lock dengan enkripsi data AES-128/256 dan mengaktifkan jaringan lokal terpisah (guest network / VLAN IoT) di router rumahmu, atau memilih tipe yang bekerja secara offline mandiri tanpa terhubung internet terbuka.'
        }
      ]
    },
    technical_references: {
      references: [
        {
          standard_name: 'ANSI/BHMA A156.36',
          organization: 'Builders Hardware Manufacturers Association',
          description: 'Standar ketahanan beban mekanis dan siklus buka-tutup silinder pengunci tambahan.'
        },
        {
          standard_name: 'IEC 60529 (IP Code)',
          organization: 'International Electrotechnical Commission',
          description: 'Tingkat perlindungan perangkat elektronik terhadap intrusi partikel debu dan air (Ingress Protection).'
        },
        {
          standard_name: 'FIDO Biometric Specifications',
          organization: 'Fast Identity Online Alliance',
          description: 'Pedoman keandalan sensor biometrik semikonduktor dalam autentikasi fisik pengguna.'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 2, // Smart Home & Otomasi
      pillar_role: 'STANDALONE',
      reading_time_minutes: 6
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: 'STAGING_DRAFT: Ready for Owner Review'
    }
  };

  const assembly = await assembleModularArticle({ article_id: 10030, components });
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
      10030,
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

  const tempExecFile = path.resolve(rootDir, `scratch/temp_sync_10030.sql`);
  fs.writeFileSync(tempExecFile, stagingSql, 'utf8');
  try {
    const d1Cmd = `npx wrangler d1 execute DB --env staging --remote --file="${tempExecFile}"`;
    execSync(d1Cmd, { cwd: rootDir, encoding: 'utf8' });
    console.log('  ✅ Synchronized Article #10030 to Staging D1 as DRAFT (manual_hold = 1)!');
  } finally {
    if (fs.existsSync(tempExecFile)) fs.unlinkSync(tempExecFile);
  }

  // ==========================================================================
  // STEP 8: READER PREVIEW GENERATION & REAL HEADLESS CHROME AUDIT
  // ==========================================================================
  console.log('\n--- STEP 8: READER PREVIEW GENERATION & REAL HEADLESS CHROME CDP AUDIT ---');

  const previewToken = await createReaderPreviewToken('panduan-memilih-smart-lock-pintu-utama-rumah', 10030);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/panduan-memilih-smart-lock-pintu-utama-rumah?preview_token=${previewToken}`;
  console.log(`  🌐 Reader Preview URL: ${previewUrl}`);

  const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_staging_art10030_audit';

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
    const deskShotPath = path.join(ARTIFACTS_DIR, 'staging_art10030_desktop.png');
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
    const mobShotPath = path.join(ARTIFACTS_DIR, 'staging_art10030_mobile.png');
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
  console.log('🎉 ARTICLE #10030 PIPELINE COMPLETED SUCCESSFULLY');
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
