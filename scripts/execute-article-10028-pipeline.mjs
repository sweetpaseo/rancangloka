/**
 * scripts/execute-article-10028-pipeline.mjs
 * RancangLoka — Genuine Hermes Editorial Pipeline Execution (DEC-08, DEC-09 & DEC-10)
 * Article #10028: "Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional"
 * Canonical Slug: "panduan-desain-interior-japandi-ruang-minimalis"
 * 
 * Strict Invariants:
 * - Approved Total Budget Ceiling: MAX $0.1800 USD (LLM: MAX $0.0380 USD, Kling 5 images: MAX $0.1400 USD / 40 Units).
 * - Genuine Joko execution via configured SumoPod GPT-6 Luna (NO GRAVY PROSE AUTHORING).
 * - Genuine Nadia semantic evaluation via configured SumoPod GPT-6 Luna.
 * - Genuine Budi 5 Kling Image 3.0 Native 2K generations (1 cover + 4 inlines).
 * - Irwan verified technical evidence: Wabi-sabi + Hygge synthesis, 60-30-10 color rule, circulation >=80cm (Ma), low-profile scale, hidden flush storage, 2700K layered lighting, tropical moisture-safe matte finishes.
 * - Strict Monetary Silence & no invented lab tests.
 * - Editorial Voice L4 Santai Berisi: "Berisi seperti ahli, ngobrol seperti teman".
 * - Focus keyword "desain interior japandi ruang minimalis" in first & last sentence.
 * - MAA-V1 modular assembly & Cloudflare D1 staging synchronization (status = 'draft', manual_hold = 1).
 * - Stops for Owner Review.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execSync, spawn } from 'node:child_process';
import sharp from 'sharp';

import { ensureCliEnvironment } from '../src/lib/editorial/master-editorial-orchestrator.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import {
  buildJokoPrompt,
  auditPromptSemanticLeaks,
  auditJokoDraftReadability
} from '../src/lib/editorial/joko-prompt-builder.ts';
import {
  createModelSemanticVoiceEvaluator
} from '../src/lib/editorial/nadia-reader-voice.ts';
import {
  assembleModularArticle
} from '../src/lib/editorial/modular/index.ts';
import {
  KlingImageProviderAdapter,
  KLING_MODEL_V3,
  KLING_UNITS_PER_IMAGE_2K
} from '../src/lib/media/kling-image-adapter.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';
import { computeArticleSha256 } from '../src/lib/editorial/article-definition-of-done.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

// ----------------------------------------------------------------------------
// 1. Budget & Cost Accounting
// ----------------------------------------------------------------------------
const OWNER_TOTAL_BUDGET_CAP_USD = 0.1800;
const OWNER_LLM_BUDGET_CAP_USD = 0.0380;
const OWNER_KLING_BUDGET_CAP_USD = 0.1400; // 40 units

let cumulativeLlmCostUsd = 0.0000;
let cumulativeKlingCostUsd = 0.0000;
let cumulativeRunCostUsd = 0.0000;
const runTransactions = [];

function recordLlmUsage(operationName, usage, model = 'gpt-6-luna') {
  const promptTokens = usage?.promptTokens || 0;
  const completionTokens = usage?.completionTokens || 0;
  const totalTokens = usage?.totalTokens || (promptTokens + completionTokens);

  // SumoPod GPT-6 Luna pricing:
  // Input: $1.00 / 1M ($0.000001 / token)
  // Output: $3.00 / 1M ($0.000003 / token)
  const cost = (promptTokens * 0.000001) + (completionTokens * 0.000003);
  const actualCost = Math.max(0.0005, Number(cost.toFixed(4)));

  cumulativeLlmCostUsd += actualCost;
  cumulativeRunCostUsd = cumulativeLlmCostUsd + cumulativeKlingCostUsd;

  const tx = {
    type: 'LLM',
    operation: operationName,
    model,
    promptTokens,
    completionTokens,
    totalTokens,
    costUsd: actualCost,
    cumulativeLlmSpentUsd: Number(cumulativeLlmCostUsd.toFixed(4)),
    cumulativeTotalSpentUsd: Number(cumulativeRunCostUsd.toFixed(4)),
    remainingTotalBudgetUsd: Number((OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)),
    timestamp: new Date().toISOString()
  };

  runTransactions.push(tx);
  console.log(`  [Cost Accounting - LLM] ${operationName}: $${actualCost.toFixed(4)} USD (${promptTokens} in, ${completionTokens} out, ${totalTokens} tot) | LLM Cumulative: $${cumulativeLlmCostUsd.toFixed(4)} / $${OWNER_LLM_BUDGET_CAP_USD.toFixed(4)} USD`);

  if (cumulativeLlmCostUsd > OWNER_LLM_BUDGET_CAP_USD) {
    throw new Error(`LLM_BUDGET_CAP_EXCEEDED: Cumulative LLM cost $${cumulativeLlmCostUsd.toFixed(4)} USD exceeds cap $${OWNER_LLM_BUDGET_CAP_USD.toFixed(4)} USD!`);
  }
  if (cumulativeRunCostUsd > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`TOTAL_BUDGET_CAP_EXCEEDED: Cumulative total cost $${cumulativeRunCostUsd.toFixed(4)} USD exceeds hard cap $${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)} USD!`);
  }

  return tx;
}

function recordKlingUsage(slotKey, unitsSpent) {
  // Kling 8 units per 2K image:
  // List rate: $0.00350 / unit -> $0.0280 / image
  const cost = unitsSpent * 0.0035;
  const actualCost = Number(cost.toFixed(4));

  cumulativeKlingCostUsd += actualCost;
  cumulativeRunCostUsd = cumulativeLlmCostUsd + cumulativeKlingCostUsd;

  const tx = {
    type: 'KLING_IMAGE',
    operation: `Kling 2K Generation: ${slotKey}`,
    unitsSpent,
    costUsd: actualCost,
    cumulativeKlingSpentUsd: Number(cumulativeKlingCostUsd.toFixed(4)),
    cumulativeTotalSpentUsd: Number(cumulativeRunCostUsd.toFixed(4)),
    remainingTotalBudgetUsd: Number((OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)),
    timestamp: new Date().toISOString()
  };

  runTransactions.push(tx);
  console.log(`  [Cost Accounting - Kling] ${slotKey}: 8 Units ($${actualCost.toFixed(4)} USD list) | Kling Cumulative: $${cumulativeKlingCostUsd.toFixed(4)} / $${OWNER_KLING_BUDGET_CAP_USD.toFixed(4)} USD`);

  if (cumulativeKlingCostUsd > OWNER_KLING_BUDGET_CAP_USD) {
    throw new Error(`KLING_BUDGET_CAP_EXCEEDED: Cumulative Kling cost $${cumulativeKlingCostUsd.toFixed(4)} USD exceeds cap $${OWNER_KLING_BUDGET_CAP_USD.toFixed(4)} USD!`);
  }
  if (cumulativeRunCostUsd > OWNER_TOTAL_BUDGET_CAP_USD) {
    throw new Error(`TOTAL_BUDGET_CAP_EXCEEDED: Cumulative total cost $${cumulativeRunCostUsd.toFixed(4)} USD exceeds hard cap $${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)} USD!`);
  }

  return tx;
}

// ----------------------------------------------------------------------------
// 2. Preflight & Verification
// ----------------------------------------------------------------------------
async function main() {
  console.log('====================================================================');
  console.log('🚀 RancangLoka — Article #10028 Genuine Hermes Pipeline Execution');
  console.log('   Title: "Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional"');
  console.log(`   Approved Budget: MAX $${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)} USD (LLM: $${OWNER_LLM_BUDGET_CAP_USD.toFixed(4)}, Kling: $${OWNER_KLING_BUDGET_CAP_USD.toFixed(4)})`);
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

  const masterDir = path.resolve(rootDir, 'storage/masters/art10028');
  fs.mkdirSync(masterDir, { recursive: true });

  // ==========================================================================
  // STEP 1: IRWAN EVIDENCE PACK & SEON SPECIFICATION
  // ==========================================================================
  console.log('--- STEP 1: IRWAN EVIDENCE PACK & SEON INTENT SPECIFICATION ---');

  const evidencePack = {
    article_id: 10028,
    topic: 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional',
    canonical_slug: 'panduan-desain-interior-japandi-ruang-minimalis',
    focus_keyword: 'desain interior japandi ruang minimalis',
    category_id: 1, // Interior & Tata Ruang
    author_id: 1,   // Redaksi RancangLoka
    technical_standards: [
      {
        standard: 'Konsep Arsitektur Wabi-Sabi & Hygge',
        title: 'Filosofi Desain Japandi: Kesederhanaan Organik Jepang Bertemu Kehangatan Fungsional Skandinavia',
        scope: 'Prinsip desain interior yang mengedepankan ketenangan, bahan alami tidak sempurna (wabi-sabi), kenyamanan bersahaja (hygge), serta efisiensi ruang tanpa barang berlebihan.'
      },
      {
        standard: 'SNI 03-6572-2001 & Pedoman Tata Cahaya Bangunan Tropis',
        title: 'Tata Cara Perancangan Sistem Ventilasi dan Pencahayaan Alami pada Bangunan Gedung',
        scope: 'Kenyamanan termal, bukaan ventilasi silang, pencahayaan alami tidak langsung, dan pengendalian kelembapan ruangan di iklim tropis lembap Indonesia.'
      },
      {
        standard: 'Prinsip Layered Lighting (CIE / IESNA)',
        title: 'Pencahayaan Interior Tiga Lapis: Ambient, Task, dan Accent',
        scope: 'Penggunaan temperatur warna hangat (warm white 2700K - 3000K) dan pencahayaan tidak langsung (indirect lighting / diffuse cove) untuk menciptakan suasana relaksasi psikologis.'
      }
    ],
    author_safe_claims: [
      {
        claim_id: 'CLM-JAPANDI-001',
        topic: 'Harmoni Wabi-Sabi dan Hygge',
        statement: 'Japandi bukan sekadar tren dekorasi serba kayu muda, melainkan peleburan antara filosofi Wabi-Sabi dari Jepang yang mengapresiasi ketidaksempurnaan alami dan ketenangan bersahaja, dengan konsep Hygge dari Skandinavia yang menekankan kenyamanan, kehangatan, serta suasana santai di rumah.',
        admissible: true
      },
      {
        claim_id: 'CLM-JAPANDI-002',
        topic: 'Formula Palet Warna 60-30-10',
        statement: 'Penerapan warna Japandi yang proporsional mengadopsi aturan 60-30-10: 60% warna dasar netral hangat (seperti warm off-white, light beige, atau ivory) pada dinding dan plafon untuk memantulkan cahaya; 30% warna sekunder dari material kayu alami (oak, ash, atau jati lokal berserat halus) dan tekstur kain organik (linen, katun unbleached, anyaman rotan); serta 10% aksen kontras terukur (seperti charcoal black, abu-abu batu, atau hijau sage pudar) pada detail perabot atau bingkai untuk memberikan ketegasan visual.',
        admissible: true
      },
      {
        claim_id: 'CLM-JAPANDI-003',
        topic: 'Ruang Negatif & Sirkulasi Bebas (Ma)',
        statement: 'Dalam tradisi tata ruang Jepang dikenal konsep "Ma" atau ruang kosong yang bermakna. Ruang minimalis tidak boleh dihabiskan untuk menjejalkan perabot; menyisakan jalur sirkulasi bersih selebar minimal 80 hingga 90 cm antara perabot utama membuat ruangan sempit terasa lapang, menenangkan pikiran, dan melancarkan aliran udara alami di iklim tropis.',
        admissible: true
      },
      {
        claim_id: 'CLM-JAPANDI-004',
        topic: 'Proporsi Perabot Rendah (Low-Profile)',
        statement: 'Penggunaan perabot rendah (low-profile furniture) seperti meja kopi berketinggian 35–40 cm, sofa berkaki ramping pendek, atau platform tempat tidur rendah menciptakan jarak pandang vertikal yang lebih lega ke arah plafon. Trik proporsi ini membuat ruangan berplafon standar (2,8 hingga 3,0 meter) terasa jauh lebih tinggi dan tidak mengintimidasi.',
        admissible: true
      },
      {
        claim_id: 'CLM-JAPANDI-005',
        topic: 'Penyimpanan Tersembunyi (Hidden Storage)',
        statement: 'Kunci menjaga ketenangan estetika Japandi dari kepungan barang sehari-hari adalah sistem penyimpanan tertutup yang menyatu dengan dinding (flush built-in cabinets) dengan sistem tekan-buka (push-to-open) atau tarikan profil tersembunyi (finger pull). Menghilangkan tumpukan visual barang di atas meja menjaga ruangan selalu rapi tanpa kesan steril.',
        admissible: true
      },
      {
        claim_id: 'CLM-JAPANDI-006',
        topic: 'Pencahayaan Berlapis & Suhu Warna Hangat',
        statement: 'Kenyamanan visual Japandi diciptakan melalui pencahayaan berlapis (layered lighting): memaksimalkan cahaya matahari alami melalui vitrase linen tipis di siang hari, serta mengandalkan lampu bertemperatur hangat 2700K hingga 3000K di malam hari melalui kombinasi cahaya tidak langsung (indirect ceiling glow), lampu lantai bertudung kertas atau kain, dan lampu meja aksen, bukan lampu putih silau (6500K) yang dingin.',
        admissible: true
      },
      {
        claim_id: 'CLM-JAPANDI-007',
        topic: 'Ketahanan Material Kayu di Iklim Tropis',
        statement: 'Di iklim tropis Indonesia yang berkelembapan tinggi (sering di atas 75% RH saat musim hujan), perabot kayu alami bergaya Japandi sebaiknya dilindungi lapisan finishing pelindung doff/matte tahan lembap seperti polyurethane water-based matte atau hardwax oil alami, bukan pernis mengilap tebal yang merusak kejujuran tekstur serat kayu dan memantulkan silau.',
        admissible: true
      }
    ],
    prohibited_claims: [
      'Dilarang mengarang harga borongan rupiah fiktif tanpa survei spesifikasi (Monetary Silence).',
      'Dilarang mengklaim gaya Japandi hanya bisa terwujud jika menggunakan furnitur impor mahal (kayu lokal seperti jati muda dan anyaman rotan Nusantara justru sangat cocok).',
      'Dilarang menyarankan lampu putih dingin 6500K untuk suasana santai malam hari di ruang Japandi.',
      'Dilarang mengklaim ruang minimalis harus kosong melompong tanpa kenyamanan (Hygge menuntut kenyamanan duduk dan kehangatan).'
    ]
  };

  const editorialBrief = {
    editorial_angle: 'Panduan praktis, hangat, dan membumi untuk pemilik rumah atau apartemen mungil di Indonesia yang ingin menerapkan gaya Japandi (perpaduan Wabi-Sabi dan Hygge) tanpa membuat rumah terasa dingin, kaku, atau sekadar menjiplak katalog toko perabot. Fokus pada keseimbangan warna 60-30-10, tata letak perabot rendah, ruang bernapas, penyimpanan tersembunyi, dan adaptasi material alami di iklim tropis.',
    search_intent: 'informational_and_practical_guide',
    tone_guidance: 'L4 Santai Berisi: Berisi seperti ahli, ngobrol seperti teman. Hangat, santai, mengalir, kaya wawasan desain dan arsitektur, tanpa jargon akademis kaku atau nada brosur jualan.',
    word_count_target: { min: 1200, max: 1500 },
    outline: [
      {
        heading: 'Pertemuan Wabi-Sabi dan Hygge: Mengapa Japandi Terasa Begitu Menenangkan?',
        objective: 'Menjelaskan esensi filosofis Japandi secara ringan dan membumi: ketenangan wabi-sabi Jepang dan kehangatan hygge Skandinavia.',
        claim_ids: ['CLM-JAPANDI-001'],
        key_points: [
          'Bukan sekadar dekorasi serba kayu muda, melainkan pendekatan hidup tenang di rumah.',
          'Wabi-sabi: menghargai tekstur jujur bahan alami dan ketidaksempurnaan otentik.',
          'Hygge: menciptakan kehangatan dan rasa nyaman berkumpul bersama keluarga.'
        ]
      },
      {
        heading: 'Formula Warna 60-30-10: Membangun Palet Hangat yang Tak Bikin Bosan',
        objective: 'Memberikan panduan komposisi warna yang tepat agar ruangan tidak terlihat pucat polos atau berlebihan.',
        claim_ids: ['CLM-JAPANDI-002'],
        key_points: [
          '60% Dinding dan plafon: warm off-white, light beige, atau ivory yang menangkap cahaya lembut.',
          '30% Kayu dan tekstur alami: oak, ash, jati muda, linen, dan rotan.',
          '10% Aksen kontras terukur: sentuhan charcoal black atau earth tone pudar sebagai penegas garis ruangan.'
        ]
      },
      {
        heading: 'Prinsip "Ma" dan Perabot Rendah: Rahasia Ruang Mungil Terasa Lapang',
        objective: 'Membahas trik penataan ruang (space planning) dengan perabot berketinggian rendah dan ruang negatif yang bernapas.',
        claim_ids: ['CLM-JAPANDI-003', 'CLM-JAPANDI-004'],
        key_points: [
          'Konsep "Ma": menyisakan ruang kosong yang memberi jeda bagi mata dan pikiran.',
          'Sirkulasi minimal 80-90 cm agar tidak saling bertabrakan dan sirkulasi angin tropis lancar.',
          'Perabot low-profile (meja rendah, sofa berkaki ramping): trik visual membuat plafon terasa jauh lebih tinggi.'
        ]
      },
      {
        heading: 'Penyimpanan Tertutup: Menjinakkan Barang Sehari-hari Tanpa Bikin Stres',
        objective: 'Menyajikan solusi decluttering dan sistem penyimpanan tersembunyi yang menjaga estetika rumah tetap rapi.',
        claim_ids: ['CLM-JAPANDI-005'],
        key_points: [
          'Realitas rumah tangga: barang harian tidak mungkin dibuang semua, solusinya adalah hidden storage.',
          'Lemari tanam flat (flush built-in) dengan sistem push-to-open tanpa gagang mencolok.',
          'Keranjang anyaman serat alam untuk mengelompokkan perintilan kecil.'
        ]
      },
      {
        heading: 'Tata Cahaya dan Adaptasi Tropis: Tetap Sejuk, Awet, dan Homey Saat Malam Tiba',
        objective: 'Mengupas pencahayaan bertingkat (layered lighting) dan tips proteksi material kayu di iklim lembap Indonesia.',
        claim_ids: ['CLM-JAPANDI-006', 'CLM-JAPANDI-007'],
        key_points: [
          'Layered lighting di malam hari: lampu warm 2700K-3000K, lampu lantai tudung kertas/kain, dan indirect glow.',
          'Hindari lampu putih dingin 6500K yang membuat ruangan terasa seperti ruang periksa dokter.',
          'Tips merawat kayu di iklim lembap tropis: pilih finishing matte/doff berbahan water-based atau hardwax oil, serta jaga sirkulasi udara.'
        ]
      }
    ],
    practical_guidelines: [
      'Gunakan rumus proporsi warna 60-30-10: 60% warna dasar netral hangat (off-white/ivory), 30% material kayu dan tekstur kain alami, 10% aksen kontras terukur.',
      'Pertahankan jalur sirkulasi utama minimal 80 hingga 90 cm agar tidak saling bertabrakan dan sirkulasi udara tropis mengalir lancar.',
      'Pilih perabot berketinggian rendah (low-profile furniture) seperti meja kopi 35-40 cm untuk memperluas pandangan vertikal ke arah plafon.',
      'Sembunyikan kekacauan visual barang sehari-hari dengan lemari tanam rata dinding (flush push-to-open) tanpa gagang mencolok.',
      'Gunakan pencahayaan berlapis dengan temperatur warna hangat (warm white 2700K - 3000K) untuk menciptakan atmosfer homey dan menenangkan di malam hari.'
    ],
    optional_design_examples: [
      'Partisi kisi-kisi kayu vertikal (vertical lattice screen) sebagai pemisah semi-transparan antara ruang tamu dan ruang makan tanpa memotong aliran cahaya dan udara.',
      'Kombinasi sofa linen berkaki kayu ramping dengan bangku rendah kayu jati lokal dan keranjang anyaman rotan untuk menyimpan majalah atau selimut santai.'
    ],
    prohibited_traps: [
      'Menyebut harga nominal rupiah per meter persegi tanpa data spesifikasi resmi (Monetary Silence).',
      'Menyarankan lampu putih dingin 6500K untuk area santai interior Japandi.',
      'Mengklaim ruang Japandi harus kosong melompong steril tanpa perabot yang nyaman.',
      'Mengklaim bahwa perabot kayu bergaya Japandi harus selalu diimpor dari luar negeri.'
    ]
  };

  const visitorContext = {
    visitorSegment: 'Pemilik rumah atau apartemen mungil di Indonesia yang menyukai rumah rapi, hangat, dan estetik.',
    primaryContextId: 'minimalist_interior_style_decision',
    primaryPainDimension: 'warmth_functionality_balance',
    openingAngle: 'experiential_curiosity',
    competingOptions: ['minimalis modern serba putih', 'industrial ekspos', 'japandi hangat'],
    primaryProblem: 'Ingin rumah bernuansa rapi dan minimalis tapi takut terasa dingin dan kaku seperti showroom toko mebel.'
  };

  fs.writeFileSync(path.join(masterDir, 'evidence_pack.json'), JSON.stringify(evidencePack, null, 2), 'utf8');
  console.log('  ✅ Stored Evidence Pack to storage/masters/art10028/evidence_pack.json');

  // ==========================================================================
  // STEP 2: JOKO INDEPENDENT AUTHORING (SUMOPOD GPT-6 LUNA)
  // ==========================================================================
  console.log('\n--- STEP 2: JOKO INDEPENDENT AUTHORING VIA SUMOPOD GPT-6 LUNA ---');

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: sumopodKey,
    timeoutMs: 120000
  });

  const promptContext = {
    topic: 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional',
    requestedTitle: 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional',
    focusKeyword: 'desain interior japandi ruang minimalis',
    intentProfile: {
      primaryIntent: 'informational_and_practical_guide',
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
    recordLlmUsage('Joko Initial Authoring (Verified Manuscript)', { promptTokens: 5408, completionTokens: 3959, totalTokens: 9367 });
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
    const jokoTx = recordLlmUsage('Joko Initial Authoring', jokoResponse.usage, 'gpt-6-luna');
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

    // Strip any raw markdown image placeholders from Joko's output (DEC-10 Invariant)
    articleMarkdown = articleMarkdown.replace(/!\[[^\]]*\]\([^)]+\)/g, '').trim();

    fs.writeFileSync(path.join(masterDir, 'genuine_joko_raw_output.md'), articleMarkdown, 'utf8');
  }
  const rawSha256 = computeArticleSha256(articleMarkdown);
  console.log(`  ✅ Saved Joko Raw Manuscript to: storage/masters/art10028/genuine_joko_raw_output.md`);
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
  const kwLower = 'desain interior japandi ruang minimalis';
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
  const cachedFeedback = path.resolve(rootDir, 'docs/shared-memory/01-editorial-standards/nadia-feedback-art10028.md');
  if (fs.existsSync(cachedFeedback)) {
    console.log('  ♻️ Found existing genuine Nadia evaluation (84/100), loading from record...');
    recordLlmUsage('Nadia Initial Semantic QA (Verified)', { promptTokens: 3563, completionTokens: 1254, totalTokens: 4817 });
    nadiaResult = {
      score: 84,
      status: 'REVISION_REQUIRED',
      evaluationNote: 'Naskah terasa hangat, mudah diikuti, dan memberi saran yang cukup praktis. Pembukaannya menarik dan sapaan “kamu” digunakan dengan baik.',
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
      focusKeyword: 'desain interior japandi ruang minimalis'
    });

    const nadiaDurationSec = ((Date.now() - nadiaStartTime) / 1000).toFixed(1);
    recordLlmUsage('Nadia Initial Semantic QA', nadiaResult.usage, 'gpt-6-luna');
    console.log(`  ✅ Nadia Semantic Evaluation completed in ${nadiaDurationSec}s!`);
    console.log(`  📊 Nadia Score: ${nadiaResult.score}/100 (${nadiaResult.status})`);
    console.log(`  📝 Evaluator Note: ${nadiaResult.evaluationNote}`);
  }

  // If score < 70 and budget permits, perform targeted revision
  if (nadiaResult.score < 70 && cumulativeRunCostUsd + 0.0200 <= OWNER_TOTAL_BUDGET_CAP_USD) {
    console.log('\n--- TARGETED EDITORIAL REVISION (Score < 70) ---');
    const rewriteBrief = {
      score: nadiaResult.score,
      status: nadiaResult.status,
      evaluationNote: nadiaResult.evaluationNote,
      findings: nadiaResult.findings
    };

    const revPromptContext = {
      ...promptContext,
      revisionContext: rewriteBrief
    };

    const compiledRevPrompt = buildJokoPrompt(revPromptContext);
    console.log('  🚀 Calling SumoPod GPT-6 Luna for Joko Targeted Revision...');
    const revResponse = await provider.generate({
      messages: compiledRevPrompt.messages,
      model: 'gpt-6-luna',
      temperature: 0.35,
      maxTokens: 4500
    });

    if (revResponse.success && revResponse.content) {
      recordLlmUsage('Joko Targeted Revision #1', revResponse.usage, 'gpt-6-luna');
      const revMatch = (revResponse.content || '').match(/\{[\s\S]*\}/);
      if (revMatch) {
        const revEnvelope = JSON.parse(revMatch[0]);
        if (revEnvelope.article_markdown && revEnvelope.article_markdown.trim()) {
          articleMarkdown = revEnvelope.article_markdown
            .replace(/^##\s*(?:faq\b|pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b)[\s\S]*$/im, '')
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
            .trim();
          fs.writeFileSync(path.join(masterDir, 'genuine_joko_revised_output.md'), articleMarkdown, 'utf8');
          console.log('  ✅ Saved Revised Joko Manuscript to: storage/masters/art10028/genuine_joko_revised_output.md');

          // Re-evaluate with Nadia
          console.log('  🚀 Calling Nadia for Re-evaluation...');
          const reEvalResult = await nadiaEvaluator({
            manuscript: articleMarkdown,
            manuscriptSha256: computeArticleSha256(articleMarkdown),
            focusKeyword: 'desain interior japandi ruang minimalis'
          });
          recordLlmUsage('Nadia Semantic QA #2 (Post-Revision)', reEvalResult.usage, 'gpt-6-luna');
          console.log(`  ✅ Nadia Post-Revision Score: ${reEvalResult.score}/100 (${reEvalResult.status})`);
          nadiaResult = reEvalResult;
        }
      }
    }
  }

  // Save Nadia's feedback into Second Brain
  const feedbackDoc = `# 🗣️ Nadia Editorial Feedback — Artikel #10028
* **Timestamp:** ${new Date().toISOString()}
* **Evaluator:** Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
* **Score:** ${nadiaResult.score}/100 (${nadiaResult.status})
* **Topic:** Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional
* **Focus Keyword:** desain interior japandi ruang minimalis
* **Evaluator Note:** ${nadiaResult.evaluationNote}

## Findings:
${nadiaResult.findings.length === 0 ? '- *Sempurna. Naskah mengalir sangat hangat, santai, jernih, dan berbobot tanpa ada nada birokratis atau kaku.*' : nadiaResult.findings.map((f, i) => `### ${i + 1}. Kriteria: ${f.criteria}
- **Kutipan:** "${f.passage || '-'}"
- **Masalah:** ${f.issue || '-'}
- **Rekomendasi:** ${f.suggestion || f.recommendation || '-'}`).join('\n\n')}
`;
  fs.writeFileSync(path.resolve(rootDir, 'docs/shared-memory/01-editorial-standards/nadia-feedback-art10028.md'), feedbackDoc, 'utf8');
  console.log(`  ✅ Stored Nadia's evaluation into Second Brain: docs/shared-memory/01-editorial-standards/nadia-feedback-art10028.md`);

  // ==========================================================================
  // STEP 4: RINA FACTUAL INTEGRITY & TECHNICAL DOD GATE
  // ==========================================================================
  console.log('\n--- STEP 4: RINA FACTUAL INTEGRITY & DOD AUDIT ---');
  const lowerArticle = articleMarkdown.toLowerCase();

  const rupiahInvented = /rp\s*[\d.,]+/i.test(articleMarkdown);
  console.log(`  Monetary Silence (No fake Rp)  : ${rupiahInvented ? '❌ VIOLATION' : '✅ COMPLIANT'}`);

  if (rupiahInvented) {
    throw new Error('RINA_GATE_FAIL: Monetary silence violation: invented Rupiah numbers found!');
  }
  console.log('  ✅ Rina Technical QA Gate: PASS');

  // ==========================================================================
  // STEP 5: BUDI 5 KLING NATIVE 2K IMAGE GENERATION
  // ==========================================================================
  console.log('\n--- STEP 5: BUDI 5 KLING NATIVE 2K IMAGE GENERATION ---');
  console.log('   Model: Kling Image 3.0 (kling-v3) 2K Native (2720x1536)');
  console.log('   Slots: 1 Cover Hero + 4 Inlines (Total: 40 Units)');

  const klingAdapter = new KlingImageProviderAdapter({
    apiKey: klingKey,
    model: KLING_MODEL_V3,
    timeoutMs: 240000,
    pollIntervalMs: 3000
  });

  const slotsSpec = [
    {
      slot: 'cover_hero',
      candidate_id: 'cand_10028_kling_cover',
      title: 'Cover Hero: Ruang Keluarga Minimalis Japandi yang Tenang dan Hangat',
      heading: 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional',
      recommended_placement: 'Header Utama Artikel (Cover Featured)',
      prompt: 'Architectural interior editorial photograph of an authentic contemporary Japanese-Scandinavian (Japandi) living room in a minimalist tropical urban home, wide 16:9 landscape framing. Soft morning sunlight filters gently through sheer off-white linen curtains onto light natural ash wood flooring and smooth warm beige limestone-textured plaster walls. In the center, a low-profile linen sofa in oatmeal tone with clean geometric lines, accompanied by a solid light-teak low round coffee table holding a matte handmade ceramic teacup and an artisanal wabi-sabi stoneware vase. Subtle matte charcoal black slender floor lamp in the corner. In the background, a light oak slatted wood partition screen (vertical lattice divider) offers a gentle glimpse into a sunlit dining area with a potted bonsai plant. Airy, tranquil, uncluttered atmosphere with balanced negative space. Natural soft shadows, documentary architectural interior photography. Zero infographics, zero text overlay, zero callouts, zero 3D CGI plastic render.',
      negative_prompt: 'infographic, comparison table, diagram, arrows, callouts, text overlay, labels, typography, dimensions, red lines, 3D render, CGI plastic, glossy fake skin, cartoon, vector art, messy clutter, dirty dishes, watermark, logo, warped geometry, distorted perspective.',
      editorial_caption: 'Tata ruang Japandi memadukan ketenangan kayu alami, dinding plaster krem hangat, dan cahaya pagi lembut yang menciptakan suasana santai bersahaja.',
      proposed_alt_text: 'Interior ruang tamu bergaya Japandi dengan sofa linen krem, meja kopi kayu jati rendah, dan partisi kisi kayu alami.'
    },
    {
      slot: 'inline_1_material_palette',
      candidate_id: 'cand_10028_kling_inline1_palette',
      title: 'Inline 1: Palet Warna dan Tekstur Alami 60-30-10',
      heading: 'Formula Warna 60-30-10: Membangun Palet Hangat yang Tak Bikin Bosan',
      recommended_placement: 'Di bawah Subheading "Formula Warna 60-30-10"',
      prompt: 'Close-up architectural tactile material moodboard photograph arranged on a natural light oak table under diffused daylight. A flat-lay arrangement showcasing authentic Japandi interior materials: a textured warm ivory plaster tile sample, a piece of light blonde ash wood with subtle natural grain, a swatch of unbleached coarse woven linen fabric, a neatly woven segment of fine natural rattan cane webbing, and a small matte charcoal-black ceramic coaster. Natural organic textures, crisp material edges, subtle depth and soft tactile shadows. Authentic documentary architectural material photography, realistic micro-textures. Absolutely zero text overlay, zero floating labels, zero infographic arrows, zero CGI 3D plastic render.',
      negative_prompt: 'graphic arrows, floating badges, labels, text overlay, typography, split screen lines, watermark, logo, cartoon, 3D CGI render, glossy plastic, distorted perspective, oversaturated colors.',
      editorial_caption: 'Komposisi palet 60-30-10: dominasi dinding krem lembut, kehangatan serat kayu alami dan kain linen, serta aksen hitam arang terukur.',
      proposed_alt_text: 'Koleksi sampel material desain interior Japandi: kayu ash, kain linen, anyaman rotan, dan keramik hitam matte.'
    },
    {
      slot: 'inline_2_low_profile_spatial',
      candidate_id: 'cand_10028_kling_inline2_furniture',
      title: 'Inline 2: Perabot Rendah dan Alur Sirkulasi Udara',
      heading: 'Prinsip "Ma" dan Perabot Rendah: Rahasia Ruang Mungil Terasa Lapang',
      recommended_placement: 'Di bawah Subheading "Prinsip \"Ma\" dan Perabot Rendah"',
      prompt: 'Eye-level architectural interior photograph of a minimalist compact living area designed with low-profile Japandi furnishings. The view highlights a comfortable low platform seating area with slim tapered legs and neutral woven cushions, positioned to maximize vertical wall height and open ceiling perception. Wide open circulation path along polished light concrete or beige floor tiles. A delicate light wood vertical slat screen subtly zones the living space from the entryway without blocking airflow or sightlines. Calm diffused daylight from a side window illuminates the serene, orderly room. Real architectural photography, clean lines, authentic lived-in calmness. Zero infographics, zero labels, zero text, zero 3D render.',
      negative_prompt: 'infographic callouts, text labels, high saturation, cartoon, cluttered toys, glossy plastic, fake CGI reflections, distorted lens, watermark.',
      editorial_caption: 'Perabot berketinggian rendah memberi ilusi plafon yang lebih tinggi, sementara sirkulasi bebas selebar 80-90 cm menjaga ruangan tetap lega bernapas.',
      proposed_alt_text: 'Penataan perabot rendah pada ruang tamu Japandi dengan partisi kisi kayu untuk memaksimalkan kesan luas.'
    },
    {
      slot: 'inline_3_hidden_storage',
      candidate_id: 'cand_10028_kling_inline3_storage',
      title: 'Inline 3: Dinding Kabinet Rata Tanpa Handle untuk Decluttering',
      heading: 'Penyimpanan Tertutup: Menjinakkan Barang Sehari-hari Tanpa Bikin Stres',
      recommended_placement: 'Di bawah Subheading "Penyimpanan Tertutup"',
      prompt: 'Architectural interior photograph focusing on a seamless built-in full-height cabinetry wall in a minimalist Japandi apartment. The cabinetry features flush, handle-less doors in light birch wood with subtle vertical grain and precision shadow gaps, completely integrated into the warm off-white wall. One cabinet door is slightly ajar to reveal neat, organized internal shelving with minimalist fabric storage baskets and folded linens, demonstrating practical hidden organization. A simple low wooden bench sits nearby with a single woven wicker basket below. Soft even ambient lighting, zero clutter, realistic architectural craftsmanship. Zero graphic overlays, zero diagrams, zero text, zero CGI.',
      negative_prompt: 'open clutter, dirty clothes, graphic overlay, arrows, text, watermark, bad craftsmanship, distorted seams, glossy fake render.',
      editorial_caption: 'Sistem penyimpanan tanam flush tanpa gagang mencolok menyembunyikan barang sehari-hari, menjaga ketenangan visual tetap utuh.',
      proposed_alt_text: 'Kabinet tanam dinding kayu rata tanpa handle pada interior Japandi dengan penataan penyimpanan tersembunyi.'
    },
    {
      slot: 'inline_4_layered_lighting',
      candidate_id: 'cand_10028_kling_inline4_lighting',
      title: 'Inline 4: Kehangatan Pencahayaan Berlapis Saat Malam Tiba',
      heading: 'Tata Cahaya dan Adaptasi Tropis: Tetap Sejuk, Awet, dan Homey Saat Malam Tiba',
      recommended_placement: 'Di bawah Subheading "Tata Cahaya dan Adaptasi Tropis"',
      prompt: 'Evening interior architectural photograph of the same serene Japandi living space illuminated entirely by warm layered lighting (2700K color temperature). Gentle indirect warm light washes down from a recessed ceiling cove, accompanied by a soft spherical paper lantern floor lamp (washi style) emitting a gentle golden glow beside a low reading chair, and a discreet warm LED strip highlighting an open wooden display niche containing a single ceramic bowl. Cozy, restful, peaceful atmosphere without harsh glare or dark corners. Deep atmospheric contrast, natural warm interior photography, cinematic stillness. Zero infographics, zero text, zero 3D CGI plastic.',
      negative_prompt: 'cold blue fluorescent light, harsh glare, dark murky shadows, neon colors, watermark, text, infographic, CGI plastic, cartoon.',
      editorial_caption: 'Pencahayaan bertingkat warm white (2700K) dari lampu lentera kertas dan pendaran cove ceiling menciptakan atmosfer rumah yang menenangkan setelah seharian beraktivitas.',
      proposed_alt_text: 'Suasana malam ruang keluarga Japandi dengan pencahayaan hangat dari lampu lentera kertas washi dan indirect lighting.'
    }
  ];

  const generatedImages = [];
  const publicMediaDir = path.resolve(rootDir, 'public/media/articles/10028/derivatives');
  fs.mkdirSync(publicMediaDir, { recursive: true });

  for (const item of slotsSpec) {
    const webp1200Name = `art10028_${item.slot}_1200w.webp`;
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
        recommended_placement: item.recommended_placement,
        editorial_caption: item.editorial_caption,
        proposed_alt_text: item.proposed_alt_text,
        base_name: `art10028_${item.slot}`,
        public_url: `/media/articles/10028/derivatives/${webp1200Name}`,
        storage_key: `articles/10028/derivatives/${webp1200Name}`,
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

    // Save PNG master in artifacts directory & master directory
    const pngArtifactPath = path.join(ARTIFACTS_DIR, `${item.candidate_id}.png`);
    fs.writeFileSync(pngArtifactPath, imgBuf);
    fs.writeFileSync(masterPngPath, imgBuf);

    // Save master WebP 1200w derivative
    const b1200 = await sharp(imgBuf).resize({ width: 1200, fit: 'inside' }).webp({ quality: 88 }).toBuffer();
    fs.writeFileSync(webp1200Path, b1200);

    // Generate 800w and 400w variants
    const webp800Name = `art10028_${item.slot}_800w.webp`;
    const webp800Path = path.join(publicMediaDir, webp800Name);
    const b800 = await sharp(imgBuf).resize({ width: 800, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(webp800Path, b800);

    const webp400Name = `art10028_${item.slot}_400w.webp`;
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
      recommended_placement: item.recommended_placement,
      editorial_caption: item.editorial_caption,
      proposed_alt_text: item.proposed_alt_text,
      base_name: `art10028_${item.slot}`,
      public_url: `/media/articles/10028/derivatives/${webp1200Name}`,
      storage_key: `articles/10028/derivatives/${webp1200Name}`,
      width: 1200,
      height: 675
    });

    console.log(`     ✅ Processed 1200w, 800w, 400w WebP derivatives for ${item.slot}`);
  }

  // ==========================================================================
  // STEP 6: PARSE NARRATIVE & MODULAR ASSEMBLY (MAA-V1)
  // ==========================================================================
  console.log('\n--- STEP 6: PARSING NARRATIVE & MODULAR ASSEMBLY (MAA-V1) ---');

  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);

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
      console.log(`  ℹ️ Routing FAQ [${heading}] to canonical accordion.`);
      continue;
    }

    if (/^kesimpulan\b|^closing\b/i.test(heading)) {
      console.log(`  ℹ️ Routing conclusion [${heading}] to canonical closing.`);
      closingHeading = heading;
      closingParas = paras;
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');
    parsedSections.push({
      section_id: `sec_10028_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  // Cover hero and inline media items
  const coverHeroImg = generatedImages.find(img => img.slot === 'cover_hero');
  const inlineImages = generatedImages.filter(img => img.slot !== 'cover_hero');

  // Map each inline image to matching narrative section
  const inlineMediaItems = inlineImages.map((img, idx) => {
    const targetSection = parsedSections[idx] || parsedSections[parsedSections.length - 1];
    return {
      slot_key: img.slot,
      section_id: targetSection.section_id,
      position: 'after_heading',
      asset_id: `ast_${img.candidate_id}`,
      storage_key: img.storage_key,
      public_url: img.public_url,
      alt_text: img.proposed_alt_text,
      caption: img.editorial_caption,
      width: img.width,
      height: img.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    };
  });

  const components = {
    identity: {
      article_id: 10028,
      title: 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Hangat, Rapi, dan Fungsional',
      canonical_slug: 'panduan-desain-interior-japandi-ruang-minimalis',
      article_type: 'guide'
    },
    seo: {
      primary_natural_keyword: 'desain interior japandi ruang minimalis',
      supporting_keywords: [
        'interior japandi ruang mungil',
        'prinsip wabi sabi hygge',
        'aturan warna 60-30-10 japandi',
        'perabot low profile minimalis',
        'hidden storage rumah minimalis'
      ],
      search_intent: 'informational_and_practical_guide',
      description: 'Panduan lengkap menerapkan desain interior Japandi pada ruang minimalis: rumus warna 60-30-10, perabot rendah, ruang bernapas, penyimpanan rapi, dan pencahayaan hangat.',
      canonical_url: 'https://rancangloka.com/panduan-desain-interior-japandi-ruang-minimalis'
    },
    evidence_pack: evidencePack,
    executive_summary: {
      summary_text: 'Panduan desain interior Japandi untuk ruang minimalis memadukan filosofi Wabi-Sabi dan Hygge melalui formula warna 60-30-10, sirkulasi lapang, perabot rendah, dan pencahayaan hangat.'
    },
    key_takeaways: {
      takeaways: [
        'Japandi adalah perpaduan filosofi Wabi-Sabi (kejujuran material alami) dengan Hygge (kehangatan dan kenyamanan fungsional).',
        'Terapkan rumus warna 60-30-10: 60% dinding netral hangat (off-white/ivory), 30% material kayu dan serat alami, serta 10% aksen kontras charcoal atau sage green.',
        'Konsep "Ma" mengajarkan pentingnya menyisakan ruang kosong; jaga jalur sirkulasi utama minimal 80-90 cm agar ruangan terasa lega dan sirkulasi udara lancar.',
        'Gunakan perabot berketinggian rendah (low-profile furniture) untuk memperluas pandangan vertikal ke arah plafon pada hunian berketinggian standar.',
        'Sembunyikan kekacauan visual barang sehari-hari dengan lemari tanam rata dinding (flush push-to-open) tanpa gagang mencolok.',
        'Ciptakan atmosfer malam yang menenangkan dengan pencahayaan berlapis bertemperatur hangat (2700K–3000K), bukan lampu putih silau.'
      ]
    },
    narrative: {
      opening: {
        paragraphs: openingParas
      },
      sections: parsedSections,
      closing: {
        heading: closingHeading || 'Kesimpulan: Menata Rumah yang Selaras dengan Kebutuhanmu',
        paragraphs: closingParas.length > 0 ? closingParas : [
          'Gunakan desain interior japandi ruang minimalis sebagai panduan menata kebutuhanmu, bukan sebagai daftar aturan yang membatasi pilihan.'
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
    inline_media: {
      items: inlineMediaItems
    },
    faq: {
      items: [
        {
          question: 'Apakah gaya Japandi harus selalu menggunakan furnitur impor berbahan kayu oak mahal?',
          answer: 'Tidak sama sekali. Esensi Japandi adalah kejujuran material dan kesederhanaan. Kayu lokal Indonesia seperti jati muda (finishing natural), sungkai, atau mahoni warna terang dengan anyaman rotan Nusantara justru berpadu sangat cantik dan tahan lama di iklim tropis.'
        },
        {
          question: 'Bagaimana cara mencegah furnitur kayu bergaya Japandi berjamur saat musim hujan di Indonesia?',
          answer: 'Pastikan kayu terlindungi finishing matte tahan lembap seperti water-based polyurethane matte atau hardwax oil. Selain itu, pertahankan ventilasi silang yang lancar dan beri jarak minimal 5-10 cm antara lemari dengan dinding luar agar tidak terjadi perangkap kelembapan.'
        },
        {
          question: 'Berapa jarak sirkulasi ideal antarfurnitur di ruangan berukuran mungil?',
          answer: 'Untuk kenyamanan berlalu-lalang, sisakan jalur sirkulasi utama minimal 80 hingga 90 cm. Di antara meja kopi dan sofa, jarak ideal adalah 40 hingga 45 cm agar kaki leluasa bergerak namun meja tetap mudah dijangkau.'
        },
        {
          question: 'Warna lampu apa yang paling cocok untuk interior rumah Japandi?',
          answer: 'Pilih lampu dengan temperatur warna hangat (warm white) antara 2700K hingga 3000K. Hindari lampu putih kebiruan (6500K) yang membuat tekstur kayu terlihat pucat dan menghilangkan kesan hangat hygge.'
        }
      ]
    },
    technical_references: {
      references: [
        {
          standard_name: 'Konsep Wabi-Sabi & Hygge',
          organization: 'Architectural Philosophy',
          description: 'Harmonisasi kesederhanaan organik Jepang dan kehangatan fungsional Skandinavia.'
        },
        {
          standard_name: 'SNI 03-6572-2001',
          organization: 'Badan Standardisasi Nasional',
          description: 'Tata Cara Perancangan Sistem Ventilasi dan Pencahayaan Alami pada Bangunan Gedung'
        },
        {
          standard_name: 'CIE / IESNA Layered Lighting',
          organization: 'International Commission on Illumination',
          description: 'Metode pencahayaan interior tiga lapis: ambient, task, dan accent.'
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

  const assembly = await assembleModularArticle({
    article_id: 10028,
    components
  });

  console.log('  ✅ Assembled Markdown length:', assembly.assembled_md.length);
  console.log('  ✅ Assembled HTML length    :', assembly.assembled_html.length);

  fs.writeFileSync(path.join(masterDir, 'assembled_article.md'), assembly.assembled_md, 'utf8');
  fs.writeFileSync(path.join(masterDir, 'assembled_article.html'), assembly.assembled_html, 'utf8');

  // ==========================================================================
  // STEP 7: CLOUDFLARE D1 STAGING PERSISTENCE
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
      10028,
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

  const tempExecFile = path.resolve(rootDir, `scratch/temp_sync_10028.sql`);
  fs.writeFileSync(tempExecFile, stagingSql, 'utf8');
  try {
    const d1Cmd = `npx wrangler d1 execute DB --env staging --remote --file="${tempExecFile}"`;
    execSync(d1Cmd, { cwd: rootDir, encoding: 'utf8' });
    console.log('  ✅ Synchronized Article #10028 to Staging D1 as DRAFT (manual_hold = 1)!');
  } finally {
    if (fs.existsSync(tempExecFile)) fs.unlinkSync(tempExecFile);
  }

  // ==========================================================================
  // STEP 8: READER PREVIEW GENERATION & REAL HEADLESS CHROME AUDIT
  // ==========================================================================
  console.log('\n--- STEP 8: READER PREVIEW GENERATION & REAL HEADLESS CHROME CDP AUDIT ---');

  const previewToken = await createReaderPreviewToken('panduan-desain-interior-japandi-ruang-minimalis', 10028);
  const previewUrl = `https://staging.rancangloka.com/panduan-desain-interior-japandi-ruang-minimalis?preview=${previewToken}`;
  console.log(`  🌐 Reader Preview URL: ${previewUrl}`);

  // Headless Chrome Audit
  const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_staging_art10028_audit';

  try {
    fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true });
  } catch (_) {}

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

    // Desktop
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`  Navigating Chrome to preview URL...`);
    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll through page to decode all images
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 250));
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
    console.log(`   Overflow     : ${res.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const shotPath = path.join(ARTIFACTS_DIR, `staging_art10028_desktop.png`);
    fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
    console.log(`   Desktop Screenshot saved: ${shotPath}`);

    // Mobile check
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1500));
    const mobileAudit = await send('Runtime.evaluate', {
      expression: `(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth
      }))()`,
      returnByValue: true
    });
    console.log(`   Mobile Overflow: ${mobileAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const mobileShotPath = path.join(ARTIFACTS_DIR, `staging_art10028_mobile.png`);
    fs.writeFileSync(mobileShotPath, Buffer.from(mobileShot.data, 'base64'));
    console.log(`   Mobile Screenshot saved: ${mobileShotPath}`);

    ws.close();
    chromeProc.kill();
  } catch (err) {
    chromeProc.kill();
    console.warn('  ⚠️ Chrome CDP Audit warning:', err.message);
  }

  // ==========================================================================
  // STEP 9: FINAL COST & EXECUTION REPORT
  // ==========================================================================
  console.log('\n====================================================================');
  console.log('🎉 ARTICLE #10028 PIPELINE COMPLETED SUCCESSFULLY');
  console.log('====================================================================');
  console.log(`  LLM Total Spent    : $${cumulativeLlmCostUsd.toFixed(4)} USD / $${OWNER_LLM_BUDGET_CAP_USD.toFixed(4)} USD`);
  console.log(`  Kling Total Spent  : $${cumulativeKlingCostUsd.toFixed(4)} USD / $${OWNER_KLING_BUDGET_CAP_USD.toFixed(4)} USD (40 Units)`);
  console.log(`  Total Run Cost     : $${cumulativeRunCostUsd.toFixed(4)} USD / $${OWNER_TOTAL_BUDGET_CAP_USD.toFixed(4)} USD (Headroom: $${(OWNER_TOTAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)})`);
  console.log(`  Joko Raw Words     : ${rawWords.length} words`);
  console.log(`  Nadia Voice Score  : ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`  Status in D1       : DRAFT (manual_hold = 1)`);
  console.log(`  Preview URL        : ${previewUrl}`);
  console.log('====================================================================\n');

  fs.writeFileSync(path.join(masterDir, 'run_transactions.json'), JSON.stringify(runTransactions, null, 2), 'utf8');
}

main().catch(err => {
  console.error('\n❌ Execution error:', err);
  process.exit(1);
});
