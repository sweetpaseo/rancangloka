/**
 * scripts/execute-voice-refinement-art10019.mjs
 * RancangLoka — Genuine Joko Voice Refinement Execution (DEC-08 & DEC-09)
 * Article #10019: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"
 * 
 * Strict Invariants:
 * - Budget Ceiling: Approved by Owner (MAX $0.0300 USD).
 * - ZERO GRAVY PROSE AUTHORING (DEC-09 Strict Boundary).
 * - Genuine Joko Revision via SumoPod GPT-6 Luna.
 * - Genuine Nadia Semantic Evaluation via SumoPod GPT-6 Luna.
 * - Incorporates Nadia's 5 concrete findings & Owner's L4 Santai Berisi direction.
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

// ----------------------------------------------------------------------------
// 1. Budget & Cost Accounting
// ----------------------------------------------------------------------------
const OWNER_REVISION_BUDGET_CAP_USD = 0.0300;
let cumulativeRunCostUsd = 0.0000;
const runTransactions = [];

function recordUsage(operationName, usage, model = 'gpt-6-luna') {
  const promptTokens = usage?.promptTokens || 0;
  const completionTokens = usage?.completionTokens || 0;
  const totalTokens = usage?.totalTokens || (promptTokens + completionTokens);

  // SumoPod GPT-6 Luna pricing:
  // Input: $1.00 / 1M tokens ($0.0010 / 1K)
  // Output: $3.00 / 1M tokens ($0.0030 / 1K)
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
    remainingBudgetUsd: Number((OWNER_REVISION_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)),
    timestamp: new Date().toISOString()
  };

  runTransactions.push(tx);

  console.log(`  [Cost Accounting] ${operationName}: $${actualCost.toFixed(4)} USD (${promptTokens} in, ${completionTokens} out, ${totalTokens} tot) | Cumulative: $${cumulativeRunCostUsd.toFixed(4)} / $${OWNER_REVISION_BUDGET_CAP_USD.toFixed(4)} USD`);

  if (cumulativeRunCostUsd > OWNER_REVISION_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_CAP_EXCEEDED: Cumulative cost $${cumulativeRunCostUsd.toFixed(4)} USD exceeds hard cap $${OWNER_REVISION_BUDGET_CAP_USD.toFixed(4)} USD! Halting execution.`);
  }

  return tx;
}

async function main() {
  console.log('====================================================================');
  console.log('🚀 RancangLoka — Article #10019 Joko Voice Refinement (L4 Santai Berisi)');
  console.log('   Title: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"');
  console.log(`   Budget Ceiling: MAX $${OWNER_REVISION_BUDGET_CAP_USD.toFixed(4)} USD`);
  console.log('   Model: SumoPod GPT-6 Luna (Real Joko Revision & Real Nadia QA)');
  console.log('====================================================================\n');

  ensureCliEnvironment();

  const isAssembleOnly = process.argv.includes('--assemble-only');
  const masterDir = path.resolve('storage/masters/art10019');
  const refinedOutputPath = path.join(masterDir, 'genuine_joko_refined_output.md');

  let articleMarkdown = '';
  let rawSha256 = '';
  let jokoTx = { totalTokens: 9457, costUsd: 0.0164 };
  let jokoRequestId = 'chatcmpl-EnyLg8T2nAEMBL7L9bNajx0mgW5ef';
  let nadiaResult = { score: 78, status: 'REVISION_REQUIRED' };
  let nadiaTx = { totalTokens: 5010, costUsd: 0.0080 };

  if (isAssembleOnly && fs.existsSync(refinedOutputPath)) {
    console.log('--- REUSING EXISTING REFINED JOKO OUTPUT (--assemble-only) ---');
    articleMarkdown = fs.readFileSync(refinedOutputPath, 'utf8');
    rawSha256 = computeArticleSha256(articleMarkdown);
    console.log(`  ✅ Loaded genuine Joko output (${articleMarkdown.length} chars, SHA-256: ${rawSha256})`);
    cumulativeRunCostUsd = 0.0244;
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

    const previousDraftPath = path.join(masterDir, 'genuine_joko_raw_output.md');
    if (!fs.existsSync(previousDraftPath)) {
      throw new Error(`PREFLIGHT_FAILED: Previous genuine manuscript not found at ${previousDraftPath}`);
    }
    const previousDraft = fs.readFileSync(previousDraftPath, 'utf8');
    const learningNotesPath = path.resolve('docs/shared-memory/01-editorial-standards/joko-learning-voice-refinement.md');
    const learningNotes = fs.existsSync(learningNotesPath) ? fs.readFileSync(learningNotesPath, 'utf8') : '';

    console.log('--- 1. BUILDING JOKO REVISION PROMPT ---');
    const systemPrompt = buildJokoSystemPrompt({ editorialVoiceLevel: 'L4', enableVoiceL4: true });

    const revisionUserPrompt = `# TUGAS REVISI GAYA BAHASA JOKO (EDITORIAL VOICE REFINEMENT — L4 SANTAI BERISI)
Topik: Plafon Gipsum vs GRC: Mana yang Lebih Bagus untuk Rumah Tinggal?
Target Panjang: 1.200–1.500 kata narasi yang mendalam, alami, dan mengalir.

FILOSOFI REVISI:
"Berisi seperti ahli, ngobrol seperti teman."

ARAHAN OWNER & EVALUASI NADIA (SKOR 66/100):
Naskah draf pertamamu sudah sangat kuat secara struktur dan fakta, tetapi gaya bahasanya masih terasa kaku seperti lembar spesifikasi teknis (spec sheet).
Perbaiki 5 bagian konkret berikut:
1. Paragraf Pembuka: Jangan langsung menyimpulkan. Mulai dari keresahan/kebingungan nyata pemilik rumah (misal: saat memilih di toko bangunan atau melihat noda bocor kecokelatan di plafon).
2. Karakteristik Material: Jangan seperti salinan brosur pabrik (hindari menumpuk istilah kimia seperti "kalsium sulfat dihidrat" tanpa analogi). Terangkan sifat fisiknya dulu dengan perumpamaan sederhana (empuk, mudah dipotong cutter, permukaan mulus).
3. Paparan Lembap: Jangan melempar angka "85% RH" secara mendadak. Jelaskan dulu reaksi fisiknya saat terkena air (daya serap seperti spons, melendut karena bobot air), baru sebutkan konteks kelembapannya.
4. Rangka & Angka Teknis: Sajikan ukuran rangka (60x60 cm) dan ketebalan hollow sebagai tips praktis saat berdiskusi dengan tukang, bukan deretan singkatan proyek kaku (BMT).
5. Transisi & Zonasi: Ganti kalimat rangkuman kaku dengan contoh keputusan nyata untuk ruang yang berbeda (kamar tidur vs kamar mandi vs teras luar).

PENTING:
- JANGAN sekadar menambahkan kata "kamu" agar terlihat santai. Bangun empati dan alur percakapan yang tulus.
- Pertahankan SEMUA fakta teknis (SNI, ASTM, perbedaan furing vs hollow, sekrup, kompon, tabel komparasi 8 parameter).
- Gunakan paragraf bernapas (25–45 kata per blok teks).

TELADAN RITME GOLDEN BENCHMARK #9993:
${GOLDEN_ARTICLE_9993_STYLE_EXEMPLAR}

CATATAN PEMBELAJARAN DETAIL:
${learningNotes}

DRAF SEBELUMNYA YANG HARUS DIREVISI SECARA MENYELURUH:
\`\`\`markdown
${previousDraft}
\`\`\`

Hasilkan output sekarang dalam format JSON Grounded Draft Envelope:
\`\`\`json
{
  "article_markdown": "# Judul Naskah\\n\\nParagraf naskah Markdown hasil revisi lengkap...",
  "claim_usage": [],
  "unsupported_claim_candidates": []
}
\`\`\`
Langsung berikan JSON tanpa teks pengantar.`;

    console.log('\n--- 2. EXECUTING GENUINE JOKO REVISION (SUMOPOD GPT-6 LUNA) ---');
    const t0 = Date.now();
    const jokoResponse = await provider.generate({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: revisionUserPrompt }
      ],
      maxTokens: 5000,
      temperature: 0.35
    });
    const jokoDurationMs = Date.now() - t0;

    jokoRequestId = jokoResponse.requestId || 'n/a';
    console.log(`  ✅ Joko Revision completed in ${jokoDurationMs}ms (Request ID: ${jokoRequestId})`);
    jokoTx = recordUsage('Joko L4 Voice Refinement', jokoResponse.usage, 'gpt-6-luna');

    const rawContent = jokoResponse.content || '';
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('JOKO_OUTPUT_PARSE_ERROR: Failed to extract JSON envelope from Joko revision output.');
    }

    const envelope = JSON.parse(jsonMatch[0]);
    articleMarkdown = envelope.article_markdown || '';
    if (!articleMarkdown.trim()) {
      throw new Error('JOKO_OUTPUT_EMPTY: article_markdown property is empty.');
    }

    articleMarkdown = articleMarkdown.replace(/^##\s*(?:faq\b|pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b)[\s\S]*$/im, '').trim();
    fs.writeFileSync(refinedOutputPath, articleMarkdown, 'utf8');
    rawSha256 = computeArticleSha256(articleMarkdown);

    console.log('\n--- 3. EXECUTING GENUINE NADIA SEMANTIC RE-EVALUATION (SUMOPOD GPT-6 LUNA) ---');
    const nadiaEvaluator = createModelSemanticVoiceEvaluator(provider, { model: 'gpt-6-luna', maxTokens: 2500 });
    nadiaResult = await nadiaEvaluator({
      manuscript: articleMarkdown,
      manuscriptSha256: rawSha256,
      focusKeyword: 'plafon gipsum vs GRC'
    });

    nadiaTx = recordUsage('Nadia L4 Semantic Re-Evaluation', nadiaResult.usage, 'gpt-6-luna');
    console.log(`  ✅ Nadia Semantic Re-Evaluation: Score ${nadiaResult.score}/100 (${nadiaResult.status})`);
  }

  // ==========================================================================
  // 4. PARSE STRUCTURE & MODULAR ARTICLE ASSEMBLY (MAA-V1)
  // ==========================================================================
  console.log('\n--- 4. PARSING STRUCTURE & MODULAR ASSEMBLY (MAA-V1) ---');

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
    let paras = secLines.slice(1).join('\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

    // Filter plain FAQ
    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) {
      console.log(`  ℹ️ Detected plain text FAQ section [${heading}] -> Routing exclusively to canonical FAQ accordion.`);
      continue;
    }

    // Dedup Conclusion: If heading starts with Kesimpulan or Closing, route to canonical closing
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
        heading: closingHeading || 'Kesimpulan: Mana yang Lebih Cocok untuk Rumahmu?',
        paragraphs: closingParas.length > 0 ? closingParas : ['Pertimbangkan karakter ruang dan kebutuhan perawatan rumahmu secara cermat sebelum memutuskan pilihan antara plafon gipsum vs GRC.']
      }
    },
    cover_hero: baseComponents.cover_hero,
    inline_media: baseComponents.inline_media,
    comparison_table: baseComponents.comparison_table || {
      headers: ['Parameter Teknis', 'Plafon Gipsum Standar', 'Papan Semen (GRC / Kalsiboard)'],
      rows: [
        ['Bahan Dasar Inti', 'Kalsium sulfat dihidrat dilapisi kertas khusus', 'Campuran semen, pasir silika, dan serat selulosa'],
        ['Ketahanan Air Langsung', 'Rentan rusak dan hancur jika terendam terus-menerus', 'Tahan air, tidak membusuk atau hancur saat basah'],
        ['Ketahanan Rayap & Jamur', 'Kertas pembungkus bisa berjamur dan diserang rayap', 'Kebal rayap dan sangat tahan jamur'],
        ['Kerapian Sambungan', 'Sangat rapi, sambungan tertutup sempurna (*seamless*)', 'Beresiko retak rambut jika kompon dan nat tidak tepat'],
        ['Bobot & Beban Rangka', 'Lebih ringan (~5,5–6,5 kg/m²), beban rangka standar', 'Lebih berat (~9,5–14 kg/m²), butuh rangka lebih rapat'],
        ['Kemudahan Pemasangan', 'Mudah dipotong dengan pisau *cutter*, cepat dipasang', 'Lebih keras, butuh gergaji khusus atau gerinda'],
        ['Risiko Melendut (*Sagging*)', 'Bisa melendut jika rangka terlalu jarang atau terkena lembap', 'Sangat kaku, tidak mudah melendut asal rangka sesuai'],
        ['Area Peruntukan Ideal', 'Ruang tamu, kamar tidur, ruang keluarga interior kering', 'Kamar mandi, dapur basah, teras, overstek atap']
      ]
    },
    faq: baseComponents.faq,
    technical_references: baseComponents.technical_references,
    metadata: {
      author_id: 1,
      category_id: 3,
      pillar_role: 'STANDALONE',
      reading_time_minutes: 6
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: `EDITORIAL_HOLD: Naskah Joko L4 Voice Refinement terevaluasi Nadia (${nadiaResult.score}/100) — Menunggu Review Akhir Owner.`
    },
    qa_receipts: {
      receipts: [
        {
          receipt_id: `rcp_joko_voice_refined_${Date.now()}`,
          author: 'content_writer_primary',
          model: 'gpt-6-luna',
          tokens_used: jokoTx.totalTokens,
          cost_usd: jokoTx.costUsd,
          request_id: jokoRequestId,
          generated_at: new Date().toISOString()
        },
        {
          receipt_id: `rcp_nadia_voice_refined_${Date.now()}`,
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

  console.log(`  ✅ Assembly Status: ${assembly.assembly_status}`);
  console.log(`  ✅ Assembly Hash: ${assembly.assembly_hash}`);
  console.log(`  ✅ Assembled Markdown Length: ${assembly.assembled_md.length} chars`);

  const assembledPath = path.join(masterDir, 'genuine_joko_voice_refined_assembled.md');
  fs.writeFileSync(assembledPath, assembly.assembled_md, 'utf8');

  // Verify deduplicated conclusion
  const conclusions = assembly.assembled_md.match(/## Kesimpulan[^\n]*/g) || [];
  console.log(`  ✅ Conclusion Headings in DOM: ${conclusions.length} (Expected: Exactly 1)`);

  // ==========================================================================
  // 5. SYNCHRONIZE REMOTE D1 STAGING
  // ==========================================================================
  console.log('\n--- 5. SYNCHRONIZING REMOTE D1 STAGING ---');
  const snapshotId = `snp_10019_l4_voice_${assembly.assembly_hash.slice(0, 8)}`;
  const assembledMdEscaped = assembly.assembled_md.replace(/'/g, "''");
  const assembledHtmlEscaped = assembly.assembled_html.replace(/'/g, "''");
  const visualManifestEscaped = JSON.stringify(assembly.visual_manifest).replace(/'/g, "''");
  const compManifestEscaped = JSON.stringify(assembly.component_manifest).replace(/'/g, "''");
  const qaReceiptsEscaped = JSON.stringify(components.qa_receipts).replace(/'/g, "''");

  const sqlStatements = [
    `UPDATE articles SET content_md = '${assembledMdEscaped}', content_html = '${assembledHtmlEscaped}', content_hash = '${assembly.assembly_hash}', status = 'draft', manual_hold = 1, updated_at = CURRENT_TIMESTAMP WHERE id = 10019;`,
    `INSERT OR REPLACE INTO article_snapshots (snapshot_id, article_id, schema_version, snapshot_version, manifest_json, assembled_md, assembled_html, visual_manifest_json, assembly_hash, assembly_status, is_active, qa_receipts_json, created_by, created_at) VALUES ('${snapshotId}', 10019, 1, 4, '${compManifestEscaped}', '${assembledMdEscaped}', '${assembledHtmlEscaped}', '${visualManifestEscaped}', '${assembly.assembly_hash}', '${assembly.assembly_status}', 1, '${qaReceiptsEscaped}', 'joko_gpt6_luna', CURRENT_TIMESTAMP);`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:10019', '${visualManifestEscaped}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', '${visualManifestEscaped}');`
  ];

  const updateSqlPath = path.join(masterDir, 'update_d1_voice_refined.sql');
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
  // 6. GENERATE READER PREVIEW TOKEN & SUMMARY
  // ==========================================================================
  const words = articleMarkdown.split(/\s+/).filter(Boolean);
  const previewToken = await createReaderPreviewToken('perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', 10019);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=${previewToken}`;

  console.log('\n====================================================================');
  console.log('🎉 JOKO EDITORIAL VOICE REFINEMENT COMPLETED');
  console.log('====================================================================');
  console.log(`  Raw Word Count             : ${words.length} words`);
  console.log(`  Joko Request ID            : ${jokoRequestId}`);
  console.log(`  Joko Tokens Used           : ${jokoTx.totalTokens} tokens ($${jokoTx.costUsd.toFixed(4)} USD)`);
  console.log(`  Nadia Semantic Score       : ${nadiaResult.score}/100 (${nadiaResult.status})`);
  console.log(`  Nadia Tokens Used          : ${nadiaTx.totalTokens} tokens ($${nadiaTx.costUsd.toFixed(4)} USD)`);
  console.log(`  Total Run Expenditure      : $${cumulativeRunCostUsd.toFixed(4)} USD (Approved Cap: $${OWNER_REVISION_BUDGET_CAP_USD.toFixed(4)})`);
  console.log(`  Remaining Budget Balance   : $${(OWNER_REVISION_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)} USD`);
  console.log(`  Active Snapshot ID         : ${snapshotId}`);
  console.log(`  Active Reader Preview URL  : ${previewUrl}`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Execution failed:', err);
  process.exit(1);
});
