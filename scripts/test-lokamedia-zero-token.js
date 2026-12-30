import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateDeviceRequest, isLocalDevLoopbackRequest } from '../src/lib/media/device-auth.ts';
import { ApiClient } from '../extensions/lokamedia/src/api-client.js';
import { ExtensionStorage } from '../extensions/lokamedia/src/storage.js';
import {
  collectDiagnosticSnapshot,
  formatDiagnosticSnapshotText
} from '../extensions/lokamedia/src/diagnostic-snapshot.js';
import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';
import { EXTENSION_VERSION } from '../extensions/lokamedia/src/constants.js';

function makeMockDb() {
  return {
    prepare: () => ({
      bind: () => ({
        first: async () => null,
        run: async () => ({ success: true }),
        all: async () => ({ results: [] })
      })
    })
  };
}

// ---------------------------------------------------------------------------
// TEST 1: Local tokenless loopback validation
// ---------------------------------------------------------------------------
test('1. Local tokenless loopback request is accepted with media:device scope', async () => {
  const req = new Request('http://localhost:4321/api/internal/v1/media/jobs', {
    method: 'GET',
    headers: {
      'Host': 'localhost:4321',
      'X-RL-Dev-Mode': 'tokenless',
      'X-RL-Device-Id': 'dev_custom_operator'
    }
  });

  const auth = await authenticateDeviceRequest(req, makeMockDb(), { ENVIRONMENT: 'development' });
  assert.equal(auth.authenticated, true);
  assert.equal(auth.deviceId, 'dev_custom_operator');
  assert.equal(auth.scope, 'media:device');
});

// ---------------------------------------------------------------------------
// TEST 2: Production safety - rejection of tokenless requests
// ---------------------------------------------------------------------------
test('2. Production rejects tokenless requests even if dev headers are sent', async () => {
  // Test 2a: Cloudflare edge header present (proves edge deployment)
  const reqWithCf = new Request('http://localhost:4321/api/internal/v1/media/jobs', {
    method: 'GET',
    headers: {
      'Host': 'localhost:4321',
      'X-RL-Dev-Mode': 'tokenless',
      'CF-Ray': '8d2a1b9c-production'
    }
  });
  const authCf = await authenticateDeviceRequest(reqWithCf, makeMockDb(), { ENVIRONMENT: 'development' });
  assert.equal(authCf.authenticated, false);
  assert.equal(authCf.statusCode, 401);

  // Test 2b: Environment is production
  const reqProdEnv = new Request('http://localhost:4321/api/internal/v1/media/jobs', {
    method: 'GET',
    headers: {
      'Host': 'localhost:4321',
      'X-RL-Dev-Mode': 'tokenless'
    }
  });
  const authProd = await authenticateDeviceRequest(reqProdEnv, makeMockDb(), { ENVIRONMENT: 'production' });
  assert.equal(authProd.authenticated, false);
  assert.equal(authProd.statusCode, 401);

  // Test 2c: Non-loopback Host (e.g. public domain)
  const reqRemoteHost = new Request('https://rancangloka.com/api/internal/v1/media/jobs', {
    method: 'GET',
    headers: {
      'Host': 'rancangloka.com',
      'X-RL-Dev-Mode': 'tokenless'
    }
  });
  const authRemote = await authenticateDeviceRequest(reqRemoteHost, makeMockDb(), { ENVIRONMENT: 'development' });
  assert.equal(authRemote.authenticated, false);
  assert.equal(authRemote.statusCode, 401);
});

// ---------------------------------------------------------------------------
// TEST 3: ApiClient automatically emits tokenless headers for local environment
// ---------------------------------------------------------------------------
test('3. ApiClient emits tokenless dev headers only when targeting local backend without token', () => {
  const localClient = new ApiClient({
    baseUrl: 'http://localhost:4321',
    deviceToken: '',
    environment: 'local'
  });

  const localHeaders = localClient.headers();
  assert.equal(localHeaders['X-RL-Dev-Mode'], 'tokenless');
  assert.equal(localHeaders['X-RL-Device-Id'], 'dev_local_tokenless');
  assert.equal(localHeaders.Authorization, undefined);

  // When a token is provided in local, it uses the token
  const localTokenClient = new ApiClient({
    baseUrl: 'http://localhost:4321',
    deviceToken: 'token_explicit_local',
    environment: 'local'
  });
  const localWithTokenHeaders = localTokenClient.headers();
  assert.equal(localWithTokenHeaders.Authorization, 'Bearer token_explicit_local');
  assert.equal(localWithTokenHeaders['X-RL-Dev-Mode'], undefined);

  // In production without token, it does NOT send tokenless headers
  const prodClient = new ApiClient({
    baseUrl: 'https://rancangloka.com',
    deviceToken: '',
    environment: 'production'
  });
  const prodHeaders = prodClient.headers();
  assert.equal(prodHeaders.Authorization, undefined);
  assert.equal(prodHeaders['X-RL-Dev-Mode'], undefined);
});

// ---------------------------------------------------------------------------
// TEST 4: Diagnostic snapshot accuracy in tokenless mode
// ---------------------------------------------------------------------------
test('4. Diagnostic snapshot accurately reflects LOCAL_DEV_TOKENLESS_POLLING and zero token blocker', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();
  await storage.switchEnvironment('local');

  const state = await storage.readState();
  assert.equal(state.config.deviceToken, '');

  const snapshot = await collectDiagnosticSnapshot({ state });
  assert.equal(snapshot.server.device_token_configured, false);
  assert.equal(snapshot.server.backend_queue_sync, 'LOCAL_DEV_TOKENLESS_POLLING');

  const text = formatDiagnosticSnapshotText(snapshot);
  assert.ok(text.includes('LOCAL_DEV_TOKENLESS_POLLING'));
  assert.ok(!text.includes('LOCAL_DEVICE_TOKEN_UNCONFIGURED'));
});

// ---------------------------------------------------------------------------
// TEST 5: Controller runOnce gate permits local tokenless execution
// ---------------------------------------------------------------------------
test('5. Controller runOnce gate accepts local dev without deviceToken', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();
  await storage.switchEnvironment('local');

  await storage.update((state) => {
    state.config.enabled = true;
    state.config.deviceToken = ''; // No token!
    state.provider.gemini = {
      tab_status: 'connected',
      auth_state: 'AUTHENTICATED',
      dom_status: 'SUPPORTED',
      composer_status: 'ready'
    };
    state.locks.providerLock = { providerId: 'GEMINI_BROWSER' };
    state.jobs = {
      mjob_art4: {
        job_id: 'mjob_art4_inline_material_comparison',
        article_id: 4,
        role: 'inline',
        slot_key: 'inline_1',
        prompt: 'test prompt',
        status: 'QUEUED',
        local_state: 'QUEUED'
      }
    };
  });

  const { MockProviderAdapter } = await import('../extensions/lokamedia/src/mock-provider.js');

  const controller = new LokaMediaController({
    apiClient: new ApiClient({
      baseUrl: 'http://localhost:4321',
      deviceToken: '',
      environment: 'local'
    }),
    storage,
    provider: new MockProviderAdapter()
  });

  const result = await controller.runOnce({ jobId: 'mjob_art4_inline_material_comparison' });
  // Result passes credential gate without DEVICE_CREDENTIAL_REQUIRED failure
  assert.notEqual(result?.error, 'DEVICE_CREDENTIAL_REQUIRED');
});

// ---------------------------------------------------------------------------
// TEST 6: Historical canary preservation and explicit Article 4 selection
// ---------------------------------------------------------------------------
test('6. Historical canary in RESULT READY is preserved; selecting Article 4 unmasks prompt', async () => {
  const { getJobWorkflowDetails } = await import('../extensions/lokamedia/src/popup-core.js');

  const canaryId = 'mjob_canary_approval_production';
  const art4Id = 'mjob_art4_inline_material_comparison';

  const state = {
    jobs: {
      [canaryId]: {
        job_id: canaryId,
        article_title: 'Canary Test',
        local_state: 'CAPTURED',
        blob_key: 'blob_canary_123',
        sha256: 'abc123sha'
      },
      [art4Id]: {
        job_id: art4Id,
        article_title: 'Atap Metal vs Genteng Beton',
        role: 'inline',
        slot_key: 'inline_material_comparison_1',
        prompt: 'A close-up documentary photo comparing modern metal roofing...',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: new Date(Date.now() + 300000).toISOString()
      }
    },
    selectedJobId: null // No explicit selection initially
  };

  const provider = {
    target_state: 'LOCKED',
    bound_tab_id: 123,
    tab_status: 'connected',
    auth_state: 'AUTHENTICATED',
    dom_status: 'SUPPORTED',
    composer_status: 'ready',
    provider_lane: 'idle',
    provider_origin: 'https://gemini.google.com'
  };

  // Unselected: Canary job in RESULT READY takes precedence
  const workflowDefault = getJobWorkflowDetails(state, provider);
  assert.equal(workflowDefault.job_id, canaryId);
  assert.equal(workflowDefault.stage, 'RESULT READY');
  assert.equal(workflowDefault.can_send, false);

  // Now operator explicitly selects Article 4 from dropdown
  state.selectedJobId = art4Id;
  const workflowSelected = getJobWorkflowDetails(state, provider);
  assert.equal(workflowSelected.job_id, art4Id);
  assert.equal(workflowSelected.stage, 'PROMPT READY');
  assert.equal(workflowSelected.can_send, true);
});

// ---------------------------------------------------------------------------
// TEST 7: Send to Gemini enablement & zero automatic dispatch invariant
// ---------------------------------------------------------------------------
test('7. Send to Gemini enables only when locked and ready; never dispatches automatically', async () => {
  const { getJobWorkflowDetails } = await import('../extensions/lokamedia/src/popup-core.js');
  const { evaluateButtonMatrix } = await import('../extensions/lokamedia/src/diagnostic-snapshot.js');

  const art4Id = 'mjob_art4_inline_material_comparison';
  const state = {
    selectedJobId: art4Id,
    jobs: {
      [art4Id]: {
        job_id: art4Id,
        article_title: 'Atap Metal vs Genteng Beton',
        role: 'inline',
        slot_key: 'inline_material_comparison_1',
        prompt: 'Comparison photo...',
        status: 'LEASED',
        local_state: 'LEASED',
        lease_owner: 'dev_local_tokenless',
        lease_expires_at: new Date(Date.now() + 300000).toISOString()
      }
    }
  };

  // Case A: Gemini tab is UNBOUND / NOT LOCKED
  const unboundProvider = {
    target_state: 'UNBOUND',
    tab_status: 'connected',
    auth_state: 'AUTHENTICATED',
    dom_status: 'SUPPORTED',
    composer_status: 'ready',
    provider_lane: 'idle',
    provider_origin: 'https://gemini.google.com'
  };
  const workflowUnbound = getJobWorkflowDetails(state, unboundProvider);
  assert.equal(workflowUnbound.can_send, false);
  const matrixUnbound = evaluateButtonMatrix({
    state,
    workflow: workflowUnbound,
    currentJob: state.jobs[art4Id],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: unboundProvider
  });
  const sendBtnUnbound = matrixUnbound.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtnUnbound.enabled, false);

  // Case B: Gemini tab is LOCKED and composer is READY
  const readyProvider = {
    target_state: 'LOCKED',
    bound_tab_id: 42,
    tab_status: 'connected',
    auth_state: 'AUTHENTICATED',
    dom_status: 'SUPPORTED',
    composer_status: 'ready',
    provider_lane: 'idle',
    provider_origin: 'https://gemini.google.com'
  };
  const workflowReady = getJobWorkflowDetails(state, readyProvider);
  assert.equal(workflowReady.can_send, true);
  const matrixReady = evaluateButtonMatrix({
    state,
    workflow: workflowReady,
    currentJob: state.jobs[art4Id],
    authProvider: { activeProviderKey: 'gemini', providerName: 'Gemini' },
    pStatus: readyProvider
  });
  const sendBtnReady = matrixReady.find((b) => b.control_id === 'send_to_provider');
  assert.equal(sendBtnReady.enabled, true);
  assert.equal(sendBtnReady.visible_label, 'Send to Gemini');

  // Safety Invariant: button enablement is passive; zero network mutations occurred
  assert.equal(state.jobs[art4Id].local_state, 'LEASED');
});

// ---------------------------------------------------------------------------
// TEST 8: Live Article 4 job discovery via local tokenless API
// ---------------------------------------------------------------------------
test('8. Live local Astro media API returns mjob_art4_inline_material_comparison tokenless', async () => {
  const client = new ApiClient({
    baseUrl: 'http://localhost:4321',
    deviceToken: '',
    environment: 'local'
  });

  const response = await client.listJobs({ status: 'all', limit: 20 });
  assert.ok(Array.isArray(response.jobs), 'Expected jobs array from local Astro server');
  const art4 = response.jobs.find((j) => j.job_id === 'mjob_art4_inline_material_comparison');
  assert.ok(art4, 'Article 4 pilot job mjob_art4_inline_material_comparison must be present in local queue');
  assert.equal(art4.role, 'inline');
  assert.equal(art4.slot_key, 'inline_material_comparison_1');
  assert.ok(['QUEUED', 'LEASED'].includes(art4.status));
});

