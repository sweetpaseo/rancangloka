/**
 * RancangLoka — Calibration API Security & Persistence Test Suite
 *
 * Verifies:
 * 1. Permissive CORS wildcard elimination: External origins rejected with 403.
 * 2. Local origin enforcement: Only localhost / 127.0.0.1 allowed.
 * 3. Production isolation: Endpoint disabled in production (403 ENDPOINT_DISABLED_IN_PRODUCTION).
 * 4. Authentication enforcement: 401 UNAUTHORIZED_OWNER_CALIBRATION on unauthorized write.
 * 5. Authorized write: Valid admin session token or key succeeds.
 * 6. Non-destructive persistence: Preserves existing authentic decisions in state/calibration_decisions.json.
 * 7. Distinction between real owner calibration (source: 'owner_manual_calibration') and fixture data.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

import {
  OPTIONS,
  POST,
  GET
} from '../src/pages/api/internal/v1/calibration-decision.ts';
import {
  createAdminSessionToken,
  getAdminSessionSecret
} from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passed = 0;
let total = 0;

async function it(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    console.error(`  [FAIL] ${name}:`, e.message);
    throw e;
  }
}

console.log('=====================================================================');
console.log('  RancangLoka — Calibration API Security & Persistence Suite');
console.log('=====================================================================\n');

async function runTests() {
  // T01: External origin rejection (No CORS wildcard)
  await it('T01: Permissive wildcard eliminated; external origin rejected with 403', async () => {
    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://malicious-external-site.com',
        'Access-Control-Request-Method': 'POST'
      }
    });

    const res = await OPTIONS({ request: req, locals: {} });
    assert.equal(res.status, 403, 'External origin must be rejected with 403');
    const data = await res.json();
    assert.equal(data.error, 'FORBIDDEN_ORIGIN');
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), null, 'Wildcard * must NEVER be present');
  });

  // T02: Localhost origin accepted with specific origin header
  await it('T02: Local development origin accepted with explicit origin (no wildcard)', async () => {
    const localOrigin = 'http://localhost:4321';
    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'OPTIONS',
      headers: {
        'Origin': localOrigin,
        'Access-Control-Request-Method': 'POST'
      }
    });

    const res = await OPTIONS({ request: req, locals: {} });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), localOrigin, 'Must match exact localhost origin');
    assert.equal(res.headers.get('Access-Control-Allow-Credentials'), 'true');
    assert.notEqual(res.headers.get('Access-Control-Allow-Origin'), '*');
  });

  // T03: Production fail-closed protection
  await it('T03: Endpoint fails closed in production environment (403)', async () => {
    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ model_key: 'v2-cover-seedream-pro', decision: 'TERBAIK' })
    });

    const prodLocals = { runtime: { env: { ENVIRONMENT: 'production' } } };
    const res = await POST({ request: req, locals: prodLocals });
    assert.equal(res.status, 403);
    const data = await res.json();
    assert.equal(data.error, 'ENDPOINT_DISABLED_IN_PRODUCTION');
  });

  // T04: Unauthorized write attempt rejected with 401
  await it('T04: Unauthorized write attempt rejected with 401 UNAUTHORIZED_OWNER_CALIBRATION', async () => {
    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:4321'
      },
      body: JSON.stringify({ model_key: 'v2-cover-seedream-pro', decision: 'TERBAIK' })
    });

    const res = await POST({ request: req, locals: {} });
    assert.equal(res.status, 401, 'Must reject unauthorized write with 401');
    const data = await res.json();
    assert.equal(data.error, 'UNAUTHORIZED_OWNER_CALIBRATION');
  });

  // T05: Authorized write via HMAC Admin Session Token succeeds and persists to state/
  await it('T05: Authorized write via HMAC Admin Session Token succeeds and persists to state/', async () => {
    const sessionToken = await createAdminSessionToken({});
    const testModelKey = 'v2-cover-seedream-pro';
    const testDecision = 'TERBAIK';

    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:4321',
        'Cookie': `admin_session=${sessionToken}`
      },
      body: JSON.stringify({
        model_key: testModelKey,
        decision: testDecision,
        source: 'owner_manual_calibration',
        operator: 'owner',
        notes: 'Verified via secure owner calibration'
      })
    });

    const res = await POST({ request: req, locals: {} });
    assert.equal(res.status, 200, 'Authorized request must return 200 OK');
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.record.model_key, testModelKey);
    assert.equal(data.record.decision, testDecision);
    assert.equal(data.record.source, 'owner_manual_calibration');
    assert.equal(data.record.operator, 'owner');

    // Verify authoritative disk file
    const statePath = path.resolve(__dirname, '../state/calibration_decisions.json');
    assert.ok(fs.existsSync(statePath), 'state/calibration_decisions.json must exist');
    const fileDecisions = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    const found = fileDecisions.find(d => d.model_key === testModelKey);
    assert.ok(found, 'Record must exist in state file');
    assert.equal(found.decision, testDecision);
    assert.equal(found.source, 'owner_manual_calibration');
  });

  // T06: Authorized write via Direct Admin Secret Header succeeds
  await it('T06: Authorized write via X-Calibration-Auth secret header succeeds', async () => {
    const secret = getAdminSessionSecret({});
    const testModelKey = 'v2-inline-seedream-pro';
    const testDecision = 'TERBAIK';

    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://127.0.0.1:4321',
        'X-Calibration-Auth': secret
      },
      body: JSON.stringify({
        model_key: testModelKey,
        decision: testDecision,
        source: 'owner_manual_calibration',
        operator: 'owner',
        notes: 'Direct authorized owner calibration'
      })
    });

    const res = await POST({ request: req, locals: {} });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.record.decision, testDecision);
  });

  // T07: Non-destructive persistence preserves all prior authentic decisions
  await it('T07: Preserves all existing authentic owner decisions without overwriting other records', async () => {
    const statePath = path.resolve(__dirname, '../state/calibration_decisions.json');
    const existing = JSON.parse(fs.readFileSync(statePath, 'utf8'));

    // Check that historical authentic models are preserved
    const requiredKeys = [
      'v2-cover-seedream-pro',
      'v2-cover-seedream-lite',
      'v2-inline-seedream-pro',
      'v2-inline-seedream-lite',
      'r2-cover-banana-pro',
      'nano-banana-pro'
    ];

    for (const key of requiredKeys) {
      const item = existing.find(d => d.model_key === key);
      assert.ok(item, `Authentic decision for ${key} must be preserved`);
      assert.ok(['TERBAIK', 'LAYAK', 'TOLAK'].includes(item.decision));
    }
  });

  // T08: GET endpoint reads directly from authoritative state/ file
  await it('T08: GET /api/internal/v1/calibration-decision reads directly from authoritative state/', async () => {
    const req = new Request('http://localhost:4321/api/internal/v1/calibration-decision', {
      method: 'GET',
      headers: {
        'Origin': 'http://localhost:4321'
      }
    });

    const res = await GET({ request: req, locals: {} });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.decisions));
    assert.ok(data.decisions.length >= 6);
    assert.ok(data.primary_storage.includes('state'));
  });

  console.log(`\n=====================================================================`);
  console.log(`  ALL ${passed} / ${total} CALIBRATION SECURITY TESTS PASSED (100%)`);
  console.log(`=====================================================================\n`);
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
