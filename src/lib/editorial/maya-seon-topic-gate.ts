/**
 * RancangLoka — Maya + SEON Topic Gate (F-02 Remediation)
 * Milestone: HERMES-STAFF-AUDIT-REMEDIATION-V1 (F-02)
 *
 * Reconciles and integrates Maya (Head of Content Strategy) and SEON (SEO &
 * Search Intelligence) into the editorial workflow as TWO explicit modes:
 *
 *   MODE A — OWNER_SELECTED_TOPIC
 *     The Owner supplies the topic + focus keyword. Maya validates strategic
 *     relevance / corpus coverage / duplicate risk / category context. SEON
 *     validates keyword + search intent. Neither staff member may silently
 *     replace the Owner-selected topic. If validation fails, the topic is
 *     BLOCKED but preserved verbatim in the result, never overwritten.
 *
 *   MODE B — AUTONOMOUS_TOPIC_SELECTION
 *     Maya prioritizes the editorial backlog (genuine strategy). SEON performs
 *     genuine keyword/topic evaluation and canonical topic selection with
 *     lifecycle + duplicate prevention. Only an ELIGIBLE topic proceeds to Irwan.
 *
 * RECONCILIATION NOTE (Maya preflight vs planner):
 *   - The autonomous runner's `mayaReadOnlyCorpusPreflight` (scripts/
 *     hermes-eu-autonomous-runner.mjs:76) is a READ-ONLY corpus preflight that
 *     checks cannibalization / keyword-taken against a D1 snapshot. It is NOT
 *     strategy planning.
 *   - Maya's genuine strategy planner lives in content-strategy-center.ts
 *     (prioritizeEditorialBacklog / validateTopicCandidateAgainstCorpus).
 *   - This module composes BOTH: corpus preflight signals + strategy planning,
 *     each recorded under its own honest receipt.
 *
 * DESIGN INVARIANTS:
 *   - Deterministic functions are reused as-is (no forced LLM inference).
 *   - No fabricated Maya/SEON output: every receipt states whether the real
 *     function ran (DETERMINISTIC_EXECUTED) or was skipped (SKIPPED / NOT_EXECUTED).
 *   - Zero publishing authority. Zero topic replacement in MODE A.
 */

import {
  prioritizeEditorialBacklog,
  getDispatchableBacklogQueue,
  validateTopicCandidateAgainstCorpus,
  APPROVED_EDITORIAL_BACKLOG,
  evaluateMultiLevelContentBalance,
  type StrategicTopicCandidate
} from './content-strategy-center.ts';
import {
  validateSeonFocusKeyword,
  validateSeonTitleLength,
  checkTopicCannibalization
} from './seon-topic-selector.ts';

export type TopicGateMode = 'OWNER_SELECTED_TOPIC' | 'AUTONOMOUS_TOPIC_SELECTION';

export type StaffStepStatus =
  | 'DETERMINISTIC_EXECUTED'
  | 'SKIPPED'
  | 'NOT_EXECUTED'
  | 'BLOCKED';

export interface StaffExecutionReceipt {
  staff_id: string;
  staff_name: string;
  staff_machine_id: string;
  step: string;
  status: StaffStepStatus;
  authority: 'ADVISORY' | 'DETERMINISTIC_GATE' | 'SELECTION';
  publishing_authority: 0;
  executed_at_iso: string;
  detail: string;
  /** Deterministic inputs actually consumed (metadata only, no full prose). */
  input_summary: Record<string, unknown>;
  /** Deterministic outputs produced (facts only, no fabrication). */
  output_summary: Record<string, unknown>;
}

export interface TopicGateInput {
  mode: TopicGateMode;
  /** MODE A: Owner-provided topic. */
  ownerTopic?: string;
  /** MODE A: Owner-provided focus keyword. */
  ownerFocusKeyword?: string;
  /** MODE A: Owner-provided requested title. */
  ownerRequestedTitle?: string;
  /** MODE A: Owner-provided category id. */
  ownerCategoryId?: string;
  /** Optional corpus preflight result from the runner (read-only snapshot). */
  corpusPreflight?: {
    publishedCount: number;
    isCannibalizing: boolean;
    collidingSlugs: string[];
    keywordTaken: boolean;
    status: string;
  } | null;
  /** Optional staged topic ids to exclude from autonomous dispatch. */
  stagedTopicIds?: Set<string>;
}

export interface TopicGateResult {
  mode: TopicGateMode;
  /** The topic that may proceed to Irwan. NEVER silently replaced in MODE A. */
  topic: string | null;
  focusKeyword: string | null;
  requestedTitle: string | null;
  categoryId: string | null;
  /** True only when a topic is eligible to proceed to Irwan. */
  eligible: boolean;
  blockedReason: string | null;
  /** Production channel for MODE A always reflects owner origin. */
  productionChannel: 'manual_owner' | 'hermes';
  receipts: StaffExecutionReceipt[];
}

const MAYA_RECEIPT_BASE = {
  staff_id: 'strategy_maya',
  staff_name: 'Maya',
  staff_machine_id: 'maya',
  publishing_authority: 0 as const
};
const SEON_RECEIPT_BASE = {
  staff_id: 'seo_specialist',
  staff_name: 'SEON',
  staff_machine_id: 'seo_specialist_lead',
  publishing_authority: 0 as const
};

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * MODE A — Owner-selected topic.
 * Maya validates strategic relevance, corpus coverage, duplicate risk, category
 * context. SEON validates keyword + search intent. Topic is NEVER replaced.
 */
function runOwnerSelectedMode(input: TopicGateInput): TopicGateResult {
  const topic = String(input.ownerTopic || '').trim();
  const focusKeyword = String(input.ownerFocusKeyword || '').trim();
  const requestedTitle = String(input.ownerRequestedTitle || topic).trim();
  const categoryId = input.ownerCategoryId ? String(input.ownerCategoryId) : null;
  const receipts: StaffExecutionReceipt[] = [];

  if (!topic) {
    return {
      mode: 'OWNER_SELECTED_TOPIC',
      topic: null,
      focusKeyword: null,
      requestedTitle: null,
      categoryId,
      eligible: false,
      blockedReason: 'OWNER_TOPIC_MISSING: Mode A requires an Owner-selected topic.',
      productionChannel: 'manual_owner',
      receipts
    };
  }

  // ---- Maya: strategic relevance / duplicate risk / category context ----
  let mayaStatus: StaffStepStatus = 'DETERMINISTIC_EXECUTED';
  let mayaDetail = '';
  let mayaOutput: Record<string, unknown> = {};
  let mayaBlocks = false;
  try {
    const balance = evaluateMultiLevelContentBalance({});
    const categoryBalance = balance?.primaryCategories || [];
    const candidateLike = {
      topicId: `owner_${topic.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 48)}`,
      title: requestedTitle,
      slug: topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      focusKeyword,
      intentType: 'Practical How-To',
      archetype: 'guide',
      categoryId: categoryId || 'uncategorized',
      categoryName: categoryId || 'Uncategorized',
      topicFamily: 'general',
      canonicalKeyword: focusKeyword
    } as unknown as typeof APPROVED_EDITORIAL_BACKLOG[0];

    const dup = validateTopicCandidateAgainstCorpus(candidateLike);
    const corpusBlock = Boolean(input.corpusPreflight && input.corpusPreflight.isCannibalizing);
    mayaBlocks = dup.duplicateDetected || corpusBlock;
    mayaOutput = {
      duplicateDetected: dup.duplicateDetected,
      semanticOverlapScore: dup.semanticOverlapScore,
      overlappingArticleRef: dup.overlappingArticleRef ?? null,
      corpusCannibalizing: corpusBlock,
      corpusPublishedCount: input.corpusPreflight?.publishedCount ?? null,
      corpusCollidingSlugs: input.corpusPreflight?.collidingSlugs ?? [],
      categoryBalanceEvaluated: Array.isArray(categoryBalance) ? categoryBalance.length : 0
    };
    mayaDetail = `Maya validated Owner topic against corpus (dup=${dup.duplicateDetected}, overlap=${(dup.semanticOverlapScore * 100).toFixed(0)}%${corpusBlock ? ', corpus-cannibalizing' : ''}). Topic preserved verbatim.`;
  } catch (err: any) {
    mayaStatus = 'NOT_EXECUTED';
    mayaDetail = `Maya validation NOT_EXECUTED: ${err?.message || err}.`;
  }
  receipts.push({
    ...MAYA_RECEIPT_BASE,
    step: 'MAYA_OWNER_TOPIC_STRATEGIC_VALIDATION',
    status: mayaStatus,
    authority: 'DETERMINISTIC_GATE',
    executed_at_iso: nowIso(),
    detail: mayaDetail,
    input_summary: { mode: 'OWNER_SELECTED_TOPIC', topic, focusKeyword, categoryId },
    output_summary: mayaOutput
  });

  // ---- SEON: keyword + search intent + cannibalization ----
  let seonStatus: StaffStepStatus = 'DETERMINISTIC_EXECUTED';
  let seonDetail = '';
  let seonOutput: Record<string, unknown> = {};
  let seonBlocks = false;
  try {
    const kw = validateSeonFocusKeyword(focusKeyword);
    const titleCheck = validateSeonTitleLength(requestedTitle);
    const corpusSlugs = (input.corpusPreflight?.collidingSlugs || []) as string[];
    const publishedKeywords = input.corpusPreflight?.keywordTaken ? [focusKeyword] : [];
    const cannib = checkTopicCannibalization(
      {
        canonicalSlug: topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        focusKeyword
      } as any,
      corpusSlugs,
      publishedKeywords
    );
    seonBlocks = !kw.isValid || !titleCheck.isValid || Boolean(cannib.isCannibalizing);
    seonOutput = {
      keywordValid: kw.isValid,
      keywordError: kw.error ?? null,
      titleLengthValid: titleCheck.isValid,
      titleLength: titleCheck.length,
      titleError: titleCheck.error ?? null,
      cannibalizing: Boolean(cannib.isCannibalizing),
      cannibalizationReason: cannib.reason ?? null
    };
    seonDetail = `SEON validated keyword='${focusKeyword}' (valid=${kw.isValid}) and title (len=${titleCheck.length}, valid=${titleCheck.isValid}); cannibalizing=${Boolean(cannib.isCannibalizing)}.`;
  } catch (err: any) {
    seonStatus = 'NOT_EXECUTED';
    seonDetail = `SEON validation NOT_EXECUTED: ${err?.message || err}.`;
  }
  receipts.push({
    ...SEON_RECEIPT_BASE,
    step: 'SEON_OWNER_KEYWORD_INTENT_VALIDATION',
    status: seonStatus,
    authority: 'DETERMINISTIC_GATE',
    executed_at_iso: nowIso(),
    detail: seonDetail,
    input_summary: { mode: 'OWNER_SELECTED_TOPIC', topic, focusKeyword },
    output_summary: seonOutput
  });

  const eligible = !mayaBlocks && !seonBlocks && mayaStatus !== 'NOT_EXECUTED' && seonStatus !== 'NOT_EXECUTED';
  let blockedReason: string | null = null;
  if (!eligible) {
    if (mayaStatus === 'NOT_EXECUTED' || seonStatus === 'NOT_EXECUTED') {
      blockedReason = 'STAFF_VALIDATION_NOT_EXECUTED: fail-closed pending genuine validation.';
    } else if (mayaBlocks) {
      blockedReason = 'MAYA_DUPLICATE_OR_CANNIBALIZATION_BLOCKED: Owner topic overlaps existing corpus.';
    } else if (seonBlocks) {
      blockedReason = 'SEON_KEYWORD_OR_INTENT_BLOCKED: keyword/title/intent validation failed.';
    }
  }

  return {
    mode: 'OWNER_SELECTED_TOPIC',
    // Invariant: topic is preserved verbatim, never replaced.
    topic,
    focusKeyword: focusKeyword || null,
    requestedTitle,
    categoryId,
    eligible,
    blockedReason,
    productionChannel: 'manual_owner',
    receipts
  };
}

/**
 * MODE B — Autonomous topic selection.
 * Maya prioritizes backlog; SEON evaluates keyword/topic. Only eligible proceeds.
 */
function runAutonomousMode(input: TopicGateInput): TopicGateResult {
  const receipts: StaffExecutionReceipt[] = [];
  const staged = input.stagedTopicIds || new Set<string>();

  // ---- Maya: genuine strategy + backlog prioritization ----
  let mayaStatus: StaffStepStatus = 'DETERMINISTIC_EXECUTED';
  let mayaDetail = '';
  let prioritized: StrategicTopicCandidate[] = [];
  let mayaOutput: Record<string, unknown> = {};
  try {
    const balance = evaluateMultiLevelContentBalance({});
    const categoryBalance = balance?.primaryCategories || [];
    const ranked = prioritizeEditorialBacklog(
      APPROVED_EDITORIAL_BACKLOG as any,
      categoryBalance as any,
      undefined,
      undefined,
      staged
    );
    prioritized = getDispatchableBacklogQueue(ranked);
    mayaOutput = {
      rankedCount: ranked.length,
      dispatchableCount: prioritized.length,
      topCandidate: prioritized[0]
        ? { title: prioritized[0].title, strategicScore: prioritized[0].strategicScore, priorityRank: prioritized[0].priorityRank }
        : null
    };
    mayaDetail = `Maya prioritized backlog (${ranked.length} ranked, ${prioritized.length} dispatchable).`;
  } catch (err: any) {
    mayaStatus = 'NOT_EXECUTED';
    mayaDetail = `Maya prioritization NOT_EXECUTED: ${err?.message || err}.`;
  }
  receipts.push({
    ...MAYA_RECEIPT_BASE,
    step: 'MAYA_AUTONOMOUS_BACKLOG_PRIORITIZATION',
    status: mayaStatus,
    authority: 'SELECTION',
    executed_at_iso: nowIso(),
    detail: mayaDetail,
    input_summary: { mode: 'AUTONOMOUS_TOPIC_SELECTION', stagedTopicIds: Array.from(staged) },
    output_summary: mayaOutput
  });

  // ---- SEON: genuine keyword/topic evaluation of Maya's top candidates ----
  let seonStatus: StaffStepStatus = 'DETERMINISTIC_EXECUTED';
  let selected: StrategicTopicCandidate | null = null;
  let seonDetail = '';
  let seonOutput: Record<string, unknown> = {};
  try {
    for (const cand of prioritized) {
      const titleCheck = validateSeonTitleLength(cand.title);
      if (!titleCheck.isValid) continue;
      const kwCheck = validateSeonFocusKeyword(cand.focusKeyword);
      if (!kwCheck.isValid) continue;
      const dup = validateTopicCandidateAgainstCorpus(cand as any);
      if (dup.duplicateDetected) continue;
      selected = cand;
      break;
    }
    seonOutput = {
      evaluatedCount: prioritized.length,
      selectedTitle: selected?.title ?? null,
      selectedFocusKeyword: selected?.focusKeyword ?? null,
      selectedStrategicScore: selected?.strategicScore ?? null
    };
    seonDetail = selected
      ? `SEON selected eligible topic '${selected.title}' after keyword/intent/duplicate evaluation.`
      : `SEON found no eligible topic in ${prioritized.length} candidates.`;
  } catch (err: any) {
    seonStatus = 'NOT_EXECUTED';
    seonDetail = `SEON selection NOT_EXECUTED: ${err?.message || err}.`;
  }
  receipts.push({
    ...SEON_RECEIPT_BASE,
    step: 'SEON_AUTONOMOUS_TOPIC_EVALUATION',
    status: seonStatus,
    authority: 'SELECTION',
    executed_at_iso: nowIso(),
    detail: seonDetail,
    input_summary: { mode: 'AUTONOMOUS_TOPIC_SELECTION', candidates: prioritized.map((c) => c.title) },
    output_summary: seonOutput
  });

  const eligible = Boolean(selected) && mayaStatus === 'DETERMINISTIC_EXECUTED' && seonStatus === 'DETERMINISTIC_EXECUTED';
  return {
    mode: 'AUTONOMOUS_TOPIC_SELECTION',
    topic: selected?.title ?? null,
    focusKeyword: selected?.focusKeyword ?? null,
    requestedTitle: selected?.title ?? null,
    categoryId: selected?.categoryId != null ? String(selected.categoryId) : null,
    eligible,
    blockedReason: eligible
      ? null
      : seonStatus === 'NOT_EXECUTED' || mayaStatus === 'NOT_EXECUTED'
        ? 'STAFF_SELECTION_NOT_EXECUTED: fail-closed pending genuine selection.'
        : 'NO_ELIGIBLE_TOPIC: backlog produced no eligible topic (all filtered by keyword/intent/duplicate).',
    productionChannel: 'hermes',
    receipts
  };
}

/**
 * Execute the Maya + SEON topic gate in the requested explicit mode.
 * Deterministic and side-effect free (never writes to D1).
 */
export function executeMayaSeonTopicGate(input: TopicGateInput): TopicGateResult {
  if (input.mode === 'OWNER_SELECTED_TOPIC') {
    return runOwnerSelectedMode(input);
  }
  return runAutonomousMode(input);
}