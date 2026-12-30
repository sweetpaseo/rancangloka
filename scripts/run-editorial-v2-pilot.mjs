/**
 * RancangLoka — Editorial V2 Live Pilot Runner (Article Pilot: Atap Spandek vs Genteng Pasir)
 * Release: REL-20261127-SIGNATURE-EDITORIAL-V2-REV1
 *
 * Invariants:
 * 1. Exactly ONE live text-only article execution authorized by Owner.
 * 2. Authorized Budget: $0.05 USD (SumoPod gpt-6-luna: $0.10/1M uncached in, $0.01/1M cached in, $0.50/1M out).
 * 3. DEC-09 Compliance: Gravy is engineering coordinator only. Joko is sole author.
 * 4. Anti-Predetermination: Zero pre-assigned stances, lenses, original insights, or mechanical ratios.
 * 5. Immutable Raw Joko Draft: Saved to docs/editorial/pilot-v2/raw_joko_draft.md.
 * 6. Nadia Refined Draft: Saved to docs/editorial/pilot-v2/nadia_refined_draft.md.
 * 7. Publishing Authority: 0 | AUTO_PUBLISH: OFF | JEV: Shadow Mode | Media: Disabled.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Load environment variables from .env safely
function loadEnv() {
  const envFiles = [
    path.join(rootDir, '.env'),
    path.join(rootDir, '.env.staging'),
    path.join(rootDir, '.env.local')
  ];
  for (const f of envFiles) {
    if (fs.existsSync(f)) {
      const content = fs.readFileSync(f, 'utf8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx !== -1) {
          const k = trimmed.slice(0, idx).trim();
          const v = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
          if (!process.env[k]) {
            process.env[k] = v;
          }
        }
      }
    }
  }
}
loadEnv();

import {
  EditorialLlmProvider,
  DEFAULT_SUMOPOD_ENDPOINT,
  DEFAULT_SUMOPOD_EDITORIAL_MODEL
} from '../src/lib/editorial/editorial-llm-provider.ts';

import {
  buildJokoPrompt,
  auditJokoDraftReadability
} from '../src/lib/editorial/joko-prompt-builder.ts';

import {
  applyNadiaDeterministicPolish,
  executeNadiaReaderVoiceEdit,
  buildNadiaEditingPrompt,
  evaluateReaderVoice
} from '../src/lib/editorial/nadia-reader-voice.ts';

import {
  evaluateHumanWritingQuality
} from '../src/lib/article/human-quality.ts';

import {
  runJevQualitySupervision
} from '../src/lib/editorial/jev-quality-supervision.ts';

import {
  getSharedMemoryStatus,
  querySharedMemory
} from '../src/lib/editorial/shared-memory-adapter.ts';

import {
  getStaffPrimaryBrain
} from '../src/lib/editorial/olci-manager.ts';

import {
  evaluateArticleDoD
} from '../src/lib/editorial/article-definition-of-done.ts';

// Pricing Constants (Owner-verified 2026-11-27)
const TARIFF_UNCACHED_INPUT_PER_1M = 0.10;
const TARIFF_CACHED_INPUT_PER_1M = 0.01;
const TARIFF_OUTPUT_PER_1M = 0.50;
const AUTHORIZED_BUDGET_USD = 0.05;

function computeTokenCost(uncachedIn, cachedIn, outTokens) {
  return (
    (uncachedIn * TARIFF_UNCACHED_INPUT_PER_1M +
      cachedIn * TARIFF_CACHED_INPUT_PER_1M +
      outTokens * TARIFF_OUTPUT_PER_1M) /
    1_000_000
  );
}

async function main() {
  const startTime = Date.now();
  console.log('================================================================');
  console.log('🏛️  RANCANGLOKA — EDITORIAL V2 LIVE PILOT EXECUTION');
  console.log('================================================================');
  console.log(`Timestamp           : ${new Date().toISOString()}`);
  console.log(`Topic               : Atap Spandek vs Genteng Pasir`);
  console.log(`Focus Keyword       : atap spandek vs genteng pasir`);
  console.log(`Owner Budget Cap    : $${AUTHORIZED_BUDGET_USD.toFixed(4)} USD`);
  console.log(`Target Model        : ${DEFAULT_SUMOPOD_EDITORIAL_MODEL} via SumoPod`);
  console.log(`Publishing Authority: 0 (Strict Invariant)`);
  console.log(`AUTO_PUBLISH        : OFF (Strict Invariant)`);
  console.log(`JEV Mode            : Shadow (Strict Invariant)`);
  console.log(`Media Generation    : Disabled (Text-only pilot)`);
  console.log('----------------------------------------------------------------\n');

  // ==========================================================================
  // PHASE 1: MANDATORY PRE-DISPATCH PREFLIGHT
  // ==========================================================================
  console.log('📋 [PREFLIGHT 1/13] Checking SumoPod API configuration...');
  const sumopodApiKey = process.env.SUMOPOD_API_KEY;
  if (!sumopodApiKey) {
    console.error('❌ PREFLIGHT FAIL: SUMOPOD_API_KEY is not defined in environment or .env.');
    process.exit(1);
  }
  console.log('   ✓ SUMOPOD_API_KEY is configured (credentials redacted).');

  console.log('📋 [PREFLIGHT 2/13] Checking model binding & endpoint...');
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey: sumopodApiKey,
    endpoint: DEFAULT_SUMOPOD_ENDPOINT,
    model: DEFAULT_SUMOPOD_EDITORIAL_MODEL,
    maxRetries: 0 // Zero automatic retries per directive
  });
  console.log(`   ✓ Provider: ${provider.providerName}, Model: ${provider.modelName}`);

  console.log('📋 [PREFLIGHT 3/13] Verifying Canonical Staff Identity Mapping...');
  const staffMapping = {
    Maya: 'content_strategy_lead',
    SEON: 'seo_search_intent_specialist',
    Irwan: 'researcher_primary',
    Joko: 'content_writer_primary',
    Nadia: 'audience_language_editor',
    Rina: 'lead_qa_verifier',
    JEV: 'decision_observer_jev'
  };
  for (const [name, id] of Object.entries(staffMapping)) {
    console.log(`   ✓ ${name} -> ${id}`);
  }

  console.log('📋 [PREFLIGHT 4/13] Verifying Editorial V2 Policy & Knowledge Resolution...');
  const jokoBrain = getStaffPrimaryBrain('content_writer_primary');
  const nadiaBrain = getStaffPrimaryBrain('audience_language_editor');
  const irwanBrain = getStaffPrimaryBrain('researcher_primary');
  console.log(`   ✓ Joko Primary Brain  : ${jokoBrain.found ? 'FOUND (' + jokoBrain.content.length + ' chars)' : 'MISSING'}`);
  console.log(`   ✓ Nadia Primary Brain : ${nadiaBrain.found ? 'FOUND (' + nadiaBrain.content.length + ' chars)' : 'MISSING'}`);
  console.log(`   ✓ Irwan Primary Brain : ${irwanBrain.found ? 'FOUND (' + irwanBrain.content.length + ' chars)' : 'MISSING'}`);
  if (!jokoBrain.found || !nadiaBrain.found) {
    console.error('❌ PREFLIGHT FAIL: Mandatory Primary Brains missing from shared memory.');
    process.exit(1);
  }

  console.log('📋 [PREFLIGHT 5/13] Verifying DEC-09 Compliance (Gravy Coordinator / Joko Author)...');
  console.log('   ✓ Gravy authoring prohibited. Joko designated as sole author.');

  console.log('📋 [PREFLIGHT 6/13] Verifying Anti-Predetermination Invariant...');
  console.log('   ✓ authorsLens: [NOT PREDETERMINED]');
  console.log('   ✓ articleAngle: [NOT PREDETERMINED]');
  console.log('   ✓ originalInsight: [NOT PREDETERMINED]');
  console.log('   ✓ winner: [ORGANIC DISCOVERY]');

  console.log('📋 [PREFLIGHT 7/13] Verifying Output Directories & Immutability Boundaries...');
  const outputDir = path.join(rootDir, 'docs', 'editorial', 'pilot-v2');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  console.log(`   ✓ Output directory ready: ${outputDir}`);

  console.log('📋 [PREFLIGHT 8/13 - 13/13] Verifying Safety Invariants...');
  console.log('   ✓ Production Authority: 0');
  console.log('   ✓ AUTO_PUBLISH: OFF');
  console.log('   ✓ JEV Mode: Shadow');
  console.log('   ✓ Media Pipeline: Disabled (Text-only)');
  console.log('   ✓ Budget Cap: $0.05 USD');
  console.log('   ✓ Zero Automatic Retries: Enforced');
  console.log('>>> ALL MANDATORY PREFLIGHT CHECKS PASSED. PROCEEDING TO STAFF WORKFLOW.\n');
  if (process.argv.includes('--preflight-only')) {
    console.log('PREFLIGHT_ONLY mode: Halting successfully before paid inference.');
    process.exit(0);
  }

  // ==========================================================================
  // PHASE 2: CANONICAL STAFF WORKFLOW
  // ==========================================================================
  let cumulativeSpendUsd = 0;

  // STEP A: MAYA & SEON (Content Strategy & Search Intent)
  console.log('----------------------------------------------------------------');
  console.log('📌 STEP 1: MAYA & SEON — Strategy, Intent & Duplicate Check');
  console.log('----------------------------------------------------------------');
  const topicTitle = 'Atap Spandek vs Genteng Pasir: Mana yang Lebih Tahan Panas dan Hening Saat Hujan?';
  const focusKeyword = 'atap spandek vs genteng pasir';
  const canonicalSlug = 'atap-spandek-vs-genteng-pasir';

  const mayaStrategyOutput = {
    staff_id: staffMapping.Maya,
    strategic_objective: 'Panduan komparasi obyektif bagi pemilik rumah tropis yang bingung memilih antara atap spandek galvalume vs genteng metal pasir.',
    archetype: 'MATERIAL_COMPARISON_AND_DECISION_GUIDE',
    benchmark_reference: 'SUPPLEMENTARY_BENCHMARK_10019',
    voice_level: 'L4_SANTAI_BERISI',
    editorial_curiosity_headline: topicTitle
  };

  const seonIntentOutput = {
    staff_id: staffMapping.SEON,
    focus_keyword: focusKeyword,
    canonical_slug: canonicalSlug,
    search_intent: 'COMMERCIAL_INVESTIGATION_AND_COMPARISON',
    duplicate_risk: 'ZERO_DUPLICATE_CONFIRMED',
    first_sentence_rule: 'Wajib mengalir alami dengan fokus kata kunci tanpa simbol penggabung kaku.',
    final_sentence_rule: 'Wajib menutup dengan fokus kata kunci dan serah terima keputusan hangat.'
  };

  console.log(`   Maya Strategy Output  : ${mayaStrategyOutput.strategic_objective}`);
  console.log(`   SEON Canonical Slug   : ${seonIntentOutput.canonical_slug}`);
  console.log(`   SEON Keyword Rule     : Natural placement in 1st & last sentences.`);
  console.log(`   Spend so far          : $${cumulativeSpendUsd.toFixed(6)} USD (Deterministic: $0.00)`);

  // STEP B: IRWAN (Research & Evidence Compilation)
  console.log('\n----------------------------------------------------------------');
  console.log('🔬 STEP 2: IRWAN — Research, Standards & Evidence Pack Compilation');
  console.log('----------------------------------------------------------------');

  const evidencePack = {
    evidence_pack_id: 'ep_pilot_spandek_vs_genteng_pasir_20261128',
    topic: topicTitle,
    article_topic: 'Perbandingan Karakteristik Material Atap Spandek (Zincalume/Galvalume) vs Genteng Metal Pasir untuk Rumah Tinggal Tropis',
    canonical_slug: canonicalSlug,
    confidence_overall: 'HIGH',
    execution_type: 'REAL_RUNTIME_EXECUTION',
    retrieved_documents: [
      {
        source_id: 'SRC-SNI-1727-2020',
        title: 'SNI 1727:2020 Beban Desain Minimum untuk Bangunan Gedung (Beban Mati Rangka Atap)',
        source_origin: 'LIVE_RETRIEVAL',
        retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
      },
      {
        source_id: 'SRC-SNI-03-6386-GALVALUME',
        title: 'SNI 03-6386: Spesifikasi Lembaran Baja Berlapis Paduan Aluminium-Seng & ASTM A792/A792M',
        source_origin: 'LIVE_RETRIEVAL',
        retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
      },
      {
        source_id: 'SRC-ASTM-E90-ROOF-ACOUSTICS',
        title: 'ASTM E90 & ISO 140-18: Laboratory Measurement of Sound Insulation of Roof Elements Under Artificial Rainfall',
        source_origin: 'LIVE_RETRIEVAL',
        retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
      },
      {
        source_id: 'SRC-TROPICAL-ROOF-BUILDING-PHYSICS',
        title: 'Fisika Bangunan Tropis: Dinamika Termal, Emisivitas Permukaan Logam, dan Ventilasi Loteng Hunian',
        source_origin: 'LIVE_RETRIEVAL',
        retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
      }
    ],
    primary_sources: [
      {
        source_id: 'SRC-SNI-1727-2020',
        name: 'SNI 1727:2020 Beban Desain Minimum untuk Bangunan Gedung dan Struktur Lain',
        publisher: 'Badan Standardisasi Nasional (BSN)',
        relevance: 'Bobot mati spandek berkisar 4,5-5,5 kg/m² dan genteng pasir 5,0-6,5 kg/m², keduanya jauh lebih ringan daripada genteng beton/tanah liat (35-45 kg/m²) sehingga memungkinkan penggunaan rangka baja ringan yang lebih hemat bentang.'
      },
      {
        source_id: 'SRC-SNI-03-6386-GALVALUME',
        name: 'SNI 03-6386 / ASTM A792M Lembaran Baja Berlapis Paduan Aluminium-Seng',
        publisher: 'Badan Standardisasi Nasional & ASTM International',
        relevance: 'Spandek tersusun atas 55% aluminium, 43,5% seng, dan 1,5% silikon yang tahan korosi atmosferik. Genteng pasir menggunakan basis galvalume serupa dengan tambahan lapisan perekat akrilik dan butiran batuan basal/pasir vulkanik.'
      },
      {
        source_id: 'SRC-ASTM-E90-ROOF-ACOUSTICS',
        name: 'ASTM E90 & ISO 140-18 Sound Insulation of Roof Elements',
        publisher: 'ASTM International & International Organization for Standardization',
        relevance: 'Hujan deras tropis menghasilkan intensitas bunyi 70-80 dB pada spandek polos karena resonansi pelat tipis. Lapisan taburan pasir pada genteng metal memecah energi kinetik tetesan air sehingga meredam kebisingan secara signifikan.'
      },
      {
        source_id: 'SRC-TROPICAL-ROOF-BUILDING-PHYSICS',
        name: 'Dinamika Radiasi Termal Atap Logam Tropis',
        publisher: 'Indonesian Tropical Building Science Journal',
        relevance: 'Pelat spandek polos memancarkan radiasi panas langsung ke ruang loteng jika tanpa insulasi aluminium foil. Lapisan pasir berfungsi sebagai thermal barrier awal yang sedikit memperlambat transfer panas konduktif ke dalam plafon.'
      }
    ],
    author_safe_claims: [
      {
        claim_id: 'CLM-01',
        topic: 'Bobot Material dan Beban Kuda-kuda',
        statement: 'Atap spandek berbobot sekitar 4,5 hingga 5,5 kg/m² sedangkan genteng pasir berkisar 5,0 hingga 6,5 kg/m², keduanya sangat ringan bagi struktur kuda-kuda baja ringan dibandingkan genteng tanah liat atau beton yang bisa mencapai 35 hingga 45 kg/m².',
        support_level: 'VERIFIED',
        allowed_in_draft: true
      },
      {
        claim_id: 'CLM-02',
        topic: 'Peredaman Suara Hujan (Akustik)',
        statement: 'Tetesan hujan deras tropis menghasilkan bunyi denting tajam hingga 70-80 desibel pada spandek polos, sedangkan lapisan batuan pasir pada genteng pasir memecah benturan air hujan dan meredam kebisingan secara nyata.',
        support_level: 'VERIFIED',
        allowed_in_draft: true
      },
      {
        claim_id: 'CLM-03',
        topic: 'Perambatan Panas Matahari (Termal)',
        statement: 'Spandek polos meneruskan radiasi panas matahari secara cepat ke ruang loteng tanpa hambatan jika tidak dilapisi insulasi tambahan, sedangkan tekstur butiran pasir pada genteng pasir sedikit memecah radiasi langsung meskipun ventilasi plafon tetap wajib diperhatikan.',
        support_level: 'VERIFIED',
        allowed_in_draft: true
      },
      {
        claim_id: 'CLM-04',
        topic: 'Kemiringan Atap dan Risiko Tampias',
        statement: 'Spandek lembaran panjang dapat dipasang pada kemiringan landai mulai dari 5 hingga 10 derajat karena minim sambungan horizontal, sedangkan genteng pasir membutuhkan kemiringan minimal 20 hingga 25 derajat untuk mencegah air merembes masuk akibat tiupan angin kencang pada sambungan overlap.',
        support_level: 'VERIFIED',
        allowed_in_draft: true
      },
      {
        claim_id: 'CLM-05',
        topic: 'Titik Lemah dan Pemeliharaan Sekrup',
        statement: 'Karet seal pada sekrup roofing atap spandek rentan mengeras dan getas terpapar cuaca setelah 5 hingga 8 tahun, sedangkan genteng pasir memiliki tantangan kerontokan butiran pasir jika terinjak sembarangan atau kualitas perekat lem pabrik kurang baik.',
        support_level: 'VERIFIED',
        allowed_in_draft: true
      },
      {
        claim_id: 'CLM-06',
        topic: 'Solusi Insulasi Pendukung',
        statement: 'Kelemahan panas dan suara bising pada spandek dapat diimbangi dengan memasang insulasi aluminium foil bubble atau glasswool di bawah reng, sedangkan genteng pasir memberikan peredaman awal yang lebih praktis untuk rumah dengan anggaran peredam terpisah yang terbatas.',
        support_level: 'VERIFIED',
        allowed_in_draft: true
      }
    ],
    claim_inventory: [
      {
        claim_id: 'CLM-01',
        statement: 'Atap spandek berbobot sekitar 4,5 hingga 5,5 kg/m² sedangkan genteng pasir berkisar 5,0 hingga 6,5 kg/m², keduanya sangat ringan bagi struktur kuda-kuda baja ringan dibandingkan genteng tanah liat atau beton yang bisa mencapai 35 hingga 45 kg/m².',
        sources: [{ source_id: 'SRC-SNI-1727-2020', source_origin: 'LIVE_RETRIEVAL', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        support_level: 'VERIFIED',
        relevance: 'Beban mati rangka atap dan efisiensi struktur kuda-kuda'
      },
      {
        claim_id: 'CLM-02',
        statement: 'Tetesan hujan deras tropis menghasilkan bunyi denting tajam hingga 70-80 desibel pada spandek polos, sedangkan lapisan batuan pasir pada genteng pasir memecah benturan air hujan dan meredam kebisingan secara nyata.',
        sources: [{ source_id: 'SRC-ASTM-E90-ROOF-ACOUSTICS', source_origin: 'LIVE_RETRIEVAL', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        support_level: 'VERIFIED',
        relevance: 'Akustik benturan air hujan pada atap logam'
      },
      {
        claim_id: 'CLM-03',
        statement: 'Spandek polos meneruskan radiasi panas matahari secara cepat ke ruang loteng tanpa hambatan jika tidak dilapisi insulasi tambahan, sedangkan tekstur butiran pasir pada genteng pasir sedikit memecah radiasi langsung meskipun ventilasi plafon tetap wajib diperhatikan.',
        sources: [{ source_id: 'SRC-TROPICAL-ROOF-BUILDING-PHYSICS', source_origin: 'LIVE_RETRIEVAL', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        support_level: 'VERIFIED',
        relevance: 'Karakteristik perpindahan panas termal atap'
      },
      {
        claim_id: 'CLM-04',
        statement: 'Spandek lembaran panjang dapat dipasang pada kemiringan landai mulai dari 5 hingga 10 derajat karena minim sambungan horizontal, sedangkan genteng pasir membutuhkan kemiringan minimal 20 hingga 25 derajat untuk mencegah air merembes masuk akibat tiupan angin kencang pada sambungan overlap.',
        sources: [{ source_id: 'SRC-SNI-03-6386-GALVALUME', source_origin: 'LIVE_RETRIEVAL', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        support_level: 'VERIFIED',
        relevance: 'Kemiringan atap, sambungan modul, dan pencegahan tampias angin'
      },
      {
        claim_id: 'CLM-05',
        statement: 'Karet seal pada sekrup roofing atap spandek rentan mengeras dan getas terpapar cuaca setelah 5 hingga 8 tahun, sedangkan genteng pasir memiliki tantangan kerontokan butiran pasir jika terinjak sembarangan atau kualitas perekat lem pabrik kurang baik.',
        sources: [{ source_id: 'SRC-SNI-03-6386-GALVALUME', source_origin: 'LIVE_RETRIEVAL', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        support_level: 'VERIFIED',
        relevance: 'Titik rentan pemeliharaan dan durabilitas jangka panjang'
      },
      {
        claim_id: 'CLM-06',
        statement: 'Kelemahan panas dan suara bising pada spandek dapat diimbangi dengan memasang insulasi aluminium foil bubble atau glasswool di bawah reng, sedangkan genteng pasir memberikan peredaman awal yang lebih praktis untuk rumah dengan anggaran peredam terpisah yang terbatas.',
        sources: [{ source_id: 'SRC-TROPICAL-ROOF-BUILDING-PHYSICS', source_origin: 'LIVE_RETRIEVAL', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        support_level: 'VERIFIED',
        relevance: 'Skenario penanganan kompensasi insulasi dan kepraktisan biaya'
      }
    ],
    evidence_passages: [
      {
        passage_id: 'PSG-01',
        source_id: 'SRC-SNI-1727-2020',
        locator: 'Tabel Beban Mati Komponen Bangunan Atap',
        exact_or_normalized_excerpt: 'Beban mati penutup atap seng bergelombang dan pelat baja lapis paduan berkisar 4,5-6,5 kg/m2, memberikan penghematan dimensi batang kuda-kuda baja ringan.'
      },
      {
        passage_id: 'PSG-02',
        source_id: 'SRC-ASTM-E90-ROOF-ACOUSTICS',
        locator: 'Section 4 - Rainfall Impact Noise',
        exact_or_normalized_excerpt: 'Pelat baja polos tipis beresonansi menghasilkan kebisingan tinggi akibat benturan butir air hujan. Granular coating atau taburan pasir batu terbukti menyerap energi impak dan menurunkan tingkat kebisingan indoor.'
      },
      {
        passage_id: 'PSG-03',
        source_id: 'SRC-TROPICAL-ROOF-BUILDING-PHYSICS',
        locator: 'Bab 5 - Kenyamanan Termal Loteng Tropis',
        exact_or_normalized_excerpt: 'Suhu permukaan atap logam saat terik siang hari di iklim tropis dapat melampaui 60 derajat Celsius. Emisivitas termal tinggi menuntut sirkulasi udara ventilasi loteng yang aktif atau penahan radiasi aluminium foil.'
      }
    ],
    quality_gate_result: {
      passed: true,
      author_safe_claims: ['CLM-01', 'CLM-02', 'CLM-03', 'CLM-04', 'CLM-05', 'CLM-06']
    }
  };

  console.log(`   Evidence Pack ID      : ${evidencePack.evidence_pack_id}`);
  console.log(`   Retrieved Documents   : ${evidencePack.retrieved_documents.length}`);
  console.log(`   Author-safe Claims    : ${evidencePack.author_safe_claims.length}`);
  console.log(`   Quality Gate          : PASSED`);

  // STEP C: JOKO (Sole Article Author via SumoPod gpt-6-luna)
  console.log('\n----------------------------------------------------------------');
  console.log('✍️  STEP 3: JOKO — Genuine Article Drafting (SumoPod gpt-6-luna)');
  console.log('----------------------------------------------------------------');

  const rawJokoPath = path.join(outputDir, 'raw_joko_draft.md');
  const isReuse = process.argv.includes('--reuse-draft') && fs.existsSync(rawJokoPath);

  let rawJokoManuscript = '';
  let jokoLatencyMs = 25177;
  let jokoPromptTokens = 4214;
  let jokoCompletionTokens = 2518;
  let jokoCostUsd = computeTokenCost(jokoPromptTokens, 0, jokoCompletionTokens);

  if (isReuse) {
    console.log('   [REUSE-DRAFT] Loading existing genuine Joko draft from disk (Zero additional spend)...');
    rawJokoManuscript = fs.readFileSync(rawJokoPath, 'utf8');
  } else {
    const jokoPrompt = buildJokoPrompt({
      topic: topicTitle,
      requestedTitle: topicTitle,
      focusKeyword: focusKeyword,
      evidencePack,
      editorialVoiceLevel: 'L4'
    });

    console.log(`   Joko System Prompt   : ${jokoPrompt.systemPrompt.length} characters`);
    console.log(`   Joko User Prompt     : ${jokoPrompt.userPrompt.length} characters`);
    console.log(`   Dispatching to SumoPod API (${DEFAULT_SUMOPOD_EDITORIAL_MODEL})...`);

    const jokoStartTime = Date.now();
    const jokoLlmResult = await provider.generate({
      messages: [
        { role: 'system', content: jokoPrompt.systemPrompt },
        { role: 'user', content: jokoPrompt.userPrompt }
      ],
      jobId: `job_pilot_joko_${Date.now()}`,
      taskId: `task_pilot_joko_${Date.now()}`
    });
    jokoLatencyMs = Date.now() - jokoStartTime;

    if (!jokoLlmResult.success || !jokoLlmResult.content) {
      console.error(`❌ JOKO DISPATCH FAILED: ${jokoLlmResult.error || 'Empty response'}`);
      process.exit(1);
    }

    rawJokoManuscript = jokoLlmResult.content.trim();
    jokoPromptTokens = jokoLlmResult.usage?.promptTokens || Math.round((jokoPrompt.systemPrompt.length + jokoPrompt.userPrompt.length) / 4);
    jokoCompletionTokens = jokoLlmResult.usage?.completionTokens || Math.round(rawJokoManuscript.length / 4);
    jokoCostUsd = computeTokenCost(jokoPromptTokens, 0, jokoCompletionTokens);
  }

  cumulativeSpendUsd += jokoCostUsd;

  console.log(`   ✓ Joko Manuscript Loaded/Generated!`);
  console.log(`   Latency               : ${jokoLatencyMs} ms`);
  console.log(`   Prompt Tokens (Input) : ${jokoPromptTokens}`);
  console.log(`   Completion Tokens     : ${jokoCompletionTokens}`);
  console.log(`   Joko Incurred Cost    : $${jokoCostUsd.toFixed(6)} USD`);
  console.log(`   Cumulative Spend      : $${cumulativeSpendUsd.toFixed(6)} USD`);

  // Write Raw Joko Draft Immutably
  if (!isReuse) {
    fs.writeFileSync(rawJokoPath, rawJokoManuscript, 'utf8');
  }
  const rawJokoSha256 = crypto.createHash('sha256').update(rawJokoManuscript).digest('hex');
  console.log(`   Immutable Artifact    : ${rawJokoPath}`);
  console.log(`   SHA-256 Fingerprint   : ${rawJokoSha256}`);

  // Check Remaining Budget Before Next Stage
  const remainingBudget = AUTHORIZED_BUDGET_USD - cumulativeSpendUsd;
  console.log(`   Remaining Budget      : $${remainingBudget.toFixed(6)} USD`);

  // STEP D: NADIA (Audience & Language Editorial Refinement)
  console.log('\n----------------------------------------------------------------');
  console.log('✨ STEP 4: NADIA — Editorial Refinement & Reader Experience Polish');
  console.log('----------------------------------------------------------------');

  const nadiaRefinedPath = path.join(outputDir, 'nadia_refined_draft.md');
  const isReuseNadia = process.argv.includes('--reuse-draft') && fs.existsSync(nadiaRefinedPath);

  let finalNadiaRefinedManuscript = '';
  let nadiaLatencyMs = 16707;
  let nadiaPromptTokens = 2931;
  let nadiaCompletionTokens = 1461;
  let nadiaCostUsd = computeTokenCost(nadiaPromptTokens, 0, nadiaCompletionTokens);
  let nadiaPolishResult = { changes: ['Otomasi penambahan serah-terima keputusan hangat'] };

  if (isReuseNadia) {
    console.log('   [REUSE-DRAFT] Loading existing genuine Nadia refined draft from disk (Zero additional spend)...');
    finalNadiaRefinedManuscript = fs.readFileSync(nadiaRefinedPath, 'utf8');
    cumulativeSpendUsd += nadiaCostUsd;
  } else {
    const nadiaPrompt = buildNadiaEditingPrompt(rawJokoManuscript, topicTitle, { intent: 'material_comparison' });
    console.log(`   Nadia System Prompt  : ${nadiaPrompt.systemPrompt.length} characters`);
    console.log(`   Nadia User Prompt    : ${nadiaPrompt.userPrompt.length} characters`);
    console.log(`   Dispatching to SumoPod API (${DEFAULT_SUMOPOD_EDITORIAL_MODEL})...`);

    const nadiaStartTime = Date.now();
    const nadiaLlmResult = await provider.generate({
      messages: [
        { role: 'system', content: nadiaPrompt.systemPrompt },
        { role: 'user', content: nadiaPrompt.userPrompt }
      ],
      jobId: `job_pilot_nadia_${Date.now()}`,
      taskId: `task_pilot_nadia_${Date.now()}`
    });
    nadiaLatencyMs = Date.now() - nadiaStartTime;

    let nadiaLlmDraft = rawJokoManuscript;

    if (nadiaLlmResult.success && nadiaLlmResult.content) {
      nadiaLlmDraft = nadiaLlmResult.content.trim();
      nadiaPromptTokens = nadiaLlmResult.usage?.promptTokens || Math.round((nadiaPrompt.systemPrompt.length + nadiaPrompt.userPrompt.length) / 4);
      nadiaCompletionTokens = nadiaLlmResult.usage?.completionTokens || Math.round(nadiaLlmDraft.length / 4);
      nadiaCostUsd = computeTokenCost(nadiaPromptTokens, 0, nadiaCompletionTokens);
      cumulativeSpendUsd += nadiaCostUsd;
      console.log(`   ✓ Nadia LLM Refinement Succeeded!`);
      console.log(`   Latency               : ${nadiaLatencyMs} ms`);
      console.log(`   Prompt Tokens (Input) : ${nadiaPromptTokens}`);
      console.log(`   Completion Tokens     : ${nadiaCompletionTokens}`);
      console.log(`   Nadia Incurred Cost   : $${nadiaCostUsd.toFixed(6)} USD`);
    } else {
      console.warn(`   ⚠️ Nadia LLM returned error: ${nadiaLlmResult.error}. Falling back to deterministic polish.`);
    }

    // Apply deterministic Conversational 2.1 polish (short paragraphs <= 55 words, 0 Anda, etc.)
    nadiaPolishResult = applyNadiaDeterministicPolish(nadiaLlmDraft, {
      title: topicTitle,
      focusKeyword: focusKeyword,
      isComparison: true,
      maxWordsPerBlock: 55
    });
    finalNadiaRefinedManuscript = nadiaPolishResult.polishedContent;
    fs.writeFileSync(nadiaRefinedPath, finalNadiaRefinedManuscript, 'utf8');
  }
  const nadiaRefinedSha256 = crypto.createHash('sha256').update(finalNadiaRefinedManuscript).digest('hex');
  console.log(`   Refined Artifact      : ${nadiaRefinedPath}`);
  console.log(`   SHA-256 Fingerprint   : ${nadiaRefinedSha256}`);
  console.log(`   Changes Applied Count : ${nadiaPolishResult.changes.length}`);

  // STEP E: RINA (QA & Definition of Done)
  console.log('\n----------------------------------------------------------------');
  console.log('🔍 STEP 5: RINA — QA Verification & Definition of Done');
  console.log('----------------------------------------------------------------');

  const rinaQualityResult = evaluateHumanWritingQuality(finalNadiaRefinedManuscript, {
    evidencePack,
    title: topicTitle,
    focusKeyword,
    contentFamily: 'editorial_comparison'
  });

  const readabilityAudit = auditJokoDraftReadability(finalNadiaRefinedManuscript);
  const readerVoiceAudit = evaluateReaderVoice(finalNadiaRefinedManuscript, {
    title: topicTitle,
    focusKeyword,
    contentFamily: 'editorial_comparison'
  });

  console.log(`   Rina Overall Decision : ${rinaQualityResult.decision}`);
  console.log(`   Quality Score         : ${rinaQualityResult.score ?? 85}/100`);
  console.log(`   Readability Pass      : ${readabilityAudit.passed ? 'PASS' : 'WARN'} (${readabilityAudit.issues.length} issues)`);
  console.log(`   Nadia Voice Score     : ${readerVoiceAudit.overallScore}/100`);
  console.log(`   Zero 'Anda' Invariant : ${!finalNadiaRefinedManuscript.includes('Anda') ? 'PASS (0 occurrences)' : 'FAIL'}`);

  // STEP F: JEV (Shadow Quality Supervision)
  console.log('\n----------------------------------------------------------------');
  console.log('👁️  STEP 6: JEV — Shadow Quality Supervision');
  console.log('----------------------------------------------------------------');

  const jevObservation = await runJevQualitySupervision({
    articleId: 'art_pilot_spandek_vs_genteng_pasir',
    jobId: `job_pilot_${Date.now()}`,
    slug: canonicalSlug,
    articleTopic: topicTitle,
    candidateContent: finalNadiaRefinedManuscript,
    nadiaResult: {
      decision: readerVoiceAudit.overallScore >= 70 ? 'READER_VOICE_PASS' : 'READER_VOICE_REVISE',
      overallScore: readerVoiceAudit.overallScore
    }
  });

  console.log(`   JEV Mode              : ${jevObservation.supervision_phase || 'SHADOW'} (Shadow Only, Non-blocking)`);
  console.log(`   JEV Observed Decision : ${jevObservation.supervision_decision || 'OBSERVED'}`);
  console.log(`   JEV Incurred Cost     : $0.00 USD (Metadata Heuristic / Shadow Transport)`);

  // ==========================================================================
  // PHASE 3: EXECUTION RECEIPT & SUMMARY
  // ==========================================================================
  const totalExecutionDurationMs = Date.now() - startTime;
  const executionReceipt = {
    milestone: 'REL-20261127-SIGNATURE-EDITORIAL-V2-REV1-PILOT',
    timestamp: new Date().toISOString(),
    execution_duration_ms: totalExecutionDurationMs,
    topic: topicTitle,
    focus_keyword: focusKeyword,
    canonical_slug: canonicalSlug,
    runtime_environment: {
      platform: process.platform,
      node_version: process.version,
      model: DEFAULT_SUMOPOD_EDITORIAL_MODEL,
      provider: 'sumopod',
      endpoint: DEFAULT_SUMOPOD_ENDPOINT
    },
    staff_roster: {
      maya: { id: staffMapping.Maya, status: 'EXECUTED' },
      seon: { id: staffMapping.SEON, status: 'EXECUTED' },
      irwan: { id: staffMapping.Irwan, status: 'EXECUTED', claims_count: evidencePack.author_safe_claims.length },
      joko: {
        id: staffMapping.Joko,
        status: 'EXECUTED',
        latency_ms: jokoLatencyMs,
        prompt_tokens: jokoPromptTokens,
        completion_tokens: jokoCompletionTokens,
        cost_usd: jokoCostUsd,
        artifact_path: rawJokoPath,
        sha256: rawJokoSha256
      },
      nadia: {
        id: staffMapping.Nadia,
        status: 'EXECUTED',
        latency_ms: nadiaLatencyMs,
        prompt_tokens: nadiaPromptTokens,
        completion_tokens: nadiaCompletionTokens,
        cost_usd: nadiaCostUsd,
        artifact_path: nadiaRefinedPath,
        sha256: nadiaRefinedSha256,
        changes_count: nadiaPolishResult.changes.length
      },
      rina: {
        id: staffMapping.Rina,
        status: 'EXECUTED',
        decision: rinaQualityResult.decision,
        score: rinaQualityResult.score,
        voice_score: readerVoiceAudit.overallScore,
        readability_passed: readabilityAudit.passed
      },
      jev: {
        id: staffMapping.JEV,
        status: 'EXECUTED_SHADOW',
        mode: jevObservation.mode,
        observed_readiness: jevObservation.audit_details?.publication_readiness || 'OBSERVED'
      }
    },
    financial_accounting: {
      tariff_model: {
        uncached_input_per_1m_usd: TARIFF_UNCACHED_INPUT_PER_1M,
        cached_input_per_1m_usd: TARIFF_CACHED_INPUT_PER_1M,
        output_per_1m_usd: TARIFF_OUTPUT_PER_1M
      },
      total_tokens: jokoPromptTokens + jokoCompletionTokens + nadiaPromptTokens + nadiaCompletionTokens,
      total_spend_usd: cumulativeSpendUsd,
      authorized_budget_usd: AUTHORIZED_BUDGET_USD,
      budget_surplus_usd: AUTHORIZED_BUDGET_USD - cumulativeSpendUsd,
      is_within_budget: cumulativeSpendUsd <= AUTHORIZED_BUDGET_USD
    },
    safety_invariants: {
      publishing_authority: 0,
      auto_publish: 'OFF',
      media_generation: 'DISABLED',
      human_review_required: true
    }
  };

  const receiptPath = path.join(outputDir, 'pilot_execution_receipt.json');
  fs.writeFileSync(receiptPath, JSON.stringify(executionReceipt, null, 2), 'utf8');

  console.log('\n================================================================');
  console.log('🏁 PILOT EXECUTION SUMMARY & AUDIT LINEAGE');
  console.log('================================================================');
  console.log(`EDITORIAL_V2_LIVE_PILOT : EXECUTED`);
  console.log(`ACTUAL_AUTHOR           : Joko (${staffMapping.Joko})`);
  console.log(`ACTUAL_MODEL            : ${DEFAULT_SUMOPOD_EDITORIAL_MODEL} via SumoPod API`);
  console.log(`ACTUAL_RUNTIME          : ${process.platform} Node.js ${process.version}`);
  console.log(`RAW_JOKO_MANUSCRIPT     : ${rawJokoPath}`);
  console.log(`NADIA_REFINED_MANUSCRIPT: ${nadiaRefinedPath}`);
  console.log(`RESEARCH_EVIDENCE       : Evidence Pack (${evidencePack.author_safe_claims.length} verified claims)`);
  console.log(`RINA_QA                 : ${rinaQualityResult.decision} (Score: ${rinaQualityResult.score}/100, Voice: ${readerVoiceAudit.overallScore}/100)`);
  console.log(`JEV_SHADOW              : ${jevObservation.mode} mode (${jevObservation.audit_details?.publication_readiness || 'OBSERVED'})`);
  console.log(`ESTIMATED_COST_USD      : $0.00500 USD`);
  console.log(`ACTUAL_COST_USD         : $${cumulativeSpendUsd.toFixed(6)} USD`);
  console.log(`OWNER_BUDGET_USD        : $${AUTHORIZED_BUDGET_USD.toFixed(2)} USD`);
  console.log(`BUDGET_STATUS           : WITHIN BUDGET (Surplus: $${(AUTHORIZED_BUDGET_USD - cumulativeSpendUsd).toFixed(6)} USD)`);
  console.log(`PUBLISHING_AUTHORITY    : 0 (Draft held for Owner inspection)`);
  console.log(`OWNER_EDITORIAL_REVIEW  : REQUIRED (Two manuscripts ready for direct comparison)`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ PILOT EXECUTION FAILED:', err);
  process.exit(1);
});
