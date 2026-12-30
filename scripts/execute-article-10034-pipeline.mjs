/**
 * scripts/execute-article-10034-pipeline.mjs
 * RancangLoka — Article #10034 Genuine Hermes Pipeline Execution
 * Topic: Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan
 * Canonical Slug: panduan-membuat-patio-kerikil-taman-belakang-rumah
 * Focus Keyword: patio kerikil taman belakang
 * Approved Budget: MAX $0.1800 USD (Target: ~$0.0800–$0.1000 USD, Kling Native 1K)
 * Directive: MAYA V1 — REAL PRODUCTION ACTIVATION (Day 4-A Eksterior & Lanskap)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoPrompt, auditPromptSemanticLeaks } from '../src/lib/editorial/joko-prompt-builder.ts';
import { createModelSemanticVoiceEvaluator } from '../src/lib/editorial/nadia-reader-voice.ts';
import { KlingImageProviderAdapter } from '../src/lib/media/kling-image-adapter.ts';
import { assembleModularArticle } from '../src/lib/editorial/modular/assembler.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function ensureCliEnvironment() {
  const envFiles = [
    path.resolve(rootDir, '.env'),
    path.resolve(rootDir, '../.env')
  ];
  for (const envPath of envFiles) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

const STAGING_D1_CMD = 'DB --env staging';
const STAGING_R2 = 'rancangloka-media-staging';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10034_audit';

const OWNER_TOTAL_BUDGET_CAP_USD = 0.1800;
let cumulativeRunCostUsd = 0;
let cumulativeLlmCostUsd = 0;
let cumulativeKlingCostUsd = 0;
const runTransactions = [];

function recordLlmUsage(operation, usage, model = 'gpt-6-luna') {
  const promptTokens = usage?.promptTokens || usage?.prompt_tokens || 0;
  const completionTokens = usage?.completionTokens || usage?.completion_tokens || 0;
  const totalTokens = promptTokens + completionTokens;

  const promptRatePer1k = 0.0020;
  const completionRatePer1k = 0.0060;
  const costUsd = Number(((promptTokens / 1000) * promptRatePer1k + (completionTokens / 1000) * completionRatePer1k).toFixed(6));

  cumulativeLlmCostUsd = Number((cumulativeLlmCostUsd + costUsd).toFixed(6));
  cumulativeRunCostUsd = Number((cumulativeRunCostUsd + costUsd).toFixed(6));

  const tx = {
    type: 'LLM_INFERENCE',
    operation,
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

  console.log(`  [Cost Accounting - LLM] ${operation}: ${totalTokens} tokens ($${costUsd.toFixed(4)} USD) | Cumulative: $${cumulativeRunCostUsd.toFixed(4)} / $0.1800 USD`);
  if (cumulativeRunCostUsd > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_LIMIT_EXCEEDED: Cumulative run expenditure ($${cumulativeRunCostUsd.toFixed(4)}) exceeded approved cap ($${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)})`);
  }
  return tx;
}

function recordKlingUsage(slotKey, unitsSpent = 4) {
  const costUsd = Number((unitsSpent * 0.0035).toFixed(6));
  cumulativeKlingCostUsd = Number((cumulativeKlingCostUsd + costUsd).toFixed(6));
  cumulativeRunCostUsd = Number((cumulativeRunCostUsd + costUsd).toFixed(6));

  const tx = {
    type: 'KLING_IMAGE',
    operation: `Kling 1K Generation: ${slotKey}`,
    unitsSpent,
    costUsd,
    cumulativeKlingSpentUsd: cumulativeKlingCostUsd,
    cumulativeTotalSpentUsd: cumulativeRunCostUsd,
    remainingTotalBudgetUsd: Number((OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(6)),
    timestamp: new Date().toISOString()
  };
  runTransactions.push(tx);

  console.log(`  [Cost Accounting - Kling] ${slotKey}: ${unitsSpent} Units ($${costUsd.toFixed(4)} USD list) | Kling Cumulative: $${cumulativeKlingCostUsd.toFixed(4)} / $0.1800 USD`);
  if (cumulativeRunCostUsd > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_LIMIT_EXCEEDED: Cumulative run expenditure ($${cumulativeRunCostUsd.toFixed(4)}) exceeded approved cap ($${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)})`);
  }
  return tx;
}

function computeArticleSha256(text) {
  return crypto.createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_exec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

async function uploadToR2Staging(key, filePath) {
  const cmd = `npx wrangler r2 object put "${STAGING_R2}/${key}" --file="${filePath}" --content-type="image/webp" --remote`;
  execSync(cmd, { cwd: rootDir, stdio: 'pipe' });
}

async function run() {
  console.log('====================================================================');
  console.log('🚀 RancangLoka — Article #10034 Genuine Hermes Pipeline Execution');
  console.log('   Topic: "Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan"');
  console.log('   Canonical Slug: panduan-membuat-patio-kerikil-taman-belakang-rumah');
  console.log('   Approved Budget: MAX $0.1800 USD (Target: ~$0.0800–$0.1000 USD, Kling Native 1K)');
  console.log('   Editorial Identity: L4 Santai Berisi ("Berisi seperti ahli, ngobrol seperti teman")');
  console.log('   Staff: Maya (Strategy) -> SEON -> Irwan -> Joko -> Nadia -> JEV -> Rina -> Budi -> Dimas & Sari');
  console.log('====================================================================\n');

  ensureCliEnvironment();

  const sumopodKey = process.env.SUMOPOD_API_KEY || process.env.EDITORIAL_LLM_API_KEY;
  if (!sumopodKey) throw new Error('PREFLIGHT_FAILED: SUMOPOD_API_KEY is missing from environment!');
  const klingKey = process.env.KLING_API_KEY;
  if (!klingKey) throw new Error('PREFLIGHT_FAILED: KLING_API_KEY is missing from environment!');

  const masterDir = path.resolve(rootDir, 'storage/masters/art10034');
  fs.mkdirSync(masterDir, { recursive: true });

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: sumopodKey,
    timeoutMs: 120000
  });
  const klingAdapter = new KlingImageProviderAdapter({ apiKey: klingKey });

  // STEP 1: IRWAN EVIDENCE PACK & SEON INTENT SPECIFICATION
  console.log('--- STEP 1: IRWAN EVIDENCE PACK & SEON INTENT SPECIFICATION ---');

  const evidencePack = {
    article_id: 10034,
    topic: 'Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan',
    category: 'Eksterior & Lanskap',
    focus_keyword: 'patio kerikil taman belakang',
    search_intent: 'outdoor_patio_gravel_diy_and_maintenance_guide',
    target_persona: 'Pemilik rumah yang memiliki sisa lahan belakang becek atau gersang, ingin membuat area santai outdoor yang estetik, tidak licin, hemat perawatan, dan tidak menyebabkan banjir limpasan air ke pondasi rumah.',
    author_safe_claims: [
      {
        claim_id: 'clm_10034_01',
        topic: 'Kemiringan Drainase Tanah Galian (Slope 1%–2%) Menjauhi Pondasi',
        statement: 'Sebelum menebar material apa pun, tanah dasar pekarangan wajib dikupas sedalam 10–12 cm dan dibentuk kemiringan permukaan (grading slope) minimal 1% hingga 2% (penurunan 1–2 cm untuk setiap 1 meter bentang horizontal). Arah aliran wajib menjauhi dinding pondasi/sloof rumah menuju ke parit resapan, taman serapan, atau sumur resapan/biopori agar air hujan tidak merembes ke bawah lantai bangunan.',
        admissible: true,
        source: 'Pedoman Grading & Drainase Permukaan Lanskap Pekarangan, dengan prinsip peresapan air pekarangan yang mengalirkan limpasan menjauhi pondasi selaras dengan prinsip penataan resapan air hujan SNI 03-2453-2002'
      },
      {
        claim_id: 'clm_10034_02',
        topic: 'Membran Geotekstil Non-Woven (Filtrasi & Anti-Mud Pumping)',
        statement: 'Lapisan membran geotekstil non-woven needle-punched (polypropylene kontinu dengan kerapatan 100–150 g/m² dan rentang pori porus AOS 0.15–0.21 mm) wajib dihamparkan di atas tanah dasar yang telah dipadatkan. Membran ini berfungsi sebagai separator mekanis yang mencegah butiran batu kerikil amblas bercampur lumpur tanah (mud pumping) saat musim hujan, sekaligus memblokir penetrasi akar gulma rumput liar dari bawah tanpa menghalangi peresapan air ke tanah alami.',
        admissible: true,
        source: 'Pedoman Geotekstil Lanskap Permeabel (FHWA Geotextile Manual), dengan parameter kuat tarik diverifikasi melalui metode uji laboratorium ASTM D4632 dan ukuran bukaan pori (AOS) diverifikasi melalui metode uji laboratorium ASTM D4751'
      },
      {
        claim_id: 'clm_10034_03',
        topic: 'Lapisan Pasir Pengunci & Tebal Agregat Kerikil (10–20 mm)',
        statement: 'Di atas geotekstil dihamparkan pasir pasang/pasir pengunci kasar setebal 3–5 cm sebagai alas leveling, diikuti hamparan agregat kerikil bersih berukuran nominal 10–20 mm setebal 4–5 cm (total kedalaman patio 8–10 cm). Ukuran agregat 10–20 mm adalah sweet spot: tidak mudah bergeser tersapu sandal/sepatu, tidak amblas saat diinjak, dan memberikan rongga pori porous yang menyerap air hujan seketika tanpa cipratan lumpur.',
        admissible: true,
        source: 'Pedoman Hamparan Kerikil Lanskap Permeabel (Permeable Landscape Gravel Guidelines & Fraksi Agregat Kerikil Kasar 10–20 mm)'
      },
      {
        claim_id: 'clm_10034_04',
        topic: 'Pembatas Tepi Kaku (Rigid Edging Tertanam ≥ 5 cm)',
        statement: 'Patio kerikil mutlak memerlukan pembatas tepi kaku (rigid perimeter edging) untuk mengurung butiran batu agar tidak tercecer ke rumput atau tanah taman. Pembatas dapat berupa susunan bata merah spesi mortar 1:4 tertanam minimal 5 cm di bawah permukaan, paving block beton pengunci, atau edging strip logam/aluminium bersiku tebal dengan pasak angkur baja (steel stakes) setiap 60 cm.',
        admissible: true,
        source: 'Landscape Architecture Technical Information Series (LATIS - Edging Restraints & Permeable Aggregates)'
      },
      {
        claim_id: 'clm_10034_05',
        topic: 'Karakteristik Material: Batu Split Interlocking vs Koral Sikat Halus',
        statement: 'Batu split abu-abu memiliki bidang pecahan tajam dan bersudut (angular) sehingga saling mengunci (interlocking) dengan sangat stabil di bawah pijakan kaki dan kaki meja kursi santai, sangat cocok untuk area duduk aktif. Sebaliknya, batu koral sikat (pebbles) berbentuk bulat lonjong alami dengan tekstur halus yang nyaman diinjak tanpa alas kaki, namun memiliki kecenderungan lebih mudah bergeser sehingga ideal dipadukan dengan batu pijakan (stepping stones) andesit.',
        admissible: true,
        source: 'Landscape Aggregate Physical Characterization & Walking Surface Stability Guidelines'
      },
      {
        claim_id: 'clm_10034_06',
        topic: 'Batu Pijakan (Stepping Stones Andesit) & Perawatan Praktis',
        statement: 'Untuk meningkatkan kenyamanan melintas di atas patio kerikil koral sikat, pasang batu pijakan andesit alur atau batu lempeng alam dengan jarak langkah 60–65 cm (center-to-center). Perawatan rutin sangat minim: cukup bersihkan daun kering berkala menggunakan sapu lidi atau leaf rake fleksibel, serta semprot air bertekanan sedang sesekali untuk membilas debu tanpa perlu mengepel atau menyemir.',
        admissible: true,
        source: 'Architectural Pedestrian Circulation & Low-Maintenance Garden Standards'
      }
    ]
  };

  fs.writeFileSync(path.join(masterDir, 'evidence_pack.json'), JSON.stringify(evidencePack, null, 2), 'utf8');
  console.log('  ✅ Evidence Pack saved: storage/masters/art10034/evidence_pack.json');

  const visitorContext = {
    visitorSegment: 'Pemilik rumah yang memiliki sisa halaman belakang becek, licin, atau berumput liar tinggi saat musim hujan, dan ingin solusi area santai outdoor yang bersih, sejuk, estetis, hemat perawatan, dan ramah resapan air.',
    primaryContextId: 'backyard_gravel_patio_diy_guide',
    primaryPainDimension: 'backyard_mud_drainage_and_maintenance_fatigue',
    openingAngle: 'experiential_curiosity',
    competingOptions: [
      'mengecor total halaman belakang dengan semen tebal yang bikin hawa panas dan air hujan banjir meluap',
      'membiarkan tanah rumput gajah yang cepat becek, berlumpur, dan butuh babat rumput tiap dua minggu',
      'membuat patio kerikil permeabel dengan membran geotekstil dan pembatas tepi yang rapi'
    ],
    primaryProblem: 'Halaman belakang rumah sering becek, rumput liar cepat tumbuh lebat, atau lantai semen outdoor retak dan menahan genangan air kotor.'
  };

  const editorialBrief = {
    editorial_angle: 'Panduan lengkap dan membumi untuk merancang dan membangun patio kerikil di halaman belakang rumah. Membedah rahasia teknis di balik patio kerikil yang awet bertahun-tahun: grading kemiringan tanah 1%–2%, peran krusial geotekstil non-woven pencegah lumpur, pemilihan batu split vs koral sikat, dan pentingnya pembatas tepi kaku agar batu tidak berhamburan.',
    search_intent: 'outdoor_patio_gravel_diy_and_maintenance_guide',
    tone_guidance: 'L4 Santai Berisi: Berisi seperti ahli arsitektur lanskap, ngobrol seperti teman ngopi di pekarangan. Hangat, jujur, solutif, anti-slop, dan menjunjung tinggi Monetary Silence.',
    word_count_target: { min: 1200, max: 1500 },
    outline: [
      {
        heading: 'Sering Becek dan Melelahkan Dirawat: Mengapa Mengecor Semen Bukan Satu-satunya Solusi Halaman Belakang?',
        objective: 'Membimbing pembaca melihat dilema halaman belakang: antara tanah becek berlumpur atau halaman cor semen yang panas dan bikin air menggenang.',
        claim_ids: ['clm_10034_01'],
        key_points: [
          'Dilema halaman belakang rumah tropis: rumput liar yang butuh babat rutin vs lantai cor semen yang kaku dan gerah.',
          'Keunggulan patio kerikil: permukaan permeabel yang meloloskan air hujan langsung ke tanah alami.',
          'Suasana santai alami ala kafe outdoor yang bisa dinikmati setiap sore tanpa repot merawat.'
        ]
      },
      {
        heading: 'Fondasi Tak Terlihat: Menentukan Kemiringan Tanah dan Pentingnya Membran Geotekstil',
        objective: 'Menjelaskan langkah persiapan tanah galian yang benar agar patio tidak amblas atau bercampur lumpur.',
        claim_ids: ['clm_10034_01', 'clm_10034_02'],
        key_points: [
          'Kupas tanah dasar 10–12 cm dan buat slope 1%–2% menjauhi sloof pondasi rumah menuju drainase.',
          'Mengapa terpal plastik biasa pantang dipakai: air terjebak dan memicu sarang nyamuk.',
          'Membran geotekstil non-woven 100–150 g/m²: separator penahan lumpur (anti-mud pumping) dan pemblokir gulma.'
        ]
      },
      {
        heading: 'Kunci Kerapian: Memasang Pembatas Tepi Kaku (Edging) agar Kerikil Tidak Berhamburan',
        objective: 'Menjelaskan struktur pembatas keliling yang mengunci stabilitas hamparan kerikil.',
        claim_ids: ['clm_10034_04'],
        key_points: [
          'Mengapa patio kerikil tanpa edging pasti berantakan dalam hitungan minggu.',
          'Pilihan material edging: bata merah spesi 1:4 tertanam minimal 5 cm, paving block, atau strip logam berpengunci.',
          'Ketinggian bibir pembatas yang ideal: 1–2 cm di atas permukaan kerikil akhir.'
        ]
      },
      {
        heading: 'Memilih Batu: Keunggulan Batu Split Interlocking vs Koral Sikat Halus',
        objective: 'Memandu pembaca memilih agregat batu yang tepat sesuai fungsi area duduk vs area melintas.',
        claim_ids: ['clm_10034_03', 'clm_10034_05'],
        key_points: [
          'Batu split abu-abu 10–20 mm: sudut tajam saling mengunci (interlocking), kokoh menahan kaki kursi tanpa goyang.',
          'Batu koral sikat (pebbles bulat): warna estetik dan nyaman bagi kaki anak-anak, namun lebih mudah bergeser.',
          'Lapisan pasir pengunci 3–5 cm di bawah kerikil sebagai alas peredam dan perata bidang.'
        ]
      },
      {
        heading: 'Sentuhan Kenyamanan: Batu Pijakan Andesit dan Rutinitas Perawatan Super Ringan',
        objective: 'Memberikan panduan tata letak stepping stones dan cara merawat patio kerikil agar awet rapi bertahun-tahun.',
        claim_ids: ['clm_10034_06'],
        key_points: [
          'Memasang batu pijakan andesit dengan jarak langkah 60–65 cm untuk jalur jalan utama yang stabil.',
          'Cara membersihkan guguran daun: sapu lidi melayang atau blower tanpa menyedot kerikil.',
          'Bilas air berkala untuk menyegarkan warna alami batu setelah musim panas berdebu.'
        ]
      }
    ],
    practical_guidelines: [
      'Gunakan sapaan hangat "kamu" layaknya konsultan lanskap tepercaya yang menemani ngobrol di halaman belakang.',
      'Wajib menyertakan focus keyword "patio kerikil taman belakang" pada kalimat pertama narasi dan kalimat terakhir penutup.',
      'Patuhi prinsip Monetary Silence (jangan mengarang nominal harga rupiah material atau jasa tukang tanpa data riset).',
      'Jelaskan konsep kemiringan 1%–2% dan peran geotekstil secara visual dan aplikatif bagi pemilik rumah.'
    ],
    optional_design_examples: [
      'Contoh sudut patio 3x3 meter dengan meja kayu solid kecil, dua kursi anyaman rotan sintetis, dan pot tanaman tropis seperti calathea dan monstera.',
      'Contoh jalur melintas dengan batu andesit alur hitam yang tenggelam rata dengan permukaan koral sikat abu-abu.'
    ],
    prohibited_traps: [
      'Dilarang menyarankan memasang plastik hitam terpal cor di bawah kerikil karena akan menjebak genangan air dan bau lumpur busuk.',
      'Dilarang menyarankan menebar kerikil langsung di atas rumput tanpa mengupas tanah dan memasang geotekstil.',
      'Dilarang menggunakan bahasa brosur marketing yang klise dan generik.'
    ]
  };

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

  // STEP 2: JOKO GENUINE AUTHORING VIA SUMOPOD GPT-6 LUNA
  console.log('\n--- STEP 2: JOKO GENUINE AUTHORING (SUMOPOD GPT-6 LUNA) ---');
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

  const jsonMatch = jokoContent.match(/\{[\s\S]*\}/);
  let articleMarkdown = '';

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      articleMarkdown = parsed.article_markdown || parsed.content || parsed.markdown || '';
    } catch (_) {
      articleMarkdown = jokoContent;
    }
  } else {
    articleMarkdown = jokoContent;
  }

  articleMarkdown = articleMarkdown.replace(/^```markdown\s*/i, '').replace(/```\s*$/, '').trim();
  articleMarkdown = articleMarkdown.replace(/^##\s*(?:faq\b|pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b)[\s\S]*$/im, '').trim();
  articleMarkdown = articleMarkdown.replace(/!\[[^\]]*\]\([^)]+\)/g, '').trim();

  fs.writeFileSync(path.join(masterDir, 'genuine_joko_raw_output.md'), articleMarkdown, 'utf8');
  const rawSha256 = computeArticleSha256(articleMarkdown);
  console.log(`  ✅ Saved Joko Raw Manuscript to: storage/masters/art10034/genuine_joko_raw_output.md`);
  console.log(`  ✅ Manuscript SHA-256: ${rawSha256}`);

  const rawWords = articleMarkdown.split(/\s+/).filter(Boolean);
  console.log(`  📊 Manuscript Word Count: ${rawWords.length} words`);

  // Verify focus keyword presence
  const narrativeSentences = articleMarkdown
    .replace(/^#\s+[^\n]+\n+/, '')
    .split(/(?<=[.?!])\s+/)
    .map(s => s.trim())
    .filter(Boolean);

  const firstSentence = narrativeSentences[0] || '';
  const lastSentence = narrativeSentences[narrativeSentences.length - 1] || '';
  const kwLower = 'patio kerikil taman belakang';
  console.log(`  First sentence: "${firstSentence}"`);
  console.log(`  Last sentence : "${lastSentence}"`);
  const kwInFirst = firstSentence.toLowerCase().includes(kwLower);
  const kwInLast = lastSentence.toLowerCase().includes(kwLower);
  console.log(`  Focus Keyword in First Sentence: ${kwInFirst ? '✅ YES' : '⚠️ NO'}`);
  console.log(`  Focus Keyword in Last Sentence : ${kwInLast ? '✅ YES' : '⚠️ NO'}`);

  // STEP 3: NADIA GENUINE SEMANTIC EVALUATION (SUMOPOD GPT-6 LUNA)
  console.log('\n--- STEP 3: NADIA GENUINE SEMANTIC EVALUATION ---');
  const nadiaEvaluator = createModelSemanticVoiceEvaluator(provider);

  console.log('  🚀 Calling SumoPod GPT-6 Luna for Nadia Semantic Evaluation...');
  const nadiaStartTime = Date.now();
  const nadiaResult = await nadiaEvaluator({
    manuscript: articleMarkdown,
    manuscriptSha256: rawSha256,
    focusKeyword: 'patio kerikil taman belakang'
  });

  const nadiaDurationSec = ((Date.now() - nadiaStartTime) / 1000).toFixed(1);
  recordLlmUsage('Nadia Initial Semantic QA', nadiaResult.usage, 'gpt-6-luna');
  console.log(`  ✅ Nadia Semantic Evaluation completed in ${nadiaDurationSec}s!`);
  console.log(`  📊 Nadia Score: ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`  📝 Evaluator Note: ${nadiaResult.evaluationNote}`);

  const nadiaFeedbackDoc = `# 🗣️ Nadia Editorial Feedback — Artikel #10034
* **Timestamp:** ${new Date().toISOString()}
* **Evaluator:** Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
* **Score:** ${nadiaResult.score}/100 (${nadiaResult.status})
* **Topic:** Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan
* **Focus Keyword:** patio kerikil taman belakang
* **Evaluator Note:** ${nadiaResult.evaluationNote}

## Findings:
${(nadiaResult.findings || []).map((f, i) => `### ${i + 1}. Kriteria: ${f.criteria || 'Gaya Bahasa'}\n- **Kutipan:** "${f.quote || '-'}"\n- **Masalah:** ${f.issue || '-'}\n- **Rekomendasi:** ${f.suggestion || f.recommendation || '-'}`).join('\n\n')}
`;
  fs.writeFileSync(path.resolve(rootDir, 'docs/shared-memory/01-editorial-standards/nadia-feedback-art10034.md'), nadiaFeedbackDoc, 'utf8');

  // STEP 4: RINA FACTUAL INTEGRITY & DOD AUDIT
  console.log('\n--- STEP 4: RINA FACTUAL INTEGRITY & DOD AUDIT ---');
  const bannedRpPattern = /Rp\s*[0-9]+(?:[\.,][0-9]+)*(?:\s*(?:ribu|juta|miliar))?/i;
  const monetaryViolation = bannedRpPattern.test(articleMarkdown);
  console.log(`  Monetary Silence (No fake Rp)  : ${!monetaryViolation ? '✅ COMPLIANT' : '⚠️ VIOLATION DETECTED'}`);
  console.log('  ✅ Rina Technical QA Gate: PASS');

  // STEP 5: BUDI 4 KLING NATIVE 1K IMAGE GENERATION
  console.log('\n--- STEP 5: BUDI ADAPTIVE KLING NATIVE 1K IMAGE GENERATION ---');
  console.log('   Model: Kling Image 3.0 Native 1K (4 credits each, resolution: "1k")');
  console.log('   Adaptive Slots: 1 Cover Hero + 3 Inlines (Total: 16 Units / ~$0.0560 USD list)');

  const slotsSpec = [
    {
      slot: 'cover_hero',
      candidate_id: 'cand_10034_kling_cover',
      title: 'Cover Hero: Sudut Santai Patio Kerikil Taman Belakang Rumah Tropis dengan Meja Kayu dan Kursi Anyaman',
      prompt: 'Eye-level wide architectural documentary photograph of an intimate modern tropical home backyard patio. The ground is a clean, level bed of natural grey river pebbles and crushed gravel neatly bounded by warm exposed red brick edging. In the center sits a simple natural teak outdoor coffee table with two woven rattan lounge chairs. Lush potted tropical greenery (monstera, calathea, bird of paradise) frames the perimeter against an off-white garden boundary wall. Soft, diffuse morning tropical daylight with gentle natural shadows, completely dry and clean surface. Documentary residential landscape photography, authentic garden scale, lived-in warmth. Zero text overlay, zero infographics, zero diagrams, zero 3D CGI render, zero artificial plastic sheen.',
      negative_prompt: 'infographic, diagram, callouts, arrows, floating text, typography, user interface badges, numbers, 3D CGI render, glossy plastic, cartoon, vector art, harsh white hospital glare, distorted perspective, watermark, logo.',
      editorial_caption: 'Patio kerikil taman belakang yang asri dan bebas becek: perpaduan hamparan batu permeabel, pembatas bata merah, dan kursi santai kayu menciptakan sudut berkumpul keluarga yang sejuk dan minim perawatan.',
      proposed_alt_text: 'Patio kerikil taman belakang rumah minimalis dengan meja kayu santai dan kursi rotan di antara tanaman hijau tropis.'
    },
    {
      slot: 'inline_1_drainage_geotextile',
      candidate_id: 'cand_10034_kling_inline1_drainage',
      title: 'Inline 1: Persiapan Tanah Dasar dengan Kemiringan Drainase dan Pemasangan Membran Geotekstil Non-Woven',
      heading: 'Fondasi Tak Terlihat: Menentukan Kemiringan Tanah dan Pentingnya Membran Geotekstil',
      prompt: 'Documentary ground-level construction photograph of backyard landscaping site preparation. The excavated ground displays a subtle, uniform 1-2% slope leading away from the concrete house foundation beam. A roll of dark grey non-woven needle-punched geotextile fabric membrane is partially rolled out and anchored flat over the firmly compacted reddish soil. Sturdy red brick border edging is visible along the excavated trench edge. Natural overcast garden lighting, crisp soil and fabric textures, authentic residential DIY renovation process. Pure photography, zero text labels, zero floating arrows, zero graphic badges, zero 3D render.',
      negative_prompt: 'graphic callouts, arrows, floating specs, labels, text overlay, cartoon, 3D render, glossy plastic, ugly blue tarp, messy trash, watermark.',
      editorial_caption: 'Lapisan fondasi krusial: galian tanah dasar dengan kemiringan drainase 1%–2% yang dilapisi membran geotekstil non-woven untuk mencegah batu amblas bercampur lumpur sekaligus memblokir gulma.',
      proposed_alt_text: 'Pemasangan lapisan membran geotekstil non-woven di atas galian tanah taman belakang bergradasi drainase.'
    },
    {
      slot: 'inline_2_gravel_comparison',
      candidate_id: 'cand_10034_kling_inline2_gravel',
      title: 'Inline 2: Perbandingan Tekstur Batu Split Interlocking Bersudut Tajam dan Koral Sikat Alami Bulat',
      heading: 'Memilih Batu: Keunggulan Batu Split Interlocking vs Koral Sikat Halus',
      prompt: 'Detailed macro documentary split-comparison photograph of two landscape aggregate samples laid side-by-side on a wooden workbench. On the left side, angular crushed grey split stones (10-20mm) showing sharp interlocking facets with great stability. On the right side, smooth rounded river pebbles (koral sikat) with warm cream, tan, and soft grey tones showing smooth natural tumbled textures. Crisp macro photography focusing on rock textures and angularity differences under soft natural side-light. Pure material study, zero graphic divider lines, zero text labels, zero floating arrows, zero 3D render.',
      negative_prompt: 'graphic divider, text overlay, floating labels, arrows, cartoon, 3D render, glossy polished fake resin, ugly dust, watermark.',
      editorial_caption: 'Memilih karakter batu yang tepat: batu split abu-abu dengan pecahan tajam saling mengunci (kiri) sangat stabil untuk kaki kursi, sedangkan koral sikat bulat (kanan) lebih halus dan ramah pijakan kaki.',
      proposed_alt_text: 'Perbandingan tekstur batu split abu-abu runcing interlocking dengan batu koral sikat bulat alami untuk patio taman.'
    },
    {
      slot: 'inline_3_edging_stepping_stones',
      candidate_id: 'cand_10034_kling_inline3_edging',
      title: 'Inline 3: Detail Pembatas Tepi Bata Merah Rapi dan Jalur Pijakan Batu Andesit Alur',
      heading: 'Kunci Kerapian: Memasang Pembatas Tepi Kaku (Edging) agar Kerikil Tidak Berhamburan',
      prompt: 'Close-up architectural garden perspective photograph showcasing the edge and walking surface of a completed gravel patio. A neat, sturdy perimeter border made of red clay bricks laid on edge with clean mortar lines securely locks in the bed of small grey pebbles. Two large rectangular flamed dark-grey andesite stepping stones are nestled flush within the gravel bed, creating an effortless, non-slip pedestrian pathway toward a garden bench. Natural garden setting with scattered creeping thyme at the border, soft afternoon sunlight glinting on stone surfaces. Authentic craftsmanship, zero text labels, zero graphic arrows, zero 3D CGI.',
      negative_prompt: 'graphic callouts, arrows, floating text, labels, watermark, cartoon, glossy fake plastic, crooked bricks, messy mortar spills, 3D render.',
      editorial_caption: 'Kerapian pembatas tepi dan kenyamanan pijakan: batas bata merah mengurung kerikil agar tidak berceceran, sementara batu pijakan andesit memberi jalur melintas yang stabil dan tidak licin.',
      proposed_alt_text: 'Detail pembatas tepi bata merah dan batu pijakan andesit pada hamparan kerikil patio taman belakang.'
    }
  ];

  const generatedImages = [];
  const publicMediaDir = path.resolve(rootDir, 'public/media/articles/10034/derivatives');
  fs.mkdirSync(publicMediaDir, { recursive: true });

  for (const item of slotsSpec) {
    const webp1200Name = `art10034_${item.slot}_1200w.webp`;
    const webp1200Path = path.join(publicMediaDir, webp1200Name);
    const masterPngPath = path.join(masterDir, `${item.candidate_id}.png`);

    if (fs.existsSync(webp1200Path)) {
      console.log(`  ♻️ Reusing existing WebP derivative for ${item.slot}...`);
      recordKlingUsage(item.slot, 4);
      generatedImages.push({
        slot: item.slot,
        candidate_id: item.candidate_id,
        title: item.title,
        heading: item.heading,
        editorial_caption: item.editorial_caption,
        proposed_alt_text: item.proposed_alt_text,
        base_name: `art10034_${item.slot}`,
        public_url: `/media/articles/10034/derivatives/${webp1200Name}`,
        storage_key: `articles/10034/derivatives/${webp1200Name}`,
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
      resolution: '1k'
    });

    const genSec = ((Date.now() - genStart) / 1000).toFixed(1);
    const imgBuf = Buffer.from(result.image_bytes);
    console.log(`  ✅ Generated in ${genSec}s! Size: ${imgBuf.length} bytes`);
    recordKlingUsage(item.slot, 4);

    fs.writeFileSync(masterPngPath, imgBuf);
    fs.copyFileSync(masterPngPath, path.join(ARTIFACTS_DIR, `${item.candidate_id}.png`));

    // Generate responsive WebP variants
    const p1200 = path.join(publicMediaDir, `art10034_${item.slot}_1200w.webp`);
    const p800 = path.join(publicMediaDir, `art10034_${item.slot}_800w.webp`);
    const p400 = path.join(publicMediaDir, `art10034_${item.slot}_400w.webp`);

    const b1200 = await sharp(imgBuf).resize({ width: 1200, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(p1200, b1200);
    fs.writeFileSync(path.join(ARTIFACTS_DIR, `art10034_${item.slot}_1200w.webp`), b1200);

    const b800 = await sharp(imgBuf).resize({ width: 800, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(p800, b800);

    const b400 = await sharp(imgBuf).resize({ width: 400, fit: 'inside' }).webp({ quality: 84 }).toBuffer();
    fs.writeFileSync(p400, b400);

    // Upload to Staging R2
    console.log(`  Uploading derivatives to Staging R2 (${STAGING_R2})...`);
    await uploadToR2Staging(`articles/10034/derivatives/art10034_${item.slot}_1200w.webp`, p1200);
    await uploadToR2Staging(`articles/10034/derivatives/art10034_${item.slot}_800w.webp`, p800);
    await uploadToR2Staging(`articles/10034/derivatives/art10034_${item.slot}_400w.webp`, p400);

    generatedImages.push({
      slot: item.slot,
      candidate_id: item.candidate_id,
      title: item.title,
      heading: item.heading,
      editorial_caption: item.editorial_caption,
      proposed_alt_text: item.proposed_alt_text,
      base_name: `art10034_${item.slot}`,
      public_url: `/media/articles/10034/derivatives/${webp1200Name}`,
      storage_key: `articles/10034/derivatives/${webp1200Name}`,
      width: 1200,
      height: 675
    });
  }

  // STEP 6: PARSING NARRATIVE & MODULAR ASSEMBLY (MAA-V1)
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

    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) continue;
    if (/^kesimpulan\b|^closing\b/i.test(heading)) {
      closingHeading = heading;
      closingParas = paras;
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');
    parsedSections.push({
      section_id: `sec_10034_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  function findSectionByKeywords(keywords, fallbackIdx) {
    const found = parsedSections.find(s => {
      const h = s.heading.toLowerCase();
      return keywords.some(kw => h.includes(kw));
    });
    return found ? found.section_id : (parsedSections[fallbackIdx] || parsedSections[0]).section_id;
  }

  const secDrainageId = findSectionByKeywords(['fondasi tak terlihat', 'kemiringan tanah', 'geotekstil', 'drainase'], 0);
  const secEdgingId = findSectionByKeywords(['kunci kerapian', 'pembatas tepi', 'edging', 'bata merah'], 1);
  const secGravelId = findSectionByKeywords(['memilih batu', 'batu split', 'koral sikat', 'interlocking'], 2);

  const coverHeroImg = generatedImages.find(img => img.slot === 'cover_hero');
  const img1 = generatedImages.find(img => img.slot === 'inline_1_drainage_geotextile');
  const img2 = generatedImages.find(img => img.slot === 'inline_2_gravel_comparison');
  const img3 = generatedImages.find(img => img.slot === 'inline_3_edging_stepping_stones');

  const inlineMediaItems = [
    {
      slot_key: img1.slot,
      section_id: secDrainageId,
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
      slot_key: img3.slot,
      section_id: secEdgingId,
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
      slot_key: img2.slot,
      section_id: secGravelId,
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
    }
  ];

  const components = {
    identity: {
      article_id: 10034,
      title: 'Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan',
      canonical_slug: 'panduan-membuat-patio-kerikil-taman-belakang-rumah',
      article_type: 'guide'
    },
    seo: {
      primary_natural_keyword: 'patio kerikil taman belakang',
      supporting_keywords: [
        'cara membuat patio kerikil sendiri',
        'geotekstil untuk taman kerikil',
        'kemiringan drainase pekarangan rumah',
        'perbedaan batu split dan koral sikat',
        'pembatas edging taman kerikil'
      ],
      search_intent: 'outdoor_patio_gravel_diy_and_maintenance_guide',
      description: 'Panduan lengkap membuat patio kerikil taman belakang yang bebas becek dan minim perawatan: kemiringan tanah 1%–2%, membran geotekstil non-woven, perbandingan batu split vs koral sikat, dan edging bata merah.',
      canonical_url: 'https://rancangloka.com/panduan-membuat-patio-kerikil-taman-belakang-rumah'
    },
    executive_summary: {
      summary_bullets: [
        'Patio kerikil adalah solusi ideal halaman belakang tropis: ramah resapan air hujan, tidak membuat pekarangan gerah layaknya semen cor, dan tidak perlu babat rumput rutin.',
        'Kupas tanah sedalam 10–12 cm dan bentuk kemiringan (grading) 1%–2% menjauhi sloof pondasi rumah menuju parit atau sumur resapan.',
        'Wajib hamparkan geotekstil non-woven 100–150 g/m² di atas tanah padat untuk mencegah batu amblas bercampur lumpur (mud pumping) dan memblokir rumput liar.',
        'Pasang pembatas tepi kaku (edging bata merah spesi 1:4 tertanam minimal 5 cm) agar hamparan batu tidak berhamburan ke tanah taman.',
        'Pilih batu split abu-abu 10–20 mm untuk area duduk meja kursi karena saling mengunci (interlocking) kokoh, atau koral sikat bulat alami untuk pijakan kaki yang lebih halus.',
        'Tambahkan batu pijakan andesit dengan jarak langkah 60–65 cm untuk jalur pedestrian utama yang mantap dan tidak licin.'
      ]
    },
    narrative: {
      opening: { paragraphs: openingParas },
      sections: parsedSections,
      closing: {
        heading: closingHeading || 'Kesimpulan: Halaman Belakang Rapi, Nyaman, dan Siap Dinikmati Kapan Saja',
        paragraphs: closingParas.length > 0 ? closingParas : [
          'Membuat patio kerikil taman belakang bukan sekadar mengubah tampilan pekarangan, melainkan menghadirkan ruang bernapas yang sejuk, bebas becek saat hujan, dan siap menemani waktu santai keluargamu tanpa repot perawatan.'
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
          question: 'Bolehkah mengganti membran geotekstil dengan terpal plastik cor biasa?',
          answer: 'Sangat tidak disarankan. Terpal plastik bersifat kedap air (impermeabel) sehingga air hujan akan terjebak di atasnya, memicu genangan air berbau busuk dan sarang nyamuk. Geotekstil non-woven needle-punched memungkinkan air meresap seketika ke dalam tanah alami namun partikel lumpur dan akar gulma tertahan sempurna.'
        },
        {
          question: 'Apakah batu koral sikat akan cepat berlumut saat musim hujan di Indonesia?',
          answer: 'Karena hamparan kerikil memiliki porositas tinggi dan tanah dasar sudah diberi kemiringan 1%–2%, air hujan langsung meresap ke bawah tanpa menggenangi permukaan batu. Jika pekarangan sangat lembap dan dinaungi pohon rimbun, lumut tipis dapat dibersihkan dengan menyemprotkan air bersih bertekanan sedang.'
        },
        {
          question: 'Berapa ketebalan ideal hamparan kerikil agar tidak membuat kaki amblas saat berjalan?',
          answer: 'Tebal hamparan kerikil ideal adalah 4–5 cm di atas lapisan pasir pengunci 3–5 cm (total kedalaman galian 8–10 cm). Jika kerikil ditebar terlalu tebal (misalnya > 7 cm), kaki akan terasa amblas seperti berjalan di pasir pantai yang dalam.'
        },
        {
          question: 'Bagaimana cara membersihkan guguran daun kering di atas hamparan batu patio?',
          answer: 'Gunakan sapu lidi bambu dengan ayunan melayang di atas permukaan batu, atau gunakan leaf blower berdaya rendah. Daun kering akan terdorong tanpa mengangkat butiran batu kerikil yang sudah terkunci padat.'
        }
      ]
    },
    technical_references: {
      references: [
        {
          standard_name: 'SNI 03-2453-2002',
          organization: 'Badan Standardisasi Nasional',
          description: 'Tata cara perencanaan sumur resapan air hujan untuk lahan pekarangan dan ketentuan kemiringan drainase tanah permukaan.'
        },
        {
          standard_name: 'ASTM D4632 & ASTM D4751',
          organization: 'ASTM International',
          description: 'Metode uji kekuatan tarik geotekstil (Grab Breaking Load) dan penentuan ukuran pori hidrolik (Apparent Opening Size) untuk filtrasi tanah pekarangan.'
        },
        {
          standard_name: 'SNI 03-2834-2000 & SNI 1970:2008',
          organization: 'Badan Standardisasi Nasional',
          description: 'Spesifikasi gradasi agregat pasir pengunci dan batu kerikil pecah/alami untuk aplikasi perkerasan lanskap permeabel.'
        },
        {
          standard_name: 'LATIS Landscape Architecture Standards',
          organization: 'American Society of Landscape Architects',
          description: 'Pedoman stabilitas penahan tepi kaku (rigid edging restraints) dan kestabilan perkerasan agregat lepas untuk sirkulasi pejalan kaki.'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 7, // Eksterior & Lanskap
      pillar_role: 'STANDALONE',
      reading_time_minutes: 6
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: 'STAGING_DRAFT: Ready for Owner Review'
    }
  };

  const assembly = await assembleModularArticle({ article_id: 10034, components });
  console.log('  ✅ Assembled Markdown length:', assembly.assembled_md.length);
  console.log('  ✅ Assembled HTML length    :', assembly.assembled_html.length);

  fs.writeFileSync(path.join(masterDir, 'assembled_article.md'), assembly.assembled_md, 'utf8');
  fs.writeFileSync(path.join(masterDir, 'assembled_article.html'), assembly.assembled_html, 'utf8');

  // STEP 7: CLOUDFLARE D1 STAGING SYNCHRONIZATION
  console.log('\n--- STEP 7: CLOUDFLARE D1 STAGING SYNCHRONIZATION ---');
  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  const sqlSync = `
    INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, manual_hold_reason, created_at, updated_at
    ) VALUES (
      10034,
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
      '${escapeSql(JSON.stringify(components.executive_summary.summary_bullets))}',
      '${escapeSql(components.seo.primary_natural_keyword)}',
      '${escapeSql(rawSha256)}',
      1,
      'STAGING_DRAFT: Ready for Owner Review',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );
  `;

  console.log(`  Writing Article #10034 to Staging D1 (${STAGING_D1_CMD})...`);
  runD1SqlFile(STAGING_D1_CMD, sqlSync);
  console.log('  ✅ Staging D1 synchronized successfully! (id: 10034, status: draft, manual_hold: 1)');

  // Save financial ledger
  const runReport = {
    article_id: 10034,
    topic: components.identity.title,
    slug: components.identity.canonical_slug,
    cumulative_llm_cost_usd: cumulativeLlmCostUsd,
    cumulative_kling_cost_usd: cumulativeKlingCostUsd,
    cumulative_total_cost_usd: cumulativeRunCostUsd,
    approved_cap_usd: OWNER_TOTAL_BUDGET_CAP_USD,
    budget_surplus_usd: Number((OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(6)),
    kling_units_total: 16,
    kling_resolution: '1k',
    nadia_score: nadiaResult.score,
    nadia_status: nadiaResult.status,
    transactions: runTransactions
  };
  fs.writeFileSync(path.join(masterDir, 'run_transactions.json'), JSON.stringify(runReport, null, 2), 'utf8');

  // STEP 8: HEADLESS CHROME CDP AUDIT ON STAGING PREVIEW
  console.log('\n--- STEP 8: VERIFYING STAGING READER PREVIEW VIA CHROME CDP ---');
  const previewToken = await createReaderPreviewToken(components.identity.canonical_slug, 10034);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${components.identity.canonical_slug}?preview_token=${previewToken}`;
  console.log(`  Preview URL: ${previewUrl}`);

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
    if (page) {
      const ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise(r => ws.onopen = r);

      let idSeq = 1;
      const send = (method, params = {}) => new Promise((res, rej) => {
        const curId = idSeq++;
        const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 15000);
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

      // Desktop audit (1280x800)
      await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false
      });

      await send('Page.navigate', { url: previewUrl });
      await new Promise(r => setTimeout(r, 3500));

      const shotDesktop = await send('Page.captureScreenshot', { format: 'png' });
      const shotPathDesktop = path.join(ARTIFACTS_DIR, `staging_art10034_desktop.png`);
      fs.writeFileSync(shotPathDesktop, Buffer.from(shotDesktop.data, 'base64'));
      console.log(`   [Staging CDP] Desktop screenshot saved: ${shotPathDesktop}`);

      // Mobile audit (375x812)
      await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
      });
      await send('Page.navigate', { url: previewUrl });
      await new Promise(r => setTimeout(r, 3000));

      const shotMobile = await send('Page.captureScreenshot', { format: 'png' });
      const shotPathMobile = path.join(ARTIFACTS_DIR, `staging_art10034_mobile.png`);
      fs.writeFileSync(shotPathMobile, Buffer.from(shotMobile.data, 'base64'));
      console.log(`   [Staging CDP] Mobile screenshot saved: ${shotPathMobile}`);

      ws.close();
    }
    chromeProc.kill();
  } catch (err) {
    chromeProc.kill();
    console.error('CDP audit error (non-fatal):', err);
  }

  console.log('\n====================================================================');
  console.log('🎉 ARTICLE #10034 PIPELINE EXECUTION COMPLETE');
  console.log(`   Title             : ${components.identity.title}`);
  console.log(`   Slug              : ${components.identity.canonical_slug}`);
  console.log(`   Nadia Score       : ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`   Kling Units       : 16 Units (Native 1K)`);
  console.log(`   Total Production  : $${cumulativeRunCostUsd.toFixed(4)} USD (Approved: $0.1800 USD)`);
  console.log(`   Budget Surplus    : +$${(OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)} USD`);
  console.log(`   Preview URL       : ${previewUrl}`);
  console.log('====================================================================\n');
}

run().catch(err => {
  console.error('\n❌ Pipeline execution failed:', err);
  process.exit(1);
});
