// scripts/test-device-identity-and-lease-recovery.js
// Focused regression test suite for Local vs Production Device Identity Isolation and Expired Lease Recovery
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveEffectiveDeviceId,
  evaluateJobLease,
  getJobWorkflowDetails
} from '../extensions/lokamedia/src/popup-core.js';
import {
  collectDiagnosticSnapshot,
  formatDiagnosticSnapshotText
} from '../extensions/lokamedia/src/diagnostic-snapshot.js';
import {
  createDefaultEnvironmentProfile,
  sanitizeEnvironmentProfiles
} from '../extensions/lokamedia/src/storage.js';

const ARTICLE_4_JOB_ID = 'mjob_art4_inline_material_comparison';

function makeReadyProvider() {
  return {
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
}

test('1. Local tokenless development consistently uses dev_local_tokenless even if config.deviceId has production ID', () => {
  const localStateWithProdId = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '', // tokenless
      deviceId: 'lokamedia-prod-operator-02', // stale production device ID
      enabled: true
    }
  };

  const effectiveId = resolveEffectiveDeviceId(localStateWithProdId);
  assert.equal(effectiveId, 'dev_local_tokenless', 'Local tokenless must override stale production device ID');
});

test('2. Production environment strictly preserves production device identity', () => {
  const prodState = {
    activeEnvironment: 'production',
    config: {
      serverBaseUrl: 'https://rancangloka.com',
      deviceToken: 'lkmd_prod_secret_token_abc123',
      deviceId: 'lokamedia-prod-operator-02',
      enabled: true
    }
  };

  const effectiveId = resolveEffectiveDeviceId(prodState);
  assert.equal(effectiveId, 'lokamedia-prod-operator-02', 'Production device identity must be preserved');
});

test('3. Token-authenticated local development preserves custom device identity', () => {
  const customLocalState = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: 'lkmd_local_custom_token',
      deviceId: 'dev_custom_tester_01',
      enabled: true
    }
  };

  const effectiveId = resolveEffectiveDeviceId(customLocalState);
  assert.equal(effectiveId, 'dev_custom_tester_01', 'Token-authenticated local dev must preserve custom deviceId');
});

test('4. Expired lease held by another device reports LEASE_EXPIRED, not LEASE_MISMATCH', () => {
  const pastExpiry = new Date(Date.now() - 3600000).toISOString(); // expired 1 hr ago
  const expiredJob = {
    job_id: ARTICLE_4_JOB_ID,
    status: 'LEASED',
    local_state: 'LEASED',
    lease_owner: 'dev_other_operator',
    lease_expires_at: pastExpiry
  };

  const state = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '',
      deviceId: 'lokamedia-prod-operator-02', // stale config
      enabled: true
    }
  };

  const leaseResult = evaluateJobLease(expiredJob, state);
  assert.equal(leaseResult.status, 'LEASE_EXPIRED', 'Expired lease must report LEASE_EXPIRED');
  assert.equal(leaseResult.leaseEvaluation, 'LEASE_EXPIRED', 'leaseEvaluation must be LEASE_EXPIRED');
  assert.equal(leaseResult.reason, 'Job lease expired');
  assert.equal(leaseResult.isValid, false);
});

test('5. Real Browser Diagnostic Repro: Expired lease owned by dev_local_tokenless with stale prod ID reports LEASE_EXPIRED', async () => {
  // Exact state from user real browser diagnostic:
  // Lease owner: dev_local_tokenless
  // Lease expires: 2026-10-19T09:51:43.039Z (expired)
  // Diagnostic current device config: lokamedia-prod-operator-02
  const realBrowserJob = {
    job_id: ARTICLE_4_JOB_ID,
    article_id: 4,
    article_title: 'Atap Metal vs Genteng Beton',
    article_slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
    role: 'inline',
    slot_key: 'inline_material_comparison_1',
    status: 'LEASED',
    local_state: 'LEASED',
    lease_owner: 'dev_local_tokenless',
    lease_expires_at: '2026-10-19T09:51:43.039Z', // Expired yesterday
    prompt: 'Infografis perbandingan...',
    prompt_hash: 'hash_test'
  };

  const realBrowserState = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '',
      deviceId: 'lokamedia-prod-operator-02', // The stale deviceId in operator config
      enabled: true
    },
    status: { connection: 'online' },
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: makeReadyProvider()
    },
    jobs: {
      [ARTICLE_4_JOB_ID]: realBrowserJob
    },
    selectedJobId: ARTICLE_4_JOB_ID
  };

  // 1. Effective device ID must be dev_local_tokenless
  const effectiveId = resolveEffectiveDeviceId(realBrowserState);
  assert.equal(effectiveId, 'dev_local_tokenless');

  // 2. evaluateJobLease must report LEASE_EXPIRED (not LEASE_MISMATCH!)
  const leaseResult = evaluateJobLease(realBrowserJob, realBrowserState);
  assert.equal(leaseResult.status, 'LEASE_EXPIRED');
  assert.equal(leaseResult.leaseEvaluation, 'LEASE_EXPIRED');

  // 3. Workflow details must set can_acquire_lease = true and can_send = false
  const workflow = getJobWorkflowDetails(realBrowserState, realBrowserState.provider.gemini, null, 'Gemini');
  assert.equal(workflow.stage, 'WAITING');
  assert.equal(workflow.can_send, false);
  assert.equal(workflow.can_acquire_lease, true, 'Acquire Job Lease must be ENABLED for expired lease');
  assert.ok(workflow.send_reason.includes('lease expired') || workflow.guidance.includes('lease expired'));

  // 4. Diagnostic snapshot must report JOB_LEASE_EXPIRED as primary blocker, NOT JOB_LEASE_MISMATCH
  const snapshot = await collectDiagnosticSnapshot({ state: realBrowserState });
  assert.equal(snapshot.job.lease_evaluation, 'LEASE_EXPIRED');
  assert.equal(snapshot.server.device_id, 'dev_local_tokenless');

  const reportText = formatDiagnosticSnapshotText(snapshot);
  assert.ok(reportText.includes('Primary Blocker: JOB_LEASE_EXPIRED'), 'Report must identify JOB_LEASE_EXPIRED blocker');
  assert.ok(!reportText.includes('Primary Blocker: JOB_LEASE_MISMATCH'), 'Report must NOT report false JOB_LEASE_MISMATCH');
  assert.ok(reportText.includes('Acquire Job Lease'), 'Guidance must instruct operator to use Acquire Job Lease');
});

test('6. Active unexpired lease held by another device reports LEASE_MISMATCH', () => {
  const futureExpiry = new Date(Date.now() + 300000).toISOString(); // +5 min
  const activeJobOtherDevice = {
    job_id: ARTICLE_4_JOB_ID,
    status: 'LEASED',
    local_state: 'LEASED',
    lease_owner: 'dev_other_operator',
    lease_expires_at: futureExpiry
  };

  const state = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '',
      enabled: true
    }
  };

  const leaseResult = evaluateJobLease(activeJobOtherDevice, state);
  assert.equal(leaseResult.status, 'LEASE_MISMATCH');
  assert.equal(leaseResult.leaseEvaluation, 'MISMATCH_OWNED_BY_dev_other_operator');
  assert.equal(leaseResult.isValid, false);
});

test('7. Active unexpired lease held by effective device reports ACTIVE_VALID with Send ENABLED', () => {
  const futureExpiry = new Date(Date.now() + 300000).toISOString(); // +5 min
  const activeValidJob = {
    job_id: ARTICLE_4_JOB_ID,
    article_id: 4,
    article_title: 'Atap Metal vs Genteng Beton',
    role: 'inline',
    slot_key: 'inline_material_comparison_1',
    status: 'LEASED',
    local_state: 'LEASED',
    lease_owner: 'dev_local_tokenless',
    lease_expires_at: futureExpiry,
    prompt: 'Photorealistic comparison...',
    prompt_hash: 'hash_abc'
  };

  const state = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '',
      deviceId: 'lokamedia-prod-operator-02', // even with stale prod deviceId in config
      enabled: true
    },
    status: { connection: 'online' },
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: makeReadyProvider()
    },
    jobs: {
      [ARTICLE_4_JOB_ID]: activeValidJob
    },
    selectedJobId: ARTICLE_4_JOB_ID
  };

  const leaseResult = evaluateJobLease(activeValidJob, state);
  assert.equal(leaseResult.status, 'ACTIVE_VALID');
  assert.equal(leaseResult.isValid, true);

  const workflow = getJobWorkflowDetails(state, state.provider.gemini, null, 'Gemini');
  assert.equal(workflow.stage, 'PROMPT READY');
  assert.equal(workflow.can_send, true, 'Send to Gemini MUST be ENABLED on valid active lease');
  assert.equal(workflow.can_acquire_lease, false, 'Acquire Lease must be false when already validly leased');
});

test('8. Storage profile sanitization purges stale production device ID from local profile', () => {
  const rawState = {
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'http://localhost:4321',
      deviceToken: '',
      deviceId: 'lokamedia-prod-operator-02', // stale from production
      enabled: true
    },
    environmentProfiles: {
      local: {
        environment: 'local',
        serverBaseUrl: 'http://localhost:4321',
        deviceToken: '',
        deviceId: 'lokamedia-prod-operator-02', // contaminated
        jobs: {}
      },
      production: {
        environment: 'production',
        serverBaseUrl: 'https://rancangloka.com',
        deviceToken: 'lkmd_prod_secret',
        deviceId: 'lokamedia-prod-operator-02',
        jobs: {}
      }
    }
  };

  sanitizeEnvironmentProfiles(rawState);

  assert.equal(rawState.config.deviceId, 'dev_local_tokenless', 'Local config.deviceId must be sanitized');
  assert.equal(rawState.environmentProfiles.local.deviceId, 'dev_local_tokenless', 'Local profile deviceId must be sanitized');
  assert.equal(rawState.environmentProfiles.production.deviceId, 'lokamedia-prod-operator-02', 'Production deviceId must remain intact');
  assert.equal(rawState.environmentProfiles.production.deviceToken, 'lkmd_prod_secret', 'Production token must remain intact');
});
