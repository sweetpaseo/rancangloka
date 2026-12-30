/**
 * OLCI-EXPERIENCE-WRITE-BACK-1
 * Validated operational events → staff memory, with genuine-only, authorized,
 * idempotent enforcement and scoped retrieval.
 *
 * Runs against an isolated temp shared-memory directory. No production memory,
 * no network, no LLM.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MEMORY_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-olci-writeback-'));
process.env.RANCANGLOKA_SHARED_MEMORY_DIR = MEMORY_DIR;
delete process.env.ENABLE_SHARED_MEMORY_WRITES;

const {
  recordValidatedOperationalExperience,
  validateOperationalEvent,
  retrieveRelevantExperiences,
  deriveExperienceId
} = await import('../src/lib/editorial/olci-experience-writeback.ts');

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

const AUTH = (staffId) => ({
  authorized: true,
  staff_id: staffId,
  reason: 'Owner-approved operational learning capture',
  approved_by: 'owner_test'
});

function genuineEvent(overrides = {}) {
  return {
    eventId: 'exec_abc123:job_xyz789',
    staffId: 'content_writer_primary',
    articleRef: '10030',
    kind: 'success',
    observedAt: new Date().toISOString(),
    status: 'VERIFIED',
    validation: 'verified',
    observation: 'Eksekusi naskah artikel 10030 selesai dengan keputusan HUMAN_WRITING_PASS (skor 92/100, 0 isu kritis).',
    lesson: 'Struktur pembuka berbasis masalah pembaca menurunkan risiko revisi.',
    evidenceRefs: ['SRC-SNI-03-1587-1989'],
    sourceOrigin: 'EDITORIAL_TEXT_ONLY_RUNTIME_DETERMINISTIC',
    isFixture: false,
    ...overrides
  };
}

console.log('===========================================================');
console.log('OLCI EXPERIENCE WRITE-BACK — EVIDENCE & AUTHORITY TESTS');
console.log('===========================================================');

test('1. A genuine validated event writes exactly one record', () => {
  const res = recordValidatedOperationalExperience(genuineEvent(), { authorization: AUTH('content_writer_primary') });
  assert.equal(res.success, true);
  assert.equal(res.written, true);
  assert.equal(res.idempotent, false);
  assert.ok(fs.existsSync(res.filePath), 'record file must exist');
  const raw = fs.readFileSync(res.filePath, 'utf8');
  assert.match(raw, /source_origin: "EDITORIAL_TEXT_ONLY_RUNTIME_DETERMINISTIC"/);
  assert.match(raw, /validation: "verified"/);
});

test('2. Replaying the same operational event is idempotent (no duplicate)', () => {
  const before = fs.readdirSync(path.dirname(recordValidatedOperationalExperience(
    genuineEvent(), { authorization: AUTH('content_writer_primary') }
  ).filePath)).filter((f) => f.endsWith('.md')).length;

  const res = recordValidatedOperationalExperience(genuineEvent(), { authorization: AUTH('content_writer_primary') });
  assert.equal(res.success, true);
  assert.equal(res.written, false);
  assert.equal(res.idempotent, true);

  const after = fs.readdirSync(path.dirname(res.filePath)).filter((f) => f.endsWith('.md')).length;
  assert.equal(after, before, 'no duplicate record may be created');
});

test('3. Experience id is deterministic for the same event', () => {
  const a = deriveExperienceId({ eventId: 'e1', staffId: 'content_writer_primary', articleRef: '10030' });
  const b = deriveExperienceId({ eventId: 'e1', staffId: 'content_writer_primary', articleRef: '10030' });
  const c = deriveExperienceId({ eventId: 'e2', staffId: 'content_writer_primary', articleRef: '10030' });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('4. A fixture execution cannot write learning', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'fixture_run_1', isFixture: true }),
    { authorization: AUTH('content_writer_primary') }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'FIXTURE_EXECUTION_CANNOT_WRITE_LEARNING');
});

test('5. A fixture/mock provenance cannot write learning', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'fixture_run_2', sourceOrigin: 'HARDCODED_FIXTURE' }),
    { authorization: AUTH('content_writer_primary') }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'FIXTURE_ORIGIN_CANNOT_WRITE_LEARNING');
});

test('6. Unvalidated execution statuses are rejected', () => {
  for (const status of ['PROPOSED', 'IMPLEMENTED', 'EXECUTED', 'UNVERIFIED', 'BLOCKED', 'FAILED', 'SKIPPED']) {
    const res = recordValidatedOperationalExperience(
      genuineEvent({ eventId: `status_${status}`, status }),
      { authorization: AUTH('content_writer_primary') }
    );
    assert.equal(res.success, false, `${status} must be rejected`);
    assert.match(res.reason, /EXECUTION_NOT_VALIDATED/);
  }
});

test('7. Missing evidence references are rejected', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'no_evidence', evidenceRefs: [] }),
    { authorization: AUTH('content_writer_primary') }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'EVIDENCE_REFERENCE_REQUIRED');
});

test('8. Test/fixture article references are rejected', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'test_ref', articleRef: 'test-article-1' }),
    { authorization: AUTH('content_writer_primary') }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'REAL_ARTICLE_REFERENCE_REQUIRED');
});

test('9. Non-canonical staff identities are rejected', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'unknown_staff', staffId: 'intruder_bot' }),
    { authorization: AUTH('intruder_bot') }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'NON_CANONICAL_STAFF_ID');
});

test('10. Authorization for a different staff member is rejected', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'mismatch' }),
    { authorization: AUTH('editorial_qa_primary') }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'AUTHORIZATION_STAFF_MISMATCH');
});

test('11. Forged or malformed authorization is rejected', () => {
  const res = recordValidatedOperationalExperience(
    genuineEvent({ eventId: 'forged' }),
    { authorization: { authorized: true, staff_id: 'content_writer_primary', reason: 'x', approved_by: '' } }
  );
  assert.equal(res.success, false);
  assert.equal(res.reason, 'INVALID_WRITE_AUTHORIZATION');
});

test('12. Without authorization or env write scope, the write fails closed', () => {
  const res = recordValidatedOperationalExperience(genuineEvent({ eventId: 'no_auth' }));
  assert.equal(res.success, false);
  assert.ok(String(res.reason).startsWith('WRITE_REJECTED_BY_SHARED_MEMORY'), `unexpected reason: ${res.reason}`);
  assert.match(String(res.reason), /READ_ONLY|authorized scope/, 'must report the fail-closed cause');
});

test('13. validateOperationalEvent accepts a genuine event and rejects a fixture', () => {
  assert.equal(validateOperationalEvent(genuineEvent(), AUTH('content_writer_primary')).ok, true);
  assert.equal(validateOperationalEvent(genuineEvent({ isFixture: true }), AUTH('content_writer_primary')).reason,
    'FIXTURE_EXECUTION_CANNOT_WRITE_LEARNING');
});

test('14. A rejected event never creates a file', () => {
  const id = deriveExperienceId({ eventId: 'no_evidence', staffId: 'content_writer_primary', articleRef: '10030' });
  const dir = path.join(MEMORY_DIR, '06-staff-memory', 'joko-author');
  assert.equal(fs.existsSync(path.join(dir, `${id}.md`)), false);
});

test('15. Retrieval returns only validated records for that staff namespace', () => {
  recordValidatedOperationalExperience(genuineEvent({ eventId: 'obs_only', validation: 'observed', kind: 'observation' }),
    { authorization: AUTH('content_writer_primary') });
  recordValidatedOperationalExperience(genuineEvent({ eventId: 'rina_verified', staffId: 'editorial_qa_primary' }),
    { authorization: AUTH('editorial_qa_primary') });

  const joko = retrieveRelevantExperiences('content_writer_primary', { contextRef: 'struktur pembuka' });
  assert.ok(joko.length >= 1);
  assert.ok(joko.every((r) => r.staff_id === 'content_writer_primary'));
  assert.ok(joko.every((r) => r.validation === 'verified'), 'only validated records are retrievable');
  assert.ok(!joko.some((r) => r.experience_id.includes('obs-only')));
});

test('16. Retrieval is bounded by the requested limit', () => {
  const limited = retrieveRelevantExperiences('content_writer_primary', { limit: 1 });
  assert.ok(limited.length <= 1);
  const clamped = retrieveRelevantExperiences('content_writer_primary', { limit: 999 });
  assert.ok(clamped.length <= 10);
});

try {
  fs.rmSync(MEMORY_DIR, { recursive: true, force: true });
} catch {}

console.log('===========================================================');
console.log(`SUITE COMPLETE: ${passed}/${total} TESTS PASSED`);
console.log('===========================================================');
process.exit(process.exitCode || 0);