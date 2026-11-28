/**
 * OLCI — Operational Experience Write-Back
 * File: src/lib/editorial/olci-experience-writeback.ts
 *
 * Bridges *validated operational events* (a real editorial run that actually
 * executed) into the OLCI staff-memory store, and offers scoped retrieval.
 *
 * STRICT INVARIANTS
 * -----------------
 * 1. GENUINE EVENTS ONLY. A record may only be derived from an event that
 *    completed on this runtime (status VERIFIED/TESTED) and carries at least one
 *    real evidence reference. Fixture transports, fixtures research packs, and
 *    test references are rejected. No experience is invented.
 * 2. AUTHORIZED WRITES ONLY. Writing requires a well-formed
 *    MemoryWriteAuthorization whose staff_id matches the author, or an explicitly
 *    enabled shared-memory write scope. Otherwise it fails closed.
 * 3. IDEMPOTENT. The experience id is deterministic from the event id, and an
 *    existing record is returned as-is instead of being duplicated.
 * 4. NO LLM CALLS, NO MEMORY DUMPS. Retrieval returns only the top-N relevant,
 *    validated records for a caller-supplied context reference.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  type MemoryWriteAuthorization
} from './shared-memory-adapter.ts';
import {
  type OlciExperienceKind,
  type OlciValidationStatus
} from './olci-contracts.ts';
import {
  getStaffExperiences,
  recordExperience,
  resolveStaffMemoryDir
} from './olci-manager.ts';

export type OperationalExecutionStatus =
  | 'PROPOSED' | 'IMPLEMENTED' | 'EXECUTED' | 'TESTED' | 'VERIFIED'
  | 'UNVERIFIED' | 'BLOCKED' | 'FAILED' | 'SKIPPED';

/** Only completed, non-fixture runs may produce learning. */
const WRITE_BACK_ELIGIBLE_STATUSES = new Set<OperationalExecutionStatus>(['VERIFIED', 'TESTED']);

const CANONICAL_STAFF_IDS = new Set([
  'management_advisor_jefry',
  'content_writer_primary',
  'evidence_researcher_lead',
  'editorial_qa_primary',
  'lokamedia_worker_primary',
  'publication_dispatcher_core',
  'telemetry_observer_jev',
  'audience_language_editor',
  'maya',
  'seo_specialist_lead'
]);

const FIXTURE_REFERENCE = /^(?:test|fixture|dummy|sample|mock|example)[-_.:/]/i;
const FIXTURE_ORIGIN = /FIXTURE|MOCK|STUB|HARDCODED/i;

export interface ValidatedOperationalEvent {
  /** Stable id of the actual run (execution id + job id). */
  eventId: string;
  staffId: string;
  /** Real article reference, e.g. "10030". */
  articleRef: string;
  kind: OlciExperienceKind;
  observedAt: string;
  /** Execution status of the run that produced this event. */
  status: OperationalExecutionStatus;
  /** How far the lesson itself is verified. */
  validation: OlciValidationStatus;
  observation: string;
  /** Deterministic lesson derived from the evaluation (never invented). */
  lesson?: string;
  evidenceRefs: string[];
  sourceOrigin: string;
  /** True when the run used a local transport / fixture research pack. */
  isFixture: boolean;
  context?: string;
  action?: string;
  outcome?: string;
  versionRef?: string;
}

export interface WriteBackResult {
  success: boolean;
  written: boolean;
  idempotent: boolean;
  reason?: string;
  experienceId?: string;
  filePath?: string;
}

function stableHash(value: string): string {
  // Small deterministic FNV-1a (no crypto dependency, stable across platforms).
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function deriveExperienceId(event: Pick<ValidatedOperationalEvent, 'eventId' | 'staffId' | 'articleRef'>): string {
  const role = event.staffId.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const article = String(event.articleRef).replace(/[^a-zA-Z0-9]+/g, '-');
  return `EXP-${role}-${article}-${stableHash(event.eventId)}`;
}

/**
 * Reject events that are not genuine, completed, authorized, evidence-backed
 * operational runs. Returns a machine-readable rejection reason.
 */
export function validateOperationalEvent(
  event: ValidatedOperationalEvent,
  authorization?: MemoryWriteAuthorization
): { ok: boolean; reason?: string } {
  if (!event || typeof event !== 'object') return { ok: false, reason: 'EVENT_MISSING' };
  if (!CANONICAL_STAFF_IDS.has(String(event.staffId || '').toLowerCase())) {
    return { ok: false, reason: 'NON_CANONICAL_STAFF_ID' };
  }
  if (!WRITE_BACK_ELIGIBLE_STATUSES.has(event.status)) {
    return { ok: false, reason: `EXECUTION_NOT_VALIDATED:${event.status}` };
  }
  if (event.isFixture === true) return { ok: false, reason: 'FIXTURE_EXECUTION_CANNOT_WRITE_LEARNING' };
  if (FIXTURE_ORIGIN.test(String(event.sourceOrigin || ''))) {
    return { ok: false, reason: 'FIXTURE_ORIGIN_CANNOT_WRITE_LEARNING' };
  }
  if (!event.eventId || typeof event.eventId !== 'string' || event.eventId.trim().length < 6) {
    return { ok: false, reason: 'EVENT_ID_REQUIRED' };
  }
  if (!event.articleRef || FIXTURE_REFERENCE.test(String(event.articleRef))) {
    return { ok: false, reason: 'REAL_ARTICLE_REFERENCE_REQUIRED' };
  }
  if (!Array.isArray(event.evidenceRefs) || event.evidenceRefs.filter(Boolean).length === 0) {
    return { ok: false, reason: 'EVIDENCE_REFERENCE_REQUIRED' };
  }
  if (!event.observation || event.observation.trim().length < 12) {
    return { ok: false, reason: 'OBSERVATION_REQUIRED' };
  }

  if (authorization) {
    const wellFormed = authorization.authorized === true &&
      typeof authorization.staff_id === 'string' &&
      typeof authorization.reason === 'string' && authorization.reason.trim().length >= 5 &&
      typeof authorization.approved_by === 'string' && authorization.approved_by.trim().length > 0;
    if (!wellFormed) return { ok: false, reason: 'INVALID_WRITE_AUTHORIZATION' };
    if (authorization.staff_id.toLowerCase() !== String(event.staffId).toLowerCase()) {
      return { ok: false, reason: 'AUTHORIZATION_STAFF_MISMATCH' };
    }
  }

  return { ok: true };
}

/**
 * Persist one validated operational experience. Fails closed on fixtures,
 * unvalidated runs, missing evidence, or missing authorization.
 */
export function recordValidatedOperationalExperience(
  event: ValidatedOperationalEvent,
  options: { authorization?: MemoryWriteAuthorization; now?: Date } = {}
): WriteBackResult {
  const check = validateOperationalEvent(event, options.authorization);
  if (!check.ok) {
    return { success: false, written: false, idempotent: false, reason: check.reason };
  }

  const experienceId = deriveExperienceId(event);
  const targetDir = resolveStaffMemoryDir(event.staffId);
  const filePath = path.join(targetDir, `${experienceId}.md`);

  // Idempotency: the same operational event never yields two records.
  if (fs.existsSync(filePath)) {
    return { success: true, written: false, idempotent: true, experienceId, filePath };
  }

  const record = {
    experience_id: experienceId,
    staff_id: String(event.staffId).toLowerCase(),
    article_ref: String(event.articleRef),
    version_ref: event.versionRef,
    observed_at: event.observedAt || (options.now ?? new Date()).toISOString(),
    kind: event.kind,
    observation: event.observation.trim(),
    evidence_refs: event.evidenceRefs.filter(Boolean).slice(0, 20),
    source_origin: event.sourceOrigin,
    context: event.context,
    action: event.action,
    outcome: event.outcome,
    lesson: event.lesson,
    validation: event.validation
  };

  const res = (() => {
    try {
      return recordExperience(record, { authorization: options.authorization });
    } catch (err) {
      // Shared memory refuses unauthorized / read-only writes by throwing.
      // The write-back bridge must fail closed and report, never leak.
      return { success: false, filePath: undefined, error: String((err as Error)?.message || err) };
    }
  })();
  return {
    success: res.success,
    written: res.success,
    idempotent: false,
    experienceId,
    filePath: res.filePath,
    reason: res.success ? undefined : `WRITE_REJECTED_BY_SHARED_MEMORY:${(res as any).error || 'unknown'}`
  };
}

export interface ScopedExperience {
  experience_id: string;
  staff_id: string;
  article_ref: string;
  kind: string;
  validation: string;
  lesson: string;
  observation: string;
}

/**
 * Retrieve a small, relevant set of validated experiences for a task context.
 * Deterministic, read-only, and bounded (top `limit`, default 3).
 */
export function retrieveRelevantExperiences(
  staffId: string,
  filter: { contextRef?: string; articleRef?: string; limit?: number; onlyValidated?: boolean } = {}
): ScopedExperience[] {
  const limit = Math.max(1, Math.min(filter.limit ?? 3, 10));
  const records = getStaffExperiences(staffId, {
    article_ref: filter.articleRef,
    context_ref: filter.contextRef,
    onlyValidated: filter.onlyValidated !== false
  });

  return records.slice(0, limit).map((r) => ({
    experience_id: r.experience_id,
    staff_id: r.staff_id,
    article_ref: r.article_ref,
    kind: String(r.kind),
    validation: String(r.validation),
    lesson: r.lesson || '',
    observation: r.observation || ''
  }));
}