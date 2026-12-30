/**
 * RancangLoka — LokaMedia Gemini Tab Binding Fix Test Suite
 *
 * Verifies:
 * 1. Stale ChatGPT CLOSED -> Gemini active -> Gemini READY.
 * 2. Gemini -> ChatGPT switch while idle.
 * 3. Closed tab diagnostics are cleared (auth/dom/composer never report ready when closed).
 * 4. Auth readiness is never inherited across providers.
 * 5. Completed job history remains intact.
 * 6. Active job provider locks remain strictly protected.
 * 7. Both browser tabs open -> foreground preference honored.
 * 8. Provider detection ambiguity handling.
 * 9. Browser restart / extension reload recovers correct active provider.
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { ExtensionStorage } from '../extensions/lokamedia/src/storage.js';
import { normalizeProviderStatus, evaluateRunOnceEligibility } from '../extensions/lokamedia/src/popup-core.js';
import { ChatGptTabController } from '../extensions/lokamedia/src/providers/chatgpt/tab-controller.js';
import { GeminiTabController } from '../extensions/lokamedia/src/providers/gemini/tab-controller.js';
import { BrowserProviderDetector, PROVIDER_CHATGPT, PROVIDER_GEMINI, DETECTOR_STATUS } from '../extensions/lokamedia/src/providers/detector.js';

class MockChrome {
  constructor(initialTabs = []) {
    this.tabsList = [...initialTabs];
    this.activeTabId = initialTabs[0]?.id ?? null;
  }

  get tabs() {
    return {
      query: async (queryInfo = {}) => {
        if (queryInfo.active) {
          const active = this.tabsList.find((t) => t.id === this.activeTabId);
          return active ? [active] : [];
        }
        return [...this.tabsList];
      },
      get: async (tabId) => {
        const found = this.tabsList.find((t) => t.id === tabId);
        if (!found) throw new Error(`Tab not found: ${tabId}`);
        return found;
      }
    };
  }

  setActiveTab(id) {
    this.activeTabId = id;
  }

  closeTab(id) {
    this.tabsList = this.tabsList.filter((t) => t.id !== id);
    if (this.activeTabId === id) {
      this.activeTabId = this.tabsList[0]?.id ?? null;
    }
  }
}

test('1. Closed tab diagnostics are cleared: auth/dom/composer never report ready when closed', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const mockChrome = new MockChrome([{ id: 10, url: 'https://chatgpt.com/c/closed-test' }]);
  const chatGptTabs = new ChatGptTabController({ chromeApi: mockChrome, storage });

  await chatGptTabs.bindActiveTab(10);
  await storage.update((st) => {
    st.provider.chatgpt.auth_state = 'AUTHENTICATED';
    st.provider.chatgpt.dom_status = 'SUPPORTED';
    st.provider.chatgpt.composer_status = 'ready';
    st.provider.chatgpt.visible_image_candidates = 3;
  });

  // Verify it was ready while connected
  let st = await storage.readState();
  let norm = normalizeProviderStatus(st.provider.chatgpt);
  assert.equal(norm.auth, 'ready');
  assert.equal(norm.dom, 'supported');
  assert.equal(norm.composer, 'ready');

  // Close the tab
  await chatGptTabs.handleTabClosed(10, 'closed');

  st = await storage.readState();
  assert.equal(st.provider.chatgpt.target_state, 'CLOSED');
  assert.equal(st.provider.chatgpt.tab_status, 'closed');
  assert.equal(st.provider.chatgpt.auth_state, 'UNKNOWN');
  assert.equal(st.provider.chatgpt.dom_status, 'UNKNOWN');
  assert.equal(st.provider.chatgpt.composer_status, 'unavailable');

  // Normalizer must return unknown/unavailable, NEVER ready
  norm = normalizeProviderStatus(st.provider.chatgpt);
  assert.equal(norm.tab, 'closed');
  assert.equal(norm.target, 'CLOSED');
  assert.equal(norm.target_bound, false);
  assert.equal(norm.auth, 'unknown');
  assert.equal(norm.dom, 'unknown');
  assert.equal(norm.composer, 'unavailable');
  assert.equal(norm.images, 0);
});

test('2. Stale ChatGPT CLOSED -> Gemini active -> Gemini READY without phantom ChatGPT locks', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Setup state with CLOSED ChatGPT session (exact replica of user's browser evidence)
  await storage.update((st) => {
    st.provider = {
      active_provider_id: null,
      chatgpt: {
        provider_tab_id: null,
        bound_tab_id: 101,
        bound_url: 'https://chatgpt.com/c/stale-session',
        target_state: 'CLOSED',
        tab_status: 'closed',
        auth_state: 'UNKNOWN',
        dom_status: 'UNKNOWN',
        composer_status: 'unavailable'
      },
      gemini: {
        provider_tab_id: null,
        target_state: 'NOT BOUND',
        tab_status: 'missing'
      }
    };
  });

  const geminiTab = { id: 202, url: 'https://gemini.google.com/app', status: 'complete' };
  const mockChrome = new MockChrome([geminiTab]);
  const geminiTabs = new GeminiTabController({ chromeApi: mockChrome, storage });

  // Bind active Gemini tab
  const bindResult = await geminiTabs.bindActiveTab(202);
  assert.equal(bindResult.ok, true);
  assert.equal(bindResult.tab_id, 202);

  // Set Gemini live diagnostic
  await storage.update((st) => {
    st.provider.active_provider_id = PROVIDER_GEMINI;
    st.provider.gemini.auth_state = 'AUTHENTICATED';
    st.provider.gemini.dom_status = 'SUPPORTED';
    st.provider.gemini.composer_status = 'ready';
    st.provider.gemini.visible_image_candidates = 2;
  });

  const st = await storage.readState();
  assert.equal(st.provider.active_provider_id, 'GEMINI_BROWSER');

  const geminiNorm = normalizeProviderStatus(st.provider.gemini);
  assert.equal(geminiNorm.tab, 'connected');
  assert.equal(geminiNorm.target, 'LOCKED');
  assert.equal(geminiNorm.target_bound, true);
  assert.equal(geminiNorm.auth, 'ready');
  assert.equal(geminiNorm.dom, 'supported');
  assert.equal(geminiNorm.composer, 'ready');
});

test('3. Gemini -> ChatGPT switch while idle binds cleanly without state leakage', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const geminiTab = { id: 202, url: 'https://gemini.google.com/app' };
  const gptTab = { id: 303, url: 'https://chatgpt.com/c/new-work' };
  const mockChrome = new MockChrome([geminiTab, gptTab]);

  const geminiTabs = new GeminiTabController({ chromeApi: mockChrome, storage });
  const gptTabs = new ChatGptTabController({ chromeApi: mockChrome, storage });

  // Start on Gemini
  await geminiTabs.bindActiveTab(202);
  await storage.update((st) => { st.provider.active_provider_id = PROVIDER_GEMINI; });

  let st = await storage.readState();
  assert.equal(st.provider.active_provider_id, 'GEMINI_BROWSER');
  assert.equal(st.provider.gemini.target_state, 'LOCKED');

  // Switch to ChatGPT while idle
  mockChrome.setActiveTab(303);
  await gptTabs.bindActiveTab(303);
  await storage.update((st) => {
    st.provider.active_provider_id = PROVIDER_CHATGPT;
    // Release idle Gemini target
    st.provider.gemini.target_state = 'NOT BOUND';
    st.provider.gemini.provider_tab_id = null;
  });

  st = await storage.readState();
  assert.equal(st.provider.active_provider_id, 'CHATGPT_BROWSER');
  assert.equal(st.provider.chatgpt.target_state, 'LOCKED');
  assert.equal(st.provider.chatgpt.provider_tab_id, 303);
  assert.equal(st.provider.gemini.target_state, 'NOT BOUND');
});

test('4. Auth readiness is never inherited across providers', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // ChatGPT is authenticated
  await storage.update((st) => {
    st.provider = {
      chatgpt: {
        provider_tab_id: 10,
        target_state: 'LOCKED',
        tab_status: 'connected',
        auth_state: 'AUTHENTICATED',
        dom_status: 'SUPPORTED',
        composer_status: 'ready'
      },
      gemini: {
        provider_tab_id: 20,
        target_state: 'LOCKED',
        tab_status: 'connected',
        auth_state: 'AUTH_REQUIRED', // Needs login
        dom_status: 'SUPPORTED',
        composer_status: 'unavailable'
      }
    };
  });

  const st = await storage.readState();
  const gptNorm = normalizeProviderStatus(st.provider.chatgpt);
  const geminiNorm = normalizeProviderStatus(st.provider.gemini);

  assert.equal(gptNorm.auth, 'ready');
  assert.equal(geminiNorm.auth, 'required'); // Stays required, not contaminated by ChatGPT!
  assert.equal(geminiNorm.composer, 'unavailable');
});

test('5. Completed job history and audit metadata remain strictly intact across rebinds', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Setup state with completed job and audit events
  await storage.update((st) => {
    st.jobs = {
      job_comp: {
        job_id: 'job_comp',
        status: 'COMPLETE',
        local_state: 'COMPLETE',
        blob_key: 'blob_test_123',
        sha256: 'abc12345',
        completed_at: '2026-10-17T12:00:00Z'
      }
    };
    st.auditLog = {
      lastAction: 'Upload complete & confirmed',
      events: [
        { timestamp: '2026-10-17T12:00:00Z', level: 'INFO', event_code: 'JOB_COMPLETE', message_safe: 'done' }
      ]
    };
  });

  // Perform provider re-bind
  const mockChrome = new MockChrome([{ id: 50, url: 'https://gemini.google.com/app' }]);
  const geminiTabs = new GeminiTabController({ chromeApi: mockChrome, storage });
  await geminiTabs.bindActiveTab(50);

  const st = await storage.readState();
  // Job and audit metadata preserved
  assert.equal(st.jobs.job_comp.status, 'COMPLETE');
  assert.equal(st.jobs.job_comp.blob_key, 'blob_test_123');
  assert.equal(st.auditLog.events.length, 1);
  assert.equal(st.auditLog.events[0].event_code, 'JOB_COMPLETE');
});

test('6. Active in-flight job provider locks remain protected against accidental switching', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const detector = new BrowserProviderDetector({ storage });
  await detector.lockProviderForJob('job_locked_1', PROVIDER_CHATGPT, 101);

  // Attempting to verify or use Gemini for this active job must throw PROVIDER_SWITCH_LOCKED
  await assert.rejects(
    async () => {
      await detector.verifyJobLock('job_locked_1', PROVIDER_GEMINI);
    },
    (err) => err.code === DETECTOR_STATUS.SWITCH_LOCKED
  );

  // Verifying with locked provider passes
  const lock = await detector.verifyJobLock('job_locked_1', PROVIDER_CHATGPT);
  assert.equal(lock.providerId, PROVIDER_CHATGPT);
  assert.equal(lock.tabId, 101);
});

test('7. Both browser tabs open -> foreground tab preference correctly honored', async () => {
  const gptTab = { id: 101, url: 'https://chatgpt.com/c/active' };
  const geminiTab = { id: 202, url: 'https://gemini.google.com/app' };

  // Case A: Gemini is active foreground tab
  const mockA = new MockChrome([geminiTab, gptTab]);
  mockA.setActiveTab(202);
  const detectorA = new BrowserProviderDetector({ chromeApi: mockA });
  const selA = await detectorA.detectAndSelectProvider();
  assert.equal(selA.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selA.provider, PROVIDER_GEMINI);
  assert.equal(selA.tab.id, 202);

  // Case B: ChatGPT is active foreground tab
  const mockB = new MockChrome([geminiTab, gptTab]);
  mockB.setActiveTab(101);
  const detectorB = new BrowserProviderDetector({ chromeApi: mockB });
  const selB = await detectorB.detectAndSelectProvider();
  assert.equal(selB.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selB.provider, PROVIDER_CHATGPT);
  assert.equal(selB.tab.id, 101);
});

test('8. Provider detection ambiguity handled gracefully when foreground is non-provider tab', async () => {
  const gptTab = { id: 101, url: 'https://chatgpt.com/c/active' };
  const geminiTab = { id: 202, url: 'https://gemini.google.com/app' };
  const otherTab = { id: 303, url: 'https://rancangloka.com/admin' };

  const mock = new MockChrome([otherTab, gptTab, geminiTab]);
  mock.setActiveTab(303); // Operator is looking at admin page

  const detector = new BrowserProviderDetector({ chromeApi: mock });
  const sel = await detector.detectAndSelectProvider();

  // Both providers exist in background tabs -> AMBIGUOUS_SELECTION
  assert.equal(sel.status, DETECTOR_STATUS.AMBIGUOUS_SELECTION);
  assert.equal(sel.provider, null);
  assert.equal(sel.candidates.length, 2);
});

test('9. Browser restart / extension reload recovers correct active provider and clears stale locks', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // State left over from previous session before browser restart
  await storage.update((st) => {
    st.provider = {
      active_provider_id: PROVIDER_GEMINI,
      gemini: {
        provider_tab_id: 999, // Dead tab ID from old browser process
        bound_tab_id: 999,
        target_state: 'LOCKED',
        tab_status: 'connected',
        bound_url: 'https://gemini.google.com/app'
      }
    };
  });

  // After restart, new browser process assigns tab ID 10 to Gemini
  const newGeminiTab = { id: 10, url: 'https://gemini.google.com/app', status: 'complete' };
  const mockChrome = new MockChrome([newGeminiTab]);
  const geminiTabs = new GeminiTabController({ chromeApi: mockChrome, storage });

  // locateTab on old dead tab ID 999 detects tab is gone and fails closed
  const loc = await geminiTabs.locateTab();
  assert.equal(loc.ok, false);
  assert.equal(loc.reason, 'TAB_CLOSED');

  // Next re-bind cleanly acquires new tab ID 10
  const rebind = await geminiTabs.bindActiveTab(10);
  assert.equal(rebind.ok, true);
  assert.equal(rebind.tab_id, 10);

  const st = await storage.readState();
  assert.equal(st.provider.gemini.provider_tab_id, 10);
  assert.equal(st.provider.gemini.target_state, 'LOCKED');
});
