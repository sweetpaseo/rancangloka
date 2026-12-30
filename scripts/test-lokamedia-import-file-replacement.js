/**
 * RancangLoka — LokaMedia Candidate Replacement & Scope Closure Tests
 *
 * Verifies:
 * TEST 1 — IMPORT FILE RETIRED & UNEXPOSED
 *   - `#import-file`, `#local-file-input`, and `#btn-select-file` are absent from DOM
 *   - Action row contains strictly [ Capture Latest Image ] [ Paste Image ]
 *   - `can_import_file` and `can_select_fallback_file` are false
 *   - Retirement stubs report retirement safely without throwing
 *
 * TEST 2 — PASTE IMAGE REPLACES EXISTING CANDIDATE
 *   - Existing unapproved candidate present
 *   - Paste new image via clipboard
 *   - Confirmation prompt appears and operator confirms
 *   - Preview state now points to new candidate
 *   - SHA and metadata update to new candidate
 *
 * TEST 3 — PASTE IMAGE CANCEL PRESERVES OLD CANDIDATE
 *   - Existing candidate present
 *   - Start paste intake
 *   - Operator cancels replacement confirmation
 *   - Old candidate remains 100% untouched
 *
 * TEST 4 — CANDIDATE DISCARD UX
 *   - Discard unapproved candidate clears state
 *   - Completed jobs are protected with CANNOT_MUTATE_COMPLETED_JOB
 *
 * TEST 5 — PREVIEW REFRESHES
 *   - After successful paste replacement, rendered preview image source changes
 *   - Old preview URL is not still shown
 *
 * TEST 6 — FAILURE IS FAIL-CLOSED
 *   - Simulate corrupt clipboard data / decode failure
 *   - Old candidate preserved
 *   - Clear status error shown
 *
 * TEST 7 — PHASE 4 ACCEPTANCE SEQUENCE (PASTE IMAGE)
 *   - Real behavioral end-to-end with two distinct JPEG binaries (Image A and Image B)
 *   - Verifies all 10 steps of intake, replacement, watermark, preview, and storage
 *
 * TEST 8 — ASYNCHRONOUS PREVIEW RACE CONDITIONS
 *   - Monotonic request sequencing discards stale preview responses
 *
 * TEST 9 — EXPIRED LEASE AUTO-RENEWAL
 *   - Candidate replacement succeeds even if existing candidate lease expired
 *
 * TEST 10 — COMPLETED ASSETS IMMUTABILITY
 *   - Jobs with status COMPLETE cannot be mutated or replaced
 *
 * TEST 11 — PASTE IMAGE REGRESSION
 *   - `handlePasteImage` successfully processes clipboard image and refreshes review
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';
import { getJobWorkflowDetails } from '../extensions/lokamedia/src/popup-core.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
      ...initialState
    };
  }

  async readState() {
    return JSON.parse(JSON.stringify(this.state));
  }

  async writeState(newState) {
    this.state = JSON.parse(JSON.stringify(newState));
    return this.state;
  }

  async update(updater) {
    const current = await this.readState();
    const updated = await updater(current);
    const finalState = updated || current;
    await this.writeState(finalState);
    return finalState;
  }

  async getJob(jobId) {
    return this.state.jobs[jobId] || null;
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
    this.state.jobRejections = this.state.jobRejections || {};
    this.state.jobRejections[jobId] = params;
    if (this.state.jobApprovals) delete this.state.jobApprovals[jobId];
    if (this.state.jobOperationalStates[jobId]) {
      delete this.state.jobOperationalStates[jobId].candidate;
      delete this.state.jobOperationalStates[jobId].approval;
      this.state.jobOperationalStates[jobId].rejection = params;
    }
  }
}

class FakeElement {
  constructor(id) {
    this.id = id;
    this.value = '';
    this.textContent = '';
    this.disabled = false;
    this.className = '';
    this.style = { display: '' };
    this.dataset = {};
    this.listeners = new Map();
    this.src = '';
    this.files = [];
    this.clicked = false;
    this.children = [];
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  addEventListener(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(handler);
  }

  async dispatch(event, data = {}) {
    const handlers = this.listeners.get(event) || [];
    for (const handler of handlers) {
      await handler({ target: this, preventDefault: () => {}, stopPropagation: () => {}, ...data });
    }
  }

  click() {
    this.clicked = true;
    return this.dispatch('click');
  }
}

class FakeDocument {
  constructor(ids) {
    this.elements = Object.fromEntries(ids.map((id) => [`#${id}`, new FakeElement(id)]));
  }

  querySelector(selector) {
    return this.elements[selector] ?? null;
  }

  getElementById(id) {
    return this.elements[`#${id}`] ?? null;
  }

  createElement(id) {
    return new FakeElement(id);
  }
}

// Active Side Panel elements (Import File elements retired)
const ALL_SIDE_PANEL_IDS = [
  'extension-version', 'connection-chatgpt', 'connection-rancangloka', 'current-article',
  'current-slot', 'current-operation', 'current-elapsed', 'queue-total', 'queue-active',
  'queue-waiting', 'queue-complete', 'transfers', 'provider-tab', 'provider-target',
  'provider-bound-tab', 'provider-bound-url', 'bind-tab', 'provider-auth', 'provider-dom',
  'provider-composer', 'provider-images', 'provider-lane', 'system-server', 'system-environment',
  'system-http-target', 'system-backpressure', 'system-error', 'last-action', 'server', 'token',
  'environment-selector', 'btn-switch-environment', 'environment-badge', 'enabled', 'run-once',
  'run-once-reason', 'runtime-version-display', 'runtime-boot-id', 'save', 'diagnostic',
  'panel-status', 'audit-filter', 'audit-current-run', 'audit-current-job', 'audit-copy',
  'audit-export', 'audit-clear', 'audit-log', 'workflow-stage', 'workflow-guidance',
  'prompt-article-title', 'prompt-slot', 'prompt-dimensions', 'prompt-text', 'copy-prompt',
  'send-to-chatgpt', 'capture-latest', 'paste-image', 'approve-upload',
  'reject-result', 'result-preview-image', 'preview-placeholder', 'result-dimensions',
  'result-mime', 'result-size', 'result-sha256', 'result-provenance',
  'assign-featured', 'generating-card', 'generating-job-id',
  'generating-run-id', 'generating-provider-tab', 'generating-elapsed', 'result-preview-card',
  'manual-promotion-card', 'manual-article-slug', 'manual-btn-resolve', 'manual-article-attestation',
  'manual-article-title', 'manual-article-status', 'manual-article-hash', 'manual-current-featured',
  'manual-file-input', 'manual-btn-select-file', 'manual-candidate-preview-box', 'manual-preview-image',
  'manual-candidate-filename', 'manual-candidate-dimensions', 'manual-candidate-mime',
  'manual-candidate-size', 'manual-candidate-sha', 'manual-status-banner', 'manual-btn-approve',
  'manual-btn-check-status', 'manual-btn-execute', 'manual-btn-reset', 'job-selector',
  'btn-copy-diagnostic-snapshot', 'snapshot-status', 'snapshot-fallback-container',
  'snapshot-fallback-text', 'acquire-lease-container', 'btn-acquire-lease', 'manual-alt-text',
  'btn-discard-candidate', 'status-message'
];

async function createSidePanelHarness({ initialJobs = {}, blobStore = null } = {}) {
  const doc = new FakeDocument(ALL_SIDE_PANEL_IDS);
  const messages = [];
  const blobs = blobStore || new MockBlobStore();

  const activeJob = initialJobs.active || {
    job_id: 'mjob_art4_inline_thermal_dynamics',
    article_id: 4,
    article_title: 'Thermal Dynamics in Indonesian Climate',
    slot_key: 'inline_concept_diagram_1',
    role: 'inline',
    local_state: 'LEASED',
    status: 'LEASED',
    lease_owner: 'dev_chr_local',
    lease_expires_at: new Date(Date.now() + 3600000).toISOString()
  };

  let currentState = {
    status: { connection: 'online', last_error: null, transfers: [] },
    auditLog: { lastAction: 'Idle', events: [] },
    counters: { totalJobs: 1, active: 1, waiting: 0, complete: 0 },
    config: { serverBaseUrl: 'http://localhost:4321', deviceToken: 'token', deviceId: 'dev_chr_local', enabled: true },
    jobs: { [activeJob.job_id]: activeJob },
    jobOperationalStates: {},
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
    }
  };

  const memStorage = new MemoryStorage(currentState);
  const controller = new LokaMediaController({
    storage: memStorage,
    blobStore: blobs,
    audit: new MockAudit()
  });

  globalThis.document = doc;
  if (!globalThis.navigator) {
    Object.defineProperty(globalThis, 'navigator', {
      value: { clipboard: {} },
      writable: true,
      configurable: true
    });
  } else if (!globalThis.navigator.clipboard) {
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: {},
      writable: true,
      configurable: true
    });
  }
  globalThis.chrome = {
    runtime: {
      lastError: null,
      async sendMessage(msg) {
        messages.push(msg);
        if (msg.type === 'STATUS') {
          const fresh = await memStorage.readState();
          return { ok: true, state: fresh };
        }
        if (msg.type === 'INGEST_MANUAL_CANDIDATE') {
          const res = await controller.ingestCandidateBinary(msg);
          const fresh = await memStorage.readState();
          return { ...res, state: fresh };
        }
        if (msg.type === 'GET_BLOB_PREVIEW') {
          const record = await blobs.get(msg.key);
          if (!record || !record.bytes) return { ok: false, error: 'BLOB_NOT_FOUND' };
          const b64 = Buffer.from(record.bytes).toString('base64');
          return {
            ok: true,
            dataUrl: `data:${record.mime || 'image/png'};base64,${b64}`,
            mime: record.mime,
            size: record.size || record.bytes.length,
            sha256: record.sha256
          };
        }
        if (msg.type === 'AUDIT_STATUS') return { ok: true, events: [] };
        return { ok: true };
      }
    }
  };

  const mod = await import(`../extensions/lokamedia/src/side-panel.js?case=${Date.now()}-${Math.random()}`);
  return { doc, mod, messages, controller, memStorage, blobs };
}

function makePngFile(name, width, height, customPayload = 'default') {
  const payloadBytes = Buffer.from(customPayload);
  const header = Buffer.from([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature (8 bytes)
    0x00, 0x00, 0x00, 0x0D,                         // IHDR chunk length = 13 (4 bytes)
    0x49, 0x48, 0x44, 0x52                          // "IHDR" (4 bytes)
  ]);
  const dims = Buffer.alloc(8);
  dims.writeUInt32BE(width, 0);
  dims.writeUInt32BE(height, 4);
  const tail = Buffer.from([0x08, 0x06, 0x00, 0x00, 0x00]); // color type etc (5 bytes)
  const allBytes = Buffer.concat([header, dims, tail, payloadBytes]);
  const u8 = new Uint8Array(allBytes);

  return {
    name,
    type: 'image/png',
    size: u8.byteLength,
    u8,
    arrayBuffer: async () => u8.buffer
  };
}

function makeJpegFile(name, width, height, customComment = 'default') {
  const comBytes = Buffer.from(customComment);
  const comLen = comBytes.length + 2;
  const sofLen = 8 + 3 * 3; // 17
  const parts = [
    Buffer.from([0xFF, 0xD8]), // SOI
    Buffer.from([0xFF, 0xFE, (comLen >> 8) & 0xFF, comLen & 0xFF]), // COM marker & length
    comBytes,
    Buffer.from([
      0xFF, 0xC0,
      (sofLen >> 8) & 0xFF, sofLen & 0xFF,
      0x08, // precision (8-bit)
      (height >> 8) & 0xFF, height & 0xFF,
      (width >> 8) & 0xFF, width & 0xFF,
      0x03, // 3 components (Y, Cb, Cr)
      0x01, 0x11, 0x00,
      0x02, 0x11, 0x01,
      0x03, 0x11, 0x01
    ]), // SOF0
    Buffer.from([0xFF, 0xD9]) // EOI
  ];
  const allBytes = Buffer.concat(parts);
  const u8 = new Uint8Array(allBytes);
  const sha256 = crypto.createHash('sha256').update(allBytes).digest('hex');

  return {
    name,
    type: 'image/jpeg',
    size: u8.byteLength,
    u8,
    sha256,
    arrayBuffer: async () => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength)
  };
}

function mockClipboardWithFile(file) {
  const clipboardObj = {
    read: async () => [
      {
        types: [file.type],
        getType: async (type) => ({
          type: file.type,
          arrayBuffer: async () => file.u8.buffer.slice(file.u8.byteOffset, file.u8.byteOffset + file.u8.byteLength)
        })
      }
    ]
  };
  try {
    globalThis.navigator.clipboard = clipboardObj;
  } catch {
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: clipboardObj,
      writable: true,
      configurable: true
    });
  }
}

// ---------------------------------------------------------------------------
// TEST 1 — IMPORT FILE RETIRED & UNEXPOSED
// ---------------------------------------------------------------------------
test('TEST 1 — IMPORT FILE RETIRED & UNEXPOSED: proves elements removed, action row clean, and workflow details reflect retirement', async () => {
  const htmlPath = path.resolve(__dirname, '../extensions/lokamedia/src/side-panel.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Verify removed elements are absent from HTML
  assert.equal(html.includes('id="import-file"'), false, 'import-file button must be removed from side-panel.html');
  assert.equal(html.includes('id="local-file-input"'), false, 'local-file-input must be removed from side-panel.html');
  assert.equal(html.includes('id="btn-select-file"'), false, 'btn-select-file must be removed from side-panel.html');

  // Verify action row contains only Capture Latest Image and Paste Image
  const actionRowMatch = html.match(/<div class="result-action-row">([\s\S]*?)<\/div>/);
  assert(actionRowMatch, 'Result action row container must exist');
  const actionRowHtml = actionRowMatch[1];
  assert(actionRowHtml.includes('id="capture-latest"'), 'Capture Latest Image button must be preserved');
  assert(actionRowHtml.includes('id="paste-image"'), 'Paste Image button must be preserved');
  assert(!actionRowHtml.includes('import-file'), 'Import File button must not be in action row');

  // Verify workflow details reflect retirement
  const details = getJobWorkflowDetails({
    status: 'LEASED',
    local_state: 'LEASED',
    operational_candidate: { blob_key: 'blob_cand_1' }
  });
  assert.equal(details.can_import_file, false, 'can_import_file must be false');
  assert.equal(details.can_select_fallback_file, false, 'can_select_fallback_file must be false');

  // Verify retirement stubs report retirement safely
  const { doc, mod } = await createSidePanelHarness();
  await mod.selectLocalFile();
  const statusEl = doc.querySelector('#panel-status');
  assert(statusEl.textContent.includes('retired'), 'selectLocalFile stub must inform user of retirement');
  await mod.handleLocalFileChosen();
  assert(statusEl.textContent.includes('retired'), 'handleLocalFileChosen stub must inform user of retirement');
});

// ---------------------------------------------------------------------------
// TEST 2 — PASTE IMAGE REPLACES EXISTING CANDIDATE
// ---------------------------------------------------------------------------
test('TEST 2 — PASTE IMAGE REPLACES EXISTING CANDIDATE: replaces candidate, updates SHA and metadata', async () => {
  const fileA = makePngFile('old_illustration.png', 1920, 1080, 'IMAGE_WITHOUT_TEXT');
  const fileB = makePngFile('new_imported_with_text.png', 1600, 900, 'DIFFERENT_IMAGE_WITH_TEXT_OVERLAY');

  const { doc, mod, blobs, controller, memStorage } = await createSidePanelHarness();

  // 1. Ingest initial candidate (old illustration)
  const ingestA = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileA.u8,
    mime: fileA.type,
    width: 1920,
    height: 1080,
    size: fileA.size,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert.equal(ingestA.ok, true);
  const shaA = ingestA.sha256;

  // Render initial candidate
  const stateA = await memStorage.readState();
  mod.renderState(stateA);
  await new Promise((r) => setTimeout(r, 20));

  // Verify initial metadata in DOM
  assert.equal(doc.querySelector('#result-dimensions').textContent, '1920 × 1080');
  assert.equal(doc.querySelector('#result-sha256').textContent, `${shaA.slice(0, 8)}...${shaA.slice(-6)}`);
  const initialImgSrc = doc.querySelector('#result-preview-image').src;
  assert(initialImgSrc.includes(Buffer.from(fileA.u8).toString('base64')), 'Preview must initially show file A');

  // 2. Paste file B (confirm replacement)
  let confirmPromptSeen = false;
  globalThis.confirm = (msg) => {
    confirmPromptSeen = true;
    assert(msg.includes('unapproved candidate image is currently loaded'), 'Prompt must inform operator of unapproved candidate');
    return true; // Confirm replacement
  };

  mockClipboardWithFile(fileB);
  await mod.handlePasteImage();

  assert.equal(confirmPromptSeen, true, 'Replacement confirmation modal must be presented to operator');

  // 3. Verify state and metadata updated to new candidate
  const stateAfter = await memStorage.readState();
  const jobAfter = stateAfter.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.notEqual(jobAfter.sha256, shaA, 'Job candidate SHA must change to new file');
  assert.equal(jobAfter.width, 1600, 'Job candidate width must update to 1600');
  assert.equal(jobAfter.height, 900, 'Job candidate height must update to 900');

  // Render updated state
  mod.renderState(stateAfter);
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(doc.querySelector('#result-dimensions').textContent, '1600 × 900');
  const updatedImgSrc = doc.querySelector('#result-preview-image').src;
  assert(updatedImgSrc.includes(Buffer.from(fileB.u8).toString('base64')), 'Preview must show new file B bytes');
  assert(!updatedImgSrc.includes(Buffer.from(fileA.u8).toString('base64')), 'Preview must no longer show file A');
});

// ---------------------------------------------------------------------------
// TEST 3 — PASTE IMAGE CANCEL PRESERVES OLD CANDIDATE
// ---------------------------------------------------------------------------
test('TEST 3 — PASTE IMAGE CANCEL PRESERVES OLD CANDIDATE: cancellation leaves candidate untouched', async () => {
  const fileA = makePngFile('initial_candidate.png', 1920, 1080, 'IMAGE_A');
  const fileB = makePngFile('replacement_candidate.png', 1200, 675, 'IMAGE_B');

  const { doc, mod, blobs, controller, memStorage } = await createSidePanelHarness();

  // Ingest candidate A
  const ingestA = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileA.u8,
    mime: fileA.type,
    width: 1920,
    height: 1080,
    size: fileA.size,
    provenance: 'MANUAL_CLIPBOARD'
  });
  const shaA = ingestA.sha256;

  const stateA = await memStorage.readState();
  mod.renderState(stateA);
  await new Promise((r) => setTimeout(r, 20));

  // Trigger paste for file B but operator clicks "Cancel" on replacement modal
  let confirmCancelled = false;
  globalThis.confirm = () => {
    confirmCancelled = true;
    return false; // Operator CANCELS
  };

  mockClipboardWithFile(fileB);
  await mod.handlePasteImage();

  assert.equal(confirmCancelled, true, 'Confirm prompt was triggered');

  // Verify old candidate remains 100% untouched
  const stateAfter = await memStorage.readState();
  const jobAfter = stateAfter.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(jobAfter.sha256, shaA, 'Candidate SHA must remain unchanged after cancel');
  assert.equal(jobAfter.width, 1920, 'Candidate width must remain unchanged');
  assert.equal(doc.querySelector('#result-dimensions').textContent, '1920 × 1080');
  assert(await blobs.get(ingestA.blob_key), 'Original candidate blob must still exist in blobStore');
  assert.equal(doc.querySelector('#panel-status').textContent, 'Paste cancelled; existing candidate preserved');
});

// ---------------------------------------------------------------------------
// TEST 4 — CANDIDATE DISCARD UX
// ---------------------------------------------------------------------------
test('TEST 4 — CANDIDATE DISCARD UX: operator confirmation cleanly clears candidate while protecting completed assets', async () => {
  const fileA = makePngFile('discard_me.png', 1920, 1080, 'TO_BE_DISCARDED');

  const { doc, mod, controller, memStorage, blobs } = await createSidePanelHarness();

  // Ingest initial candidate
  const ingest = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileA.u8,
    mime: fileA.type,
    width: 1920,
    height: 1080,
    size: fileA.size,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert(ingest.ok);

  // Reject / discard with operator confirmation
  globalThis.confirm = () => true;
  const res = await controller.rejectResult({ jobId: 'mjob_art4_inline_thermal_dynamics' });
  assert.equal(res.ok, true);

  const stateAfter = await memStorage.readState();
  const job = stateAfter.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(job.blob_key, null, 'Candidate blob_key must be cleared');
  assert.equal(job.sha256, null, 'Candidate sha256 must be cleared');
  assert.equal(await blobs.get(ingest.blob_key), null, 'Candidate blob must be deleted from store');

  // Complete job protection
  await memStorage.update((state) => {
    state.jobs['mjob_art4_inline_thermal_dynamics'].status = 'COMPLETE';
    state.jobs['mjob_art4_inline_thermal_dynamics'].local_state = 'JOB_COMPLETE';
    state.jobs['mjob_art4_inline_thermal_dynamics'].blob_key = 'blob_complete_protected';
  });

  const completeRes = await controller.rejectResult({ jobId: 'mjob_art4_inline_thermal_dynamics' });
  assert.equal(completeRes.ok, false);
  assert.equal(completeRes.error, 'CANNOT_MUTATE_COMPLETED_JOB');
});

// ---------------------------------------------------------------------------
// TEST 5 — PREVIEW REFRESHES
// ---------------------------------------------------------------------------
test('TEST 5 — PREVIEW REFRESHES: rendered preview image source changes and old URL is replaced', async () => {
  const fileA = makePngFile('first_image.png', 1920, 1080, 'FIRST_ILLUSTRATION_CONTENT');
  const fileB = makePngFile('second_image_text.png', 1200, 675, 'SECOND_IMAGE_WITH_VISIBLE_TEXT');

  const { doc, mod } = await createSidePanelHarness();
  globalThis.confirm = () => true;

  const previewImg = doc.querySelector('#result-preview-image');

  // Paste file A
  mockClipboardWithFile(fileA);
  await mod.handlePasteImage();

  const srcA = previewImg.src;
  assert(srcA.length > 0, 'Preview image src must not be empty after first paste');
  assert(srcA.includes(Buffer.from(fileA.u8).toString('base64')), 'Preview must show binary of file A');

  // Paste file B (different visual with text overlay)
  mockClipboardWithFile(fileB);
  await mod.handlePasteImage();

  const srcB = previewImg.src;
  assert.notEqual(srcB, srcA, 'Preview image src must change to newly pasted file');
  assert(srcB.includes(Buffer.from(fileB.u8).toString('base64')), 'Preview must show exact binary of file B with visible text');
  assert.equal(doc.querySelector('#preview-placeholder').style.display, 'none');
  assert.equal(previewImg.style.display, 'block');
});

// ---------------------------------------------------------------------------
// TEST 6 — FAILURE IS FAIL-CLOSED
// ---------------------------------------------------------------------------
test('TEST 6 — FAILURE IS FAIL-CLOSED: corrupt file or read failure preserves old candidate and shows error', async () => {
  const fileA = makePngFile('valid_candidate.png', 1920, 1080, 'VALID_INITIAL_ASSET');

  const { doc, mod, memStorage, controller, blobs } = await createSidePanelHarness();

  // Ingest valid initial candidate
  const initialIngest = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileA.u8,
    mime: fileA.type,
    width: 1920,
    height: 1080,
    size: fileA.size,
    provenance: 'MANUAL_CLIPBOARD'
  });
  const initialSha = initialIngest.sha256;

  const stateInitial = await memStorage.readState();
  mod.renderState(stateInitial);
  await new Promise((r) => setTimeout(r, 20));

  // Simulate attempt to paste empty/corrupted clipboard
  globalThis.confirm = () => true;
  const brokenClipboard = {
    read: async () => [
      {
        types: ['image/png'],
        getType: async () => ({
          type: 'image/png',
          arrayBuffer: async () => new Uint8Array([0x00, 0x01, 0x02, 0x03]).buffer
        })
      }
    ]
  };
  try {
    globalThis.navigator.clipboard = brokenClipboard;
  } catch {
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: brokenClipboard,
      writable: true,
      configurable: true
    });
  }

  await mod.handlePasteImage();

  // Verify failure is fail-closed
  const stateAfterError = await memStorage.readState();
  const jobAfterError = stateAfterError.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(jobAfterError.sha256, initialSha, 'Candidate SHA must remain untouched after ingest failure');
  assert(await blobs.get(initialIngest.blob_key), 'Initial candidate blob must remain untouched');
  assert.equal(doc.querySelector('#panel-status').textContent.includes('IMAGE_DIMENSIONS_DECODE_FAILED'), true);
});

// ---------------------------------------------------------------------------
// TEST 7 — PHASE 4 ACCEPTANCE TEST: REAL BEHAVIORAL END-TO-END WITH TWO DISTINCT JPEG BINARIES
// ---------------------------------------------------------------------------
test('TEST 7 — PHASE 4 ACCEPTANCE TEST: full 10-step sequence with distinct Image A and Image B JPEGs pasted via clipboard', async () => {
  // Image A: architectural thermal roof diagram WITHOUT small explanatory labels
  const fileA = makeJpegFile('image_a_thermal_diagram_no_labels.jpg', 1024, 572, 'ARCHITECTURAL_THERMAL_ROOF_DIAGRAM_NO_LABELS');
  // Image B: similar thermal roof diagram WITH clearly visible small explanatory labels
  const fileB = makeJpegFile('image_b_thermal_diagram_with_labels.jpg', 1024, 572, 'ARCHITECTURAL_THERMAL_ROOF_DIAGRAM_WITH_VISIBLE_LABELS_R10_UVALUE');

  // Verify precondition: binaries are distinct with different SHAs but identical dimensions
  assert.notEqual(fileA.sha256, fileB.sha256, 'Precondition: file A and file B must have different SHA-256');
  assert.equal(fileA.size !== fileB.size, true, 'Precondition: file A and file B have different byte lengths');

  const { doc, mod, blobs, controller, memStorage, messages } = await createSidePanelHarness();

  // Initial state: Job has Image A loaded as unapproved candidate in Result Review
  const ingestA = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileA.u8,
    mime: fileA.type,
    width: 1024,
    height: 572,
    size: fileA.size,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert.equal(ingestA.ok, true);
  const shaA = ingestA.sha256;
  const blobKeyA = ingestA.blob_key;
  assert.equal(shaA, fileA.sha256, 'Initial candidate SHA must match File A');

  // Initial render of Result Review with Image A
  const stateInitial = await memStorage.readState();
  mod.renderState(stateInitial);
  await new Promise((r) => setTimeout(r, 25));

  // Verify Result Review displays Image A before replacement
  assert.equal(doc.querySelector('#result-dimensions').textContent, '1024 × 572');
  assert.equal(doc.querySelector('#result-sha256').textContent, `${shaA.slice(0, 8)}...${shaA.slice(-6)}`);
  const initialImgSrc = doc.querySelector('#result-preview-image').src;
  assert(initialImgSrc.includes(Buffer.from(fileA.u8).toString('base64')), 'Preview must initially display Image A bytes');

  // -------------------------------------------------------------------------
  // STEP 1 & 2: Operator deliberately pastes Image B to replace Image A and confirms
  // -------------------------------------------------------------------------
  let confirmCalled = false;
  globalThis.confirm = (msg) => {
    confirmCalled = true;
    assert(msg.includes('unapproved candidate image is currently loaded'), 'Modal must warn about unapproved candidate');
    return true; // Operator confirms replacement
  };

  mockClipboardWithFile(fileB);
  await mod.handlePasteImage();
  assert.equal(confirmCalled, true, 'STEP 2: Replacement confirmation modal was confirmed');

  // -------------------------------------------------------------------------
  // STEP 3: Verify source SHA is B's SHA
  // -------------------------------------------------------------------------
  const stateAfterImport = await memStorage.readState();
  const jobAfterB = stateAfterImport.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(jobAfterB.source_sha256, fileB.sha256, "STEP 3: Source SHA must match File B's exact SHA-256");

  // -------------------------------------------------------------------------
  // STEP 4: Verify background receives B's actual bytes
  // -------------------------------------------------------------------------
  const ingestMsg = messages.find((m) => m.type === 'INGEST_MANUAL_CANDIDATE' && m.jobId === 'mjob_art4_inline_thermal_dynamics');
  assert(ingestMsg, 'STEP 4: Background IPC must have received INGEST_MANUAL_CANDIDATE message');
  const receivedBytes = Buffer.from(ingestMsg.bytes, 'base64');
  assert.deepEqual(new Uint8Array(receivedBytes), fileB.u8, "STEP 4: Received bytes must exactly match File B's binary content");

  // -------------------------------------------------------------------------
  // STEP 5: Verify controller creates derivative from B
  // -------------------------------------------------------------------------
  assert.equal(jobAfterB.sha256, fileB.sha256, "STEP 5: Derivative candidate SHA must match File B's SHA-256");
  assert(jobAfterB.blob_key.includes(fileB.sha256.slice(0, 12)), 'STEP 5: Derivative blob key must be content-addressed to File B');

  // -------------------------------------------------------------------------
  // STEP 6: Verify stored derivative can be read back and decoded
  // -------------------------------------------------------------------------
  const storedRecord = await blobs.get(jobAfterB.blob_key);
  assert(storedRecord, 'STEP 6: Stored derivative record must exist in blobStore');
  assert.equal(storedRecord.sha256, fileB.sha256, "STEP 6: Read-back derivative SHA must match File B");
  assert.deepEqual(new Uint8Array(storedRecord.bytes), fileB.u8, "STEP 6: Stored bytes must match File B");

  // -------------------------------------------------------------------------
  // STEP 7: Verify Result Review uses B's derivative blob, not A's
  // -------------------------------------------------------------------------
  const opState = stateAfterImport.jobOperationalStates['mjob_art4_inline_thermal_dynamics'];
  assert.equal(opState.candidate.blob_key, jobAfterB.blob_key, "STEP 7: Operational state must point to File B's blob_key");
  assert.equal(opState.candidate.sha256, fileB.sha256, "STEP 7: Operational state must have File B's SHA");
  assert.equal(await blobs.get(blobKeyA), null, "STEP 7: File A's old derivative blob must be cleaned up");

  // -------------------------------------------------------------------------
  // STEP 8: Verify DOM image element receives B's actual image bytes
  // -------------------------------------------------------------------------
  const currentImgSrc = doc.querySelector('#result-preview-image').src;
  assert(currentImgSrc.includes(Buffer.from(fileB.u8).toString('base64')), "STEP 8: DOM preview image src must contain File B's base64 bytes");
  assert(!currentImgSrc.includes(Buffer.from(fileA.u8).toString('base64')), "STEP 8: DOM preview image must NOT contain File A's bytes");
  assert.equal(doc.querySelector('#result-sha256').textContent, `${fileB.sha256.slice(0, 8)}...${fileB.sha256.slice(-6)}`);
  assert.equal(doc.querySelector('#result-dimensions').textContent, '1024 × 572');

  // -------------------------------------------------------------------------
  // STEP 9: Refresh/reopen Side Panel and verify B remains displayed (No reversion!)
  // -------------------------------------------------------------------------
  const freshReadState = await memStorage.readState();
  mod.renderState(freshReadState);
  await new Promise((r) => setTimeout(r, 25));

  const postReopenSha = doc.querySelector('#result-sha256').textContent;
  assert.equal(postReopenSha, `${fileB.sha256.slice(0, 8)}...${fileB.sha256.slice(-6)}`, 'STEP 9: Reopening/refreshing side panel must preserve File B in Result Review');
  const postReopenImgSrc = doc.querySelector('#result-preview-image').src;
  assert(postReopenImgSrc.includes(Buffer.from(fileB.u8).toString('base64')), 'STEP 9: Preview image after reload must still be File B');

  // -------------------------------------------------------------------------
  // STEP 10: Cancel a later replacement and verify B remains intact
  // -------------------------------------------------------------------------
  globalThis.confirm = () => false; // Cancel!
  mockClipboardWithFile(fileA);
  await mod.handlePasteImage();

  // Verify B remains intact
  const stateAfterCancel = await memStorage.readState();
  const jobAfterCancel = stateAfterCancel.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(jobAfterCancel.sha256, fileB.sha256, 'STEP 10: Cancelled replacement must keep File B SHA-256');
  assert.equal(jobAfterCancel.blob_key, jobAfterB.blob_key, 'STEP 10: Cancelled replacement must keep File B blob key');
  const currentSrcAfterCancel = doc.querySelector('#result-preview-image').src;
  assert(currentSrcAfterCancel.includes(Buffer.from(fileB.u8).toString('base64')), 'STEP 10: Cancelled replacement must keep File B displayed in Result Review');
});

// ---------------------------------------------------------------------------
// TEST 8 — ASYNCHRONOUS PREVIEW RACE CONDITIONS
// ---------------------------------------------------------------------------
test('TEST 8 — ASYNCHRONOUS PREVIEW RACE CONDITIONS: monotonic request sequencing discards stale preview responses', async () => {
  const { doc, mod, blobs } = await createSidePanelHarness();

  const fileOld = makeJpegFile('old.jpg', 1024, 572, 'OLD_PREVIEW');
  const fileNew = makeJpegFile('new.jpg', 1024, 572, 'NEW_PREVIEW');

  // Store both blobs in blob store
  await blobs.put({
    key: 'blob_old',
    bytes: fileOld.u8,
    size: fileOld.size,
    mime: 'image/jpeg',
    sha256: fileOld.sha256
  });
  await blobs.put({
    key: 'blob_new',
    bytes: fileNew.u8,
    size: fileNew.size,
    mime: 'image/jpeg',
    sha256: fileNew.sha256
  });

  const previewImg = doc.querySelector('#result-preview-image');

  // Call loadPreviewImage with old blob key, then immediately with new blob key
  const pOld = mod.loadPreviewImage('blob_old', fileOld.sha256);
  const pNew = mod.loadPreviewImage('blob_new', fileNew.sha256);

  await Promise.all([pOld, pNew]);

  // Preview must show the new image, not overwritten by old
  assert(previewImg.src.includes(Buffer.from(fileNew.u8).toString('base64')), 'Preview must display newest image');
});

// ---------------------------------------------------------------------------
// TEST 9 — EXPIRED LEASE AUTO-RENEWAL DURING CANDIDATE REPLACEMENT
// ---------------------------------------------------------------------------
test('TEST 9 — EXPIRED LEASE AUTO-RENEWAL: replacement succeeds even if existing candidate lease expired', async () => {
  const fileInitial = makeJpegFile('initial.jpg', 1024, 572, 'INITIAL');
  const fileReplacement = makeJpegFile('replacement.jpg', 1024, 572, 'REPLACEMENT');

  const { doc, mod, controller, memStorage } = await createSidePanelHarness();

  // Ingest initial candidate
  await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileInitial.u8,
    mime: fileInitial.type,
    width: 1024,
    height: 572,
    size: fileInitial.size,
    provenance: 'MANUAL_CLIPBOARD'
  });

  // Expire the lease intentionally in storage
  await memStorage.update((state) => {
    state.jobs['mjob_art4_inline_thermal_dynamics'].lease = {
      device_id: 'dev_chr_local',
      lease_id: 'lease_expired_123',
      lease_acquired_at: new Date(Date.now() - 3600000).toISOString(),
      lease_expires_at: new Date(Date.now() - 60000).toISOString() // 1 minute ago
    };
  });

  globalThis.confirm = () => true;

  mockClipboardWithFile(fileReplacement);
  await mod.handlePasteImage();

  // Ingestion should succeed due to allowPendingCandidate: true in lease auto-renewal
  const finalState = await memStorage.readState();
  const finalJob = finalState.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(finalJob.sha256, fileReplacement.sha256, 'Candidate replacement must succeed with renewed lease');
});

// ---------------------------------------------------------------------------
// TEST 10 — COMPLETED ASSETS IMMUTABILITY
// ---------------------------------------------------------------------------
test('TEST 10 — COMPLETED ASSETS IMMUTABILITY: jobs with status COMPLETE cannot be replaced (fail-closed)', async () => {
  const fileA = makeJpegFile('complete_image.jpg', 1024, 572, 'FINAL_APPROVED_IMAGE');
  const fileB = makeJpegFile('attempted_replacement.jpg', 1024, 572, 'MALICIOUS_OVERWRITE');

  const { doc, mod, controller, memStorage } = await createSidePanelHarness();

  // Ingest initial candidate and mark job COMPLETE
  await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fileA.u8,
    mime: fileA.type,
    width: 1024,
    height: 572,
    size: fileA.size,
    provenance: 'MANUAL_CLIPBOARD'
  });

  await memStorage.update((state) => {
    const job = state.jobs['mjob_art4_inline_thermal_dynamics'];
    job.status = 'COMPLETE';
    job.local_state = 'JOB_COMPLETE';
  });

  globalThis.confirm = () => true;

  mockClipboardWithFile(fileB);
  await mod.handlePasteImage();

  // Status must show error or refusal
  const finalState = await memStorage.readState();
  const finalJob = finalState.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(finalJob.sha256, fileA.sha256, 'Complete job must maintain original approved SHA');
  assert.equal(finalJob.status, 'COMPLETE', 'Job status must remain COMPLETE');
});

// ---------------------------------------------------------------------------
// TEST 11 — PASTE IMAGE REGRESSION
// ---------------------------------------------------------------------------
test('TEST 11 — PASTE IMAGE REGRESSION: handlePasteImage successfully processes clipboard image and refreshes review', async () => {
  const pasteFile = makeJpegFile('pasted_image.jpg', 1024, 572, 'PASTED_FROM_CLIPBOARD');

  const { doc, mod, memStorage } = await createSidePanelHarness();

  mockClipboardWithFile(pasteFile);
  globalThis.confirm = () => true;

  await mod.handlePasteImage();

  const finalState = await memStorage.readState();
  const finalJob = finalState.jobs['mjob_art4_inline_thermal_dynamics'];
  assert.equal(finalJob.sha256, pasteFile.sha256, 'Pasted image SHA must be stored on job');
  assert.equal(finalJob.provenance, 'MANUAL_CLIPBOARD', 'Provenance must be MANUAL_CLIPBOARD');
  assert.equal(doc.querySelector('#result-dimensions').textContent, '1024 × 572');
});
