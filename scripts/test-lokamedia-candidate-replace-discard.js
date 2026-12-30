/**
 * RancangLoka — LokaMedia Candidate Replace & Discard UX Tests
 *
 * Verifies:
 * 1. Safe candidate discard: removes only unapproved local candidate, preserves job & completed assets.
 * 2. Complete job protection: CANNOT_MUTATE_COMPLETED_JOB blocks discard/mutation of completed assets.
 * 3. Atomic replacement order: new candidate staged, validated, watermarked & persisted BEFORE old candidate is removed.
 * 4. Failure preservation: if intake fails validation or is cancelled, existing candidate remains untouched.
 * 5. Provenance integrity: truthful intake provenance and verified dimensions displayed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';
import { getJobWorkflowDetails } from '../extensions/lokamedia/src/popup-core.js';

class MockBlobStore {
  constructor() {
    this.blobs = new Map();
    this.deleteLog = [];
    this.putLog = [];
  }

  async put(record) {
    this.putLog.push(record.key);
    this.blobs.set(record.key, record);
    return record;
  }

  async get(key) {
    return this.blobs.get(key) || null;
  }

  async delete(key) {
    this.deleteLog.push(key);
    this.blobs.delete(key);
    return true;
  }
}

class MockDerivativeStore {
  constructor() {
    this.derivatives = new Map();
    this.deleteLog = [];
  }

  async put(record) {
    this.derivatives.set(record.derivative_id, record);
    return record;
  }

  async get(id) {
    return this.derivatives.get(id) || null;
  }

  async delete(id) {
    this.deleteLog.push(id);
    this.derivatives.delete(id);
    return true;
  }
}

class MockAudit {
  constructor() {
    this.events = [];
  }

  async info(action, payload) {
    this.events.push({ level: 'info', action, payload });
  }

  async warn(action, payload) {
    this.events.push({ level: 'warn', action, payload });
  }

  async error(action, payload) {
    this.events.push({ level: 'error', action, payload });
  }
}

class MemoryStorage {
  constructor(initialState = {}) {
    this.state = {
      config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceToken: 'dev-token', deviceId: 'dev_chr_local' },
      status: { connection: 'online', last_error: null, transfers: [] },
      counters: { totalJobs: 0, active: 0, waiting: 0, complete: 0 },
      jobs: {},
      uploadQueue: [],
      locks: { providerLane: null, activeRun: null },
      provider: {
        chatgpt: {
          provider_tab_id: 101,
          target_state: 'LOCKED',
          bound_tab_id: 101,
          bound_url: 'https://chatgpt.com/c/locked-tab',
          tab_status: 'connected',
          auth_state: 'AUTHENTICATED',
          dom_status: 'SUPPORTED',
          composer_status: 'ready',
          provider_lane: 'idle'
        }
      },
      jobApprovals: {},
      jobRejections: {},
      jobOperationalStates: {},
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

  async updateJobOperationalState(jobId, patch) {
    this.state.jobOperationalStates[jobId] = {
      ...(this.state.jobOperationalStates[jobId] || {}),
      ...patch
    };
    return this.state.jobOperationalStates[jobId];
  }

  async recordHumanRejection(params = {}) {
    const jobId = params.jobId;
    this.state.jobRejections[jobId] = params;
    delete this.state.jobApprovals[jobId];
    if (this.state.jobOperationalStates[jobId]) {
      delete this.state.jobOperationalStates[jobId].candidate;
      delete this.state.jobOperationalStates[jobId].approval;
      this.state.jobOperationalStates[jobId].rejection = params;
    }
  }
}

function makePng(width = 1920, height = 1080) {
  const w1 = (width >> 24) & 0xff, w2 = (width >> 16) & 0xff, w3 = (width >> 8) & 0xff, w4 = width & 0xff;
  const h1 = (height >> 24) & 0xff, h2 = (height >> 16) & 0xff, h3 = (height >> 8) & 0xff, h4 = height & 0xff;
  return new Uint8Array([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
    0x00, 0x00, 0x00, 0x0D,
    0x49, 0x48, 0x44, 0x52,
    w1, w2, w3, w4,
    h1, h2, h3, h4,
    0x08, 0x06, 0x00, 0x00, 0x00,
    0x12, 0x34, 0x56, 0x78 // fake chunk CRC/data to make each distinct
  ]);
}

test('Controller rejectResult: cleanly discards unapproved local candidate and clears operational state', async () => {
  const blobStore = new MockBlobStore();
  const derivativeStore = new MockDerivativeStore();
  const storage = new MemoryStorage({
    selectedJobId: 'mjob_art4_inline_thermal_dynamics',
    jobs: {
      mjob_art4_inline_thermal_dynamics: {
        job_id: 'mjob_art4_inline_thermal_dynamics',
        article_id: 4,
        slot_key: 'inline_concept_diagram_1',
        local_state: 'CAPTURED',
        status: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        blob_key: 'mjob_art4:cand_1',
        original_blob_key: 'mjob_art4:orig_1',
        derivative_id: 'deriv_1',
        sha256: 'sha_cand_1'
      }
    },
    jobOperationalStates: {
      mjob_art4_inline_thermal_dynamics: {
        candidate: {
          job_id: 'mjob_art4_inline_thermal_dynamics',
          blob_key: 'mjob_art4:cand_1',
          sha256: 'sha_cand_1'
        }
      }
    }
  });

  await blobStore.put({ key: 'mjob_art4:cand_1', bytes: new Uint8Array([1, 2, 3]) });
  await blobStore.put({ key: 'mjob_art4:orig_1', bytes: new Uint8Array([1, 2, 3]) });
  await derivativeStore.put({ derivative_id: 'deriv_1', bytes: new Uint8Array([4, 5, 6]) });

  const audit = new MockAudit();
  const controller = new LokaMediaController({ storage, blobStore, audit });
  controller.derivativeStore = derivativeStore;

  const res = await controller.rejectResult({ jobId: 'mjob_art4_inline_thermal_dynamics' });
  assert.equal(res.ok, true);
  assert.equal(res.status, 'RESULT_REJECTED');

  // Verify blob store cleanup
  assert(blobStore.deleteLog.includes('mjob_art4:cand_1'), 'Candidate blob must be deleted');
  assert(blobStore.deleteLog.includes('mjob_art4:orig_1'), 'Original blob must be deleted');
  assert(derivativeStore.deleteLog.includes('deriv_1'), 'Derivative must be deleted');

  // Verify state transitions
  const finalState = await storage.readState();
  const job = finalState.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(job.local_state, 'RESULT_REJECTED');
  assert.equal(job.blob_key, null);
  assert.equal(job.sha256, null);

  // Verify candidate in jobOperationalStates is completely cleared
  assert.equal(finalState.jobOperationalStates['mjob_art4_inline_thermal_dynamics'].candidate, null);

  // Verify audit log
  const auditActions = audit.events.map((e) => e.action);
  assert(auditActions.includes('HUMAN_REJECTION_RECORDED'));
  assert(auditActions.includes('RESULT_REJECTED'));
});

test('Controller rejectResult: CANNOT_MUTATE_COMPLETED_JOB protects completed assets from discard', async () => {
  const blobStore = new MockBlobStore();
  const storage = new MemoryStorage({
    selectedJobId: 'mjob_art4_featured_hero',
    jobs: {
      mjob_art4_featured_hero: {
        job_id: 'mjob_art4_featured_hero',
        article_id: 4,
        slot_key: 'featured',
        local_state: 'COMPLETE',
        status: 'COMPLETE',
        blob_key: 'mjob_art4:hero_done',
        sha256: 'sha_hero_completed'
      }
    }
  });

  await blobStore.put({ key: 'mjob_art4:hero_done', bytes: new Uint8Array([9, 9, 9]) });

  const audit = new MockAudit();
  const controller = new LokaMediaController({ storage, blobStore, audit });

  const res = await controller.rejectResult({ jobId: 'mjob_art4_featured_hero' });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'CANNOT_MUTATE_COMPLETED_JOB');

  // Verify zero deletions occurred
  assert.equal(blobStore.deleteLog.length, 0, 'No blobs may be deleted from completed job');
  const job = (await storage.readState()).jobs['mjob_art4_featured_hero'];
  assert.equal(job.local_state, 'COMPLETE');
  assert.equal(job.blob_key, 'mjob_art4:hero_done');
});

test('Controller ingestCandidateBinary: stages new candidate BEFORE removing superseded candidate', async () => {
  const blobStore = new MockBlobStore();
  const derivativeStore = new MockDerivativeStore();

  const storage = new MemoryStorage({
    selectedJobId: 'mjob_art4_inline_thermal_dynamics',
    jobs: {
      mjob_art4_inline_thermal_dynamics: {
        job_id: 'mjob_art4_inline_thermal_dynamics',
        article_id: 4,
        slot_key: 'inline_concept_diagram_1',
        local_state: 'CAPTURED',
        status: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        blob_key: 'mjob_art4:old_candidate_blob',
        original_blob_key: 'mjob_art4:old_source_blob',
        derivative_id: 'deriv_old',
        sha256: 'old_sha_123'
      }
    },
    jobOperationalStates: {
      mjob_art4_inline_thermal_dynamics: {
        candidate: {
          job_id: 'mjob_art4_inline_thermal_dynamics',
          blob_key: 'mjob_art4:old_candidate_blob',
          sha256: 'old_sha_123'
        }
      }
    }
  });

  await blobStore.put({ key: 'mjob_art4:old_candidate_blob', bytes: new Uint8Array([1, 1, 1]) });
  await blobStore.put({ key: 'mjob_art4:old_source_blob', bytes: new Uint8Array([1, 1, 1]) });
  await derivativeStore.put({ derivative_id: 'deriv_old', bytes: new Uint8Array([2, 2, 2]) });

  const audit = new MockAudit();
  const controller = new LokaMediaController({ storage, blobStore, audit });
  controller.derivativeStore = derivativeStore;

  // Track operation sequence
  const opSequence = [];
  const origBlobPut = blobStore.put.bind(blobStore);
  blobStore.put = async (rec) => {
    opSequence.push(`BLOB_PUT:${rec.key}`);
    return origBlobPut(rec);
  };
  const origBlobDelete = blobStore.delete.bind(blobStore);
  blobStore.delete = async (key) => {
    opSequence.push(`BLOB_DELETE:${key}`);
    return origBlobDelete(key);
  };

  const newBytes = makePng(1920, 1080);
  const res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: newBytes,
    mime: 'image/png',
    width: 1920,
    height: 1080,
    size: newBytes.length,
    provenance: 'MANUAL_CLIPBOARD'
  });

  assert.equal(res.ok, true);

  // INVARIANT 4: Stage new candidate BEFORE removing old candidate
  const firstPutIndex = opSequence.findIndex((op) => op.startsWith('BLOB_PUT:'));
  const firstDeleteIndex = opSequence.findIndex((op) => op.startsWith('BLOB_DELETE:'));

  assert(firstPutIndex !== -1, 'New candidate must be staged into blobStore');
  assert(firstDeleteIndex !== -1, 'Old candidate must be deleted from blobStore');
  assert(firstPutIndex < firstDeleteIndex, `STAGING INVARIANT: New blob must be put (${firstPutIndex}) BEFORE old blob is deleted (${firstDeleteIndex})`);

  // Verify state now reflects new candidate
  const state = await storage.readState();
  const job = state.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(job.width, 1920);
  assert.equal(job.height, 1080);
  assert.equal(job.source_provenance, 'MANUAL_CLIPBOARD');
  assert.notEqual(job.sha256, 'old_sha_123');

  // Verify CANDIDATE_REPLACED audit log
  const replaceEvent = audit.events.find((e) => e.action === 'CANDIDATE_REPLACED');
  assert(replaceEvent, 'CANDIDATE_REPLACED audit event must be logged');
  assert.equal(replaceEvent.payload.details.superseded_sha256, 'old_sha_123');
  assert.equal(replaceEvent.payload.details.superseded_blob_key, 'mjob_art4:old_candidate_blob');
  assert.equal(replaceEvent.payload.details.provenance, 'MANUAL_CLIPBOARD');
});

test('Controller ingestCandidateBinary: failure preserves existing candidate completely untouched', async () => {
  const blobStore = new MockBlobStore();
  const storage = new MemoryStorage({
    selectedJobId: 'mjob_art4_inline_thermal_dynamics',
    jobs: {
      mjob_art4_inline_thermal_dynamics: {
        job_id: 'mjob_art4_inline_thermal_dynamics',
        article_id: 4,
        slot_key: 'inline_concept_diagram_1',
        local_state: 'CAPTURED',
        status: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        blob_key: 'mjob_art4:preserved_candidate',
        sha256: 'preserved_sha',
        width: 1280,
        height: 720
      }
    }
  });

  await blobStore.put({ key: 'mjob_art4:preserved_candidate', bytes: new Uint8Array([5, 5, 5]) });

  const audit = new MockAudit();
  const controller = new LokaMediaController({ storage, blobStore, audit });

  // Attempt to ingest with invalid dimensions (e.g. 50x50, below 120 minimum)
  const badBytes = makePng(50, 50);
  const res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: badBytes,
    mime: 'image/png',
    width: 50,
    height: 50,
    size: badBytes.length,
    provenance: 'MANUAL_FILE'
  });

  assert.equal(res.ok, false);
  assert.equal(res.error, 'INVALID_DIMENSIONS');

  // INVARIANT 5: If replacement fails, preserve the old candidate unchanged
  assert.equal(blobStore.deleteLog.length, 0, 'No blobs may be deleted when replacement fails');
  const job = (await storage.readState()).jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(job.blob_key, 'mjob_art4:preserved_candidate');
  assert.equal(job.sha256, 'preserved_sha');
  assert.equal(job.width, 1280);
  assert.equal(job.height, 720);
});

test('Workflow gating: unapproved candidate enables can_reject across LEASED, WAITING, and PROMPT READY states', () => {
  const provider = { tab_status: 'connected', target_state: 'LOCKED', bound_tab_id: 101 };

  // Case 1: Job is LEASED but has an unapproved candidate
  const leasedState = {
    selectedJobId: 'job_leased_cand',
    jobs: {
      job_leased_cand: {
        job_id: 'job_leased_cand',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        blob_key: 'blob_unapproved_1',
        sha256: 'sha_unapproved_1'
      }
    }
  };
  const wfLeased = getJobWorkflowDetails(leasedState, provider, null, 'ChatGPT');
  assert.equal(wfLeased.preview?.available, true);
  assert.equal(wfLeased.preview?.is_uploaded, false);
  assert.equal(wfLeased.can_reject, true, 'Unapproved candidate on leased job must enable can_reject');

  // Case 2: Job is WAITING_RETRY but has candidate in operational state
  const waitingState = {
    selectedJobId: 'job_waiting_cand',
    jobs: {
      job_waiting_cand: {
        job_id: 'job_waiting_cand',
        status: 'WAITING_RETRY',
        local_state: 'WAITING_RETRY'
      }
    },
    jobOperationalStates: {
      job_waiting_cand: {
        candidate: {
          job_id: 'job_waiting_cand',
          blob_key: 'blob_waiting_1',
          sha256: 'sha_waiting_1'
        }
      }
    }
  };
  const wfWaiting = getJobWorkflowDetails(waitingState, provider, null, 'ChatGPT');
  assert.equal(wfWaiting.preview?.available, true);
  assert.equal(wfWaiting.preview?.is_uploaded, false);
  assert.equal(wfWaiting.can_reject, true, 'Unapproved candidate on waiting job must enable can_reject');

  // Case 3: Completed job must strictly block can_reject
  const completedState = {
    selectedJobId: 'job_complete',
    jobs: {
      job_complete: {
        job_id: 'job_complete',
        status: 'COMPLETE',
        local_state: 'UPLOAD_COMPLETE',
        blob_key: 'blob_uploaded_asset',
        sha256: 'sha_uploaded_asset'
      }
    }
  };
  const wfComplete = getJobWorkflowDetails(completedState, provider, null, 'ChatGPT');
  assert.equal(wfComplete.preview?.available, true);
  assert.equal(wfComplete.preview?.is_uploaded, true);
  assert.equal(wfComplete.can_reject, false, 'Completed job must never allow rejection / mutation');
});

