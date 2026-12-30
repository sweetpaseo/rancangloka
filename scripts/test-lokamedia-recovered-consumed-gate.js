/**
 * RancangLoka — LokaMedia Recovered Job Consumed-Gate Safety Regressions
 *
 * MISSION: Verify that a recovered media job can receive a fresh lease and safely reset
 * its extension-local consumed gate without weakening single-run invariants or permitting duplicate submissions.
 *
 * 10 Critical Safety Scenarios:
 * 1. Recovered consumed job receives a fresh lease and becomes manually dispatchable.
 * 2. Normal QUEUED job remains dispatchable after lease acquisition.
 * 3. Double-click Send cannot submit twice (single-run protection invariant).
 * 4. Active generation cannot reset its consumed gate.
 * 5. Pending captured candidate cannot be discarded by lease renewal.
 * 6. Foreign lease cannot clear a consumed gate.
 * 7. Failed server lease acquisition preserves the gate.
 * 8. Job A recovery does not alter Job B's consumed gate (job isolation).
 * 9. Extension restart / storage reload preserves valid in-flight protections.
 * 10. Expired lease without confirmed recovery cannot dispatch.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getJobWorkflowDetails,
  evaluateRunOnceEligibility,
  evaluateJobLease
} from '../extensions/lokamedia/src/popup-core.js';
import { evaluateButtonMatrix } from '../extensions/lokamedia/src/diagnostic-snapshot.js';
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';

const ARTICLE_4_JOB_ID = 'mjob_art4_inline_material_comparison';
const OTHER_JOB_ID = 'mjob_art2_featured';
const DEV_DEVICE_ID = 'dev_chr_local';

class TestStorage {
  constructor(initialState = {}) {
    this.state = {
      config: {
        enabled: true,
        serverBaseUrl: 'http://localhost:4321',
        deviceToken: 'dev_test_token',
        deviceId: DEV_DEVICE_ID
      },
      status: {
        connection: 'online',
        last_error: null,
        transfers: []
      },
      selectedJobId: ARTICLE_4_JOB_ID,
      currentJobId: ARTICLE_4_JOB_ID,
      counters: { totalJobs: 1, active: 0, waiting: 1, complete: 0 },
      jobs: {},
      uploadQueue: [],
      jobApprovals: {},
      locks: { providerLane: null, activeRun: null },
      phase4bSingleRun: null,
      phase4bJobGates: {},
      provider: {
        active_provider_id: 'GEMINI_BROWSER',
        gemini: {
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
          bound_url: 'https://gemini.google.com/app',
          provider_id: 'GEMINI_BROWSER'
        }
      },
      auditLog: { events: [], lastAction: 'Idle' },
      ...initialState
    };
  }

  async readState() {
    return JSON.parse(JSON.stringify(this.state));
  }

  async update(mutator) {
    const copy = JSON.parse(JSON.stringify(this.state));
    await mutator(copy);
    this.state = copy;
    return this.state;
  }

  async upsertJob(jobId, patch) {
    this.state.jobs[jobId] = { ...(this.state.jobs[jobId] || { job_id: jobId }), ...patch };
    return this.state.jobs[jobId];
  }

  async acquireActiveRunLock({ runId }) {
    if (this.state.locks.activeRun && this.state.locks.activeRun.run_id !== runId) {
      return { acquired: false, lock: this.state.locks.activeRun };
    }
    this.state.locks.activeRun = { run_id: runId, acquired_at: new Date().toISOString() };
    return { acquired: true, lock: this.state.locks.activeRun };
  }

  async releaseActiveRunLock() {
    this.state.locks.activeRun = null;
    return { released: true };
  }

  async armPhase4bSingleRun({ jobId, runId = 'test_run', now = new Date().toISOString() }) {
    return this.update((state) => {
      state.phase4bJobGates ??= {};
      const gate = (jobId && state.phase4bJobGates[jobId]) || (state.phase4bSingleRun?.job_id === jobId ? state.phase4bSingleRun : null);
      if (gate && (!jobId || gate.job_id === jobId) && (gate.submission_consumed || gate.generation_consumed || (gate.completed_at && gate.outcome === 'complete'))) {
        return { armed: false, reason: 'PHASE_4B_RUN_CONSUMED', gate };
      }
      const newGate = {
        phase4b_single_run_id: runId,
        job_id: jobId,
        armed_at: now,
        submission_consumed: false,
        generation_consumed: false,
        completed_at: null,
        last_error: null
      };
      if (jobId) state.phase4bJobGates[jobId] = newGate;
      state.phase4bSingleRun = newGate;
      return { armed: true, gate: newGate };
    });
  }

  async consumePhase4bSubmission({ jobId, now = new Date().toISOString() }) {
    return this.update((state) => {
      state.phase4bJobGates ??= {};
      const gate = (jobId && state.phase4bJobGates[jobId]) || (state.phase4bSingleRun?.job_id === jobId ? state.phase4bSingleRun : null);
      if (!gate) return { consumed: false, reason: 'PHASE_4B_RUN_NOT_ARMED' };
      if (gate.submission_consumed) return { consumed: false, reason: 'PHASE_4B_SUBMISSION_ALREADY_CONSUMED' };
      gate.submission_consumed = true;
      gate.generation_consumed = true;
      gate.consumed_at = now;
      if (jobId) state.phase4bJobGates[jobId] = gate;
      state.phase4bSingleRun = gate;
      return { consumed: true, gate };
    });
  }

  async resetPhase4bSingleRun(jobId = null) {
    return this.update((state) => {
      if (jobId) {
        if (state.phase4bJobGates) {
          delete state.phase4bJobGates[jobId];
        }
        if (state.phase4bSingleRun?.job_id === jobId) {
          state.phase4bSingleRun = null;
        }
      } else {
        state.phase4bSingleRun = null;
      }
      return { reset: true };
    });
  }
}

function makeMockAudit() {
  const log = [];
  return {
    log,
    async info(type, payload) { log.push({ level: 'info', type, payload }); },
    async warn(type, payload) { log.push({ level: 'warn', type, payload }); },
    async error(type, payload) { log.push({ level: 'error', type, payload }); }
  };
}

function makeMockProvider() {
  let prepareCalls = 0;
  let generateCalls = 0;
  return {
    get calls() { return { prepareCalls, generateCalls }; },
    async prepare() { prepareCalls++; return { ok: true }; },
    async generate(options) {
      generateCalls++;
      return {
        schema_version: 2,
        provider_conversation_id: 'conv_123',
        provider_response_id: 'resp_456',
        source_fingerprint: 'src_fp_1',
        containerFingerprint: 'cont_fp_1',
        submitted_at: new Date().toISOString(),
        identified_at: new Date().toISOString()
      };
    }
  };
}

// ---------------------------------------------------------------------------
// TEST 1: Recovered consumed job receives fresh lease & becomes manually dispatchable
// ---------------------------------------------------------------------------
test('1. Recovered consumed job receives a fresh lease and becomes manually dispatchable', async () => {
  const expiredDate = new Date(Date.now() - 3600000).toISOString();
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        article_title: 'Perbedaan Atap Metal dan Genteng Beton',
        slot_key: 'inline_material_comparison_1',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: expiredDate,
        job_revision: 5,
        prompt: 'Infografis komparasi atap metal vs genteng beton...'
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true,
        generation_consumed: true,
        consumed_at: expiredDate
      }
    }
  });

  // Verify initial state: Send to Gemini is BLOCKED with Run already consumed
  const initialWorkflow = getJobWorkflowDetails(storage.state, storage.state.provider.gemini, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(initialWorkflow.can_send, false);
  assert.equal(initialWorkflow.can_acquire_lease, true);
  assert.equal(initialWorkflow.send_reason, 'Run already consumed for this job');

  // Server grants fresh lease renewal (revision 6, +10 min)
  const futureExpiry = new Date(Date.now() + 600000).toISOString();
  const apiClient = {
    async nextJob() {
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          article_id: 4,
          slot_key: 'inline_material_comparison_1',
          status: 'LEASED',
          lease_owner: DEV_DEVICE_ID,
          lease_expires_at: futureExpiry,
          job_revision: 6
        }
      };
    }
  };

  const audit = makeMockAudit();
  const ctrl = new LokaMediaController({ storage, apiClient, audit });

  // Operator triggers Acquire Job Lease
  const acquireResult = await ctrl.acquireJobLease();
  assert.equal(acquireResult.ok, true);
  assert.equal(acquireResult.job.status, 'LEASED');
  assert.equal(acquireResult.job.job_revision, 6);

  // Verify the consumed gate for Article 4 is CLEARED
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID], undefined);

  // Verify updated workflow: Send to Gemini is ENABLED
  const refreshedState = await storage.readState();
  const refreshedWorkflow = getJobWorkflowDetails(refreshedState, refreshedState.provider.gemini, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(refreshedWorkflow.stage, 'PROMPT READY');
  assert.equal(refreshedWorkflow.can_send, true);
  assert.equal(refreshedWorkflow.send_reason, '');
  assert.equal(refreshedWorkflow.can_acquire_lease, false);

  // Verify button matrix
  const matrix = evaluateButtonMatrix({
    state: refreshedState,
    workflow: refreshedWorkflow,
    currentJob: refreshedState.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: refreshedState.provider.gemini
  });

  const sendBtn = matrix.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtn.enabled, true);
  assert.equal(sendBtn.disabled_reason, 'READY');

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.equal(acquireBtn.enabled, false);
  assert.equal(acquireBtn.disabled_reason, 'Active valid lease already held by this device');
});

// ---------------------------------------------------------------------------
// TEST 2: Normal QUEUED job remains dispatchable after lease acquisition
// ---------------------------------------------------------------------------
test('2. Normal QUEUED job remains dispatchable after lease acquisition', async () => {
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        slot_key: 'inline_material_comparison_1',
        status: 'QUEUED',
        local_state: 'QUEUED',
        lease_owner: null,
        lease_expires_at: null,
        job_revision: 1,
        prompt: 'Prompt...'
      }
    }
  });

  const apiClient = {
    async nextJob() {
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          article_id: 4,
          slot_key: 'inline_material_comparison_1',
          status: 'LEASED',
          lease_owner: DEV_DEVICE_ID,
          lease_expires_at: new Date(Date.now() + 600000).toISOString(),
          job_revision: 2
        }
      };
    }
  };

  const ctrl = new LokaMediaController({ storage, apiClient, audit: makeMockAudit() });
  const res = await ctrl.acquireJobLease();
  assert.equal(res.ok, true);

  const wf = getJobWorkflowDetails(storage.state, storage.state.provider.gemini, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(wf.can_send, true);
  assert.equal(wf.stage, 'PROMPT READY');
});

// ---------------------------------------------------------------------------
// TEST 3: Double-click Send cannot submit twice (single-run protection invariant)
// ---------------------------------------------------------------------------
test('3. Double-click Send cannot submit twice (single-run protection invariant)', async () => {
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        slot_key: 'inline_material_comparison_1',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        job_revision: 6,
        prompt: 'Infografis komparasi atap metal vs genteng beton...'
      }
    }
  });

  const provider = makeMockProvider();
  const ctrl = new LokaMediaController({
    storage,
    provider,
    audit: makeMockAudit()
  });

  // First click: Dispatches successfully
  const firstSend = await ctrl.sendToProvider();
  assert.equal(firstSend.ok, true);
  assert.equal(provider.calls.generateCalls, 1);

  // Verify gate is now consumed
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID].submission_consumed, true);

  // Second click (operator double click): MUST be rejected fail-closed
  const secondSend = await ctrl.sendToProvider();
  assert.equal(secondSend.ok, false);
  assert.ok(['PHASE_4B_RUN_CONSUMED', 'JOB_NOT_LEASED'].includes(secondSend.error));

  // If local_state was still LEASED, phase4b gate explicitly blocks with PHASE_4B_RUN_CONSUMED
  storage.state.jobs[ARTICLE_4_JOB_ID].local_state = 'LEASED';
  const thirdSend = await ctrl.sendToProvider();
  assert.equal(thirdSend.ok, false);
  assert.equal(thirdSend.error, 'PHASE_4B_RUN_CONSUMED');

  // Verify provider was NOT called a second time
  assert.equal(provider.calls.generateCalls, 1);
});

// ---------------------------------------------------------------------------
// TEST 4: Active generation cannot reset its consumed gate
// ---------------------------------------------------------------------------
test('4. Active generation cannot reset its consumed gate', async () => {
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        slot_key: 'inline_material_comparison_1',
        status: 'LEASED',
        local_state: 'GENERATING', // In flight!
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        job_revision: 6
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true
      }
    }
  });

  const apiClient = {
    async nextJob() {
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          status: 'LEASED',
          lease_owner: DEV_DEVICE_ID,
          lease_expires_at: new Date(Date.now() + 600000).toISOString(),
          job_revision: 7
        }
      };
    }
  };

  const ctrl = new LokaMediaController({ storage, apiClient, audit: makeMockAudit() });
  const res = await ctrl.acquireJobLease();

  // Must be rejected because execution is in flight
  assert.equal(res.ok, false);
  assert.equal(res.error, 'ACTIVE_EXECUTION_IN_FLIGHT');

  // Consumed gate MUST remain intact
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID].submission_consumed, true);
});

// ---------------------------------------------------------------------------
// TEST 5: Pending captured candidate cannot be discarded by lease renewal
// ---------------------------------------------------------------------------
test('5. Pending captured candidate cannot be discarded by lease renewal', async () => {
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        slot_key: 'inline_material_comparison_1',
        status: 'LEASED',
        local_state: 'CAPTURED',
        blob_key: 'blob_cand_art4_123',
        sha256: 'sha256_mock_candidate_hash',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        job_revision: 6
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true
      }
    }
  });

  const apiClient = {
    async nextJob() {
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          status: 'LEASED',
          lease_owner: DEV_DEVICE_ID,
          lease_expires_at: new Date(Date.now() + 600000).toISOString(),
          job_revision: 7
        }
      };
    }
  };

  const ctrl = new LokaMediaController({ storage, apiClient, audit: makeMockAudit() });
  const res = await ctrl.acquireJobLease();

  // Must reject to protect candidate from being wiped
  assert.equal(res.ok, false);
  assert.equal(res.error, 'PENDING_CANDIDATE_EXISTS');
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID].submission_consumed, true);
});

// ---------------------------------------------------------------------------
// TEST 6: Foreign lease cannot clear a consumed gate
// ---------------------------------------------------------------------------
test('6. Foreign lease cannot clear a consumed gate', async () => {
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() - 60000).toISOString(),
        job_revision: 5
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true
      }
    }
  });

  // Server returned lease owned by another device
  const apiClient = {
    async nextJob() {
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          status: 'LEASED',
          lease_owner: 'dev_remote_worker_99', // Foreign!
          lease_expires_at: new Date(Date.now() + 600000).toISOString(),
          job_revision: 6
        }
      };
    }
  };

  const ctrl = new LokaMediaController({ storage, apiClient, audit: makeMockAudit() });
  const res = await ctrl.acquireJobLease();

  assert.equal(res.ok, false);
  assert.equal(res.error, 'INVALID_LEASE_RESPONSE');
  // Consumed gate remains intact
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID].submission_consumed, true);
});

// ---------------------------------------------------------------------------
// TEST 7: Failed server lease acquisition preserves the gate
// ---------------------------------------------------------------------------
test('7. Failed server lease acquisition preserves the gate', async () => {
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() - 60000).toISOString(),
        job_revision: 5
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true
      }
    }
  });

  const apiClient = {
    async nextJob() {
      throw new Error('NETWORK_TIMEOUT');
    }
  };

  const ctrl = new LokaMediaController({ storage, apiClient, audit: makeMockAudit() });
  const res = await ctrl.acquireJobLease();

  assert.equal(res.ok, false);
  assert.equal(res.error, 'NETWORK_TIMEOUT');
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID].submission_consumed, true);
});

// ---------------------------------------------------------------------------
// TEST 8: Job A recovery does not alter Job B's consumed gate (job isolation)
// ---------------------------------------------------------------------------
test('8. Job A recovery does not alter Job B consumed gate (job isolation)', async () => {
  const storage = new TestStorage({
    selectedJobId: ARTICLE_4_JOB_ID,
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() - 60000).toISOString(),
        job_revision: 5
      },
      [OTHER_JOB_ID]: {
        job_id: OTHER_JOB_ID,
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() - 60000).toISOString(),
        job_revision: 2
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true
      },
      [OTHER_JOB_ID]: {
        job_id: OTHER_JOB_ID,
        submission_consumed: true
      }
    }
  });

  const apiClient = {
    async nextJob(deviceId, { jobId }) {
      assert.equal(jobId, ARTICLE_4_JOB_ID);
      return {
        status: 'success',
        job: {
          job_id: ARTICLE_4_JOB_ID,
          status: 'LEASED',
          lease_owner: DEV_DEVICE_ID,
          lease_expires_at: new Date(Date.now() + 600000).toISOString(),
          job_revision: 6
        }
      };
    }
  };

  const ctrl = new LokaMediaController({ storage, apiClient, audit: makeMockAudit() });
  const res = await ctrl.acquireJobLease({ jobId: ARTICLE_4_JOB_ID });
  assert.equal(res.ok, true);

  // Article 4's gate is cleared
  assert.equal(storage.state.phase4bJobGates[ARTICLE_4_JOB_ID], undefined);

  // Other job's gate is STRICTLY preserved
  assert.ok(storage.state.phase4bJobGates[OTHER_JOB_ID]);
  assert.equal(storage.state.phase4bJobGates[OTHER_JOB_ID].submission_consumed, true);
});

// ---------------------------------------------------------------------------
// TEST 9: Extension restart / storage reload preserves valid in-flight protections
// ---------------------------------------------------------------------------
test('9. Extension restart / storage reload preserves valid in-flight protections', async () => {
  // Simulate serialized state in chrome.storage.local
  const serializedStorage = JSON.stringify({
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceToken: 'dev-token', deviceId: DEV_DEVICE_ID },
    status: { connection: 'online' },
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        status: 'LEASED',
        local_state: 'GENERATING',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        job_revision: 6
      }
    },
    phase4bJobGates: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        submission_consumed: true,
        generation_consumed: true
      }
    }
  });

  // Re-instantiate from storage on extension boot
  const reloadedStorage = new TestStorage(JSON.parse(serializedStorage));
  const wf = getJobWorkflowDetails(reloadedStorage.state, reloadedStorage.state.provider.gemini, ARTICLE_4_JOB_ID, 'Gemini');

  // Must not allow Send
  assert.equal(wf.can_send, false);
  assert.equal(reloadedStorage.state.phase4bJobGates[ARTICLE_4_JOB_ID].submission_consumed, true);
});

// ---------------------------------------------------------------------------
// TEST 10: Expired lease without confirmed recovery cannot dispatch
// ---------------------------------------------------------------------------
test('10. Expired lease without confirmed recovery cannot dispatch', async () => {
  const expiredDate = new Date(Date.now() - 3600000).toISOString();
  const storage = new TestStorage({
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: DEV_DEVICE_ID,
        lease_expires_at: expiredDate,
        job_revision: 5
      }
    }
  });

  const ctrl = new LokaMediaController({ storage, audit: makeMockAudit() });
  const res = await ctrl.sendToProvider();

  assert.equal(res.ok, false);
  assert.equal(res.error, 'JOB_LEASE_EXPIRED');
});
