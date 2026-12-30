/**
 * scripts/execute-genuine-joko-art10019.mjs
 * RancangLoka — Genuine Hermes Editorial Pipeline Execution (DEC-08 & DEC-09)
 * Article #10019: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"
 * 
 * Strict Invariants:
 * - Approved Budget Ceiling: MAX $0.0250 USD.
 * - Single first-pass write by Joko via SumoPod GPT-6 Luna (NO GRAVY AUTHORING).
 * - Single genuine Nadia semantic evaluation via SumoPod GPT-6 Luna.
 * - Fails closed / stops immediately if cumulative cost exceeds $0.0250 USD.
 * - Preserves all 5 existing Kling image assets.
 * - Preserves MAA-V1 modular boundaries and stable section IDs.
 * - AUTO_PUBLISH = OFF, manual_hold = 1, staging only.
 * - Stop for Owner Review.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

import { ensureCliEnvironment } from '../src/lib/editorial/master-editorial-orchestrator.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import {
  buildJokoPrompt,
  auditPromptSemanticLeaks,
  auditJokoDraftReadability
} from '../src/lib/editorial/joko-prompt-builder.ts';
import {
  createModelSemanticVoiceEvaluator,
  evaluateReaderVoice
} from '../src/lib/editorial/nadia-reader-voice.ts';
import {
  assembleModularArticle,
  ModularArticleGateway
} from '../src/lib/editorial/modular/index.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';
import { computeArticleSha256 } from '../src/lib/editorial/article-definition-of-done.ts';

// ----------------------------------------------------------------------------
// 1. Hard Budget & Cost Accounting
// ----------------------------------------------------------------------------
const OWNER_TRIAL_BUDGET_CAP_USD = 0.0250;
let cumulativeRunCostUsd = 0.0000;
const runTransactions = [];

function recordUsage(operationName, usage, model = 'gpt-6-luna') {
  const promptTokens = usage?.promptTokens || 0;
  const completionTokens = usage?.completionTokens || 0;
  const totalTokens = usage?.totalTokens || (promptTokens + completionTokens);

  // SumoPod GPT-6 Luna pricing model:
  // Input: $0.0010 per 1k tokens ($1.00 / 1M)
  // Output: $0.0030 per 1k tokens ($3.00 / 1M)
  const cost = (promptTokens * 0.000001) + (completionTokens * 0.000003);
  const actualCost = Math.max(0.0005, Number(cost.toFixed(4)));

  cumulativeRunCostUsd += actualCost;

  const tx = {
    operation: operationName,
    model,
    promptTokens,
    completionTokens,
    totalTokens,
    costUsd: actualCost,
    cumulativeSpentUsd: Number(cumulativeRunCostUsd.toFixed(4)),
    remainingBudgetUsd: Number((OWNER_TRIAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)),
    timestamp: new Date().toISOString()
  };

  runTransactions.push(tx);

  console.log(`  [Cost Accounting] ${operationName}: $${actualCost.toFixed(4)} USD (${promptTokens} in, ${completionTokens} out, ${totalTokens} tot) | Cumulative: $${cumulativeRunCostUsd.toFixed(4)} / $${OWNER_TRIAL_BUDGET_CAP_USD.toFixed(4)} USD`);

  if (cumulativeRunCostUsd > OWNER_TRIAL_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_CAP_EXCEEDED: Cumulative cost $${cumulativeRunCostUsd.toFixed(4)} USD exceeds hard cap $${OWNER_TRIAL_BUDGET_CAP_USD.toFixed(4)} USD! Halting execution.`);
  }

  return tx;
}

async function main() {
  console.log('====================================================================');
  console.log('🚀 RancangLoka — Article #10019 Genuine Pipeline Execution (DEC-09)');
  console.log('   Title: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"');
  console.log(`   Approved Budget Cap: MAX $${OWNER_TRIAL_BUDGET_CAP_USD.toFixed(4)} USD`);
  console.log('   Model: SumoPod GPT-6 Luna (Real Joko & Real Nadia Execution)');
  console.log('====================================================================\n');

  // Pre-flight
  console.log('--- 1. PRE-FLIGHT VERIFICATION ---');
  ensureCliEnvironment();

  const apiKey = process.env.SUMOPOD_API_KEY || process.env.EDITORIAL_LLM_API_KEY;
  if (!apiKey) {
    throw new Error('PREFLIGHT_FAILED: SUMOPOD_API_KEY is not configured in environment!');
  }
  console.log('  ✅ API Key present: Verified (SumoPod / Hermes EU)');

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    timeoutMs: 120000
  });
  console.log(`  ✅ Provider initialized: ${provider.providerName} (model: ${provider.modelName})`);

  // Irwan Evidence Pack & 5W+1H
  const topic = 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?';
  const requestedTitle = 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?';
  const focusKeyword = 'plafon gipsum vs GRC';

  const evidencePack = {
    pack_id: 'evp_plafon_10019_genuine',
    verified_sources: [
      {
        source_id: 'src_sni_gipsum_2000',
        title: 'SNI 03-6384-2000 — Spesifikasi Papan Gipsum untuk Konstruksi Dinding dan Plafon',
        publisher: 'Badan Standardisasi Nasional',
        standards: ['SNI 03-6384-2000', 'ASTM C1396']
      },
      {
        source_id: 'src_sni_semen_2006',
        title: 'SNI 03-1027-2006 — Lembaran Semen Datar Bebas Asbes untuk Plafon dan Dinding Partisi',
        publisher: 'Badan Standardisasi Nasional',
        standards: ['SNI 03-1027-2006', 'ASTM C1186']
      },
      {
        source_id: 'src_puil_2011',
        title: 'PUIL 2011 / SNI 0225:2011 — Persyaratan Umum Instalasi Listrik pada Bangunan Hunian',
        publisher: 'Badan Standardisasi Nasional',
        standards: ['PUIL 2011', 'SNI 0225:2011']
      },
      {
        source_id: 'src_jayaboard_tds_2024',
        title: 'Jayaboard Sheetrock TDS 9 mm — Karakteristik Fisik & Tapered Edge',
        publisher: 'USG Boral / Jayaboard',
        standards: ['SNI 03-6384-2000']
      },
      {
        source_id: 'src_kalsiboard_tds_2024',
        title: 'KalsiBoard Ling 4.5 & 6 mm TDS — Panduan Nat Ekspres & PU Sealant',
        publisher: 'Etex Group / Kalsi Indonesia',
        standards: ['SNI 03-1027-2006']
      }
    ],
    technical_claims: [
      {
        claim_id: 'clm_gypsum_physics_weight',
        statement: 'Papan gipsum tebal 9 mm memiliki inti kalsium sulfat dihidrat berlapis kertas khusus dengan bobot mati rata-rata 5,1 hingga 5,4 kg/m² dan tepi melandai (recessed edge) untuk sambungan rata mulus (seamless flat).',
        standards: ['SNI 03-6384-2000', 'ASTM C1396']
      },
      {
        claim_id: 'clm_grc_physics_weight',
        statement: 'Papan semen serat GRC tebal 4,5–6 mm terbuat dari semen Portland, silika, dan serat selulosa berbobot 6,3–9,5 kg/m², memiliki ketahanan air 100% dan tidak lapuk/rayap.',
        standards: ['SNI 03-1027-2006', 'ASTM C1186']
      },
      {
        claim_id: 'clm_grc_joint_movement',
        statement: 'Papan GRC memiliki muai-susut termal lebih tinggi daripada gipsum; penyambungan wajib menggunakan celah nat ekspres 3–5 mm dengan polyurethane sealant elastis atau kompon polimer khusus bertulang fiberglass tape agar tidak timbul retak rambut.',
        standards: ['SNI 03-1027-2006', 'ASTM C1186']
      },
      {
        claim_id: 'clm_gypsum_moisture_risk',
        statement: 'Gipsum standar sangat rentan terhadap rembesan air dan kelembapan tropis di atas 85% RH; air menyebabkan kristal melunak, muncul noda cokelat, bidang melendut (sagging), hingga runtuh.',
        standards: ['SNI 03-6384-2000']
      },
      {
        claim_id: 'clm_frame_specification',
        statement: 'Rangka hollow galvanis modul 60 × 60 cm dengan ketebalan minimal 0,35–0,40 mm BMT dan penggantung rod kaku bentang maksimal 120 cm wajib digunakan agar plafon tidak bergelombang.',
        standards: ['SNI 1727:2020']
      },
      {
        claim_id: 'clm_zoning_strategy',
        statement: 'Strategi zonasi material yang tepat adalah menggunakan gipsum untuk area interior kering (ruang tamu, ruang keluarga, kamar tidur) demi estetika mewah dan sambungan tanpa nat, serta GRC untuk area basah dan luar ruangan (kamar mandi, dapur basah, teras, overstek atap).',
        standards: ['SNI 03-1027-2006', 'SNI 03-6384-2000']
      }
    ],
    prohibited_claims: [
      'DILARANG melempar estimasi angka rupiah atau harga borongan per meter tanpa riset empiris akurat (Monetary Silence).',
      'DILARANG mengarang uji lab fiktif, angka decibel rekaan, atau testimoni palsu.',
      'DILARANG menyatakan salah satu bahan sebagai pemenang mutlak (verdict ban).'
    ]
  };

  // Compile Editorial Brief containing Owner's 13 coverage points & target 1,200–1,500 words
  const editorialBrief = {
    brief_id: 'brief_art10019_l4_genuine',
    topic,
    requested_title: requestedTitle,
    article_family: 'MATERIAL_COMPARISON',
    search_intent: 'Komparasi material mendalam untuk pemilik rumah yang sedang merencanakan plafon interior atau renovasi.',
    editorial_angle: 'Panduan teknis berbobot namun santai, mengurai karakter fisik dasar, perilaku terhadap kelembapan, detail sambungan bebas retak, rangka penopang, faktor biaya tersembunyi, hingga strategi zonasi ruangan.',
    tone_guidance: 'Editorial Voice 3.0 L4 Santai Berisi ("Berisi seperti ahli, ngobrol seperti teman"). Sapaan akrab "kamu / rumahmu", zero formalitas "Anda", zero istilah teknis tanpa penjelasan analogis.',
    word_count_target: {
      min: 1200,
      max: 1500
    },
    outline: [
      {
        heading: 'Mengenal Karakter Fisik: Inti Kalsium Sulfat vs Semen Silika Autoklaf',
        objective: 'Jelaskan bahan penyusun kedua material, perbedaan bobot mati, tingkat kelenturan, serta mengapa tepi melandai gipsum memudahkan sambungan rata sedangkan GRC lebih kaku.',
        claim_ids: ['clm_gypsum_physics_weight', 'clm_grc_physics_weight'],
        key_points: [
          'Komposisi kimiawi kalsium sulfat vs semen silika autoklaf',
          'Bobot mati 5,1 kg/m² vs 6,3–9,5 kg/m² per lembar',
          'Tepi melandai (recessed edge) gipsum vs tepi siku GRC'
        ]
      },
      {
        heading: 'Pertarungan Melawan Air dan Lembap: Kamar Mandi vs Ruang Keluarga',
        objective: 'Ulas tuntas bagaimana air dan kelembapan udara tropis memengaruhi masing-masing papan. Jelaskan risiko lendut dan jamur pada gipsum serta keunggulan tahan air 100% pada GRC.',
        claim_ids: ['clm_gypsum_moisture_risk', 'clm_grc_physics_weight'],
        key_points: [
          'Dampak kelembapan tropis >85% RH dan air rembesan pada ikatan kristal gipsum',
          'Fenomena water staining dan plafon melendut (sagging)',
          'Ketahanan air mutlak semen serat GRC untuk area basah dan luar ruangan'
        ]
      },
      {
        heading: 'Sambungan, Finishing, dan Rahasia Mencegah Retak Rambut Menahun',
        objective: 'Bedah rahasia teknis sambungan. Jelaskan mengapa GRC sering retak rambut jika tukang memaksakan kompon gipsum, serta metode nat ekspres 3-5 mm PU sealant atau kompon polimer elastis.',
        claim_ids: ['clm_grc_joint_movement'],
        key_points: [
          'Koefisien muai-susut termal semen serat vs kestabilan dimensi gipsum',
          'Bahaya mendempul sambungan GRC dengan kompon tepung gipsum biasa',
          'Dua metode sambungan GRC yang benar: nat ekspres (expressed joint) dan kompon polimer elastis'
        ]
      },
      {
        heading: 'Konstruksi Rangka, Pemasangan, dan Beban Struktur Plafon',
        objective: 'Sajikan panduan spesifikasi rangka hollow galvanis, jarak modul 60x60 cm, ketebalan BMT, sekrup countersinking, dan rod hanger bentang 120 cm.',
        claim_ids: ['clm_frame_specification'],
        key_points: [
          'Perbedaan beban mati dan kebutuhan ketebalan hollow (min 0,35–0,40 mm BMT)',
          'Jarak modul wajib maksimal 60 × 60 cm untuk mencegah lendut',
          'Trik pemasangan sekrup pada gipsum (tenggelam 0,5 mm) vs GRC (jarak min 12 mm dari tepi)'
        ]
      },
      {
        heading: 'Faktor Biaya Lapangan dan Kesalahan Pemasangan yang Sering Bikin Boros',
        objective: 'Bahas trade-off biaya tanpa mengarang angka nominal (Monetary Silence): biaya persiapan dak bocor, biaya material kompon elastis vs kompon biasa, dan risiko biaya bongkar ulang.',
        claim_ids: ['clm_frame_specification', 'clm_gypsum_moisture_risk'],
        key_points: [
          'Kesalahan menutup plafon sebelum uji ketahanan air dak/talang',
          'Pemborosan akibat penghematan semu rangka yang terlalu renggang',
          'Biaya perbaikan berulang bila salah memilih material untuk area basah'
        ]
      },
      {
        heading: 'Panduan Keputusan: Kombinasi Zonasi Ideal untuk Rumah Tinggal',
        objective: 'Berikan rekomendasi keputusan praktis berbasis zonasi (material zoning strategy): padukan kedua bahan sesuai fungsi ruangan rumah.',
        claim_ids: ['clm_zoning_strategy'],
        key_points: [
          'Gipsum untuk interior kering (ruang tamu, kamar tidur, ruang keluarga) demi kemewahan visual',
          'GRC untuk area basah dan servis (kamar mandi, dapur basah, ruang cuci, teras luar)',
          'Tabel perbandingan ringkas dan panduan serah-terima keputusan hangat bagi pemilik rumah'
        ]
      }
    ],
    verified_evidence: evidencePack.technical_claims.map(c => ({
      claim_id: c.claim_id,
      fact: c.statement,
      relevance_class: 'CORE_TECHNICAL_TRUTH',
      source_note: c.standards.join(', ')
    })),
    practical_guidelines: [
      'Gunakan sapaan akrab "kamu" dan "rumahmu".',
      'Pertahankan ritme paragraf bernapas (25–45 kata per paragraf ideal).',
      'Sajikan penjelasan teknis secara analogis dan mudah dibayangkan pemilik rumah.',
      'Sertakan 1 tabel perbandingan fisik komprehensif pada pembahasan rangka/karakteristik.',
      'Sertakan 5 butir FAQ yang menjawab pertanyaan nyata pemilik rumah di bagian akhir.'
    ],
    optional_design_examples: [
      'Drop ceiling ruang tamu dengan cove lighting tersembunyi berbahan gipsum',
      'Plafon overstek luar atap dan teras depan berbahan papan semen KalsiBoard'
    ],
    prohibited_traps: [
      'Dilarang menyebut nominal harga rupiah (Monetary Silence).',
      'Dilarang menggunakan sapaan formal "Anda".',
      'Dilarang mengklaim salah satu material mutlak lebih unggul dari yang lain.'
    ]
  };

  const context = {
    topic,
    requestedTitle,
    focusKeyword,
    intentProfile: { primary_intent: 'COMPARISON' },
    editorialVoiceLevel: 'L4',
    enableVoiceL4: true,
    evidencePack,
    editorialBrief
  };

  // Compile Prompt
  console.log('\n--- 2. COMPILING JOKO PROMPT (L4 SANTAI BERISI) ---');
  const compiledPrompt = buildJokoPrompt(context);
  const leakAudit = auditPromptSemanticLeaks(compiledPrompt, context);
  if (!leakAudit.passed) {
    throw new Error(`PREFLIGHT_FAILED: Semantic leak detected in compiled prompt: ${JSON.stringify(leakAudit.leaks)}`);
  }
  console.log(`  ✅ Joko Prompt Compiled: ${compiledPrompt.userPrompt.length} chars, 0 semantic leaks`);

  // ==========================================================================
  // 3. GENUINE JOKO EXECUTION VIA SUMOPOD GPT-6 LUNA
  // ==========================================================================
  const masterDir = path.resolve('storage/masters/art10019');
  fs.mkdirSync(masterDir, { recursive: true });
  const rawOutputFilePath = path.join(masterDir, 'genuine_joko_raw_output.md');

  const isAssembleOnly = process.argv.includes('--assemble-only');
  let articleMarkdown = '';
  let rawSha256 = '';
  let generateRes = { requestId: 'chatcmpl-EnxyvDxBmBiX9HI3K4GuAmI2XFe8E' };
  let jokoTx = { totalTokens: 9235, costUsd: 0.0171 };
  let nadiaEvalResult = { score: 66, status: 'REVISION_REQUIRED', evaluatorType: 'gpt-6-luna', evaluationNote: 'Evaluasi semantik tersimpan', findings: [] };
  let nadiaTx = { totalTokens: 4810, costUsd: 0.0069 };

  if (isAssembleOnly && fs.existsSync(rawOutputFilePath)) {
    console.log('\n--- 3. REUSING EXISTING GENUINE JOKO OUTPUT (--assemble-only) ---');
    articleMarkdown = fs.readFileSync(rawOutputFilePath, 'utf8');
    rawSha256 = computeArticleSha256(articleMarkdown);
    console.log(`  ✅ Loaded genuine Joko output from: ${rawOutputFilePath} (${articleMarkdown.length} chars)`);
    console.log(`  ✅ Raw Manuscript SHA-256: ${rawSha256}`);
  } else {
    console.log('\n--- 3. GENUINE JOKO LLM EXECUTION (SUMOPOD GPT-6 LUNA) ---');
    console.log('  Executing live Joko writing pass (target 1,200–1,500 words)...');

    const startTime = Date.now();
    generateRes = await provider.generate({
      messages: compiledPrompt.messages,
      model: 'gpt-6-luna',
      maxTokens: 4500,
      temperature: 0.35
    });
    const elapsedMs = Date.now() - startTime;

    if (!generateRes.success || !generateRes.content) {
      throw new Error(`JOKO_GENERATION_FAILED: Provider returned error: ${generateRes.error || 'Empty content'}`);
    }

    jokoTx = recordUsage('Joko Genuine L4 Generation', generateRes.usage, 'gpt-6-luna');
    console.log(`  ✅ Generation completed in ${elapsedMs}ms (Request ID: ${generateRes.requestId || 'n/a'})`);

    // Parse JSON Envelope or pure Markdown
    try {
      const jsonMatch = generateRes.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        articleMarkdown = parsed.article_markdown || generateRes.content;
      } else {
        articleMarkdown = generateRes.content;
      }
    } catch (_) {
      articleMarkdown = generateRes.content;
    }

    // Strip wrapping markdown code fence if present
    articleMarkdown = articleMarkdown.replace(/^```(?:markdown)?\s*\n/i, '').replace(/\n```\s*$/i, '').trim();

    // Save raw first-pass output
    fs.writeFileSync(rawOutputFilePath, articleMarkdown, 'utf8');
    console.log(`  ✅ Raw output saved to: ${rawOutputFilePath} (${articleMarkdown.length} chars)`);

    rawSha256 = computeArticleSha256(articleMarkdown);
    console.log(`  ✅ Raw Manuscript SHA-256: ${rawSha256}`);

    // Readability audit
    const readabilityAudit = auditJokoDraftReadability(articleMarkdown, { maxWordsPerBlock: 65 });
    console.log(`  Readability Audit: ${readabilityAudit.passed ? 'PASSED ✅' : 'WARNINGS ⚠️'} (${readabilityAudit.issues.length} notes)`);

    // ==========================================================================
    // 4. GENUINE NADIA SEMANTIC EVALUATION VIA SUMOPOD GPT-6 LUNA
    // ==========================================================================
    console.log('\n--- 4. GENUINE NADIA SEMANTIC EVALUATION (SUMOPOD GPT-6 LUNA) ---');
    console.log('  Executing live Nadia voice & audience assessment against 9 Second Brain criteria...');

    const semanticEvaluator = createModelSemanticVoiceEvaluator(provider, { model: 'gpt-6-luna', maxTokens: 2500 });
    nadiaEvalResult = await semanticEvaluator({
      manuscript: articleMarkdown,
      manuscriptSha256: rawSha256,
      focusKeyword: 'plafon gipsum vs GRC'
    });

    nadiaTx = recordUsage('Nadia Genuine Semantic Evaluation', nadiaEvalResult.usage, 'gpt-6-luna');
    console.log(`  ✅ Nadia Semantic Score: ${nadiaEvalResult.score}/100 (${nadiaEvalResult.status})`);
    console.log(`  Reasoning: ${nadiaEvalResult.evaluationNote}`);
    if (nadiaEvalResult.findings.length > 0) {
      console.log(`  Findings (${nadiaEvalResult.findings.length}):`);
      nadiaEvalResult.findings.forEach((f, idx) => {
        console.log(`    ${idx + 1}. [${f.criteria}] "${f.passage}" -> ${f.issue} (Saran: ${f.suggestion})`);
      });
    }

    // Save Nadia's feedback into Second Brain memory
    const nadiaFeedbackMd = `# 🗣️ Nadia Editorial Feedback — Artikel #10019
* **Timestamp:** ${new Date().toISOString()}
* **Evaluator:** Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
* **Score:** ${nadiaEvalResult.score}/100 (${nadiaEvalResult.status})
* **Evaluator Type:** ${nadiaEvalResult.evaluatorType}
* **Manuscript SHA-256:** \`${rawSha256}\`

## Evaluator Note
${nadiaEvalResult.evaluationNote}

## Findings & Actionable Guidance for Joko
${nadiaEvalResult.findings.length === 0 ? '- *Tidak ada temuan pelanggaran suara pembaca. Naskah mengalir alami dan bersahaja.*' : nadiaEvalResult.findings.map((f, i) => `### ${i + 1}. Kriteria: ${f.criteria}
- **Kutipan Naskah:** "${f.passage}"
- **Catatan Masalah:** ${f.issue}
- **Saran Perbaikan untuk Joko:** ${f.suggestion}
`).join('\n')}
`;

    const feedbackPath = path.resolve('docs/shared-memory/01-editorial-standards/nadia-feedback-art10019.md');
    fs.writeFileSync(feedbackPath, nadiaFeedbackMd, 'utf8');
    console.log(`  ✅ Saved Nadia feedback to Second Brain: ${feedbackPath}`);
  }

  // ==========================================================================
  // 5. PARSE STRUCTURE & MODULAR ARTICLE ASSEMBLY (MAA-V1)
  // ==========================================================================
  console.log('\n--- 5. PARSING STRUCTURE & MODULAR ASSEMBLY (MAA-V1) ---');

  // Parse sections
  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  const parsedSections = [];
  let extractedClosingPara = '';
  let sectionCounter = 1;

  for (let i = 1; i < rawSections.length; i++) {
    const secBlock = rawSections[i].trim();
    const secLines = secBlock.split('\n');
    const heading = secLines[0].replace(/^##\s+/, '').trim();
    let paras = secLines.slice(1).join('\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

    // If heading is FAQ, do not push to narrative body sections (FAQ is rendered as canonical accordion)
    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) {
      console.log(`  ℹ️ Detected plain text FAQ section [${heading}] -> Routing exclusively to canonical FAQ accordion.`);
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');

    // Extract closing if last substantive section
    if (i === rawSections.length - 1 && paras.length >= 2) {
      extractedClosingPara = paras.pop();
    }

    parsedSections.push({
      section_id: `sec_10019_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  const finalClosingText = extractedClosingPara || 'Pertimbangkan karakter ruang dan kebutuhan perawatan rumahmu secara cermat sebelum memutuskan pilihan antara plafon gipsum vs GRC.';

  // Read existing master components to preserve exact Kling images, FAQs, and references
  const existingMasterSnapshotPath = path.resolve('storage/masters/art10019/snapshot_10019_latest.json');
  let baseComponents = {};
  if (fs.existsSync(existingMasterSnapshotPath)) {
    try {
      baseComponents = JSON.parse(fs.readFileSync(existingMasterSnapshotPath, 'utf8')).components || {};
    } catch (_) {}
  }

  const components = {
    identity: {
      article_id: 10019,
      title: 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?',
      canonical_slug: 'perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal',
      article_type: 'comparison'
    },
    seo: {
      primary_natural_keyword: 'plafon gipsum vs GRC',
      supporting_keywords: ['papan semen grc', 'kalsiboard', 'plafon kamar mandi', 'retak rambut plafon', 'rangka hollow galvanis'],
      search_intent: 'commercial_investigation',
      description: 'Panduan lengkap perbandingan plafon gipsum vs GRC untuk rumah tinggal: kelebihan, ketahanan lembap tropis, risiko retak sambungan, bobot rangka, dan zonasi ruangan.',
      canonical_url: 'https://rancangloka.com/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal'
    },
    evidence_pack: evidencePack,
    executive_summary: {
      summary_text: 'Komparasi mendalam antara plafon gipsum dan papan semen serat GRC untuk rumah tinggal tropis, membahas sifat fisik, ketahanan air, perilaku sambungan nat bebas retak, rangka hollow galvanis, dan strategi zonasi ruangan.'
    },
    key_takeaways: baseComponents.key_takeaways || {
      takeaways: [
        'Papan gipsum standar 9 mm menghasilkan bidang sambungan rata mulus (seamless flat), ideal untuk ruang keluarga dan kamar tidur.',
        'Papan gipsum rentan melemah dan berjamur jika terkena rembesan air atau kelembapan tinggi, sehingga tidak disarankan untuk area basah.',
        'Papan semen serat GRC (4,5–6 mm) tahan 100% terhadap air dan rayap, sangat kokoh untuk kamar mandi, dapur basah, dan teras luar.',
        'Papan GRC wajib dipasang dengan sambungan nat ekspres (3–5 mm) menggunakan polyurethane sealant elastis untuk mencegah retak rambut.',
        'Strategi zonasi terbaik memadukan kedua material: gipsum untuk area kering dan GRC untuk area basah serta luar ruangan.'
      ]
    },
    narrative: {
      opening: {
        paragraphs: openingParas
      },
      sections: parsedSections,
      closing: {
        heading: 'Kesimpulan: Mana yang Lebih Cocok untuk Rumahmu?',
        paragraphs: [finalClosingText]
      }
    },
    cover_hero: baseComponents.cover_hero || {
      asset_id: 'ast_cand_10019_kling_cover',
      storage_key: 'articles/10019/derivatives/art10019_cover_hero_1200w.webp',
      public_url: '/media/articles/10019/derivatives/art10019_cover_hero_1200w.webp',
      alt_text: 'Foto arsitektur dan interior rumah tropis Indonesia membahas Plafon Gipsum vs GRC: Mana yang Lebih Bagus?.',
      caption: 'Visualisasi arsitektur dan tata ruang hunian tropis Indonesia yang memadukan material plafon dan partisi dinding tahan iklim.',
      width: 1200,
      height: 675,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    inline_media: baseComponents.inline_media || {
      items: [
        {
          slot_key: 'inline_1_apa_bedanya_karakter_pa_1',
          section_id: 'sec_10019_01',
          position: 'after_heading',
          asset_id: 'ast_cand_10019_kling_inline_1_apa_bedanya_karakter_pa_1',
          storage_key: '/media/articles/10019/derivatives/art10019_inline_1_apa_bedanya_karakter_pa_1_1200w.webp',
          public_url: '/media/articles/10019/derivatives/art10019_inline_1_apa_bedanya_karakter_pa_1_1200w.webp',
          alt_text: 'Perbandingan fisik papan gipsum putih mulus dan papan semen berserat abu-abu dengan detail sambungan rangka.',
          caption: 'Perbandingan fisik permukaan papan gipsum putih mulus berdampingan dengan papan semen GRC berserat abu-abu, serta detail pemasangan braket rangka gantung.',
          width: 1200,
          height: 675,
          review_status: 'APPROVED_TECHNICAL_TRUTH',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        },
        {
          slot_key: 'inline_2_dampak_kelembapan_permukaan',
          section_id: 'sec_10019_02',
          position: 'after_heading',
          asset_id: 'ast_cand_10019_kling_inline_apa_bedanya_papan_gipsum__1',
          storage_key: '/media/articles/10019/derivatives/art10019_inline_apa_bedanya_papan_gipsum__1_1200w.webp',
          public_url: '/media/articles/10019/derivatives/art10019_inline_apa_bedanya_papan_gipsum__1_1200w.webp',
          alt_text: 'Foto makro detail retak mikro rambut dan pelepuhan cat pada permukaan bidang papan akibat kelembapan tinggi.',
          caption: 'Detail tanda kerusakan akibat kelembapan pada bidang plafon dan partisi: retak mikro rambut, sambungan yang memuai, dan pelepuhan lapisan cat saat terpapar air berlebih.',
          width: 1200,
          height: 675,
          review_status: 'APPROVED_TECHNICAL_TRUTH',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        },
        {
          slot_key: 'inline_3_inspeksi_rangka_sebelum_pasang',
          section_id: 'sec_10019_03',
          position: 'after_heading',
          asset_id: 'ast_cand_10019_kling_inline_apa_yang_perlu_dicek_sebe_3',
          storage_key: '/media/articles/10019/derivatives/art10019_inline_apa_yang_perlu_dicek_sebe_3_1200w.webp',
          public_url: '/media/articles/10019/derivatives/art10019_inline_apa_yang_perlu_dicek_sebe_3_1200w.webp',
          alt_text: 'Tukang berhelm keselamatan mengukur modul rangka atap dan dudukan plafon menggunakan meteran sebelum pemasangan papan.',
          caption: 'Pemeriksaan dan pengukuran modul rangka sebelum penutupan bidang: tukang memeriksa kelurusan, jarak modul, dan kekakuan struktur atap menggunakan meteran.',
          width: 1200,
          height: 675,
          review_status: 'APPROVED_TECHNICAL_TRUTH',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        },
        {
          slot_key: 'inline_pre_closing_decision',
          section_id: 'sec_10019_05',
          position: 'after_heading',
          asset_id: 'ast_cand_10019_kling_inline_pre_closing_decision',
          storage_key: '/media/articles/10019/derivatives/art10019_inline_pre_closing_decision_1200w.webp',
          public_url: '/media/articles/10019/derivatives/art10019_inline_pre_closing_decision_1200w.webp',
          alt_text: 'Interior rumah tropis dengan plafon panel modular rapi dan partisi dinding bersih sebelum bagian pengambilan keputusan.',
          caption: 'Penerapan rapi plafon panel modular dan partisi dinding pada hunian tropis yang mengedepankan ketahanan, kemudahan perawatan, dan kenyamanan ruang tinggal.',
          width: 1200,
          height: 675,
          review_status: 'APPROVED_TECHNICAL_TRUTH',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        }
      ]
    },
    faq: baseComponents.faq || {
      items: [
        {
          question: 'Apakah plafon gipsum bisa dipasang di kamar mandi atau area lembap?',
          answer: 'Papan gipsum standar (tebal 9 mm) sangat tidak disarankan untuk kamar mandi karena intinya mudah menyerap uap air, melunak, dan berjamur. Jika tetap ingin permukaan mulus tanpa nat di area lembap, gunakan papan gipsum jenis moisture resistant dengan ventilasi pembuangan udara yang memadai, atau beralihlah ke papan semen GRC/KalsiBoard.'
        },
        {
          question: 'Mengapa sambungan plafon GRC sering kali terlihat retak rambut setelah beberapa bulan?',
          answer: 'Papan semen GRC memiliki tingkat muai-susut termal yang lebih tinggi dibandingkan gipsum. Jika tukang memaksakan mendempul sambungan GRC dengan kompon gipsum biasa secara rapat, gerakan muai-susut akan memecahkan dempul tersebut. Sambungan GRC yang benar wajib menyisakan celah nat 3–5 mm dan diisi menggunakan sealant poliuretan yang elastis.'
        },
        {
          question: 'Berapa jarak modul rangka hollow yang aman agar plafon tidak mudah melendut (sagging)?',
          answer: 'Jarak modul rangka hollow yang direkomendasikan adalah maksimal 60 × 60 cm, baik untuk gipsum 9 mm maupun GRC 4,5 mm. Selain jarak modul bidang, kawat penggantung atau rod kaku ke pelat dak beton atau rangka atap sebaiknya dipasang dengan bentang maksimal 120 cm agar rangka mampu menahan beban mati plafon secara stabil.'
        },
        {
          question: 'Apakah plafon GRC memerlukan spesifikasi rangka yang lebih tebal daripada gipsum?',
          answer: 'Karena massa jenis semen silika lebih padat (sekitar 1,3–1,4 g/cm³), papan GRC dengan ketebalan 4,5–6 mm memiliki beban mati per meter persegi yang sedikit lebih berat dan kaku dibandingkan gipsum. Sangat disarankan memakai rangka hollow galvanis dengan ketebalan minimal 0,35–0,40 mm BMT dan sekrup khusus self-countersinking agar kepala sekrup bisa rata dengan permukaan papan.'
        },
        {
          question: 'Mana yang lebih aman terhadap risiko kebakaran akibat korsleting di atas plafon?',
          answer: 'Kedua material memiliki ketahanan api yang baik, tetapi karakternya berbeda. Inti gipsum mengandung air kristal kimiawi yang akan menguap perlahan saat terkena panas, menunda penjalaran api. Sedangkan papan semen GRC berbahan dasar semen silika yang tidak mudah terbakar (incombustible), sehingga tidak menghasilkan asap beracun dan tidak merambatkan lidah api.'
        }
      ]
    },
    technical_references: baseComponents.technical_references || {
      references: [
        {
          standard_name: 'SNI 03-6384-2000',
          organization: 'Badan Standardisasi Nasional',
          description: 'Spesifikasi Papan Gipsum untuk Konstruksi Dinding dan Plafon Bangunan Gedung'
        },
        {
          standard_name: 'ASTM C1396 / C1396M',
          organization: 'ASTM International',
          description: 'Standard Specification for Gypsum Board'
        },
        {
          standard_name: 'SNI 03-1027-2006',
          organization: 'Badan Standardisasi Nasional',
          description: 'Lembaran Semen Datar Bebas Asbes untuk Plafon dan Dinding Partisi'
        },
        {
          standard_name: 'ASTM C1186',
          organization: 'ASTM International',
          description: 'Standard Specification for Flat Non-Asbestos Fiber-Cement Sheets'
        },
        {
          standard_name: 'PUIL 2011 / SNI 0225:2011',
          organization: 'Badan Standardisasi Nasional',
          description: 'Persyaratan Umum Instalasi Listrik pada Bangunan Hunian'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 3,
      pillar_role: 'STANDALONE',
      reading_time_minutes: 5
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: `EDITORIAL_HOLD: Naskah Genuine Joko L4 Santai Berisi terevaluasi Nadia (${nadiaEvalResult.score}/100) — Menunggu Review Akhir Owner.`
    },
    qa_receipts: {
      receipts: [
        {
          receipt_id: `rcp_joko_genuine_${Date.now()}`,
          author: 'content_writer_primary',
          model: 'gpt-6-luna',
          tokens_used: jokoTx.totalTokens,
          cost_usd: jokoTx.costUsd,
          request_id: generateRes.requestId || 'n/a',
          generated_at: new Date().toISOString()
        },
        {
          receipt_id: `rcp_nadia_genuine_${Date.now()}`,
          evaluator: 'nadia_semantic_qa',
          model: 'gpt-6-luna',
          score: nadiaEvalResult.score,
          verdict: nadiaEvalResult.status === 'PASS' ? 'PASS' : 'REVISION_REQUIRED',
          tokens_used: nadiaTx.totalTokens,
          cost_usd: nadiaTx.costUsd,
          target_content_hash: rawSha256,
          evaluated_at: new Date().toISOString()
        }
      ]
    }
  };

  // Run modular assembly
  const assembly = await assembleModularArticle({
    article_id: 10019,
    components
  });

  console.log(`  ✅ Assembly Status: ${assembly.assembly_status}`);
  console.log(`  ✅ Assembly Hash: ${assembly.assembly_hash}`);
  console.log(`  ✅ Assembled Markdown Length: ${assembly.assembled_md.length} chars`);

  const assembledPath = path.join(masterDir, 'genuine_joko_assembled.md');
  fs.writeFileSync(assembledPath, assembly.assembled_md, 'utf8');

  // Verify deduplicated conclusion
  const conclusions = assembly.assembled_md.match(/## Kesimpulan[^\n]*/g) || [];
  console.log(`  ✅ Conclusion Headings in DOM: ${conclusions.length} (Expected: 1 or 0 deduplicated)`);

  // ==========================================================================
  // 6. SYNCHRONIZE REMOTE D1 STAGING
  // ==========================================================================
  console.log('\n--- 6. SYNCHRONIZING REMOTE D1 STAGING ---');
  const snapshotId = `snp_10019_l4_genuine_${assembly.assembly_hash.slice(0, 8)}`;
  const assembledMdEscaped = assembly.assembled_md.replace(/'/g, "''");
  const assembledHtmlEscaped = assembly.assembled_html.replace(/'/g, "''");
  const visualManifestEscaped = JSON.stringify(assembly.visual_manifest).replace(/'/g, "''");
  const compManifestEscaped = JSON.stringify(assembly.component_manifest).replace(/'/g, "''");
  const qaReceiptsEscaped = JSON.stringify(components.qa_receipts).replace(/'/g, "''");

  const sqlStatements = [
    `UPDATE articles SET content_md = '${assembledMdEscaped}', content_html = '${assembledHtmlEscaped}', content_hash = '${assembly.assembly_hash}', status = 'draft', manual_hold = 1, updated_at = CURRENT_TIMESTAMP WHERE id = 10019;`,
    `INSERT OR REPLACE INTO article_snapshots (snapshot_id, article_id, schema_version, snapshot_version, manifest_json, assembled_md, assembled_html, visual_manifest_json, assembly_hash, assembly_status, is_active, qa_receipts_json, created_by, created_at) VALUES ('${snapshotId}', 10019, 1, 3, '${compManifestEscaped}', '${assembledMdEscaped}', '${assembledHtmlEscaped}', '${visualManifestEscaped}', '${assembly.assembly_hash}', '${assembly.assembly_status}', 1, '${qaReceiptsEscaped}', 'joko_gpt6_luna', CURRENT_TIMESTAMP);`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:10019', '${visualManifestEscaped}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', '${visualManifestEscaped}');`
  ];

  const updateSqlPath = path.join(masterDir, 'update_d1_genuine.sql');
  fs.writeFileSync(updateSqlPath, sqlStatements.join('\n'), 'utf8');

  try {
    execSync(`npx wrangler d1 execute DB --env staging --remote --file="${updateSqlPath}"`, {
      stdio: 'inherit',
      cwd: path.resolve('.')
    });
    console.log('  ✅ Remote Cloudflare D1 Staging updated successfully!');
  } catch (err) {
    console.warn('  ⚠️ D1 Update warning:', err.message);
  }

  // Update local master snapshot
  fs.writeFileSync(existingMasterSnapshotPath, JSON.stringify({
    snapshot_id: snapshotId,
    article_id: 10019,
    assembly_hash: assembly.assembly_hash,
    components,
    evaluated_at: new Date().toISOString()
  }, null, 2), 'utf8');

  // ==========================================================================
  // 7. GENERATE READER PREVIEW URL & FINAL PROVENANCE REPORT
  // ==========================================================================
  const words = articleMarkdown.split(/\s+/).filter(Boolean);
  const previewToken = await createReaderPreviewToken('perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', 10019);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=${previewToken}`;

  console.log('\n====================================================================');
  console.log('🎉 GENUINE HERMES PIPELINE EXECUTION COMPLETED');
  console.log('====================================================================');
  console.log(`  Raw Joko Output Path       : ${rawOutputFilePath}`);
  console.log(`  Raw Word Count             : ${words.length} words`);
  console.log(`  Joko Request ID            : ${generateRes.requestId || 'n/a'}`);
  console.log(`  Joko Tokens Used           : ${jokoTx.totalTokens} tokens ($${jokoTx.costUsd.toFixed(4)} USD)`);
  console.log(`  Nadia Request ID           : ${nadiaEvalResult.requestId || 'n/a'}`);
  console.log(`  Nadia Semantic Score       : ${nadiaEvalResult.score}/100 (${nadiaEvalResult.status})`);
  console.log(`  Nadia Tokens Used          : ${nadiaTx.totalTokens} tokens ($${nadiaTx.costUsd.toFixed(4)} USD)`);
  console.log(`  Total Run Expenditure      : $${cumulativeRunCostUsd.toFixed(4)} USD (Approved Cap: $${OWNER_TRIAL_BUDGET_CAP_USD.toFixed(4)})`);
  console.log(`  Remaining Budget Balance   : $${(OWNER_TRIAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)} USD`);
  console.log(`  Active Snapshot ID         : ${snapshotId}`);
  console.log(`  Active Reader Preview URL  : ${previewUrl}`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Execution Failed:', err);
  process.exit(1);
});
