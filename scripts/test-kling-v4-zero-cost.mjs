/**
 * Zero-Cost QA Test Suite: Native Kling Image 4.0 Support
 * 
 * Verifies:
 * 1. Dedicated endpoint selection: POST /image-generation/kling-4.0
 * 2. Payload schema: { contents, settings, external_task_id }
 * 3. Headers: Authorization Bearer and Content-Type application/json
 * 4. Polling endpoint: GET /tasks?task_ids=...
 * 5. Strict Model Provenance: requested 'kling-v4' -> actual 'kling-v4' (No silent fallbacks)
 * 6. Error handling for API code errors
 * 7. 100% Mocked - ZERO PAID NETWORK REQUESTS ($0.0000)
 */

import assert from 'node:assert';
import { KlingV4ImageProviderAdapter } from '../src/lib/media/kling-v4-image-adapter.ts';
import { estimateModelCost, getLabModelInfo, SUPPORTED_LAB_MODELS } from '../src/lib/media/image-lab-service.ts';

console.log('🧪 Starting Zero-Cost QA: Native Kling Image 4.0 Adapter...\n');

let totalTests = 0;
let passedTests = 0;

function it(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✅ PASS: ${name}`);
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(`     Error: ${err.message}`);
    throw err;
  }
}

async function itAsync(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ✅ PASS: ${name}`);
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(`     Error: ${err.message}`);
    throw err;
  }
}

// 1. Service Model Registry Tests
it('T01: Kling 4.0 is registered in SUPPORTED_LAB_MODELS with isAvailable: true', () => {
  const model = SUPPORTED_LAB_MODELS.find(m => m.id === 'kling-v4');
  assert.ok(model, 'kling-v4 must be present in SUPPORTED_LAB_MODELS');
  assert.strictEqual(model.isAvailable, true, 'kling-v4 must be marked available');
  assert.strictEqual(model.provider, 'kling');
  assert.strictEqual(model.name, 'Kling Image 4.0');
});

it('T02: Pricing is accurately configured for Kling 4.0 (1k: 0.0210, 2k: 0.0420, 4k: 0.0840)', () => {
  const est1k = estimateModelCost('kling-v4', '1k');
  assert.strictEqual(est1k.cost_usd, 0.0210);

  const est2k = estimateModelCost('kling-v4', '2k');
  assert.strictEqual(est2k.cost_usd, 0.0420);

  const est4k = estimateModelCost('kling-v4', '4k');
  assert.strictEqual(est4k.cost_usd, 0.0840);
});

it('T03: getLabModelInfo returns valid Kling 4.0 metadata', () => {
  const info = getLabModelInfo('kling-v4');
  assert.strictEqual(info.id, 'kling-v4');
  assert.ok(info.description.includes('Dedicated endpoint'));
});

// 2. Adapter Zero-Cost Execution Tests (Mocked Fetch)
const MOCK_API_KEY = 'mock_kling_key_test_12345';
const MOCK_TASK_ID = 'task_kling4_mock_998877';

// 1x1 WebP dummy bytes
const DUMMY_IMAGE_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56,
  0x50, 0x38, 0x4c, 0x0e, 0x00, 0x00, 0x00, 0x2f, 0x00, 0x00, 0x00, 0x10, 0x07,
  0x10, 0x11, 0x11, 0x88, 0x88, 0xfe, 0x07, 0x00
]);

async function runAllTests() {
  await itAsync('T04: buildSubmissionPayload targets official Kling 4.0 endpoint with correct schema', async () => {
    let capturedUrl = '';
    let submissionOptions = null;

    const mockFetch = async (url, options) => {
      capturedUrl = String(url);

      if (capturedUrl.includes('/image-generation/kling-4.0')) {
        submissionOptions = options;
        const respObj = {
          code: 0,
          message: 'SUCCEED',
          data: { task_id: MOCK_TASK_ID }
        };
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify(respObj),
          json: async () => respObj
        };
      }

      if (capturedUrl.includes(`/tasks?task_ids=${MOCK_TASK_ID}`)) {
        const respObj = {
          code: 0,
          data: [
            {
              task_id: MOCK_TASK_ID,
              task_status: 'succeed',
              task_result: {
                images: [{ url: 'https://mock.klingai.com/rendered_output.webp' }]
              }
            }
          ]
        };
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify(respObj),
          json: async () => respObj
        };
      }

      if (capturedUrl.includes('mock.klingai.com')) {
        return {
          ok: true,
          status: 200,
          headers: {
            get: (name) => name.toLowerCase() === 'content-type' ? 'image/webp' : null
          },
          arrayBuffer: async () => DUMMY_IMAGE_BYTES.buffer
        };
      }

      throw new Error(`Unexpected URL called: ${capturedUrl}`);
    };

    const adapter = new KlingV4ImageProviderAdapter({
      apiKey: MOCK_API_KEY,
      fetchFn: mockFetch,
      pollIntervalMs: 10
    });

    const result = await adapter.generate({
      request_id: 'test_kling4_req_01',
      prompt: 'Interior ruang tamu tropis modern dengan plafon drop ceiling',
      negative_prompt: 'deformed, blurry',
      aspect_ratio: '16:9',
      resolution: '2k',
      purpose: 'image_lab_comparison',
      timeout_ms: 10000
    });

    // Assertions
    assert.strictEqual(adapter.modelName, 'kling-v4', 'Model name must be kling-v4');
    assert.strictEqual(result.model, 'kling-v4', 'Result model provenance must be kling-v4');
    assert.strictEqual(result.provider_request_id, MOCK_TASK_ID, 'Task ID must match');
    assert.strictEqual(result.mime_type, 'image/webp', 'Mime type must be image/webp');
    assert.ok(result.sha256, 'SHA256 must be computed');
    assert.strictEqual(result.sha256.length, 64, 'SHA256 must be 64-char hex');
    assert.strictEqual(result.cost_metadata.estimated_cost_usd, 0.0420, '2K cost must be $0.0420 USD');

    // Verify captured payload schema
    const payload = JSON.parse(submissionOptions.body);
    assert.deepStrictEqual(payload.contents, [
      { type: 'prompt', text: 'Interior ruang tamu tropis modern dengan plafon drop ceiling' }
    ]);
    assert.strictEqual(payload.settings.resolution, '2k');
    assert.strictEqual(payload.settings.aspect_ratio, '16:9');
    assert.strictEqual(payload.settings.n, 1);
    assert.strictEqual(payload.settings.result_type, 'single');
    assert.strictEqual(payload.external_task_id, 'test_kling4_req_01');
    assert.strictEqual(submissionOptions.headers['Authorization'], `Bearer ${MOCK_API_KEY}`);
    assert.strictEqual(submissionOptions.headers['Content-Type'], 'application/json');
  });

  await itAsync('T05: Adapter rejects non-zero code from Kling API with clear diagnostic message', async () => {
    const mockFetchError = async (url) => {
      const respObj = {
        code: 1203,
        message: 'Unsupported parameter for this API'
      };
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(respObj),
        json: async () => respObj
      };
    };

    const adapter = new KlingV4ImageProviderAdapter({
      apiKey: MOCK_API_KEY,
      fetchFn: mockFetchError
    });

    await assert.rejects(
      async () => {
        await adapter.generate({
          request_id: 'test_err_req',
          prompt: 'Testing error response',
          aspect_ratio: '16:9',
          resolution: '2k'
        });
      },
      /Kling 4.0 submission rejected \(code 1203\): Unsupported parameter for this API/
    );
  });

  await itAsync('T06: Adapter handles task failure status appropriately', async () => {
    const mockFetchFailedTask = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/image-generation/kling-4.0')) {
        const respObj = { code: 0, data: { task_id: 'fail_task_id' } };
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify(respObj),
          json: async () => respObj
        };
      }
      if (urlStr.includes('/tasks?task_ids=fail_task_id')) {
        const respObj = {
          code: 0,
          data: [
            {
              task_id: 'fail_task_id',
              task_status: 'failed',
              task_status_msg: 'Content policy violation or render error'
            }
          ]
        };
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify(respObj),
          json: async () => respObj
        };
      }
      throw new Error('Unknown URL');
    };

    const adapter = new KlingV4ImageProviderAdapter({
      apiKey: MOCK_API_KEY,
      fetchFn: mockFetchFailedTask,
      pollIntervalMs: 10
    });

    await assert.rejects(
      async () => {
        await adapter.generate({
          request_id: 'test_policy_fail',
          prompt: 'Unsafe prompt',
          aspect_ratio: '16:9',
          resolution: '2k'
        });
      },
      /Kling 4.0 generation failed: Content policy violation or render error/
    );
  });

  it('T07: Zero Secret Leak Invariant: secret key is redacted from error representations', () => {
    const adapter = new KlingV4ImageProviderAdapter({ apiKey: 'super_secret_kling_key_value_999' });
    const rawMsg = 'Error communicating with provider using key super_secret_kling_key_value_999 on endpoint';
    const redacted = adapter.sanitizeMessage(rawMsg);
    assert.ok(!redacted.includes('super_secret_kling_key_value_999'), 'Secret key must be completely redacted');
    assert.ok(redacted.includes('[REDACTED_KLING_API_KEY]'), 'Redaction placeholder must be present');
  });

  console.log(`\n🎉 All ${passedTests}/${totalTests} tests passed successfully with $0.0000 API expenditure!`);
}

runAllTests().catch((err) => {
  console.error('\nFatal test failure:', err);
  process.exit(1);
});
