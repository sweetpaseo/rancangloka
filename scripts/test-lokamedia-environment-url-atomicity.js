import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const extensionRoot = path.join(repoRoot, 'extensions', 'lokamedia');

import {
  EXTENSION_VERSION,
  detectEnvironment,
  getCanonicalEnvironmentUrl,
  isUrlConsistentWithEnvironment,
  BACKEND_ENVIRONMENTS
} from '../extensions/lokamedia/src/constants.js';
import {
  ExtensionStorage,
  MemoryStorageArea,
  createDefaultEnvironmentProfile,
  sanitizeEnvironmentProfiles,
  migrateLegacyOperationalState
} from '../extensions/lokamedia/src/storage.js';
import { ApiClient } from '../extensions/lokamedia/src/api-client.js';
import {
  collectDiagnosticSnapshot,
  formatDiagnosticSnapshotText
} from '../extensions/lokamedia/src/diagnostic-snapshot.js';
import { EXPECTED_LOKAMEDIA_EXTENSION_VERSION } from '../src/lib/media/version.ts';

function makeArticle4Job() {
  return {
    job_id: 'mjob_art4_inline_material_comparison',
    article_id: 4,
    article_title: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    article_slug: 'atap-metal-vs-genteng-beton-tropis',
    role: 'inline',
    slot_key: 'inline_material_comparison_1',
    prompt: 'A close-up documentary photo comparing modern zinc-aluminium metal roofing sheets against natural grey concrete roof tiles.',
    status: 'QUEUED',
    local_state: 'QUEUED',
    priority: 200,
    aspect_ratio: '16:9',
    target_width: 1200,
    target_height: 675
  };
}

function makeCanaryJob() {
  return {
    job_id: 'mjob_canary_approval_production',
    article_id: 1,
    article_title: 'LOKAMEDIA APPROVAL CANARY — PRODUCTION',
    article_slug: 'lokamedia-canary-test',
    role: 'featured',
    slot_key: 'featured',
    prompt: 'Photorealistic editorial test image for canary validation.',
    status: 'QUEUED',
    local_state: 'CAPTURED',
    blob_key: 'blob_canary_prod_001',
    sha256: '9f83c6134b22c7104b2b8c9d945a05b33100b467a80b06b23b6b19d5c48b7f21',
    mime: 'image/png',
    width: 1792,
    height: 1024,
    size: 245000,
    captured_at: '2026-10-18T10:00:00.000Z'
  };
}

// ---------------------------------------------------------------------------
// TEST 1: Production -> Local Atomic Environment Switch
// ---------------------------------------------------------------------------
test('1. Production -> Local atomic environment switch isolates URL, token and jobs', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Setup initial production state
  await storage.update((state) => {
    state.activeEnvironment = 'production';
    state.config.serverBaseUrl = 'https://rancangloka.com';
    state.config.deviceToken = 'token_prod_secret_123';
    state.config.deviceId = 'dev_production_operator';
    state.jobs = {
      mjob_canary_approval_production: makeCanaryJob()
    };
    state.jobApprovals = {
      mjob_canary_approval_production: { approved: true, at: '2026-10-18T12:00:00Z' }
    };
    state.selectedJobId = 'mjob_canary_approval_production';
  });

  // Switch to LOCAL
  const switchedState = await storage.switchEnvironment('local');

  // Invariant 1: activeEnvironment is strictly 'local'
  assert.equal(switchedState.activeEnvironment, 'local');
  // Invariant 2: serverBaseUrl is strictly 'http://localhost:4321', NEVER production
  assert.equal(switchedState.config.serverBaseUrl, 'http://localhost:4321');
  assert.equal(detectEnvironment(switchedState.config.serverBaseUrl), 'local');
  // Invariant 3: Production token is not active in local
  assert.equal(switchedState.config.deviceToken, '');
  // Invariant 4: Production canary is isolated out of local active queue
  assert.deepEqual(switchedState.jobs, {});
  assert.equal(switchedState.selectedJobId, null);

  // Invariant 5: Production profile safely retains production credentials and jobs
  const prodProfile = switchedState.environmentProfiles.production;
  assert.equal(prodProfile.serverBaseUrl, 'https://rancangloka.com');
  assert.equal(prodProfile.deviceToken, 'token_prod_secret_123');
  assert.ok(prodProfile.jobs.mjob_canary_approval_production);
  assert.ok(prodProfile.jobApprovals.mjob_canary_approval_production);
});

// ---------------------------------------------------------------------------
// TEST 2: Local -> Production Atomic Environment Switch
// ---------------------------------------------------------------------------
test('2. Local -> Production atomic environment switch isolates URL, token and jobs', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Configure local profile with Article 4 job
  await storage.update((state) => {
    state.activeEnvironment = 'local';
    state.config.serverBaseUrl = 'http://localhost:4321';
    state.config.deviceToken = 'token_local_dev_456';
    state.jobs = {
      mjob_art4_inline_material_comparison: makeArticle4Job()
    };
    state.selectedJobId = 'mjob_art4_inline_material_comparison';
  });

  // Switch to PRODUCTION
  const switchedState = await storage.switchEnvironment('production');

  // Invariant 1: activeEnvironment is 'production'
  assert.equal(switchedState.activeEnvironment, 'production');
  // Invariant 2: serverBaseUrl is 'https://rancangloka.com'
  assert.equal(switchedState.config.serverBaseUrl, 'https://rancangloka.com');
  assert.equal(detectEnvironment(switchedState.config.serverBaseUrl), 'production');
  // Invariant 3: Article 4 is NOT in production active queue
  assert.equal(switchedState.jobs.mjob_art4_inline_material_comparison, undefined);

  // Invariant 4: Local profile retained Article 4 cleanly
  const localProfile = switchedState.environmentProfiles.local;
  assert.equal(localProfile.serverBaseUrl, 'http://localhost:4321');
  assert.equal(localProfile.deviceToken, 'token_local_dev_456');
  assert.ok(localProfile.jobs.mjob_art4_inline_material_comparison);
  assert.equal(localProfile.selectedJobId, 'mjob_art4_inline_material_comparison');
});

// ---------------------------------------------------------------------------
// TEST 3: Existing Storage Migration & Contamination Recovery
// ---------------------------------------------------------------------------
test('3. Migration safely recovers pre-v0.1.21 storage and purges v0.1.21 contaminated local profiles', async () => {
  // Case A: Pre-v0.1.21 storage (no environmentProfiles, configured to production)
  const legacyStorage = new ExtensionStorage(new MemoryStorageArea({
    lokamediaState: {
      schemaVersion: 1,
      config: {
        serverBaseUrl: 'https://rancangloka.com',
        deviceToken: 'legacy_prod_token_789',
        deviceId: 'dev_legacy_operator'
      },
      jobs: {
        mjob_canary: makeCanaryJob()
      }
    }
  }));

  const migratedStateA = await legacyStorage.initialize();
  assert.equal(migratedStateA.activeEnvironment, 'production');
  assert.equal(migratedStateA.config.serverBaseUrl, 'https://rancangloka.com');
  assert.equal(migratedStateA.environmentProfiles.production.deviceToken, 'legacy_prod_token_789');
  assert.ok(migratedStateA.environmentProfiles.production.jobs.mjob_canary);
  // Local profile initialized to pristine local defaults
  assert.equal(migratedStateA.environmentProfiles.local.serverBaseUrl, 'http://localhost:4321');
  assert.equal(migratedStateA.environmentProfiles.local.deviceToken, '');
  assert.deepEqual(migratedStateA.environmentProfiles.local.jobs, {});

  // Case B: Real operator snapshot reproduction: v0.1.21 contaminated state
  // activeEnvironment was 'local', but serverBaseUrl was 'https://rancangloka.com'
  const contaminatedState = {
    schemaVersion: 2,
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'https://rancangloka.com',
      deviceToken: 'prod_token_operator_abc',
      deviceId: 'dev_local_human_operator_v3'
    },
    environmentProfiles: {
      local: {
        environment: 'local',
        serverBaseUrl: 'https://rancangloka.com', // Contaminated!
        deviceToken: 'prod_token_operator_abc',
        deviceId: 'dev_local_human_operator_v3',
        jobs: {
          mjob_canary_in_local: makeCanaryJob()
        }
      },
      staging: createDefaultEnvironmentProfile('staging'),
      production: createDefaultEnvironmentProfile('production')
    },
    jobs: {
      mjob_canary_in_local: makeCanaryJob()
    }
  };

  const contaminatedStorage = new ExtensionStorage(new MemoryStorageArea({
    lokamediaState: contaminatedState
  }));

  const healedState = await contaminatedStorage.initialize();

  // Invariant: LOCAL must NEVER retain or use the PRODUCTION backend URL
  assert.equal(healedState.activeEnvironment, 'local');
  assert.equal(healedState.config.serverBaseUrl, 'http://localhost:4321');
  assert.equal(healedState.environmentProfiles.local.serverBaseUrl, 'http://localhost:4321');
  assert.equal(healedState.environmentProfiles.local.deviceToken, '');
  assert.deepEqual(healedState.environmentProfiles.local.jobs, {});

  // Invariant: Production data recovered into production profile
  assert.equal(healedState.environmentProfiles.production.serverBaseUrl, 'https://rancangloka.com');
  assert.equal(healedState.environmentProfiles.production.deviceToken, 'prod_token_operator_abc');
  assert.ok(healedState.environmentProfiles.production.jobs.mjob_canary_in_local);
});

// ---------------------------------------------------------------------------
// TEST 4: Browser Restart Persistence
// ---------------------------------------------------------------------------
test('4. Browser restart preserves active environment, profile URLs and partitioned jobs', async () => {
  const sharedArea = new MemoryStorageArea();
  const session1 = new ExtensionStorage(sharedArea);
  await session1.initialize();

  // Operator switches to local and configures local device token
  await session1.switchEnvironment('local');
  await session1.saveConfig({ deviceToken: 'token_persisted_local_dev' });
  await session1.update((state) => {
    state.jobs = { mjob_art4: makeArticle4Job() };
    state.selectedJobId = 'mjob_art4';
  });

  // Simulate browser restart by instantiating new ExtensionStorage on the same area
  const session2 = new ExtensionStorage(sharedArea);
  const reloadedState = await session2.readState();

  assert.equal(reloadedState.activeEnvironment, 'local');
  assert.equal(reloadedState.config.serverBaseUrl, 'http://localhost:4321');
  assert.equal(reloadedState.config.deviceToken, 'token_persisted_local_dev');
  assert.ok(reloadedState.jobs.mjob_art4);
  assert.equal(reloadedState.selectedJobId, 'mjob_art4');
  assert.equal(reloadedState.extension_version, EXTENSION_VERSION);
});

// ---------------------------------------------------------------------------
// TEST 5: Missing Token Behavior (Local Tokenless vs Production Paused)
// ---------------------------------------------------------------------------
test('5. Missing token: Local environment allows tokenless polling; Production pauses queue synchronization', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();
  await storage.switchEnvironment('local');

  const state = await storage.readState();
  assert.equal(state.activeEnvironment, 'local');
  assert.equal(state.config.deviceToken, '');

  const localSnapshot = await collectDiagnosticSnapshot({ state });
  assert.equal(localSnapshot.server.device_token_configured, false);
  assert.equal(localSnapshot.server.backend_queue_sync, 'LOCAL_DEV_TOKENLESS_POLLING');
  assert.equal(localSnapshot.server.configured_environment, 'local');
  assert.equal(localSnapshot.server.actual_http_destination, 'http://localhost:4321');
  assert.equal(localSnapshot.server.environment_consistency, 'CONSISTENT');

  // Verify that in Production without token, sync is strictly paused
  await storage.switchEnvironment('production');
  const prodState = await storage.readState();
  assert.equal(prodState.activeEnvironment, 'production');
  assert.equal(prodState.config.deviceToken, '');

  const prodSnapshot = await collectDiagnosticSnapshot({ state: prodState });
  assert.equal(prodSnapshot.server.device_token_configured, false);
  assert.equal(prodSnapshot.server.backend_queue_sync, 'PAUSED_MISSING_DEVICE_TOKEN');
  assert.equal(prodSnapshot.server.configured_environment, 'production');
  assert.equal(prodSnapshot.server.actual_http_destination, 'https://rancangloka.com');
  assert.equal(prodSnapshot.server.environment_consistency, 'CONSISTENT');
});

// ---------------------------------------------------------------------------
// TEST 6: Local Server Offline Handling
// ---------------------------------------------------------------------------
test('6. Local server offline fails gracefully without fallback to production', async () => {
  const mockFetch = async (url) => {
    throw new Error('connect ECONNREFUSED 127.0.0.1:4321');
  };

  const client = new ApiClient({
    baseUrl: 'http://localhost:4321',
    deviceToken: 'token_local_dev',
    environment: 'local',
    fetchImpl: mockFetch
  });

  await assert.rejects(
    async () => client.listJobs(),
    /ECONNREFUSED/
  );

  // Assert target URL remained http://localhost:4321 without falling back to production
  assert.equal(client.baseUrl, 'http://localhost:4321');
  assert.equal(client.environment, 'local');
});

// ---------------------------------------------------------------------------
// TEST 7: Environment / URL Mismatch Prevention & Diagnostic Blocker
// ---------------------------------------------------------------------------
test('7. Environment / URL mismatch fails closed across ApiClient, saveConfig, and diagnostic snapshot', async () => {
  // A. ApiClient fails closed if environment is local but URL is production
  const mismatchClient = new ApiClient({
    baseUrl: 'https://rancangloka.com',
    deviceToken: 'token_123',
    environment: 'local',
    fetchImpl: async () => assert.fail('Network request must never be dispatched on mismatch')
  });

  await assert.rejects(
    async () => mismatchClient.listJobs(),
    (err) => {
      assert.equal(err.code, 'ENVIRONMENT_URL_MISMATCH');
      assert.ok(err.message.includes("Configured environment is 'local' but target URL is 'https://rancangloka.com'"));
      return true;
    }
  );

  // B. saveConfig rejects mismatched serverBaseUrl
  const storage = ExtensionStorage.memory();
  await storage.initialize();
  await storage.switchEnvironment('local');

  await assert.rejects(
    async () => storage.saveConfig({ serverBaseUrl: 'https://rancangloka.com' }),
    /ENVIRONMENT_URL_MISMATCH/
  );

  // C. Diagnostic snapshot detects mismatch and flags it as Primary Blocker
  const mismatchedState = {
    ...(await storage.readState()),
    activeEnvironment: 'local',
    config: {
      serverBaseUrl: 'https://rancangloka.com',
      deviceToken: 'token_test'
    }
  };

  const snapshot = await collectDiagnosticSnapshot({ state: mismatchedState });
  assert.equal(snapshot.server.configured_environment, 'local');
  assert.equal(snapshot.server.actual_http_destination, 'https://rancangloka.com');
  assert.equal(snapshot.server.environment_consistency, 'MISMATCH_BLOCKER');
  assert.ok(snapshot.errors.environment_mismatch_blocker.includes('ENVIRONMENT_URL_MISMATCH'));

  const reportText = formatDiagnosticSnapshotText(snapshot);
  assert.ok(reportText.includes('Primary Blocker: ENVIRONMENT_URL_MISMATCH'));
  assert.ok(reportText.includes('Configured Environment: local'));
  assert.ok(reportText.includes('Actual HTTP Destination: https://rancangloka.com'));
  assert.ok(reportText.includes('Environment Consistency: MISMATCH_BLOCKER'));
});

// ---------------------------------------------------------------------------
// TEST 8: Zero Cross-Environment Job Contamination
// ---------------------------------------------------------------------------
test('8. Jobs, approvals, and queues remain strictly partitioned with zero cross-contamination', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Step 1: Put Article 4 in local
  await storage.switchEnvironment('local');
  await storage.update((state) => {
    state.jobs = {
      mjob_art4: makeArticle4Job()
    };
    state.jobApprovals = {
      mjob_art4: { approved: true, at: '2026-10-19T06:00:00Z' }
    };
    state.selectedJobId = 'mjob_art4';
  });

  // Step 2: Switch to production and put Canary job in production
  await storage.switchEnvironment('production');
  await storage.update((state) => {
    state.jobs = {
      mjob_canary: makeCanaryJob()
    };
    state.jobApprovals = {
      mjob_canary: { approved: false, at: null }
    };
    state.selectedJobId = 'mjob_canary';
  });

  // Verify production state
  const prodState = await storage.readState();
  assert.equal(prodState.jobs.mjob_art4, undefined, 'Article 4 must not leak into production');
  assert.ok(prodState.jobs.mjob_canary, 'Canary must be present in production');
  assert.equal(prodState.selectedJobId, 'mjob_canary');

  // Step 3: Switch back to local
  await storage.switchEnvironment('local');
  const localState = await storage.readState();
  assert.ok(localState.jobs.mjob_art4, 'Article 4 must be restored in local');
  assert.equal(localState.jobs.mjob_canary, undefined, 'Canary must not leak into local');
  assert.equal(localState.selectedJobId, 'mjob_art4');
  assert.equal(localState.jobApprovals.mjob_art4.approved, true);
  assert.equal(localState.config.serverBaseUrl, 'http://localhost:4321');
});
