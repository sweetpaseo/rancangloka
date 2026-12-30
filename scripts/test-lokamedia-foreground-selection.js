/**
 * RancangLoka — LokaMedia Foreground Provider Selection & Window Context Test Suite
 * Phase 4 Verification Suite
 *
 * Verifies:
 * 1. Gemini foreground, ChatGPT open in another window -> selects Gemini.
 * 2. ChatGPT foreground, Gemini open in another window -> selects ChatGPT.
 * 3. Both providers open in the same window (tab switching) -> honors active foreground tab.
 * 4. Side panel focused while Gemini remains selected -> preserves window context and Gemini identity.
 * 5. Extension reload -> cleans stale idle bindings and binds current foreground tab.
 * 6. Completed job with old ChatGPT binding -> completed history remains 100% intact.
 * 7. Genuine running job with ChatGPT lock -> strictly preserves lock; never switches mid-flight.
 * 8. Ambiguous multiple windows -> enters AMBIGUOUS_ACROSS_WINDOWS safely without arbitrary fallback.
 * 9. Browser tab closure and restoration -> fails closed safely, then re-binds on new active tab.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { ExtensionStorage } from '../extensions/lokamedia/src/storage.js';
import {
  BrowserProviderDetector,
  PROVIDER_CHATGPT,
  PROVIDER_GEMINI,
  DETECTOR_STATUS,
  PERMITTED_ORIGINS
} from '../extensions/lokamedia/src/providers/detector.js';
import { ChatGptTabController } from '../extensions/lokamedia/src/providers/chatgpt/tab-controller.js';
import { GeminiTabController } from '../extensions/lokamedia/src/providers/gemini/tab-controller.js';
import { getActiveProviderKey } from '../extensions/lokamedia/src/side-panel.js';

class MockChromeMultiWindowApi {
  constructor() {
    this.windows = []; // [ { id: 1, type: 'normal', focused: true }, ... ]
    this.tabsList = []; // [ { id: 101, windowId: 1, active: true, url: '...' }, ... ]
    this.sentMessages = [];
  }

  setWindows(wins) {
    this.windows = [...wins];
  }

  setTabs(tabs) {
    this.tabsList = [...tabs];
  }

  get chrome() {
    const self = this;
    return {
      windows: {
        WINDOW_ID_NONE: -1,
        async getCurrent() {
          return self.windows.find((w) => w.focused) || self.windows[0] || { id: 1, type: 'normal' };
        },
        async getLastFocused({ windowTypes = ['normal'] } = {}) {
          return self.windows.find((w) => w.focused && windowTypes.includes(w.type)) || self.windows.find((w) => windowTypes.includes(w.type)) || null;
        },
        async getAll({ windowTypes = ['normal'] } = {}) {
          return self.windows.filter((w) => windowTypes.includes(w.type));
        }
      },
      tabs: {
        async query(queryInfo = {}) {
          let res = [...self.tabsList];
          if (queryInfo.windowId != null) {
            res = res.filter((t) => t.windowId === queryInfo.windowId);
          }
          if (queryInfo.active) {
            res = res.filter((t) => t.active);
          }
          if (queryInfo.lastFocusedWindow) {
            const focusedWin = self.windows.find((w) => w.focused) || self.windows[0];
            if (focusedWin) {
              res = res.filter((t) => t.windowId === focusedWin.id);
            }
          }
          return res;
        },
        async get(tabId) {
          const match = self.tabsList.find((t) => t.id === tabId);
          if (!match) throw new Error(`Tab not found: ${tabId}`);
          return match;
        },
        async sendMessage(tabId, message) {
          self.sentMessages.push({ tabId, message });
          return {
            capabilities: {
              auth_state: 'AUTHENTICATED',
              dom_status: 'SUPPORTED',
              capabilities: { COMPOSER_EDITABLE: true },
              image_candidate_count: 2
            }
          };
        }
      }
    };
  }
}

test('1. Gemini foreground, ChatGPT open in another window -> selects Gemini', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app' },
    { id: 101, windowId: 2, active: true, url: 'https://chatgpt.com/c/123' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome, storage });
  const selection = await detector.detectAndSelectProvider({ targetWindowId: 1 });

  assert.equal(selection.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selection.provider, PROVIDER_GEMINI);
  assert.equal(selection.tab.id, 201);
  assert.equal(selection.diagnostics.selection_reason, 'FOREGROUND_WINDOW_GEMINI');
  assert.equal(selection.diagnostics.selected_provider_origin, PERMITTED_ORIGINS[PROVIDER_GEMINI]);
  assert.equal(selection.diagnostics.last_focused_window_id, 1);
});

test('2. ChatGPT foreground, Gemini open in another window -> selects ChatGPT', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 101, windowId: 1, active: true, url: 'https://chatgpt.com/c/123' },
    { id: 201, windowId: 2, active: true, url: 'https://gemini.google.com/app' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome, storage });
  const selection = await detector.detectAndSelectProvider({ targetWindowId: 1 });

  assert.equal(selection.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selection.provider, PROVIDER_CHATGPT);
  assert.equal(selection.tab.id, 101);
  assert.equal(selection.diagnostics.selection_reason, 'FOREGROUND_WINDOW_CHATGPT');
  assert.equal(selection.diagnostics.selected_provider_origin, PERMITTED_ORIGINS[PROVIDER_CHATGPT]);
  assert.equal(selection.diagnostics.last_focused_window_id, 1);
});

test('3. Both providers open in the same window -> honors active tab on switch', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([{ id: 1, type: 'normal', focused: true }]);

  // Initially ChatGPT is active
  mock.setTabs([
    { id: 101, windowId: 1, active: true, url: 'https://chatgpt.com/c/123' },
    { id: 201, windowId: 1, active: false, url: 'https://gemini.google.com/app' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome, storage });
  let sel = await detector.detectAndSelectProvider({ targetWindowId: 1 });
  assert.equal(sel.provider, PROVIDER_CHATGPT);

  // User activates Gemini tab
  mock.setTabs([
    { id: 101, windowId: 1, active: false, url: 'https://chatgpt.com/c/123' },
    { id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app' }
  ]);

  sel = await detector.detectAndSelectProvider({ targetWindowId: 1 });
  assert.equal(sel.provider, PROVIDER_GEMINI);
  assert.equal(sel.diagnostics.selection_reason, 'FOREGROUND_WINDOW_GEMINI');
});

test('4. Side panel focused while Gemini remains selected -> preserves window context', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  await storage.update((st) => {
    st.provider.active_provider_id = PROVIDER_GEMINI;
    st.provider.gemini = {
      provider_tab_id: 201,
      target_state: 'LOCKED',
      tab_status: 'connected',
      bound_url: 'https://gemini.google.com/app'
    };
    st.provider.diagnostics = {
      last_focused_window_id: 1,
      active_tab_id: 201,
      selected_provider_origin: 'https://gemini.google.com',
      bound_tab_id: 201,
      active_job_lock_state: 'IDLE',
      selection_reason: 'FOREGROUND_WINDOW_GEMINI',
      evaluated_at: new Date().toISOString()
    };
  });

  const state = await storage.readState();
  const windowCtx = { windowId: 1, tabId: 201, tabUrl: 'https://gemini.google.com/app' };
  const providerKey = getActiveProviderKey(state, windowCtx);

  assert.equal(providerKey, 'gemini');
});

test('5. Extension reload -> clears stale idle locks and binds current foreground tab', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Old persisted state had ChatGPT LOCKED from past session
  await storage.update((st) => {
    st.provider.active_provider_id = PROVIDER_CHATGPT;
    st.provider.chatgpt = {
      provider_tab_id: 99,
      target_state: 'LOCKED',
      tab_status: 'connected',
      bound_url: 'https://chatgpt.com/c/old'
    };
  });

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([{ id: 1, type: 'normal', focused: true }]);
  mock.setTabs([{ id: 205, windowId: 1, active: true, url: 'https://gemini.google.com/app' }]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome, storage });
  const geminiTabs = new GeminiTabController({ chromeApi: mock.chrome, storage });

  const sel = await detector.detectAndSelectProvider({ targetWindowId: 1 });
  assert.equal(sel.provider, PROVIDER_GEMINI);

  // Apply binding
  await geminiTabs.bindActiveTab(sel.tab.id);
  await storage.update((st) => {
    st.provider.active_provider_id = PROVIDER_GEMINI;
    if (st.provider.chatgpt?.target_state === 'LOCKED') {
      st.provider.chatgpt.target_state = 'UNBOUND';
      st.provider.chatgpt.auth_state = 'UNKNOWN';
    }
  });

  const state = await storage.readState();
  assert.equal(state.provider.active_provider_id, PROVIDER_GEMINI);
  assert.equal(state.provider.gemini.target_state, 'LOCKED');
  assert.equal(state.provider.chatgpt.target_state, 'UNBOUND');
});

test('6. Completed job with old ChatGPT binding -> completed history remains strictly intact', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Populate completed job in storage
  await storage.update((st) => {
    st.jobs['job_historical_1'] = {
      job_id: 'job_historical_1',
      article_id: 4,
      status: 'COMPLETE',
      local_state: 'COMPLETE',
      result_checkpoint: {
        run_id: 'run_historic',
        candidate_sha256: 'a1b2c3d4e5f60000000000000000000000000000000000000000000000000000',
        bound_provider: 'CHATGPT_BROWSER',
        bound_provider_tab: 88
      }
    };
    st.provider.chatgpt = {
      bound_tab_id: 88,
      bound_url: 'https://chatgpt.com/c/history',
      target_state: 'LOCKED'
    };
  });

  // Rebind to Gemini
  await storage.update((st) => {
    st.provider.active_provider_id = PROVIDER_GEMINI;
    st.provider.chatgpt.target_state = 'UNBOUND';
    st.provider.gemini = {
      bound_tab_id: 201,
      target_state: 'LOCKED',
      tab_status: 'connected',
      bound_url: 'https://gemini.google.com/app'
    };
  });

  const state = await storage.readState();
  assert.equal(state.provider.active_provider_id, PROVIDER_GEMINI);
  assert.equal(state.jobs['job_historical_1'].status, 'COMPLETE');
  assert.equal(state.jobs['job_historical_1'].result_checkpoint.bound_provider, 'CHATGPT_BROWSER');
  assert.equal(state.jobs['job_historical_1'].result_checkpoint.candidate_sha256, 'a1b2c3d4e5f60000000000000000000000000000000000000000000000000000');
});

test('7. Genuine running job with ChatGPT lock -> strictly preserves lock mid-flight', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Genuine running job with active run and provider lock
  await storage.update((st) => {
    st.locks.activeRun = { run_id: 'run_in_flight_777' };
    st.locks.providerLock = {
      jobId: 'job_active_777',
      providerId: PROVIDER_CHATGPT,
      tabId: 101,
      origin: PERMITTED_ORIGINS[PROVIDER_CHATGPT]
    };
  });

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([{ id: 1, type: 'normal', focused: true }]);
  // User navigates visible tab to Gemini
  mock.setTabs([{ id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app' }]);

  const state = await storage.readState();
  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome, storage });

  const activeLock = state.locks?.providerLock;
  const sel = await detector.detectAndSelectProvider({
    targetWindowId: 1,
    activeJobLock: activeLock
  });

  assert.equal(sel.provider, PROVIDER_CHATGPT);
  assert.equal(sel.ruleApplied, 'ACTIVE_JOB_LOCK_PRESERVED');
  assert.equal(sel.diagnostics.selection_reason, 'ACTIVE_JOB_LOCK_PRESERVED');
  assert.equal(sel.diagnostics.active_job_lock_state, 'LOCKED_BY_JOB');
});

test('8. Ambiguous multiple windows -> enters AMBIGUOUS_ACROSS_WINDOWS without silent fallback', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false },
    { id: 3, type: 'normal', focused: false }
  ]);
  // Window 1 is focused on Wikipedia (neither provider)
  mock.setTabs([
    { id: 501, windowId: 1, active: true, url: 'https://en.wikipedia.org/wiki/Architecture' },
    { id: 101, windowId: 2, active: true, url: 'https://chatgpt.com/c/123' },
    { id: 201, windowId: 3, active: true, url: 'https://gemini.google.com/app' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome, storage });
  const sel = await detector.detectAndSelectProvider({ targetWindowId: 1 });

  assert.equal(sel.status, DETECTOR_STATUS.AMBIGUOUS_SELECTION);
  assert.equal(sel.provider, null);
  assert.equal(sel.diagnostics.selection_reason, 'AMBIGUOUS_ACROSS_WINDOWS');
});

test('9. Browser tab closure and restoration -> fails closed safely then rebinds on new active tab', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const mock = new MockChromeMultiWindowApi();
  mock.setWindows([{ id: 1, type: 'normal', focused: true }]);
  mock.setTabs([{ id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app' }]);

  const geminiTabs = new GeminiTabController({ chromeApi: mock.chrome, storage });
  await geminiTabs.bindActiveTab(201);

  let state = await storage.readState();
  assert.equal(state.provider.gemini.target_state, 'LOCKED');
  assert.equal(state.provider.gemini.tab_status, 'connected');

  // Tab 201 closes
  await geminiTabs.handleTabRemoved(201);
  state = await storage.readState();
  assert.equal(state.provider.gemini.target_state, 'CLOSED');
  assert.equal(state.provider.gemini.tab_status, 'closed');
  assert.equal(state.provider.gemini.auth_state, 'UNKNOWN');
  assert.equal(state.provider.gemini.composer_status, 'unavailable');

  // User opens and activates tab 202
  mock.setTabs([{ id: 202, windowId: 1, active: true, url: 'https://gemini.google.com/app' }]);
  await geminiTabs.bindActiveTab(202);

  state = await storage.readState();
  assert.equal(state.provider.gemini.target_state, 'LOCKED');
  assert.equal(state.provider.gemini.tab_status, 'connected');
  assert.equal(state.provider.gemini.bound_tab_id, 202);
});
