/**
 * Test Suite: LokaMedia Diagnostic Snapshot & Article 4 Job Activation
 *
 * Verifies:
 * 1. Strict allowlisting & secret redaction (zero tokens, passwords, cookies, or base64 blobs).
 * 2. Complete Button State Matrix across all 11 primary controls with accurate disabled reasons.
 * 3. Reproduction and diagnosis of real-browser state: historical canary in RESULT READY masking Article 4.
 * 4. Safe job activation via selectedJobId without mutating canary candidate review state.
 * 5. Fault-isolated snapshot collection across idle, disconnected, and mismatched states.
 * 6. Zero state mutation during snapshot collection.
 * 7. HTML side panel elements and DOM contract validation.
 * 8. Plain-text human-readable report formatting with OBSERVED / DERIVED / UNKNOWN distinctions.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const extensionRoot = path.resolve(__dirname, '../extensions/lokamedia');

import {
  extractSafeDomainOnly,
  safeShaPrefix,
  evaluateButtonMatrix,
  collectDiagnosticSnapshot,
  formatDiagnosticSnapshotText
} from '../extensions/lokamedia/src/diagnostic-snapshot.js';
import {
  resolveCurrentJob,
  getJobWorkflowDetails,
  evaluateRunOnceEligibility,
  validateSidePanelElements
} from '../extensions/lokamedia/src/popup-core.js';
import { EXTENSION_VERSION, LOKAMEDIA_PROTOCOL_VERSION } from '../extensions/lokamedia/src/constants.js';

// ---------------------------------------------------------------------------
// TEST FIXTURES
// ---------------------------------------------------------------------------

function makeCanaryJob() {
  return {
    job_id: 'mjob_0bc8a71e21f598f0272b11ce',
    article_id: 1,
    article_title: 'LOKAMEDIA APPROVAL CANARY — LOCAL ONLY',
    article_slug: 'lokamedia-approval-canary',
    role: 'featured',
    slot_key: 'featured_header',
    status: 'GENERATING',
    local_state: 'CAPTURED',
    prompt: 'Canary editorial prompt',
    candidate: {
      sha256: 'bad12f705a150e4181be108def8e2cab4fb059f6916c2403f028524d82597235',
      width: 1792,
      height: 1024,
      mime: 'image/webp',
      size: 154200
    }
  };
}

function makeArticle4Job() {
  return {
    job_id: 'mjob_art4_inline_material_comparison',
    article_id: 4,
    article_title: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    article_slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
    role: 'inline',
    slot_key: 'inline_material_comparison_1',
    status: 'QUEUED',
    local_state: 'QUEUED',
    prompt: 'Close-up architectural split comparison of zinc-aluminum standing seam metal roofing on the left and terracotta-gray flat concrete roof tiles on the right...',
    priority: 200
  };
}

function makeBrowserContext() {
  return {
    windowId: 1,
    tabId: 101,
    tabUrl: 'https://gemini.google.com/app/c/99887766aabbccddee',
    tabTitle: 'Gemini'
  };
}

function makeGeminiProvider() {
  return {
    target: 'LOCKED',
    target_state: 'LOCKED',
    tab: 'connected',
    tab_status: 'connected',
    auth: 'ready',
    auth_state: 'AUTHENTICATED',
    dom: 'supported',
    dom_status: 'SUPPORTED',
    composer: 'ready',
    composer_status: 'ready',
    bound_url: 'https://gemini.google.com/app',
    bound_tab_id: 101,
    provider_tab_id: 101,
    provider_lane: 'idle',
    lane: 'idle',
    images: 0
  };
}

// ---------------------------------------------------------------------------
// TEST 1: Strict Allowlisting & Secret Redaction
// ---------------------------------------------------------------------------
test('1. Strict Allowlisting: zero passwords, tokens, full chat URLs, or base64 payloads', async () => {
  const sensitiveState = {
    config: {
      enabled: true,
      serverBaseUrl: 'http://localhost:4321',
      deviceId: 'dev_local_human_operator_v3',
      deviceToken: 'SECRET_BEARER_TOKEN_DO_NOT_LEAK_12345',
      apiKey: 'OPENROUTER_SECRET_KEY_99999',
      bearerToken: 'BEARER_AUTH_TOKEN_ABCDEF',
      password: 'SUPER_SECRET_OPERATOR_PASSWORD'
    },
    status: {
      connection: 'online',
      cookie: 'session_cookie_secret_xyz'
    },
    provider: {
      gemini: {
        target: 'LOCKED',
        tab: 'connected',
        auth: 'ready',
        dom: 'supported',
        composer: 'ready',
        bound_url: 'https://gemini.google.com/app/chat/super-private-conversation-id-998877',
        images: 1
      }
    },
    jobs: {
      [makeCanaryJob().job_id]: makeCanaryJob()
    },
    local_binary_cache: 'data:image/webp;base64,UklGRmIAAABXRUJQVlA4...HUGE_BASE64_PAYLOAD'
  };

  const snapshot = await collectDiagnosticSnapshot({
    state: sensitiveState,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });

  const reportText = formatDiagnosticSnapshotText(snapshot);

  // Assert NO secrets or tokens appear in either object or formatted text
  assert.equal(reportText.includes('SECRET_BEARER_TOKEN'), false, 'deviceToken must never be serialized');
  assert.equal(reportText.includes('OPENROUTER_SECRET_KEY'), false, 'apiKey must never be serialized');
  assert.equal(reportText.includes('BEARER_AUTH_TOKEN'), false, 'bearerToken must never be serialized');
  assert.equal(reportText.includes('SUPER_SECRET_OPERATOR_PASSWORD'), false, 'password must never be serialized');
  assert.equal(reportText.includes('session_cookie_secret'), false, 'cookies must never be serialized');
  assert.equal(reportText.includes('HUGE_BASE64_PAYLOAD'), false, 'base64 payloads must never be serialized');
  assert.equal(reportText.includes('super-private-conversation-id'), false, 'private conversation paths must never be serialized');

  // Verify safe domain-only extraction
  assert.equal(snapshot.provider.domain, 'gemini.google.com');
  assert.equal(reportText.includes('Bound Domain Only: gemini.google.com'), true);

  // Verify device_token_configured boolean without leaking token string
  assert.equal(snapshot.server.device_token_configured, true);
  assert.equal(reportText.includes('Device Token Configured: YES'), true);
});

// ---------------------------------------------------------------------------
// TEST 2: Button State Matrix covers all 11 controls with actionable reasons
// ---------------------------------------------------------------------------
test('2. Button State Matrix evaluates all 12 controls with actionable disabled reasons', () => {
  const canaryJob = makeCanaryJob();
  const state = {
    config: { enabled: true },
    status: { connection: 'online' },
    provider: {
      gemini: {
        target: 'LOCKED',
        tab: 'connected',
        auth: 'ready',
        dom: 'supported',
        composer: 'ready',
        lane: 'idle'
      }
    },
    jobs: { [canaryJob.job_id]: canaryJob }
  };

  const buttons = evaluateButtonMatrix({
    state,
    currentJob: canaryJob,
    authProvider: { providerName: 'Gemini', activeProviderKey: 'gemini' },
    pStatus: state.provider.gemini,
    workflow: { stage: 'RESULT READY', can_send: false, can_capture_latest: true, can_approve_upload: true, can_reject: true, can_select_fallback_file: true }
  });

  assert.equal(buttons.length, 12, 'Must evaluate exactly 12 primary controls');

  const controlMap = Object.fromEntries(buttons.map((b) => [b.control_id, b]));

  // Send to Gemini must be disabled with CURRENT_JOB_ALREADY_CAPTURED
  assert.equal(controlMap.send_to_provider.enabled, false);
  assert.equal(controlMap.send_to_provider.visible_label, 'Send to Gemini');
  assert.ok(controlMap.send_to_provider.disabled_reason.includes('CURRENT_JOB_ALREADY_CAPTURED'));

  // Acquire Job Lease exists and is evaluated
  assert.equal(controlMap.acquire_lease.visible_label, 'Acquire Job Lease');
  assert.equal(controlMap.acquire_lease.enabled, false);

  // Approve & Upload must be enabled in RESULT READY
  assert.equal(controlMap.approve_upload.enabled, true);
  assert.equal(controlMap.approve_upload.disabled_reason, 'READY');

  // Reject Result must be enabled in RESULT READY
  assert.equal(controlMap.reject_result.enabled, true);
  assert.equal(controlMap.reject_result.disabled_reason, 'READY');

  // Capture Latest Image must be enabled
  assert.equal(controlMap.capture_latest.enabled, true);

  // Assign as Featured remains disabled (controlled milestone)
  assert.equal(controlMap.assign_featured.enabled, false);
});

// ---------------------------------------------------------------------------
// TEST 3: Reproduction of Real-Browser Problem: Canary Masking Article 4
// ---------------------------------------------------------------------------
test('3. Real-Browser Reproduction: Canary in RESULT READY masks Article 4 and disables Send', async () => {
  const canary = makeCanaryJob();
  const article4 = makeArticle4Job();

  const realBrowserState = {
    config: {
      enabled: true,
      serverBaseUrl: 'http://localhost:4321',
      deviceId: 'dev_chr_local'
    },
    status: { connection: 'online' },
    provider: {
      gemini: makeGeminiProvider()
    },
    jobs: {
      [canary.job_id]: canary,
      [article4.job_id]: article4
    },
    selectedJobId: null // Not explicitly selected yet
  };

  // 1. Without explicit selection, resolveCurrentJob picks canary because local_state === 'CAPTURED'
  const resolvedJob = resolveCurrentJob(realBrowserState);
  assert.equal(resolvedJob.job_id, canary.job_id, 'Unselected store resolves review-pending canary first');

  const snapshot = await collectDiagnosticSnapshot({
    state: realBrowserState,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });

  // 2. Snapshot explicitly identifies canary masking
  assert.ok(snapshot.job.canary_masking.includes('YES (Masking 1 queued job(s): mjob_art4_inline_material_comparison)'));
  assert.equal(snapshot.job.stage, 'RESULT READY');

  // 3. Expected pilot reports shadowed state with clear remedy
  assert.equal(snapshot.expected_pilot.job_id, 'mjob_art4_inline_material_comparison');
  assert.equal(snapshot.expected_pilot.status_in_store, 'QUEUED');
  assert.equal(snapshot.expected_pilot.selection_state, 'SHADOWED_BY_REVIEW_PENDING_CANARY');
  assert.ok(snapshot.expected_pilot.remedy.includes('Job Selector dropdown'));

  // 4. Send to Gemini button disabled reason matches real-browser symptom
  const sendBtn = snapshot.buttons.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtn.enabled, false);
  assert.ok(sendBtn.disabled_reason.includes('CURRENT_JOB_ALREADY_CAPTURED'));

  // 5. Diagnostic conclusion matches root cause
  const reportText = formatDiagnosticSnapshotText(snapshot);
  assert.ok(reportText.includes('Primary Blocker: HISTORICAL_CANARY_MASKING_NEW_JOB'));
});

// ---------------------------------------------------------------------------
// TEST 4: Safe Article 4 Activation via selectedJobId (Zero Canary Destruction)
// ---------------------------------------------------------------------------
test('4. Safe Article 4 Activation: selectedJobId unblocks Article 4 while canary candidate remains intact', async () => {
  const canary = makeCanaryJob();
  const article4 = {
    ...makeArticle4Job(),
    status: 'LEASED',
    local_state: 'LEASED',
    lease_owner: 'dev_local_tokenless',
    lease_expires_at: new Date(Date.now() + 300000).toISOString()
  };

  const stateWithArticle4Selected = {
    config: {
      enabled: true,
      serverBaseUrl: 'http://localhost:4321',
      deviceId: 'dev_local_tokenless'
    },
    status: { connection: 'online' },
    provider: {
      gemini: makeGeminiProvider()
    },
    jobs: {
      [canary.job_id]: canary,
      [article4.job_id]: article4
    },
    selectedJobId: article4.job_id // Operator selects Article 4
  };

  // 1. resolveCurrentJob now returns Article 4!
  const current = resolveCurrentJob(stateWithArticle4Selected);
  assert.equal(current.job_id, article4.job_id);
  assert.equal(current.role, 'inline');
  assert.equal(current.slot_key, 'inline_material_comparison_1');

  // 2. Workflow stage is PROMPT READY
  const workflow = getJobWorkflowDetails(
    stateWithArticle4Selected,
    stateWithArticle4Selected.provider.gemini,
    null,
    'Gemini'
  );
  assert.equal(workflow.stage, 'PROMPT READY');
  assert.equal(workflow.can_send, true, 'can_send MUST be true for Article 4 in PROMPT READY');

  // 3. Snapshot with Article 4 active
  const snapshot = await collectDiagnosticSnapshot({
    state: stateWithArticle4Selected,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });

  assert.equal(snapshot.job.local_job_id, article4.job_id);
  assert.equal(snapshot.job.stage, 'PROMPT READY');
  assert.equal(snapshot.expected_pilot.selection_state, 'ACTIVE_SELECTED');

  // 4. Send to Gemini is now ENABLED!
  const sendBtn = snapshot.buttons.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtn.enabled, true);
  assert.equal(sendBtn.disabled_reason, 'READY');

  // 5. Invariant: Canary candidate bytes, sha256, and state in storage remain 100% UNTOUCHED
  assert.equal(stateWithArticle4Selected.jobs[canary.job_id].local_state, 'CAPTURED');
  assert.equal(stateWithArticle4Selected.jobs[canary.job_id].candidate.sha256, canary.candidate.sha256);
  assert.equal(stateWithArticle4Selected.jobs[canary.job_id].candidate.size, 154200);

  // 6. Switching back to Canary restores RESULT READY safely
  stateWithArticle4Selected.selectedJobId = canary.job_id;
  const switchedBack = resolveCurrentJob(stateWithArticle4Selected);
  assert.equal(switchedBack.job_id, canary.job_id);
  const switchedWorkflow = getJobWorkflowDetails(
    stateWithArticle4Selected,
    stateWithArticle4Selected.provider.gemini,
    null,
    'Gemini'
  );
  assert.equal(switchedWorkflow.stage, 'RESULT READY');
  assert.equal(switchedWorkflow.can_send, false);
});

// ---------------------------------------------------------------------------
// TEST 5: Snapshot Independence & Fault Isolation
// ---------------------------------------------------------------------------
test('5. Snapshot Independence: operates cleanly in idle, disconnected, and mismatched states', async () => {
  // Case A: Fresh idle extension with 0 jobs
  const idleSnapshot = await collectDiagnosticSnapshot({
    state: { config: { enabled: true }, status: { connection: 'offline' } },
    windowContext: null,
    manifestVersion: EXTENSION_VERSION
  });
  assert.equal(idleSnapshot.job.local_job_id, 'NONE');
  assert.equal(idleSnapshot.server.total, 0);
  assert.equal(idleSnapshot.provider.bound, 'None');
  assert.ok(formatDiagnosticSnapshotText(idleSnapshot).includes('Total Jobs in Queue: 0'));

  // Case B: Version mismatch
  const mismatchSnapshot = await collectDiagnosticSnapshot({
    state: {
      config: { enabled: true },
      expected_extension_version: '9.9.9'
    },
    manifestVersion: '0.1.20'
  });
  assert.equal(mismatchSnapshot.identity.compatibility, 'RELOAD_REQUIRED');
  assert.ok(formatDiagnosticSnapshotText(mismatchSnapshot).includes('Version Compatibility: RELOAD_REQUIRED'));

  // Case C: Broken provider state does not throw
  const brokenSnapshot = await collectDiagnosticSnapshot({
    state: { provider: null, jobs: null },
    manifestVersion: EXTENSION_VERSION
  });
  assert.ok(brokenSnapshot.provider);
  assert.ok(brokenSnapshot.job);
});

// ---------------------------------------------------------------------------
// TEST 6: Zero State Mutation during Snapshot Collection
// ---------------------------------------------------------------------------
test('6. Read-Only Invariant: collectDiagnosticSnapshot causes ZERO mutation to state', async () => {
  const canary = makeCanaryJob();
  const originalState = {
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_test' },
    status: { connection: 'online' },
    provider: { gemini: { target: 'LOCKED', composer: 'ready' } },
    jobs: { [canary.job_id]: canary },
    selectedJobId: null
  };

  const serializedBefore = JSON.stringify(originalState);

  await collectDiagnosticSnapshot({
    state: originalState,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });

  const serializedAfter = JSON.stringify(originalState);
  assert.equal(serializedAfter, serializedBefore, 'State must remain strictly identical before and after snapshot');
});

// ---------------------------------------------------------------------------
// TEST 7: Side Panel HTML & DOM Contract Validation
// ---------------------------------------------------------------------------
test('7. Side Panel HTML contains all required diagnostic and job selector elements', () => {
  const htmlPath = path.join(extensionRoot, 'src', 'side-panel.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Verify diagnostic button and fallback elements
  assert.ok(html.includes('id="btn-copy-diagnostic-snapshot"'), 'Must have btn-copy-diagnostic-snapshot');
  assert.ok(html.includes('Copy Diagnostic Snapshot'), 'Must have human-readable button text');
  assert.ok(html.includes('id="snapshot-status"'), 'Must have snapshot-status display element');
  assert.ok(html.includes('id="snapshot-fallback-container"'), 'Must have fallback textarea container');
  assert.ok(html.includes('id="snapshot-fallback-text"'), 'Must have fallback textarea');

  // Verify Active Job Selector
  assert.ok(html.includes('id="job-selector"'), 'Must have job-selector dropdown');
  assert.ok(html.includes('Active Job'), 'Must label active job clearly');

  // Verify validateSidePanelElements passes
  const mockDoc = {
    querySelector: (sel) => {
      if (html.includes(`id="${sel.replace('#', '')}"`)) return { id: sel.replace('#', '') };
      return null;
    }
  };
  const validation = validateSidePanelElements(mockDoc);
  assert.equal(validation.ok, true, `validateSidePanelElements failed: ${JSON.stringify(validation.missing)}`);
});

// ---------------------------------------------------------------------------
// TEST 8: Full Plain-Text Format Verification
// ---------------------------------------------------------------------------
test('8. Full Plain-Text Report contains all mandatory sections and OBSERVED/DERIVED labels', async () => {
  const canary = makeCanaryJob();
  const article4 = makeArticle4Job();
  const state = {
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_test' },
    status: { connection: 'online' },
    provider: {
      gemini: {
        target: 'LOCKED',
        tab: 'connected',
        auth: 'ready',
        dom: 'supported',
        composer: 'ready',
        bound_url: 'https://gemini.google.com/app',
        images: 1,
        lane: 'idle'
      }
    },
    jobs: { [canary.job_id]: canary, [article4.job_id]: article4 }
  };

  const snapshot = await collectDiagnosticSnapshot({
    state,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });

  const text = formatDiagnosticSnapshotText(snapshot);

  // Mandatory Section Headers
  const expectedSections = [
    'RANCANGLOKA LOKAMEDIA DIAGNOSTIC SNAPSHOT',
    '[EXTENSION IDENTITY]',
    '[BROWSER PROVIDER]',
    '[CURRENT EDITORIAL JOB]',
    '[EXPECTED PILOT (Article 4)]',
    '[BUTTON STATE MATRIX]',
    '[QUEUE & SERVER]',
    '[CURRENT MEDIA CANDIDATE]',
    '[ERRORS & READINESS]',
    '[DIAGNOSTIC CONCLUSION]'
  ];

  for (const sec of expectedSections) {
    assert.ok(text.includes(sec), `Text must contain section: ${sec}`);
  }

  // Mandatory Distinctions
  assert.ok(text.includes('Evidence (OBSERVED):'));
  assert.ok(text.includes('Evidence (DERIVED):'));
  assert.ok(text.includes('End Diagnostic Snapshot.'));
});

// ---------------------------------------------------------------------------
// TEST 9: Completed-Job Diagnostic Scenario
// ---------------------------------------------------------------------------
test('9. Completed-Job Diagnostic Scenario: COMPLETE job produces CURRENT_JOB_ALREADY_COMPLETE and never NONE_READY_FOR_DISPATCH', async () => {
  const completedJob = {
    job_id: 'mjob_9a381066fb65ee5dcbadbd51',
    article_id: 8,
    article_title: 'Thermal Bridge Kusen Aluminium: Mengapa Permukaan Kusen Terasa Sangat Panas atau Dingin?',
    article_slug: 'thermal-bridge-kusen-aluminium-penyebab-panas-dingin-solusi',
    role: 'featured',
    slot_key: 'featured',
    status: 'COMPLETE',
    local_state: 'UPLOAD_COMPLETE',
    prompt: 'Thermal bridge architectural photography prompt...',
    lease_owner: 'dev_local_tokenless'
  };

  const article4 = makeArticle4Job();

  const stateWithCompletedJobSelected = {
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_local_tokenless' },
    status: { connection: 'online' },
    provider: { gemini: makeGeminiProvider() },
    jobs: {
      [completedJob.job_id]: completedJob,
      [article4.job_id]: article4
    },
    selectedJobId: completedJob.job_id
  };

  const snapshot = await collectDiagnosticSnapshot({
    state: stateWithCompletedJobSelected,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });

  // Verify job identity and workflow stage
  assert.equal(snapshot.job.local_job_id, completedJob.job_id);
  assert.equal(snapshot.job.stage, 'UPLOAD COMPLETE');
  assert.equal(snapshot.job.job_status, 'COMPLETE');

  // Verify button state matrix: Send to Gemini must be DISABLED
  const sendBtn = snapshot.buttons.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtn.enabled, false);
  assert.equal(sendBtn.disabled_reason, 'CURRENT_JOB_ALREADY_COMPLETE');

  // Verify diagnostic report conclusion
  const reportText = formatDiagnosticSnapshotText(snapshot);
  assert.ok(reportText.includes('Primary Blocker: CURRENT_JOB_ALREADY_COMPLETE'), 'Must report CURRENT_JOB_ALREADY_COMPLETE');
  assert.equal(reportText.includes('Primary Blocker: NONE_READY_FOR_DISPATCH'), false, 'COMPLETE job must NEVER report NONE_READY_FOR_DISPATCH');
});

// ---------------------------------------------------------------------------
// TEST 10: Article 4 Job Selection & Lease Reporting Scenario
// ---------------------------------------------------------------------------
test('10. Article 4 Job Selection & Lease Reporting Scenario: lease status is evaluated separately and unleased/expired cannot dispatch', async () => {
  const article4 = makeArticle4Job();
  assert.equal(article4.job_id, 'mjob_art4_inline_material_comparison');
  assert.equal(article4.article_id, 4);
  assert.equal(article4.article_slug, 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  assert.equal(article4.role, 'inline');
  assert.equal(article4.slot_key, 'inline_material_comparison_1');

  // Case A: Article 4 is UNLEASED in store
  const stateUnleased = {
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_local_tokenless' },
    status: { connection: 'online' },
    provider: { gemini: makeGeminiProvider() },
    jobs: { [article4.job_id]: { ...article4, lease_owner: null } },
    selectedJobId: article4.job_id
  };
  const snapUnleased = await collectDiagnosticSnapshot({
    state: stateUnleased,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });
  assert.equal(snapUnleased.job.lease_evaluation, 'UNLEASED');
  const textUnleased = formatDiagnosticSnapshotText(snapUnleased);
  assert.ok(textUnleased.includes('Primary Blocker: JOB_UNLEASED'));
  assert.equal(textUnleased.includes('Primary Blocker: NONE_READY_FOR_DISPATCH'), false);

  // Case B: Article 4 has an EXPIRED lease
  const stateExpired = {
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_local_tokenless' },
    status: { connection: 'online' },
    provider: { gemini: makeGeminiProvider() },
    jobs: {
      [article4.job_id]: {
        ...article4,
        status: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: '2026-10-19T00:50:45.159Z'
      }
    },
    selectedJobId: article4.job_id
  };
  const snapExpired = await collectDiagnosticSnapshot({
    state: stateExpired,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });
  assert.equal(snapExpired.job.lease_evaluation, 'LEASE_EXPIRED');
  const textExpired = formatDiagnosticSnapshotText(snapExpired);
  assert.ok(textExpired.includes('Primary Blocker: JOB_LEASE_EXPIRED'));
  assert.equal(textExpired.includes('Primary Blocker: NONE_READY_FOR_DISPATCH'), false);

  // Case C: Article 4 has an ACTIVE VALID lease held by current device
  const futureExpiry = new Date(Date.now() + 300000).toISOString();
  const stateValidLease = {
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_local_tokenless' },
    status: { connection: 'online' },
    provider: { gemini: makeGeminiProvider() },
    jobs: {
      [article4.job_id]: {
        ...article4,
        status: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: futureExpiry
      }
    },
    selectedJobId: article4.job_id
  };
  const snapValid = await collectDiagnosticSnapshot({
    state: stateValidLease,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });
  assert.equal(snapValid.job.lease_evaluation, 'ACTIVE_VALID');
  const textValid = formatDiagnosticSnapshotText(snapValid);
  assert.ok(textValid.includes('Primary Blocker: NONE_READY_FOR_DISPATCH'));
  assert.ok(textValid.includes('Click \'Send to Gemini\' to dispatch prompt'));
});

// ---------------------------------------------------------------------------
// TEST 11: Real Browser Scenario — Send Disabled Reconciles With Diagnostics
// ---------------------------------------------------------------------------
test('11. Real Browser Scenario: Disabled Send button never produces NONE_READY_FOR_DISPATCH', async () => {
  const article4 = makeArticle4Job();

  // Scenario A: Job has local_state = 'LEASED' (workflow stage remains WAITING)
  const stateLeasedWaiting = {
    activeEnvironment: 'local',
    config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceId: 'dev_local_tokenless' },
    status: { connection: 'online' },
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: makeGeminiProvider()
    },
    jobs: {
      [article4.job_id]: {
        ...article4,
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: '2026-10-19T00:50:45.159Z'
      }
    },
    selectedJobId: article4.job_id
  };

  const snapWaiting = await collectDiagnosticSnapshot({
    state: stateLeasedWaiting,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });
  const textWaiting = formatDiagnosticSnapshotText(snapWaiting);

  // Send is disabled, stage is WAITING, lease is expired
  assert.equal(snapWaiting.job.stage, 'WAITING');
  assert.equal(snapWaiting.job.lease_evaluation, 'LEASE_EXPIRED');
  const sendControlWaiting = snapWaiting.buttons.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendControlWaiting.enabled, false);
  assert.equal(textWaiting.includes('Primary Blocker: NONE_READY_FOR_DISPATCH'), false, 'Must NOT report NONE_READY_FOR_DISPATCH when Send is disabled');
  assert.ok(textWaiting.includes('Primary Blocker: JOB_LEASE_EXPIRED'));

  // Scenario B: DOM button has disabled = true while workflow might be ready
  const mockDoc = {
    querySelector: (sel) => {
      if (sel === '#send-to-chatgpt') return { disabled: true };
      return null;
    }
  };
  const snapDomDisabled = await collectDiagnosticSnapshot({
    state: stateLeasedWaiting,
    doc: mockDoc,
    windowContext: makeBrowserContext(),
    manifestVersion: EXTENSION_VERSION
  });
  const textDomDisabled = formatDiagnosticSnapshotText(snapDomDisabled);
  const sendControlDom = snapDomDisabled.buttons.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendControlDom.enabled, false);
  assert.notEqual(sendControlDom.disabled_reason, 'READY');
  assert.equal(textDomDisabled.includes('Primary Blocker: NONE_READY_FOR_DISPATCH'), false);
});
