/**
 * Staff Experience Brief — deterministic, bounded consumption of validated OLCI memory
 * File: src/lib/editorial/staff-experience-brief.ts
 *
 * Staff members read a *short* list of their own validated lessons before doing
 * work. No LLM call, no memory dump, no fabricated content:
 *  - only records that reached a validated state are eligible,
 *  - only the requesting staff member's own namespace is read,
 *  - at most 3 lessons and ~600 characters are emitted,
 *  - duplicates collapse, and the same inputs always render the same text.
 */

import { getStaffExperiences } from './olci-manager.ts';
import type { OlciExperienceRecord } from './olci-contracts.ts';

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

/** Staff known to consume operational lessons today. */
export const EXPERIENCE_CONSUMER_STAFF = [
  'evidence_researcher_lead', // Irwan
  'content_writer_primary',   // Joko
  'audience_language_editor', // Nadia
  'editorial_qa_primary',     // Rina
  'lokamedia_worker_primary', // Budi
  'publication_dispatcher_core', // Sari
  'seo_specialist_lead',      // Dimas / SEON
  'management_advisor_jefry'  // Jefry
] as const;

const MAX_LESSONS = 3;
const MAX_LESSON_CHARS = 180;
const MAX_BRIEF_CHARS = 600;
const VALIDATED_STATES = new Set(['verified']);

export interface ExperienceBriefItem {
  experience_id: string;
  article_ref: string;
  kind: string;
  validation: string;
  lesson: string;
}

export interface StaffExperienceBrief {
  staffId: string;
  eligible: boolean;
  items: ExperienceBriefItem[];
  charCount: number;
  truncated: boolean;
  contextRef?: string;
}

function normalise(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function clip(value: string, max: number): string {
  const text = normalise(value);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/**
 * Build a bounded brief of validated lessons owned by `staffId`.
 * Unknown staff identities receive an empty, ineligible brief (fail closed).
 */
export function buildStaffExperienceBrief(
  staffId: string,
  options: { contextRef?: string; articleRef?: string; limit?: number } = {}
): StaffExperienceBrief {
  const id = String(staffId || '').toLowerCase();
  const empty: StaffExperienceBrief = {
    staffId: id,
    eligible: false,
    items: [],
    charCount: 0,
    truncated: false,
    contextRef: options.contextRef
  };
  if (!CANONICAL_STAFF_IDS.has(id)) return empty;

  const limit = Math.max(1, Math.min(options.limit ?? MAX_LESSONS, MAX_LESSONS));
  let records: OlciExperienceRecord[] = [];
  try {
    records = getStaffExperiences(id, {
      article_ref: options.articleRef,
      context_ref: options.contextRef,
      onlyValidated: false
    });
  } catch {
    // Unreadable or absent memory must degrade to "no lessons", never throw.
    return { ...empty, eligible: true };
  }

  const seen = new Set<string>();
  const items: ExperienceBriefItem[] = [];
  let charCount = 0;
  let truncated = false;

  for (const record of records) {
    const validation = String(record.validation || '');
    if (!VALIDATED_STATES.has(validation)) continue;

    const rawLesson = String(record.lesson || record.observation || '');
    if (!normalise(rawLesson)) continue;

    const lesson = clip(rawLesson, MAX_LESSON_CHARS);
    const dedupeKey = lesson.toLowerCase();
    if (seen.has(dedupeKey)) continue;

    if (items.length >= limit || charCount + lesson.length > MAX_BRIEF_CHARS) {
      truncated = true;
      break;
    }

    seen.add(dedupeKey);
    charCount += lesson.length;
    items.push({
      experience_id: String(record.experience_id || ''),
      article_ref: String(record.article_ref || ''),
      kind: String(record.kind || ''),
      validation,
      lesson
    });
  }

  return { staffId: id, eligible: true, items, charCount, truncated, contextRef: options.contextRef };
}

/**
 * Render the brief as a short prompt section. Returns '' when there is nothing
 * validated to learn from, so no prompt space is spent on emptiness.
 */
export function renderExperienceBriefMarkdown(brief: StaffExperienceBrief): string {
  if (!brief.eligible || brief.items.length === 0) return '';

  const lines = brief.items.map((item, i) => {
    const source = item.article_ref ? ` (artikel ${item.article_ref})` : '';
    return `${i + 1}. ${item.lesson}${source}`;
  });

  return [
    '# PELAJARAN DARI PENGALAMAN SEBELUMNYA',
    'Catatan ini berasal dari pekerjaan nyata yang sudah diverifikasi. Pakai sebagai pertimbangan, bukan sebagai aturan kaku.',
    ...lines
  ].join('\n');
}

/** Convenience: build + render in one deterministic call. */
export function getExperienceBriefForPrompt(
  staffId: string,
  options: { contextRef?: string; articleRef?: string; limit?: number } = {}
): string {
  return renderExperienceBriefMarkdown(buildStaffExperienceBrief(staffId, options));
}

// ============================================================================
// ROLE-SCOPED CONSUMPTION
// ============================================================================

/**
 * Where a staff member actually receives validated lessons.
 *
 * PROMPT_INJECTED — the role's own prompt builder retrieves lessons during the
 *   run (Joko: joko-prompt-builder, Nadia: nadia-reader-voice, Maya:
 *   content-strategy-center). The brief below is then only a receipt of that
 *   retrieval, never a second injection surface.
 * TASK_CONTEXT — the role has no prompt surface today, so the lesson is
 *   delivered as a rendered task-context artifact attached to the work record.
 * ADVISORY_QUEUE — supervision roles that read lessons inside their review
 *   surface, with zero gate authority.
 */
export type ExperienceConsumptionSurface = 'PROMPT_INJECTED' | 'TASK_CONTEXT' | 'ADVISORY_QUEUE';

export interface RoleExperienceProfile {
  surface: ExperienceConsumptionSurface;
  /** Domain vocabulary that makes a validated lesson relevant to this role. */
  domains: readonly string[];
}

/**
 * Role → surface → relevance vocabulary. This is deliberately narrow: a role
 * only receives lessons that mention its own domain, so consumption is driven
 * by relevance, not by how many records happen to exist.
 */
export const STAFF_EXPERIENCE_ROLES: Readonly<Record<string, RoleExperienceProfile>> = Object.freeze({
  content_writer_primary: {
    surface: 'PROMPT_INJECTED',
    domains: ['naskah', 'draf', 'prosa', 'pembuka', 'paragraf', 'gaya', 'suara', 'judul']
  },
  audience_language_editor: {
    surface: 'PROMPT_INJECTED',
    domains: ['pembaca', 'bahasa', 'nada', 'keterbacaan', 'suara', 'istilah', 'kalimat']
  },
  maya: {
    surface: 'PROMPT_INJECTED',
    domains: ['topik', 'strategi', 'kanibalisasi', 'korpus', 'sudut', 'kata kunci']
  },
  evidence_researcher_lead: {
    surface: 'TASK_CONTEXT',
    domains: ['riset', 'sumber', 'bukti', 'evid', 'sitasi', 'verifikasi', 'dokumen']
  },
  editorial_qa_primary: {
    surface: 'TASK_CONTEXT',
    domains: ['naskah', 'fakta', 'konsistensi', 'kualitas', 'temuan', 'skor', 'qa']
  },
  lokamedia_worker_primary: {
    surface: 'TASK_CONTEXT',
    domains: ['visual', 'foto', 'media', 'gambar', 'slot', 'rumah', 'kamera']
  },
  publication_dispatcher_core: {
    surface: 'TASK_CONTEXT',
    domains: ['publikasi', 'terbit', 'kesiapan', 'jadwal', 'draft', 'gerbang']
  },
  seo_specialist_lead: {
    surface: 'TASK_CONTEXT',
    domains: ['seo', 'kata kunci', 'judul', 'slug', 'pencarian', 'kanibalisasi']
  },
  management_advisor_jefry: {
    surface: 'ADVISORY_QUEUE',
    domains: ['risiko', 'tinjauan', 'audit', 'keputusan', 'kebijakan', 'konsistensi']
  },
  telemetry_observer_jev: {
    surface: 'ADVISORY_QUEUE',
    domains: ['sinyal', 'telemetri', 'risiko', 'metadata']
  }
});

export type RoleRelevanceMode =
  | 'ROLE_DOMAIN'
  | 'ROLE_DOMAIN_FALLBACK'
  | 'NO_ROLE_PROFILE'
  | 'INELIGIBLE_STAFF';

export interface RoleExperienceBrief {
  staffId: string;
  surface: ExperienceConsumptionSurface | 'NONE';
  eligible: boolean;
  items: ExperienceBriefItem[];
  charCount: number;
  truncated: boolean;
  contextRef?: string;
  relevance: RoleRelevanceMode;
  matchedDomains: string[];
}

/**
 * Build a role-relevant, bounded brief. `ROLE_DOMAIN` means every item matched
 * the role's domain vocabulary. `ROLE_DOMAIN_FALLBACK` is used only when no
 * lesson matched, and is labelled as such so callers can tell the difference.
 * Verified-only remains enforced (candidate/tested lessons never enter).
 */
export function buildRoleExperienceBrief(
  staffId: string,
  options: { contextRef?: string; articleRef?: string; limit?: number } = {}
): RoleExperienceBrief {
  const id = String(staffId || '').toLowerCase();
  const profile = STAFF_EXPERIENCE_ROLES[id];
  const empty: RoleExperienceBrief = {
    staffId: id,
    surface: profile?.surface ?? 'NONE',
    eligible: false,
    items: [],
    charCount: 0,
    truncated: false,
    contextRef: options.contextRef,
    relevance: 'INELIGIBLE_STAFF',
    matchedDomains: []
  };
  if (!CANONICAL_STAFF_IDS.has(id)) return empty;
  if (!profile) return { ...empty, eligible: true, relevance: 'NO_ROLE_PROFILE' };

  const limit = Math.max(1, Math.min(options.limit ?? MAX_LESSONS, MAX_LESSONS));
  let records: OlciExperienceRecord[] = [];
  try {
    records = getStaffExperiences(id, {
      article_ref: options.articleRef,
      context_ref: options.contextRef,
      onlyValidated: false
    });
  } catch {
    return { ...empty, eligible: true, relevance: 'ROLE_DOMAIN_FALLBACK' };
  }

  const domains = profile.domains.map((d) => d.toLowerCase());
  const scored: Array<{
    record: OlciExperienceRecord;
    lessonRaw: string;
    score: number;
    matched: string[];
  }> = [];

  for (const record of records) {
    if (!VALIDATED_STATES.has(String(record.validation || ''))) continue;
    const rawLesson = String(record.lesson || record.observation || '');
    if (!normalise(rawLesson)) continue;
    const haystack =
      `${record.kind || ''} ${record.observation || ''} ${record.lesson || ''} ${record.article_ref || ''}`.toLowerCase();
    const matched = domains.filter((d) => haystack.includes(d));
    scored.push({ record, lessonRaw: rawLesson, score: matched.length, matched });
  }

  const hasDomainSignal = scored.some((entry) => entry.score > 0);
  const ordered = (hasDomainSignal ? scored.filter((entry) => entry.score > 0) : scored).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const byTime = String(b.record.observed_at || '').localeCompare(String(a.record.observed_at || ''));
    if (byTime !== 0) return byTime;
    return String(a.record.experience_id || '').localeCompare(String(b.record.experience_id || ''));
  });

  const seen = new Set<string>();
  const items: ExperienceBriefItem[] = [];
  const matchedDomains = new Set<string>();
  let charCount = 0;
  let truncated = false;

  for (const entry of ordered) {
    const lesson = clip(entry.lessonRaw, MAX_LESSON_CHARS);
    const dedupeKey = lesson.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    if (items.length >= limit || charCount + lesson.length > MAX_BRIEF_CHARS) {
      truncated = true;
      break;
    }
    seen.add(dedupeKey);
    charCount += lesson.length;
    entry.matched.forEach((domain) => matchedDomains.add(domain));
    items.push({
      experience_id: String(entry.record.experience_id || ''),
      article_ref: String(entry.record.article_ref || ''),
      kind: String(entry.record.kind || ''),
      validation: String(entry.record.validation || ''),
      lesson
    });
  }

  return {
    staffId: id,
    surface: profile.surface,
    eligible: true,
    items,
    charCount,
    truncated,
    contextRef: options.contextRef,
    relevance: hasDomainSignal ? 'ROLE_DOMAIN' : 'ROLE_DOMAIN_FALLBACK',
    matchedDomains: Array.from(matchedDomains).sort()
  };
}

const SURFACE_HEADERS: Record<ExperienceConsumptionSurface, string> = {
  PROMPT_INJECTED: '# PELAJARAN DARI PENGALAMAN SEBELUMNYA',
  TASK_CONTEXT: '# KONTEKS TUGAS — PELAJARAN TERVERIFIKASI UNTUK PERAN INI',
  ADVISORY_QUEUE: '# TINJAUAN ADVISORY — PELAJARAN TERVERIFIKASI'
};

/**
 * Render the role brief for its actual consumption surface. Returns '' when
 * there is nothing relevant and verified to hand over, so no artifact is
 * produced just to fill space.
 */
export function renderRoleExperienceBrief(brief: RoleExperienceBrief): string {
  if (!brief || !brief.eligible || brief.items.length === 0) return '';
  const header = brief.surface === 'NONE' ? '# PELAJARAN TERVERIFIKASI' : SURFACE_HEADERS[brief.surface];
  const lines = brief.items.map((item, i) => {
    const source = item.article_ref ? ` (artikel ${item.article_ref})` : '';
    return `${i + 1}. ${item.lesson}${source}`;
  });
  return [
    header,
    'Catatan ini berasal dari pekerjaan nyata yang sudah diverifikasi. Pakai sebagai pertimbangan, bukan sebagai aturan kaku.',
    ...lines
  ].join('\n');
}