/**
 * RancangLoka — Joko End-to-End Editorial Smoke Test Runner
 * Milestone: JOKO-WINNING-PIPELINE-INTEGRATION
 *
 * Exercises the REAL integrated editorial runtime:
 *   Topic & Evidence -> Editorial Planner -> Joko (GPT-5.6 Luna) -> Nadia -> Rina -> Human Review Gate
 *
 * Safety Invariants:
 * - Local non-destructive validation only.
 * - Zero production authority (AUTO_PUBLISH = OFF).
 * - Zero database mutations (db is omitted; Article 4 and 9992 untouched).
 * - Isolated test task ID (task_smoke_test_shading_01).
 */

import fs from 'node:fs';
import path from 'node:path';
import { executeEditorialDraftJob } from '../src/lib/editorial/editorial-runtime.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoPrompt } from '../src/lib/editorial/joko-prompt-builder.ts';
import { compileEditorialBrief } from '../src/lib/editorial/editorial-planner.ts';
import { buildArticleAssertionLedger } from '../src/lib/editorial/claim-grounding.ts';

function resolveSumopodKey() {
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const content = fs.readFileSync(labEnvPath, 'utf8');
      const m = content.match(/SUMOPOD_API_KEY=(.+)/);
      if (m && m[1].trim()) {
        apiKey = m[1].trim();
      }
    }
  }
  return apiKey;
}

function countWords(text) {
  if (!text) return 0;
  const clean = text
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*_`>\-\[\]()]/g, ' ')
    .trim();
  const tokens = clean.split(/\s+/).filter(Boolean);
  return tokens.length;
}

async function main() {
  console.log('================================================================');
  console.log('🚀 JOKO END-TO-END EDITORIAL RUNTIME SMOKE TEST');
  console.log('   Model: gpt-5.6-luna (SumoPod)');
  console.log('   Task ID: task_smoke_test_shading_01');
  console.log('================================================================\n');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY not found in process.env or ../rancangloka-ai-lab/.env');
  }

  // 1. Prepare Real Editorial Task
  const packPath = path.resolve('scripts/content-bootstrap/wave1b-retry/artC/evidence-pack.json');
  if (!fs.existsSync(packPath)) {
    throw new Error(`Evidence pack not found at ${packPath}`);
  }
  const evidencePack = JSON.parse(fs.readFileSync(packPath, 'utf8'));

  const topic = 'Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?';
  const taskId = 'task_smoke_test_shading_01';

  console.log(`[TASK] Topic: "${topic}"`);
  console.log(`[EVIDENCE] Total claims in pack: ${evidencePack.claim_inventory?.length || 0}`);
  console.log(`[EVIDENCE] Total sources in pack: ${evidencePack.primary_sources?.length || evidencePack.discovered_sources?.length || 0}`);

  const authorSafeClaims = (evidencePack.quality_gate_result?.author_safe_claims || evidencePack.author_safe_claims || [])
    .filter(c => c.allowed_for_authoring !== false);
  evidencePack.author_safe_claims = authorSafeClaims;
  console.log(`[EVIDENCE] Filtered Author Safe Claims: ${authorSafeClaims.length}`);

  // 2. Pre-compile Brief and Effective Prompt for Capture & Inspection
  const precompiledBrief = compileEditorialBrief({
    topic,
    evidencePack,
    authorSafeClaims
  });

  const effectivePrompt = buildJokoPrompt({
    topic,
    requestedTitle: topic,
    evidencePack,
    editorialBrief: precompiledBrief,
    authorSafeClaims
  });

  console.log(`\n[PLANNER] Compiled Brief ID: ${precompiledBrief.brief_id}`);
  console.log(`[PLANNER] Article Family: ${precompiledBrief.article_family}`);
  console.log(`[PLANNER] Sections Count: ${precompiledBrief.outline.length}`);
  precompiledBrief.outline.forEach((sec, i) => {
    console.log(`   ${i + 1}. ${sec.heading} (${sec.objective})`);
  });

  console.log(`\n[PROMPT] System Prompt Characters: ${effectivePrompt.systemPrompt.length}`);
  console.log(`[PROMPT] User Prompt Characters: ${effectivePrompt.userPrompt.length}`);

  // 3. Initialize Real LLM Provider
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-5.6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  // 4. Execute Real Editorial Draft Job
  console.log('\n[RUNTIME] Executing executeEditorialDraftJob...');
  const startTime = Date.now();

  const jobResult = await executeEditorialDraftJob({
    taskId,
    articleId: 'test_art_shading_01',
    topic,
    requestedTitle: topic,
    evidencePack,
    editorialBrief: precompiledBrief,
    operatorAuth: {
      authorizedBy: 'Chief Editor Reviewer',
      timestamp: new Date().toISOString()
    }
  }, {
    providerInstance: provider,
    enableNadiaLlmEdit: false
  });

  const durationMs = Date.now() - startTime;
  console.log(`[RUNTIME] Execution finished in ${(durationMs / 1000).toFixed(1)}s`);
  console.log(`[STATUS] Job Status: ${jobResult.status}`);
  console.log(`[DECISION] Final Decision: ${jobResult.finalDecision}`);
  console.log(`[STOP GATE] Human Stop Gate: ${jobResult.humanStopGateStatus}`);
  console.log(`[PUBLICATION] Publication Status: ${jobResult.publicationStatus}`);

  // 5. Extract Manuscripts
  const rawAttempt = jobResult.attempts[0];
  const rawManuscript = rawAttempt?.draftEnvelope?.article_markdown || rawAttempt?.draftText || '';
  const nadiaManuscript = rawAttempt?.nadiaResult?.refinedMarkdown || jobResult.finalDraft || '';

  const rawWordCount = countWords(rawManuscript);
  const nadiaWordCount = countWords(nadiaManuscript);

  console.log(`\n[DRAFT] RAW Joko Words: ${rawWordCount}`);
  console.log(`[DRAFT] Nadia Refined Words: ${nadiaWordCount}`);
  console.log(`[NADIA] Changes Applied: ${rawAttempt?.nadiaResult?.changesApplied?.length || 0}`);
  if (rawAttempt?.nadiaResult?.changesApplied?.length) {
    rawAttempt.nadiaResult.changesApplied.forEach(c => console.log(`   - ${c}`));
  }

  // 6. Rina QA Evaluation
  const rinaResult = rawAttempt?.qaResult || jobResult.qaResult;
  console.log(`\n[RINA QA] Total Score: ${rinaResult?.total_score}/100`);
  console.log(`[RINA QA] Decision: ${rinaResult?.decision}`);
  console.log(`[RINA QA] Issues Count: ${rinaResult?.issues?.length || 0}`);
  if (rinaResult?.issues?.length) {
    rinaResult.issues.forEach(iss => console.log(`   - [${iss.code}] ${iss.message}`));
  }

  // 7. Save Artifacts for Detailed Audit
  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const rawPath = path.join(trialsDir, 'e2e-smoke-shading-raw.md');
  const nadiaPath = path.join(trialsDir, 'e2e-smoke-shading-nadia.md');
  const resultJsonPath = path.join(trialsDir, 'e2e-smoke-shading-result.json');
  const promptLogPath = path.join(trialsDir, 'e2e-smoke-shading-prompt.json');

  fs.writeFileSync(rawPath, rawManuscript, 'utf8');
  fs.writeFileSync(nadiaPath, nadiaManuscript, 'utf8');

  fs.writeFileSync(promptLogPath, JSON.stringify({
    systemPrompt: effectivePrompt.systemPrompt,
    userPrompt: effectivePrompt.userPrompt,
    metadata: effectivePrompt.metadata
  }, null, 2), 'utf8');

  // Reconciled claim ledger audit
  const reconciledLedger = buildArticleAssertionLedger(rawManuscript, rawAttempt?.draftEnvelope?.claim_usage || [], {
    approvedClaims: evidencePack.claim_inventory,
    authorSafeClaims,
    evidencePack,
    editorialBrief: precompiledBrief
  });

  const bundleToSave = {
    taskId,
    topic,
    model: 'gpt-5.6-luna',
    provider: 'sumopod',
    durationMs,
    rawWordCount,
    nadiaWordCount,
    jobStatus: jobResult.status,
    finalDecision: jobResult.finalDecision,
    humanStopGateStatus: jobResult.humanStopGateStatus,
    publicationStatus: jobResult.publicationStatus,
    tokenUsage: rawAttempt?.tokenUsage,
    nadiaChanges: rawAttempt?.nadiaResult?.changesApplied,
    rinaScore: rinaResult?.total_score,
    rinaDecision: rinaResult?.decision,
    rinaIssues: rinaResult?.issues,
    traceEvents: jobResult.traceEvents,
    brief: precompiledBrief,
    claimTaxonomyBreakdown: {
      totalSpans: reconciledLedger.total_spans_count,
      substantiveAssertions: reconciledLedger.substantive_assertion_count,
      verifiedFacts: reconciledLedger.evidence_backed_count,
      supportedPracticalGuidance: reconciledLedger.practical_guidance_count,
      optionalDesignExamples: reconciledLedger.optional_design_example_count,
      editorialInterpretation: (reconciledLedger.editorial_inference_count || 0) + (reconciledLedger.non_claim_prose_count || 0),
      unsupportedClaims: reconciledLedger.unaccounted_count
    },
    reconciledLedger: {
      entriesCount: reconciledLedger.entries.length,
      unaccountedCount: reconciledLedger.unaccounted_count,
      entries: reconciledLedger.entries
    }
  };

  fs.writeFileSync(resultJsonPath, JSON.stringify(bundleToSave, null, 2), 'utf8');

  console.log('\n[SAVED ARTIFACTS]');
  console.log(`- RAW Draft: ${rawPath}`);
  console.log(`- Nadia Draft: ${nadiaPath}`);
  console.log(`- Prompt Log: ${promptLogPath}`);
  console.log(`- Result JSON: ${resultJsonPath}`);
  console.log('\n================================================================');
  console.log('✅ SMOKE TEST EXECUTION COMPLETED');
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ SMOKE TEST FAILED:', err);
  process.exit(1);
});
