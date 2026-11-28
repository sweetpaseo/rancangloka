/**
 * STAFF-EXPERIENCE-BRIEF-1
 * Bounded, deterministic consumption of validated OLCI memory by every editorial
 * staff member. Isolated temp memory directory; no network, no LLM, no dump.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MEMORY_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-experience-brief-'));
process.env.RANCANGLOKA_SHARED_MEMORY_DIR = MEMORY_DIR;
delete process.env.ENABLE_SHARED_MEMORY_WRITES;

const { recordValidatedOperationalExperience } = await import('../src/lib/editorial/olci-experience-writeback.ts');
const {
  buildStaffExperienceBrief,
  renderExperienceBriefMarkdown,
  getExperienceBriefForPrompt,
  buildRoleExperienceBrief,
  renderRoleExperienceBrief,
  STAFF_EXPERIENCE_ROLES,
  EXPERIENCE_CONSUMER_STAFF
} = await import('../src/lib/editorial/staff-experience-brief.ts');
const { buildOperationalWriteBackEvents } = await import('./hermes-eu-autonomous-runner.mjs');

let passed = 0;
let total = 0;

function test(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    process.exitCode = 1;
  }
}

function authorise(staffId) {
  return { authorized: true, staff_id: staffId, reason: 'Owner-approved operational learning capture', approved_by: 'owner_test' };
}

function seed(staffId, overrides = {}) {
  const event = {
    eventId: overrides.eventId || `exec-${staffId}-1:job-1`,
    staffId,
    articleRef: overrides.articleRef || '10030',
    kind: overrides.kind || 'success',
    observedAt: overrides.observedAt || new Date().toISOString(),
    status: 'VERIFIED',
    validation: overrides.validation || 'verified',
    observation: overrides.observation || `Eksekusi nyata untuk ${staffId} pada artikel 10030 selesai dan diverifikasi.`,
    lesson: overrides.lesson || `Pelajaran ${staffId}: periksa bukti primer sebelum menyimpulkan.`,
    evidenceRefs: ['SRC-1'],
    sourceOrigin: 'EDITORIAL_TEXT_ONLY_RUNTIME_DETERMINISTIC',
    isFixture: false
  };
  return recordValidatedOperationalExperience(event, { authorization: authorise(staffId) });
}

console.log('===========================================================');
console.log('STAFF EXPERIENCE BRIEF — BOUNDED CONSUMPTION TESTS');
console.log('===========================================================');

test('1. All eight consumer staff members can read their own brief', () => {
  assert.equal(EXPERIENCE_CONSUMER_STAFF.length, 8);
  for (const staffId of EXPERIENCE_CONSUMER_STAFF) {
    seed(staffId, { lesson: `Pelajaran khusus untuk ${staffId} tentang pemeriksaan bukti dan keputusan.` });
    const brief = buildStaffExperienceBrief(staffId);
    assert.equal(brief.eligible, true, `${staffId} must be eligible`);
    assert.equal(brief.items.length, 1, `${staffId} must see its own lesson`);
    assert.match(brief.items[0].lesson, new RegExp(staffId.split('_')[0]));
  }
});

test('2. Each staff member only sees its own namespace', () => {
  const jefry = buildStaffExperienceBrief('management_advisor_jefry');
  assert.ok(!jefry.items.some((i) => i.lesson.includes('content_writer_primary')));
  const joko = buildStaffExperienceBrief('content_writer_primary');
  assert.ok(!joko.items.some((i) => i.lesson.includes('management_advisor_jefry')));
});

test('3. Non-canonical staff identities receive an ineligible, empty brief', () => {
  const brief = buildStaffExperienceBrief('intruder_bot');
  assert.equal(brief.eligible, false);
  assert.equal(brief.items.length, 0);
  assert.equal(renderExperienceBriefMarkdown(brief), '');
});

test('4. Unvalidated lessons never reach the brief', () => {
  seed('content_writer_primary', {
    eventId: 'exec-observed-1',
    validation: 'observed',
    lesson: 'Catatan observasi yang belum diverifikasi sama sekali.'
  });
  seed('content_writer_primary', {
    eventId: 'exec-tested-1',
    validation: 'tested',
    lesson: 'Catatan yang baru diuji dan belum terverifikasi penuh.'
  });
  const brief = buildStaffExperienceBrief('content_writer_primary');
  assert.ok(!brief.items.some((i) => i.lesson.includes('belum diverifikasi')));
  assert.ok(!brief.items.some((i) => i.lesson.includes('belum terverifikasi')));
});

test('5. Duplicate lessons collapse into one brief item', () => {
  const existing = buildStaffExperienceBrief('seo_specialist_lead');
  assert.equal(existing.items.length, 1, 'precondition: exactly one seo lesson seeded');
  const before = existing.items.length;
  seed('seo_specialist_lead', { eventId: 'exec-seo-dupe', lesson: existing.items[0].lesson });
  const after = buildStaffExperienceBrief('seo_specialist_lead').items.length;
  assert.equal(after, before, 'duplicate lesson text must not add an item');
});

test('6. The brief is capped at three lessons and marks truncation', () => {
  const staffId = 'publication_dispatcher_core';
  for (let i = 0; i < 4; i++) {
    seed(staffId, { eventId: `exec-cap-${i}`, lesson: `Pelajaran berbeda nomor ${i} untuk pemeriksaan publikasi artikel.` });
  }
  const brief = buildStaffExperienceBrief(staffId);
  assert.ok(brief.items.length <= 3);
  assert.equal(brief.truncated, true);
});

test('7. The brief respects the 600-character budget', () => {
  const staffId = 'management_advisor_jefry';
  for (let i = 0; i < 3; i++) {
    seed(staffId, { eventId: `exec-long-${i}`, lesson: `${'Tinjauan independen yang panjang '.repeat(12)}bagian ${i}.` });
  }
  const brief = buildStaffExperienceBrief(staffId);
  assert.ok(brief.charCount <= 600, `charCount was ${brief.charCount}`);
  const rendered = renderExperienceBriefMarkdown(brief);
  assert.ok(rendered.length < 900, `rendered brief should stay small, was ${rendered.length}`);
});

test('8. An empty namespace yields no rendered section (no filler text)', () => {
  const brief = buildStaffExperienceBrief('maya');
  assert.equal(brief.eligible, true);
  assert.equal(brief.items.length, 0);
  assert.equal(renderExperienceBriefMarkdown(brief), '');
  assert.equal(getExperienceBriefForPrompt('maya'), '');
});

test('9. Rendering is deterministic and dump-free', () => {
  const a = getExperienceBriefForPrompt('content_writer_primary');
  const b = getExperienceBriefForPrompt('content_writer_primary');
  assert.equal(a, b);
  assert.ok(a.length > 0);
  assert.ok(!/EXP-/.test(a), 'brief must not dump internal experience ids');
  assert.ok(!/[A-Za-z]:\\\\|\\\/(?:opt|home|Users)\\\//.test(a), 'brief must not leak filesystem paths');
  assert.ok(!/\n## 1\. Observation/.test(a), 'brief must not dump the stored record body');
});

test('10. Consultation is advisory: the brief carries no verdict or score authority', () => {
  const brief = buildStaffExperienceBrief('editorial_qa_primary');
  const keys = Object.keys(brief).sort();
  assert.deepEqual(keys, ['charCount', 'contextRef', 'eligible', 'items', 'staffId', 'truncated']);
  for (const item of brief.items) {
    assert.deepEqual(Object.keys(item).sort(),
      ['article_ref', 'experience_id', 'kind', 'lesson', 'validation']);
  }
});

// ---------------------------------------------------------------------------
// ROLE-SCOPED CONSUMPTION
// ---------------------------------------------------------------------------

test('11. Every consuming role declares a delivery surface', () => {
  for (const staffId of [...EXPERIENCE_CONSUMER_STAFF, 'maya']) {
    assert.ok(STAFF_EXPERIENCE_ROLES[staffId], `${staffId} must have a role consumption profile`);
    assert.ok(['PROMPT_INJECTED', 'TASK_CONTEXT', 'ADVISORY_QUEUE'].includes(STAFF_EXPERIENCE_ROLES[staffId].surface));
  }
  const surfaces = new Set(Object.values(STAFF_EXPERIENCE_ROLES).map((profile) => profile.surface));
  assert.deepEqual([...surfaces].sort(), ['ADVISORY_QUEUE', 'PROMPT_INJECTED', 'TASK_CONTEXT']);
});

test('12. A role receives only lessons that match its own domain vocabulary', () => {
  const staffId = 'telemetry_observer_jev';
  seed(staffId, {
    eventId: 'exec-jev-relevant-1',
    lesson: 'Sinyal risiko tinggi muncul ketika metadata artikel tidak lengkap saat audit.'
  });
  seed(staffId, {
    eventId: 'exec-jev-unrelated-1',
    lesson: 'Pelajaran umum tentang penyusunan jadwal perjalanan dinas kantor.'
  });

  const brief = buildRoleExperienceBrief(staffId, { limit: 3 });
  assert.equal(brief.surface, 'ADVISORY_QUEUE');
  assert.equal(brief.relevance, 'ROLE_DOMAIN');
  assert.equal(brief.items.length, 1, 'unrelated lesson must not be delivered');
  assert.match(brief.items[0].lesson, /Sinyal risiko/);
  assert.ok(brief.matchedDomains.includes('sinyal'));
});

test('13. Tested candidate knowledge never reaches a role brief', () => {
  const staffId = 'telemetry_observer_jev';
  seed(staffId, {
    eventId: 'exec-jev-tested-1',
    validation: 'tested',
    lesson: 'Sinyal telemetri dari uji awal yang belum diverifikasi penuh.'
  });
  const brief = buildRoleExperienceBrief(staffId);
  assert.ok(!brief.items.some((item) => item.lesson.includes('uji awal')));
});

test('14. No domain match is labelled as a fallback, never as relevance', () => {
  seed('maya', {
    eventId: 'exec-maya-unrelated-1',
    lesson: 'Pelajaran tentang penyusunan anggaran perjalanan dinas.'
  });
  const brief = buildRoleExperienceBrief('maya');
  assert.equal(brief.relevance, 'ROLE_DOMAIN_FALLBACK');
  assert.equal(brief.items.length, 1);
});

test('15. Task-context rendering is surface-labelled and dump-free', () => {
  const brief = buildRoleExperienceBrief('publication_dispatcher_core', { contextRef: 'kesiapan publikasi' });
  const rendered = renderRoleExperienceBrief(brief);
  assert.match(rendered, /KONTEKS TUGAS/);
  assert.ok(!/EXP-/.test(rendered), 'must not dump experience ids');
  assert.ok(!/[A-Za-z]:\\\\/.test(rendered), 'must not leak filesystem paths');
});

// ---------------------------------------------------------------------------
// CLI WRITE-BACK EVENT DERIVATION
// ---------------------------------------------------------------------------

const baseRun = {
  executionId: 'exec-10030',
  jobId: 'job-1',
  articleRef: '10030',
  topic: 'Atap Spandek vs Genteng Pasir',
  focusKeyword: 'atap spandek vs genteng pasir',
  qaScore: 92,
  issues: [],
  research: { status: 'COMPLETED', retrievedDocuments: [{ source_id: 'SRC-1' }, { source_id: 'SRC-2' }] },
  jokoCompleted: true,
  nadiaCompleted: true,
  nadiaSkipped: false,
  rinaCompleted: true,
  authenticSourceCount: 2,
  usesLocalTransport: false
};

test('16. A verified run derives one event per staff that actually produced work', () => {
  const events = buildOperationalWriteBackEvents({ ...baseRun, decision: 'HUMAN_WRITING_PASS' });
  assert.deepEqual(events.map((event) => event.staffId).sort(), [
    'audience_language_editor',
    'content_writer_primary',
    'editorial_qa_primary',
    'evidence_researcher_lead'
  ]);
  for (const event of events) {
    assert.equal(event.validation, 'verified');
    assert.equal(event.status, 'VERIFIED');
    assert.ok(event.evidenceRefs.includes('SRC-1'));
    assert.equal(event.isFixture, false);
  }
});

test('17. A non-PASS run is stored as candidate (tested) knowledge', () => {
  const events = buildOperationalWriteBackEvents({ ...baseRun, decision: 'REVISE' });
  assert.ok(events.length > 0);
  for (const event of events) {
    assert.equal(event.validation, 'tested');
    assert.equal(event.status, 'TESTED');
  }
});

test('18. Fixture transports are flagged, and runs without real sources derive nothing', () => {
  const fixtureEvents = buildOperationalWriteBackEvents({
    ...baseRun,
    decision: 'HUMAN_WRITING_PASS',
    usesLocalTransport: true
  });
  assert.ok(fixtureEvents.every((event) => event.isFixture === true));

  const emptyEvidence = buildOperationalWriteBackEvents({
    ...baseRun,
    decision: 'HUMAN_WRITING_PASS',
    research: { status: 'COMPLETED', retrievedDocuments: [] }
  });
  assert.equal(emptyEvidence.length, 0, 'no lesson without a real evidence reference');
});

test('19. Staff whose work never ran produce no write-back event', () => {
  const events = buildOperationalWriteBackEvents({
    ...baseRun,
    decision: 'HUMAN_WRITING_PASS',
    nadiaCompleted: false,
    rinaCompleted: false,
    jokoCompleted: false
  });
  assert.deepEqual(events.map((event) => event.staffId), ['evidence_researcher_lead']);
});

try {
  fs.rmSync(MEMORY_DIR, { recursive: true, force: true });
} catch {}

console.log('===========================================================');
console.log(`SUITE COMPLETE: ${passed}/${total} TESTS PASSED`);
console.log('===========================================================');
process.exit(process.exitCode || 0);