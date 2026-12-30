// test-article4-lease-workflow-recovery.js
// Regression test suite for Article 4 lease workflow contracts & recovery invariants
import test from 'node:test';
import assert from 'node:assert/strict';
import { getJobWorkflowDetails } from '../extensions/lokamedia/src/popup-core.js';
import { collectDiagnosticSnapshot } from '../extensions/lokamedia/src/diagnostic-snapshot.js';

const ARTICLE_4_JOB_ID = 'mjob_art4_inline_material_comparison';
const DEV_DEVICE_ID = 'dev_local_tokenless';

const readyProvider = {
  target: 'LOCKED',
  target_state: 'LOCKED',
  bound_tab_id: 101,
  provider_tab_id: 101,
  tab: 'connected',
  tab_status: 'connected',
  auth: 'ready',
  auth_state: 'AUTHENTICATED',
  dom: 'supported',
  dom_status: 'SUPPORTED',
  composer: 'ready',
  composer_status: 'ready',
  lane: 'idle',
  provider_lane: 'idle',
  provider_origin: 'https://gemini.google.com',
  bound_url: 'https://gemini.google.com/app'
};

function makeBaseState(jobOverrides = {}, configOverrides = {}) {
  return {
    selectedJobId: ARTICLE_4_JOB_ID,
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '',
      deviceId: DEV_DEVICE_ID,
      enabled: true,
      activeProfile: 'local',
      ...configOverrides
    },
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: { ...readyProvider }
    },
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        article_title: 'Perbedaan Atap Metal dan Genteng Beton untuk Rumah Tropis',
        article_slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
        role: 'inline',
        slot_key: 'inline_material_comparison_1',
        prompt: 'Infografis perbandingan atap metal vs genteng beton...',
        prompt_hash: 'hash_art4_prompt_123',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() + 300000).toISOString(), // +5 min
        job_revision: 2,
        attempt: 0,
        ...jobOverrides
      }
    }
  };
}

test('1. Fresh valid LEASED job held by active device enters PROMPT READY with Send ENABLED', () => {
  const state = makeBaseState();
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.job_id, ARTICLE_4_JOB_ID);
  assert.equal(wf.stage, 'PROMPT READY');
  assert.equal(wf.can_send, true);
  assert.match(wf.guidance, /Canonical prompt ready/);
});

test('2. Expired LEASED job is BLOCKED from dispatch and remains in WAITING', () => {
  const expiredIso = new Date(Date.now() - 3600000).toISOString(); // 1 hr ago
  const state = makeBaseState({ lease_expires_at: expiredIso });
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.send_reason, 'Job lease expired');
  assert.match(wf.guidance, /Job lease expired/i);
});

test('3. Mismatched owner LEASED job is BLOCKED from dispatch', () => {
  const state = makeBaseState({ lease_owner: 'dev_remote_worker_99' });
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.send_reason, 'Lease held by another device');
  assert.match(wf.guidance, /dev_remote_worker_99/);
});

test('4. Missing lease owner LEASED job is BLOCKED from dispatch', () => {
  const state = makeBaseState({ lease_owner: null });
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.send_reason, 'Job has no lease owner');
});

test('5. Consumed single-run gate blocks Send even on valid lease', () => {
  const state = makeBaseState();
  state.phase4bJobGates = {
    [ARTICLE_4_JOB_ID]: {
      job_id: ARTICLE_4_JOB_ID,
      submission_consumed: true
    }
  };
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.match(wf.guidance, /Single-run gate consumed/i);
});

test('6. Unbound / not locked provider blocks Send on valid lease', () => {
  const unboundProvider = { ...readyProvider, target: 'NOT BOUND', target_state: 'NOT BOUND', bound_tab_id: null, provider_tab_id: null };
  const state = makeBaseState();
  const wf = getJobWorkflowDetails(state, unboundProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.match(wf.send_reason, /LOCKED required/);
});

test('7. Completed job is BLOCKED from dispatch', () => {
  const state = makeBaseState({ status: 'COMPLETE', local_state: 'COMPLETE' });
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'UPLOAD COMPLETE');
  assert.equal(wf.can_send, false);
});

test('8. Unleased QUEUED job remains in WAITING with Send DISABLED and can_acquire_lease ENABLED', () => {
  const state = makeBaseState({
    status: 'QUEUED',
    local_state: 'QUEUED',
    lease_owner: null,
    lease_expires_at: null
  });
  const wf = getJobWorkflowDetails(state, readyProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.send_reason, 'Job is unleased. Acquire lease before dispatch.');
  assert.equal(wf.can_acquire_lease, true);
  assert.match(wf.guidance, /Acquire Job Lease/i);
});

test('9. Diagnostic Snapshot agrees with button state for valid, expired, and unleased jobs', async () => {
  // Scenario A: Fresh valid lease
  const validState = makeBaseState();
  const validSnap = await collectDiagnosticSnapshot({ state: validState });
  const validMap = Object.fromEntries(validSnap.buttons.map((b) => [b.control_id, b]));
  assert.equal(validMap.send_to_provider.enabled, true);
  assert.equal(validMap.send_to_provider.disabled_reason, 'READY');
  assert.equal(validSnap.job.lease_evaluation, 'ACTIVE_VALID');

  // Scenario B: Expired lease
  const expiredState = makeBaseState({ lease_expires_at: new Date(Date.now() - 60000).toISOString() });
  const expiredSnap = await collectDiagnosticSnapshot({ state: expiredState });
  const expiredMap = Object.fromEntries(expiredSnap.buttons.map((b) => [b.control_id, b]));
  assert.equal(expiredMap.send_to_provider.enabled, false);
  assert.match(expiredMap.send_to_provider.disabled_reason, /lease expired/i);
  assert.equal(expiredSnap.job.lease_evaluation, 'LEASE_EXPIRED');

  // Scenario C: Unleased job
  const unleasedState = makeBaseState({ status: 'QUEUED', local_state: 'QUEUED', lease_owner: null, lease_expires_at: null });
  const unleasedSnap = await collectDiagnosticSnapshot({ state: unleasedState });
  const unleasedMap = Object.fromEntries(unleasedSnap.buttons.map((b) => [b.control_id, b]));
  assert.equal(unleasedMap.send_to_provider.enabled, false);
  assert.equal(unleasedMap.send_to_provider.disabled_reason, 'Job is unleased. Acquire lease before dispatch.');
  assert.equal(unleasedSnap.job.lease_evaluation, 'UNLEASED');
});

test('10. Controller sendToProvider fails closed on unleased job with JOB_NOT_LEASED', async () => {
  const { LokaMediaController } = await import('../extensions/lokamedia/src/controller.js');
  const unleasedState = makeBaseState({ status: 'QUEUED', local_state: 'QUEUED', lease_owner: null, lease_expires_at: null });
  const mockStorage = {
    state: unleasedState,
    async readState() { return this.state; },
    async update(fn) { fn(this.state); return this.state; },
    async acquireActiveRunLock() { return { acquired: true, lock: { run_id: 'test_run' } }; },
    async releaseActiveRunLock() { return { released: true }; },
    async armPhase4bSingleRun() { return { armed: true }; }
  };
  const ctrl = new LokaMediaController({
    storage: mockStorage,
    audit: { async info() {}, async warn() {}, async error() {} }
  });

  const res = await ctrl.sendToProvider({ provider: 'GEMINI_BROWSER', jobId: ARTICLE_4_JOB_ID });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'JOB_NOT_LEASED');
});

test('11. Controller sendToProvider fails closed on expired lease with JOB_LEASE_EXPIRED', async () => {
  const { LokaMediaController } = await import('../extensions/lokamedia/src/controller.js');
  const expiredState = makeBaseState({ lease_expires_at: new Date(Date.now() - 60000).toISOString() });
  const mockStorage = {
    state: expiredState,
    async readState() { return this.state; },
    async update(fn) { fn(this.state); return this.state; },
    async acquireActiveRunLock() { return { acquired: true, lock: { run_id: 'test_run' } }; },
    async releaseActiveRunLock() { return { released: true }; },
    async armPhase4bSingleRun() { return { armed: true }; }
  };
  const ctrl = new LokaMediaController({
    storage: mockStorage,
    audit: { async info() {}, async warn() {}, async error() {} }
  });

  const res = await ctrl.sendToProvider({ provider: 'GEMINI_BROWSER', jobId: ARTICLE_4_JOB_ID });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'JOB_LEASE_EXPIRED');
});

test('12. Controller sendToProvider fails closed on lease owner mismatch with JOB_LEASE_MISMATCH', async () => {
  const { LokaMediaController } = await import('../extensions/lokamedia/src/controller.js');
  const mismatchState = makeBaseState({ lease_owner: 'dev_other_operator' });
  const mockStorage = {
    state: mismatchState,
    async readState() { return this.state; },
    async update(fn) { fn(this.state); return this.state; },
    async acquireActiveRunLock() { return { acquired: true, lock: { run_id: 'test_run' } }; },
    async releaseActiveRunLock() { return { released: true }; },
    async armPhase4bSingleRun() { return { armed: true }; }
  };
  const ctrl = new LokaMediaController({
    storage: mockStorage,
    audit: { async info() {}, async warn() {}, async error() {} }
  });

  const res = await ctrl.sendToProvider({ provider: 'GEMINI_BROWSER', jobId: ARTICLE_4_JOB_ID });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'JOB_LEASE_MISMATCH');
});

test('13. Controller acquireJobLease transitions QUEUED job to LEASED via API client', async () => {
  const { LokaMediaController } = await import('../extensions/lokamedia/src/controller.js');
  const unleasedState = makeBaseState({ status: 'QUEUED', local_state: 'QUEUED', lease_owner: null, lease_expires_at: null });
  let upsertedJob = null;
  const mockStorage = {
    state: unleasedState,
    async readState() { return this.state; },
    async update(fn) { fn(this.state); return this.state; },
    async upsertJob(jobId, job) {
      upsertedJob = job;
      this.state.jobs[jobId] = job;
    }
  };
  const mockApiClient = {
    async nextJob(deviceId) {
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          article_id: 4,
          slot_key: 'inline_material_comparison_1',
          status: 'LEASED',
          lease_owner: deviceId,
          lease_expires_at: new Date(Date.now() + 600000).toISOString(),
          job_revision: 3
        }
      };
    }
  };
  const ctrl = new LokaMediaController({
    storage: mockStorage,
    apiClient: mockApiClient,
    audit: { async info() {}, async warn() {}, async error() {} }
  });

  const res = await ctrl.acquireJobLease();
  assert.equal(res.ok, true);
  assert.equal(res.job.status, 'LEASED');
  assert.equal(res.job.lease_owner, DEV_DEVICE_ID);
  assert.equal(upsertedJob.local_state, 'LEASED');
  assert.equal(mockStorage.state.currentJobId, ARTICLE_4_JOB_ID);
});
