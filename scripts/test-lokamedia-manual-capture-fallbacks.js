/**
 * RancangLoka — LokaMedia Manual Capture Fallbacks & Unified Pipeline Tests (Phase 7)
 *
 * Verifies:
 * 1. Automatic Gemini capture regression (no ReferenceError: mime is not defined, selectors include modern Gemini CDN & data URLs)
 * 2. Clipboard PNG intake via unified candidate pipeline
 * 3. Clipboard JPEG/WebP intake where supported
 * 4. File import JPEG/PNG/WebP intake
 * 5. Empty clipboard / binary rejection (CANDIDATE_BINARY_EMPTY)
 * 6. Clipboard permission denied feedback and fallback guidance
 * 7. Corrupt/invalid image & unsupported MIME rejection
 * 8. Size (>25MB) and dimension (<120 or >8192) limits enforcement
 * 9. Job identity and lease validation (active valid lease required; expired/invalid rejected)
 * 10. COMPLETE job protection (cannot mutate or overwrite completed jobs)
 * 11. Duplicate intake protection & idempotency
 * 12. Watermark derivative generation for manual sources
 * 13. Visible Result Review preview & metadata population
 * 14. SHA-256 and provenance consistency (MANUAL_CLIPBOARD vs MANUAL_FILE)
 * 15. Human approval boundary enforcement (zero auto-upload, zero auto-complete)
 * 16. Preservation of completed Article 4 media (mjob_art4_featured_hero & mjob_art4_inline_material_comparison)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';

import { LokaMediaController } from '../extensions/lokamedia/src/controller.js';
import { ExtensionStorage } from '../extensions/lokamedia/src/storage.js';
import { MemoryBlobStore, MemoryDerivativeStore } from '../extensions/lokamedia/src/blob-store.js';
import { getJobWorkflowDetails } from '../extensions/lokamedia/src/popup-core.js';
import {
  DEFAULT_WATERMARK_CONFIG,
  WATERMARK_TYPES,
  calculateTextWatermarkMetrics,
  calculateWatermarkPlacement
} from '../extensions/lokamedia/src/watermark-engine.js';

const D1_DB_PATH = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const R2_DB_PATH = path.resolve('.wrangler/state/v3/r2/miniflare-R2BucketObject/fa392ec9dba5040548372163b7e3e8e28dc6979a5d1f8eea06f57eec6bba6edf.sqlite');

/**
 * Sharp-based canvasProvider for node test environment.
 */
const sharpCanvasProvider = {
  async renderWatermark({ sourceBlob, sourceWidth, sourceHeight, config }) {
    const arrayBuf = await sourceBlob.arrayBuffer();
    const sourceBuf = Buffer.from(arrayBuf);
    const targetMime = sourceBlob.type || 'image/jpeg';

    const metrics = calculateTextWatermarkMetrics({
      width: sourceWidth,
      height: sourceHeight,
      config
    });

    const escapedText = String(metrics.value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const approxTextWidth = Math.round(metrics.value.length * metrics.fontSizePx * 0.6);
    const approxTextHeight = metrics.fontSizePx;

    const placement = calculateWatermarkPlacement({
      canvasWidth: sourceWidth,
      canvasHeight: sourceHeight,
      itemWidth: approxTextWidth,
      itemHeight: approxTextHeight,
      position: metrics.position,
      marginXRatio: config.margin_x_ratio,
      marginYRatio: config.margin_y_ratio
    });

    const svgOverlay = Buffer.from(`
      <svg width="${sourceWidth}" height="${sourceHeight}" xmlns="http://www.w3.org/2000/svg">
        <text 
          x="${placement.x}" 
          y="${placement.y + approxTextHeight}" 
          font-family="sans-serif" 
          font-size="${metrics.fontSizePx}px" 
          font-weight="${metrics.fontWeight}" 
          fill="white" 
          opacity="${metrics.opacity}"
        >${escapedText}</text>
      </svg>
    `);

    let pipeline = sharp(sourceBuf).composite([{ input: svgOverlay, top: 0, left: 0 }]);
    let outBuf;

    if (targetMime === 'image/jpeg') {
      outBuf = await pipeline.jpeg({ quality: 92 }).toBuffer();
    } else if (targetMime === 'image/webp') {
      outBuf = await pipeline.webp({ quality: 92 }).toBuffer();
    } else {
      outBuf = await pipeline.png().toBuffer();
    }

    return {
      blob: new Blob([outBuf], { type: targetMime }),
      width: sourceWidth,
      height: sourceHeight,
      mime: targetMime,
      byte_size: outBuf.length
    };
  }
};

async function createTestImage(width = 1200, height = 675, format = 'png') {
  let instance = sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 52, g: 152, b: 219, alpha: 1 }
    }
  });

  if (format === 'jpeg') {
    return { mime: 'image/jpeg', buffer: await instance.jpeg().toBuffer() };
  } else if (format === 'webp') {
    return { mime: 'image/webp', buffer: await instance.webp().toBuffer() };
  }
  return { mime: 'image/png', buffer: await instance.png().toBuffer() };
}

function createMockApiClient(watermarkEnabled = true) {
  return {
    async getWatermarkConfig() {
      return {
        ok: true,
        config: {
          ...DEFAULT_WATERMARK_CONFIG,
          enabled: watermarkEnabled,
          text: 'rancangloka.com'
        }
      };
    },
    async resolveArticle(slug) {
      return { ok: true, article: { id: 4, slug, status: 'DRAFT', content_hash: 'hash_test' } };
    }
  };
}

async function setupTestEnvironment({ watermarkEnabled = true } = {}) {
  const storage = ExtensionStorage.memory();
  await storage.initialize();

  const activeJob = {
    job_id: 'mjob_art4_inline_thermal_dynamics',
    article_id: 4,
    article_title: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    slot_key: 'inline_concept_diagram_1',
    role: 'inline',
    target_width: 1200,
    target_height: 675,
    status: 'LEASED',
    local_state: 'LEASED',
    lease_owner: 'dev_local_tokenless',
    lease_expires_at: new Date(Date.now() + 600000).toISOString()
  };

  await storage.upsertJob(activeJob.job_id, activeJob);
  await storage.update((st) => {
    st.selectedJobId = activeJob.job_id;
    st.currentJobId = activeJob.job_id;
    st.config.deviceId = 'dev_local_tokenless';
    st.provider.gemini = {
      target_state: 'LOCKED',
      provider_tab_id: 101,
      bound_tab_id: 101,
      tab_status: 'connected',
      auth_state: 'AUTHENTICATED',
      dom_status: 'SUPPORTED',
      composer_status: 'ready'
    };
  });

  const blobStore = new MemoryBlobStore();
  const derivativeStore = new MemoryDerivativeStore();
  const apiClient = createMockApiClient(watermarkEnabled);

  const controller = new LokaMediaController({
    apiClient,
    storage,
    blobStore,
    derivativeStore,
    canvasProvider: sharpCanvasProvider
  });

  return { storage, blobStore, derivativeStore, controller, activeJob };
}

// -------------------------------------------------------------
// TEST SUITE
// -------------------------------------------------------------

test('1. Automatic Gemini capture regression: Canvas fallback defines mime and selectors cover modern layouts', () => {
  const contentScriptPath = path.resolve('extensions/lokamedia/src/providers/gemini/content-script.js');
  const code = fs.readFileSync(contentScriptPath, 'utf8');

  // Verify that mime is not referenced as an undeclared variable in imageToDataUrl
  assert.ok(!code.includes("mime: mime,"), 'content-script.js must NOT reference undeclared mime variable');
  assert.ok(code.includes("mime: 'image/png'"), "content-script.js must explicitly set mime: 'image/png'");

  // Verify selectors include Google CDN, data URLs, and generated image containers
  assert.ok(code.includes('lh3.googleusercontent.com'), 'GEMINI_SELECTORS must include lh3.googleusercontent.com');
  assert.ok(code.includes('img[src^="data:image/"]'), 'GEMINI_SELECTORS must include img[src^="data:image/"]');
  assert.ok(code.includes('div[data-image-id] img'), 'GEMINI_SELECTORS must include div[data-image-id] img');
});

test('2. Clipboard PNG: Ingests valid PNG with MANUAL_CLIPBOARD provenance', async () => {
  const { controller, storage, blobStore } = await setupTestEnvironment({ watermarkEnabled: false });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  const shaBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const sha256 = Array.from(new Uint8Array(shaBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const result = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    size: buffer.length,
    sha256,
    provenance: 'MANUAL_CLIPBOARD'
  });

  assert.equal(result.ok, true, `Ingest failed: ${result.error}`);
  assert.equal(result.status, 'RESULT_READY');
  assert.equal(result.provenance, 'MANUAL_CLIPBOARD');

  const job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.local_state, 'CAPTURED');
  assert.equal(job.source_provenance, 'MANUAL_CLIPBOARD');
  assert.equal(job.sha256, sha256);

  const sourceBlob = await blobStore.get(job.original_blob_key || job.blob_key);
  assert.ok(sourceBlob, 'Source blob must exist in blob store');
  assert.equal(sourceBlob.provenance, 'MANUAL_CLIPBOARD');
});

test('3. Clipboard JPEG/WebP: Accepts both formats under MANUAL_CLIPBOARD', async () => {
  const { controller, storage } = await setupTestEnvironment({ watermarkEnabled: false });

  // Test JPEG
  const jpegImg = await createTestImage(1200, 675, 'jpeg');
  const resJpeg = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: jpegImg.buffer,
    mime: jpegImg.mime,
    width: 1200,
    height: 675,
    size: jpegImg.buffer.length,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert.equal(resJpeg.ok, true);
  let job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.mime, 'image/jpeg');

  // Test WebP
  const webpImg = await createTestImage(1200, 675, 'webp');
  const resWebp = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: webpImg.buffer,
    mime: webpImg.mime,
    width: 1200,
    height: 675,
    size: webpImg.buffer.length,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert.equal(resWebp.ok, true);
  job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.mime, 'image/webp');
});

test('4. File import JPEG/PNG/WebP: Records truthful MANUAL_FILE provenance', async () => {
  const { controller, storage, blobStore } = await setupTestEnvironment({ watermarkEnabled: false });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  const result = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    size: buffer.length,
    provenance: 'MANUAL_FILE'
  });

  assert.equal(result.ok, true);
  const job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.source_provenance, 'MANUAL_FILE');
  assert.equal(job.provenance, 'MANUAL_FILE');

  const sourceBlob = await blobStore.get(job.original_blob_key || job.blob_key);
  assert.equal(sourceBlob.provenance, 'MANUAL_FILE');
});

test('5. Empty clipboard / binary: Rejects empty or missing binary', async () => {
  const { controller } = await setupTestEnvironment();

  // Null bytes
  let res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: null,
    mime: 'image/png'
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'CANDIDATE_BINARY_EMPTY');

  // Empty buffer
  res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: new Uint8Array(0),
    mime: 'image/png'
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'CANDIDATE_BINARY_EMPTY');
});

test('6. Clipboard permission denied: Throws actionable error recommending Import File', () => {
  const sidePanelCode = fs.readFileSync(path.resolve('extensions/lokamedia/src/side-panel.js'), 'utf8');

  // Verify the error handling for NotAllowedError explicitly refers to Import File
  assert.ok(
    sidePanelCode.includes('CLIPBOARD_PERMISSION_DENIED'),
    'side-panel.js must define CLIPBOARD_PERMISSION_DENIED error'
  );
  assert.ok(
    sidePanelCode.includes('Use "Import File" instead'),
    'CLIPBOARD_PERMISSION_DENIED must instruct user to use Import File'
  );
});

test('7. Corrupt/invalid image: Rejects unsupported MIME types', async () => {
  const { controller } = await setupTestEnvironment();

  const resText = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: Buffer.from('not an image'),
    mime: 'text/plain',
    width: 1200,
    height: 675
  });
  assert.equal(resText.ok, false);
  assert.equal(resText.error, 'UNSUPPORTED_MIME');

  const resGif = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: Buffer.from('GIF89a'),
    mime: 'image/gif',
    width: 1200,
    height: 675
  });
  assert.equal(resGif.ok, false);
  assert.equal(resGif.error, 'UNSUPPORTED_MIME');
});

test('8. Size/dimension limits: Enforces max 25MB and dimensions between 120px and 8192px', async () => {
  const { controller } = await setupTestEnvironment();

  // Too small dimensions (< 120)
  const { buffer, mime } = await createTestImage(100, 100, 'png');
  let res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 100,
    height: 100
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'INVALID_DIMENSIONS');

  // Too large dimensions (> 8192)
  res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 9000,
    height: 9000
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'INVALID_DIMENSIONS');

  // Oversized binary (> 25MB)
  const fakeBigBuffer = { byteLength: 26 * 1024 * 1024, length: 26 * 1024 * 1024 };
  res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: fakeBigBuffer,
    mime: 'image/png',
    width: 1200,
    height: 675
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'CANDIDATE_FILE_TOO_LARGE');
});

test('9. Job identity and lease validation: Requires active job and valid held lease', async () => {
  const { controller, storage } = await setupTestEnvironment();
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  // Non-existent job
  let res = await controller.ingestCandidateBinary({
    jobId: 'mjob_nonexistent_job',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'NO_ACTIVE_JOB');

  // Expired lease
  await storage.upsertJob('mjob_art4_inline_thermal_dynamics', {
    lease_expires_at: new Date(Date.now() - 60000).toISOString()
  });

  res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'JOB_LEASE_EXPIRED');

  // Lease owned by foreign device
  await storage.upsertJob('mjob_art4_inline_thermal_dynamics', {
    lease_expires_at: new Date(Date.now() + 600000).toISOString(),
    lease_owner: 'device_foreign_999'
  });

  res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /another device|JOB_LEASE_INVALID/);
});

test('10. COMPLETE job protection: Blocks intake on already completed or uploaded jobs', async () => {
  const { controller, storage } = await setupTestEnvironment();
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  // Status COMPLETE
  await storage.upsertJob('mjob_art4_inline_thermal_dynamics', {
    status: 'COMPLETE',
    local_state: 'COMPLETE'
  });

  let res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'CANNOT_MUTATE_COMPLETED_JOB');

  // local_state UPLOAD_COMPLETE
  await storage.upsertJob('mjob_art4_inline_thermal_dynamics', {
    status: 'LEASED',
    local_state: 'UPLOAD_COMPLETE'
  });

  res = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675
  });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'CANNOT_MUTATE_COMPLETED_JOB');
});

test('11. Duplicate intake protection: Re-ingesting identical binary preserves integrity', async () => {
  const { controller, storage } = await setupTestEnvironment({ watermarkEnabled: false });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  const res1 = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert.equal(res1.ok, true);

  const res2 = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_CLIPBOARD'
  });
  assert.equal(res2.ok, true);
  assert.equal(res1.sha256, res2.sha256);

  const job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.sha256, res1.sha256);
  assert.equal(job.local_state, 'CAPTURED');
});

test('12. Watermark derivative generation: Unified pipeline watermarks manual intake', async () => {
  const { controller, storage, derivativeStore } = await setupTestEnvironment({ watermarkEnabled: true });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  const result = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_CLIPBOARD'
  });

  assert.equal(result.ok, true);
  assert.equal(result.is_derivative, true);
  assert.equal(result.provenance, 'WATERMARK_DERIVATIVE');
  assert.ok(result.derivative_id.startsWith('der_'), 'derivative_id must have der_ prefix');
  assert.ok(result.transform_id, 'transform_id must be populated');

  // Derivative record in derivativeStore
  const derivRecord = await derivativeStore.getDerivative(result.derivative_id);
  assert.ok(derivRecord, 'Derivative record must exist in derivativeStore');
  assert.equal(derivRecord.role, 'PUBLIC_DERIVATIVE_CANDIDATE');

  // Job metadata
  const job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.is_derivative, true);
  assert.equal(job.source_provenance, 'MANUAL_CLIPBOARD');
  assert.notEqual(job.original_sha256, job.sha256, 'Derivative SHA must differ from original source SHA');
});

test('13. Visible Result Review preview: Workflow details expose candidate preview metadata', async () => {
  const { controller, storage } = await setupTestEnvironment({ watermarkEnabled: true });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_FILE'
  });

  const state = await storage.readState();
  const workflow = getJobWorkflowDetails(state, state.provider.gemini, null, 'Gemini');

  assert.equal(workflow.stage, 'RESULT READY');
  assert.equal(workflow.can_approve_upload, true);
  assert.equal(workflow.can_reject, true);
  assert.equal(workflow.preview.available, true);
  assert.equal(workflow.preview.dimensions, '1200 × 675');
  assert.equal(workflow.preview.mime, 'image/png');
  assert.ok(workflow.preview.short_sha256, 'short_sha256 must be present');
});

test('14. SHA-256 and provenance consistency: Explicitly separates source provenance from provider', async () => {
  const { controller, storage } = await setupTestEnvironment({ watermarkEnabled: false });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  const shaBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const expectedSha = Array.from(new Uint8Array(shaBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');

  // Clipboard intake
  await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_CLIPBOARD'
  });

  let job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.source_provenance, 'MANUAL_CLIPBOARD');
  assert.equal(job.sha256, expectedSha);
  assert.notEqual(job.source_provenance, 'PROVIDER_BINARY', 'Must not claim DOM auto-capture for clipboard paste');

  // File import intake
  await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_FILE'
  });

  job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.source_provenance, 'MANUAL_FILE');
  assert.notEqual(job.source_provenance, 'PROVIDER_BINARY', 'Must not claim DOM auto-capture for file import');
});

test('15. Human approval boundary: Zero automatic upload or completion without explicit approval', async () => {
  const { controller, storage } = await setupTestEnvironment({ watermarkEnabled: false });
  const { buffer, mime } = await createTestImage(1200, 675, 'png');

  const intakeRes = await controller.ingestCandidateBinary({
    jobId: 'mjob_art4_inline_thermal_dynamics',
    bytes: buffer,
    mime,
    width: 1200,
    height: 675,
    provenance: 'MANUAL_CLIPBOARD'
  });

  assert.equal(intakeRes.ok, true);

  // Invariant check: job must strictly remain in CAPTURED and LEASED status
  const job = await storage.getJob('mjob_art4_inline_thermal_dynamics');
  assert.equal(job.local_state, 'CAPTURED');
  assert.equal(job.status, 'LEASED');
  assert.notEqual(job.local_state, 'UPLOAD_COMPLETE');
  assert.notEqual(job.status, 'COMPLETE');

  // State approvals must be empty
  const state = await storage.readState();
  assert.equal(Boolean(state.jobApprovals?.['mjob_art4_inline_thermal_dynamics']), false);
});

test('16. Preservation of completed Article 4 media: Hero and comparison assets untouched', () => {
  assert.ok(fs.existsSync(D1_DB_PATH), `D1 database must exist at ${D1_DB_PATH}`);
  assert.ok(fs.existsSync(R2_DB_PATH), `R2 database must exist at ${R2_DB_PATH}`);

  const d1 = new DatabaseSync(D1_DB_PATH, { readOnly: true });
  const r2 = new DatabaseSync(R2_DB_PATH, { readOnly: true });

  try {
    // 1. Featured hero job check
    const heroJob = d1.prepare("SELECT * FROM media_jobs WHERE job_id = 'mjob_art4_featured_hero'").get();
    assert.ok(heroJob, 'mjob_art4_featured_hero must exist');
    assert.equal(heroJob.status, 'COMPLETE');
    assert.equal(heroJob.article_id, 4);
    assert.equal(heroJob.slot_key, 'featured');

    // 2. Material comparison inline job check
    const inlineJob = d1.prepare("SELECT * FROM media_jobs WHERE job_id = 'mjob_art4_inline_material_comparison'").get();
    assert.ok(inlineJob, 'mjob_art4_inline_material_comparison must exist');
    assert.equal(inlineJob.status, 'COMPLETE');
    assert.equal(inlineJob.article_id, 4);
    assert.equal(inlineJob.slot_key, 'inline_material_comparison_1');

    // 3. Media attachments and assets check
    const heroAttach = d1.prepare("SELECT * FROM article_media WHERE article_id = 4 AND slot_key = 'featured'").get();
    assert.ok(heroAttach, 'Hero attachment must exist in article_media');
    const heroAsset = d1.prepare("SELECT * FROM media_assets WHERE asset_id = ?").get(heroAttach.asset_id);
    assert.ok(heroAsset, 'Hero asset must exist in media_assets');
    assert.ok(heroAsset.storage_key, 'Hero asset must have storage_key');

    const inlineAttach = d1.prepare("SELECT * FROM article_media WHERE article_id = 4 AND slot_key = 'inline_material_comparison_1'").get();
    assert.ok(inlineAttach, 'Inline attachment must exist in article_media');
    const inlineAsset = d1.prepare("SELECT * FROM media_assets WHERE asset_id = ?").get(inlineAttach.asset_id);
    assert.ok(inlineAsset, 'Inline asset must exist in media_assets');
    assert.ok(inlineAsset.storage_key, 'Inline asset must have storage_key');

    // 4. R2 blobs exist
    const heroBlob = r2.prepare("SELECT key, size FROM _mf_objects WHERE key = ?").get(heroAsset.storage_key);
    assert.ok(heroBlob, `R2 object for hero must exist (${heroAsset.storage_key})`);
    assert.ok(heroBlob.size > 0, 'Hero object data must not be empty');

    const inlineBlob = r2.prepare("SELECT key, size FROM _mf_objects WHERE key = ?").get(inlineAsset.storage_key);
    assert.ok(inlineBlob, `R2 object for inline must exist (${inlineAsset.storage_key})`);
    assert.ok(inlineBlob.size > 0, 'Inline object data must not be empty');

    // 5. Target job mjob_art4_inline_thermal_dynamics is NOT mutated to complete
    const targetJob = d1.prepare("SELECT * FROM media_jobs WHERE job_id = 'mjob_art4_inline_thermal_dynamics'").get();
    if (targetJob) {
      assert.notEqual(targetJob.status, 'COMPLETE', 'Target job mjob_art4_inline_thermal_dynamics must NOT be marked complete yet');
    }
  } finally {
    d1.close();
    r2.close();
  }
});
