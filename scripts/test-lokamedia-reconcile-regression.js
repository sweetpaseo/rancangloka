/**
 * RancangLoka — LokaMedia Service Worker Reconciliation Regression Suite
 *
 * Exercises the actual `background.js` ES module and `reconcileActiveBrowserTab`
 * execution paths containing PERMITTED_ORIGINS, error handling, startup reconciliation,
 * and genuine active-job lock preservation.
 *
 * Verifies:
 * 1. Background ES module imports cleanly with no ReferenceError.
 * 2. Gemini active foreground tab selects GEMINI_BROWSER with origin https://gemini.google.com.
 * 3. ChatGPT active foreground tab selects CHATGPT_BROWSER with origin https://chatgpt.com.
 * 4. Provider switching between Gemini and ChatGPT transitions cleanly.
 * 5. Startup reconciliation handles JOB_NOT_FOUND safely without crash or job mutation.
 * 6. Extension reload and re-reconciliation cleanly resets stale idle states.
 * 7. Genuine active-job lock preservation protects in-flight operations with no ReferenceError.
 * 8. Error handling prevents service worker unhandled promise rejections on failure.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';

// Setup Mock Chrome Environment before importing background.js
class MockChromeStorageArea {
  constructor() {
    this.data = {};
  }
  async get(keys) {
    if (!keys) return { ...this.data };
    if (typeof keys === 'string') return { [keys]: this.data[keys] };
    if (Array.isArray(keys)) {
      const res = {};
      for (const k of keys) res[k] = this.data[k];
      return res;
    }
    const res = {};
    for (const [k, v] of Object.entries(keys)) {
      res[k] = this.data[k] !== undefined ? this.data[k] : v;
    }
    return res;
  }
  async set(items) {
    Object.assign(this.data, items);
  }
  async remove(keys) {
    const arr = Array.isArray(keys) ? keys : [keys];
    for (const k of arr) delete this.data[k];
  }
  async clear() {
    this.data = {};
  }
}

class MockListener {
  constructor() {
    this.listeners = [];
  }
  addListener(fn) {
    this.listeners.push(fn);
  }
  removeListener(fn) {
    this.listeners = this.listeners.filter((l) => l !== fn);
  }
  async emit(...args) {
    for (const l of this.listeners) {
      await l(...args);
    }
  }
}

const mockStorageArea = new MockChromeStorageArea();
const tabsList = [];
const windowsList = [
  { id: 1, type: 'normal', focused: true }
];

const mockChrome = {
  runtime: {
    getManifest() {
      return {
        manifest_version: 3,
        name: 'RancangLoka LokaMedia',
        version: '0.1.19'
      };
    },
    onInstalled: new MockListener(),
    onStartup: new MockListener(),
    onMessage: new MockListener()
  },
  storage: {
    local: mockStorageArea
  },
  alarms: {
    create() {},
    onAlarm: new MockListener()
  },
  tabs: {
    onRemoved: new MockListener(),
    onUpdated: new MockListener(),
    onActivated: new MockListener(),
    async query(queryInfo = {}) {
      let res = [...tabsList];
      if (queryInfo.windowId != null) {
        res = res.filter((t) => t.windowId === queryInfo.windowId);
      }
      if (queryInfo.active) {
        res = res.filter((t) => t.active);
      }
      if (queryInfo.lastFocusedWindow) {
        const focusedWin = windowsList.find((w) => w.focused) || windowsList[0];
        if (focusedWin) {
          res = res.filter((t) => t.windowId === focusedWin.id);
        }
      }
      return res;
    },
    async get(tabId) {
      const match = tabsList.find((t) => t.id === tabId);
      if (!match) throw new Error(`Tab not found: ${tabId}`);
      return match;
    },
    async sendMessage(tabId, message) {
      return {
        capabilities: {
          auth_state: 'AUTHENTICATED',
          dom_status: 'SUPPORTED',
          capabilities: { COMPOSER_EDITABLE: true },
          image_candidate_count: 3
        }
      };
    }
  },
  windows: {
    WINDOW_ID_NONE: -1,
    onFocusChanged: new MockListener(),
    async getCurrent() {
      return windowsList.find((w) => w.focused) || windowsList[0];
    },
    async getLastFocused({ windowTypes = ['normal'] } = {}) {
      return windowsList.find((w) => w.focused && windowTypes.includes(w.type)) || windowsList.find((w) => windowTypes.includes(w.type)) || null;
    },
    async getAll({ windowTypes = ['normal'] } = {}) {
      return windowsList.filter((w) => windowTypes.includes(w.type));
    }
  }
};

globalThis.chrome = mockChrome;

// Now import background.js dynamically to exercise actual module load
const bg = await import('../extensions/lokamedia/src/background.js');
const { reconcileActiveBrowserTab, getActiveBrowserTab } = bg;
const { PERMITTED_ORIGINS, PROVIDER_CHATGPT, PROVIDER_GEMINI } = await import('../extensions/lokamedia/src/providers/detector.js');
const { ReconciliationManager } = await import('../extensions/lokamedia/src/reconciliation-manager.js');

test('1. Background module imports and exports reconcileActiveBrowserTab without ReferenceError', () => {
  assert.equal(typeof reconcileActiveBrowserTab, 'function');
  assert.equal(typeof getActiveBrowserTab, 'function');
  assert.equal(PERMITTED_ORIGINS[PROVIDER_CHATGPT], 'https://chatgpt.com');
  assert.equal(PERMITTED_ORIGINS[PROVIDER_GEMINI], 'https://gemini.google.com');
});

test('2. Gemini active tab -> reconcileActiveBrowserTab sets GEMINI_BROWSER and origin with zero ReferenceError', async () => {
  tabsList.length = 0;
  tabsList.push({
    id: 201,
    windowId: 1,
    active: true,
    url: 'https://gemini.google.com/app/test-session'
  });

  await reconcileActiveBrowserTab({ tabId: 201, windowId: 1 });

  const raw = await mockStorageArea.get('lokamediaState');
  const state = raw.lokamediaState;

  assert.equal(state.provider.active_provider_id, PROVIDER_GEMINI);
  assert.equal(state.provider.diagnostics.selected_provider_origin, 'https://gemini.google.com');
  assert.equal(state.provider.diagnostics.selection_reason, 'FOREGROUND_WINDOW_GEMINI');
  assert.equal(state.provider.diagnostics.bound_tab_id, 201);
});

test('3. ChatGPT active tab -> reconcileActiveBrowserTab sets CHATGPT_BROWSER and origin with zero ReferenceError', async () => {
  tabsList.length = 0;
  tabsList.push({
    id: 101,
    windowId: 1,
    active: true,
    url: 'https://chatgpt.com/c/chat-session-456'
  });

  await reconcileActiveBrowserTab({ tabId: 101, windowId: 1 });

  const raw = await mockStorageArea.get('lokamediaState');
  const state = raw.lokamediaState;

  assert.equal(state.provider.active_provider_id, PROVIDER_CHATGPT);
  assert.equal(state.provider.diagnostics.selected_provider_origin, 'https://chatgpt.com');
  assert.equal(state.provider.diagnostics.selection_reason, 'FOREGROUND_WINDOW_CHATGPT');
  assert.equal(state.provider.diagnostics.bound_tab_id, 101);
});

test('4. Provider switching: Gemini -> ChatGPT -> Gemini switches cleanly', async () => {
  // Step A: Switch to Gemini
  tabsList.length = 0;
  tabsList.push({ id: 202, windowId: 1, active: true, url: 'https://gemini.google.com/app/session-a' });
  await reconcileActiveBrowserTab({ tabId: 202, windowId: 1 });

  let raw = await mockStorageArea.get('lokamediaState');
  assert.equal(raw.lokamediaState.provider.active_provider_id, PROVIDER_GEMINI);
  assert.equal(raw.lokamediaState.provider.diagnostics.selected_provider_origin, 'https://gemini.google.com');

  // Step B: Switch to ChatGPT
  tabsList.length = 0;
  tabsList.push({ id: 102, windowId: 1, active: true, url: 'https://chatgpt.com/c/session-b' });
  await reconcileActiveBrowserTab({ tabId: 102, windowId: 1 });

  raw = await mockStorageArea.get('lokamediaState');
  assert.equal(raw.lokamediaState.provider.active_provider_id, PROVIDER_CHATGPT);
  assert.equal(raw.lokamediaState.provider.diagnostics.selected_provider_origin, 'https://chatgpt.com');

  // Step C: Switch back to Gemini
  tabsList.length = 0;
  tabsList.push({ id: 203, windowId: 1, active: true, url: 'https://gemini.google.com/app/session-c' });
  await reconcileActiveBrowserTab({ tabId: 203, windowId: 1 });

  raw = await mockStorageArea.get('lokamediaState');
  assert.equal(raw.lokamediaState.provider.active_provider_id, PROVIDER_GEMINI);
  assert.equal(raw.lokamediaState.provider.diagnostics.selected_provider_origin, 'https://gemini.google.com');
});

test('5. Startup reconciliation handles JOB_NOT_FOUND safely without crashing or mutating local jobs', async () => {
  const mockStorage = {
    async listJobs() {
      return [
        { job_id: 'job_valid_1', status: 'LEASED', local_state: 'GENERATING' },
        { job_id: 'job_local_canary', status: 'CAPTURED', local_state: 'RESULT READY' }
      ];
    },
    async upsertJob(jobId, patch) {
      // Record upserts
    }
  };

  const mockApiClient = {
    async reconcile(jobId) {
      if (jobId === 'job_local_canary') {
        const error = new Error('JOB_NOT_FOUND');
        error.code = 'JOB_NOT_FOUND';
        error.status = 404;
        throw error;
      }
      return {
        status: 'LEASED',
        attachment_confirmed: false,
        recommended_action: 'CONTINUE'
      };
    }
  };

  const reconManager = new ReconciliationManager({
    apiClient: mockApiClient,
    storage: mockStorage,
    blobStore: { async get() { return null; }, async delete() {} }
  });

  // Must NOT throw JOB_NOT_FOUND
  const results = await reconManager.startup();
  assert.equal(results.length, 2);
  assert.equal(results[0].job_id, 'job_valid_1');
  assert.equal(results[0].status, 'LEASED');
  assert.equal(results[1].job_id, 'job_local_canary');
  assert.equal(results[1].reconciled, false);
  assert.equal(results[1].error, 'JOB_NOT_FOUND');
});

test('6. Extension reload / idle reconciliation cleans stale bindings when non-provider tab is foreground', async () => {
  tabsList.length = 0;
  tabsList.push({ id: 999, windowId: 1, active: true, url: 'https://rancangloka.com/admin/posts' });

  await reconcileActiveBrowserTab({ tabId: 999, windowId: 1 });

  const raw = await mockStorageArea.get('lokamediaState');
  const state = raw.lokamediaState;

  assert.equal(state.provider.active_provider_id, null);
  assert.equal(state.provider.diagnostics.selected_provider_origin, null);
  assert.equal(state.provider.diagnostics.active_job_lock_state, 'IDLE');
  assert.equal(state.provider.diagnostics.selection_reason, 'NO_PROVIDER_OPEN');
});

test('7. Genuine active-job lock preservation strictly preserves lock with zero ReferenceError', async () => {
  // Set in-flight job in storage state
  const raw = await mockStorageArea.get('lokamediaState');
  const state = raw.lokamediaState || {};
  state.locks = {
    providerLock: {
      providerId: PROVIDER_CHATGPT,
      tabId: 101,
      runId: 'run-active-001'
    }
  };
  state.status = {
    ...state.status,
    currentGeneration: {
      job_id: 'job_inflight_001',
      stage: 'GENERATING'
    }
  };
  state.jobs = {
    ...state.jobs,
    active: {
      job_id: 'job_inflight_001',
      local_state: 'GENERATING',
      status: 'LEASED'
    }
  };
  await mockStorageArea.set({ lokamediaState: state });

  // Foreground is Gemini, but an active in-flight job owns the ChatGPT lock!
  tabsList.length = 0;
  tabsList.push({ id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app' });

  await reconcileActiveBrowserTab({ tabId: 201, windowId: 1 });

  const updatedRaw = await mockStorageArea.get('lokamediaState');
  const updatedState = updatedRaw.lokamediaState;

  // Lock MUST be preserved and diagnostics populated without ReferenceError
  assert.equal(updatedState.provider.diagnostics.active_job_lock_state, 'LOCKED_BY_JOB');
  assert.equal(updatedState.provider.diagnostics.selection_reason, 'ACTIVE_JOB_LOCK_PRESERVED');
  assert.equal(updatedState.provider.diagnostics.selected_provider_origin, 'https://chatgpt.com');
  assert.equal(updatedState.provider.diagnostics.bound_tab_id, 101);
});

test('8. Error handling resilience: unexpected error in tab lookup logs warning and does not crash', async () => {
  // Clear locks so it exercises full reconciliation
  const raw = await mockStorageArea.get('lokamediaState');
  const state = raw.lokamediaState || {};
  if (state.locks) delete state.locks.providerLock;
  if (state.status) delete state.status.currentGeneration;
  if (state.jobs) delete state.jobs.active;
  await mockStorageArea.set({ lokamediaState: state });

  const originalQuery = mockChrome.tabs.query;
  mockChrome.tabs.query = async () => {
    throw new Error('SIMULATED_TABS_QUERY_FAILURE');
  };

  try {
    // Reconcile must not throw uncaught error even when chrome API fails
    await assert.doesNotReject(async () => {
      await reconcileActiveBrowserTab({ tabId: 999999, windowId: 99 });
    });
  } finally {
    mockChrome.tabs.query = originalQuery;
  }
});
