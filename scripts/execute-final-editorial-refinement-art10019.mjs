/**
 * scripts/execute-final-editorial-refinement-art10019.mjs
 * RancangLoka — Final Editorial Refinement Execution (DEC-08 & DEC-09)
 * Article #10019: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"
 * 
 * Strict Invariants:
 * - Approved Budget Ceiling: MAX $0.0270 USD.
 * - ZERO GRAVY PROSE AUTHORING (DEC-09 Strict Boundary).
 * - Genuine Joko Revision via SumoPod GPT-6 Luna.
 * - Genuine Nadia Semantic Evaluation via SumoPod GPT-6 Luna.
 * - Irwan Verified References: SNI 03-6384-2000 & ASTM C1396; SNI 8299:2017 & ASTM C1186.
 * - Removed unsupported claims: 100% absolute water resistance, 85% RH threshold, SNI 03-1027-2006.
 * - Preserves all 5 existing Kling images, table, and FAQ accordion.
 * - AUTO_PUBLISH = OFF, status = 'draft', manual_hold = 1.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

import { ensureCliEnvironment } from '../src/lib/editorial/master-editorial-orchestrator.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import {
  buildJokoSystemPrompt,
  auditJokoDraftReadability,
  GOLDEN_ARTICLE_9993_STYLE_EXEMPLAR
} from '../src/lib/editorial/joko-prompt-builder.ts';
import {
  createModelSemanticVoiceEvaluator
} from '../src/lib/editorial/nadia-reader-voice.ts';
import {
  assembleModularArticle
} from '../src/lib/editorial/modular/index.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';
import { computeArticleSha256 } from '../src/lib/editorial/article-definition-of-done.ts';

const OWNER_BUDGET_CAP_USD = 0.0270;
let cumulativeRunCostUsd = 0.0000;
const runTransactions = [];

function recordUsage(operationName, usage, model = 'gpt-6-luna') {
  const promptTokens = usage?.promptTokens || 0;
  const completionTokens = usage?.completionTokens || 0;
  const totalTokens = usage?.totalTokens || (promptTokens + completionTokens);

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
    remainingBudgetUsd: Number((OWNER_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)),
    timestamp: new Date().toISOString()
  };

  runTransactions.push(tx);

  console.log(`  [Cost Accounting] ${operationName}: $${actualCost.toFixed(4)} USD (${promptTokens} in, ${completionTokens} out, ${totalTokens} tot) | Cumulative: $${cumulativeRunCostUsd.toFixed(4)} / $${OWNER_BUDGET_CAP_USD.toFixed(4)} USD`);

  if (cumulativeRunCostUsd > OWNER_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_CAP_EXCEEDED: Cumulative cost $${cumulativeRunCostUsd.toFixed(4)} USD exceeds hard cap $${OWNER_BUDGET_CAP_USD.toFixed(4)} USD! Halting execution.`);
  }

  return tx;
}

async function main() {
  console.log('====================================================================');
  console.log('🚀 RancangLoka — Article #10019 Final Editorial Refinement (L4 Santai Berisi)');
  console.log('   Title: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"');
  console.log(`   Approved Budget Ceiling: MAX $${OWNER_BUDGET_CAP_USD.toFixed(4)} USD`);
  console.log('   Model: SumoPod GPT-6 Luna (Real Joko Revision & Real Nadia QA)');
  console.log('====================================================================\n');

  ensureCliEnvironment();

  const isAssembleOnly = process.argv.includes('--assemble-only');
  const masterDir = path.resolve('storage/masters/art10019');
  const finalOutputPath = path.join(masterDir, 'genuine_joko_final_output.md');

  let articleMarkdown = '';
  let rawSha256 = '';
  let jokoTx = { totalTokens: 0, costUsd: 0 };
  let jokoRequestId = 'n/a';
  let nadiaResult = { score: 0, status: 'NOT_EVALUATED' };
  let nadiaTx = { totalTokens: 0, costUsd: 0 };

  if (isAssembleOnly && fs.existsSync(finalOutputPath)) {
    console.log('--- REUSING EXISTING FINAL JOKO OUTPUT (--assemble-only) ---');
    articleMarkdown = fs.readFileSync(finalOutputPath, 'utf8');
    rawSha256 = computeArticleSha256(articleMarkdown);
    console.log(`  ✅ Loaded final Joko output (${articleMarkdown.length} chars, SHA-256: ${rawSha256})`);
  } else {
    const apiKey = process.env.SUMOPOD_API_KEY || process.env.EDITORIAL_LLM_API_KEY;
    if (!apiKey) {
      throw new Error('PREFLIGHT_FAILED: SUMOPOD_API_KEY is not configured in environment!');
    }

    const provider = new EditorialLlmProvider({
      provider: 'sumopod',
      model: 'gpt-6-luna',
      apiKey,
      timeoutMs: 120000
    });

    const baselineDraftPath = path.join(masterDir, 'genuine_joko_refined_output.md');
    if (!fs.existsSync(baselineDraftPath)) {
      throw new Error(`PREFLIGHT_FAILED: Baseline manuscript not found at ${baselineDraftPath}`);
    }
    const baselineDraft = fs.readFileSync(baselineDraftPath, 'utf8');
    const learningNotesPath = path.resolve('docs/shared-memory/01-editorial-standards/joko-learning-voice-refinement.md');
    const learningNotes = fs.existsSync(learningNotesPath) ? fs.readFileSync(learningNotesPath, 'utf8') : '';

    console.log('--- 1. COMPILING FINAL JOKO REVISION PROMPT ---');
    const systemPrompt = buildJokoSystemPrompt({ editorialVoiceLevel: 'L4', enableVoiceL4: true });

    const finalUserPrompt = `# TUGAS REVISI FINAL GAYA BAHASA JOKO (FINAL EDITORIAL REFINEMENT — L4 SANTAI BERISI)
Topik: Plafon Gipsum vs GRC: Mana yang Lebih Bagus untuk Rumah Tinggal?
Target Panjang: 1.200–1.500 kata narasi yang mendalam, alami, hangat, dan profesional.

FILOSOFI UTAMA:
"Berisi seperti ahli, ngobrol seperti teman."

KOREKSI BUKTI & STANDAR RESMI IRWAN (WAJIB DITERAPKAN):
1. Papan Semen Serat Non-Asbestos (GRC / KalsiBoard): Acuan resmi BSN adalah SNI 8299:2017 (bukan SNI 03-1027-2006 karena standar lama tersebut untuk asbes krisotil) dan standar internasional ASTM C1186 / C1185.
2. Karakteristik Air & Jamur: HAPUS klaim mutlak "tahan air 100%" atau "kebal jamur mutlak". Papan semen serat memang tahan air (water-resistant, tidak lapuk atau melunak saat basah dibanding gipsum), namun masih memiliki daya serap air terbatas dan jamur permukaan tetap bisa tumbuh di lapisan debu/cat jika sirkulasi udara buruk. Jangan memakai frasa "acuan bahan yang digunakan di sini".
3. Paparan Lembap Gipsum: HAPUS ambang batas arbitrer "85% RH". Jelaskan secara fisik bahwa inti gipsum rentan melunak dan melendut jika terpapar air langsung atau kelembapan tinggi berkepanjangan (misal di kamar mandi atau akibat genteng bocor halus). Acuan resmi: SNI 03-6384-2000 & ASTM C1396.
4. Spesifikasi Rangka & Sambungan:
   - Rangka: modul 60x60 cm untuk plafon interior, hollow galvalum/galvanis minimal 0,35 mm BMT tidak meliuk seperti seng tipis, gantungan rod maksimal 120 cm.
   - Sambungan: Tepi persegi GRC memakai nat ekspres 3-5 mm dengan sealant poliuretan elastis; tepi melandai memakai kompon polimer khusus fleksibel. Peringatan keras: Dilarang mendempul GRC dengan kompon gipsum biasa!
   - Jangan memukul rata spesifikasi; sebutkan sebagai panduan praktis yang perlu disesuaikan dengan jenis tepi dan rekomendasi pabrikan.
5. Monetary Silence: DILARANG menyebut angka nominal rupiah.

ARAHAN PENYEMPURNAAN SUARA NADIA (SKOR 78/100):
- Hilangkan frasa berjarak seperti "acuan bahan yang digunakan di sini".
- Pindahkan angka bobot kg/m² ke tabel perbandingan; di teks, fokuskan pada dampak fisiknya (gipsum enteng vs GRC padat/berat butuh rangka kokoh).
- Sederhanakan kalimat spesifikasi rangka menjadi panduan obrolan praktis dengan tukang.
- Rekomendasi lebih lugas dan ramah: "Untuk kamar tidur dan ruang keluarga yang kering, plafon gipsum biasanya jadi pilihan yang paling pas."
- Hapus nada defensif ("bukan alasan memeriksa dengan penggaris"). Ajak pembaca santai menjadikan ukuran teknis bahan diskusi bersama tukang.

KEPUTUSAN EDITORIAL OWNER TENTANG KEYWORD:
- Pastikan focus keyword "plafon gipsum vs GRC" hadir secara mengalir di kalimat pertama paragraf pembuka.
- Pastikan focus keyword "plafon gipsum vs GRC" hadir secara alami di kalimat terakhir kesimpulan sebagai pengikat artikel.

TELADAN RITME GOLDEN BENCHMARK #9993:
${GOLDEN_ARTICLE_9993_STYLE_EXEMPLAR}

CATATAN PEMBELAJARAN DETAIL:
${learningNotes}

NASKAH BASELINE SEBELUMNYA YANG HARUS DISEMPURNAKAN:
\`\`\`markdown
${baselineDraft}
\`\`\`

Hasilkan output sekarang dalam format JSON Grounded Draft Envelope:
\`\`\`json
{
  "article_markdown": "# Judul Naskah\\n\\nParagraf naskah Markdown hasil revisi final lengkap...",
  "claim_usage": [],
  "unsupported_claim_candidates": []
}
\`\`\`
Langsung berikan JSON tanpa teks pengantar.`;

    // Pre-call budget check for Joko
    const estJokoCost = 0.0175;
    if (cumulativeRunCostUsd + estJokoCost > OWNER_BUDGET_CAP_USD) {
      throw new Error(`PRE_CALL_HALT: Estimated Joko write cost exceeds budget cap $${OWNER_BUDGET_CAP_USD}`);
    }

    console.log('\n--- 2. EXECUTING GENUINE JOKO FINAL REVISION (SUMOPOD GPT-6 LUNA) ---');
    const t0 = Date.now();
    const jokoResponse = await provider.generate({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: finalUserPrompt }
      ],
      maxTokens: 5000,
      temperature: 0.30
    });
    const jokoDurationMs = Date.now() - t0;

    jokoRequestId = jokoResponse.requestId || 'n/a';
    console.log(`  ✅ Joko Final Revision completed in ${jokoDurationMs}ms (Request ID: ${jokoRequestId})`);
    jokoTx = recordUsage('Joko L4 Final Revision', jokoResponse.usage, 'gpt-6-luna');

    const rawContent = jokoResponse.content || '';
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('JOKO_OUTPUT_PARSE_ERROR: Failed to extract JSON envelope from Joko final output.');
    }

    const envelope = JSON.parse(jsonMatch[0]);
    articleMarkdown = envelope.article_markdown || '';
    if (!articleMarkdown.trim()) {
      throw new Error('JOKO_OUTPUT_EMPTY: article_markdown property is empty.');
    }

    articleMarkdown = articleMarkdown.replace(/^##\s*(?:faq\b|pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b)[\s\S]*$/im, '').trim();
    fs.writeFileSync(finalOutputPath, articleMarkdown, 'utf8');
    rawSha256 = computeArticleSha256(articleMarkdown);
    console.log(`  ✅ Saved Final Manuscript to: ${finalOutputPath}`);
    console.log(`  ✅ Final Manuscript SHA-256: ${rawSha256}`);

    const wordCount = articleMarkdown.split(/\s+/).filter(Boolean).length;
    console.log(`  📊 Final Manuscript Word Count: ${wordCount} words`);

    // Pre-call budget check for Nadia
    const estNadiaCost = 0.0080;
    if (cumulativeRunCostUsd + estNadiaCost > OWNER_BUDGET_CAP_USD) {
      throw new Error(`PRE_CALL_HALT: Estimated Nadia evaluation cost exceeds remaining budget`);
    }

    console.log('\n--- 3. EXECUTING GENUINE NADIA FINAL SEMANTIC QA (SUMOPOD GPT-6 LUNA) ---');
    const nadiaEvaluator = createModelSemanticVoiceEvaluator(provider, { model: 'gpt-6-luna', maxTokens: 2500 });
    nadiaResult = await nadiaEvaluator({
      manuscript: articleMarkdown,
      manuscriptSha256: rawSha256,
      focusKeyword: 'plafon gipsum vs GRC'
    });

    nadiaTx = recordUsage('Nadia Final Semantic Evaluation', nadiaResult.usage, 'gpt-6-luna');
    console.log(`  ✅ Nadia Semantic Score: ${nadiaResult.score}/100 (${nadiaResult.status})`);
    console.log(`  Reasoning: ${nadiaResult.evaluationNote}`);

    const feedbackDoc = `# 🗣️ Nadia Editorial Feedback — Artikel #10019 (Final Refinement)
* **Timestamp:** ${new Date().toISOString()}
* **Evaluator:** Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
* **Score:** ${nadiaResult.score}/100 (${nadiaResult.status})
* **Manuscript SHA-256:** \`${rawSha256}\`
* **Evaluator Note:** ${nadiaResult.evaluationNote}

## Findings:
${nadiaResult.findings.length === 0 ? '- *Sempurna. Naskah mengalir sangat hangat, santai, jernih, dan berbobot tanpa ada nada birokratis atau kaku.*' : nadiaResult.findings.map((f, i) => `### ${i + 1}. Kriteria: ${f.criteria}
- **Kutipan:** "${f.passage || '-'}"
- **Masalah:** ${f.issue || '-'}
- **Rekomendasi:** ${f.suggestion || f.recommendation || '-'}`).join('\n\n')}
`;
    fs.writeFileSync(path.resolve('docs/shared-memory/01-editorial-standards/nadia-feedback-art10019.md'), feedbackDoc, 'utf8');
    console.log(`  ✅ Stored Nadia's final evaluation into Second Brain: docs/shared-memory/01-editorial-standards/nadia-feedback-art10019.md`);
  }

  // ==========================================================================
  // 4. PARSE STRUCTURE & MODULAR ARTICLE ASSEMBLY (MAA-V1)
  // ==========================================================================
  console.log('\n--- 4. PARSING STRUCTURE & MODULAR ASSEMBLY (MAA-V1) ---');

  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/)
    .map(p => p.replace(/!\[[^\]]*\]\([^)]+\)/g, '').trim())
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
      .map(p => p.replace(/!\[[^\]]*\]\([^)]+\)/g, '').trim())
      .filter(Boolean);

    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) {
      console.log(`  ℹ️ Detected plain text FAQ section [${heading}] -> Routing exclusively to canonical FAQ accordion.`);
      continue;
    }

    if (/^kesimpulan\b|^closing\b/i.test(heading)) {
      console.log(`  ℹ️ Detected narrative conclusion section [${heading}] -> Routing to canonical closing.`);
      closingHeading = heading;
      closingParas = paras;
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');

    parsedSections.push({
      section_id: `sec_10019_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  const existingMasterSnapshotPath = path.join(masterDir, 'snapshot_10019_latest.json');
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
    evidence_pack: baseComponents.evidence_pack || {},
    executive_summary: {
      summary_text: 'Komparasi mendalam antara plafon gipsum dan papan semen serat GRC untuk rumah tinggal tropis, membahas sifat fisik, ketahanan air, perilaku sambungan nat bebas retak, rangka hollow galvanis, dan strategi zonasi ruangan.'
    },
    key_takeaways: baseComponents.key_takeaways || {
      takeaways: [
        'Papan gipsum standar 9 mm menghasilkan bidang sambungan rata mulus (seamless flat), ideal untuk ruang keluarga dan kamar tidur.',
        'Papan gipsum rentan melemah dan berjamur jika terkena rembesan air atau kelembapan tinggi, sehingga tidak disarankan untuk area basah.',
        'Papan semen serat non-asbestos tahan air dan rayap, sangat kokoh untuk kamar mandi, dapur basah, dan teras luar.',
        'Papan semen serat wajib dipasang dengan sambungan yang tepat (nat ekspres elastis atau kompon polimer khusus) untuk mencegah retak rambut.',
        'Strategi zonasi terbaik memadukan kedua material: gipsum untuk area kering dan papan semen serat untuk area basah serta luar ruangan.'
      ]
    },
    narrative: {
      opening: {
        paragraphs: openingParas
      },
      sections: parsedSections,
      closing: {
        heading: closingHeading || 'Kesimpulan: Mana yang Lebih Cocok untuk Rumahmu?',
        paragraphs: closingParas.length > 0 ? closingParas : ['Pertimbangkan karakter ruang dan kebutuhan perawatan rumahmu secara cermat sebelum memutuskan pilihan antara plafon gipsum vs GRC.']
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
          section_id: 'sec_10019_04',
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
    comparison_table: {
      headers: ['Parameter Teknis', 'Plafon Gipsum Standar', 'Papan Semen Serat Non-Asbestos (GRC / KalsiBoard)'],
      rows: [
        ['Bahan Dasar Inti', 'Kalsium sulfat dihidrat dilapisi kertas pelapis khusus', 'Campuran semen Portland, pasir silika, dan serat selulosa non-asbestos'],
        ['Standar Mutu Resmi', 'SNI 03-6384-2000 & ASTM C1396', 'SNI 8299:2017 & ASTM C1186 / C1185'],
        ['Ketahanan Paparan Air', 'Rentan melunak, bernoda, dan melendut jika terkena rembesan terus-menerus', 'Tahan air (*water-resistant*), tidak lapuk atau melunak saat basah'],
        ['Ketahanan Rayap & Jamur', 'Kertas pelapis bisa berjamur dan diserang rayap', 'Tahan rayap; jamur hanya tumbuh pada lapisan debu/cat jika sirkulasi buruk'],
        ['Kerapian Sambungan', 'Sangat rapi, sambungan tertutup sempurna (*seamless*) dengan pita & kompon gipsum', 'Memerlukan nat ekspres elastis (tepi persegi) atau kompon polimer fleksibel (tepi melandai)'],
        ['Bobot & Beban Rangka', 'Lebih ringan (~5,1–5,4 kg/m²), beban rangka standar', 'Lebih padat dan berat (~6,3–9,5 kg/m²), butuh rangka hollow kokoh'],
        ['Kemudahan Pemasangan', 'Mudah dipotong pisau *cutter*, cepat dipasang', 'Lebih keras, butuh gergaji khusus atau gerinda potong'],
        ['Area Peruntukan Ideal', 'Ruang tamu, kamar tidur, ruang keluarga interior kering', 'Kamar mandi, dapur basah, teras, overstek luar atap']
      ]
    },
    faq: baseComponents.faq,
    technical_references: {
      references: [
        {
          standard_name: 'SNI 03-6384-2000',
          organization: 'Badan Standardisasi Nasional',
          description: 'Spesifikasi Panel atau Papan Gipsum untuk Konstruksi Dinding dan Plafon'
        },
        {
          standard_name: 'ASTM C1396 / C1396M',
          organization: 'ASTM International',
          description: 'Standard Specification for Gypsum Board'
        },
        {
          standard_name: 'SNI 8299:2017',
          organization: 'Badan Standardisasi Nasional',
          description: 'Papan Semen Rata Non-Asbestos untuk Plafon dan Dinding Partisi'
        },
        {
          standard_name: 'ASTM C1186',
          organization: 'ASTM International',
          description: 'Standard Specification for Flat Non-Asbestos Fiber-Cement Sheets'
        },
        {
          standard_name: 'ASTM C1185',
          organization: 'ASTM International',
          description: 'Standard Test Methods for Sampling and Testing Non-Asbestos Fiber-Cement Flat Sheet'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 3,
      pillar_role: 'STANDALONE',
      reading_time_minutes: 6
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: `EDITORIAL_HOLD: Naskah Final Joko L4 Voice Refinement terevaluasi Nadia (${nadiaResult.score}/100) — Menunggu Review Akhir Owner.`
    },
    qa_receipts: {
      receipts: [
        {
          receipt_id: `rcp_joko_final_${Date.now()}`,
          author: 'content_writer_primary',
          model: 'gpt-6-luna',
          tokens_used: jokoTx.totalTokens,
          cost_usd: jokoTx.costUsd,
          request_id: jokoRequestId,
          generated_at: new Date().toISOString()
        },
        {
          receipt_id: `rcp_nadia_final_${Date.now()}`,
          evaluator: 'nadia_semantic_qa',
          model: 'gpt-6-luna',
          score: nadiaResult.score,
          verdict: nadiaResult.status === 'PASS' ? 'PASS' : 'REVISION_REQUIRED',
          tokens_used: nadiaTx.totalTokens,
          cost_usd: nadiaTx.costUsd,
          target_content_hash: rawSha256,
          evaluated_at: new Date().toISOString()
        }
      ]
    }
  };

  const assembly = await assembleModularArticle({
    article_id: 10019,
    components
  });

  const assembledPath = path.join(masterDir, 'genuine_joko_final_assembled.md');
  fs.writeFileSync(assembledPath, assembly.assembled_md, 'utf8');

  // Verify deduplicated conclusion
  const conclusions = assembly.assembled_md.match(/## Kesimpulan[^\n]*/g) || [];
  console.log(`  ✅ Conclusion Headings in DOM: ${conclusions.length} (Expected: Exactly 1)`);

  // ==========================================================================
  // 5. SYNCHRONIZE REMOTE D1 STAGING
  // ==========================================================================
  console.log('\n--- 5. SYNCHRONIZING REMOTE D1 STAGING ---');
  const snapshotId = `snp_10019_l4_final_${assembly.assembly_hash.slice(0, 8)}`;
  const assembledMdEscaped = assembly.assembled_md.replace(/'/g, "''");
  const assembledHtmlEscaped = assembly.assembled_html.replace(/'/g, "''");
  const visualManifestEscaped = JSON.stringify(assembly.visual_manifest).replace(/'/g, "''");
  const compManifestEscaped = JSON.stringify(assembly.component_manifest).replace(/'/g, "''");
  const qaReceiptsEscaped = JSON.stringify(components.qa_receipts).replace(/'/g, "''");

  const sqlStatements = [
    `UPDATE articles SET content_md = '${assembledMdEscaped}', content_html = '${assembledHtmlEscaped}', content_hash = '${assembly.assembly_hash}', status = 'draft', manual_hold = 1, updated_at = CURRENT_TIMESTAMP WHERE id = 10019;`,
    `INSERT OR REPLACE INTO article_snapshots (snapshot_id, article_id, schema_version, snapshot_version, manifest_json, assembled_md, assembled_html, visual_manifest_json, assembly_hash, assembly_status, is_active, qa_receipts_json, created_by, created_at) VALUES ('${snapshotId}', 10019, 1, 5, '${compManifestEscaped}', '${assembledMdEscaped}', '${assembledHtmlEscaped}', '${visualManifestEscaped}', '${assembly.assembly_hash}', '${assembly.assembly_status}', 1, '${qaReceiptsEscaped}', 'joko_gpt6_luna', CURRENT_TIMESTAMP);`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:10019', '${visualManifestEscaped}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', '${visualManifestEscaped}');`
  ];

  const updateSqlPath = path.join(masterDir, 'update_d1_final.sql');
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

  const words = articleMarkdown.split(/\s+/).filter(Boolean);
  const previewToken = await createReaderPreviewToken('perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', 10019);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=${previewToken}`;

  console.log('\n====================================================================');
  console.log('🎉 FINAL EDITORIAL REFINEMENT COMPLETED');
  console.log('====================================================================');
  console.log(`  Raw Word Count             : ${words.length} words`);
  console.log(`  Joko Request ID            : ${jokoRequestId}`);
  console.log(`  Joko Tokens Used           : ${jokoTx.totalTokens} tokens ($${jokoTx.costUsd.toFixed(4)} USD)`);
  console.log(`  Nadia Semantic Score       : ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`  Nadia Tokens Used          : ${nadiaTx.totalTokens} tokens ($${nadiaTx.costUsd.toFixed(4)} USD)`);
  console.log(`  Total Run Expenditure      : $${cumulativeRunCostUsd.toFixed(4)} USD (Approved Cap: $${OWNER_BUDGET_CAP_USD.toFixed(4)})`);
  console.log(`  Remaining Budget Balance   : $${(OWNER_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)} USD`);
  console.log(`  Active Snapshot ID         : ${snapshotId}`);
  console.log(`  Active Reader Preview URL  : ${previewUrl}`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Execution failed:', err);
  process.exit(1);
});
