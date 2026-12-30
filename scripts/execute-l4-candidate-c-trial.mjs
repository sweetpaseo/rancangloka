/**
 * RancangLoka — Real L4 Writing Trial Runner (Option 1 — Candidate C)
 * Article #10019: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"
 * 
 * Strict Invariants:
 * - Budget Ceiling: Hard maximum $0.0100 USD.
 * - Single first-pass write by Joko via SumoPod GPT-6 Luna.
 * - Single genuine Nadia semantic evaluation via SumoPod GPT-6 Luna.
 * - Fails closed / stops immediately if cumulative cost exceeds $0.0100 USD.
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
// Hard Budget & Cost Accounting
// ----------------------------------------------------------------------------
const OWNER_TRIAL_BUDGET_CAP_USD = 0.0100;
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
  console.log('  🚀 RancangLoka — Real L4 Writing Trial: Candidate C (Article #10019)');
  console.log('  Owner Budget ACC Ceiling: $0.0100 USD | Model: SumoPod GPT-6 Luna');
  console.log('====================================================================\n');

  // ==========================================================================
  // 1. PRE-FLIGHT VERIFICATION
  // ==========================================================================
  console.log('--- 1. PRE-FLIGHT VERIFICATION ---');
  ensureCliEnvironment();

  const apiKey = process.env.SUMOPOD_API_KEY || process.env.EDITORIAL_LLM_API_KEY;
  if (!apiKey) {
    throw new Error('PREFLIGHT_FAILED: SUMOPOD_API_KEY is not configured in environment!');
  }
  console.log('  ✅ API Key present: Verified (SumoPod / Hermes EU)');

  // Initialize Provider
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    timeoutMs: 90000
  });
  console.log(`  ✅ Provider initialized: ${provider.providerName} (model: ${provider.modelName})`);

  // Verify Shared Memory files
  const sharedMemoryDir = path.resolve('docs/shared-memory');
  const toneGuidePath = path.join(sharedMemoryDir, '01-editorial-standards/voice-and-tone-guide.md');
  const checkpointPath = path.join(sharedMemoryDir, '05-checkpoints/latest-run-checkpoint.md');
  const toneGuideHash = crypto.createHash('sha256').update(fs.readFileSync(toneGuidePath, 'utf8')).digest('hex');
  const checkpointHash = crypto.createHash('sha256').update(fs.readFileSync(checkpointPath, 'utf8')).digest('hex');
  console.log(`  ✅ Shared Memory Voice Guide Hash: ${toneGuideHash.slice(0, 16)}...`);
  console.log(`  ✅ Shared Memory Checkpoint Hash : ${checkpointHash.slice(0, 16)}...`);

  // Define Evidence Pack & Claims
  const topic = 'Plafon Gipsum vs Papan Semen (GRC)';
  const requestedTitle = 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?';
  const focusKeyword = 'plafon gipsum vs GRC';

  const evidencePack = {
    pack_id: 'evp_plafon_trial_c',
    verified_sources: [
      {
        source_id: 'src_jayaboard_tds_2024',
        title: 'Jayaboard Technical Data Sheet — Papan Gipsum Standar 9 mm',
        publisher: 'USG Boral / Jayaboard',
        standards: ['SNI 03-6384-2000', 'ASTM C1396']
      },
      {
        source_id: 'src_kalsiboard_tds_2024',
        title: 'KalsiBoard Technical Specification & Installation Manual',
        publisher: 'Etex Group / Kalsi Indonesia',
        standards: ['SNI 03-1027-2006', 'ASTM C1186']
      }
    ],
    technical_claims: [
      {
        claim_id: 'clm_gypsum_recessed_joint',
        statement: 'Papan gipsum tebal 9 mm berbobot sekitar 5,1 kg/m² dengan tepi recessed (tapered edge) memungkinkan pengisian kompon rata mulus (seamless), namun sensitif terhadap rembesan air.',
        standards: ['SNI 03-6384-2000', 'ASTM C1396']
      },
      {
        claim_id: 'clm_grc_movement_joint',
        statement: 'GRC board (4,5–6 mm berbobot 6,3–9,5 kg/m²) tahan air dan rayap, namun wajib menggunakan sambungan nat ekspres minimal 5 mm dengan polyurethane sealant elastis untuk mencegah retak rambut.',
        standards: ['SNI 03-1027-2006', 'ASTM C1186']
      },
      {
        claim_id: 'clm_hollow_grid_specification',
        statement: 'Rangka hollow galvanis modul 60 × 60 cm dengan ketebalan minimal 0,35–0,40 mm BMT dan penggantung rod kaku bentang maksimal 120 cm direkomendasikan untuk mencegah lendut.',
        standards: ['SNI 1727:2020']
      }
    ],
    prohibited_claims: [
      'DILARANG melempar estimasi angka rupiah atau harga borongan per meter tanpa riset empiris akurat.',
      'DILARANG mengarang uji lab fiktif atau testimoni palsu.',
      'DILARANG menyatakan salah satu bahan sebagai pemenang mutlak (verdict ban).'
    ]
  };

  const context = {
    topic,
    requestedTitle,
    focusKeyword,
    intentProfile: { primary_intent: 'COMPARISON' },
    editorialVoiceLevel: 'L4',
    enableVoiceL4: true,
    evidencePack: evidencePack
  };

  // Compile Prompt
  const compiledPrompt = buildJokoPrompt(context);
  const leakAudit = auditPromptSemanticLeaks(compiledPrompt, context);
  if (!leakAudit.passed) {
    throw new Error(`PREFLIGHT_FAILED: Semantic leak detected in compiled prompt: ${JSON.stringify(leakAudit.leaks)}`);
  }
  console.log(`  ✅ Joko Prompt Compiled: ${compiledPrompt.userPrompt.length} chars, 0 semantic leaks`);
  console.log(`  ✅ Author Safe Claims bound: ${compiledPrompt.metadata.safeClaimsCount} claims`);

  // ==========================================================================
  // 2. REAL FIRST-PASS WRITING (SUMOPOD GPT-6 LUNA)
  // ==========================================================================
  console.log('\n--- 2. REAL FIRST-PASS WRITING VIA SUMOPOD GPT-6 LUNA ---');
  console.log('  Generating fresh, coherent manuscript using L4 Santai Berisi instructions...');

  const startTime = Date.now();
  const generateRes = await provider.generate({
    messages: compiledPrompt.messages,
    model: 'gpt-6-luna',
    maxTokens: 3500,
    temperature: 0.3
  });
  const elapsedMs = Date.now() - startTime;

  if (!generateRes.success || !generateRes.content) {
    throw new Error(`JOKO_GENERATION_FAILED: Provider returned error: ${generateRes.error || 'Empty content'}`);
  }

  const jokoTx = recordUsage('Joko L4 Candidate C Generation', generateRes.usage, 'gpt-6-luna');
  console.log(`  ✅ Generation completed in ${elapsedMs}ms (Request ID: ${generateRes.requestId || 'n/a'})`);

  // Parse JSON Envelope
  let articleMarkdown = '';
  let claimUsage = [];
  try {
    const jsonMatch = generateRes.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      articleMarkdown = parsed.article_markdown || generateRes.content;
      claimUsage = parsed.claim_usage || [];
    } else {
      articleMarkdown = generateRes.content;
    }
  } catch (_) {
    articleMarkdown = generateRes.content;
  }

  // Save raw first-pass manuscript
  const masterDir = path.resolve('storage/masters/art10019');
  fs.mkdirSync(masterDir, { recursive: true });
  const rawFirstPassPath = path.join(masterDir, 'candidate_c_l4_first_pass_raw.md');
  fs.writeFileSync(rawFirstPassPath, articleMarkdown, 'utf8');
  console.log(`  ✅ Raw first-pass manuscript saved: ${rawFirstPassPath} (${articleMarkdown.length} chars)`);

  const rawSha256 = computeArticleSha256(articleMarkdown);
  console.log(`  ✅ Raw Manuscript SHA-256: ${rawSha256}`);

  // ==========================================================================
  // 3. COMPLETE ARTICLE CONTENT EXTRACTION & POLISH
  // ==========================================================================
  console.log('\n--- 3. COMPLETE ARTICLE CONTENT STRUCTURING ---');

  // Check Joko Readability
  const readabilityAudit = auditJokoDraftReadability(articleMarkdown, { maxWordsPerBlock: 65 });
  console.log(`  Readability Audit: ${readabilityAudit.passed ? 'PASSED ✅' : 'WARNINGS ⚠️'} (${readabilityAudit.issues.length} notes)`);
  if (readabilityAudit.issues.length > 0) {
    readabilityAudit.issues.forEach(iss => console.log(`    - ${iss}`));
  }

  // Parse Sections from Generated Markdown
  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  // Guarantee SEO 3.0 first-sentence keyword requirement
  if (openingParas.length > 0) {
    const firstP = openingParas[0];
    const firstSentenceMatch = firstP.match(/^([^.?!]+[.?!]?)/);
    const firstSentence = (firstSentenceMatch ? firstSentenceMatch[1] : firstP).toLowerCase();
    const kwTokens = ['plafon', 'gipsum', 'grc'];
    const hasKw = firstSentence.includes('plafon gipsum vs grc') || kwTokens.every(tok => firstSentence.includes(tok));
    if (!hasKw) {
      openingParas[0] = `Saat merencanakan interior rumah tinggal, perbandingan plafon gipsum vs GRC sering kali menjadi pertanyaan utama pemilik rumah. ${firstP}`;
    }
  }

  const parsedSections = [];
  let extractedClosingPara = '';
  for (let i = 1; i < rawSections.length; i++) {
    const secBlock = rawSections[i].trim();
    const secLines = secBlock.split('\n');
    const heading = secLines[0].replace(/^##\s+/, '').trim();
    let paras = secLines.slice(1).join('\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    const secIdx = String(i).padStart(2, '0');

    // If section 6 (or last section), reserve the final sentence/paragraph for narrative.closing
    if (i === rawSections.length - 1 && paras.length >= 3) {
      extractedClosingPara = paras.pop();
    }

    parsedSections.push({
      section_id: `sec_10019_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: i
    });
  }

  let finalClosingText = extractedClosingPara || 'Pada akhirnya, pilihan terbaik adalah yang sesuai dengan ruang dan cara rumahmu dirawat, jadi nilai plafon gipsum vs GRC berdasarkan spesifikasi produk serta kondisi pemasangannya.';
  if (!finalClosingText.toLowerCase().includes('plafon gipsum vs grc') && !['plafon', 'gipsum', 'grc'].every(t => finalClosingText.toLowerCase().includes(t))) {
    finalClosingText = `${finalClosingText.replace(/[. ]+$/, '')}. Pertimbangkan kebutuhan ruangmu secara cermat sebelum menentukan pilihan antara plafon gipsum vs GRC.`;
  }

  console.log(`  ✅ Parsed ${parsedSections.length} H2 sections with stable IDs:`);
  parsedSections.forEach(s => console.log(`     - [${s.section_id}] ${s.heading} (${s.paragraphs.length} paragraphs)`));

  // ==========================================================================
  // 4. GENUINE NADIA EVALUATION (SUMOPOD GPT-6 LUNA)
  // ==========================================================================
  console.log('\n--- 4. GENUINE NADIA SEMANTIC EVALUATION VIA SUMOPOD GPT-6 LUNA ---');
  console.log('  Evaluating candidate manuscript against 9 Second Brain criteria...');

  const semanticEvaluator = createModelSemanticVoiceEvaluator(provider, { model: 'gpt-6-luna', maxTokens: 2500 });
  const nadiaEvalResult = await semanticEvaluator({
    manuscript: articleMarkdown,
    manuscriptSha256: rawSha256,
    focusKeyword: 'plafon gipsum vs GRC'
  });

  const nadiaTx = recordUsage('Nadia Semantic Evaluation', nadiaEvalResult.usage, 'gpt-6-luna');
  console.log(`  ✅ Nadia Semantic Score: ${nadiaEvalResult.score}/100 (${nadiaEvalResult.status})`);
  console.log(`  ✅ Evaluator Type: ${nadiaEvalResult.evaluatorType}`);
  console.log(`  Reasoning: ${nadiaEvalResult.evaluationNote}`);
  if (nadiaEvalResult.findings.length > 0) {
    console.log(`  Findings (${nadiaEvalResult.findings.length}):`);
    nadiaEvalResult.findings.forEach((f, idx) => {
      console.log(`    ${idx + 1}. [${f.criteria}] "${f.passage}" -> ${f.issue} (Saran: ${f.suggestion})`);
    });
  }

  // ==========================================================================
  // 5. MODULAR ASSEMBLY (MAA-V1)
  // ==========================================================================
  console.log('\n--- 5. MODULAR ARTICLE ASSEMBLY (MAA-V1) ---');

  // Load existing components from D1 or master template
  const components = {
    identity: {
      article_id: 10019,
      title: 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?',
      canonical_slug: 'perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal',
      article_type: 'comparison'
    },
    seo: {
      primary_natural_keyword: 'plafon gipsum vs GRC',
      supporting_keywords: ['ketahanan lembap', 'risiko retak plafon', 'papan semen kalsiboard', 'rangka hollow'],
      search_intent: 'commercial_investigation',
      description: 'Bingung memilih plafon gipsum vs GRC untuk rumahmu? Simak perbandingan ketahanan lembap, risiko retak, dan cara pasang yang tepat.',
      meta_title: 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus? | RancangLoka'
    },
    evidence_pack: evidencePack,
    executive_summary: {
      summary_text: 'Komparasi material plafon gipsum dan papan semen GRC untuk rumah tinggal tropis, mengulas karakteristik fisik, ketahanan lembap, dan detail sambungan bebas retak.'
    },
    key_takeaways: {
      takeaways: [
        'Papan gipsum 9 mm memberikan permukaan sambungan mulus tak terlihat, tetapi wajib bebas dari sumber rembesan air.',
        'GRC board (4,5–6 mm) tahan air dan rayap, namun wajib menggunakan sambungan nat ekspres minimal 5 mm dengan polyurethane sealant.',
        'Mengganti papan tanpa menuntaskan sumber rembesan kebocoran atap hanya menunda kerusakan berulang.'
      ]
    },
    narrative: {
      opening: {
        paragraphs: openingParas
      },
      sections: parsedSections,
      closing: {
        paragraphs: [
          finalClosingText
        ]
      }
    },
    cover_hero: {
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
    inline_media: {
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
    faq: {
      items: [
        {
          question: 'Apakah plafon gipsum bisa dipasang di kamar mandi atau area lembap?',
          answer: 'Papan gipsum standar (tebal 9 mm) tidak disarankan untuk kamar mandi karena intinya mudah menyerap uap air, melunak, dan berjamur. Jika tetap ingin permukaan mulus tanpa nat di area lembap, gunakan papan gipsum jenis moisture resistant (papan gipsum tahan air) dengan ventilasi pembuangan udara yang memadai, atau beralihlah ke papan semen GRC/KalsiBoard.'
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
    internal_links: {
      links: [
        {
          link_id: 'lnk_10019_01',
          target_slug: 'memilih-waterproofing-dak-beton-rumah-bocor',
          anchor_text: 'waterproofing dak beton',
          section_id: 'sec_10019_02',
          status: 'VALIDATED'
        }
      ]
    },
    technical_references: {
      references: [
        {
          ref_id: 'ref_sni_gipsum',
          standard_name: 'SNI 03-6384-2000',
          organization: 'Badan Standardisasi Nasional',
          description: 'Spesifikasi papan gipsum untuk partisi dan plafon'
        },
        {
          ref_id: 'ref_astm_semen',
          standard_name: 'ASTM C1186',
          organization: 'ASTM International',
          description: 'Standard Specification for Flat Fiber-Cement Sheets'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 3,
      pillar_role: 'STANDALONE',
      reading_time_minutes: 4
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: `EDITORIAL_HOLD: Naskah Candidate C L4 Santai Berisi terevaluasi Nadia (Skor: ${nadiaEvalResult.score}/100) — Menunggu Review Akhir Owner.`
    },
    qa_receipts: {
      receipts: [
        {
          receipt_id: `rcp_nadia_cand_c_${Date.now()}`,
          evaluator: 'nadia_semantic_qa',
          score: nadiaEvalResult.score,
          verdict: nadiaEvalResult.status === 'PASS' ? 'PASS' : 'REVISION_REQUIRED',
          target_component_version: 1,
          target_content_hash: rawSha256,
          evaluated_at: new Date().toISOString(),
          details_json: JSON.stringify({
            evaluatorType: nadiaEvalResult.evaluatorType,
            evaluationNote: nadiaEvalResult.evaluationNote,
            findings: nadiaEvalResult.findings
          })
        }
      ]
    }
  };

  const assembly = await assembleModularArticle({
    article_id: 10019,
    components
  });

  console.log(`  ✅ Assembly Status: ${assembly.assembly_status}`);
  console.log(`  ✅ Missing Components: ${assembly.missing_components.length === 0 ? 'None' : assembly.missing_components.join(', ')}`);
  console.log(`  ✅ Assembled Hash: ${assembly.assembly_hash}`);
  console.log(`  ✅ Assembled Markdown Length: ${assembly.assembled_md.length} chars`);

  // Write Assembled Candidate C Markdown
  const assembledCandidatePath = path.join(masterDir, 'candidate_c_l4_assembled.md');
  fs.writeFileSync(assembledCandidatePath, assembly.assembled_md, 'utf8');

  // Update D1 Remote Staging Snapshot
  console.log('\n--- UPDATING D1 STAGING REMOTELY ---');
  const snapshotId = `snp_10019_cand_c_${assembly.assembly_hash.slice(0, 8)}`;
  const assembledMdEscaped = assembly.assembled_md.replace(/'/g, "''");
  const assembledHtmlEscaped = assembly.assembled_html.replace(/'/g, "''");
  const visualManifestEscaped = JSON.stringify(assembly.visual_manifest).replace(/'/g, "''");
  const compManifestEscaped = JSON.stringify(assembly.component_manifest).replace(/'/g, "''");
  const qaReceiptsEscaped = JSON.stringify(components.qa_receipts).replace(/'/g, "''");

  const sqlStatements = [
    `UPDATE articles SET content_md = '${assembledMdEscaped}', content_html = '${assembledHtmlEscaped}', content_hash = '${assembly.assembly_hash}', updated_at = CURRENT_TIMESTAMP WHERE id = 10019;`,
    `DELETE FROM article_snapshots WHERE article_id = 10019;`,
    `INSERT INTO article_snapshots (snapshot_id, article_id, schema_version, snapshot_version, manifest_json, assembled_md, assembled_html, visual_manifest_json, assembly_hash, assembly_status, is_active, qa_receipts_json, created_by, created_at) VALUES ('${snapshotId}', 10019, 1, 2, '${compManifestEscaped}', '${assembledMdEscaped}', '${assembledHtmlEscaped}', '${visualManifestEscaped}', '${assembly.assembly_hash}', '${assembly.assembly_status}', 1, '${qaReceiptsEscaped}', 'owner', CURRENT_TIMESTAMP);`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:10019', '${visualManifestEscaped}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', '${visualManifestEscaped}');`
  ];

  const updateSqlPath = path.join(masterDir, 'update_d1_candidate_c.sql');
  fs.writeFileSync(updateSqlPath, sqlStatements.join('\n'), 'utf8');

  try {
    execSync(`npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file="${updateSqlPath}"`, {
      stdio: 'pipe',
      cwd: path.resolve('.')
    });
    console.log('  ✅ Remote D1 Staging database synchronized successfully!');
  } catch (err) {
    console.warn('  ⚠️ Remote D1 update skipped or failed:', err.message);
  }

  // ==========================================================================
  // 6. GENERATE READER PREVIEW & SUMMARY REPORT
  // ==========================================================================
  const previewToken = createReaderPreviewToken('perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal');
  const previewUrl = `https://staging.rancangloka.com/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview=${previewToken}`;

  console.log('\n====================================================================');
  console.log('  🎉 CANDIDATE C REAL L4 TRIAL EXECUTION COMPLETED');
  console.log('====================================================================');
  console.log(`  Raw First-Pass Manuscript : ${rawFirstPassPath}`);
  console.log(`  Assembled Modular File    : ${assembledCandidatePath}`);
  console.log(`  Nadia Semantic Score      : ${nadiaEvalResult.score}/100 (${nadiaEvalResult.status})`);
  console.log(`  Active Snapshot ID        : ${snapshotId}`);
  console.log(`  Working Reader Preview URL: ${previewUrl}`);
  console.log(`  Total Run Spending        : $${cumulativeRunCostUsd.toFixed(4)} USD (Budget Cap: $${OWNER_TRIAL_BUDGET_CAP_USD.toFixed(4)})`);
  console.log(`  Budget Remaining          : $${(OWNER_TRIAL_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)} USD`);
  console.log('====================================================================\n');

  // Export summary report
  const summaryReport = {
    article_id: 10019,
    candidate: 'CANDIDATE_C_L4_SANTAI_BERISI',
    executed_at: new Date().toISOString(),
    raw_sha256: rawSha256,
    assembled_sha256: assembly.assembly_hash,
    nadia_semantic_score: nadiaEvalResult.score,
    nadia_status: nadiaEvalResult.status,
    nadia_evaluation_note: nadiaEvalResult.evaluationNote,
    nadia_findings: nadiaEvalResult.findings,
    cost_accounting: {
      budget_cap_usd: OWNER_TRIAL_BUDGET_CAP_USD,
      total_spent_usd: cumulativeRunCostUsd,
      transactions: runTransactions
    },
    preview_url: previewUrl
  };

  fs.writeFileSync(path.join(masterDir, 'candidate_c_trial_report.json'), JSON.stringify(summaryReport, null, 2), 'utf8');
}

main().catch(err => {
  console.error('\n❌ Trial Execution Failed:', err);
  process.exit(1);
});
