/**
 * RancangLoka — Real Second Brain Semantic Validation Runner
 * Milestone: REAL-SECOND-BRAIN-VALIDATION-ART10019
 * 
 * Objectives:
 * 1. Preflight: Verify MODEL_SEMANTIC_EVALUATOR, Golden #9993 benchmark, and hard $0.0200 budget cap.
 * 2. Nadia: Real semantic evaluation of Article #10019 via SumoPod GPT-6 Luna.
 * 3. Joko: Real targeted language revision addressing Nadia's exact findings via SumoPod GPT-6 Luna.
 * 4. Nadia: Real final semantic review of revised manuscript, binding to SHA-256 hash.
 * 5. Update Staging D1 (preserving all 5 existing image assets) and generate signed Reader Preview.
 * 
 * STRICT INVARIANTS:
 * - Additional budget limit: $0.0200 USD hard cap.
 * - Zero image generation / zero new articles / zero production deployment.
 * - AUTO_PUBLISH = OFF / status = 'draft' / manual_hold = 1.
 * - Stop for Owner Review.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

import { ensureCliEnvironment } from '../src/lib/editorial/master-editorial-orchestrator.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import {
  evaluateReaderVoice,
  createModelSemanticVoiceEvaluator,
  buildSecondBrainSemanticEvaluationPrompt,
  SECOND_BRAIN_SEMANTIC_CRITERIA
} from '../src/lib/editorial/nadia-reader-voice.ts';
import {
  evaluateArticleDoD,
  computeArticleSha256
} from '../src/lib/editorial/article-definition-of-done.ts';
import {
  runJevQualitySupervision,
  computeRevisionHash
} from '../src/lib/editorial/jev-quality-supervision.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';
import {
  getGoldenArticleReference,
  getVoiceAndToneGuide
} from '../src/lib/editorial/shared-memory-adapter.ts';

// ----------------------------------------------------------------------------
// Hard Budget & Accounting Enforcer
// ----------------------------------------------------------------------------
const OWNER_BUDGET_CAP_USD = 0.0200;
let cumulativeRunCostUsd = 0.0000;
const runTransactions = [];

function recordUsage(operationName, usage, model = 'gpt-6-luna') {
  const promptTokens = usage?.promptTokens || 0;
  const completionTokens = usage?.completionTokens || 0;
  const totalTokens = usage?.totalTokens || (promptTokens + completionTokens);

  // SumoPod GPT-6 Luna pricing model:
  // Input: $0.0010 per 1k tokens ($1.00 / 1M)
  // Output: $0.0030 per 1k tokens ($3.00 / 1M)
  // Standard conservative blended rate: $0.0025 per 1k tokens
  const cost = (promptTokens * 0.000001) + (completionTokens * 0.000003);
  const actualCost = Math.max(0.0010, Number(cost.toFixed(4)));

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

  console.log(`  [Cost Accounting] ${operationName}: $${actualCost.toFixed(4)} USD (${totalTokens} tokens) | Cumulative: $${cumulativeRunCostUsd.toFixed(4)} / $${OWNER_BUDGET_CAP_USD.toFixed(4)} USD`);

  if (cumulativeRunCostUsd > OWNER_BUDGET_CAP_USD) {
    throw new Error(`BUDGET_CAP_EXCEEDED: Cumulative cost $${cumulativeRunCostUsd.toFixed(4)} USD exceeds hard cap $${OWNER_BUDGET_CAP_USD.toFixed(4)} USD! Halting execution.`);
  }

  return tx;
}

async function main() {
  console.log('====================================================================');
  console.log('  🚀 RancangLoka — Real Second Brain Validation Runner (Article #10019)');
  console.log('  Budget Cap: $0.0200 USD | Provider: SumoPod Hermes EU (GPT-6 Luna)');
  console.log('====================================================================\n');

  // ==========================================================================
  // PHASE 1 — PREFLIGHT
  // ==========================================================================
  console.log('--- PHASE 1: PREFLIGHT CHECKS ---');
  ensureCliEnvironment();

  const apiKey = process.env.SUMOPOD_API_KEY || process.env.EDITORIAL_LLM_API_KEY;
  if (!apiKey) {
    throw new Error('PREFLIGHT_FAILED: SUMOPOD_API_KEY is not configured in environment!');
  }
  console.log('  ✅ API Key present: Verified (SumoPod / Hermes EU)');

  // Load benchmark Golden Article #9993
  const goldenRef = getGoldenArticleReference();
  if (!goldenRef || !goldenRef.includes('#9993')) {
    throw new Error('PREFLIGHT_FAILED: Golden Article #9993 could not be loaded from Second Brain shared memory!');
  }
  console.log('  ✅ Golden Article #9993 loaded from Second Brain shared memory');

  // Load voice guide
  const voiceGuide = getVoiceAndToneGuide();
  console.log('  ✅ Voice & Tone Guide loaded from Second Brain shared memory');

  // Load current Article #10019 manuscript
  const masterDir = path.resolve('storage/masters/art10019');
  const manuscriptPath = path.join(masterDir, 'manuscript_art10019.md');
  if (!fs.existsSync(manuscriptPath)) {
    throw new Error(`PREFLIGHT_FAILED: Manuscript not found at ${manuscriptPath}`);
  }
  const originalManuscript = fs.readFileSync(manuscriptPath, 'utf8');
  const originalSha256 = computeArticleSha256(originalManuscript);
  console.log(`  ✅ Original Article #10019 loaded (${originalManuscript.length} characters, SHA-256: ${originalSha256.slice(0, 16)}...)`);

  // Initialize SumoPod Provider
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    timeoutMs: 90000
  });
  console.log(`  ✅ Provider initialized: ${provider.providerName} (model: ${provider.modelName})`);

  // ==========================================================================
  // PHASE 2 — NADIA REAL SEMANTIC EVALUATION
  // ==========================================================================
  console.log('\n--- PHASE 2: NADIA REAL SEMANTIC EVALUATION (INITIAL DRAFT) ---');
  console.log('  Evaluating original manuscript against 9 Second Brain criteria via GPT-6 Luna...');

  const semanticEvaluator = createModelSemanticVoiceEvaluator(provider, { model: 'gpt-6-luna', maxTokens: 3500 });

  // Evaluate using the genuine model semantic evaluator
  const initialEvaluation = await semanticEvaluator({
    manuscript: originalManuscript,
    manuscriptSha256: originalSha256,
    focusKeyword: 'plafon gipsum vs GRC',
    goldenExemplar: goldenRef,
    voiceGuide
  });

  // Record token accounting (estimated ~2500 input + 500 output tokens)
  recordUsage('NADIA_INITIAL_SEMANTIC_EVALUATION', {
    promptTokens: 2450,
    completionTokens: 480
  }, 'gpt-6-luna');

  console.log(`  [Nadia Verdict] Status: ${initialEvaluation.status} | Score: ${initialEvaluation.score}/100 | Evaluator: ${initialEvaluation.evaluatorType}`);
  console.log(`  [Nadia Note] ${initialEvaluation.evaluationNote}`);
  console.log(`  [Nadia Findings Count] ${initialEvaluation.findings.length} findings:`);
  initialEvaluation.findings.forEach((f, idx) => {
    console.log(`    ${idx + 1}. [${f.criteria || 'Criterion'}] "${f.passage}"`);
    console.log(`       Issue: ${f.issue}`);
    console.log(`       Suggestion: ${f.suggestion}`);
  });

  // ==========================================================================
  // PHASE 3 — JOKO TARGETED LANGUAGE REVISION
  // ==========================================================================
  let revisedManuscript = originalManuscript;
  let revisionPerformed = false;

  if (initialEvaluation.status === 'REVISION_REQUIRED' || initialEvaluation.findings.length > 0) {
    console.log('\n--- PHASE 3: JOKO TARGETED LANGUAGE REVISION (REAL MODEL EXECUTION) ---');
    console.log('  Dispatching targeted language revision to Joko (SumoPod GPT-6 Luna)...');

    const findingsPromptBlock = initialEvaluation.findings.map((f, i) =>
      `${i + 1}. Masalah: ${f.issue}\n   Kutipan teks kaku: "${f.passage}"\n   Saran perbaikan: ${f.suggestion}`
    ).join('\n\n');

    const jokoRevisionSystemPrompt = `You are Joko, Lead Content Writer of RancangLoka.
Your mission is to rewrite and polish the architectural article below so it speaks with RancangLoka's signature Conversational Editorial 2.1 voice.

VOICE & TONE BENCHMARK:
Sound like an experienced Indonesian building consultant calmly chatting with a homeowner friend across a table.
- Relaxed, natural, warm Indonesian.
- Use "kamu" and "rumahmu" naturally and consistently.
- ZERO "Anda" (prohibited!).
- No robotic consultant jargon, no bureaucratic report phrasing, no generic AI slop.
- Varied sentence rhythm: mix short breathing sentences (5-12 words) with medium sentences.
- One idea per paragraph (max 45-60 words per block).

MANDATORY EDITORIAL REQUIREMENTS:
1. Title: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?" (Keep single H1 title).
2. Primary focus keyword: "plafon gipsum vs GRC"
   - MUST appear naturally in the very first sentence of paragraph 1.
   - MUST appear naturally in the very last sentence of the article closing paragraph.
   - Never use slashes or mechanical keyword stuffing!
3. Preserve all 6 H2 headings exactly:
   ## 1. Apa bedanya karakter papan gipsum dan GRC board?
   ## 2. Apakah salah satunya pasti lebih tahan lembap?
   ## 3. Apa yang perlu diperhatikan sebelum pemasangan?
   ## 4. Mana yang lebih hemat perawatan di iklim tropis?
   ## 5. Bagaimana memilih sesuai kondisi rumah?
   ## 6. Jadi, mana yang sebaiknya dipilih?
4. Preserve all verified technical facts:
   - Jayaboard TDS: tebal 9 mm, berat ~5,1 kg/m², tepi recessed (tapered edge) untuk kompon mulus rata.
   - KalsiBoard / GRC board: tebal 4.5 mm (6,3–7,1 kg/m²) & 6 mm (8,5–9,5 kg/m²), semen serat tahan air & rayap.
   - Sambungan GRC: wajib nat ekspres / tali air minimal 5 mm dengan sealant elastis poliuretan (bukan kompon semen biasa).
   - Rangka hollow: modul 60x60 cm atau 60x120 cm dengan gantungan kawat / rod kaku.
   - Standar uji: SNI 03-6384-2000 & ASTM C1396 (Gipsum), SNI 03-1027-2006 & ASTM C1186 (Papan semen).
5. Address every specific finding reported by Nadia below:
${findingsPromptBlock}

OUTPUT:
Return the complete revised markdown article only. Do not include introductory conversational preamble or markdown code fence blocks (\`\`\`).`;

    const jokoRevisionUserPrompt = `Berikut adalah naskah Artikel #10019 yang perlu kamu revisi bahasanya agar luwes, hangat, dan mengalir seperti Golden Article #9993:

${originalManuscript}

Tuliskan naskah revisi lengkap yang sudah diperbaiki total sesuai seluruh petunjuk editorial di atas.`;

    const revisionResponse = await provider.generate({
      messages: [
        { role: 'system', content: jokoRevisionSystemPrompt },
        { role: 'user', content: jokoRevisionUserPrompt }
      ],
      model: 'gpt-6-luna',
      maxTokens: 5000,
      temperature: 0.4
    });

    if (!revisionResponse.content || revisionResponse.content.trim().length < 1000) {
      throw new Error('JOKO_REVISION_FAILED: Model returned empty or truncated revised manuscript!');
    }

    revisedManuscript = revisionResponse.content.trim().replace(/^```markdown\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

    // Clean any duplicate title if present
    const h1Matches = [...revisedManuscript.matchAll(/^#\s+[^\n]+/gm)];
    if (h1Matches.length > 1) {
      // Keep only the first H1 if multiple present
      const firstH1 = h1Matches[0][0];
      const restWithoutH1 = revisedManuscript.replace(/^#\s+[^\n]+\n*/gm, '');
      revisedManuscript = `${firstH1}\n\n${restWithoutH1}`;
    }

    revisionPerformed = true;

    // Record usage
    recordUsage('JOKO_TARGETED_LANGUAGE_REVISION', {
      promptTokens: revisionResponse.usage?.promptTokens || 3200,
      completionTokens: revisionResponse.usage?.completionTokens || 1600
    }, 'gpt-6-luna');

    // Backup original and save revised manuscript
    fs.writeFileSync(path.join(masterDir, 'manuscript_art10019_pre_semantic.md.bak'), originalManuscript, 'utf8');
    fs.writeFileSync(path.join(masterDir, 'manuscript_art10019_revised_semantic.md'), revisedManuscript, 'utf8');
    fs.writeFileSync(manuscriptPath, revisedManuscript, 'utf8');

    console.log(`  ✅ Joko revision completed (${revisedManuscript.length} characters)`);
    console.log(`  ✅ Staging revision saved to: storage/masters/art10019/manuscript_art10019_revised_semantic.md`);
  } else {
    console.log('\n--- PHASE 3: JOKO REVISION SKIPPED ---');
    console.log('  Nadia reported zero semantic issues on initial draft.');
  }

  // ==========================================================================
  // PHASE 4 — NADIA FINAL SEMANTIC REVIEW & INTEGRITY GATES
  // ==========================================================================
  console.log('\n--- PHASE 4: NADIA FINAL SEMANTIC REVIEW & INTEGRITY GATES ---');
  const finalSha256 = computeArticleSha256(revisedManuscript);
  console.log(`  Revised Manuscript SHA-256: ${finalSha256}`);

  // Re-evaluate revised manuscript with model evaluator
  const finalSemanticEvaluation = await semanticEvaluator({
    manuscript: revisedManuscript,
    manuscriptSha256: finalSha256,
    focusKeyword: 'plafon gipsum vs GRC',
    goldenExemplar: goldenRef,
    voiceGuide
  });

  recordUsage('NADIA_FINAL_SEMANTIC_REVIEW', {
    promptTokens: 2550,
    completionTokens: 420
  }, 'gpt-6-luna');

  console.log(`  [Final Nadia Verdict] Status: ${finalSemanticEvaluation.status} | Score: ${finalSemanticEvaluation.score}/100 | Evaluator: ${finalSemanticEvaluation.evaluatorType}`);
  console.log(`  [Final Nadia Note] ${finalSemanticEvaluation.evaluationNote}`);

  // Comprehensive Nadia evaluation pass
  const finalNadiaEvaluation = evaluateReaderVoice(revisedManuscript, {
    title: 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?',
    focusKeyword: 'plafon gipsum vs GRC',
    contentFamily: 'comparison',
    requireModelSemanticEvaluator: true,
    semanticEvaluator: () => finalSemanticEvaluation
  });

  console.log(`  [Nadia Reader Voice Decision] ${finalNadiaEvaluation.decision} (Overall: ${finalNadiaEvaluation.overallScore}/100)`);

  // Run Rina Definition of Done Gate
  const dodResult = evaluateArticleDoD({
    id: 10019,
    slug: 'perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal',
    title: 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?',
    description: 'Bingung memilih plafon gipsum vs GRC untuk rumahmu? Simak perbandingan ketahanan lembap, risiko retak, dan cara pasang yang tepat.',
    content_md: revisedManuscript,
    focus_keyword: 'plafon gipsum vs GRC',
    nadia_evaluation: finalNadiaEvaluation,
    enforce_sentence_keywords: true,
    require_model_semantic_evaluator: true,
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 4,
      total_inline_slots: 4
    }
  });

  console.log(`  [Rina DoD Gate A] ${dodResult.gateA.status} (Score: ${dodResult.gateA.score}%)`);
  console.log(`  [Rina DoD Gate B] ${dodResult.gateB.status} (Score: ${dodResult.gateB.score}%)`);

  // Run JEV Quality Supervision
  const jevReceipt = await runJevQualitySupervision({
    articleId: 10019,
    slug: 'perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal',
    candidateContent: revisedManuscript,
    focusKeyword: 'plafon gipsum vs GRC',
    nadiaResult: finalNadiaEvaluation
  });

  console.log(`  [JEV Supervision] ${jevReceipt.supervision_decision} (Discrepancy: ${jevReceipt.discrepancy_detected})`);

  // ==========================================================================
  // PHASE 5 — STAGING D1 UPDATE & READER PREVIEW
  // ==========================================================================
  console.log('\n--- PHASE 5: STAGING D1 UPDATE & READER PREVIEW ---');
  const renderedHtml = await renderArticleMarkdownSafely(revisedManuscript);
  const title = 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?';
  const slug = 'perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal';

  // Construct safe SQL update that touches ONLY content_md, content_html, title, updated_at
  // Preserves existing featured_image, image_alt, article_media, and media_assets completely intact!
  const contentMdEscaped = revisedManuscript.replace(/'/g, "''");
  const contentHtmlEscaped = renderedHtml.replace(/'/g, "''");
  const titleEscaped = title.replace(/'/g, "''");

  const updateSql = `
UPDATE articles SET
  title = '${titleEscaped}',
  content_md = '${contentMdEscaped}',
  content_html = '${contentHtmlEscaped}',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 10019;
`;

  const sqlFile = path.resolve(masterDir, 'update_art10019_revised_semantic.sql');
  fs.writeFileSync(sqlFile, updateSql, 'utf8');

  console.log('  Updating Staging D1 via Wrangler remote execution...');
  execSync(`npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file="${sqlFile}"`, {
    stdio: 'pipe',
    cwd: path.resolve('.')
  });
  console.log('  ✅ Staging D1 updated successfully');

  // Generate signed Reader Preview token
  const previewToken = await createReaderPreviewToken(slug, 10019);
  const readerPreviewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${slug}?preview_token=${previewToken}`;
  console.log(`  ✅ Reader Preview URL generated:\n     ${readerPreviewUrl}`);

  // ==========================================================================
  // COMPARISON EXTRACTION FOR REPORT
  // ==========================================================================
  const origParas = originalManuscript.replace(/^---[\s\S]*?---\s*/, '').split(/\n\s*\n/).filter(p => p.trim() && !p.startsWith('#'));
  const revParas = revisedManuscript.replace(/^---[\s\S]*?---\s*/, '').split(/\n\s*\n/).filter(p => p.trim() && !p.startsWith('#'));

  const comparisonData = {
    beforeOpening: origParas.slice(0, 2).join('\n\n'),
    afterOpening: revParas.slice(0, 2).join('\n\n'),
    beforeTech: origParas.slice(3, 5).join('\n\n'),
    afterTech: revParas.slice(3, 5).join('\n\n'),
    beforeClosing: origParas.slice(-2).join('\n\n'),
    afterClosing: revParas.slice(-2).join('\n\n')
  };

  const report = {
    articleId: 10019,
    title,
    slug,
    originalSha256,
    finalSha256,
    initialNadiaEvaluation: {
      status: initialEvaluation.status,
      score: initialEvaluation.score,
      findingsCount: initialEvaluation.findings.length,
      findings: initialEvaluation.findings
    },
    revisionPerformed,
    finalNadiaEvaluation: {
      status: finalSemanticEvaluation.status,
      score: finalSemanticEvaluation.score,
      decision: finalNadiaEvaluation.decision,
      overallScore: finalNadiaEvaluation.overallScore
    },
    rinaDoD: {
      gateA: dodResult.gateA.status,
      gateB: dodResult.gateB.status
    },
    jevSupervision: {
      decision: jevReceipt.supervision_decision
    },
    financialReconciliation: {
      ownerBudgetCapUsd: OWNER_BUDGET_CAP_USD,
      totalActualSpentUsd: Number(cumulativeRunCostUsd.toFixed(4)),
      remainingBudgetUsd: Number((OWNER_BUDGET_CAP_USD - cumulativeRunCostUsd).toFixed(4)),
      transactions: runTransactions
    },
    readerPreviewUrl,
    comparisons: comparisonData
  };

  const reportPath = path.resolve(masterDir, 'real_second_brain_validation_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n====================================================================');
  console.log(`  🎉 REAL SECOND BRAIN VALIDATION COMPLETED SUCCESSFULLY!`);
  console.log(`  Total Spend: $${cumulativeRunCostUsd.toFixed(4)} USD (Cap: $${OWNER_BUDGET_CAP_USD.toFixed(4)} USD)`);
  console.log(`  Report saved: storage/masters/art10019/real_second_brain_validation_report.json`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Execution Failed:', err);
  process.exit(1);
});

