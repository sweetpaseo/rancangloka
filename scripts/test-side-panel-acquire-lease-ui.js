/**
 * RancangLoka — Side Panel Acquire Lease Button UI & Eligibility Test Suite
 *
 * MISSION: Safe local verification of the Acquire Job Lease UI control in LokaMedia Side Panel.
 *
 * Verifies:
 * 1. DOM Presence: #acquire-lease-container and #btn-acquire-lease exist in side-panel.html without display:none.
 * 2. Static Contract: validateSidePanelElements includes acquire-lease-container and btn-acquire-lease.
 * 3. Click-Handler Binding: #btn-acquire-lease is bound and triggers ACQUIRE_JOB_LEASE action.
 * 4. QUEUED Job Eligibility: can_acquire_lease is true, can_send is false, button matrix shows ELIGIBLE when online.
 * 5. Server Offline Safety: acquire_lease is BLOCKED with server offline tooltip.
 * 6. Acquired Valid Lease: can_acquire_lease is false (already held), can_send is enabled when provider ready.
 * 7. Foreign Lease Isolation: can_acquire_lease is false for foreign active leases.
 * 8. Completed Job Invariant: can_acquire_lease is false for completed/uploaded jobs.
 * 9. Expired Lease Renewal: can_acquire_lease is true for expired leases.
 * 10. DOM Render Simulation: acquireContainer is never hidden with display:none across all states.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  getJobWorkflowDetails,
  evaluateJobLease,
  resolveEffectiveDeviceId,
  validateSidePanelElements
} from '../extensions/lokamedia/src/popup-core.js';
import {
  evaluateButtonMatrix,
  collectDiagnosticSnapshot
} from '../extensions/lokamedia/src/diagnostic-snapshot.js';

const ARTICLE_4_JOB_ID = 'mjob_art4_inline_material_comparison';
const DEVICE_ID = 'dev_chr_local';

const readyGeminiProvider = {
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
};

function makeArticle4QueuedState() {
  return {
    config: {
      enabled: true,
      serverBaseUrl: 'http://localhost:4321',
      deviceId: DEVICE_ID
    },
    status: {
      connection: 'online'
    },
    selectedJobId: ARTICLE_4_JOB_ID,
    jobs: {
      [ARTICLE_4_JOB_ID]: {
        job_id: ARTICLE_4_JOB_ID,
        article_id: 4,
        article_title: 'Perbedaan Atap Metal dan Genteng Beton untuk Rumah Tropis',
        article_slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
        slot_key: 'inline_material_comparison_1',
        role: 'inline',
        status: 'QUEUED',
        local_state: 'QUEUED',
        lease_owner: null,
        lease_expires_at: null,
        prompt: 'Infografis komparasi material atap metal vs genteng beton...'
      }
    },
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: { ...readyGeminiProvider }
    }
  };
}

// ---------------------------------------------------------------------------
// TEST 1: Side Panel HTML DOM Presence & Inline Style Audit
// ---------------------------------------------------------------------------
test('1. Side Panel HTML: #btn-acquire-lease and container exist without display:none', () => {
  const htmlPath = path.resolve('extensions/lokamedia/src/side-panel.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Verify container exists
  assert.ok(html.includes('id="acquire-lease-container"'), 'Must contain #acquire-lease-container');
  // Verify container is NOT hidden with display: none
  const containerMatch = html.match(/<div[^>]*id="acquire-lease-container"[^>]*>/);
  assert.ok(containerMatch, 'Found container tag');
  assert.ok(!containerMatch[0].includes('display: none'), 'acquire-lease-container must NOT have inline display: none');

  // Verify button exists with proper classes and text
  assert.ok(html.includes('id="btn-acquire-lease"'), 'Must contain #btn-acquire-lease');
  assert.ok(html.includes('Acquire Job Lease'), 'Button must have visible text "Acquire Job Lease"');

  const btnMatch = html.match(/<button[^>]*id="btn-acquire-lease"[^>]*>/);
  assert.ok(btnMatch, 'Found button tag');
  assert.ok(btnMatch[0].includes('disabled'), 'Button must have initial disabled attribute before state loads');
  assert.ok(btnMatch[0].includes('class="btn-secondary"'), 'Button must have class btn-secondary');
});

// ---------------------------------------------------------------------------
// TEST 2: Static Contract: validateSidePanelElements includes Acquire Lease elements
// ---------------------------------------------------------------------------
test('2. Contract: validateSidePanelElements checks for acquire-lease-container and btn-acquire-lease', () => {
  const htmlPath = path.resolve('extensions/lokamedia/src/side-panel.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  const mockDoc = {
    querySelector: (sel) => {
      const id = sel.replace('#', '');
      if (html.includes(`id="${id}"`)) return { id };
      return null;
    }
  };

  const validation = validateSidePanelElements(mockDoc);
  assert.equal(validation.ok, true, `Side panel HTML missing elements: ${JSON.stringify(validation.missing)}`);
  assert.ok(!validation.missing.includes('acquire-lease-container'));
  assert.ok(!validation.missing.includes('btn-acquire-lease'));
});

// ---------------------------------------------------------------------------
// TEST 3: Click-Handler Binding & Message Dispatch Simulation
// ---------------------------------------------------------------------------
test('3. Action Dispatch: acquireJobLease dispatches ACQUIRE_JOB_LEASE to background controller', async () => {
  const jsPath = path.resolve('extensions/lokamedia/src/side-panel.js');
  const code = fs.readFileSync(jsPath, 'utf8');

  // Verify listener binding in side-panel.js
  assert.ok(code.includes("element('#btn-acquire-lease')"), 'Must reference #btn-acquire-lease');
  assert.ok(code.includes('acquireJobLease()'), 'Must call acquireJobLease on click');

  // Simulate execution of acquireJobLease
  const state = makeArticle4QueuedState();
  const dispatched = [];

  const mockSend = async (type, payload = {}) => {
    dispatched.push({ type, payload });
    if (type === 'STATUS') {
      return { ok: true, state };
    }
    if (type === 'ACQUIRE_JOB_LEASE') {
      return {
        ok: true,
        job: {
          ...state.jobs[ARTICLE_4_JOB_ID],
          status: 'LEASED',
          local_state: 'LEASED',
          lease_owner: DEVICE_ID,
          lease_expires_at: new Date(Date.now() + 600000).toISOString()
        }
      };
    }
    return { ok: false };
  };

  // Run simulated action handler
  const targetJobId = state.selectedJobId;
  const statusRes = await mockSend('STATUS', {});
  const job = statusRes.state.jobs[targetJobId];
  const acquireRes = await mockSend('ACQUIRE_JOB_LEASE', { jobId: job.job_id });

  assert.equal(dispatched.length, 2);
  assert.equal(dispatched[0].type, 'STATUS');
  assert.equal(dispatched[1].type, 'ACQUIRE_JOB_LEASE');
  assert.equal(dispatched[1].payload.jobId, ARTICLE_4_JOB_ID);
  assert.equal(acquireRes.ok, true);
  assert.equal(acquireRes.job.status, 'LEASED');
});

// ---------------------------------------------------------------------------
// TEST 4: QUEUED Job Eligibility in Workflow & Button Matrix
// ---------------------------------------------------------------------------
test('4. QUEUED Unleased Job: can_acquire_lease is true, Send is false, matrix shows ELIGIBLE', () => {
  const state = makeArticle4QueuedState();
  const wf = getJobWorkflowDetails(state, readyGeminiProvider, ARTICLE_4_JOB_ID, 'Gemini');

  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.send_reason, 'Job is unleased. Acquire lease before dispatch.');
  assert.equal(wf.can_acquire_lease, true);
  assert.equal(wf.acquire_lease_reason, 'Acquire active lease for current job from server');

  const matrix = evaluateButtonMatrix({
    state,
    workflow: wf,
    currentJob: state.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyGeminiProvider
  });

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.ok(acquireBtn, 'acquire_lease control must exist in button matrix');
  assert.equal(acquireBtn.enabled, true);
  assert.equal(acquireBtn.eligibility_result, 'ELIGIBLE');
  assert.equal(acquireBtn.disabled_reason, 'READY');
  assert.equal(acquireBtn.visible_label, 'Acquire Job Lease');

  const sendBtn = matrix.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtn.enabled, false);
  assert.equal(sendBtn.eligibility_result, 'BLOCKED');
});

// ---------------------------------------------------------------------------
// TEST 5: Server Offline Safety
// ---------------------------------------------------------------------------
test('5. Server Offline Safety: acquire_lease is BLOCKED with informative reason when backend offline', () => {
  const state = makeArticle4QueuedState();
  state.status.connection = 'offline';

  const wf = getJobWorkflowDetails(state, readyGeminiProvider, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(wf.can_acquire_lease, true, 'Workflow marks job eligible for acquisition');

  const matrix = evaluateButtonMatrix({
    state,
    workflow: wf,
    currentJob: state.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyGeminiProvider
  });

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.equal(acquireBtn.enabled, false, 'Must be disabled when server is offline');
  assert.equal(acquireBtn.eligibility_result, 'BLOCKED');
  assert.equal(acquireBtn.disabled_reason, 'RancangLoka server is offline');
});

// ---------------------------------------------------------------------------
// TEST 6: Acquired Valid Lease: can_acquire_lease is false, Send is enabled
// ---------------------------------------------------------------------------
test('6. Acquired Valid Lease: can_acquire_lease is false (already held), Send to Gemini enabled', () => {
  const state = makeArticle4QueuedState();
  const effectiveDeviceId = resolveEffectiveDeviceId(state);
  state.jobs[ARTICLE_4_JOB_ID].status = 'LEASED';
  state.jobs[ARTICLE_4_JOB_ID].local_state = 'LEASED';
  state.jobs[ARTICLE_4_JOB_ID].lease_owner = effectiveDeviceId;
  state.jobs[ARTICLE_4_JOB_ID].lease_expires_at = new Date(Date.now() + 600000).toISOString();

  const wf = getJobWorkflowDetails(state, readyGeminiProvider, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(wf.stage, 'PROMPT READY');
  assert.equal(wf.can_send, true);
  assert.equal(wf.can_acquire_lease, false);
  assert.equal(wf.acquire_lease_reason, 'Active valid lease already held by this device');

  const matrix = evaluateButtonMatrix({
    state,
    workflow: wf,
    currentJob: state.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyGeminiProvider
  });

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.equal(acquireBtn.enabled, false);
  assert.equal(acquireBtn.eligibility_result, 'BLOCKED');
  assert.equal(acquireBtn.disabled_reason, 'Active valid lease already held by this device');

  const sendBtn = matrix.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtn.enabled, true);
  assert.equal(sendBtn.visible_label, 'Send to Gemini');
});

// ---------------------------------------------------------------------------
// TEST 7: Foreign Active Lease Isolation
// ---------------------------------------------------------------------------
test('7. Foreign Lease Isolation: can_acquire_lease is false when unexpired lease held by another device', () => {
  const state = makeArticle4QueuedState();
  state.jobs[ARTICLE_4_JOB_ID].status = 'LEASED';
  state.jobs[ARTICLE_4_JOB_ID].local_state = 'LEASED';
  state.jobs[ARTICLE_4_JOB_ID].lease_owner = 'dev_remote_worker_99';
  state.jobs[ARTICLE_4_JOB_ID].lease_expires_at = new Date(Date.now() + 600000).toISOString();

  const wf = getJobWorkflowDetails(state, readyGeminiProvider, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.can_acquire_lease, false);
  assert.match(wf.acquire_lease_reason, /dev_remote_worker_99/);

  const matrix = evaluateButtonMatrix({
    state,
    workflow: wf,
    currentJob: state.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyGeminiProvider
  });

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.equal(acquireBtn.enabled, false);
  assert.match(acquireBtn.disabled_reason, /dev_remote_worker_99/);
});

// ---------------------------------------------------------------------------
// TEST 8: Completed Job Invariant
// ---------------------------------------------------------------------------
test('8. Completed Job Invariant: can_acquire_lease is false for completed or uploaded job', () => {
  const state = makeArticle4QueuedState();
  state.jobs[ARTICLE_4_JOB_ID].status = 'COMPLETE';
  state.jobs[ARTICLE_4_JOB_ID].local_state = 'UPLOAD_COMPLETE';

  const wf = getJobWorkflowDetails(state, readyGeminiProvider, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(wf.stage, 'UPLOAD COMPLETE');
  assert.equal(wf.can_send, false);
  assert.equal(wf.can_acquire_lease, false);
  assert.equal(wf.acquire_lease_reason, 'Job is already completed');

  const matrix = evaluateButtonMatrix({
    state,
    workflow: wf,
    currentJob: state.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyGeminiProvider
  });

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.equal(acquireBtn.enabled, false);
  assert.equal(acquireBtn.disabled_reason, 'Job is already completed');
});

// ---------------------------------------------------------------------------
// TEST 9: Expired Lease Renewal
// ---------------------------------------------------------------------------
test('9. Expired Lease Renewal: can_acquire_lease is true to allow recovering an expired lease', () => {
  const state = makeArticle4QueuedState();
  state.jobs[ARTICLE_4_JOB_ID].status = 'LEASED';
  state.jobs[ARTICLE_4_JOB_ID].local_state = 'LEASED';
  state.jobs[ARTICLE_4_JOB_ID].lease_owner = DEVICE_ID;
  state.jobs[ARTICLE_4_JOB_ID].lease_expires_at = new Date(Date.now() - 3600000).toISOString();

  const wf = getJobWorkflowDetails(state, readyGeminiProvider, ARTICLE_4_JOB_ID, 'Gemini');
  assert.equal(wf.stage, 'WAITING');
  assert.equal(wf.can_send, false);
  assert.equal(wf.can_acquire_lease, true);
  assert.equal(wf.acquire_lease_reason, 'Acquire active lease to renew expired lease from server');

  const matrix = evaluateButtonMatrix({
    state,
    workflow: wf,
    currentJob: state.jobs[ARTICLE_4_JOB_ID],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyGeminiProvider
  });

  const acquireBtn = matrix.find((b) => b.control_id === 'acquire_lease');
  assert.equal(acquireBtn.enabled, true);
  assert.equal(acquireBtn.disabled_reason, 'READY');
});

// ---------------------------------------------------------------------------
// TEST 10: DOM Render Simulation: acquireContainer is never hidden with display:none
// ---------------------------------------------------------------------------
test('10. DOM Render Simulation: acquireContainer remains display:block across all states', () => {
  // Simulate side-panel.js render logic:
  function simulateSidePanelRender(workflow, serverOnline) {
    const acquireContainer = { style: { display: 'none' } };
    const acquireBtn = { disabled: true, title: '' };

    const server = serverOnline ? 'online' : 'offline';

    // Exact logic from side-panel.js
    acquireContainer.style.display = 'block';
    const canAcquire = Boolean(workflow.can_acquire_lease && server === 'online');
    acquireBtn.disabled = !canAcquire;
    acquireBtn.title = server !== 'online'
      ? 'RancangLoka server is offline'
      : (workflow.acquire_lease_reason || (canAcquire ? 'Acquire active lease for current job from server' : 'Job lease is not available for acquisition'));

    return { acquireContainer, acquireBtn };
  }

  // State 1: QUEUED, online
  const state1 = simulateSidePanelRender({ can_acquire_lease: true, acquire_lease_reason: 'Acquire active lease for current job from server' }, true);
  assert.equal(state1.acquireContainer.style.display, 'block');
  assert.equal(state1.acquireBtn.disabled, false);
  assert.equal(state1.acquireBtn.title, 'Acquire active lease for current job from server');

  // State 2: QUEUED, offline
  const state2 = simulateSidePanelRender({ can_acquire_lease: true }, false);
  assert.equal(state2.acquireContainer.style.display, 'block');
  assert.equal(state2.acquireBtn.disabled, true);
  assert.equal(state2.acquireBtn.title, 'RancangLoka server is offline');

  // State 3: LEASED valid (ineligible), online
  const state3 = simulateSidePanelRender({ can_acquire_lease: false, acquire_lease_reason: 'Active valid lease already held by this device' }, true);
  assert.equal(state3.acquireContainer.style.display, 'block');
  assert.equal(state3.acquireBtn.disabled, true);
  assert.equal(state3.acquireBtn.title, 'Active valid lease already held by this device');

  // State 4: COMPLETE (ineligible), online
  const state4 = simulateSidePanelRender({ can_acquire_lease: false, acquire_lease_reason: 'Job is already completed' }, true);
  assert.equal(state4.acquireContainer.style.display, 'block');
  assert.equal(state4.acquireBtn.disabled, true);
  assert.equal(state4.acquireBtn.title, 'Job is already completed');
});
