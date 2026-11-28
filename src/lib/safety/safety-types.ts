/**
 * RancangLoka — SOAK-0 Safety, Automation Control, and Health Types
 * Milestone: SOAK-0
 * 
 * Formal state machines, interfaces, and contracts for:
 * - Global Automation Mode Controller
 * - Global Emergency Kill Switch
 * - Activation Gate
 * - Circuit Breaker Pattern
 * - Activation Rate Limiting & Overdue Burst Protection
 * - Consolidated Run Ledger Read Model
 * - Subsystem Health Model
 */

import type { DecisionObservation } from '../decision/decision-types.ts';
export type { DecisionObservation };

// ==========================================
// 1. GLOBAL AUTOMATION MODE
// ==========================================

export const AUTOMATION_MODES = [
  'OFF',
  'OBSERVE_ONLY',
  'PLAN_ONLY',
  'CONTROLLED',
  'UNATTENDED'
] as const;

export type AutomationMode = typeof AUTOMATION_MODES[number];

export interface AutomationControlRecord {
  id: number;
  mode: AutomationMode;
  kill_switch_engaged: number; // 0 or 1
  kill_reason: string | null;
  updated_at: string;
  updated_by: string;
}

export interface AutomationCapabilityMatrix {
  canObserve: boolean;
  canPlan: boolean;
  canScheduleControlled: boolean;
  canPublishUnattended: boolean;
  canMutateArticle: boolean; // Always FALSE by design
}

// ==========================================
// 2. HEALTH MODEL
// ==========================================

export const HEALTH_STATUSES = [
  'HEALTHY',
  'DEGRADED',
  'BLOCKED',
  'NO_WORK',
  'PAUSED'
] as const;

export type HealthStatus = typeof HEALTH_STATUSES[number];

export interface SubsystemHealth {
  status: HealthStatus;
  details?: Record<string, any>;
  reason_code?: string;
  timestamp: string;
}

export interface CentralHealthReport {
  timestamp: string;
  overall_status: HealthStatus;
  automation_mode: AutomationMode;
  kill_switch_engaged: boolean;
  circuit_breaker: {
    state: BreakerState;
    failures_recorded: number;
  };
  subsystems: {
    hermes_bridge: SubsystemHealth;
    browser_inspector: SubsystemHealth;
    orchestrator: SubsystemHealth;
    outbox_sender: SubsystemHealth;
    loka_media: SubsystemHealth;
    readiness_gate: SubsystemHealth;
    planner: SubsystemHealth;
    publisher: SubsystemHealth;
    feedback_observer: SubsystemHealth;
    overall_automation: SubsystemHealth;
  };
}

// ==========================================
// 3. CIRCUIT BREAKER
// ==========================================

export const BREAKER_STATES = [
  'CLOSED',
  'OPEN',
  'HALF_OPEN'
] as const;

export type BreakerState = typeof BREAKER_STATES[number];

export interface CircuitBreakerRecord {
  id: string; // e.g. 'global_publisher', 'd1_database'
  state: BreakerState;
  failure_count: number;
  failure_threshold: number;
  last_failure_at: string | null;
  last_state_change_at: string;
  trip_reason: string | null;
  probe_success_count: number;
  probe_required_successes: number;
}

export interface CircuitBreakerTransitionEvent {
  breaker_id: string;
  from_state: BreakerState;
  to_state: BreakerState;
  reason: string;
  timestamp: string;
  actor: string;
}

// ==========================================
// 4. ACTIVATION RATE LIMITER & CATCH-UP
// ==========================================

export interface ActivationSafetyEnvelope {
  maxPublishesPer24h: number;     // e.g. 2
  minSpacingHours: number;        // e.g. 4.0
  maxConcurrentPublishes: number; // 1
  maxCatchUpPerRun: number;       // 1
  staleExecutionThresholdHours: number; // 48
}

export interface OverdueProcessingSummary {
  overdueCount: number;
  admittedExecutionId: string | null;
  rescheduledExecutionIds: string[];
  supersededExecutionIds: string[];
  skippedDueToRateLimit: boolean;
}

// ==========================================
// 5. ACTIVATION GATE PREDICATES
// ==========================================

export interface ActivationGatePredicates {
  orch_recovery_pass: boolean;
  restart_safe_bridge_pass: boolean;
  pub0_frozen: boolean;
  pub1_frozen: boolean;
  pub2_frozen: boolean;
  pub3_production_install_pass: boolean;
  pub3_first_genuine_live_observation_pass: boolean;
  soak_pass: boolean;
  global_kill_switch_pass: boolean;
  circuit_breaker_pass: boolean;
  overall_health_acceptable: boolean;
  no_unexplained_residue: boolean;
}

export interface ActivationGateResult {
  unattended_allowed: boolean;
  predicates: ActivationGatePredicates;
  failing_predicates: string[];
  reason: string;
}

// ==========================================
// 6. FIRST GENUINE ARTICLE GATE
// ==========================================

export interface FirstGenuineArticlePreflight {
  production_health_ok: boolean;
  automation_mode_controlled: boolean;
  kill_switch_disengaged: boolean;
  circuit_breakers_closed: boolean;
  article_editorial_guards_pass: boolean;
  content_hash_verified: boolean;
  media_validated: boolean;
  approval_verified: boolean;
  readiness_ready_to_schedule: boolean;
  plan_active: boolean;
  canonical_conflict_free: boolean;
  publisher_ready: boolean;
  production_cron_disabled: boolean;
}

export interface FirstGenuineArticleGateResult {
  status: 'READY' | 'HOLD';
  reasons: string[];
  preflight: FirstGenuineArticlePreflight;
}

// ==========================================
// 7. CONSOLIDATED RUN LEDGER READ MODEL
// ==========================================

export interface RunLedgerEntry {
  correlation_id: string; // primary correlation key
  topic: string | null;
  orchestration_job_id: string | null;
  evidence_hash: string | null;
  outbox_job_id: string | null;
  ingest_request_id: string | null;
  ingest_receipt_id: string | null;
  d1_article_id: string | null;
  article_slug: string | null;
  article_status: string | null;
  media_job_id: string | null;
  media_asset_id: string | null;
  readiness_snapshot_id: string | null;
  readiness_status: string | null;
  editorial_approval_id: string | null;
  plan_id: string | null;
  planned_target_time: string | null;
  execution_id: string | null;
  execution_status: string | null;
  publication_receipt_id: string | null;
  actual_published_at: string | null;
  feedback_observation_id: string | null;
  authoritative_index_state: string | null;
  shadow_observation?: DecisionObservation | null;
}

// ==========================================
// 8. SOAK RUNNER CONFIG & RESULT
// ==========================================

export interface SoakRunConfig {
  cycleCount: number;
  injectFailures: boolean;
  testCases: string[];
}

export interface SoakRunResult {
  completedCycles: number;
  totalCycleTarget: number;
  success: boolean;
  failedInvariants: string[];
  details: {
    duplicateArticles: number;
    duplicatePublishes: number;
    unexpectedMutations: number;
    secretLeaks: number;
    unexplainedResidue: number;
  };
}

// ==========================================
// 9. AUTOMATION CONTROL AUDIT & MUTATION (Phase 5L12B)
// ==========================================

export interface AutomationControlAuditRecord {
  id: number;
  audit_id: string;
  event_type: 'AUTOMATION_MODE_CHANGED' | 'AUTO_SCHEDULE_CHANGED';
  actor_id: string;
  actor_role: string;
  source: string;
  previous_value: string;
  new_value: string;
  reason: string | null;
  correlation_id: string | null;
  details_json: string;
  created_at: string;
}

export interface ChangeAutomationModeOptions {
  targetMode: AutomationMode;
  actorId: string;
  actorRole?: string;
  source?: string;
  reason?: string | null;
  correlationId?: string | null;
  activationPredicates?: Partial<ActivationGatePredicates>;
}

export interface ChangeAutomationModeResult {
  success: boolean;
  mode: AutomationMode;
  previousMode: AutomationMode;
  changed: boolean;
  auditId: string | null;
  correlationId: string | null;
  message?: string;
  reason?: string;
}

export interface ChangeAutoScheduleOptions {
  enabled: boolean;
  actorId: string;
  actorRole?: string;
  source?: string;
  reason?: string | null;
  correlationId?: string | null;
}

export interface ChangeAutoScheduleResult {
  success: boolean;
  enabled: boolean;
  previousEnabled: boolean;
  changed: boolean;
  auditId: string | null;
  correlationId: string | null;
  message?: string;
  reason?: string;
}

// ==========================================
// 8. EXECUTION INTEGRITY GOVERNANCE
// ==========================================

export const EXECUTION_STATES = [
  'PROPOSED',
  'IMPLEMENTED',
  'EXECUTED',
  'TESTED',
  'VERIFIED',
  'UNVERIFIED',
  'BLOCKED',
  'FAILED',
  'SKIPPED'
] as const;

export type ExecutionState = typeof EXECUTION_STATES[number];

export const CANONICAL_STAFF_MACHINE_IDS = [
  'maya',
  'seo_specialist_lead',
  'evidence_researcher_lead',
  'content_writer_primary',
  'audience_language_editor',
  'editorial_qa_primary',
  'lokamedia_worker_primary',
  'publication_dispatcher_core',
  'telemetry_observer_jev',
  'management_advisor_jefry'
] as const;

export type CanonicalStaffMachineId = typeof CANONICAL_STAFF_MACHINE_IDS[number];

export interface ExecutionReceipt {
  receipt_id: string;
  task_id: string;
  environment: 'HOSTED_SUMOPOD_EU' | 'LOCAL_WINDOWS' | 'CLOUDFLARE_EDGE';
  agent_identity: string;
  staff_ids?: string[];
  staff_id?: string;
  timestamp_iso: string;
  requested_operation: string;
  actual_operation: string;
  status: ExecutionState;
  exit_code: number;
  server_task_id?: string;
  context_id?: string;
  evidence_provenance?: 'LIVE_RESEARCH_VERIFIED' | 'HARDCODED_FIXTURE' | 'CACHED_SNAPSHOT';
  original_qa_decision?: string;
  mutated_from_previous_decision?: boolean;
  artifact_fingerprints: Array<{
    path: string;
    sha256: string;
  }>;
  provider_usage?: {
    model: string;
    prompt_tokens: number;
    completion_tokens: number;
    spend_usd: number;
  };
  latency_ms: number;
  error_sanitized?: string;
}

/**
 * Validates an execution claim against remote integrity invariants.
 * Rejects unsupported claims, fabricated IDs, future/invalid timestamps,
 * noncanonical staff IDs, local substitutions, manual receipt mutations,
 * and operation-specific missing evidence.
 */
export function validateExecutionClaim(
  receipt: Partial<ExecutionReceipt>,
  options: {
    requireLiveFreshness?: boolean;
    maxAgeMs?: number;
    previousDecision?: string;
  } = {}
): {
  valid: boolean;
  classified_status: ExecutionState;
  rejection_reason?: string;
} {
  // 1. Mandatory Operation Specification
  if (!receipt.requested_operation || !receipt.actual_operation) {
    return {
      valid: false,
      classified_status: 'FAILED',
      rejection_reason: 'MISSING_OPERATION_SPECIFICATION'
    };
  }

  // 2. Timestamp Validation: Valid ISO format and anti-future timestamp check
  if (!receipt.timestamp_iso || isNaN(Date.parse(receipt.timestamp_iso))) {
    return {
      valid: false,
      classified_status: 'FAILED',
      rejection_reason: 'INVALID_TIMESTAMP_FORMAT'
    };
  }
  const timestampMs = Date.parse(receipt.timestamp_iso);
  const now = Date.now();
  if (timestampMs > now + 60000) { // Tolerate at most 60s clock skew
    return {
      valid: false,
      classified_status: 'FAILED',
      rejection_reason: 'FUTURE_TIMESTAMP_REJECTED'
    };
  }

  // 3. Process Exit Code Invariant
  if (receipt.exit_code !== undefined && receipt.exit_code !== 0) {
    return {
      valid: false,
      classified_status: 'FAILED',
      rejection_reason: `NON_ZERO_EXIT_CODE_${receipt.exit_code}`
    };
  }

  // 4. Local Runtime Cannot Claim Hosted Execution Invariant
  if (receipt.environment === 'LOCAL_WINDOWS' && (
    receipt.requested_operation.toLowerCase().includes('hosted') ||
    receipt.actual_operation.toLowerCase().includes('hosted') ||
    receipt.status === 'VERIFIED' && receipt.requested_operation.includes('HOSTED_EDITORIAL_V2_ACCEPTANCE')
  )) {
    return {
      valid: false,
      classified_status: 'UNVERIFIED',
      rejection_reason: 'LOCAL_RUNTIME_CANNOT_CLAIM_HOSTED'
    };
  }

  // 5. Anti-Tampering: Receipt Status Promotion Detection
  if (
    receipt.mutated_from_previous_decision ||
    (options.previousDecision && ['HUMAN_WRITING_REWRITE', 'FAILED', 'BLOCKED'].includes(options.previousDecision) &&
      (receipt.status === 'VERIFIED' || receipt.original_qa_decision === 'HUMAN_WRITING_PASS'))
  ) {
    return {
      valid: false,
      classified_status: 'FAILED',
      rejection_reason: 'RECEIPT_STATUS_PROMOTION_PROHIBITED'
    };
  }

  // 6. Canonical Staff Identity Verification
  const staffToCheck = [
    ...(receipt.staff_ids || []),
    ...(receipt.staff_id ? [receipt.staff_id] : [])
  ];
  for (const staffId of staffToCheck) {
    if (!CANONICAL_STAFF_MACHINE_IDS.includes(staffId as any)) {
      return {
        valid: false,
        classified_status: 'FAILED',
        rejection_reason: `NONCANONICAL_STAFF_IDENTITY_${staffId}`
      };
    }
  }

  // 7. Research Provenance Integrity: Fixtures Cannot Claim Live Research
  if (receipt.evidence_provenance === 'HARDCODED_FIXTURE' && receipt.actual_operation.includes('LIVE_RESEARCH')) {
    return {
      valid: false,
      classified_status: 'UNVERIFIED',
      rejection_reason: 'FIXTURE_CANNOT_CLAIM_LIVE_RESEARCH'
    };
  }

  // 8. Operation-Specific Evidence Binding
  const isA2A = receipt.requested_operation.startsWith('a2a_') || receipt.task_id?.startsWith('CHALLENGE-');

  if (receipt.environment === 'HOSTED_SUMOPOD_EU' && receipt.status === 'VERIFIED') {
    if (isA2A) {
      // A2A Remote Operation: Strict regex validation for server-generated task ID
      // Authentic Hermes server task format: task-<16 hex chars>, e.g. task-2cd0872ac2f34e59
      const validA2ATaskRegex = /^task-[0-9a-f]{16}$/i;
      if (!receipt.server_task_id || !validA2ATaskRegex.test(receipt.server_task_id)) {
        return {
          valid: false,
          classified_status: 'UNVERIFIED',
          rejection_reason: 'FABRICATED_OR_INVALID_SERVER_TASK_ID'
        };
      }
      if (!receipt.context_id || !receipt.context_id.startsWith('ctx-')) {
        return {
          valid: false,
          classified_status: 'UNVERIFIED',
          rejection_reason: 'MISSING_OR_INVALID_CONTEXT_ID'
        };
      }
    } else {
      // Non-A2A Hosted Script/CLI Operation: requires verifiable artifact fingerprints or host proof
      if (!receipt.artifact_fingerprints || receipt.artifact_fingerprints.length === 0) {
        return {
          valid: false,
          classified_status: 'UNVERIFIED',
          rejection_reason: 'HOSTED_OPERATION_LACKS_ARTIFACT_FINGERPRINTS'
        };
      }
    }
  }

  // 9. Freshness vs Historical Evidence Distinction
  const ageMs = now - timestampMs;
  if (options.requireLiveFreshness) {
    const liveLimit = options.maxAgeMs || 300000; // 5 minutes for live operational gates
    if (ageMs > liveLimit && receipt.status === 'VERIFIED') {
      return {
        valid: false,
        classified_status: 'UNVERIFIED',
        rejection_reason: 'STALE_FOR_LIVE_DISPATCH'
      };
    }
  } else {
    // Historical evidence retention limit (24 hours)
    if (ageMs > 86400000 && receipt.status === 'VERIFIED') {
      return {
        valid: false,
        classified_status: 'UNVERIFIED',
        rejection_reason: 'EXPIRED_HISTORICAL_EVIDENCE'
      };
    }
  }

  return {
    valid: true,
    classified_status: receipt.status || 'UNVERIFIED'
  };
}

