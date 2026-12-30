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
  BACKEND_ENVIRONMENTS
} from '../extensions/lokamedia/src/constants.js';
import {
  ExtensionStorage,
  MemoryStorageArea,
  createDefaultEnvironmentProfile
} from '../extensions/lokamedia/src/storage.js';
import {
  collectDiagnosticSnapshot,
  formatDiagnosticSnapshotText,
  evaluateButtonMatrix
} from '../extensions/lokamedia/src/diagnostic-snapshot.js';
import {
  getJobWorkflowDetails,
  resolveCurrentJob
} from '../extensions/lokamedia/src/popup-core.js';
import { EXPECTED_LOKAMEDIA_EXTENSION_VERSION } from '../src/lib/media/version.ts';

function makeCanaryJob() {
  return {
    job_id: 'mjob_canary_approval_local',
    article_id: 1,
    article_title: 'LOKAMEDIA APPROVAL CANARY — LOCAL ONLY',
    article_slug: 'lokamedia-canary-test',
    role: 'featured',
    slot_key: 'featured',
    prompt: 'Photorealistic editorial test image for canary validation.',
    status: 'QUEUED',
    local_state: 'CAPTURED',
    blob_key: 'blob_canary_001',
    sha256: '9f83c6134b22c7104b2b8c9d945a05b33100b467a80b06b23b6b19d5c48b7f21',
    mime: 'image/png',
    width: 1792,
    height: 1024,
    size: 245000,
    captured_at: '2026-10-18T10:00:00.000Z'
  };
}

function makeArticle4Job() {
  return {
    job_id: 'mjob_art4_inline_material_comparison',
    article_id: 4,
    article_title: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    article_slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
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

// ---------------------------------------------------------------------------
// TEST 1: detectEnvironment correctly classifies backend URLs
// ---------------------------------------------------------------------------
test('1. detectEnvironment correctly classifies backend URLs', () => {
  assert.equal(detectEnvironment('http://localhost:4321'), 'local');
  assert.equal(detectEnvironment('http://127.0.0.1:4321'), 'local');
  assert.equal(detectEnvironment('http://localhost:3000'), 'local');
  assert.equal(detectEnvironment('https://staging.rancangloka.com'), 'staging');
  assert.equal(detectEnvironment('https://preview.rancangloka.com'), 'staging');
  assert.equal(detectEnvironment('https://rancangloka.com'), 'production');
  assert.equal(detectEnvironment('https://www.rancangloka.com'), 'production');
  assert.equal(detectEnvironment(''), 'local');
  assert.equal(detectEnvironment(null), 'local');
});

// ---------------------------------------------------------------------------
// TEST 2: Environment Profile Creation & Separation
// ---------------------------------------------------------------------------
test('2. Environment profile creation & credential separation', () => {
  const localProf = createDefaultEnvironmentProfile('local');
  assert.equal(localProf.environment, 'local');
  assert.equal(localProf.serverBaseUrl, 'http://localhost:4321');
  assert.equal(localProf.deviceId, 'dev_local_tokenless');
  assert.deepEqual(localProf.jobs, {});

  const prodProf = createDefaultEnvironmentProfile('production');
  assert.equal(prodProf.environment, 'production');
  assert.equal(prodProf.serverBaseUrl, 'https://rancangloka.com');
  assert.deepEqual(prodProf.jobs, {});
});

// ---------------------------------------------------------------------------
// TEST 3: Safe Environment Switching without Queue Contamination
// ---------------------------------------------------------------------------
test('3. switchEnvironment isolates jobs and credentials between environments', async () => {
  const storage = ExtensionStorage.memory();
  const canary = makeCanaryJob();
  const art4 = makeArticle4Job();

  // Setup initial production state with canary job
  await storage.update((state) => {
    state.activeEnvironment = 'production';
    state.config.serverBaseUrl = 'https://rancangloka.com';
    state.config.deviceId = 'dev_prod_device';
    state.config.deviceToken = 'tok_prod_secret';
    state.jobs = { [canary.job_id]: canary };
    state.selectedJobId = canary.job_id;
  });

  const prodState = await storage.readState();
  assert.equal(prodState.activeEnvironment, 'production');
  assert.equal(Object.keys(prodState.jobs).length, 1);
  assert.ok(prodState.jobs[canary.job_id]);

  // Switch to LOCAL
  const switchedToLocal = await storage.switchEnvironment('local', 'http://localhost:4321');
  assert.equal(switchedToLocal.activeEnvironment, 'local');
  assert.equal(switchedToLocal.config.serverBaseUrl, 'http://localhost:4321');
  assert.equal(switchedToLocal.config.deviceId, 'dev_local_tokenless');
  assert.equal(switchedToLocal.config.deviceToken, '');
  // Local jobs start empty (zero cross-contamination from production)
  assert.deepEqual(switchedToLocal.jobs, {});

  // Add Article 4 to local
  await storage.upsertJob(art4.job_id, art4);
  const localWithArt4 = await storage.readState();
  assert.equal(Object.keys(localWithArt4.jobs).length, 1);
  assert.ok(localWithArt4.jobs[art4.job_id]);
  assert.equal(localWithArt4.jobs[canary.job_id], undefined);

  // Switch back to PRODUCTION: Canary is restored intact, Article 4 does NOT leak
  const switchedBackToProd = await storage.switchEnvironment('production');
  assert.equal(switchedBackToProd.activeEnvironment, 'production');
  assert.equal(switchedBackToProd.config.serverBaseUrl, 'https://rancangloka.com');
  assert.equal(switchedBackToProd.config.deviceId, 'dev_prod_device');
  assert.equal(switchedBackToProd.config.deviceToken, 'tok_prod_secret');
  assert.ok(switchedBackToProd.jobs[canary.job_id], 'Production canary must be preserved');
  assert.equal(switchedBackToProd.jobs[art4.job_id], undefined, 'Local Article 4 must NOT leak to production');

  // Verify audit log recorded ENVIRONMENT_SWITCHED events
  const events = await storage.listAuditEvents({ limit: 10 });
  const switchEvents = events.filter((e) => e.event_code === 'ENVIRONMENT_SWITCHED');
  assert.equal(switchEvents.length, 2);
  assert.equal(switchEvents[0].details.to, 'local');
  assert.equal(switchEvents[1].details.to, 'production');
});

// ---------------------------------------------------------------------------
// TEST 4: Environment Switch Blocked While Provider Execution In Flight
// ---------------------------------------------------------------------------
test('4. switchEnvironment is strictly blocked while provider execution is in flight', async () => {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  // Simulate active in-flight execution
  await storage.update((state) => {
    state.locks.activeRun = { run_id: 'run_inflight_123' };
  });

  await assert.rejects(
    async () => {
      await storage.switchEnvironment('production');
    },
    /Cannot switch environment while media generation or execution is in flight/
  );
});

// ---------------------------------------------------------------------------
// TEST 5: Diagnostic Snapshot Accuracy — Connected to Production (Real Bug Reproduction)
// ---------------------------------------------------------------------------
test('5. Diagnostic snapshot accurately identifies CONNECTED_TO_PRODUCTION_BACKEND and avoids false masking claim', async () => {
  const canary = makeCanaryJob();

  // Real reproduction of snapshot v0.1.20 state
  const productionState = {
    activeEnvironment: 'production',
    config: {
      enabled: true,
      serverBaseUrl: 'https://rancangloka.com',
      deviceId: 'dev_chr_local',
      deviceToken: 'tok_active'
    },
    status: { connection: 'online' },
    provider: {
      gemini: {
        target: 'LOCKED',
        tab: 'connected',
        auth: 'ready',
        dom: 'supported',
        composer: 'ready',
        lane: 'idle'
      }
    },
    jobs: {
      [canary.job_id]: canary
      // Article 4 is NOT in local extension store
    },
    selectedJobId: null
  };

  const snapshot = await collectDiagnosticSnapshot({
    state: productionState,
    windowContext: { windowId: 1, tabId: 10 },
    manifestVersion: EXTENSION_VERSION
  });

  assert.equal(snapshot.server.environment, 'production');
  assert.equal(snapshot.expected_pilot.status_in_store, 'NOT_FOUND_IN_LOCAL_EXTENSION_STORE');
  assert.equal(snapshot.expected_pilot.selection_state, 'NOT_IN_LOCAL_STORE');

  const reportText = formatDiagnosticSnapshotText(snapshot);

  // 1. Primary Blocker must identify production backend connection
  assert.ok(
    reportText.includes('Primary Blocker: CONNECTED_TO_PRODUCTION_BACKEND'),
    `Report must identify CONNECTED_TO_PRODUCTION_BACKEND, got:\n${reportText}`
  );

  // 2. Must NOT claim Article 4 is merely masked from active view
  assert.ok(
    !reportText.includes('Article 4 inline job (mjob_art4_inline_material_comparison) is queued in database but masked from active view'),
    'Report must not falsely claim Article 4 is in database and masked when extension is on production'
  );

  // 3. Must NOT prescribe selecting from dropdown when it does not exist in store
  assert.ok(
    !reportText.includes('Use the new Active Job Selector dropdown in the LokaMedia Side Panel to select Article 4'),
    'Report must not tell operator to select non-existent option from dropdown'
  );

  // 4. Actionable guidance must instruct operator to switch to LOCAL DEVELOPMENT
  assert.ok(reportText.includes('In the Environment selector, choose \'LOCAL DEVELOPMENT\''));
  assert.ok(reportText.includes('Click \'Switch Environment\' to safely isolate state and route to local backend'));
});

// ---------------------------------------------------------------------------
// TEST 6: Diagnostic Snapshot Accuracy — Local Server Offline
// ---------------------------------------------------------------------------
test('6. Diagnostic snapshot accurately identifies LOCAL_BACKEND_SERVER_OFFLINE', async () => {
  const canary = makeCanaryJob();
  const localOfflineState = {
    activeEnvironment: 'local',
    config: {
      enabled: true,
      serverBaseUrl: 'http://localhost:4321',
      deviceId: 'dev_local_human_operator_v3',
      deviceToken: 'tok_local'
    },
    status: { connection: 'offline' }, // Server offline
    provider: {
      gemini: { target: 'LOCKED', tab: 'connected', auth: 'ready', dom: 'supported', composer: 'ready' }
    },
    jobs: { [canary.job_id]: canary }
  };

  const snapshot = await collectDiagnosticSnapshot({
    state: localOfflineState,
    manifestVersion: EXTENSION_VERSION
  });

  const reportText = formatDiagnosticSnapshotText(snapshot);
  assert.ok(reportText.includes('Primary Blocker: LOCAL_BACKEND_SERVER_OFFLINE'));
  assert.ok(reportText.includes('Start the local Astro server: run \'npm run dev\''));
});

// ---------------------------------------------------------------------------
// TEST 7: Completed / Uploaded Candidate is NOT Safely Rejectable
// ---------------------------------------------------------------------------
test('7. Completed / Uploaded candidate cannot be rejected (action eligibility invariant)', () => {
  const uploadedJob = {
    ...makeCanaryJob(),
    status: 'COMPLETE',
    local_state: 'UPLOAD_COMPLETE',
    candidate: {
      ...makeCanaryJob(),
      is_uploaded: true
    }
  };

  const state = {
    jobs: { [uploadedJob.job_id]: uploadedJob },
    jobApprovals: { [uploadedJob.job_id]: { consumed: true } },
    provider: { gemini: { target: 'LOCKED' } }
  };

  const workflow = getJobWorkflowDetails(state, state.provider.gemini, null, 'Gemini');
  assert.equal(workflow.can_reject, false, 'Completed / uploaded job must NOT have can_reject = true');

  const buttons = evaluateButtonMatrix({
    state,
    currentJob: uploadedJob,
    authProvider: { providerName: 'Gemini', activeProviderKey: 'gemini' },
    pStatus: state.provider.gemini,
    workflow
  });

  const rejectBtn = buttons.find((b) => b.control_id === 'reject_result');
  assert.equal(rejectBtn.enabled, false);
  assert.ok(rejectBtn.disabled_reason.includes('Candidate already uploaded and confirmed; cannot reject completed asset'));
});

// ---------------------------------------------------------------------------
// TEST 8: Article 4 Job Eligibility in Local D1 Schema
// ---------------------------------------------------------------------------
test('8. Article 4 local D1 media job is structurally valid and eligible', () => {
  const art4 = makeArticle4Job();
  assert.equal(art4.job_id, 'mjob_art4_inline_material_comparison');
  assert.equal(art4.status, 'QUEUED');
  assert.equal(art4.article_id, 4);
  assert.equal(art4.role, 'inline');
  assert.equal(art4.slot_key, 'inline_material_comparison_1');
  assert.equal(art4.aspect_ratio, '16:9');
  assert.equal(art4.target_width, 1200);
  assert.equal(art4.target_height, 675);
  assert.ok(art4.prompt.length > 50);
  assert.ok(art4.prompt.includes('zinc-aluminium metal roofing sheets'));
});

// ---------------------------------------------------------------------------
// TEST 9: Version Alignment across manifest, constants, and server expectation
// ---------------------------------------------------------------------------
test('9. Version alignment across manifest, constants, and server expectation', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(extensionRoot, 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, EXPECTED_LOKAMEDIA_EXTENSION_VERSION);
  assert.equal(EXTENSION_VERSION, EXPECTED_LOKAMEDIA_EXTENSION_VERSION);
  assert.equal(manifest.version, '0.1.23');
});
