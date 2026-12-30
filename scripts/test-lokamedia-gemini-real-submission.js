/**
 * RANCANGLOKA — LOKAMEDIA GEMINI REAL SUBMISSION & IMAGE DETECTION TEST SUITE
 * 
 * Verifies Phase 6 Requirements:
 * 1. Hollow stub behavior is eliminated.
 * 2. Prompt inserted and verified.
 * 3. Composer not found.
 * 4. Ambiguous composer selectors.
 * 5. Missing or disabled send control.
 * 6. Verified successful user-message submission.
 * 7. Uncertain submission result with duplicate protection.
 * 8. No premature IMAGE_DETECTED.
 * 9. Historical images excluded.
 * 10. New image detected with real fingerprint.
 * 11. Text-only provider response.
 * 12. Expired lease and foreign lease protections.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import real modules
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';
import { GeminiProviderAdapter } from '../extensions/lokamedia/src/providers/gemini/adapter.js';
import { detectGeminiCapabilities, isExcludedImage } from '../extensions/lokamedia/src/providers/gemini/capability-detector.js';
import { GEMINI_SELECTORS } from '../extensions/lokamedia/src/providers/gemini/selectors.js';

// Load and evaluate content-script.js in a controlled sandbox to access its internal handlers
const contentScriptSource = fs.readFileSync(
  path.resolve(__dirname, '../extensions/lokamedia/src/providers/gemini/content-script.js'),
  'utf-8'
);

function createMockElement(tag, { id = '', className = '', attrs = {}, textContent = '', children = [] } = {}) {
  const listeners = {};
  const element = {
    tagName: tag.toUpperCase(),
    id,
    className,
    textContent,
    innerText: textContent,
    value: textContent,
    disabled: Boolean(attrs.disabled),
    naturalWidth: attrs.naturalWidth ?? (attrs.width ? Number(attrs.width) : 0),
    naturalHeight: attrs.naturalHeight ?? (attrs.height ? Number(attrs.height) : 0),
    width: attrs.width ? Number(attrs.width) : 0,
    height: attrs.height ? Number(attrs.height) : 0,
    src: attrs.src || '',
    currentSrc: attrs.src || '',
    attributes: { ...attrs },
    style: { display: '', visibility: '', opacity: '1' },
    children: [...children],
    parentElement: null,
    isContentEditable: attrs.contenteditable === 'true' || attrs.contenteditable === '',
    getAttribute(name) {
      if (name === 'class') return this.className;
      if (name === 'id') return this.id;
      if (name === 'disabled' && this.disabled) return '';
      return this.attributes[name] ?? null;
    },
    setAttribute(name, val) {
      this.attributes[name] = String(val);
      if (name === 'class') this.className = String(val);
      if (name === 'disabled') this.disabled = Boolean(val);
    },
    hasAttribute(name) {
      return name in this.attributes;
    },
    removeAttribute(name) {
      delete this.attributes[name];
      if (name === 'disabled') this.disabled = false;
    },
    matches(sel) {
      if (!sel) return false;
      const parts = sel.trim().split(/\s+/);
      const targetPart = parts[parts.length - 1];

      const matchSingle = (node, s) => {
        const tagPart = s.split(/[.\[#]/)[0].toUpperCase();
        if (tagPart && tagPart !== '*' && node.tagName !== tagPart) return false;
        const idMatch = s.match(/#([a-zA-Z0-9_-]+)/);
        if (idMatch && node.id !== idMatch[1]) return false;
        const classMatches = Array.from(s.matchAll(/\.([a-zA-Z0-9_-]+)/g));
        for (const cm of classMatches) {
          if (!node.className || !node.className.split(' ').includes(cm[1])) return false;
        }
        const attrMatches = Array.from(s.matchAll(/\[([a-zA-Z0-9_-]+)([*~^$]?=)?["']?([^"'\]]+)?["']?\]/g));
        for (const am of attrMatches) {
          const attrName = am[1];
          const op = am[2];
          const expectedVal = am[3];
          const actualVal = node.getAttribute ? node.getAttribute(attrName) : (node.attributes ? node.attributes[attrName] : null);
          if (actualVal === null || actualVal === undefined) return false;
          if (op === '=' && String(actualVal).toLowerCase() !== String(expectedVal).toLowerCase()) return false;
          if (op === '*=' && !String(actualVal).toLowerCase().includes(String(expectedVal).toLowerCase())) return false;
        }
        return true;
      };

      if (!matchSingle(this, targetPart)) return false;
      if (parts.length === 1) return true;

      // Ancestor check for multi-part selector
      let ancestor = this.parentElement;
      for (let i = parts.length - 2; i >= 0; i--) {
        const ancestorSel = parts[i];
        let found = false;
        while (ancestor) {
          if (matchSingle(ancestor, ancestorSel)) {
            found = true;
            ancestor = ancestor.parentElement;
            break;
          }
          ancestor = ancestor.parentElement;
        }
        if (!found) return false;
      }
      return true;
    },
    closest(sel) {
      let cur = this;
      while (cur) {
        if (cur.matches?.(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    querySelector(sel) {
      const all = this.querySelectorAll(sel);
      return all.length > 0 ? all[0] : null;
    },
    querySelectorAll(sel) {
      const results = [];
      const traverse = (node) => {
        for (const ch of node.children) {
          if (ch.matches(sel)) results.push(ch);
          traverse(ch);
        }
      };
      traverse(this);
      return results;
    },
    addEventListener(evt, fn) {
      listeners[evt] ??= [];
      listeners[evt].push(fn);
    },
    dispatchEvent(event) {
      const fns = listeners[event.type || event] || [];
      for (const fn of fns) fn(event);
      return true;
    },
    focus() {},
    click() {
      this.dispatchEvent({ type: 'click', target: this });
    }
  };
  for (const ch of children) {
    ch.parentElement = element;
  }
  return element;
}

function createMockGeminiDOM({
  composerType = 'contenteditable',
  composerText = '',
  sendDisabled = false,
  userTurns = 0,
  images = [],
  stopGenerating = false,
  responseText = ''
} = {}) {
  const root = createMockElement('div', { id: 'root' });
  const surface = createMockElement('main', { className: 'conversation-container' });

  // Add historical/existing user turns
  for (let i = 0; i < userTurns; i++) {
    const userQ = createMockElement('user-query', {
      className: 'user-query',
      textContent: `Historical user question #${i + 1}`
    });
    surface.children.push(userQ);
    userQ.parentElement = surface;
  }

  // Add model responses and images
  if (responseText || images.length > 0) {
    const modelResp = createMockElement('model-response', {
      className: 'model-response',
      attrs: { 'data-message-id': 'resp_turn_1' },
      textContent: responseText
    });
    for (const imgSpec of images) {
      const img = createMockElement('img', {
        attrs: {
          src: imgSpec.src || 'https://googleusercontent.com/test-img',
          naturalWidth: imgSpec.width ?? 1024,
          naturalHeight: imgSpec.height ?? 1024,
          width: imgSpec.width ?? 1024,
          height: imgSpec.height ?? 1024,
          alt: imgSpec.alt || 'generated visual'
        }
      });
      modelResp.children.push(img);
      img.parentElement = modelResp;
    }
    surface.children.push(modelResp);
    modelResp.parentElement = surface;
  }

  // Composer setup
  let composer;
  if (composerType === 'contenteditable') {
    const richTextarea = createMockElement('rich-textarea');
    composer = createMockElement('div', {
      attrs: { contenteditable: 'true', role: 'textbox' },
      textContent: composerText
    });
    richTextarea.children.push(composer);
    composer.parentElement = richTextarea;
    surface.children.push(richTextarea);
    richTextarea.parentElement = surface;
  } else if (composerType === 'textarea') {
    composer = createMockElement('textarea', {
      attrs: { 'aria-label': 'Enter a prompt' },
      textContent: composerText
    });
    surface.children.push(composer);
    composer.parentElement = surface;
  } else if (composerType === 'disabled') {
    composer = createMockElement('textarea', {
      attrs: { disabled: true },
      textContent: composerText
    });
    surface.children.push(composer);
    composer.parentElement = surface;
  }

  // Send control
  const sendBtn = createMockElement('button', {
    attrs: {
      'aria-label': 'Send message',
      'data-test-id': 'send-button',
      disabled: sendDisabled
    }
  });

  // Wire up post-click behavior: clicking send simulates either immediate turn or clearing composer
  sendBtn.addEventListener('click', () => {
    if (!sendBtn.disabled) {
      if (composer) {
        composer.textContent = '';
        composer.innerText = '';
        composer.value = '';
      }
      // Add user turn
      const newTurn = createMockElement('user-query', {
        className: 'user-query',
        textContent: composerText
      });
      surface.children.push(newTurn);
      newTurn.parentElement = surface;
    }
  });

  surface.children.push(sendBtn);
  sendBtn.parentElement = surface;

  // Stop control if requested
  if (stopGenerating) {
    const stopBtn = createMockElement('button', {
      attrs: { 'aria-label': 'Stop generating' },
      className: 'stop-button'
    });
    surface.children.push(stopBtn);
    stopBtn.parentElement = surface;
  }

  root.children.push(surface);
  surface.parentElement = root;

  return { root, surface, composer, sendBtn };
}

// Instantiate content script provider in an isolated global environment
function getGeminiContentScriptProvider() {
  const sandboxGlobal = {
    crypto: globalThis.crypto,
    chrome: {
      runtime: {
        sendMessage: () => {},
        onMessage: { addListener: () => {} }
      }
    },
    window: {
      location: { origin: 'https://gemini.google.com' },
      getSelection: () => null
    },
    document: null
  };
  const fn = new Function('globalThis', 'window', 'document', 'chrome', 'crypto', contentScriptSource);
  fn(sandboxGlobal, sandboxGlobal.window, sandboxGlobal.document, sandboxGlobal.chrome, sandboxGlobal.crypto);
  return sandboxGlobal.__lokamediaGeminiProvider;
}

const geminiContentScript = getGeminiContentScriptProvider();

class MemoryStorage {
  constructor(initialState = {}) {
    this.state = {
      config: { enabled: true, serverBaseUrl: 'http://localhost:4321', deviceToken: 'dev-token', deviceId: 'dev_chr_local' },
      status: { connection: 'online', last_error: null, transfers: [] },
      jobs: {},
      locks: { providerLane: null, activeRun: null },
      phase4bSingleRun: null,
      phase4bJobGates: {},
      provider: {
        active_provider_id: 'GEMINI_BROWSER',
        gemini: {
          provider_tab_id: 101,
          target_state: 'LOCKED',
          bound_tab_id: 101,
          bound_url: 'https://gemini.google.com/app',
          tab_status: 'connected',
          auth_state: 'AUTHENTICATED',
          dom_status: 'SUPPORTED',
          composer_status: 'ready'
        }
      },
      auditLog: { events: [], lastAction: 'Idle' },
      ...initialState
    };
  }
  async readState() { return JSON.parse(JSON.stringify(this.state)); }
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
  async armPhase4bSingleRun({ jobId, runId }) {
    const gate = { job_id: jobId, phase4b_single_run_id: runId, submission_consumed: false };
    this.state.phase4bJobGates[jobId] = gate;
    this.state.phase4bSingleRun = gate;
    return { armed: true, gate };
  }
  async consumePhase4bSubmission({ jobId }) {
    const gate = this.state.phase4bJobGates[jobId] || this.state.phase4bSingleRun;
    if (!gate) return { consumed: false, reason: 'NOT_ARMED' };
    if (gate.submission_consumed) return { consumed: false, reason: 'ALREADY_CONSUMED' };
    gate.submission_consumed = true;
    return { consumed: true, gate };
  }
  async resetPhase4bSingleRun(jobId) {
    if (jobId && this.state.phase4bJobGates[jobId]) {
      delete this.state.phase4bJobGates[jobId];
    }
    this.state.phase4bSingleRun = null;
    return { reset: true };
  }
}

// ============================================================================
// PHASE 6 TESTS
// ============================================================================

test('1. Hollow stub behavior is eliminated', async () => {
  // Empty DOM without composer must fail closed, NOT return instant ok
  const emptyRoot = createMockElement('div');
  const result = await geminiContentScript.controlledSubmit(
    { job_id: 'mjob_art4', prompt: 'Infografis material' },
    emptyRoot
  );
  assert.equal(result.ok, false);
  assert.ok(result.error === 'COMPOSER_UNAVAILABLE' || result.error === 'COMPOSER_NOT_FOUND');
  assert.equal(result.submission_escaped, false);
});

test('2. Prompt inserted and verified', async () => {
  const { root, composer } = createMockGeminiDOM({ composerType: 'contenteditable' });
  const promptText = 'Detail sambungan rangka baja ringan dan nok metal berinsulasi.';

  geminiContentScript.setComposerValue(composer, promptText);
  const isVerified = geminiContentScript.verifyComposerContent(composer, promptText);
  assert.equal(isVerified, true, 'Composer text must be verified via verifyComposerContent');
});

test('3. Composer not found', async () => {
  // Root with send button but zero composer elements
  const root = createMockElement('div');
  const sendBtn = createMockElement('button', { attrs: { 'aria-label': 'Send message' } });
  root.children.push(sendBtn);

  const result = await geminiContentScript.controlledSubmit(
    { job_id: 'mjob_art4', prompt: 'Canonical prompt' },
    root
  );
  assert.equal(result.ok, false);
  assert.equal(result.error, 'COMPOSER_UNAVAILABLE');
  assert.equal(result.stage, 'COMMAND_RECEIVED');
  assert.equal(result.submission_escaped, false);
});

test('4. Ambiguous / disabled composer selectors', async () => {
  const { root } = createMockGeminiDOM({ composerType: 'disabled' });
  const result = await geminiContentScript.controlledSubmit(
    { job_id: 'mjob_art4', prompt: 'Canonical prompt' },
    root
  );
  assert.equal(result.ok, false);
  assert.equal(result.error, 'COMPOSER_UNAVAILABLE');
  assert.equal(result.submission_escaped, false);
});

test('5. Missing or disabled send control', async () => {
  const { root } = createMockGeminiDOM({ composerType: 'contenteditable', sendDisabled: true });
  const result = await geminiContentScript.controlledSubmit(
    { job_id: 'mjob_art4', prompt: 'Canonical prompt' },
    root
  );
  assert.equal(result.ok, false);
  assert.equal(result.error, 'SEND_CONTROL_DISABLED');
  assert.equal(result.stage, 'PROMPT_INSERTED');
  assert.equal(result.submission_escaped, false);
});

test('6. Verified successful user-message submission', async () => {
  const { root } = createMockGeminiDOM({ composerType: 'contenteditable', sendDisabled: false });
  const result = await geminiContentScript.controlledSubmit(
    { job_id: 'mjob_art4', prompt: 'Perbandingan atap metal vs genteng beton', prompt_hash: 'hash_123' },
    root
  );
  assert.equal(result.ok, true);
  assert.equal(result.stage, 'SUBMISSION_CONFIRMED');
  assert.equal(result.submission_stage, 'SUBMISSION_CONFIRMED');
  assert.ok(result.submitted_at);
  assert.equal(result.provider_id, 'GEMINI_BROWSER');
});

test('7. Uncertain submission result with duplicate protection', async () => {
  // Simulate send control being clicked, composer cleared, but confirmation loop fails to find a user turn
  const { root, sendBtn, composer } = createMockGeminiDOM({ composerType: 'contenteditable' });
  
  // Custom click handler that clears composer but does NOT add a turn (uncertain state)
  sendBtn.addEventListener('click', () => {
    composer.textContent = '';
    composer.innerText = '';
    composer.value = '';
  });

  const storage = new MemoryStorage({
    jobs: {
      mjob_art4: {
        job_id: 'mjob_art4',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        prompt: 'Infografis komparasi atap'
      }
    }
  });

  const mockProvider = {
    async prepare() { return { ok: true }; },
    async generate() {
      const err = new Error('SUBMISSION_UNCERTAIN');
      err.code = 'SUBMISSION_UNCERTAIN';
      err.submission_escaped = true;
      throw err;
    }
  };

  const ctrl = new LokaMediaController({ storage, provider: mockProvider });
  const sendRes = await ctrl.sendToProvider({ jobId: 'mjob_art4' });

  assert.equal(sendRes.ok, false);
  assert.equal(sendRes.submission_escaped, true);

  // Storage must transition to NEEDS_ATTENTION and gate must remain CONSUMED (no duplicate retry!)
  const state = await storage.readState();
  assert.equal(state.jobs.mjob_art4.local_state, 'NEEDS_ATTENTION');
  assert.equal(state.phase4bJobGates.mjob_art4.submission_consumed, true);
});

test('8. No premature IMAGE_DETECTED', async () => {
  const storage = new MemoryStorage({
    jobs: {
      mjob_art4: {
        job_id: 'mjob_art4',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: new Date(Date.now() + 600000).toISOString(),
        prompt: 'Infografis material'
      }
    }
  });

  // Provider returns successful submission confirmation WITHOUT an image candidate
  const mockProvider = {
    async prepare() { return { ok: true }; },
    async generate() {
      return {
        ok: true,
        submission_stage: 'SUBMISSION_CONFIRMED',
        stage: 'SUBMISSION_CONFIRMED',
        job_id: 'mjob_art4',
        submitted_at: new Date().toISOString(),
        baseline_image_count: 0
      };
    }
  };

  const ctrl = new LokaMediaController({ storage, provider: mockProvider });
  const sendRes = await ctrl.sendToProvider({ jobId: 'mjob_art4' });

  assert.equal(sendRes.ok, true);
  assert.equal(sendRes.status, 'GENERATING');

  const state = await storage.readState();
  // State MUST be GENERATING, NOT IMAGE_DETECTED!
  assert.equal(state.jobs.mjob_art4.local_state, 'GENERATING');
  assert.equal(state.jobs.mjob_art4.result_checkpoint, undefined);
});

test('9. Historical images excluded', async () => {
  // Pre-populate DOM with an existing image before submit
  const historicalImg = { src: 'https://googleusercontent.com/historical-pic', width: 800, height: 600 };
  const { root } = createMockGeminiDOM({ composerType: 'contenteditable', images: [historicalImg] });

  // Submit prompt: baseline captures this historical image
  const submitRes = await geminiContentScript.controlledSubmit(
    { job_id: 'mjob_art4', prompt: 'Prompt test' },
    root
  );
  assert.equal(submitRes.ok, true);
  assert.equal(submitRes.baseline_image_count, 1);

  // Calling observeGeneration immediately after submit with no new images must return GENERATING
  const observeRes = await geminiContentScript.observeGeneration({ job_id: 'mjob_art4' }, root);
  assert.equal(observeRes.ok, true);
  assert.equal(observeRes.status, 'GENERATING');
  assert.equal(observeRes.source_fingerprint, undefined);
});

test('10. New image detected with real fingerprint', async () => {
  const { root, surface } = createMockGeminiDOM({ composerType: 'contenteditable' });

  // Submit prompt
  await geminiContentScript.controlledSubmit({ job_id: 'mjob_art4', prompt: 'Prompt test' }, root);

  // Simulate Gemini rendering a newly generated image into a model-response container
  const newResp = createMockElement('model-response', {
    attrs: { 'data-message-id': 'new_assistant_turn' },
    className: 'model-response'
  });
  const newImg = createMockElement('img', {
    attrs: {
      src: 'https://googleusercontent.com/newly-generated-image',
      naturalWidth: 1024,
      naturalHeight: 1024,
      width: 1024,
      height: 1024,
      alt: 'Generated Architectural Rendering'
    }
  });
  newResp.children.push(newImg);
  newImg.parentElement = newResp;
  surface.children.push(newResp);
  newResp.parentElement = surface;

  // Observe generation
  const observeRes = await geminiContentScript.observeGeneration({ job_id: 'mjob_art4' }, root);
  assert.equal(observeRes.ok, true);
  assert.equal(observeRes.status, 'IMAGE_DETECTED');
  assert.ok(observeRes.source_fingerprint?.startsWith('img_gemini_'));
  assert.ok(observeRes.containerFingerprint);
  assert.equal(observeRes.width, 1024);
  assert.equal(observeRes.height, 1024);

  // Check that controller.checkForImageCandidate records real result_checkpoint
  const storage = new MemoryStorage({
    jobs: {
      mjob_art4: {
        job_id: 'mjob_art4',
        status: 'LEASED',
        local_state: 'GENERATING'
      }
    }
  });
  const mockProvider = {
    async observeGeneration() { return observeRes; }
  };
  const ctrl = new LokaMediaController({ storage, provider: mockProvider });
  const checkRes = await ctrl.checkForImageCandidate('mjob_art4');
  assert.equal(checkRes.status, 'IMAGE_DETECTED');

  const state = await storage.readState();
  assert.equal(state.jobs.mjob_art4.local_state, 'IMAGE_DETECTED');
  assert.equal(state.jobs.mjob_art4.result_checkpoint.source_fingerprint, observeRes.source_fingerprint);
});

test('11. Text-only provider response', async () => {
  const { root, surface } = createMockGeminiDOM({ composerType: 'contenteditable' });
  await geminiContentScript.controlledSubmit({ job_id: 'mjob_art4', prompt: 'Prompt test' }, root);

  // Simulate Gemini finishing with text only (e.g. Flash-Lite text refusal)
  const textResp = createMockElement('model-response', {
    attrs: { 'data-message-id': 'text_only_turn' },
    textContent: 'I cannot generate images with this model version.'
  });
  surface.children.push(textResp);
  textResp.parentElement = surface;

  const observeRes = await geminiContentScript.observeGeneration({ job_id: 'mjob_art4' }, root);
  assert.equal(observeRes.ok, false);
  assert.equal(observeRes.error, 'TEXT_ONLY_RESPONSE_DETECTED');
  assert.equal(observeRes.status, 'TEXT_ONLY');
  assert.ok(observeRes.text_snippet.includes('cannot generate images'));

  // Controller records text-only response failure
  const storage = new MemoryStorage({
    jobs: {
      mjob_art4: { job_id: 'mjob_art4', local_state: 'GENERATING' }
    }
  });
  const mockProvider = {
    async observeGeneration() { return observeRes; }
  };
  const ctrl = new LokaMediaController({ storage, provider: mockProvider });
  await ctrl.checkForImageCandidate('mjob_art4');

  const state = await storage.readState();
  assert.equal(state.jobs.mjob_art4.last_error, 'TEXT_ONLY_RESPONSE_DETECTED');
  assert.equal(state.jobs.mjob_art4.needs_attention, true);
});

test('12. Expired lease and foreign lease protections', async () => {
  const expiredDate = new Date(Date.now() - 3600000).toISOString();
  const validFutureDate = new Date(Date.now() + 600000).toISOString();

  // Expired lease
  const storageExpired = new MemoryStorage({
    jobs: {
      mjob_art4: {
        job_id: 'mjob_art4',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_chr_local',
        lease_expires_at: expiredDate
      }
    }
  });
  const ctrlExpired = new LokaMediaController({ storage: storageExpired, provider: {} });
  const resExpired = await ctrlExpired.sendToProvider({ jobId: 'mjob_art4' });
  assert.equal(resExpired.ok, false);
  assert.equal(resExpired.error, 'JOB_LEASE_EXPIRED');

  // Foreign lease owner
  const storageForeign = new MemoryStorage({
    jobs: {
      mjob_art4: {
        job_id: 'mjob_art4',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'other_device_999',
        lease_expires_at: validFutureDate
      }
    }
  });
  const ctrlForeign = new LokaMediaController({ storage: storageForeign, provider: {} });
  const resForeign = await ctrlForeign.sendToProvider({ jobId: 'mjob_art4' });
  assert.equal(resForeign.ok, false);
  assert.equal(resForeign.error, 'JOB_LEASE_MISMATCH');
});
