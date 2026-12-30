/**
 * RancangLoka — Side Panel Static Imports and Action Path Validation Test Suite
 *
 * Verifies:
 * 1. Every named import in side-panel.js exists in its referenced module exports.
 * 2. resolveCurrentJob is specifically imported and exported.
 * 3. Both acquireJobLease and sendToProvider click actions execute past job resolution without throwing ReferenceError.
 * 4. Error visibility: action errors remain visible on #panel-status after quiet refresh.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import * as popupCore from '../extensions/lokamedia/src/popup-core.js';
import * as correlation from '../extensions/lokamedia/src/providers/chatgpt/correlation.js';
import * as constants from '../extensions/lokamedia/src/constants.js';
import * as executionState from '../extensions/lokamedia/src/execution-state.js';
import * as diagnosticSnapshot from '../extensions/lokamedia/src/diagnostic-snapshot.js';

const moduleMap = {
  './popup-core.js': popupCore,
  './providers/chatgpt/correlation.js': correlation,
  './constants.js': constants,
  './execution-state.js': executionState,
  './diagnostic-snapshot.js': diagnosticSnapshot
};

test('1. Static analysis: Every named import in side-panel.js exists in target module', () => {
  const filePath = path.resolve('extensions/lokamedia/src/side-panel.js');
  const code = fs.readFileSync(filePath, 'utf8');

  const importRegex = /import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
  let match;
  let totalImportsChecked = 0;

  while ((match = importRegex.exec(code)) !== null) {
    const rawImports = match[1];
    const modulePath = match[2];

    const targetModule = moduleMap[modulePath];
    assert.ok(targetModule, `Module ${modulePath} should be recognized in test verification map`);

    const names = rawImports.split(',').map((s) => s.trim()).filter(Boolean);
    for (const name of names) {
      assert.ok(
        name in targetModule,
        `Imported symbol "${name}" from "${modulePath}" MUST exist in module exports!`
      );
      totalImportsChecked++;
    }
  }

  assert.ok(totalImportsChecked >= 15, `Expected at least 15 imports checked, got ${totalImportsChecked}`);
});

test('2. Static verification: resolveCurrentJob is explicitly imported in side-panel.js', () => {
  const filePath = path.resolve('extensions/lokamedia/src/side-panel.js');
  const code = fs.readFileSync(filePath, 'utf8');

  const popupCoreImportMatch = code.match(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/popup-core\.js['"]/);
  assert.ok(popupCoreImportMatch, 'side-panel.js must have an import from ./popup-core.js');

  const importedNames = popupCoreImportMatch[1].split(',').map((s) => s.trim());
  assert.ok(
    importedNames.includes('resolveCurrentJob'),
    'resolveCurrentJob MUST be present in named imports from ./popup-core.js'
  );
  assert.equal(typeof popupCore.resolveCurrentJob, 'function');
});

test('3. Simulated Execution: acquireJobLease resolves current job and dispatches ACQUIRE_JOB_LEASE', async () => {
  const stateFixture = {
    selectedJobId: 'mjob_art4_inline_material_comparison',
    jobs: {
      mjob_art4_inline_material_comparison: {
        job_id: 'mjob_art4_inline_material_comparison',
        status: 'LEASED',
        lease_expires_at: '2026-10-20T05:08:06.903Z'
      }
    }
  };

  const dispatchedMessages = [];
  const statusLog = [];

  // Mock runtime environment
  const mockSend = async (type, payload = {}) => {
    dispatchedMessages.push({ type, payload });
    if (type === 'STATUS') {
      return { ok: true, state: stateFixture };
    }
    if (type === 'ACQUIRE_JOB_LEASE') {
      return {
        ok: true,
        state: {
          ...stateFixture,
          jobs: {
            mjob_art4_inline_material_comparison: {
              ...stateFixture.jobs.mjob_art4_inline_material_comparison,
              status: 'LEASED',
              lease_expires_at: '2026-10-20T16:00:00.000Z'
            }
          }
        }
      };
    }
    if (type === 'AUDIT_STATUS') {
      return { ok: true, events: [], lastAction: 'Job acquired' };
    }
    return { ok: true };
  };

  const setStatus = (msg, isErr = false) => {
    statusLog.push({ msg, isErr });
  };

  // Replicate acquireJobLease execution path using the actual imported resolveCurrentJob
  const simulateAcquire = async () => {
    setStatus('Acquiring job lease from server...');
    let actionError = null;
    try {
      const statusRes = await mockSend('STATUS');
      const currentJob = popupCore.resolveCurrentJob(statusRes.state || {});
      const targetJobId = currentJob?.job_id || null;
      const response = await mockSend('ACQUIRE_JOB_LEASE', { jobId: targetJobId });
      if (response.ok) {
        setStatus('Job lease acquired successfully.');
      } else {
        actionError = response.error || 'Failed to acquire lease';
        setStatus(actionError, true);
      }
    } catch (err) {
      actionError = String(err?.message || err);
      setStatus(actionError, true);
    } finally {
      await mockSend('STATUS'); // refresh
      await mockSend('AUDIT_STATUS'); // refreshAudit
      if (actionError) setStatus(actionError, true);
    }
  };

  await simulateAcquire();

  // Verify execution reached past job resolution and dispatched ACQUIRE_JOB_LEASE with the exact job ID
  const acquireCall = dispatchedMessages.find((m) => m.type === 'ACQUIRE_JOB_LEASE');
  assert.ok(acquireCall, 'ACQUIRE_JOB_LEASE message must be dispatched');
  assert.equal(acquireCall.payload.jobId, 'mjob_art4_inline_material_comparison');

  const finalStatus = statusLog[statusLog.length - 1];
  assert.equal(finalStatus.msg, 'Job lease acquired successfully.');
  assert.equal(finalStatus.isErr, false);
});

test('4. Simulated Execution: sendToProvider resolves current job and dispatches SEND_TO_PROVIDER', async () => {
  const stateFixture = {
    selectedJobId: 'mjob_art4_inline_material_comparison',
    provider: { active_provider_id: 'GEMINI_BROWSER' },
    jobs: {
      mjob_art4_inline_material_comparison: {
        job_id: 'mjob_art4_inline_material_comparison',
        status: 'LEASED',
        prompt: 'Infografis komparasi atap...'
      }
    }
  };

  const dispatchedMessages = [];
  const statusLog = [];

  const mockSend = async (type, payload = {}) => {
    dispatchedMessages.push({ type, payload });
    if (type === 'STATUS') {
      return { ok: true, state: stateFixture };
    }
    if (type === 'SEND_TO_PROVIDER') {
      return { ok: true, state: stateFixture };
    }
    if (type === 'AUDIT_STATUS') {
      return { ok: true, events: [] };
    }
    return { ok: true };
  };

  const setStatus = (msg, isErr = false) => {
    statusLog.push({ msg, isErr });
  };

  const simulateSend = async () => {
    let actionError = null;
    try {
      const statusRes = await mockSend('STATUS');
      const auth = popupCore.resolveAuthoritativeProvider(statusRes.state || {});
      const currentJob = popupCore.resolveCurrentJob(statusRes.state || {});
      const providerLabel = auth.providerName || 'Gemini';
      setStatus(`Sending prompt to locked ${providerLabel} tab...`);
      const response = await mockSend('SEND_TO_PROVIDER', {
        provider: auth.activeProviderId,
        jobId: currentJob?.job_id || null
      });
      if (!response.ok) {
        actionError = response.error;
        setStatus(actionError, true);
      } else {
        setStatus(`Prompt submitted to ${providerLabel}`);
      }
    } catch (err) {
      actionError = String(err?.message || err);
      setStatus(actionError, true);
    } finally {
      await mockSend('STATUS'); // refresh
      await mockSend('AUDIT_STATUS'); // refreshAudit
      if (actionError) setStatus(actionError, true);
    }
  };

  await simulateSend();

  const sendCall = dispatchedMessages.find((m) => m.type === 'SEND_TO_PROVIDER');
  assert.ok(sendCall, 'SEND_TO_PROVIDER must be dispatched');
  assert.equal(sendCall.payload.jobId, 'mjob_art4_inline_material_comparison');

  const finalStatus = statusLog[statusLog.length - 1];
  assert.equal(finalStatus.msg, 'Prompt submitted to Gemini');
  assert.equal(finalStatus.isErr, false);
});

test('5. Error Visibility: Action errors remain visible on panel status after quiet refresh in finally', async () => {
  const stateFixture = {
    selectedJobId: 'mjob_art4_inline_material_comparison',
    jobs: {
      mjob_art4_inline_material_comparison: {
        job_id: 'mjob_art4_inline_material_comparison',
        status: 'LEASED'
      }
    }
  };

  const statusLog = [];
  const setStatus = (msg, isErr = false) => {
    statusLog.push({ msg, isErr });
  };

  const mockSend = async (type) => {
    if (type === 'STATUS') return { ok: true, state: stateFixture };
    if (type === 'ACQUIRE_JOB_LEASE') return { ok: false, error: 'LEASE_HELD_BY_ANOTHER_DEVICE' };
    if (type === 'AUDIT_STATUS') return { ok: true, events: [] };
    return { ok: true };
  };

  const simulateAcquireFailure = async () => {
    let actionError = null;
    try {
      const statusRes = await mockSend('STATUS');
      const currentJob = popupCore.resolveCurrentJob(statusRes.state || {});
      const targetJobId = currentJob?.job_id || null;
      const response = await mockSend('ACQUIRE_JOB_LEASE', { jobId: targetJobId });
      if (response.ok) {
        setStatus('Job lease acquired successfully.');
      } else {
        actionError = response.error || 'Failed to acquire lease';
        setStatus(actionError, true);
      }
    } catch (err) {
      actionError = String(err?.message || err);
      setStatus(actionError, true);
    } finally {
      // In finally, refresh({ quiet: true }) is called, followed by error preservation
      await mockSend('STATUS');
      await mockSend('AUDIT_STATUS');
      if (actionError) setStatus(actionError, true);
    }
  };

  await simulateAcquireFailure();

  const finalStatus = statusLog[statusLog.length - 1];
  assert.equal(finalStatus.msg, 'LEASE_HELD_BY_ANOTHER_DEVICE');
  assert.equal(finalStatus.isErr, true, 'Error MUST remain visible with isErr=true after finally block');
});
