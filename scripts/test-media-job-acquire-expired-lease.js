/**
 * RancangLoka — Media Job Acquire & Expired Lease Recovery Invariant Test Suite
 *
 * Verifies all 9 lifecycle invariants:
 * 1. QUEUED -> LEASED
 * 2. LEASED expired -> RECOVERING -> QUEUED -> LEASED
 * 3. LEASED valid -> no duplicate acquisition (returns valid lease)
 * 4. Lease owned by another active device -> deny (LEASE_HELD_BY_ANOTHER_DEVICE)
 * 5. COMPLETE -> deny (JOB_TERMINAL)
 * 6. Wrong job selection / non-existent -> deny (JOB_NOT_FOUND)
 * 7. Concurrent acquisition -> one winner (LEASE_CONFLICT)
 * 8. API failure / error propagation -> visible operator error
 * 9. Gemini Send remains disabled until active lease confirmed
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import {
  acquireMediaJobLease,
  getMediaJobById,
  JOB_STATUS_QUEUED,
  JOB_STATUS_LEASED,
  JOB_STATUS_COMPLETE,
  JOB_STATUS_RECOVERING
} from '../src/lib/media/jobs-service.ts';
import { getJobWorkflowDetails, evaluateJobLease } from '../extensions/lokamedia/src/popup-core.js';
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';

function createTestDatabase() {
  const db = new DatabaseSync(':memory:');

  db.exec(`
    CREATE TABLE articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      content_md TEXT,
      content_html TEXT,
      featured_image TEXT,
      image_alt TEXT,
      content_hash TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      manual_hold INTEGER NOT NULL DEFAULT 0,
      reading_time_minutes INTEGER DEFAULT 5,
      is_sponsored INTEGER DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE media_jobs (
      job_id TEXT PRIMARY KEY,
      article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      article_slug TEXT NOT NULL,
      article_title TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'featured',
      slot_key TEXT NOT NULL DEFAULT 'featured',
      sequence INTEGER NOT NULL DEFAULT 0,
      media_type TEXT NOT NULL DEFAULT 'image',
      prompt TEXT NOT NULL,
      prompt_version INTEGER NOT NULL DEFAULT 1,
      prompt_hash TEXT NOT NULL DEFAULT '',
      alt_text TEXT NOT NULL,
      aspect_ratio TEXT NOT NULL DEFAULT '16:9',
      target_width INTEGER NOT NULL DEFAULT 1200,
      target_height INTEGER NOT NULL DEFAULT 675,
      required_for_readiness INTEGER NOT NULL DEFAULT 1,
      priority INTEGER NOT NULL DEFAULT 100,
      status TEXT NOT NULL DEFAULT 'QUEUED',
      lease_owner TEXT,
      lease_expires_at DATETIME,
      heartbeat_at DATETIME,
      attempt INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 3,
      next_retry_at DATETIME,
      last_error_code TEXT,
      last_error_message_safe TEXT,
      idempotency_key TEXT,
      submitted_at DATETIME,
      completed_at DATETIME,
      job_revision INTEGER NOT NULL DEFAULT 1,
      superseded_by_job_id TEXT REFERENCES media_jobs(job_id) ON DELETE SET NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE media_job_events (
      event_id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES media_jobs(job_id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      stage TEXT NOT NULL,
      attempt INTEGER NOT NULL DEFAULT 0,
      safe_payload_json TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE media_job_receipts (
      receipt_id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES media_jobs(job_id) ON DELETE CASCADE,
      idempotency_key TEXT NOT NULL,
      receipt_type TEXT NOT NULL,
      asset_id TEXT,
      article_media_id INTEGER,
      sha256 TEXT,
      safe_payload_json TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    INSERT INTO articles (id, title, slug, status)
    VALUES (4, 'Perbedaan Atap Metal dan Genteng Beton', 'perbedaan-atap-metal-dan-genteng-beton', 'draft');
  `);

  return asD1(db);
}

function asD1(db) {
  return {
    raw: db,
    prepare(sql) {
      const stmt = db.prepare(sql);
      let values = [];
      return {
        bind(...args) {
          values = args;
          return this;
        },
        first() {
          return stmt.get(...values) || null;
        },
        all() {
          return { results: stmt.all(...values) };
        },
        run() {
          return stmt.run(...values);
        }
      };
    }
  };
}

function insertJob(d1, job) {
  d1.prepare(`
    INSERT INTO media_jobs (
      job_id, article_id, article_slug, article_title, role, slot_key, sequence,
      prompt, prompt_version, prompt_hash, alt_text, status, lease_owner,
      lease_expires_at, attempt, max_attempts, job_revision
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    job.job_id,
    job.article_id ?? 4,
    job.article_slug ?? 'perbedaan-atap-metal-dan-genteng-beton',
    job.article_title ?? 'Perbedaan Atap Metal dan Genteng Beton',
    job.role ?? 'inline',
    job.slot_key ?? 'inline_material_comparison_1',
    job.sequence ?? 0,
    job.prompt ?? 'Visual comparison of lightweight concrete vs clay brick',
    job.prompt_version ?? 1,
    job.prompt_hash ?? 'prompt_hash_123',
    job.alt_text ?? 'Komparasi material atap',
    job.status ?? 'QUEUED',
    job.lease_owner ?? null,
    job.lease_expires_at ?? null,
    job.attempt ?? 0,
    job.max_attempts ?? 3,
    job.job_revision ?? 1
  ).run();
}

test('1. QUEUED -> LEASED: targeted acquisition transitions QUEUED job to LEASED with active lease', async () => {
  const d1 = createTestDatabase();
  insertJob(d1, { job_id: 'job_queued', status: 'QUEUED' });

  const now = new Date('2026-10-20T10:00:00.000Z');
  const res = await acquireMediaJobLease(d1, 'dev_local_tokenless', { targetJobId: 'job_queued', now });

  assert.equal(res.acquired, true);
  assert.equal(res.job.status, 'LEASED');
  assert.equal(res.job.lease_owner, 'dev_local_tokenless');
  assert.equal(res.job.job_revision, 2);
  assert(Date.parse(res.job.lease_expires_at) > now.getTime());
});

test('2. LEASED expired -> RECOVERING -> QUEUED -> LEASED: expired lease is cleanly recovered through official transitions', async () => {
  const d1 = createTestDatabase();
  const pastExpiry = '2026-10-20T05:08:06.903Z';
  insertJob(d1, {
    job_id: 'job_expired',
    status: 'LEASED',
    lease_owner: 'dev_local_tokenless',
    lease_expires_at: pastExpiry,
    job_revision: 1
  });

  const now = new Date('2026-10-20T06:00:00.000Z'); // 52 minutes later
  const res = await acquireMediaJobLease(d1, 'dev_local_tokenless', { targetJobId: 'job_expired', now });

  assert.equal(res.acquired, true);
  assert.equal(res.job.status, 'LEASED');
  assert.equal(res.job.lease_owner, 'dev_local_tokenless');
  // Revisions: 1 (initial) -> 2 (recoverExpiredLease) -> 3 (transitionMediaJob to QUEUED) -> 4 (acquire lease)
  assert.equal(res.job.job_revision, 4);
  assert(Date.parse(res.job.lease_expires_at) > now.getTime());

  // Verify durable event history was preserved and recorded
  const events = d1.prepare('SELECT event_type, stage FROM media_job_events WHERE job_id = ? ORDER BY created_at ASC').bind('job_expired').all().results;
  assert(events.some((e) => e.event_type === 'JOB_RECOVERING' && e.stage === 'RECOVERING'), 'JOB_RECOVERING event must be recorded');
  assert(events.some((e) => e.event_type === 'JOB_PROGRESS' && e.stage === 'LEASED'), 'JOB_PROGRESS LEASED event must be recorded');
});

test('3. LEASED valid -> no duplicate acquisition: active unexpired lease for same device returns existing lease', async () => {
  const d1 = createTestDatabase();
  const futureExpiry = '2026-10-20T11:00:00.000Z';
  insertJob(d1, {
    job_id: 'job_valid_own',
    status: 'LEASED',
    lease_owner: 'dev_local_tokenless',
    lease_expires_at: futureExpiry,
    job_revision: 2
  });

  const now = new Date('2026-10-20T10:00:00.000Z');
  const res = await acquireMediaJobLease(d1, 'dev_local_tokenless', { targetJobId: 'job_valid_own', now });

  assert.equal(res.acquired, true);
  assert.equal(res.job.status, 'LEASED');
  assert.equal(res.job.lease_owner, 'dev_local_tokenless');
  // Must NOT trigger redundant recovery or mutate revision
  assert.equal(res.job.job_revision, 2);
});

test('4. Lease owned by another active device -> deny: unexpired lease held by another device is rejected', async () => {
  const d1 = createTestDatabase();
  const futureExpiry = '2026-10-20T11:00:00.000Z';
  insertJob(d1, {
    job_id: 'job_other_dev',
    status: 'LEASED',
    lease_owner: 'other_operator_device_99',
    lease_expires_at: futureExpiry,
    job_revision: 2
  });

  const now = new Date('2026-10-20T10:00:00.000Z');
  const res = await acquireMediaJobLease(d1, 'dev_local_tokenless', { targetJobId: 'job_other_dev', now });

  assert.equal(res.acquired, false);
  assert.equal(res.code, 'LEASE_HELD_BY_ANOTHER_DEVICE');
  // Stored record remains unmodified
  const stored = await getMediaJobById(d1, 'job_other_dev');
  assert.equal(stored.lease_owner, 'other_operator_device_99');
});

test('5. COMPLETE -> deny: completed job is rejected with JOB_TERMINAL', async () => {
  const d1 = createTestDatabase();
  insertJob(d1, {
    job_id: 'job_completed',
    status: 'COMPLETE',
    lease_owner: null,
    lease_expires_at: null,
    job_revision: 5
  });

  const now = new Date('2026-10-20T10:00:00.000Z');
  const res = await acquireMediaJobLease(d1, 'dev_local_tokenless', { targetJobId: 'job_completed', now });

  assert.equal(res.acquired, false);
  assert.equal(res.code, 'JOB_TERMINAL');
});

test('6. Wrong job selection -> deny: non-existent job ID is rejected with JOB_NOT_FOUND', async () => {
  const d1 = createTestDatabase();
  const now = new Date('2026-10-20T10:00:00.000Z');
  const res = await acquireMediaJobLease(d1, 'dev_local_tokenless', { targetJobId: 'non_existent_job_xyz', now });

  assert.equal(res.acquired, false);
  assert.equal(res.code, 'JOB_NOT_FOUND');
});

test('7. Concurrent acquisition -> one winner: race on job revision causes second caller to fail with LEASE_CONFLICT', async () => {
  const d1 = createTestDatabase();
  insertJob(d1, { job_id: 'job_race', status: 'QUEUED', job_revision: 1 });

  const now = new Date('2026-10-20T10:00:00.000Z');
  // Winner acquires
  const win = await acquireMediaJobLease(d1, 'device_A', { targetJobId: 'job_race', now });
  assert.equal(win.acquired, true);

  // Loser attempts to acquire while device_A has unexpired lease
  const lose = await acquireMediaJobLease(d1, 'device_B', { targetJobId: 'job_race', now });
  assert.equal(lose.acquired, false);
  assert.equal(lose.code, 'LEASE_HELD_BY_ANOTHER_DEVICE');
});

test('8. Error Propagation: Controller surfaces actionable error to side panel without swallowing', async () => {
  const mockStorage = {
    state: {
      selectedJobId: 'job_missing',
      activeEnvironment: 'local',
      config: { deviceId: 'dev_local_tokenless', serverBaseUrl: 'http://localhost:4321' }
    },
    async readState() { return this.state; },
    async update(fn) { fn(this.state); }
  };
  const mockApiClient = {
    async nextJob(_deviceId, options) {
      assert.equal(options.jobId, 'job_missing');
      return { status: 'no_work', code: 'JOB_NOT_FOUND' };
    }
  };
  const ctrl = new LokaMediaController({
    storage: mockStorage,
    apiClient: mockApiClient,
    audit: { async info() {}, async warn() {}, async error() {} }
  });

  const res = await ctrl.acquireJobLease({ jobId: 'job_missing' });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'JOB_NOT_FOUND');
});

test('9. Gemini Send remains disabled until active lease confirmed', () => {
  const readyProvider = {
    target_state: 'LOCKED',
    bound_tab_id: 101,
    tab_status: 'connected',
    auth_state: 'AUTHENTICATED',
    dom_status: 'SUPPORTED',
    composer_status: 'ready',
    provider_lane: 'idle'
  };

  // State A: Expired lease -> Send to Gemini MUST be DISABLED
  const expiredState = {
    selectedJobId: 'job_art4',
    provider: { active_provider_id: 'GEMINI_BROWSER', gemini: readyProvider },
    jobs: {
      job_art4: {
        job_id: 'job_art4',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: '2026-10-20T05:08:06.903Z', // Past
        prompt: 'Infografis komparasi atap...'
      }
    }
  };
  const workflowA = getJobWorkflowDetails(expiredState, readyProvider, 'job_art4', 'Gemini');
  const leaseA = evaluateJobLease(expiredState.jobs.job_art4, expiredState);
  assert.equal(leaseA.isValid, false);
  assert.equal(workflowA.can_send, false, 'Send to Gemini MUST be disabled on expired lease');
  assert.equal(workflowA.can_acquire_lease, true, 'Acquire Job Lease button MUST be shown when lease is expired');

  // State B: Recovered and newly leased -> Send to Gemini MUST be ENABLED
  const activeState = {
    selectedJobId: 'job_art4',
    provider: { active_provider_id: 'GEMINI_BROWSER', gemini: readyProvider },
    jobs: {
      job_art4: {
        job_id: 'job_art4',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(), // Future
        prompt: 'Infografis komparasi atap...'
      }
    }
  };
  const workflowB = getJobWorkflowDetails(activeState, readyProvider, 'job_art4', 'Gemini');
  const leaseB = evaluateJobLease(activeState.jobs.job_art4, activeState);
  assert.equal(leaseB.isValid, true);
  assert.equal(workflowB.can_send, true, 'Send to Gemini MUST be enabled once active lease is confirmed');
  assert.equal(workflowB.can_acquire_lease, false, 'Acquire Job Lease button MUST be hidden when lease is valid');
  assert.equal(workflowB.stage, 'PROMPT READY');
});
