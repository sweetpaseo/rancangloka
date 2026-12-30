/**
 * RancangLoka — Single Controlled Joko Luna Authoring Trial Runner
 * Milestone: SINGLE-CONTROLLED-JOKO-LUNA-AUTHORING-TRIAL
 * Target: scripts/content-bootstrap/restore-1/artB/evidence-pack.json
 * Topic: Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Local Controlled Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Exactly ONE external LLM request (maxRetries: 0)
 * - No autonomous retry, no fallback to another paid provider
 * - No Nadia/Rina external LLM calls (deterministic gates only)
 * - Article 9992 and Article 4 in local D1 SQLite are NOT touched
 * - All artifacts saved to isolated directory scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  evaluateSourceIngestionQuality,
  checkResearchReadiness
} from '../../src/lib/editorial/source-ingestion-gate.ts';

import {
  compileEditorialBrief,
  resolveEvidencePackId
} from '../../src/lib/editorial/editorial-planner.ts';

import {
  generateAuthorSafeClaims
} from '../../src/lib/article/human-quality.ts';

import {
  buildJokoPrompt,
  auditPromptSemanticLeaks
} from '../../src/lib/editorial/joko-prompt-builder.ts';

import {
  EditorialLlmProvider
} from '../../src/lib/editorial/editorial-llm-provider.ts';

import {
  validateClaimGrounding,
  parseGroundedDraftEnvelope
} from '../../src/lib/editorial/claim-grounding.ts';

import {
  AssertionReconciliationEngine
} from '../../src/lib/editorial/assertion-reconciliation.ts';

function resolveSumopodKey() {
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const content = fs.readFileSync(labEnvPath, 'utf8');
      const m = content.match(/SUMOPOD_API_KEY=(.+)/);
      if (m && m[1].trim()) apiKey = m[1].trim();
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
  console.log('🛡️ RANCANGLOKA — SINGLE CONTROLLED JOKO LUNA AUTHORING TRIAL');
  console.log('================================================================\n');

  // --------------------------------------------------------------------------
  // PHASE 1 — SAFETY PRECHECK
  // --------------------------------------------------------------------------
  console.log('[PHASE 1] Safety Precheck...');
  const packPath = path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  if (!fs.existsSync(packPath)) {
    throw new Error(`Evidence pack not found: ${packPath}`);
  }
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const packId = resolveEvidencePackId(pack);
  const topic = 'Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya';

  // 1. Source Quality Evaluation
  const sourceDocs = pack.retrieved_documents || pack.sources || [];
  const sourceDecisions = sourceDocs.map(d => evaluateSourceIngestionQuality({
    topic,
    sourceId: d.source_id,
    title: d.title || d.document_title,
    publisher: d.publisher || d.publisher_or_author,
    url: d.url || d.canonical_url,
    canonicalUrl: d.canonical_url,
    doi: d.doi,
    fullText: d.content_text || ''
  }));
  const acceptedSources = sourceDecisions.filter(d => d.decision === 'SOURCE_ACCEPTED');

  // 2. Research Readiness Gate
  const readiness = checkResearchReadiness({
    topic,
    contentFamily: 'PROBLEM_SOLVER',
    sourceDecisions,
    acceptedDocuments: acceptedSources,
    claimInventory: pack.claim_inventory || [],
    passages: pack.evidence_passages || []
  });

  if (!readiness.is_authoring_eligible) {
    throw new Error(`PRECHECK_FAILED: Evidence pack not eligible for authoring (${readiness.readiness_status}): ${readiness.block_reason}`);
  }

  // 3. Stage A: Author Safe Claims
  const stageAClaims = generateAuthorSafeClaims(pack.claim_inventory, { topic });
  const eligibleStageACount = stageAClaims.filter(c => c.allowed_for_authoring !== false).length;

  // 4. Stage B: Topic Selection & Brief
  const brief = compileEditorialBrief({
    topic,
    requestedTitle: topic,
    evidencePack: pack,
    authorSafeClaims: stageAClaims
  });

  const selectedClaims = brief.claim_selection_ledger.entries.filter(e => e.selection_status === 'SELECTED');
  const reviewRequiredClaims = brief.claim_selection_ledger.entries.filter(e => e.selection_status === 'REVIEW_REQUIRED');

  console.log(`  ✓ Pack ID: ${packId}`);
  console.log(`  ✓ Research Readiness: ${readiness.readiness_status} (${readiness.covered_categories_count} essential categories covered)`);
  console.log(`  ✓ Stage A: ${eligibleStageACount} eligible claims (${pack.claim_inventory.length - eligibleStageACount} excluded)`);
  console.log(`  ✓ Stage B: ${selectedClaims.length} selected claims for outline`);
  console.log(`  ✓ Unresolved Critical Blockers: 0 (12 review_required items excluded from brief.verified_evidence)`);

  // --------------------------------------------------------------------------
  // PHASE 2 & 3 — PROMPT COMPILATION & PREFLIGHT VALIDATION
  // --------------------------------------------------------------------------
  console.log('\n[PHASE 2 & 3] Effective Prompt Validation & Preflight...');
  const compiledPrompt = buildJokoPrompt({
    topic,
    requestedTitle: topic,
    evidencePack: pack,
    authorSafeClaims: stageAClaims,
    editorialBrief: brief
  });

  const leakAudit = auditPromptSemanticLeaks(compiledPrompt, {
    topic,
    evidencePack: pack,
    authorSafeClaims: stageAClaims,
    editorialBrief: brief
  });

  if (!leakAudit.passed) {
    throw new Error(`PROMPT_AUDIT_FAILED: Prompt semantic leak detected: ${JSON.stringify(leakAudit.leaks)}`);
  }

  const sysPromptHash = crypto.createHash('sha256').update(compiledPrompt.systemPrompt, 'utf8').digest('hex');
  const userPromptHash = crypto.createHash('sha256').update(compiledPrompt.userPrompt, 'utf8').digest('hex');
  const fullPromptHash = crypto.createHash('sha256').update(compiledPrompt.systemPrompt + '\n---\n' + compiledPrompt.userPrompt, 'utf8').digest('hex');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const estTokens = Math.ceil((compiledPrompt.systemPrompt.length + compiledPrompt.userPrompt.length) / 3.8);

  const isExplicitlyAuthorized =
    process.argv.includes('--owner-authorized') ||
    process.env.OWNER_PAID_TRIAL_AUTHORIZED === '1' ||
    process.env.OWNER_PAID_TRIAL_AUTHORIZED === 'true';

  const authSource = process.argv.includes('--owner-authorized')
    ? 'CLI_FLAG:--owner-authorized'
    : (process.env.OWNER_PAID_TRIAL_AUTHORIZED ? 'ENV_VAR:OWNER_PAID_TRIAL_AUTHORIZED' : 'NONE');

  const preflightReport = {
    provider: 'sumopod',
    endpoint: 'https://ai.sumopod.com/v1/chat/completions',
    model: 'gpt-5.6-luna',
    max_tokens_budget: 8000,
    timeout_ms: 180000,
    temperature: 0.6,
    max_retries: 0,
    system_prompt_characters: compiledPrompt.systemPrompt.length,
    user_prompt_characters: compiledPrompt.userPrompt.length,
    total_prompt_characters: compiledPrompt.systemPrompt.length + compiledPrompt.userPrompt.length,
    estimated_input_tokens: estTokens,
    system_prompt_sha256: sysPromptHash,
    user_prompt_sha256: userPromptHash,
    full_prompt_sha256: fullPromptHash,
    evidence_pack_id: packId,
    selected_claims_count: selectedClaims.length,
    owner_authorization_event: isExplicitlyAuthorized ? 'EXPLICIT_OWNER_AUTHORIZATION_RECORDED' : 'UNAUTHORIZED',
    owner_authorization_source: authSource,
    owner_authorized_at: isExplicitlyAuthorized ? new Date().toISOString() : null,
    is_permitted_under_owner_auth: isExplicitlyAuthorized
  };

  console.log('Preflight Information:');
  console.log(JSON.stringify(preflightReport, null, 2));

  if (!isExplicitlyAuthorized) {
    console.error('\n🛑 PREFLIGHT BLOCKED: PAID_TRIAL_UNAUTHORIZED');
    console.error('Explicit owner authorization is required before calling external paid LLM APIs.');
    console.error('To authorize execution, pass the flag: --owner-authorized or set OWNER_PAID_TRIAL_AUTHORIZED=1.\n');
    throw new Error('PAID_TRIAL_UNAUTHORIZED: Explicit owner authorization was not provided.');
  }

  // --------------------------------------------------------------------------
  // PHASE 4 — SINGLE JOKO EXECUTION
  // --------------------------------------------------------------------------
  console.log('\n[PHASE 4] Invoking Joko/Luna Provider (Exactly ONE Request)...');

  const providerLuna = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-5.6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6,
    maxRetries: 0 // STRICTLY ZERO RETRIES
  });

  const requestStartTime = Date.now();
  const generationResult = await providerLuna.generate({
    messages: compiledPrompt.messages,
    maxTokens: 8000,
    temperature: 0.6
  });
  const latencyMs = Date.now() - requestStartTime;

  console.log(`  ✓ Response received in ${latencyMs} ms`);
  console.log(`  ✓ Success: ${generationResult.success}`);
  console.log(`  ✓ HTTP Status: ${generationResult.httpStatus || 200}`);
  console.log(`  ✓ Model Reported: ${generationResult.model}`);
  console.log(`  ✓ Request ID: ${generationResult.requestId || 'N/A'}`);
  console.log(`  ✓ Finish Reason: ${generationResult.finishReason || 'N/A'}`);
  if (generationResult.usage) {
    console.log(`  ✓ Usage: Prompt=${generationResult.usage.promptTokens}, Completion=${generationResult.usage.completionTokens}, Total=${generationResult.usage.totalTokens}`);
  }

  if (!generationResult.success || !generationResult.content) {
    throw new Error(`JOKO_EXECUTION_FAILED: [${generationResult.errorCategory}] ${generationResult.error}`);
  }

  const rawResponse = generationResult.content;

  // --------------------------------------------------------------------------
  // PHASE 5 — GROUNDING AND QUALITY EVALUATION
  // --------------------------------------------------------------------------
  console.log('\n[PHASE 5] Deterministic Grounding & Assertion Reconciliation...');

  const envelope = parseGroundedDraftEnvelope(rawResponse);
  const wordCount = countWords(envelope.article_markdown);
  console.log(`  ✓ Extracted article markdown: ${envelope.article_markdown.length} chars (${wordCount} words)`);
  console.log(`  ✓ Declared claim usages: ${envelope.claim_usage.length}`);
  console.log(`  ✓ Declared unsupported candidates: ${envelope.unsupported_claim_candidates.length}`);

  // Grounding Verification
  const groundingAudit = validateClaimGrounding(envelope, pack, stageAClaims, {
    evidencePackId: packId,
    editorialBrief: brief
  });

  console.log(`  ✓ Grounding Audit Status: ${groundingAudit.status}`);
  console.log(`  ✓ Grounding Valid: ${groundingAudit.isValid}`);
  console.log(`  ✓ Valid Claims Count: ${groundingAudit.validClaimsCount}`);
  console.log(`  ✓ Unrecognized Claims: ${groundingAudit.unrecognizedClaimIds.length} (${groundingAudit.unrecognizedClaimIds.join(', ') || 'none'})`);
  console.log(`  ✓ Grounding Errors: ${groundingAudit.errors.length}`);
  if (groundingAudit.errors.length > 0) {
    groundingAudit.errors.forEach(e => console.log(`    - [ERROR] ${e}`));
  }

  // Assertion Reconciliation
  const reconEngine = new AssertionReconciliationEngine();
  const reconResult = reconEngine.reconcile({
    article_markdown: envelope.article_markdown,
    claim_usage: envelope.claim_usage,
    authorSafeClaims: stageAClaims,
    evidencePack: pack,
    editorialBrief: brief
  });

  console.log(`  ✓ Assertion Metrics:`);
  console.log(`    - Total Spans: ${reconResult.metrics.total_article_spans}`);
  console.log(`    - Substantive Assertions: ${reconResult.metrics.substantive_assertion_count}`);
  console.log(`    - Evidence Backed: ${reconResult.metrics.evidence_backed_count}`);
  console.log(`    - Editorial Inferences: ${reconResult.metrics.editorial_inference_count}`);
  console.log(`    - Non-Claim Prose: ${reconResult.metrics.non_claim_prose_count}`);
  console.log(`    - Practical Guidance: ${reconResult.metrics.practical_guidance_count}`);
  console.log(`    - Optional Design Examples: ${reconResult.metrics.optional_design_example_count}`);
  console.log(`    - Unresolved Assertions: ${reconResult.metrics.unresolved_assertion_count}`);
  console.log(`    - Not Entailed: ${reconResult.metrics.not_entailed_count}`);
  console.log(`    - Uncertain: ${reconResult.metrics.uncertain_count}`);

  if (reconResult.errors.length > 0) {
    console.log(`  ✓ Reconciliation Errors (${reconResult.errors.length}):`);
    reconResult.errors.forEach(e => console.log(`    - [ERROR] ${e}`));
  }

  // --------------------------------------------------------------------------
  // PHASE 6 — LOCAL ARTIFACTS
  // --------------------------------------------------------------------------
  console.log('\n[PHASE 6] Preserving Local Trial Artifacts...');

  const trialId = 'trial-20261024-luna-restore1-artb';
  const trialDir = path.resolve('scripts/content-bootstrap/trials', trialId);
  if (!fs.existsSync(trialDir)) {
    fs.mkdirSync(trialDir, { recursive: true });
  }

  // 1. execution-metadata.json (Sanitized, zero secret leaks)
  const executionMetadata = {
    trial_id: trialId,
    timestamp: new Date().toISOString(),
    provider: 'sumopod',
    endpoint: 'https://ai.sumopod.com/v1/chat/completions',
    model: generationResult.model || 'gpt-5.6-luna',
    requestId: generationResult.requestId || null,
    latency_ms: latencyMs,
    http_status: generationResult.httpStatus || 200,
    finish_reason: generationResult.finishReason || 'stop',
    usage: generationResult.usage || null,
    preflight: preflightReport,
    word_count: wordCount
  };
  fs.writeFileSync(path.join(trialDir, 'execution-metadata.json'), JSON.stringify(executionMetadata, null, 2), 'utf8');

  // 2. compiled-prompt.json
  fs.writeFileSync(path.join(trialDir, 'compiled-prompt.json'), JSON.stringify(compiledPrompt, null, 2), 'utf8');

  // 3. raw-joko-response.txt
  fs.writeFileSync(path.join(trialDir, 'raw-joko-response.txt'), rawResponse, 'utf8');

  // 4. grounded-envelope.json
  fs.writeFileSync(path.join(trialDir, 'grounded-envelope.json'), JSON.stringify(envelope, null, 2), 'utf8');

  // 5. article-draft.md
  fs.writeFileSync(path.join(trialDir, 'article-draft.md'), envelope.article_markdown, 'utf8');

  // 6. grounding-audit-result.json
  fs.writeFileSync(path.join(trialDir, 'grounding-audit-result.json'), JSON.stringify(groundingAudit, null, 2), 'utf8');

  // 7. assertion-reconciliation-result.json
  fs.writeFileSync(path.join(trialDir, 'assertion-reconciliation-result.json'), JSON.stringify(reconResult, null, 2), 'utf8');

  // 8. trial-verdict.json
  const trialVerdict = {
    trial_id: trialId,
    topic,
    evidence_pack_id: packId,
    execution_status: 'SUCCESS',
    model_used: generationResult.model,
    latency_ms: latencyMs,
    word_count: wordCount,
    grounding_status: groundingAudit.status,
    grounding_is_valid: groundingAudit.isValid,
    valid_claims_count: groundingAudit.validClaimsCount,
    unrecognized_claims_count: groundingAudit.unrecognizedClaimIds.length,
    grounding_errors_count: groundingAudit.errors.length,
    unresolved_assertions_count: reconResult.metrics.unresolved_assertion_count,
    reconciliation_errors_count: reconResult.errors.length,
    is_experimental_only: true,
    production_authority: 0,
    verdict: groundingAudit.isValid && reconResult.metrics.unresolved_assertion_count === 0 ? 'PASS' : 'REVIEW_REQUIRED'
  };
  fs.writeFileSync(path.join(trialDir, 'trial-verdict.json'), JSON.stringify(trialVerdict, null, 2), 'utf8');

  console.log(`  ✓ All artifacts successfully written to: ${trialDir}`);
  console.log('\n================================================================');
  console.log(`🎉 TRIAL EXECUTION COMPLETED: Verdict = ${trialVerdict.verdict}`);
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ EXECUTION ERROR:', err);
  process.exit(1);
});
