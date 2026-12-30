/**
 * RancangLoka — Hermes Voice L4 SumoPod Controlled Pilot Runner
 * Milestone: HERMES-VOICE-L4-SUMOPOD-PILOT
 *
 * Established Owner Decision:
 * - Joko Primary Model: GPT-5.6 Luna via SumoPod (Model ID: gpt-5.6-luna)
 * - Provider: SumoPod (https://ai.sumopod.com/v1)
 * - Model ID: gpt-5.6-luna (strictly verified, zero fallback to other models)
 * - Evidence Pack: scripts/content-bootstrap/wave1b-retry/artC/evidence-pack.json
 * - Topic: Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?
 * - Editorial Voice: L4 — Santai Berisi
 * - Golden Sample Anchor: docs/editorial/voice/golden-samples/article-b-l4.md
 * - Attempts: Exactly 1 (maxRetries: 0, automatic retries: OFF)
 * - Publication Status: Strictly DRAFT (publishingAuthority = 0, AUTO_PUBLISH = OFF)
 * - Human Stop Gate: HUMAN_REVIEW_REQUIRED (Owner Review Mandatory)
 *
 * Safety Invariants:
 * - Default execution mode is DRY-RUN PREFLIGHT ONLY.
 * - Live execution requires explicit CLI flag: --execute-authorized
 * - Authorization is scoped ONLY to this single function execution (options.allowPaidExecution).
 * - Global environment variable AUTHORIZE_PAID_EDITORIAL_LLM is NOT enabled.
 * - Hard assertion verifies model ID is strictly 'gpt-5.6-luna' before generation.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeEditorialDraftJob } from '../src/lib/editorial/editorial-runtime.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { evaluateAuthorSafeEvidenceGate } from '../src/lib/editorial/evidence-quality-gate.ts';
import { buildJokoPrompt } from '../src/lib/editorial/joko-prompt-builder.ts';

export function resolveAuthoritativeDraftContent(result) {
  if (typeof result?.finalDraft === 'string' && result.finalDraft.trim().length > 0) {
    return result.finalDraft;
  }
  if (typeof result?.draftEnvelope?.article_markdown === 'string' && result.draftEnvelope.article_markdown.trim().length > 0) {
    return result.draftEnvelope.article_markdown;
  }
  if (typeof result?.rawEnvelope?.article_markdown === 'string' && result.rawEnvelope.article_markdown.trim().length > 0) {
    return result.rawEnvelope.article_markdown;
  }
  if (Array.isArray(result?.attempts) && result.attempts.length > 0) {
    for (let i = result.attempts.length - 1; i >= 0; i--) {
      const att = result.attempts[i];
      if (typeof att?.draftText === 'string' && att.draftText.trim().length > 0) {
        return att.draftText;
      }
      if (typeof att?.draftEnvelope?.article_markdown === 'string' && att.draftEnvelope.article_markdown.trim().length > 0) {
        return att.draftEnvelope.article_markdown;
      }
      if (typeof att?.rawEnvelope?.article_markdown === 'string' && att.rawEnvelope.article_markdown.trim().length > 0) {
        return att.rawEnvelope.article_markdown;
      }
    }
  }
  return null;
}

export function atomicWriteFileSync(filePath, content) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    if (fs.existsSync(tmpPath)) {
      try { fs.unlinkSync(tmpPath); } catch {}
    }
    throw err;
  }
}

export function sanitizeResultSecrets(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const SENSITIVE_KEYS = new Set([
    'apikey', 'api_key', 'authorization', 'bearer', 'sumopod_api_key', 'openrouter_api_key'
  ]);
  return JSON.parse(JSON.stringify(obj, (key, value) => {
    if (typeof key === 'string' && SENSITIVE_KEYS.has(key.toLowerCase())) {
      return '[REDACTED_SECRET]';
    }
    if (typeof value === 'string') {
      if (value.startsWith('sk-') || value.includes('Bearer ') || value.includes('SUMOPOD_API_KEY=')) {
        return '[REDACTED_SECRET]';
      }
    }
    return value;
  }));
}

export function persistTrialArtifacts(result, options = {}) {
  const trialsDir = options.trialsDir || path.resolve('scripts/content-bootstrap/trials');
  const jobId = result.jobId || (options.taskId ? `job_${options.taskId}` : `job_trial_l4_${Date.now()}`);

  // Job-specific artifact identity prevents silent overwrite of historical runs
  const jobRawPath = options.rawOutputPath || path.join(trialsDir, `${jobId}-raw.md`);
  const jobMetaPath = options.metaOutputPath || path.join(trialsDir, `${jobId}-result.json`);

  const rawDraftContent = resolveAuthoritativeDraftContent(result);
  let persistedRawDraft = false;
  let persistedMetaResult = false;

  if (rawDraftContent) {
    atomicWriteFileSync(jobRawPath, rawDraftContent);
    persistedRawDraft = true;
  }

  const sanitizedResult = sanitizeResultSecrets(result);
  atomicWriteFileSync(jobMetaPath, JSON.stringify(sanitizedResult, null, 2));
  persistedMetaResult = true;

  let canonicalRawPath = null;
  let canonicalMetaPath = null;
  if (options.updateCanonicalLatest !== false) {
    canonicalRawPath = path.join(trialsDir, 'voice-l4-sumopod-raw.md');
    canonicalMetaPath = path.join(trialsDir, 'voice-l4-sumopod-result.json');
    try {
      if (rawDraftContent) {
        atomicWriteFileSync(canonicalRawPath, rawDraftContent);
      }
      atomicWriteFileSync(canonicalMetaPath, JSON.stringify(sanitizedResult, null, 2));
    } catch {
      // nonfatal
    }
  }

  return {
    rawDraftPath: jobRawPath,
    metaResultPath: jobMetaPath,
    canonicalRawPath,
    canonicalMetaPath,
    persistedRawDraft,
    persistedMetaResult,
    savedDraftLength: rawDraftContent ? rawDraftContent.length : 0
  };
}

export function resolveSumopodApiKey() {
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const content = fs.readFileSync(labEnvPath, 'utf8');
      const m = content.match(/SUMOPOD_API_KEY\s*=\s*(.+)/);
      if (m && m[1].trim() && !m[1].trim().startsWith('#')) {
        apiKey = m[1].trim();
      }
    }
  }
  return apiKey;
}

export async function main() {
  console.log('================================================================');
  console.log('🏛️ RANCANGLOKA HERMES — JOKO VOICE L4 SUMOPOD PILOT');
  console.log('================================================================\n');

  // 1. Path Resolution & Verification
  const goldenSamplePath = path.resolve('docs/editorial/voice/golden-samples/article-b-l4.md');
  const evidencePackPath = path.resolve('scripts/content-bootstrap/wave1b-retry/artC/evidence-pack.json');
  const taskId = `trial_l4_sumopod_${Date.now()}`;
  const jobId = `job_${taskId}`;
  const jobRawOutputPath = path.resolve(`scripts/content-bootstrap/trials/${jobId}-raw.md`);
  const jobMetaOutputPath = path.resolve(`scripts/content-bootstrap/trials/${jobId}-result.json`);
  const rawOutputPath = path.resolve('scripts/content-bootstrap/trials/voice-l4-sumopod-raw.md');
  const metaOutputPath = path.resolve('scripts/content-bootstrap/trials/voice-l4-sumopod-result.json');

  if (!fs.existsSync(goldenSamplePath)) {
    console.error('❌ ERROR: Golden reference missing at:', goldenSamplePath);
    process.exit(1);
  }

  if (!fs.existsSync(evidencePackPath)) {
    console.error('❌ ERROR: Evidence pack missing at:', evidencePackPath);
    process.exit(1);
  }

  const apiKey = resolveSumopodApiKey();
  if (!apiKey) {
    console.error('❌ ERROR: SUMOPOD_API_KEY not found in process.env or ../rancangloka-ai-lab/.env');
    process.exit(1);
  }

  const evidencePack = JSON.parse(fs.readFileSync(evidencePackPath, 'utf8'));
  const gate = evaluateAuthorSafeEvidenceGate(evidencePack, evidencePack.topic);
  const authorSafeClaims = gate.author_safe_claims.filter(c => c.allowed_for_authoring !== false);

  // 2. Preflight Prompt Compilation & Token Budget Estimation
  const promptContext = {
    topic: evidencePack.topic,
    requestedTitle: evidencePack.topic,
    evidencePack,
    authorSafeClaims,
    editorialVoiceLevel: 'L4',
    enableVoiceL4: true,
    intentProfile: {
      primary_intent: 'DECISION_GUIDE',
      secondary_intents: ['COMPARISON', 'EXPLANATION'],
      confidence: 'HIGH'
    },
    visitorContext: {
      primaryContextId: 'shading_tropis',
      primaryContextLabel: 'Sistem Shading Luar Rumah Tropis',
      primaryPainDimension: 'HEAT_AND_SUN_EXPOSURE',
      openingAngle: 'DIRECT_ANSWER',
      preferredSignature: 'Dewan Redaksi RancangLoka',
      primaryProblem: 'Dinding dan kaca rumah sisi barat atau timur terpapar matahari terik, ruangan gerah dan AC boros, bingung memilih antara overstek atap, sirip louver, awning kanopi, atau secondary facade.',
      competingOptions: ['Overhang Atap', 'Louver/Kisi-kisi', 'Awning/Kanopi', 'Secondary Facade/Skin']
    }
  };

  const compiledPrompt = buildJokoPrompt(promptContext);
  const sysChars = compiledPrompt.systemPrompt.length;
  const userChars = compiledPrompt.userPrompt.length;
  const totalChars = sysChars + userChars;
  const estInputTokens = Math.ceil(totalChars / 3.8); // Indonesian token ratio ~3.8 chars/token
  const estOutputTokens = 2200; // Expected long-form draft: 1,200 - 1,500 words + envelope

  // 3. Provider Setup with Pinned Model: gpt-5.6-luna
  const REQUIRED_MODEL_ID = 'gpt-5.6-luna';
  const providerInstance = new EditorialLlmProvider({
    provider: 'sumopod',
    endpoint: 'https://ai.sumopod.com/v1/chat/completions',
    apiKey,
    model: REQUIRED_MODEL_ID,
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6,
    maxRetries: 0 // Exactly 1 attempt; zero automatic retries
  });

  // Strict Model Pinning Guard — Rejects silent fallback
  if (providerInstance.modelName !== REQUIRED_MODEL_ID) {
    console.error(`❌ CRITICAL SECURITY ERROR: Resolved model '${providerInstance.modelName}' does not match required '${REQUIRED_MODEL_ID}'. Aborting.`);
    process.exit(1);
  }

  const isAuthorized = process.argv.includes('--execute-authorized');

  // 4. Preflight Audit Display
  console.log('📋 PREFLIGHT CONFIGURATION AUDIT:');
  console.log('  Resolved Provider:          ' + providerInstance.providerName + ' (SumoPod API)');
  console.log('  Base URL:                   https://ai.sumopod.com/v1');
  console.log('  Chat Endpoint:              https://ai.sumopod.com/v1/chat/completions');
  console.log('  Resolved Model ID:          ' + providerInstance.modelName + ' [PINNED: GPT-5.6 Luna]');
  console.log('  Assigned Staff:             Joko (content_writer_primary)');
  console.log('  Editorial Voice Level:      L4 — Santai Berisi');
  console.log('  Evidence Pack ID:           ' + (evidencePack.evidence_pack_id || evidencePack.pack_id));
  console.log('  Article Topic:              ' + evidencePack.topic);
  console.log('  Author-Safe Claims Count:   ' + authorSafeClaims.length + ' klaim terverifikasi');
  console.log('  Golden Sample Reference:    docs/editorial/voice/golden-samples/article-b-l4.md');
  console.log('  Estimated Input Tokens:     ~' + estInputTokens + ' tokens (' + totalChars + ' chars prompt)');
  console.log('  Estimated Output Tokens:    ~' + estOutputTokens + ' tokens (1.200 - 1.500 kata)');
  console.log('  Output Token Limit:         8.000 tokens (completion headroom; spending governed by attempt limit)');
  console.log('  Permitted Attempts:         1 attempt only (maxRetries: 0; automatic retries: OFF)');
  console.log('  Job-Specific Raw Draft:     ' + jobRawOutputPath);
  console.log('  Job-Specific Result Meta:   ' + jobMetaOutputPath);
  console.log('  Canonical Raw Draft:        ' + rawOutputPath);
  console.log('  Canonical Review Result:    ' + metaOutputPath);
  console.log('  Publication Status:         DRAFT (publishingAuthority: 0, AUTO_PUBLISH: OFF)');
  console.log('  Human Stop Gate:            HUMAN_REVIEW_REQUIRED (Mandatory Owner Approval)');
  console.log('  Execution Authorization:    ' + (isAuthorized ? 'GRANTED (Scoped runtime options)' : 'PENDING (Dry-run mode default)'));

  // 5. Enforce Default Dry-Run Mode
  if (!isAuthorized) {
    console.log('\n🛑 STOPPING FOR OWNER AUTHORIZATION (DRY-RUN DEFAULT):');
    console.log('  Zero paid completion requests have been sent to SumoPod.');
    console.log('  Model: ' + REQUIRED_MODEL_ID + ' is configured and ready.');
    console.log('  To execute this single trial after owner approval, run:');
    console.log('    node scripts/run-voice-l4-sumopod-trial.js --execute-authorized\n');
    process.exit(0);
  }

  // 6. Live Execution (Executed ONLY when explicitly authorized)
  console.log('\n⚡ INITIATING REAL JOKO L4 GENERATION (MODEL: ' + REQUIRED_MODEL_ID + ')...');

  const taskInput = {
    taskId,
    topic: evidencePack.topic,
    requestedTitle: evidencePack.topic,
    evidencePack,
    editorialVoiceLevel: 'L4',
    enableVoiceL4: true,
    maxRetries: 0,
    visitorContext: promptContext.visitorContext,
    operatorAuth: {
      authorizedBy: 'Owner_Chief_Editor',
      timestamp: new Date().toISOString()
      // Note: allowPaidExecution is deliberately omitted; untrusted payloads cannot self-authorize
    }
  };

  const runtimeOptions = {
    editorialVoiceLevel: 'L4',
    enableVoiceL4: true,
    allowPaidExecution: true, // Trusted runtime option scoped strictly to this single function execution
    providerInstance
  };

  const startTime = Date.now();
  const result = await executeEditorialDraftJob(taskInput, runtimeOptions);
  const durationMs = Date.now() - startTime;

  // 7. Atomic Artifact Persistence (MUST happen BEFORE any terminal reporting)
  let persistSummary = {
    rawDraftPath: jobRawOutputPath,
    metaResultPath: jobMetaOutputPath,
    canonicalRawPath: rawOutputPath,
    canonicalMetaPath: metaOutputPath,
    persistedRawDraft: false,
    persistedMetaResult: false
  };
  try {
    persistSummary = persistTrialArtifacts(result, {
      taskId,
      jobId: result.jobId || jobId,
      rawOutputPath: jobRawOutputPath,
      metaOutputPath: jobMetaOutputPath,
      updateCanonicalLatest: true
    });
  } catch (persistErr) {
    console.error('⚠️ Critical Warning: Error during atomic artifact persistence:', persistErr);
  }

  // 8. Terminal Reporting & Audit Display (Nonessential; isolated from failure)
  try {
    console.log('\n================================================================');
    console.log('📊 EXECUTION RECEIPT & AUDIT:');
    console.log('================================================================');
    console.log(`  Job ID:             ${result.jobId || 'N/A'}`);
    console.log(`  Status:             ${result.status || 'N/A'}`);
    console.log(`  Final Decision:     ${result.finalDecision || 'N/A'}`);
    console.log(`  Publication Status: ${result.publicationStatus || 'DRAFT'} (Immutable)`);
    console.log(`  Stop Gate Status:   ${result.humanStopGateStatus || 'N/A'}`);
    console.log(`  Total Attempts:     ${result.totalAttempts ?? 'N/A'}`);
    console.log(`  Execution Duration: ${typeof durationMs === 'number' ? (durationMs / 1000).toFixed(2) + 's' : 'N/A'}`);

    if (result.authorProvenance) {
      console.log(`  Author:             ${result.authorProvenance.staff_name} (${result.authorProvenance.staff_id})`);
      console.log(`  Provider:           ${result.authorProvenance.provider}`);
      console.log(`  Model:              ${result.authorProvenance.model}`);
    }

    if (result.voice3L4Assessment) {
      const v4 = result.voice3L4Assessment;
      const overallScoreDisplay = typeof v4.overallScore === 'number' ? `${v4.overallScore}/100` : 'N/A';
      const transitionsCount = v4.measurableSignals?.conversationalTransitionsCount ?? 'N/A';

      // Fix undefined.toFixed crash: In nadia-voice-l4.ts, property is avgWordsPerParagraph
      const rawAvgWords = v4.measurableSignals?.avgWordsPerParagraph
        ?? v4.measurableSignals?.averageWordsPerParagraph;
      const avgWordsDisplay = (typeof rawAvgWords === 'number' && !Number.isNaN(rawAvgWords))
        ? rawAvgWords.toFixed(1)
        : 'N/A';

      console.log('\n🎙️ NADIA VOICE L4 SCORECARD:');
      console.log(`  Decision:           ${v4.decision || 'N/A'}`);
      console.log(`  Overall Score:      ${overallScoreDisplay}`);
      console.log(`  Transitions Count:  ${transitionsCount}`);
      console.log(`  Average Words/Para: ${avgWordsDisplay}`);
    }

    if (result.qaResult) {
      const qa = result.qaResult;
      const rawScore = typeof qa.total_score === 'number' ? qa.total_score : (typeof qa.totalScore === 'number' ? qa.totalScore : null);
      const qaScoreDisplay = rawScore !== null ? `${rawScore}/100` : 'N/A';
      const qaStatusDisplay = qa.status || qa.decision || 'N/A';
      console.log('\n🔬 RINA HUMAN WRITING QUALITY:');
      console.log(`  QA Score:           ${qaScoreDisplay}`);
      console.log(`  QA Status:          ${qaStatusDisplay}`);
    }

    if (persistSummary.persistedRawDraft) {
      console.log(`\n📄 Job Raw Draft Persisted:       ${persistSummary.rawDraftPath}`);
      if (persistSummary.canonicalRawPath) {
        console.log(`📄 Canonical Raw Draft Persisted: ${persistSummary.canonicalRawPath}`);
      }
    }
    if (persistSummary.persistedMetaResult) {
      console.log(`📑 Job Result Persisted:          ${persistSummary.metaResultPath}`);
      if (persistSummary.canonicalMetaPath) {
        console.log(`📑 Canonical Result Persisted:    ${persistSummary.canonicalMetaPath}`);
      }
    }
  } catch (reportErr) {
    console.error('⚠️ Warning: Nonfatal error occurred during terminal reporting display:', reportErr);
  }

  console.log('\n✅ EXECUTION COMPLETED. STOPPED FOR OWNER REVIEW.');
}

if (process.argv[1] && path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1])) {
  main().catch(err => {
    console.error('\n❌ Fatal execution error:', err);
    process.exit(1);
  });
}
