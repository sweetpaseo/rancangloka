/**
 * RANCANGLOKA — LOKAMEDIA GEMINI FULL UI & ACTION PARITY TEST SUITE
 * 
 * Verifies:
 * 1. Single Provider State Contract & UI Consistency (resolveAuthoritativeProvider)
 * 2. Gemini foreground with ChatGPT historical candidate
 * 3. ChatGPT foreground with Gemini historical candidate
 * 4. Genuine in-flight execution lock preservation (no silent mid-job switch)
 * 5. Gemini Provider Check (READ_ONLY_PROVIDER_DIAGNOSTIC via adapter diagnostic)
 * 6. Gemini Tab Binding (BIND_PROVIDER_TAB via geminiTabs & storage)
 * 7. Gemini Prompt Submission adapter & message protocol (GEMINI_PROVIDER_CONTROLLED_SUBMIT)
 * 8. Gemini Image Capture adapter & DOM extraction (GEMINI_PROVIDER_CAPTURE_LATEST)
 * 9. Controller getActiveProvider dynamic dispatch
 * 10. ChatGPT workflow backward compatibility (unbroken)
 * 11. Human approval boundary on Gemini candidate (candidate != approved != uploaded)
 * 12. Run Once Eligibility and Disabled Reason for Gemini & ChatGPT
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const extensionRoot = path.resolve(__dirname, '../extensions/lokamedia');

import { EXTENSION_VERSION } from '../extensions/lokamedia/src/constants.js';
import { EXPECTED_LOKAMEDIA_EXTENSION_VERSION } from '../src/lib/media/version.ts';

// Import real modules directly from the extension runtime
import {
  resolveAuthoritativeProvider,
  getJobWorkflowDetails,
  evaluateRunOnceEligibility,
  normalizeProviderStatus,
  isVersionCompatible,
  parseSemver,
  compareSemver
} from '../extensions/lokamedia/src/popup-core.js';
import { renderVersionHeader } from '../extensions/lokamedia/src/side-panel.js';
import { isProviderExecutionInFlight } from '../extensions/lokamedia/src/execution-state.js';
import { GeminiProviderAdapter } from '../extensions/lokamedia/src/providers/gemini/adapter.js';
import { ChatGptProviderAdapter } from '../extensions/lokamedia/src/providers/chatgpt/adapter.js';
import { GeminiTabController } from '../extensions/lokamedia/src/providers/gemini/tab-controller.js';
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';

test('1. resolveAuthoritativeProvider: Single Authoritative Provider Resolution Contract', () => {
  // Scenario A: Foreground Gemini with no job running
  const stateA = {
    provider: {
      chatgpt: { target_state: 'NOT_BOUND', connected: false },
      gemini: { target_state: 'LOCKED', connected: true, bound_tab_id: 200, auth_state: 'READY', dom_supported: true, composer_state: 'READY' }
    },
    jobs: {}
  };
  const winCtxGemini = {
    windowId: 10,
    tabId: 200,
    tabUrl: 'https://gemini.google.com/app/c123'
  };
  const resolvedA = resolveAuthoritativeProvider(stateA, winCtxGemini);
  assert.equal(resolvedA.activeProviderKey, 'gemini');
  assert.equal(resolvedA.providerName, 'Gemini');
  assert.equal(resolvedA.isBound, true);

  // Scenario B: Foreground ChatGPT with no job running
  const stateB = {
    provider: {
      chatgpt: { target_state: 'LOCKED', connected: true, bound_tab_id: 100, auth_state: 'READY', dom_supported: true, composer_state: 'READY', bound_tab_url: 'https://chatgpt.com/g/123' },
      gemini: { target_state: 'NOT_BOUND', connected: false }
    },
    jobs: {}
  };
  const winCtxChatGpt = {
    windowId: 10,
    tabId: 100,
    tabUrl: 'https://chatgpt.com/g/123'
  };
  const resolvedB = resolveAuthoritativeProvider(stateB, winCtxChatGpt);
  assert.equal(resolvedB.activeProviderKey, 'chatgpt');
  assert.equal(resolvedB.providerName, 'ChatGPT');
  assert.equal(resolvedB.isBound, true);

  // Scenario C: Ambiguous foreground (e.g. localhost admin or file tab) with Gemini locked
  const winCtxNeutral = {
    windowId: 10,
    tabId: 50,
    tabUrl: 'http://localhost:4321/admin'
  };
  const resolvedC = resolveAuthoritativeProvider(stateA, winCtxNeutral);
  assert.equal(resolvedC.activeProviderKey, 'gemini', 'Falls back to locked provider when foreground is neutral');
});

test('2. Gemini foreground with ChatGPT historical candidate', () => {
  const candidateJob = {
    job_id: 'job_hist_chatgpt_001',
    article_title: 'Historical Review Post',
    provider_id: 'chatgpt',
    local_state: 'CAPTURED',
    status: 'CAPTURED',
    lane: 'lane_historical_001',
    candidate_asset: {
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      mime: 'image/png',
      bytes_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      dimensions: { width: 1792, height: 1024 },
      provenance: {
        captured_at: '2026-10-18T00:00:00.000Z',
        source_provider: 'chatgpt'
      }
    },
    blob_key: 'blob_job_hist_chatgpt_001',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  };

  const stateWithChatGptCandidate = {
    jobs: {
      [candidateJob.job_id]: candidateJob
    },
    currentJobId: candidateJob.job_id,
    provider: {
      chatgpt: { target_state: 'LOCKED', bound_tab_id: 100, bound_tab_url: 'https://chatgpt.com/g/p-123' },
      gemini: { target_state: 'NOT_BOUND', connected: true }
    }
  };

  const winCtxGemini = {
    windowId: 1,
    tabId: 300,
    tabUrl: 'https://gemini.google.com/app'
  };

  // Execution lock must be false for passive review candidate
  assert.equal(isProviderExecutionInFlight(stateWithChatGptCandidate), false);

  // Authoritative provider must resolve to Gemini based on foreground context
  const resolved = resolveAuthoritativeProvider(stateWithChatGptCandidate, winCtxGemini);
  assert.equal(resolved.activeProviderKey, 'gemini');
  assert.equal(resolved.providerName, 'Gemini');

  // But the candidate asset provenance MUST remain ChatGPT
  assert.equal(candidateJob.candidate_asset.provenance.source_provider, 'chatgpt');
  assert.equal(candidateJob.provider_id, 'chatgpt');

  // Workflow details must render accurately
  const workflow = getJobWorkflowDetails(
    stateWithChatGptCandidate,
    stateWithChatGptCandidate.provider.gemini,
    candidateJob.job_id,
    resolved.providerName
  );
  assert.equal(workflow.stage, 'RESULT READY');
  assert.equal(workflow.can_approve_upload, true);
  assert.equal(workflow.preview.available, true);
  // Send prompt button must be disabled while candidate awaits review
  assert.equal(workflow.can_send, false, 'Cannot send prompt while candidate awaits review');
});

test('3. ChatGPT foreground with Gemini historical candidate', () => {
  const candidateJob = {
    job_id: 'job_hist_gemini_002',
    article_title: 'Gemini Candidate Post',
    provider_id: 'gemini',
    local_state: 'CAPTURED',
    status: 'CAPTURED',
    lane: 'lane_historical_002',
    candidate_asset: {
      sha256: 'abc1234567890abcdef1234567890abcdef1234567890abcdef1234567890abc',
      mime: 'image/png',
      bytes_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      dimensions: { width: 1792, height: 1024 },
      provenance: {
        captured_at: '2026-10-18T01:00:00.000Z',
        source_provider: 'gemini'
      }
    },
    blob_key: 'blob_job_hist_gemini_002',
    sha256: 'abc1234567890abcdef1234567890abcdef1234567890abcdef1234567890abc'
  };

  const stateWithGeminiCandidate = {
    jobs: {
      [candidateJob.job_id]: candidateJob
    },
    currentJobId: candidateJob.job_id,
    provider: {
      chatgpt: { target_state: 'NOT_BOUND', connected: true },
      gemini: { target_state: 'LOCKED', bound_tab_id: 200, bound_tab_url: 'https://gemini.google.com/app' }
    }
  };

  const winCtxChatGpt = {
    windowId: 1,
    tabId: 400,
    tabUrl: 'https://chatgpt.com/'
  };

  assert.equal(isProviderExecutionInFlight(stateWithGeminiCandidate), false);

  const resolved = resolveAuthoritativeProvider(stateWithGeminiCandidate, winCtxChatGpt);
  assert.equal(resolved.activeProviderKey, 'chatgpt');
  assert.equal(resolved.providerName, 'ChatGPT');

  // Provenance remains intact
  assert.equal(candidateJob.candidate_asset.provenance.source_provider, 'gemini');
  assert.equal(candidateJob.provider_id, 'gemini');
});

test('4. Genuine in-flight execution lock strictly preserved', () => {
  const activeExecutionStates = ['SUBMITTING', 'GENERATING', 'CAPTURING', 'UPLOADING', 'RECOVERING'];

  for (const execState of activeExecutionStates) {
    const runningJob = {
      job_id: 'job_inflight_001',
      provider_id: 'gemini',
      local_state: execState,
      status: execState
    };
    const state = {
      jobs: {
        [runningJob.job_id]: runningJob
      },
      currentJobId: runningJob.job_id,
      locks: {
        providerLock: {
          jobId: runningJob.job_id,
          providerId: 'GEMINI_BROWSER'
        }
      },
      provider: {
        active_provider_id: 'GEMINI_BROWSER',
        gemini: { target_state: 'LOCKED', bound_tab_id: 555, bound_tab_url: 'https://gemini.google.com/app/1' },
        chatgpt: { target_state: 'NOT_BOUND' }
      }
    };

    assert.equal(isProviderExecutionInFlight(state), true, `State ${execState} must be in-flight`);

    // Even if operator focuses a ChatGPT tab, the in-flight job's Gemini provider MUST remain locked
    const winCtxChatGpt = {
      windowId: 1,
      tabId: 999,
      tabUrl: 'https://chatgpt.com/'
    };

    const resolved = resolveAuthoritativeProvider(state, winCtxChatGpt);
    assert.equal(resolved.activeProviderKey, 'gemini', `Must stay locked to gemini during ${execState}`);
    assert.equal(resolved.providerName, 'Gemini');
    assert.equal(resolved.isExecutionLocked, true);
  }
});

test('5. Gemini Provider Check and Diagnostic Contract', async () => {
  const mockTabController = {
    locateTab: async () => ({ ok: true, tab_id: 123 }),
    chrome: {
      tabs: {
        sendMessage: async (tabId, message) => {
          if (message.type === 'GEMINI_PROVIDER_DIAGNOSTIC') {
            return {
              ok: true,
              dom_status: 'SUPPORTED',
              auth_state: 'AUTHENTICATED',
              capabilities: {
                dom_status: 'SUPPORTED',
                auth_state: 'AUTHENTICATED',
                composer_ready: true,
                COMPOSER_EDITABLE: true
              }
            };
          }
          throw new Error(`Unexpected message: ${message.type}`);
        }
      }
    }
  };

  const adapter = new GeminiProviderAdapter({
    tabController: mockTabController
  });

  const diagnostic = await adapter.diagnostic();
  assert.equal(diagnostic.dom_status, 'SUPPORTED');
  assert.equal(diagnostic.auth_state, 'AUTHENTICATED');
  assert.equal(diagnostic.composer_ready, true);
});

test('6. Gemini Tab Binding Contract via GeminiTabController', async () => {
  let boundTabRecord = null;
  const mockChrome = {
    tabs: {
      get: async (id) => ({ id, url: 'https://gemini.google.com/app/active', windowId: 10 }),
      sendMessage: async () => ({ ok: true, dom_status: 'SUPPORTED', auth_state: 'AUTHENTICATED' })
    }
  };
  const mockStorage = {
    readState: async () => ({ provider: { gemini: boundTabRecord || {} } }),
    update: async (mutator) => {
      const state = { provider: { gemini: boundTabRecord || {} } };
      mutator(state);
      boundTabRecord = state.provider.gemini;
    }
  };

  const tabs = new GeminiTabController({
    chromeApi: mockChrome,
    storage: mockStorage
  });

  const result = await tabs.bindActiveTab(456);
  assert.equal(result.ok, true);
  assert.equal(boundTabRecord.bound_tab_id, 456);
  assert.equal(boundTabRecord.bound_url, 'https://gemini.google.com/app/active');
  assert.equal(boundTabRecord.target_state, 'LOCKED');
});

test('7. Gemini Prompt Submission Adapter & Message Protocol', async () => {
  let receivedMessage = null;
  const mockTabController = {
    locateTab: async () => ({ ok: true, tab_id: 789 }),
    chrome: {
      tabs: {
        sendMessage: async (tabId, message) => {
          receivedMessage = message;
          if (message.type === 'GEMINI_PROVIDER_CONTROLLED_SUBMIT') {
            return {
              ok: true,
              submitted: true,
              sent_at: '2026-10-18T10:00:00.000Z'
            };
          }
          throw new Error(`Unexpected message: ${message.type}`);
        }
      }
    }
  };

  const adapter = new GeminiProviderAdapter({
    tabController: mockTabController
  });

  const job = {
    job_id: 'job_gemini_test_01',
    prompt: 'Fotografi arsitektural tampak depan rumah tropis modern di Jakarta',
    slot_key: 'featured',
    controlled_run_once: true,
    run_id: 'run_gemini_test_01'
  };

  const result = await adapter.submit(job);
  assert.equal(result.job_id, job.job_id);
  assert.equal(receivedMessage.type, 'GEMINI_PROVIDER_CONTROLLED_SUBMIT');
  assert.equal(receivedMessage.prompt, job.prompt);
  assert.equal(receivedMessage.job_id, job.job_id);
});

test('8. Gemini Capture Adapter: Binary Extraction & Hash Contract', async () => {
  // 1x1 transparent PNG in base64
  const sampleBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const sampleDataUrl = `data:image/png;base64,${sampleBase64}`;
  const sampleSha = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

  const mockTabController = {
    locateTab: async () => ({ ok: true, tab_id: 888 }),
    chrome: {
      tabs: {
        sendMessage: async (tabId, message) => {
          if (message.type === 'GEMINI_PROVIDER_CAPTURE_LATEST') {
            return {
              ok: true,
              data_url: sampleDataUrl,
              mime: 'image/png',
              width: 1792,
              height: 1024,
              sha256: sampleSha,
              provenance: {
                strategy: 'IMAGE_ELEMENT_SRC',
                source_url: 'https://lh3.googleusercontent.com/test'
              }
            };
          }
          throw new Error(`Unexpected message: ${message.type}`);
        }
      }
    }
  };

  const adapter = new GeminiProviderAdapter({
    tabController: mockTabController
  });

  const job = {
    job_id: 'job_gemini_cap_01',
    provider_id: 'gemini',
    run_id: 'run_gemini_cap_01'
  };

  const captureResult = await adapter.captureLatest(job);
  assert.ok(captureResult.bytes instanceof Uint8Array || captureResult.bytes instanceof ArrayBuffer);
  assert.ok(captureResult.size > 0);
  assert.equal(captureResult.mime, 'image/png');
  assert.equal(captureResult.width, 1792);
  assert.equal(captureResult.height, 1024);
  assert.equal(captureResult.sha256, sampleSha);
  assert.equal(captureResult.sha256.length, 64);
  assert.equal(captureResult.provenance.strategy, 'IMAGE_ELEMENT_SRC');
});

test('9. Controller getActiveProvider Dynamic Dispatch', () => {
  const controller = new LokaMediaController({
    tabs: {},
    storage: {}
  });

  const geminiState = {
    provider: {
      gemini: { target_state: 'LOCKED', connected: true },
      chatgpt: { target_state: 'NOT_BOUND' }
    }
  };
  assert.equal(controller.getActiveProviderKey(geminiState), 'gemini');

  const chatgptState = {
    provider: {
      gemini: { target_state: 'NOT_BOUND' },
      chatgpt: { target_state: 'LOCKED', connected: true }
    }
  };
  assert.equal(controller.getActiveProviderKey(chatgptState), 'chatgpt');
});

test('10. ChatGPT Existing Workflow Unchanged (Regression Protection)', async () => {
  let chatgptSubmitted = false;
  const mockTabController = {
    locateTab: async () => ({ ok: true, tab_id: 111 }),
    chrome: {
      tabs: {
        sendMessage: async (tabId, message) => {
          if (message.type === 'CHATGPT_PROVIDER_CONTROLLED_SUBMIT') {
            chatgptSubmitted = true;
            return {
              ok: true,
              submitted: true,
              source_fingerprint: 'fp_chatgpt_valid_123',
              containerFingerprint: 'container_chatgpt_valid_123'
            };
          }
          return { ok: true, dom_status: 'SUPPORTED' };
        }
      }
    }
  };

  const chatGptAdapter = new ChatGptProviderAdapter({
    tabController: mockTabController
  });

  const job = {
    job_id: 'job_chatgpt_reg_01',
    prompt: 'Modern minimalist house',
    controlled_run_once: true,
    run_id: 'run_chatgpt_reg_01'
  };
  const res = await chatGptAdapter.submit(job);
  assert.equal(res.job_id, job.job_id);
  assert.equal(chatgptSubmitted, true);
});

test('11. Human Approval Boundary Invariant on Gemini Candidate', () => {
  const job = {
    job_id: 'job_gemini_human_gate_01',
    local_state: 'CAPTURED',
    status: 'CAPTURED',
    provider_id: 'gemini',
    human_approval: null, // NOT APPROVED
    candidate_asset: {
      sha256: '1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff',
      mime: 'image/png',
      bytes_base64: 'test'
    },
    blob_key: 'blob_gemini_gate_01',
    sha256: '1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff'
  };

  const state = {
    jobs: {
      [job.job_id]: job
    },
    currentJobId: job.job_id,
    transfers: []
  };

  // Must not have upload initiated or approval granted
  assert.equal(job.human_approval, null);
  assert.equal(state.transfers.length, 0);

  // Workflow details must show can_approve_upload = true, but upload NOT started
  const workflow = getJobWorkflowDetails(state, { target_state: 'LOCKED', bound_tab_id: 200 }, job.job_id, 'Gemini');
  assert.equal(workflow.stage, 'RESULT READY');
  assert.equal(workflow.can_approve_upload, true);
  assert.equal(workflow.generating, null);
});

test('12. Run Once Eligibility and Disabled Reason for Gemini & ChatGPT', () => {
  const baseJob = {
    job_id: 'job_eligible_test',
    article_title: 'Featured House Article',
    slot_key: 'featured',
    local_state: 'QUEUED',
    status: 'QUEUED',
    retry_count: 0
  };

  const currentSummary = {
    job_id: baseJob.job_id,
    article: baseJob.article_title,
    slot: 'featured',
    operation: 'Waiting',
    elapsed: '--'
  };

  // When provider target is NOT bound
  const eligibilityNotBound = evaluateRunOnceEligibility({
    state: { jobs: { [baseJob.job_id]: baseJob }, config: { enabled: true } },
    current: currentSummary,
    provider: { target: 'NOT BOUND', tab: 'missing', provider_origin: 'https://gemini.google.com' },
    server: 'online',
    transfers: [],
    runtimeVersion: '0.1.19',
    expectedVersion: '0.1.19'
  });
  assert.equal(eligibilityNotBound.eligible, false);
  assert.ok(eligibilityNotBound.reason.includes('Bind a Gemini tab first'));

  // When Gemini provider target IS locked and ready
  const eligibilityReady = evaluateRunOnceEligibility({
    state: { jobs: { [baseJob.job_id]: baseJob }, config: { enabled: true } },
    current: currentSummary,
    provider: { target: 'LOCKED', target_bound: true, tab: 'connected', auth: 'ready', dom: 'supported', composer: 'ready', lane: 'idle', provider_origin: 'https://gemini.google.com' },
    server: 'online',
    transfers: [],
    runtimeVersion: '0.1.19',
    expectedVersion: '0.1.19'
  });
  assert.equal(eligibilityReady.eligible, true);
});

test('13. Version alignment at 0.1.23 across constants, manifest, and server expectation', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(extensionRoot, 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, '0.1.23', 'manifest.json must be 0.1.23');
  assert.equal(EXTENSION_VERSION, '0.1.23', 'constants.js EXTENSION_VERSION must be 0.1.23');
  assert.equal(EXPECTED_LOKAMEDIA_EXTENSION_VERSION, '0.1.23', 'Server expected version must be 0.1.23');
});

test('14. Side panel HTML has no stale hardcoded version labels or static provider buttons', () => {
  const htmlContent = fs.readFileSync(path.join(extensionRoot, 'src', 'side-panel.html'), 'utf8');
  assert.ok(!htmlContent.includes('0.1.18'), 'side-panel.html must not contain stale 0.1.18');
  assert.ok(!htmlContent.includes('v0.1.18 — CURRENT'), 'side-panel.html must not have static version badge');
  assert.ok(htmlContent.includes('id="extension-version"'), 'extension-version element must exist for dynamic hydration');
  assert.ok(htmlContent.includes('id="runtime-version-display"'), 'runtime-version-display element must exist for dynamic hydration');
});

test('15. Bound target precedence over stale active_provider_id in resolveAuthoritativeProvider', () => {
  // Stale active_provider_id = CHATGPT_BROWSER, but Gemini is locked and bound
  const staleChatGptState = {
    provider: {
      active_provider_id: 'CHATGPT_BROWSER',
      chatgpt: { target_state: 'NOT_BOUND', connected: false },
      gemini: { target_state: 'LOCKED', connected: true, bound_tab_id: 301, auth_state: 'READY', dom_supported: true, composer_state: 'READY' }
    },
    jobs: {}
  };
  const resolvedGemini = resolveAuthoritativeProvider(staleChatGptState, null);
  assert.equal(resolvedGemini.activeProviderKey, 'gemini', 'Bound Gemini target must override stale CHATGPT_BROWSER active_provider_id');
  assert.equal(resolvedGemini.providerName, 'Gemini');
  assert.equal(resolvedGemini.selectionReason, 'BOUND_TARGET_GEMINI');

  // Stale active_provider_id = GEMINI_BROWSER, but ChatGPT is locked and bound
  const staleGeminiState = {
    provider: {
      active_provider_id: 'GEMINI_BROWSER',
      chatgpt: { target_state: 'LOCKED', connected: true, bound_tab_id: 101, auth_state: 'READY', dom_supported: true, composer_state: 'READY' },
      gemini: { target_state: 'NOT_BOUND', connected: false }
    },
    jobs: {}
  };
  const resolvedChatGpt = resolveAuthoritativeProvider(staleGeminiState, null);
  assert.equal(resolvedChatGpt.activeProviderKey, 'chatgpt', 'Bound ChatGPT target must override stale GEMINI_BROWSER active_provider_id');
  assert.equal(resolvedChatGpt.providerName, 'ChatGPT');
  assert.equal(resolvedChatGpt.selectionReason, 'BOUND_TARGET_CHATGPT');
});

test('16. Controller sendToProvider rejects mismatched provider intent with PROVIDER_SUBMIT_MISMATCH', async () => {
  const ctrl = new LokaMediaController({
    storage: {
      readState: async () => ({
        config: { enabled: true },
        provider: {
          active_provider_id: 'GEMINI_BROWSER',
          chatgpt: { target_state: 'NOT_BOUND' },
          gemini: {
            target_state: 'LOCKED',
            provider_tab_id: 501,
            tab_status: 'connected',
            auth_state: 'AUTHENTICATED',
            dom_status: 'SUPPORTED',
            composer_status: 'ready'
          }
        }
      }),
      acquireActiveRunLock: async () => ({ acquired: true })
    },
    audit: {
      info: async () => {},
      warn: async () => {}
    }
  });

  // Calling with requested provider CHATGPT_BROWSER when Gemini is active must fail gate
  const mismatchResult = await ctrl.sendToProvider({ provider: 'CHATGPT_BROWSER' });
  assert.equal(mismatchResult.ok, false);
  assert.equal(mismatchResult.error, 'PROVIDER_SUBMIT_MISMATCH');

  // Calling with matching GEMINI_BROWSER proceeds past the mismatch check
  // (stops at job acquisition because no job is queued, error = 'NO_ELIGIBLE_JOB', NOT 'PROVIDER_SUBMIT_MISMATCH')
  const matchResult = await ctrl.sendToProvider({ provider: 'GEMINI_BROWSER' });
  assert.notEqual(matchResult.error, 'PROVIDER_SUBMIT_MISMATCH', 'Matching provider must pass provider mismatch gate');
  assert.equal(matchResult.error, 'NO_ELIGIBLE_JOB');
});

test('17. Provider action button labels sync with bound provider', () => {
  // Test Gemini active label derivation
  const geminiState = {
    provider: {
      chatgpt: { target_state: 'NOT_BOUND' },
      gemini: { target_state: 'LOCKED', connected: true, bound_tab_id: 301 }
    }
  };
  const authGemini = resolveAuthoritativeProvider(geminiState);
  assert.equal(authGemini.providerName, 'Gemini');
  const geminiSendLabel = authGemini.activeProviderKey === 'gemini' ? 'Send to Gemini' : 'Send to ChatGPT';
  assert.equal(geminiSendLabel, 'Send to Gemini');

  // Test ChatGPT active label derivation
  const chatGptState = {
    provider: {
      chatgpt: { target_state: 'LOCKED', connected: true, bound_tab_id: 101 },
      gemini: { target_state: 'NOT_BOUND' }
    }
  };
  const authChatGpt = resolveAuthoritativeProvider(chatGptState);
  assert.equal(authChatGpt.providerName, 'ChatGPT');
  const chatGptSendLabel = authChatGpt.activeProviderKey === 'gemini' ? 'Send to Gemini' : 'Send to ChatGPT';
  assert.equal(chatGptSendLabel, 'Send to ChatGPT');
});

test('18. Version handshake regression coverage: 5 authoritative scenarios', () => {
  const validJobCurrent = {
    job_id: 'mjob_test_version',
    operation: 'Waiting',
    slot: 'featured',
    article: 'Test Article'
  };

  // Scenario 1: Matching version (0.1.19 vs 0.1.19)
  assert.equal(isVersionCompatible('0.1.19', '0.1.19'), true, 'Matching version must be compatible');
  const elMatching = evaluateRunOnceEligibility({
    state: { config: { enabled: true } },
    current: validJobCurrent,
    provider: { target: 'LOCKED', target_bound: true, tab: 'connected', auth: 'ready', dom: 'supported', composer: 'ready', lane: 'idle' },
    server: 'online',
    runtimeVersion: '0.1.19',
    expectedVersion: '0.1.19'
  });
  assert.equal(elMatching.eligible, true, 'Matching version must be eligible for Run Once');

  // Scenario 2: Stale server expectation (runtime 0.1.19 vs server expected 0.1.18)
  // Backend is running earlier patch 0.1.18 or cached 0.1.18 in storage. Client 0.1.19 is backward compatible.
  assert.equal(isVersionCompatible('0.1.19', '0.1.18'), true, 'Stale server expectation must be compatible with newer client');
  const elStaleServer = evaluateRunOnceEligibility({
    state: { config: { enabled: true } },
    current: validJobCurrent,
    provider: { target: 'LOCKED', target_bound: true, tab: 'connected', auth: 'ready', dom: 'supported', composer: 'ready', lane: 'idle' },
    server: 'online',
    runtimeVersion: '0.1.19',
    expectedVersion: '0.1.18'
  });
  assert.equal(elStaleServer.eligible, true, 'Stale server expectation must NOT falsely disable Run Once');

  // Scenario 3: Genuine outdated extension (runtime 0.1.18 vs server expected 0.1.19)
  // Client is older than what the server requires. Must demand reload.
  assert.equal(isVersionCompatible('0.1.18', '0.1.19'), false, 'Older runtime must NOT be compatible with newer expected version');
  const elOutdated = evaluateRunOnceEligibility({
    state: { config: { enabled: true } },
    current: validJobCurrent,
    provider: { target: 'LOCKED', target_bound: true, tab: 'connected', auth: 'ready', dom: 'supported', composer: 'ready', lane: 'idle' },
    server: 'online',
    runtimeVersion: '0.1.18',
    expectedVersion: '0.1.19'
  });
  assert.equal(elOutdated.eligible, false);
  assert.equal(elOutdated.reason, 'Reload required', 'Genuine outdated extension must disable Run Once with Reload required');

  // Scenario 4: Extension reload (updating runtime from 0.1.18 to 0.1.19 reconciles state)
  // Before reload: runtime 0.1.18 against expected 0.1.19 is incompatible
  assert.equal(isVersionCompatible('0.1.18', '0.1.19'), false);
  // After operator reloads extension: runtime is refreshed from manifest to 0.1.19
  const reloadedRuntime = '0.1.19';
  assert.equal(isVersionCompatible(reloadedRuntime, '0.1.19'), true);
  assert.equal(isVersionCompatible(reloadedRuntime, '0.1.18'), true);

  // Scenario 5: Incompatible future version
  // 5a: Minor version increment in 0.x (0.1.19 vs 0.2.0) has breaking changes
  assert.equal(isVersionCompatible('0.1.19', '0.2.0'), false, 'Minor version increment in 0.x must be incompatible');
  // 5b: Major version increment (0.1.19 vs 1.0.0)
  assert.equal(isVersionCompatible('0.1.19', '1.0.0'), false, 'Major version increment must be incompatible');
  // 5c: Higher patch required by server (0.1.19 vs 0.1.20)
  assert.equal(isVersionCompatible('0.1.19', '0.1.20'), false, 'Server requiring higher patch must demand reload');
  const elIncompatibleFuture = evaluateRunOnceEligibility({
    state: { config: { enabled: true } },
    current: validJobCurrent,
    provider: { target: 'LOCKED', target_bound: true, tab: 'connected', auth: 'ready', dom: 'supported', composer: 'ready', lane: 'idle' },
    server: 'online',
    runtimeVersion: '0.1.19',
    expectedVersion: '0.2.0'
  });
  assert.equal(elIncompatibleFuture.eligible, false);
  assert.equal(elIncompatibleFuture.reason, 'Reload required');
});

test('19. Side panel UI rendering for all 5 version handshake scenarios', () => {
  const DOM_IDS = [
    'extension-version',
    'runtime-version-display',
    'runtime-boot-id',
    'run-once',
    'run-once-reason',
    'panel-status'
  ];

  class FakeElement {
    constructor(id) {
      this.id = id;
      this.textContent = '';
      this.dataset = {};
      this.disabled = false;
    }
  }

  class FakeDocument {
    constructor(ids) {
      this.elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
    }
    querySelector(selector) {
      if (selector.startsWith('#')) return this.elements.get(selector.slice(1)) || null;
      return null;
    }
  }

  const prevDoc = globalThis.document;
  try {
    const doc = new FakeDocument(DOM_IDS);
    globalThis.document = doc;
    const badge = doc.querySelector('#extension-version');

    // Scenario 1: Matching version (0.1.19 vs 0.1.19)
    const resMatching = renderVersionHeader({
      runtime_extension_version: '0.1.19',
      expected_extension_version: '0.1.19',
      status: { connection: 'online' }
    });
    assert.equal(resMatching.isCurrent, true);
    assert.equal(badge.dataset.state, 'current');
    assert.equal(badge.textContent, 'Extension v0.1.19 — CURRENT');

    // Scenario 2: Stale server expectation (0.1.19 vs 0.1.18) -> must report CURRENT, NOT falsely requiring reload
    const resStale = renderVersionHeader({
      runtime_extension_version: '0.1.19',
      expected_extension_version: '0.1.18',
      status: { connection: 'online' }
    });
    assert.equal(resStale.isCurrent, true, 'Valid v0.1.19 must report CURRENT against stale 0.1.18');
    assert.equal(badge.dataset.state, 'current');
    assert.equal(badge.textContent, 'Extension v0.1.19 — CURRENT');

    // Scenario 3: Genuine outdated extension (0.1.18 vs 0.1.19) -> must report RELOAD REQUIRED
    const resOutdated = renderVersionHeader({
      runtime_extension_version: '0.1.18',
      expected_extension_version: '0.1.19',
      status: { connection: 'online' }
    });
    assert.equal(resOutdated.isCurrent, false);
    assert.equal(badge.dataset.state, 'reload_required');
    assert.equal(badge.textContent, 'Extension v0.1.18 — RELOAD REQUIRED (Expected v0.1.19)');

    // Scenario 4: Extension reload (updating runtime to 0.1.19)
    const resReloaded = renderVersionHeader({
      runtime_extension_version: '0.1.19',
      expected_extension_version: '0.1.18',
      status: { connection: 'online' }
    });
    assert.equal(resReloaded.isCurrent, true);
    assert.equal(badge.dataset.state, 'current');

    // Scenario 5: Incompatible future version (0.1.19 vs 0.2.0)
    const resFuture = renderVersionHeader({
      runtime_extension_version: '0.1.19',
      expected_extension_version: '0.2.0',
      status: { connection: 'online' }
    });
    assert.equal(resFuture.isCurrent, false);
    assert.equal(badge.dataset.state, 'reload_required');
    assert.equal(badge.textContent, 'Extension v0.1.19 — RELOAD REQUIRED (Expected v0.2.0)');
  } finally {
    globalThis.document = prevDoc;
  }
});

