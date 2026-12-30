/**
 * RancangLoka — Independent Editorial E2E Validation Runner
 * Milestone: INDEPENDENT-EDITORIAL-E2E-VALIDATION
 * 
 * Executes an UNASSISTED live run on a fresh topic:
 * Topic: "Memahami Thermal Bridge pada Kusen Aluminium: Mengapa Permukaan Kusen Bisa Terasa Sangat Panas atau Dingin?"
 * Model: GPT-5.6 Luna via SumoPod
 * 
 * Strict Invariants:
 * - Real runtime execution via executeEditorialDraftJob.
 * - Zero manually prepared sentence replacements.
 * - Zero topic-specific validator adjustments.
 * - Zero database writes (db omitted).
 * - Preserves exact outcome (BLOCKED or HUMAN_REVIEW_REQUIRED).
 */

import fs from 'node:fs';
import path from 'node:path';
import { executeEditorialDraftJob } from '../../../src/lib/editorial/editorial-runtime.ts';
import { EditorialLlmProvider } from '../../../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoPrompt } from '../../../src/lib/editorial/joko-prompt-builder.ts';
import { compileEditorialBrief } from '../../../src/lib/editorial/editorial-planner.ts';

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

async function run() {
  console.log('================================================================');
  console.log('🚀 INDEPENDENT EDITORIAL E2E VALIDATION RUNNER');
  console.log('   Topic: Memahami Thermal Bridge pada Kusen Aluminium');
  console.log('   Model: gpt-5.6-luna (SumoPod)');
  console.log('   Unassisted: True (Zero prepared sentence replacements)');
  console.log('================================================================\n');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY not found in process.env or ../rancangloka-ai-lab/.env');
  }

  // 1. Load Evidence Pack
  const packPath = path.resolve('scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json');
  if (!fs.existsSync(packPath)) {
    throw new Error(`Evidence pack not found at ${packPath}`);
  }
  const evidencePack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const topic = 'Memahami Thermal Bridge pada Kusen Aluminium: Mengapa Permukaan Kusen Bisa Terasa Sangat Panas atau Dingin?';
  const taskId = 'task_independent_e2e_kusen_01';

  console.log(`[TOPIC] "${topic}"`);
  console.log(`[EVIDENCE] Total claims in pack: ${evidencePack.claim_inventory?.length || 0}`);
  console.log(`[EVIDENCE] Total authentic sources: ${evidencePack.primary_sources?.length || 0}`);

  const authorSafeClaims = (evidencePack.quality_gate_result?.author_safe_claims || evidencePack.author_safe_claims || [])
    .filter(c => c.allowed_for_authoring !== false);
  evidencePack.author_safe_claims = authorSafeClaims;
  console.log(`[EVIDENCE] Filtered author-safe claims: ${authorSafeClaims.length}`);

  // 2. Pre-compile Brief and Prompt for Inspection & Archival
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

  console.log(`\n[PLANNER] Brief ID: ${precompiledBrief.brief_id}`);
  console.log(`[PLANNER] Article Family: ${precompiledBrief.article_family}`);
  console.log(`[PLANNER] Sections: ${precompiledBrief.outline.length}`);
  precompiledBrief.outline.forEach((sec, i) => {
    console.log(`   ${i + 1}. ${sec.heading} (${sec.objective})`);
  });

  console.log(`\n[PROMPT] System Prompt Characters: ${effectivePrompt.systemPrompt.length}`);
  console.log(`[PROMPT] User Prompt Characters: ${effectivePrompt.userPrompt.length}`);

  // 3. Initialize SumoPod Provider
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-5.6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  // 4. Execute Real Unassisted Draft Job
  console.log('\n[RUNTIME] Executing executeEditorialDraftJob (UNASSISTED)...');
  const startTime = Date.now();

  const jobResult = await executeEditorialDraftJob({
    taskId,
    articleId: 'test_art_independent_kusen_01',
    topic,
    requestedTitle: topic,
    evidencePack,
    editorialBrief: precompiledBrief,
    operatorAuth: {
      authorizedBy: 'Antigravity Independent E2E Validator',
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

  // 5. Extract Manuscripts & Metrics
  const rawAttempt = jobResult.attempts[0];
  const rawManuscript = rawAttempt?.draftEnvelope?.article_markdown || rawAttempt?.draftText || '';
  
  // Milestone EVIDENCE-INTEGRITY-P1: Explicit Stage Lifecycle
  const isJokoGenerated = Boolean(rawManuscript);
  const isGroundingBlocked = jobResult.status === 'BLOCKED';
  const isNadiaExecuted = Boolean(rawAttempt?.nadiaResult?.refinedMarkdown);
  const isRinaEvaluated = Boolean(rawAttempt?.rinaResult || jobResult.qaResult);
  const isHumanReviewRequired = jobResult.humanStopGateStatus === 'OPERATOR_INTERVENTION_REQUIRED' || jobResult.status === 'BLOCKED';

  const stageLedger = {
    jokoStatus: isJokoGenerated ? 'JOKO_GENERATED' : 'JOKO_FAILED',
    groundingStatus: isGroundingBlocked ? 'GROUNDING_BLOCKED' : 'GROUNDING_PASSED',
    nadiaStatus: isNadiaExecuted ? 'NADIA_EDITED' : 'NADIA_NOT_EXECUTED',
    rinaStatus: isRinaEvaluated ? 'RINA_EVALUATED' : 'RINA_NOT_EXECUTED',
    stopGateStatus: isHumanReviewRequired ? 'HUMAN_REVIEW_REQUIRED' : 'AUTOMATED_FLOW'
  };

  // Only consider nadiaManuscript valid if Nadia actually executed
  const nadiaManuscript = isNadiaExecuted ? rawAttempt.nadiaResult.refinedMarkdown : null;

  const rawWordCount = countWords(rawManuscript);
  const nadiaWordCount = nadiaManuscript ? countWords(nadiaManuscript) : 0;

  console.log(`\n[STAGE LEDGER]`);
  console.log(`   Joko: ${stageLedger.jokoStatus}`);
  console.log(`   Grounding: ${stageLedger.groundingStatus}`);
  console.log(`   Nadia: ${stageLedger.nadiaStatus}`);
  console.log(`   Rina: ${stageLedger.rinaStatus}`);
  console.log(`   Stop Gate: ${stageLedger.stopGateStatus}`);

  console.log(`\n[DRAFT] RAW Joko Words: ${rawWordCount}`);
  if (isNadiaExecuted) {
    console.log(`[DRAFT] Nadia Refined Words: ${nadiaWordCount}`);
  } else {
    console.log(`[DRAFT] Nadia Execution: NOT_EXECUTED (Grounding halt prevented execution)`);
  }

  // Assertion reconciliation details
  const reconciliation = rawAttempt?.assertionReconciliation;
  if (reconciliation) {
    console.log('\n[ASSERTIONS] Reconciliation Summary:');
    console.log(`   Total Spans: ${reconciliation.total_spans}`);
    console.log(`   Evidence-Backed (VERIFIED_FACT): ${reconciliation.evidence_backed_count}`);
    console.log(`   Supported Practical Guidance: ${reconciliation.practical_guidance_count}`);
    console.log(`   Optional Design Example: ${reconciliation.optional_design_count}`);
    console.log(`   Editorial Inference: ${reconciliation.editorial_inference_count}`);
    console.log(`   Non-Claim Prose: ${reconciliation.non_claim_prose_count}`);
    console.log(`   Unresolved: ${reconciliation.unresolved_count}`);

    if (reconciliation.unresolved_count > 0) {
      console.log('\n[ASSERTIONS] Unresolved Spans Details:');
      const unresolvedEntries = reconciliation.entries.filter(e => e.classification === 'UNRESOLVED');
      unresolvedEntries.forEach((e, idx) => {
        console.log(`   ${idx + 1}. [${e.span_id}] "${e.article_span}"`);
        console.log(`      Reason: ${e.resolution_notes || 'No semantic support'}`);
      });
    }
  }

  // Grounding Audit details
  const grounding = rawAttempt?.groundingAudit;
  if (grounding) {
    console.log('\n[GROUNDING] Grounding Audit:');
    console.log(`   Status: ${grounding.status}`);
    console.log(`   Is Valid: ${grounding.isValid}`);
    console.log(`   Valid Claims: ${grounding.validClaimsCount}/${grounding.declaredClaimsCount}`);
    if (grounding.errors && grounding.errors.length > 0) {
      console.log(`   Errors: ${grounding.errors.join('; ')}`);
    }
  }

  // Nadia pass details
  if (rawAttempt?.nadiaResult) {
    console.log('\n[NADIA] Reader Voice:');
    console.log(`   Score: ${rawAttempt.nadiaResult.readerVoiceEvaluation.overallScore}/100`);
    console.log(`   Decision: ${rawAttempt.nadiaResult.readerVoiceEvaluation.decision}`);
    console.log(`   Authority Check: ${rawAttempt.nadiaResult.authorityCheck.isAllowed}`);
    console.log(`   Changes Applied: ${rawAttempt.nadiaResult.changesApplied.length}`);
    rawAttempt.nadiaResult.changesApplied.forEach(c => console.log(`      - ${c}`));
  } else {
    console.log('\n[NADIA] Not reached (Grounding halted prior to Nadia)');
  }

  // Rina QA details
  const rinaResult = rawAttempt?.qaResult || jobResult.qaResult;
  if (rinaResult) {
    console.log('\n[RINA QA] Editorial Quality:');
    console.log(`   Total Score: ${rinaResult.total_score}/100`);
    console.log(`   Decision: ${rinaResult.decision}`);
    console.log(`   Issues Count: ${rinaResult.issues.length}`);
    rinaResult.issues.forEach(iss => console.log(`      - [${iss.code}] ${iss.message}`));
  } else {
    console.log('\n[RINA QA] Not reached');
  }

  // 6. Save Trial Artifacts
  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const rawPath = path.join(trialsDir, 'e2e-independent-kusen-raw.md');
  const nadiaPath = path.join(trialsDir, 'e2e-independent-kusen-nadia.md');
  const briefPath = path.join(trialsDir, 'e2e-independent-kusen-brief.json');
  const promptPath = path.join(trialsDir, 'e2e-independent-kusen-prompt.json');
  const resultPath = path.join(trialsDir, 'e2e-independent-kusen-result.json');

  fs.writeFileSync(rawPath, rawManuscript, 'utf8');
  if (isNadiaExecuted && nadiaManuscript) {
    fs.writeFileSync(nadiaPath, nadiaManuscript, 'utf8');
  } else {
    console.log(`   Nadia Manuscript: NOT_WRITTEN (Stage status: ${stageLedger.nadiaStatus})`);
  }
  fs.writeFileSync(briefPath, JSON.stringify(precompiledBrief, null, 2), 'utf8');
  fs.writeFileSync(promptPath, JSON.stringify({
    systemPrompt: effectivePrompt.systemPrompt,
    userPrompt: effectivePrompt.userPrompt,
    metadata: effectivePrompt.metadata
  }, null, 2), 'utf8');

  fs.writeFileSync(resultPath, JSON.stringify({
    taskId,
    topic,
    model: 'gpt-5.6-luna',
    provider: 'sumopod',
    durationMs,
    rawWordCount,
    nadiaWordCount,
    stageLedger,
    jobResult
  }, null, 2), 'utf8');

  console.log('\n[SAVED ARTIFACTS]');
  console.log(`   RAW Manuscript: ${rawPath}`);
  if (isNadiaExecuted && nadiaManuscript) console.log(`   Nadia Manuscript: ${nadiaPath}`);
  console.log(`   Brief JSON: ${briefPath}`);
  console.log(`   Prompt JSON: ${promptPath}`);
  console.log(`   Result JSON: ${resultPath}`);

  console.log('\n================================================================');
  console.log('🏁 TRIAL EXECUTION COMPLETE');
  console.log('================================================================');
}

run().catch(err => {
  console.error('\n❌ TRIAL EXECUTION FAILED:', err);
  process.exit(1);
});
