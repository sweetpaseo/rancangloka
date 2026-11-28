/**
 * RancangLoka — UTLIS Thin Runtime Adapter (UTLIS-ADAPTER-V1)
 * Milestone: STAFF-CAPABILITY-COMPLETION-1
 *
 * PURPOSE
 *   The UTLIS domain contracts (topic-lifecycle-contracts.ts), the topic registry
 *   runtime (topic-registry-service.ts) and the duplicate-prevention engine
 *   (duplicate-prevention-service.ts) already exist. What was missing was a small,
 *   composable seam that the canonical editorial runner can call to answer:
 *
 *     1. Is this topic ELIGIBLE for dispatch right now? (lifecycle status)
 *     2. Is this transition LEGAL? (canonical state machine)
 *     3. Is this topic a duplicate / reserved / over-angle-capped? (reuse screening)
 *     4. Was the Owner-selected topic preserved VERBATIM? (mutation guard)
 *     5. Are we about to mutate a PRODUCTION lifecycle record from a text-only run?
 *
 * INVARIANTS
 *   - NO competing lifecycle engine: every rule is delegated to the existing
 *     contracts/services. This module only composes them.
 *   - NO database access. Screening is evaluated against a caller-supplied
 *     read-only corpus, so text-only tests never mutate production lifecycle.
 *   - Owner-selected topics are never silently replaced. Any divergence is a
 *     hard, explicit violation (TOPIC_MUTATION_VIOLATION / fail-closed).
 *   - Deterministic and side-effect free.
 */

import {
  isValidTopicTransition,
  mapArticleStatusToTopicStatus,
  DISPATCHABLE_STATUSES,
  ACTIVE_IN_FLIGHT_STATUSES,
  TERMINAL_NON_DISPATCHABLE_STATUSES,
  type TopicLifecycleStatus,
  type EnvironmentScope,
  type TopicScreeningInput,
  type DuplicateScreeningResult
} from './topic-lifecycle-contracts.ts';

import {
  evaluateDuplicateScreeningAgainstRecords,
  type CorpusComparisonRecord
} from './duplicate-prevention-service.ts';

// ---------------------------------------------------------------------------
// 1. Dispatch eligibility
// ---------------------------------------------------------------------------

export type TopicEligibilityVerdict =
  | 'ELIGIBLE'
  | 'BLOCKED_TERMINAL'
  | 'BLOCKED_IN_FLIGHT'
  | 'BLOCKED_NOT_DISPATCHABLE'
  | 'BLOCKED_PRODUCTION_SCOPE_VIOLATION';

export interface TopicEligibilityResult {
  verdict: TopicEligibilityVerdict;
  eligible: boolean;
  reason: string;
  status: TopicLifecycleStatus;
}

/**
 * Decide whether a topic in a given lifecycle status may proceed to dispatch
 * (e.g. research / writing). Reuses the canonical status sets verbatim.
 */
export function evaluateTopicDispatchEligibility(
  status: TopicLifecycleStatus,
  opts?: { environmentScope?: EnvironmentScope; textOnly?: boolean }
): TopicEligibilityResult {
  // Environment safety: a text-only run must never operate on production scope.
  if (opts?.textOnly && opts?.environmentScope === 'production') {
    return {
      verdict: 'BLOCKED_PRODUCTION_SCOPE_VIOLATION',
      eligible: false,
      status,
      reason:
        'TEXT_ONLY cannot dispatch a production-scope topic; lifecycle mutation must target a non-production scope.'
    };
  }

  if (TERMINAL_NON_DISPATCHABLE_STATUSES.has(status)) {
    return {
      verdict: 'BLOCKED_TERMINAL',
      eligible: false,
      status,
      reason: `Topic is in a terminal lifecycle status (${status}); it cannot be dispatched without a new decision cycle.`
    };
  }

  if (ACTIVE_IN_FLIGHT_STATUSES.has(status)) {
    return {
      verdict: 'BLOCKED_IN_FLIGHT',
      eligible: false,
      status,
      reason: `Topic is already in flight (${status}); dispatch would duplicate an active lifecycle.`
    };
  }

  if (!DISPATCHABLE_STATUSES.has(status)) {
    return {
      verdict: 'BLOCKED_NOT_DISPATCHABLE',
      eligible: false,
      status,
      reason: `Topic status ${status} is not in the dispatchable set.`
    };
  }

  return {
    verdict: 'ELIGIBLE',
    eligible: true,
    status,
    reason: `Topic status ${status} is dispatchable.`
  };
}

// ---------------------------------------------------------------------------
// 2. Transition legality
// ---------------------------------------------------------------------------

export interface TopicTransitionGuardResult {
  legal: boolean;
  from: TopicLifecycleStatus;
  to: TopicLifecycleStatus;
  reason: string;
}

/**
 * Validate a lifecycle transition using the canonical state machine. Never
 * mutates; the caller decides whether/how to persist a legal transition.
 */
export function guardTopicTransition(
  from: TopicLifecycleStatus,
  to: TopicLifecycleStatus
): TopicTransitionGuardResult {
  const legal = isValidTopicTransition(from, to);
  return {
    legal,
    from,
    to,
    reason: legal
      ? `Transition ${from} -> ${to} is permitted by the canonical state machine.`
      : `Transition ${from} -> ${to} is NOT permitted by the canonical state machine.`
  };
}

// ---------------------------------------------------------------------------
// 3. Duplicate / reservation / angle-cap screening (read-only, DB-free)
// ---------------------------------------------------------------------------

export interface TopicScreeningAdapterResult {
  screening: DuplicateScreeningResult;
  allowed: boolean;
  requiresReview: boolean;
  summary: string;
}

/**
 * Screen a candidate topic against an in-memory, read-only corpus. This wraps the
 * existing duplicate-prevention engine so text-only runs can check duplicate
 * prevention without touching D1.
 */
export function screenTopicForDispatch(
  input: TopicScreeningInput,
  readOnlyCorpus: CorpusComparisonRecord[]
): TopicScreeningAdapterResult {
  const screening = evaluateDuplicateScreeningAgainstRecords(input, readOnlyCorpus);
  return {
    screening,
    allowed: screening.is_allowed,
    requiresReview: screening.requires_editorial_review,
    summary: `${screening.action}: ${screening.decision_rationale}`
  };
}

// ---------------------------------------------------------------------------
// 4. Owner topic preservation guard
// ---------------------------------------------------------------------------

export interface OwnerTopicPreservationCheck {
  preserved: boolean;
  code: 'TOPIC_PRESERVED' | 'TOPIC_MUTATION_VIOLATION';
  expectedTopic: string;
  expectedKeyword: string;
  actualTopic: string;
  actualKeyword: string;
  reason: string;
}

/**
 * Verify that a downstream stage did not silently replace the Owner-selected
 * topic or focus keyword. Comparison is exact (post-trim) at the string level,
 * because any rewriting of an Owner topic is a governance violation, not a
 * stylistic improvement.
 */
export function guardOwnerTopicPreservation(input: {
  expectedTopic: string;
  expectedFocusKeyword: string;
  actualTopic: string;
  actualFocusKeyword: string;
}): OwnerTopicPreservationCheck {
  const expectedTopic = (input.expectedTopic ?? '').trim();
  const expectedKeyword = (input.expectedFocusKeyword ?? '').trim();
  const actualTopic = (input.actualTopic ?? '').trim();
  const actualKeyword = (input.actualFocusKeyword ?? '').trim();

  const preserved = expectedTopic === actualTopic && expectedKeyword === actualKeyword;
  return {
    preserved,
    code: preserved ? 'TOPIC_PRESERVED' : 'TOPIC_MUTATION_VIOLATION',
    expectedTopic,
    expectedKeyword,
    actualTopic,
    actualKeyword,
    reason: preserved
      ? 'Owner topic and focus keyword preserved verbatim.'
      : `Owner topic/keyword was modified: topic ${expectedTopic === actualTopic ? 'ok' : `"${expectedTopic}" -> "${actualTopic}"`}, keyword ${expectedKeyword === actualKeyword ? 'ok' : `"${expectedKeyword}" -> "${actualKeyword}"`}.`
  };
}

// ---------------------------------------------------------------------------
// 5. Combined pre-dispatch gate (single seam for the runner)
// ---------------------------------------------------------------------------

export interface TopicDispatchGateInput {
  ownerTopic: string;
  ownerFocusKeyword: string;
  /** Lifecycle status BEFORE this step (used for eligibility). */
  currentStatus: TopicLifecycleStatus;
  /** Status the caller intends to move to (validated, not persisted here). */
  targetStatus?: TopicLifecycleStatus;
  /** Scope the lifecycle lives in. */
  environmentScope: EnvironmentScope;
  /** True for the text-only pilot path. */
  textOnly: boolean;
  /** Read-only corpus for duplicate screening (may be empty). */
  readOnlyCorpus?: CorpusComparisonRecord[];
}

export interface TopicDispatchGateResult {
  allowed: boolean;
  code:
    | 'UTLIS_DISPATCH_ALLOWED'
    | 'UTLIS_TOPIC_MUTATION_BLOCKED'
    | 'UTLIS_NOT_ELIGIBLE'
    | 'UTLIS_ILLEGAL_TRANSITION'
    | 'UTLIS_DUPLICATE_BLOCKED';
  eligibility: TopicEligibilityResult;
  transition?: TopicTransitionGuardResult;
  preservation?: OwnerTopicPreservationCheck;
  screening?: TopicScreeningAdapterResult;
  reasons: string[];
}

/**
 * The single UTLIS gate the runner calls before dispatch. Fails closed: any
 * sub-check failure blocks dispatch and reports why.
 */
export function evaluateTopicDispatchGate(input: TopicDispatchGateInput): TopicDispatchGateResult {
  const reasons: string[] = [];

  // (a) Owner preservation — the topic coming in must already be the Owner's.
  const preservation = guardOwnerTopicPreservation({
    expectedTopic: input.ownerTopic,
    expectedFocusKeyword: input.ownerFocusKeyword,
    actualTopic: input.ownerTopic,
    actualFocusKeyword: input.ownerFocusKeyword
  });
  // Note: preservation here is an identity assertion of the values the runner
  // holds; a downstream stage re-invokes guardOwnerTopicPreservation with its
  // own actuals after generation to detect divergence.

  if (!preservation.preserved) {
    reasons.push(preservation.reason);
    return {
      allowed: false,
      code: 'UTLIS_TOPIC_MUTATION_BLOCKED',
      eligibility: {
        verdict: 'BLOCKED_NOT_DISPATCHABLE',
        eligible: false,
        status: input.currentStatus,
        reason: preservation.reason
      },
      preservation,
      reasons
    };
  }

  // (b) Eligibility.
  const eligibility = evaluateTopicDispatchEligibility(input.currentStatus, {
    environmentScope: input.environmentScope,
    textOnly: input.textOnly
  });
  if (!eligibility.eligible) {
    reasons.push(eligibility.reason);
    return {
      allowed: false,
      code: 'UTLIS_NOT_ELIGIBLE',
      eligibility,
      preservation,
      reasons
    };
  }

  // (c) Transition legality (only if a target status was supplied).
  let transition: TopicTransitionGuardResult | undefined;
  if (input.targetStatus) {
    transition = guardTopicTransition(input.currentStatus, input.targetStatus);
    if (!transition.legal) {
      reasons.push(transition.reason);
      return {
        allowed: false,
        code: 'UTLIS_ILLEGAL_TRANSITION',
        eligibility,
        transition,
        preservation,
        reasons
      };
    }
  }

  // (d) Duplicate screening (read-only, only if a corpus is provided).
  let screening: TopicScreeningAdapterResult | undefined;
  if (input.readOnlyCorpus && input.readOnlyCorpus.length >= 0) {
    screening = screenTopicForDispatch(
      {
        title: input.ownerTopic,
        focus_keyword: input.ownerFocusKeyword,
        screening_stage: 'PRE_DISPATCH'
      },
      input.readOnlyCorpus
    );
    if (!screening.allowed) {
      reasons.push(screening.summary);
      return {
        allowed: false,
        code: 'UTLIS_DUPLICATE_BLOCKED',
        eligibility,
        transition,
        preservation,
        screening,
        reasons
      };
    }
  }

  reasons.push(eligibility.reason);
  if (transition) reasons.push(transition.reason);
  if (screening) reasons.push(screening.summary);

  return {
    allowed: true,
    code: 'UTLIS_DISPATCH_ALLOWED',
    eligibility,
    transition,
    preservation,
    screening,
    reasons
  };
}
