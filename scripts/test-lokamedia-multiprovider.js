/**
 * RancangLoka — LOKAMEDIA BROWSER-AWARE MULTI-PROVIDER TEST SUITE
 * Milestone: LOKAMEDIA-MULTIPROVIDER-PHASE-1
 *
 * Deterministically verifies:
 * 1. Rule 1: ChatGPT-only session -> selects CHATGPT_BROWSER.
 * 2. Rule 2: Gemini-only session -> selects GEMINI_BROWSER.
 * 3. Rule 3: Both available with active ChatGPT tab -> selects CHATGPT_BROWSER.
 * 4. Rule 3: Both available with active Gemini tab -> selects GEMINI_BROWSER.
 * 5. Rule 4: Ambiguous foreground tab -> returns AMBIGUOUS_SELECTION with candidates.
 * 6. Rule 5: No available provider -> enters WAITING_FOR_BROWSER.
 * 7. Strict Origin Validation: Rejects spoofed domains (e.g. chatgpt.com.evil.com).
 * 8. Provider Locking: Rejects provider switch mid-job with PROVIDER_SWITCH_LOCKED.
 * 9. Browser Disconnect: Fails closed when tab closes during active job.
 * 10. Login Expiry: Detects AUTH_REQUIRED and halts without silent bypass.
 * 11. Bounded Retries: Strict ceiling of 3 attempts on failures; zero infinite loop.
 * 12. Diagram vs Photo Routing: Flags deterministic SVG/CAD preference for technical details.
 */

import assert from 'node:assert/strict';
import {
  BrowserProviderDetector,
  PROVIDER_CHATGPT,
  PROVIDER_GEMINI,
  DETECTOR_STATUS,
  PERMITTED_ORIGINS
} from '../extensions/lokamedia/src/providers/detector.js';
import { MultiProviderOrchestrator, MAX_PROVIDER_RETRIES } from '../extensions/lokamedia/src/providers/multi-provider.js';
import { ExtensionStorage } from '../extensions/lokamedia/src/storage.js';

let testCount = 0;
function pass(name) {
  testCount++;
  console.log(`  [PASS ${String(testCount).padStart(2, '0')}] ${name}`);
}

class MockChromeMultiApi {
  constructor(tabsList = [], activeTabId = null) {
    this.tabsList = [...tabsList];
    this.activeTabId = activeTabId ?? tabsList[0]?.id ?? null;
    this.sentMessages = [];
  }

  get tabs() {
    return {
      query: async (queryInfo = {}) => {
        if (queryInfo.active) {
          const match = this.tabsList.find((t) => t.id === this.activeTabId);
          return match ? [match] : [];
        }
        return [...this.tabsList];
      },
      get: async (tabId) => {
        const match = this.tabsList.find((t) => t.id === tabId);
        if (!match) throw new Error(`Tab not found: ${tabId}`);
        return match;
      },
      sendMessage: async (tabId, message) => {
        this.sentMessages.push({ tabId, message });
        const targetTab = this.tabsList.find((t) => t.id === tabId);

        // Check if tab is marked as auth required
        if (targetTab?.isAuthRequired) {
          return {
            capabilities: {
              auth_state: 'AUTH_REQUIRED',
              dom_status: 'SUPPORTED'
            }
          };
        }

        // Check if simulated failure
        if (targetTab?.simulateFailure) {
          return { ok: false, error: 'SIMULATED_TRANSIENT_ERROR' };
        }

        if (message.type?.includes('DIAGNOSTIC')) {
          return {
            capabilities: {
              auth_state: 'AUTHENTICATED',
              dom_status: 'SUPPORTED',
              capabilities: { COMPOSER_EDITABLE: true }
            }
          };
        }

        if (message.type?.includes('CONTROLLED_SUBMIT')) {
          return {
            ok: true,
            provider_conversation_id: `conv_${tabId}`,
            provider_response_id: `resp_${tabId}`,
            submitted_at: new Date().toISOString()
          };
        }

        return { ok: true };
      }
    };
  }

  setTabs(tabs, activeId = null) {
    this.tabsList = [...tabs];
    this.activeTabId = activeId ?? tabs[0]?.id ?? null;
  }

  closeTab(tabId) {
    this.tabsList = this.tabsList.filter((t) => t.id !== tabId);
    if (this.activeTabId === tabId) {
      this.activeTabId = this.tabsList[0]?.id ?? null;
    }
  }

  focusTab(tabId) {
    this.activeTabId = tabId;
  }
}

async function runSuite() {
  console.log('=============================================================');
  console.log('🧪 RANCANGLOKA — LOKAMEDIA MULTI-PROVIDER TEST SUITE');
  console.log('=============================================================\n');

  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // --- Test 1: Rule 1: ChatGPT-only session ---
  console.log('--- Test Suite 1: Provider Selection Rules (1 to 5) ---');
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 101, url: 'https://chatgpt.com/c/project', status: 'complete' }
    ]);
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });
    const res = await detector.detectAndSelectProvider();

    assert.equal(res.status, DETECTOR_STATUS.SELECTED);
    assert.equal(res.provider, PROVIDER_CHATGPT);
    assert.equal(res.tab.id, 101);
    assert.equal(res.ruleApplied, 'RULE_1_ONLY_CHATGPT');
    pass('Rule 1: If only ChatGPT is open, selects CHATGPT_BROWSER');
  }

  // --- Test 2: Rule 2: Gemini-only session ---
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 202, url: 'https://gemini.google.com/app', status: 'complete' }
    ]);
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });
    const res = await detector.detectAndSelectProvider();

    assert.equal(res.status, DETECTOR_STATUS.SELECTED);
    assert.equal(res.provider, PROVIDER_GEMINI);
    assert.equal(res.tab.id, 202);
    assert.equal(res.ruleApplied, 'RULE_2_ONLY_GEMINI');
    pass('Rule 2: If only Gemini is open, selects GEMINI_BROWSER');
  }

  // --- Test 3: Rule 3: Both available with active ChatGPT tab ---
  {
    const chromeMock = new MockChromeMultiApi(
      [
        { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete' },
        { id: 202, url: 'https://gemini.google.com/app', status: 'complete' }
      ],
      101 // Tab 101 is active in foreground
    );
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });
    const res = await detector.detectAndSelectProvider();

    assert.equal(res.status, DETECTOR_STATUS.SELECTED);
    assert.equal(res.provider, PROVIDER_CHATGPT);
    assert.equal(res.tab.id, 101);
    assert.equal(res.ruleApplied, 'RULE_3_FOREGROUND_PREFERENCE');
    pass('Rule 3A: When both are open and ChatGPT is foreground, prefers CHATGPT_BROWSER');
  }

  // --- Test 4: Rule 3: Both available with active Gemini tab ---
  {
    const chromeMock = new MockChromeMultiApi(
      [
        { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete' },
        { id: 202, url: 'https://gemini.google.com/app', status: 'complete' }
      ],
      202 // Tab 202 is active in foreground
    );
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });
    const res = await detector.detectAndSelectProvider();

    assert.equal(res.status, DETECTOR_STATUS.SELECTED);
    assert.equal(res.provider, PROVIDER_GEMINI);
    assert.equal(res.tab.id, 202);
    assert.equal(res.ruleApplied, 'RULE_3_FOREGROUND_PREFERENCE');
    pass('Rule 3B: When both are open and Gemini is foreground, prefers GEMINI_BROWSER');
  }

  // --- Test 5: Rule 4: Ambiguous foreground tab ---
  {
    const chromeMock = new MockChromeMultiApi(
      [
        { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete' },
        { id: 202, url: 'https://gemini.google.com/app', status: 'complete' },
        { id: 999, url: 'http://localhost:4321/admin', status: 'complete' }
      ],
      999 // Localhost is active, neither provider is foreground
    );
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });
    const res = await detector.detectAndSelectProvider();

    assert.equal(res.status, DETECTOR_STATUS.AMBIGUOUS_SELECTION);
    assert.equal(res.provider, null);
    assert.equal(res.candidates.length, 2);
    assert.equal(res.ruleApplied, 'RULE_4_AMBIGUOUS_SELECTION');
    pass('Rule 4: When both exist but neither is foreground, returns AMBIGUOUS_SELECTION');
  }

  // --- Test 6: Rule 5: Neither available ---
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 301, url: 'https://github.com/rancangloka', status: 'complete' }
    ]);
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });
    const res = await detector.detectAndSelectProvider();

    assert.equal(res.status, DETECTOR_STATUS.WAITING_FOR_BROWSER);
    assert.equal(res.candidates.length, 0);
    assert.equal(res.ruleApplied, 'RULE_5_NO_PROVIDERS');
    pass('Rule 5: When neither is open, enters WAITING_FOR_BROWSER');
  }

  // --- Test 7: Strict origin validation ---
  console.log('--- Test Suite 2: Security & Origin Validation ---');
  {
    const detector = new BrowserProviderDetector({});
    assert.equal(detector.isPermittedOrigin('https://chatgpt.com/c/123', PERMITTED_ORIGINS[PROVIDER_CHATGPT]), true);
    assert.equal(detector.isPermittedOrigin('https://gemini.google.com/app', PERMITTED_ORIGINS[PROVIDER_GEMINI]), true);

    // Spoofed & phishing subdomains must be strictly rejected
    assert.equal(detector.isPermittedOrigin('https://chatgpt.com.attacker.com', PERMITTED_ORIGINS[PROVIDER_CHATGPT]), false);
    assert.equal(detector.isPermittedOrigin('https://gemini.google.com.phishing.net', PERMITTED_ORIGINS[PROVIDER_GEMINI]), false);
    assert.equal(detector.isPermittedOrigin('http://chatgpt.com', PERMITTED_ORIGINS[PROVIDER_CHATGPT]), false); // Non-HTTPS rejected
    assert.equal(detector.isPermittedOrigin('javascript:alert(1)', PERMITTED_ORIGINS[PROVIDER_CHATGPT]), false);
    pass('Strict origin validation permits only exact https://chatgpt.com and https://gemini.google.com origins');
  }

  // --- Test 8: Provider Locking ---
  console.log('--- Test Suite 3: Locking & State Stability Invariants ---');
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete' },
      { id: 202, url: 'https://gemini.google.com/app', status: 'complete' }
    ]);
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });

    // Lock job to ChatGPT
    await detector.lockProviderForJob('job_123', PROVIDER_CHATGPT, 101);

    // Verify lock holds
    const verified = await detector.verifyJobLock('job_123', PROVIDER_CHATGPT);
    assert.equal(verified.providerId, PROVIDER_CHATGPT);
    assert.equal(verified.tabId, 101);

    // Attempting to switch mid-job must reject with PROVIDER_SWITCH_LOCKED
    await assert.rejects(
      async () => detector.verifyJobLock('job_123', PROVIDER_GEMINI),
      (err) => err.code === DETECTOR_STATUS.SWITCH_LOCKED
    );

    await assert.rejects(
      async () => detector.lockProviderForJob('job_123', PROVIDER_GEMINI, 202),
      (err) => err.code === DETECTOR_STATUS.SWITCH_LOCKED
    );
    pass('Provider lock strictly prevents silent mid-job provider switching (PROVIDER_SWITCH_LOCKED)');
  }

  // --- Test 9: Browser Disconnect Fail-Closed ---
  console.log('--- Test Suite 4: Failure Handling & Bounded Retries ---');
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete' }
    ]);
    const detector = new BrowserProviderDetector({ chromeApi: chromeMock, storage });

    await detector.lockProviderForJob('job_disconnect', PROVIDER_CHATGPT, 101);

    // Simulate tab closing mid-job
    chromeMock.closeTab(101);

    await assert.rejects(
      async () => detector.verifyJobLock('job_disconnect', PROVIDER_CHATGPT),
      (err) => err.code === DETECTOR_STATUS.BROWSER_DISCONNECTED
    );
    pass('Closing locked provider tab mid-job fails closed immediately with BROWSER_DISCONNECTED');
  }

  // --- Test 10: Login Expiry Detection ---
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 202, url: 'https://gemini.google.com/app', status: 'complete', isAuthRequired: true }
    ]);
    const orchestrator = new MultiProviderOrchestrator({ chromeApi: chromeMock, storage });

    const job = {
      job_id: 'job_auth_test',
      prompt: 'Test prompt',
      visual_brief: { storytelling_class: 'ATMOSPHERIC_HERO' }
    };

    await assert.rejects(
      async () => orchestrator.prepareJob(job),
      (err) => err.code === DETECTOR_STATUS.AUTH_REQUIRED
    );
    pass('Session expiry / login screen triggers AUTH_REQUIRED and safely stops execution');
  }

  // --- Test 11: Bounded Retries & No Infinite Loops ---
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete', simulateFailure: true }
    ]);
    const orchestrator = new MultiProviderOrchestrator({ chromeApi: chromeMock, storage });

    const job = {
      job_id: 'job_retry_test',
      controlled_run_once: true,
      prompt: 'Retry test prompt'
    };

    await assert.rejects(
      async () => orchestrator.executeJob(job),
      (err) => {
        assert.equal(err.code, 'RETRY_CEILING_REACHED');
        assert.equal(err.attempts, MAX_PROVIDER_RETRIES);
        return true;
      }
    );
    pass(`Transient failures strictly halt at retry ceiling (${MAX_PROVIDER_RETRIES} attempts); zero infinite loops`);
  }

  // --- Test 12: Technical Diagram vs Photorealistic Routing ---
  console.log('--- Test Suite 5: Editorial Content Routing ---');
  {
    const chromeMock = new MockChromeMultiApi([
      { id: 101, url: 'https://chatgpt.com/c/chat', status: 'complete' }
    ]);
    const orchestrator = new MultiProviderOrchestrator({ chromeApi: chromeMock, storage });

    const diagramJob = {
      job_id: 'job_diagram_1',
      prompt: 'Technical cutaway',
      visual_brief: { storytelling_class: 'SECTION_DETAIL' }
    };
    const prepDiagram = await orchestrator.prepareJob(diagramJob);
    assert.equal(prepDiagram.isTechnicalDiagram, true);
    assert.equal(prepDiagram.recommendation, 'DETERMINISTIC_SVG_OR_CAD_PREFERRED');

    const photoJob = {
      job_id: 'job_photo_1',
      prompt: 'Exterior shot',
      visual_brief: { storytelling_class: 'ATMOSPHERIC_HERO' }
    };
    const prepPhoto = await orchestrator.prepareJob(photoJob);
    assert.equal(prepPhoto.isTechnicalDiagram, false);
    assert.equal(prepPhoto.recommendation, 'PHOTOREALISTIC_BROWSER_APPROVED');
    pass('Technical diagrams are routed to DETERMINISTIC_SVG_OR_CAD_PREFERRED while photos use browser generation');
  }

  console.log('\n=============================================================');
  console.log(`✅ ALL ${testCount} LOKAMEDIA MULTI-PROVIDER TESTS PASSED!`);
  console.log('=============================================================\n');
}

runSuite().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
