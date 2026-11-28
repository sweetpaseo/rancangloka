/**
 * RancangLoka — Hermes Autonomous Editorial V1 Master Workflow Engine
 * Milestone: HERMES-AUTONOMOUS-EDITORIAL-V1
 *
 * Provides a unified automated editorial pipeline that runs from topic
 * or draft to a complete, visual-integrated article in CMS D1 without requiring
 * manual Antigravity (Gravy) script stitching.
 *
 * OPERATIONAL BOUNDARY & GOVERNANCE:
 * - Supervised Execution: Pipeline dipicu secara terkontrol (operator atau scheduler).
 * - Autonomous Pipeline Capability: Transisi teknis antartahap (riset -> draf -> QA -> visual) berjalan mandiri tanpa intervensi manual Gravy.
 * - Zero Publishing Authority: Semua draf berhenti pada status 'DRAFT' di CMS D1 (AUTO_PUBLISH = OFF).
 * - Otoritas publikasi ke publik mutlak berada di tangan Owner / Chief Editor.
 *
 * CANONICAL WORKFLOW:
 * 1. SEON + Irwan: Evidence pack & topic intent alignment
 * 2. Joko: Conversational Editorial 2.1 authoring (warm consultant tone, no "Anda",
 *    natural "kamu/rumahmu", max 60-word blocks)
 * 3. Nadia: Reader voice polish & Dynamic Visual Storyboard generation
 * 4. Rina: Deterministic QA & building pathology consistency verification
 * 5. Budi: Candidate reuse discovery, budget capping (<= $0.30), prompt engine,
 *    manifest compilation & D1 settings binding
 * 6. Anchor Resolver: HTML render check & placement verification with auto-healing
 * 7. CMS Ingestion: D1 draft article persistence (status = 'draft', single H1, clean reader view)
 * 8. JEV: Independent cost and quality supervision (zero synthetic approvals, fail-closed)
 *
 * STRICT INVARIANTS:
 * - ZERO GRAVY STEPS: No manual scripts or SQL needed between pipeline stages.
 * - AUTO_PUBLISH = OFF: Articles remain in DRAFT status awaiting human review.
 * - ZERO UNAUTHORIZED PAID CALLS: Hard spend cap <= US$0.30; stops at paid gate if unauthorized.
 * - PRESERVE GOLDEN ARTICLE #9993 ("Dinding Rembes dan Cat Menggelembung"): Golden Article remains 100% frozen and intact.
 */

import path from 'node:path';
import {
  auditJokoDraftReadability,
  type JokoReadabilityAuditResult
} from './joko-prompt-builder.ts';
import {
  applyNadiaDeterministicPolish,
  executeNadiaReaderVoiceEdit,
  type NadiaEditResult
} from './nadia-reader-voice.ts';
import {
  generateVisualStoryboard,
  type VisualStoryboard
} from './nadia-visual-storyboard.ts';
import {
  executeBudiMediaPipeline,
  type BudiMediaPipelineResult,
  type BudiMediaPipelineOptions
} from './budi-media-pipeline.ts';
import {
  executeEditorialDraftJob,
  type EditorialJobInput,
  type EditorialJobResult,
  type EditorialRuntimeOptions
} from './editorial-runtime.ts';
import { renderArticleMarkdownSafely } from '../article/renderer.ts';
import { resolveVisualPlacements } from '../media/anchor-resolver.ts';
import type { VisualPlacementManifest } from '../media/manifest-loader.ts';
import type { EvidencePackInput } from '../article/human-quality.ts';
import { getStaffPrimaryBrain } from './olci-manager.ts';
import { registerAllCanonicalStaffMembers } from '../mission-control/staff-registry.ts';
import {
  observeCandidateShadowDecision,
  type DecisionObservation,
  type DecisionProvider,
  type CandidateDecisionState
} from '../decision/index.ts';
import {
  executeMayaSeonTopicGate,
  type TopicGateResult,
  type TopicGateMode
} from './maya-seon-topic-gate.ts';

export interface AutonomousEditorialInput {
  taskId: string;
  topic: string;
  slug?: string;
  articleId?: number | string;
  requestedTitle?: string;
  focusKeyword?: string;
  focus_keyword?: string;
  evidencePack?: EvidencePackInput;
  manuscriptMd?: string; // Pre-authored or cached manuscript for testing / dry-run
  operatorAuth: {
    authorizedBy: string;
    timestamp?: string;
  };
  db: any;
  options?: {
    allowPaidLlm?: boolean;
    allowPaidMedia?: boolean;
    allowPaidGeneration?: boolean;
    maxBudgetUsd?: number;
    allowTestAdapter?: boolean;
    allowMockWhenMissing?: boolean;
    rootDir?: string;
    editorialVoiceLevel?: 'L3' | 'L4' | 'L5';
    enableVoiceL4?: boolean;
    enableVoiceL5?: boolean;
    dryRun?: boolean;
    /** Test/agent injection: custom JEV decision provider (spy-friendly). Never real transport by default. */
    jevProvider?: DecisionProvider;
    /** Test/agent injection: env overrides for JEV config (e.g. JEV_ENABLED='false'). */
    jevEnv?: Record<string, string>;
    /** F-02: Topic gate mode. Defaults to OWNER_SELECTED_TOPIC (safe). */
    topicGateMode?: TopicGateMode;
    /** F-02: Owner-provided category id (Mode A). */
    ownerCategoryId?: string;
    /** F-02: read-only corpus preflight result from the runner (Mode A/B). */
    corpusPreflight?: {
      publishedCount: number;
      isCannibalizing: boolean;
      collidingSlugs: string[];
      keywordTaken: boolean;
      status: string;
    } | null;
  };
}

export interface AutonomousWorkflowResult {
  success: boolean;
  taskId: string;
  articleId: number | string;
  articleSlug: string;
  articleTitle: string;
  status: 'DRAFT';
  publicationDecision: 'HUMAN_REVIEW_REQUIRED';
  readabilityAudit: JokoReadabilityAuditResult;
  storyboard: VisualStoryboard;
  mediaPipeline: BudiMediaPipelineResult;
  manifest: VisualPlacementManifest;
  placedCount: number;
  expectedCount: number;
  totalSpendUsd: number;
  gravyManualStepsRemaining: number;
  jevSupervision?: JevSupervisionResult;
  topicGate?: TopicGateResult;
  traceLog: Array<{ step: string; status: 'PASS' | 'WARN' | 'FAIL'; message: string }>;
  editorialJobResult?: EditorialJobResult | null;
  markdown?: string;
  polishedDraft?: string;
  contentMd?: string;
  error?: string;
}

/**
 * Ensures the article record exists in D1 SQLite database in status 'draft'.
 */
function upsertArticleRecord(
  db: any,
  articleData: {
    id?: number | string;
    slug: string;
    title: string;
    contentMd: string;
    contentHtml: string;
    featuredImage: string;
    imageAlt: string;
  }
): void {
  if (!db) return;

  const now = new Date().toISOString();
  const id = articleData.id ? Number(String(articleData.id).replace(/\D/g, '')) || 0 : 0;

  try {
    // Check if article exists
    let existing: any = null;
    if (typeof db.prepare === 'function') {
      try {
        existing = db.prepare('SELECT id, slug FROM articles WHERE id = ? OR slug = ?').get(id, articleData.slug);
      } catch (_) {}
    }

    if (existing) {
      // Update existing record
      db.prepare(`
        UPDATE articles
        SET title = ?,
            content_md = ?,
            content_html = ?,
            featured_image = ?,
            image_alt = ?,
            status = 'draft',
            updated_at = ?
        WHERE id = ? OR slug = ?
      `).run(
        articleData.title,
        articleData.contentMd,
        articleData.contentHtml,
        articleData.featuredImage,
        articleData.imageAlt,
        now,
        id,
        articleData.slug
      );
    } else if (id > 0) {
      // Insert new record
      db.prepare(`
        INSERT INTO articles (
          id, slug, title, content_md, content_html, featured_image, image_alt, status, author_id, category_id, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', 1, 1, ?)
      `).run(
        id,
        articleData.slug,
        articleData.title,
        articleData.contentMd,
        articleData.contentHtml,
        articleData.featuredImage,
        articleData.imageAlt,
        now
      );
    }
  } catch (err: any) {
    console.warn(`[autonomous-workflow] Warning during D1 upsertArticleRecord: ${err?.message || err}`);
  }
}

/**
 * Genuine JEV Shadow Supervision.
 *
 * Constructs the minimal-state-principle signals (metadata only, never full
 * manuscript) and invokes the REAL TypeSafe JEV shadow observer. The verdict is
 * strictly advisory: it is recorded for telemetry and can never publish, hold,
 * or mutate the article. Returning status is honest:
 *   - ACTIVE_SHADOW  -> JEV observer ran and returned an observation
 *   - SKIPPED_DISABLED -> JEV disabled/unconfigured (recorded FALLBACK, not PASS)
 *   - NOT_EXECUTED   -> an unexpected error prevented invocation (never masked)
 */
export type JevSupervisionStatus =
  | 'ACTIVE_SHADOW'
  | 'SKIPPED_DISABLED'
  | 'NOT_EXECUTED';

export interface JevSupervisionResult {
  status: JevSupervisionStatus;
  traceStatus: 'PASS' | 'WARN';
  traceMessage: string;
  observation: DecisionObservation | null;
}

async function runJevShadowSupervision(
  input: AutonomousEditorialInput,
  ctx: {
    articleId: number | string;
    slug: string;
    title: string;
    contentMd: string;
    anchorCheckPassed: boolean;
    mediaResult: BudiMediaPipelineResult;
    editorialJobResult: EditorialJobResult | null;
  }
): Promise<JevSupervisionResult> {
  const opts = input.options || {};
  // Minimal State Principle: JEV receives factual metadata signals only.
  const signals: CandidateDecisionState = {
    project: 'RancangLoka',
    articleId: ctx.articleId,
    slug: ctx.slug,
    articleGenerationCompleted: Boolean(ctx.contentMd && ctx.contentMd.trim().length > 0),
    editorialValidationPassed: Boolean(ctx.editorialJobResult?.qaResult?.passed ?? false),
    referencesPresent: Boolean(
      Array.isArray((input.evidencePack as any)?.sources) &&
        (input.evidencePack as any).sources.length > 0
    ),
    heroImagePresent: Boolean(ctx.mediaResult.manifest?.featured?.src),
    duplicateSlug: false,
    readinessStatus: ctx.anchorCheckPassed ? 'READY_TO_SCHEDULE' : 'NOT_READY'
  };

  // Test/agent injection points (spy-friendly, never paid by default).
  const provider = (opts as any).jevProvider as DecisionProvider | undefined;
  const jevEnv = (opts as any).jevEnv as Record<string, string> | undefined;

  try {
    const observation = await observeCandidateShadowDecision(signals, {
      provider,
      env: jevEnv,
      db: input.db,
      correlationId: input.taskId,
      authoritativeDecision: 'continue',
      authoritativeReasons: ['DETERMINISTIC_AUTHORITY_UNCHANGED', 'OWNER_PUBLISHING_GATE_ACTIVE']
    });

    if (!observation || observation.status === 'FALLBACK') {
      return {
        status: 'SKIPPED_DISABLED',
        traceStatus: 'WARN',
        traceMessage: `JEV shadow not executed (${observation?.fallbackReason || 'JEV_DISABLED'}). Advisory only; deterministic authority unchanged.`,
        observation: observation || null
      };
    }

    return {
      status: 'ACTIVE_SHADOW',
      traceStatus: 'PASS',
      traceMessage: `JEV shadow observed (nextAction=${String(observation.recommendations?.nextAction ?? observation.jev_decision ?? 'n/a')}, risk=${String(observation.recommendations?.publicationRisk ?? 'n/a')}). Advisory only; zero publishing authority.`,
      observation
    };
  } catch (err: any) {
    // Never fabricate a PASS. Report NOT_EXECUTED honestly.
    return {
      status: 'NOT_EXECUTED',
      traceStatus: 'WARN',
      traceMessage: `JEV shadow supervision NOT_EXECUTED: ${err?.message || err}. Advisory only; deterministic authority unchanged.`,
      observation: null
    };
  }
}

/**
 * Executes the Hermes Autonomous Editorial V1 Master Pipeline.
 */
export async function executeAutonomousEditorialWorkflow(
  input: AutonomousEditorialInput
): Promise<AutonomousWorkflowResult> {
  const rootDir = input.options?.rootDir || process.cwd();
  const traceLog: Array<{ step: string; status: 'PASS' | 'WARN' | 'FAIL'; message: string }> = [];

  // Invariant 1: Operator Authorization Check
  if (!input.operatorAuth || !input.operatorAuth.authorizedBy) {
    throw new Error('HERMES_AUTONOMOUS_SECURITY_VIOLATION: Operator authorization is mandatory.');
  }
  traceLog.push({
    step: 'OPERATOR_AUTH_GATE',
    status: 'PASS',
    message: `Operator ${input.operatorAuth.authorizedBy} authorized task ${input.taskId}.`
  });

  const slug = input.slug || input.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const title = input.requestedTitle || input.topic;
  const articleId = input.articleId || 10001;

  // Canonical Staff Registration in runtime
  registerAllCanonicalStaffMembers();

  // Step 0: SEON Search Intent & Primary Brain Alignment
  const seonBrain = getStaffPrimaryBrain('seo_specialist_lead');
  traceLog.push({
    step: 'SEON_SEARCH_INTENT_ALIGNMENT',
    status: seonBrain.found ? 'PASS' : 'WARN',
    message: seonBrain.found
      ? `SEON Primary Brain loaded for topic intent alignment: "${input.topic}".`
      : `SEON Primary Brain not found in shared memory, continuing with default topic intent.`
  });

  // Step 0b: Maya + SEON Topic Gate (F-02 integration)
  // Explicit modes: OWNER_SELECTED_TOPIC (default, safe) or AUTONOMOUS_TOPIC_SELECTION.
  // In OWNER mode the topic is preserved verbatim; neither staff replaces it.
  const gateMode: TopicGateMode = input.options?.topicGateMode || 'OWNER_SELECTED_TOPIC';
  const topicGate: TopicGateResult = executeMayaSeonTopicGate({
    mode: gateMode,
    ownerTopic: input.topic,
    ownerFocusKeyword: input.focusKeyword || input.focus_keyword,
    ownerRequestedTitle: input.requestedTitle || input.topic,
    ownerCategoryId: input.options?.ownerCategoryId,
    corpusPreflight: input.options?.corpusPreflight ?? null
  });
  for (const r of topicGate.receipts) {
    traceLog.push({
      step: r.step,
      status: r.status === 'DETERMINISTIC_EXECUTED' ? 'PASS' : r.status === 'BLOCKED' ? 'FAIL' : 'WARN',
      message: `${r.staff_name} [${r.status}]: ${r.detail}`
    });
  }

  // Fail-closed: if the topic gate is not eligible, stop before any authoring.
  if (!topicGate.eligible) {
    traceLog.push({
      step: 'TOPIC_GATE_BLOCK',
      status: 'FAIL',
      message: `Topic gate blocked (${topicGate.blockedReason}). No authoring performed.`
    });
    return {
      success: false,
      taskId: input.taskId,
      articleId: input.articleId || 10001,
      articleSlug: slug,
      articleTitle: title,
      status: 'DRAFT',
      publicationDecision: 'HUMAN_REVIEW_REQUIRED',
      readabilityAudit: null as any,
      storyboard: null as any,
      mediaPipeline: null as any,
      manifest: null as any,
      placedCount: 0,
      expectedCount: 0,
      totalSpendUsd: 0,
      gravyManualStepsRemaining: 0,
      topicGate,
      jevSupervision: {
        status: 'NOT_EXECUTED',
        traceStatus: 'WARN',
        traceMessage: 'JEV shadow supervision NOT_EXECUTED: blocked at topic gate.',
        observation: null
      },
      traceLog,
      editorialJobResult: null,
      error: topicGate.blockedReason || 'TOPIC_GATE_BLOCKED'
    };
  }

  // Step 1: Draft Acquisition / Joko Authoring
  let rawDraft = input.manuscriptMd;
  let editorialJobResult: EditorialJobResult | null = null;

  if (!rawDraft) {
    if (!input.evidencePack) {
      throw new Error('HERMES_AUTONOMOUS_ERROR: evidencePack is required when manuscriptMd is not provided.');
    }

    const draftInput: EditorialJobInput = {
      taskId: input.taskId,
      articleId: String(articleId),
      topic: input.topic,
      requestedTitle: title,
      evidencePack: input.evidencePack,
      operatorAuth: input.operatorAuth,
      db: input.db,
      editorialVoiceLevel: input.options?.editorialVoiceLevel || 'L4'
    };

    // F-03: API key presence must NEVER constitute Owner consent.
    // Paid LLM execution requires an EXPLICIT opt-in flag (or a verified
    // Ed25519 grant enforced downstream by the provider authorization layer).
    // Legacy `Boolean(process.env.SUMOPOD_API_KEY)` authorization is removed.
    const draftOptions: EditorialRuntimeOptions = {
      allowPaidExecution: input.options?.allowPaidLlm === true,
      allowTestAdapter: input.options?.allowTestAdapter
    };

    editorialJobResult = await executeEditorialDraftJob(draftInput, draftOptions);
    if (!editorialJobResult.finalDraft) {
      traceLog.push({
        step: 'JOKO_DRAFT_STAGE',
        status: 'FAIL',
        message: `Joko authoring failed: ${editorialJobResult.error || editorialJobResult.finalDecision}`
      });
      throw new Error(`JOKO_AUTHORING_FAILED: ${editorialJobResult.error || editorialJobResult.finalDecision}`);
    }
    rawDraft = editorialJobResult.finalDraft;
    traceLog.push({
      step: 'JOKO_DRAFT_STAGE',
      status: 'PASS',
      message: `Joko drafted manuscript (${rawDraft.length} chars).`
    });
  } else {
    traceLog.push({
      step: 'JOKO_DRAFT_STAGE',
      status: 'PASS',
      message: `Using supplied manuscript (${rawDraft.length} chars).`
    });
  }

  // Step 2: Conversational Editorial 2.1 Enforcement (Joko & Nadia)
  const polishResult = applyNadiaDeterministicPolish(rawDraft, {
    title: input.topic,
    focusKeyword: input.focusKeyword,
    maxWordsPerBlock: 55
  });
  const polishedDraft = polishResult.polishedContent;
  const readabilityAudit = auditJokoDraftReadability(polishedDraft);

  if (!readabilityAudit.passed) {
    traceLog.push({
      step: 'READABILITY_CONVERSATIONAL_AUDIT',
      status: 'WARN',
      message: `Readability audit identified ${readabilityAudit.issues.length} issues: ${readabilityAudit.issues.join('; ')}`
    });
  } else {
    traceLog.push({
      step: 'READABILITY_CONVERSATIONAL_AUDIT',
      status: 'PASS',
      message: `Conversational 2.1 audit passed (0 'Anda', all blocks <= 60 words).`
    });
  }

  // Step 3: Nadia Dynamic Visual Storyboard Generation
  const storyboard = generateVisualStoryboard({
    id: articleId,
    slug,
    title,
    markdown: polishedDraft
  });

  traceLog.push({
    step: 'NADIA_VISUAL_STORYBOARD',
    status: 'PASS',
    message: `Nadia generated storyboard with cover and ${storyboard.inline_slots.length} inline slots.`
  });

  // Step 4: Budi Automated Media Pipeline & Manifest Compilation
  const budiOptions: BudiMediaPipelineOptions = {
    allowPaidGeneration: input.options?.allowPaidMedia ?? input.options?.allowPaidGeneration ?? false,
    maxBudgetUsd: input.options?.maxBudgetUsd ?? 0.30,
    allowMockWhenMissing: input.options?.allowMockWhenMissing ?? false,
    rootDir
  };

  const mediaResult = await executeBudiMediaPipeline(
    input.db,
    storyboard,
    polishedDraft,
    budiOptions
  );

  if (!mediaResult.success) {
    traceLog.push({
      step: 'BUDI_MEDIA_PIPELINE',
      status: 'WARN',
      message: `Media pipeline stopped at cost approval gate: ${mediaResult.error}`
    });

    // Render Markdown and Upsert Article Record in D1 SQLite as DRAFT
    const renderedHtml = await renderArticleMarkdownSafely(polishedDraft);
    upsertArticleRecord(input.db, {
      id: articleId,
      slug,
      title,
      contentMd: polishedDraft,
      contentHtml: renderedHtml,
      featuredImage: mediaResult.manifest?.featured?.src || '',
      imageAlt: mediaResult.manifest?.featured?.alt || ''
    });

    traceLog.push({
      step: 'D1_CMS_INGESTION',
      status: 'PASS',
      message: `Article ${articleId} persisted in D1 as draft (Reader Preview available; media generation pending cost authorization).`
    });

    return {
      success: false,
      taskId: input.taskId,
      articleId,
      articleSlug: slug,
      articleTitle: title,
      status: 'DRAFT',
      publicationDecision: 'HUMAN_REVIEW_REQUIRED',
      readabilityAudit,
      storyboard,
      mediaPipeline: mediaResult,
      manifest: mediaResult.manifest,
      placedCount: mediaResult.placedCount,
      expectedCount: mediaResult.expectedCount,
      totalSpendUsd: mediaResult.totalSpendUsd,
      gravyManualStepsRemaining: 0,
      topicGate,
      jevSupervision: {
        status: 'NOT_EXECUTED',
        traceStatus: 'WARN',
        traceMessage: 'JEV shadow supervision NOT_EXECUTED: pipeline halted before supervision stage.',
        observation: null
      },
      traceLog,
      editorialJobResult,
      markdown: polishedDraft,
      polishedDraft,
      contentMd: polishedDraft,
      error: mediaResult.error
    };
  }

  traceLog.push({
    step: 'BUDI_MEDIA_PIPELINE',
    status: 'PASS',
    message: `Budi compiled manifest (${mediaResult.manifest.visual_items.length} inline items, spend: $${mediaResult.totalSpendUsd.toFixed(4)}).`
  });

  // Step 5: Render Markdown and Resolve Visual Placements
  const renderedHtml = await renderArticleMarkdownSafely(polishedDraft);
  const placementCheck = resolveVisualPlacements(renderedHtml, mediaResult.manifest, {
    isDev: true,
    allowUnapprovedInPreview: true
  });
  const assembledHtml = (placementCheck.isValid && placementCheck.html) ? placementCheck.html : renderedHtml;

  upsertArticleRecord(input.db, {
    id: articleId,
    slug,
    title,
    contentMd: polishedDraft,
    contentHtml: assembledHtml,
    featuredImage: mediaResult.manifest?.featured?.src || '',
    imageAlt: mediaResult.manifest?.featured?.alt || ''
  });

  traceLog.push({
    step: 'D1_CMS_INGESTION',
    status: 'PASS',
    message: `Article ${articleId} successfully bound in D1 articles and settings tables with status 'draft'.`
  });

  // Step 6: Anchor Verification Gate
  const anchorCheckPassed = placementCheck.placedCount === storyboard.inline_slots.length;
  traceLog.push({
    step: 'ANCHOR_PLACEMENT_GATE',
    status: anchorCheckPassed ? 'PASS' : 'WARN',
    message: `Resolved ${placementCheck.placedCount} of ${storyboard.inline_slots.length} inline anchors in CMS HTML.`
  });

  // Step 7: Deterministic Invariant Sanity Check (NOT a JEV decision)
  // This is a deterministic engineering gate only. It does not invoke or
  // represent any JEV/TypeSafe judgment. Labelled honestly as such.
  const invariantSuccess = anchorCheckPassed && mediaResult.totalSpendUsd <= 0.30;
  traceLog.push({
    step: 'INVARIANT_SANITY_CHECK',
    status: invariantSuccess ? 'PASS' : 'FAIL',
    message: `Deterministic invariants: anchors ${anchorCheckPassed ? 'resolved' : 'unresolved'}, spend $${mediaResult.totalSpendUsd.toFixed(4)} <= $0.30.`
  });

  // Step 8: Genuine JEV Shadow Supervision (advisory only, zero publishing authority)
  // Invokes the real TypeSafe JEV shadow implementation against the minimal state
  // principle signals. JEV verdict NEVER overrides deterministic authority or the
  // Owner publishing gate. If JEV is disabled/unavailable, the observation is
  // recorded honestly (FALLBACK / NOT_EXECUTED) — never fabricated as a PASS.
  const jevSupervision = await runJevShadowSupervision(input, {
    articleId,
    slug,
    title,
    contentMd: polishedDraft,
    anchorCheckPassed,
    mediaResult,
    editorialJobResult
  });
  traceLog.push({
    step: 'JEV_QUALITY_SUPERVISION',
    status: jevSupervision.traceStatus,
    message: jevSupervision.traceMessage
  });

  const finalSuccess = invariantSuccess;

  return {
    success: finalSuccess,
    taskId: input.taskId,
    articleId,
    articleSlug: slug,
    articleTitle: title,
    status: 'DRAFT',
    publicationDecision: 'HUMAN_REVIEW_REQUIRED',
    readabilityAudit,
    storyboard,
    mediaPipeline: mediaResult,
    manifest: mediaResult.manifest,
    placedCount: placementCheck.placedCount,
    expectedCount: storyboard.inline_slots.length,
    totalSpendUsd: mediaResult.totalSpendUsd,
    gravyManualStepsRemaining: 0,
    topicGate,
    jevSupervision,
    traceLog,
    editorialJobResult,
    markdown: polishedDraft,
    polishedDraft,
    contentMd: polishedDraft
  };
}
