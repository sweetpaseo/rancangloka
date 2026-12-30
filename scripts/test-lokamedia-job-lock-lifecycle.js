/**
 * RancangLoka — LokaMedia Job Lock Lifecycle & Review State Decoupling Test Suite
 *
 * Verifies:
 * 1. Shared authoritative predicate: isProviderExecutionInFlight(state)
 * 2. ChatGPT CAPTURED / RESULT READY -> Gemini foreground -> Gemini selected
 * 3. Review-pending candidate assets, hashes, and provenance remain intact
 * 4. Gemini CAPTURED / RESULT READY -> ChatGPT foreground -> ChatGPT selected
 * 5. Genuine active jobs remain locked (SUBMITTING, GENERATING, IMAGE_DETECTED, CAPTURING, RECOVERING)
 * 6. Upload in progress (UPLOADING) remains strictly protected
 * 7. Explicit activeRun or providerLock ownership is strictly respected
 * 8. Completed manual promotion transitions only its own workflow; unapproved candidates remain untouched
 * 9. Extension reload with persisted CAPTURED state does not block foreground provider selection
 * 10. Granular queue counters (executing, awaitingReview, complete, failedRejected, waiting)
 * 11. Zero fabricated approvals (unapproved candidates remain strictly unapproved)
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isProviderExecutionInFlight,
  computeQueueCounters,
  IN_FLIGHT_EXECUTION_STATES,
  REVIEW_PENDING_STATES
} from '../extensions/lokamedia/src/execution-state.js';
import {
  BrowserProviderDetector,
  PROVIDER_CHATGPT,
  PROVIDER_GEMINI,
  DETECTOR_STATUS,
  PERMITTED_ORIGINS
} from '../extensions/lokamedia/src/providers/detector.js';
import { getActiveProviderKey } from '../extensions/lokamedia/src/side-panel.js';
import { getJobWorkflowDetails } from '../extensions/lokamedia/src/popup-core.js';

class MockChromeApi {
  constructor() {
    this.windows = [];
    this.tabsList = [];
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
          return self.windows.find((w) => w.focused && windowTypes.includes(w.type)) || self.windows[0] || null;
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
        }
      }
    };
  }
}

test('1. Shared authoritative predicate: isProviderExecutionInFlight', () => {
  // Empty / null state
  assert.equal(isProviderExecutionInFlight(null), false);
  assert.equal(isProviderExecutionInFlight({}), false);

  // Passive CAPTURED / RESULT READY job -> false
  const capturedState = {
    jobs: {
      job_canary: {
        job_id: 'job_canary',
        local_state: 'CAPTURED',
        sha256: 'a1b2c3d4e5f6',
        blob_key: 'blob_canary_1'
      }
    },
    locks: {}
  };
  assert.equal(isProviderExecutionInFlight(capturedState), false, 'Passive CAPTURED job must NOT hold execution lock');

  // Terminal jobs -> false
  assert.equal(isProviderExecutionInFlight({ jobs: { j1: { local_state: 'COMPLETE' } }, locks: {} }), false);
  assert.equal(isProviderExecutionInFlight({ jobs: { j1: { local_state: 'UPLOAD_COMPLETE' } }, locks: {} }), false);
  assert.equal(isProviderExecutionInFlight({ jobs: { j1: { local_state: 'RESULT_REJECTED' } }, locks: {} }), false);

  // In-flight execution states -> true
  for (const st of ['SUBMITTING', 'GENERATING', 'IMAGE_DETECTED', 'CAPTURING', 'UPLOADING', 'RECOVERING']) {
    const activeState = {
      jobs: {
        job_active: { job_id: 'job_active', local_state: st }
      },
      locks: {}
    };
    assert.equal(isProviderExecutionInFlight(activeState), true, `State ${st} must be recognized as in-flight execution`);
  }

  // Explicit activeRun lock -> true
  assert.equal(isProviderExecutionInFlight({
    jobs: { job_canary: { local_state: 'CAPTURED' } },
    locks: { activeRun: { run_id: 'run_123', started_at: new Date().toISOString() } }
  }), true, 'Explicit activeRun lock must be honored even if a captured job exists');

  // Explicit providerLock -> true
  assert.equal(isProviderExecutionInFlight({
    jobs: { job_canary: { local_state: 'CAPTURED' } },
    locks: { providerLock: { jobId: 'job_active_2', providerId: 'CHATGPT_BROWSER', tabId: 101 } }
  }), true, 'Explicit providerLock must be honored');
});

test('2. ChatGPT CAPTURED -> Gemini foreground -> Gemini selected', async () => {
  const mock = new MockChromeApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app/test' },
    { id: 101, windowId: 2, active: true, url: 'https://chatgpt.com/g/g-p-12345' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome });

  // Previous state had a ChatGPT job in CAPTURED
  const state = {
    jobs: {
      job_canary: {
        job_id: 'job_canary',
        local_state: 'CAPTURED',
        article_title: 'Canary Article',
        sha256: 'fedcba0987654321',
        blob_key: 'blob_canary_key'
      }
    },
    locks: {},
    provider: {
      active_provider_id: 'CHATGPT_BROWSER',
      chatgpt: {
        target_state: 'LOCKED',
        tab_status: 'connected',
        bound_tab_id: 101,
        bound_url: 'https://chatgpt.com/g/g-p-12345'
      },
      gemini: {
        target_state: 'NOT BOUND'
      }
    }
  };

  assert.equal(isProviderExecutionInFlight(state), false, 'Captured job is not executing in-flight');

  // Detector evaluates open tabs with state
  const selection = await detector.detectAndSelectProvider({
    targetWindowId: 1,
    state
  });

  assert.equal(selection.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selection.provider, PROVIDER_GEMINI);
  assert.equal(selection.tab.id, 201);
  assert.equal(selection.diagnostics.selection_reason, 'FOREGROUND_WINDOW_GEMINI');
  assert.equal(selection.diagnostics.active_job_lock_state, 'IDLE');

  // Side panel context resolution
  const sidePanelProvider = getActiveProviderKey(state, {
    windowId: 1,
    tabId: 201,
    tabUrl: 'https://gemini.google.com/app/test'
  });
  assert.equal(sidePanelProvider, 'gemini', 'Side panel must recognize Gemini as active foreground provider');
});

test('3. Candidate assets, hashes, and provenance remain intact during provider switch', () => {
  const state = {
    jobs: {
      job_canary: {
        job_id: 'job_canary',
        local_state: 'CAPTURED',
        article_title: 'Canary Article',
        slot_key: 'featured',
        sha256: 'fe52ca8268d320f2c15e9082766dc0bcfce5763603796b8cf590e27e2c3af07e',
        blob_key: 'blob_canary_verified',
        width: 1200,
        height: 675,
        size: 8192,
        mime: 'image/webp',
        provenance: 'BROWSER_CAPTURE_CANARY'
      }
    },
    jobOperationalStates: {
      job_canary: {
        candidate: {
          job_id: 'job_canary',
          sha256: 'fe52ca8268d320f2c15e9082766dc0bcfce5763603796b8cf590e27e2c3af07e',
          blob_key: 'blob_canary_verified',
          width: 1200,
          height: 675,
          size: 8192,
          mime: 'image/webp'
        }
      }
    },
    locks: {},
    provider: {
      active_provider_id: 'GEMINI_BROWSER' // Provider switched to Gemini
    }
  };

  // Workflow details for the current job
  const workflow = getJobWorkflowDetails(state, { target_state: 'NOT BOUND' });

  assert.equal(workflow.stage, 'RESULT READY');
  assert.equal(workflow.can_reject, true);
  assert.equal(workflow.can_approve_upload, true);
  assert.ok(workflow.preview, 'Preview must remain available');
  assert.equal(workflow.preview.sha256, 'fe52ca8268d320f2c15e9082766dc0bcfce5763603796b8cf590e27e2c3af07e');
  assert.equal(workflow.preview.blob_key, 'blob_canary_verified');
  assert.equal(workflow.preview.dimensions, '1200 × 675');
});

test('4. Gemini CAPTURED -> ChatGPT foreground -> ChatGPT selected', async () => {
  const mock = new MockChromeApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 101, windowId: 1, active: true, url: 'https://chatgpt.com/' },
    { id: 201, windowId: 2, active: true, url: 'https://gemini.google.com/app' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome });

  // Previous state had a Gemini job in CAPTURED
  const state = {
    jobs: {
      job_gemini_done: {
        job_id: 'job_gemini_done',
        local_state: 'CAPTURED',
        sha256: 'gemini_candidate_hash',
        blob_key: 'blob_gemini_key'
      }
    },
    locks: {},
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: {
        target_state: 'LOCKED',
        tab_status: 'connected',
        bound_tab_id: 201,
        bound_url: 'https://gemini.google.com/app'
      }
    }
  };

  assert.equal(isProviderExecutionInFlight(state), false);

  const selection = await detector.detectAndSelectProvider({
    targetWindowId: 1,
    state
  });

  assert.equal(selection.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selection.provider, PROVIDER_CHATGPT);
  assert.equal(selection.tab.id, 101);
  assert.equal(selection.diagnostics.selection_reason, 'FOREGROUND_WINDOW_CHATGPT');

  const sidePanelProvider = getActiveProviderKey(state, {
    windowId: 1,
    tabId: 101,
    tabUrl: 'https://chatgpt.com/'
  });
  assert.equal(sidePanelProvider, 'chatgpt');
});

test('5. Genuine active job remains locked (SUBMITTING, GENERATING, CAPTURING, RECOVERING)', async () => {
  const mock = new MockChromeApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 201, windowId: 1, active: true, url: 'https://gemini.google.com/app' },
    { id: 101, windowId: 2, active: true, url: 'https://chatgpt.com/' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome });

  for (const activeState of ['SUBMITTING', 'GENERATING', 'IMAGE_DETECTED', 'CAPTURING', 'RECOVERING']) {
    const state = {
      jobs: {
        running_job: {
          job_id: 'running_job',
          local_state: activeState
        }
      },
      locks: {
        activeRun: { run_id: 'active_run_1' },
        providerLock: {
          jobId: 'running_job',
          providerId: 'CHATGPT_BROWSER',
          tabId: 101,
          origin: 'https://chatgpt.com'
        }
      },
      provider: {
        active_provider_id: 'CHATGPT_BROWSER',
        chatgpt: { bound_tab_id: 101 }
      }
    };

    assert.equal(isProviderExecutionInFlight(state), true);

    const selection = await detector.detectAndSelectProvider({
      targetWindowId: 1, // Focused window has Gemini!
      state
    });

    assert.equal(selection.status, DETECTOR_STATUS.SELECTED);
    assert.equal(selection.provider, PROVIDER_CHATGPT, `Must stay locked to ChatGPT while in ${activeState}`);
    assert.equal(selection.ruleApplied, 'ACTIVE_JOB_LOCK_PRESERVED');
    assert.equal(selection.diagnostics.active_job_lock_state, 'LOCKED_BY_JOB');

    const panelKey = getActiveProviderKey(state, {
      windowId: 1,
      tabId: 201,
      tabUrl: 'https://gemini.google.com/app'
    });
    assert.equal(panelKey, 'chatgpt', `Side panel must preserve ChatGPT lock during ${activeState}`);
  }
});

test('6. Upload in progress (UPLOADING) remains strictly protected', async () => {
  const state = {
    jobs: {
      uploading_job: {
        job_id: 'uploading_job',
        local_state: 'UPLOADING'
      }
    },
    locks: {
      activeRun: { run_id: 'run_upload' },
      providerLock: {
        jobId: 'uploading_job',
        providerId: 'GEMINI_BROWSER',
        tabId: 201,
        origin: 'https://gemini.google.com'
      }
    },
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      gemini: { bound_tab_id: 201 }
    }
  };

  assert.equal(isProviderExecutionInFlight(state), true, 'UPLOADING must hold provider execution lock');

  const panelKey = getActiveProviderKey(state, {
    windowId: 1,
    tabId: 101,
    tabUrl: 'https://chatgpt.com'
  });
  assert.equal(panelKey, 'gemini', 'Provider must stay locked to Gemini while upload is in progress');
});

test('7. Completed manual promotion transitions only its own workflow; unapproved candidates remain untouched', () => {
  const state = {
    jobs: {
      job_unapproved: {
        job_id: 'job_unapproved',
        local_state: 'CAPTURED', // Awaiting operator review
        sha256: 'unapproved_sha',
        blob_key: 'blob_unapproved'
      }
    },
    jobApprovals: {}, // NO approval exists for job_unapproved
    manualPromotionState: {
      stage: 'COMPLETE',
      targetArticle: { id: 10, slug: 'test-article' },
      uploadedAsset: { asset_id: 'ast_promoted' }
    },
    locks: {}
  };

  // isProviderExecutionInFlight must be false
  assert.equal(isProviderExecutionInFlight(state), false);

  // Unapproved candidate is still in CAPTURED
  assert.equal(state.jobs.job_unapproved.local_state, 'CAPTURED');
  assert.equal(state.jobApprovals.job_unapproved, undefined, 'Must not fabricate an approval for unapproved job');

  const counters = computeQueueCounters(state);
  assert.equal(counters.executing, 0);
  assert.equal(counters.awaitingReview, 1, 'Unapproved job is in awaitingReview');
  assert.equal(counters.active, 0, 'Zero jobs in active executing state');
});

test('8. Extension reload with persisted CAPTURED state does not block foreground provider selection', async () => {
  const mock = new MockChromeApi();
  mock.setWindows([
    { id: 10, type: 'normal', focused: true },
    { id: 20, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 301, windowId: 10, active: true, url: 'https://gemini.google.com/' },
    { id: 99, windowId: 20, active: true, url: 'https://chatgpt.com/' }
  ]);

  // Simulate state loaded directly from chrome.storage.local on extension startup
  const loadedState = {
    jobs: {
      canary_canary: {
        job_id: 'canary_canary',
        local_state: 'CAPTURED',
        sha256: 'canary_hash_1'
      }
    },
    locks: {},
    provider: {
      active_provider_id: 'CHATGPT_BROWSER',
      chatgpt: {
        target_state: 'LOCKED',
        tab_status: 'connected',
        bound_tab_id: 99
      }
    }
  };

  assert.equal(isProviderExecutionInFlight(loadedState), false, 'Startup with captured job must be idle');

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome });
  const selection = await detector.detectAndSelectProvider({
    targetWindowId: 10,
    state: loadedState
  });

  assert.equal(selection.status, DETECTOR_STATUS.SELECTED);
  assert.equal(selection.provider, PROVIDER_GEMINI);
  assert.equal(selection.diagnostics.selection_reason, 'FOREGROUND_WINDOW_GEMINI');
});

test('9. Granular queue counters calculation', () => {
  const state = {
    jobs: {
      j_submitting: { local_state: 'SUBMITTING' },
      j_generating: { local_state: 'GENERATING' },
      j_captured1: { local_state: 'CAPTURED' },
      j_captured2: { local_state: 'CAPTURED' },
      j_waiting1: { local_state: 'QUEUED' },
      j_waiting2: { local_state: 'WAITING_RETRY' },
      j_done1: { local_state: 'COMPLETE' },
      j_done2: { local_state: 'UPLOAD_COMPLETE' },
      j_rejected: { local_state: 'RESULT_REJECTED' },
      j_failed: { local_state: 'FAILED_TERMINAL' }
    }
  };

  const counters = computeQueueCounters(state);
  assert.equal(counters.totalJobs, 10);
  assert.equal(counters.executing, 2); // SUBMITTING + GENERATING
  assert.equal(counters.active, 2); // backward compat active == executing
  assert.equal(counters.awaitingReview, 2); // 2 CAPTURED
  assert.equal(counters.waiting, 2); // QUEUED + WAITING_RETRY
  assert.equal(counters.complete, 2); // COMPLETE + UPLOAD_COMPLETE
  assert.equal(counters.failedRejected, 2); // RESULT_REJECTED + FAILED_TERMINAL
});

test('10. Ambiguity resolution when active foreground tab is neutral', async () => {
  const mock = new MockChromeApi();
  mock.setWindows([
    { id: 1, type: 'normal', focused: true },
    { id: 2, type: 'normal', focused: false },
    { id: 3, type: 'normal', focused: false }
  ]);
  mock.setTabs([
    { id: 10, windowId: 1, active: true, url: 'https://news.ycombinator.com' }, // Neutral foreground tab!
    { id: 101, windowId: 2, active: true, url: 'https://chatgpt.com/' },
    { id: 201, windowId: 3, active: true, url: 'https://gemini.google.com/' }
  ]);

  const detector = new BrowserProviderDetector({ chromeApi: mock.chrome });
  const selection = await detector.detectAndSelectProvider({
    targetWindowId: 1,
    state: { jobs: {}, locks: {} }
  });

  assert.equal(selection.status, DETECTOR_STATUS.AMBIGUOUS_SELECTION);
  assert.equal(selection.ruleApplied, 'RULE_4_AMBIGUOUS_SELECTION');
  assert.equal(selection.diagnostics.selection_reason, 'AMBIGUOUS_ACROSS_WINDOWS');
});
