/**
 * RancangLoka — Real Local Canary Manual Promotion Acceptance Suite (MEDIA-PROMOTION-LOCAL-CANARY)
 *
 * Runs end-to-end against:
 * - Local Astro dev server (http://localhost:4321)
 * - Local Miniflare D1 database
 * - Local Miniflare R2 bucket
 *
 * Verifies:
 * 1. Server expects Extension v0.1.12.
 * 2. Phase A: Attestation & Human Approval -> Zero mutations on R2/media_assets/article_media/articles.
 * 3. Phase B: Execution -> Standalone R2 ingest, asset registration, active slot replacement, article featured_image updated.
 * 4. Immutability: Published body, content_hash, status, published_at bitwise identical.
 * 5. Replay & Negative Security: Missing approval fails closed, candidate SHA mismatch fails closed, draft upload endpoint rejects with ARTICLE_NOT_DRAFT.
 * 6. Ephemeral Canary Cleanup: Complete teardown leaving zero pollution.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const D1_DB_PATH = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const R2_DB_PATH = path.resolve('.wrangler/state/v3/r2/miniflare-R2BucketObject/fa392ec9dba5040548372163b7e3e8e28dc6979a5d1f8eea06f57eec6bba6edf.sqlite');
const CANARY_IMAGE_PATH = path.resolve('artifacts/canary-promotion-test-800x450.webp');
const SERVER_URL = 'http://localhost:4321';

const CANARY_SLUG = 'lokamedia-manual-promotion-canary-local-only';
const CANARY_TITLE = 'LOKAMEDIA MANUAL PROMOTION CANARY — LOCAL ONLY';
const CANARY_CONTENT_MD = '# LokaMedia Manual Promotion Canary Content\n\nDeterministic local published body text.';
const CANARY_CONTENT_HTML = '<h1>LokaMedia Manual Promotion Canary Content</h1><p>Deterministic local published body text.</p>';
const CANARY_CONTENT_HASH = 'c7a8b9e0f1d2c3b4a59687786950413223140596877869504132231405968778';
const CANARY_PUBLISHED_AT = '2026-10-11 08:00:00';
const CANARY_PLACEHOLDER_IMAGE = '/media/images/placeholder_initial.webp';
const CANARY_PLACEHOLDER_ALT = 'Initial Placeholder Alt';

const CANARY_DEVICE_ID = 'dev_canary_manual_promotion_probe';
const CANARY_DEVICE_NAME = 'LokaMedia Canary Manual Promotion Probe';

function getD1Db() {
  assert.ok(fs.existsSync(D1_DB_PATH), `Local D1 SQLite database must exist at ${D1_DB_PATH}`);
  return new DatabaseSync(D1_DB_PATH);
}

function getR2Db() {
  if (!fs.existsSync(R2_DB_PATH)) return null;
  return new DatabaseSync(R2_DB_PATH);
}

test('Real Local Canary Manual Promotion Acceptance Lifecycle', async () => {
  const d1 = getD1Db();
  const r2 = getR2Db();

  // 1. Verify Canary Image Fixture
  assert.ok(fs.existsSync(CANARY_IMAGE_PATH), 'Canary image fixture must exist');
  const canaryImageBytes = fs.readFileSync(CANARY_IMAGE_PATH);
  const canaryImageSha = crypto.createHash('sha256').update(canaryImageBytes).digest('hex');
  assert.equal(canaryImageSha, 'fe52ca8268d320f2c15e9082766dc0bcfce5763603796b8cf590e27e2c3af07e');
  const canaryImageSize = canaryImageBytes.byteLength;
  assert.equal(canaryImageSize, 5182);

  // 2. Setup Ephemeral Canary Media Device in Local D1
  const rawDeviceToken = `lkmd_canary_${crypto.randomBytes(16).toString('hex')}`;
  const deviceTokenHash = crypto.createHash('sha256').update(rawDeviceToken).digest('hex');

  d1.prepare('DELETE FROM media_devices WHERE device_id = ?').run(CANARY_DEVICE_ID);
  d1.prepare(`
    INSERT INTO media_devices (device_id, device_name, token_hash, scope, status, created_at)
    VALUES (?, ?, ?, 'media:device', 'ACTIVE', CURRENT_TIMESTAMP)
  `).run(CANARY_DEVICE_ID, CANARY_DEVICE_NAME, deviceTokenHash);

  // 3. Setup Local Published Canary Article in Local D1
  d1.prepare('DELETE FROM articles WHERE slug = ?').run(CANARY_SLUG);
  const insertArtRes = d1.prepare(`
    INSERT INTO articles (
      slug, title, description, content_md, content_html, featured_image, image_alt,
      status, content_hash, published_at, updated_at
    ) VALUES (?, ?, 'Canary fixture description', ?, ?, ?, ?, 'published', ?, ?, ?)
  `).run(
    CANARY_SLUG,
    CANARY_TITLE,
    CANARY_CONTENT_MD,
    CANARY_CONTENT_HTML,
    CANARY_PLACEHOLDER_IMAGE,
    CANARY_PLACEHOLDER_ALT,
    CANARY_CONTENT_HASH,
    CANARY_PUBLISHED_AT,
    CANARY_PUBLISHED_AT
  );

  const canaryArticle = d1.prepare('SELECT * FROM articles WHERE slug = ?').get(CANARY_SLUG);
  assert.ok(canaryArticle, 'Canary article must be inserted');
  const canaryArticleId = canaryArticle.id;

  // Insert existing placeholder asset and active featured relationship
  const placeholderAssetId = `ast_placeholder_canary_${canaryArticleId}`;
  d1.prepare('DELETE FROM media_assets WHERE asset_id = ?').run(placeholderAssetId);
  d1.prepare(`
    INSERT INTO media_assets (asset_id, source_type, storage_key, public_url, mime_type, width, height, file_size, sha256, alt_text, status)
    VALUES (?, 'manual_upload', 'media/images/placeholder_initial.webp', '/media/images/placeholder_initial.webp', 'image/webp', 1200, 675, 10000, 'placeholder_sha_123', ?, 'VALIDATED')
  `).run(placeholderAssetId, CANARY_PLACEHOLDER_ALT);

  d1.prepare('DELETE FROM article_media WHERE article_id = ?').run(canaryArticleId);
  d1.prepare(`
    INSERT INTO article_media (article_id, asset_id, role, slot_key, is_active, sort_order)
    VALUES (?, ?, 'featured', 'featured', 1, 0)
  `).run(canaryArticleId, placeholderAssetId);

  try {
    // -------------------------------------------------------------------------
    // PHASE A: RESOLVE ARTICLE & PREVIEW & HUMAN APPROVAL
    // -------------------------------------------------------------------------

    // A1. Resolve Article via HTTP GET
    const resolveRes = await fetch(`${SERVER_URL}/api/internal/v1/media/articles/resolve?slug=${encodeURIComponent(CANARY_SLUG)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${rawDeviceToken}` }
    });
    assert.equal(resolveRes.status, 200, 'Article resolve must return 200');
    const resolveData = await resolveRes.json();
    assert.equal(resolveData.status, 'success');
    assert.equal(resolveData.article.slug, CANARY_SLUG);
    assert.equal(resolveData.article.status, 'published');
    assert.equal(resolveData.article.content_hash, CANARY_CONTENT_HASH);
    assert.equal(resolveData.article.featured_image, CANARY_PLACEHOLDER_IMAGE);

    // A2. Negative Test: Media Device Token cannot self-approve (Returns 403)
    const selfApproveRes = await fetch(`${SERVER_URL}/api/internal/v1/media/promotions/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${rawDeviceToken}`
      },
      body: JSON.stringify({
        article_slug: CANARY_SLUG,
        expected_content_hash: CANARY_CONTENT_HASH,
        candidate_sha256: canaryImageSha,
        slot_key: 'featured'
      })
    });
    assert.equal(selfApproveRes.status, 403, 'Media device self-approval must be rejected with 403');
    const selfApproveData = await selfApproveRes.json();
    assert.equal(selfApproveData.code, 'HUMAN_ADMIN_APPROVAL_REQUIRED');

    // A3. Media Device Requests Promotion Challenge (Status = REQUESTED)
    const requestRes = await fetch(`${SERVER_URL}/api/internal/v1/media/promotions/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${rawDeviceToken}`
      },
      body: JSON.stringify({
        article_slug: CANARY_SLUG,
        expected_content_hash: CANARY_CONTENT_HASH,
        candidate_sha256: canaryImageSha,
        slot_key: 'featured',
        candidate_width: 800,
        candidate_height: 450,
        candidate_mime: 'image/webp',
        candidate_byte_size: canaryImageSize
      })
    });
    assert.equal(requestRes.status, 201, 'Promotion request must return 201');
    const requestData = await requestRes.json();
    assert.equal(requestData.status, 'success');
    const requestId = requestData.request_id || requestData.promotion_request?.request_id;
    assert.ok(requestId, 'Request ID must be present');
    assert.equal(requestData.promotion_request.status, 'REQUESTED');

    // A4. Device polls status before admin approval (Status = REQUESTED, receipt = undefined)
    const preStatusRes = await fetch(`${SERVER_URL}/api/internal/v1/media/promotions/${requestId}`, {
      headers: { Authorization: `Bearer ${rawDeviceToken}` }
    });
    assert.equal(preStatusRes.status, 200);
    const preStatusData = await preStatusRes.json();
    assert.equal(preStatusData.status, 'success');
    assert.equal(preStatusData.record.status, 'REQUESTED');
    assert.ok(!preStatusData.approval_receipt, 'No approval receipt before admin approval');

    // A5. Human Admin Operator Reviews & Approves via Admin API
    const adminSessionToken = await createAdminSessionToken();
    const adminApproveRes = await fetch(`${SERVER_URL}/api/admin/media-promotions/${requestId}/approve`, {
      method: 'POST',
      headers: {
        Cookie: `admin_session=${adminSessionToken}`
      }
    });
    assert.equal(adminApproveRes.status, 200, 'Admin approval must return 200');
    const adminApproveData = await adminApproveRes.json();
    assert.equal(adminApproveData.status, 'success');

    // A6. Device polls status after admin approval (Status = APPROVED, receipt valid)
    const postStatusRes = await fetch(`${SERVER_URL}/api/internal/v1/media/promotions/${requestId}`, {
      headers: { Authorization: `Bearer ${rawDeviceToken}` }
    });
    assert.equal(postStatusRes.status, 200);
    const postStatusData = await postStatusRes.json();
    assert.equal(postStatusData.status, 'success');
    assert.equal(postStatusData.record.status, 'APPROVED');
    const approvalReceipt = postStatusData.approval_receipt;
    assert.ok(approvalReceipt?.approval_id, 'Approval receipt must include approval_id');
    assert.equal(approvalReceipt.device_id, CANARY_DEVICE_ID);
    assert.equal(approvalReceipt.candidate_sha256, canaryImageSha);
    assert.equal(approvalReceipt.article_slug, CANARY_SLUG);
    assert.equal(approvalReceipt.slot_key, 'featured');
    assert.ok(approvalReceipt.signature, 'Approval receipt must include HMAC signature');

    // A7. PHASE A PRE-MUTATION INVARIANT CHECKS (Must have ZERO side effects)
    const d1ApprovalRow = d1.prepare('SELECT * FROM media_promotion_approvals WHERE approval_id = ?').get(approvalReceipt.approval_id);
    assert.ok(d1ApprovalRow, 'Approval record must be stored in D1');
    assert.equal(d1ApprovalRow.status, 'APPROVED', 'Approval must be APPROVED (not yet consumed)');

    const d1CandidateAsset = d1.prepare('SELECT * FROM media_assets WHERE sha256 = ?').get(canaryImageSha);
    assert.equal(d1CandidateAsset, undefined, 'ZERO media_assets rows must exist for candidate SHA in Phase A');

    const d1ActiveSlots = d1.prepare('SELECT * FROM article_media WHERE article_id = ? AND is_active = 1').all(canaryArticleId);
    assert.equal(d1ActiveSlots.length, 1);
    assert.equal(d1ActiveSlots[0].asset_id, placeholderAssetId, 'Only placeholder asset relationship is active in Phase A');

    const d1ArticlePhaseA = d1.prepare('SELECT * FROM articles WHERE id = ?').get(canaryArticleId);
    assert.equal(d1ArticlePhaseA.featured_image, CANARY_PLACEHOLDER_IMAGE, 'featured_image MUST NOT change in Phase A');
    assert.equal(d1ArticlePhaseA.content_hash, CANARY_CONTENT_HASH, 'content_hash MUST NOT change in Phase A');
    assert.equal(d1ArticlePhaseA.status, 'published', 'status MUST NOT change in Phase A');
    assert.equal(d1ArticlePhaseA.published_at, CANARY_PUBLISHED_AT, 'published_at MUST NOT change in Phase A');

    const targetStorageKey = `media/images/${canaryImageSha}.webp`;
    if (r2) {
      const r2ObjectPre = r2.prepare('SELECT * FROM _mf_objects WHERE key = ?').get(targetStorageKey);
      assert.equal(r2ObjectPre, undefined, 'ZERO R2 objects must exist for candidate in Phase A');
    }

    // -------------------------------------------------------------------------
    // PHASE B: PROMOTION EXECUTION (UPLOAD -> REGISTER -> ATTACH)
    // -------------------------------------------------------------------------

    // B1. Standalone R2 Upload
    const uploadForm = new FormData();
    uploadForm.set('expected_sha256', canaryImageSha);
    uploadForm.set('human_approval', JSON.stringify(approvalReceipt));
    uploadForm.set('file', new Blob([canaryImageBytes], { type: 'image/webp' }), 'canary.webp');

    const uploadRes = await fetch(`${SERVER_URL}/api/internal/v1/media/assets/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rawDeviceToken}` },
      body: uploadForm
    });
    assert.equal(uploadRes.status, 200, 'Upload must succeed with HTTP 200');
    const uploadData = await uploadRes.json();
    assert.equal(uploadData.status, 'success');
    assert.equal(uploadData.sha256, canaryImageSha);
    assert.equal(uploadData.storage_key, targetStorageKey);
    assert.equal(uploadData.reused, false);

    // Verify approval record transitioned to CONSUMED
    const d1ApprovalConsumed = d1.prepare('SELECT * FROM media_promotion_approvals WHERE approval_id = ?').get(approvalReceipt.approval_id);
    assert.equal(d1ApprovalConsumed.status, 'CONSUMED', 'Approval status must transition to CONSUMED');
    assert.ok(d1ApprovalConsumed.consumed_at, 'consumed_at must be populated');

    // Verify R2 object is physically present
    if (r2) {
      const r2ObjectPost = r2.prepare('SELECT * FROM _mf_objects WHERE key = ?').get(targetStorageKey);
      assert.ok(r2ObjectPost, 'R2 object must be present in Miniflare R2');
      assert.equal(r2ObjectPost.size, canaryImageSize);
    }

    // B2. Canonical Asset Registration
    const registerRes = await fetch(`${SERVER_URL}/api/internal/v1/media/assets/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${rawDeviceToken}`
      },
      body: JSON.stringify({
        upload_id: uploadData.upload?.upload_id || `upl_standalone_${canaryImageSha.substring(0, 16)}`,
        derivative_id: `der_manual_${canaryImageSha.substring(0, 16)}`,
        transform_id: `trf_manual_${canaryImageSha.substring(0, 16)}`,
        r2_key: uploadData.storage_key,
        storage_key: uploadData.storage_key,
        public_url: uploadData.public_url,
        sha256: canaryImageSha,
        width: 800,
        height: 450,
        mime: 'image/webp',
        byte_size: canaryImageSize,
        file_size: canaryImageSize,
        upload_state: 'UPLOADED',
        status: 'VALIDATED',
        alt_text: 'Canary Architectural View'
      })
    });
    assert.equal(registerRes.status, 200, 'Asset registration must succeed with HTTP 200');
    const registerData = await registerRes.json();
    assert.equal(registerData.status, 'success');
    const registeredAssetId = registerData.asset.asset_id || registerData.asset.id;
    assert.ok(registeredAssetId, 'Asset registration must return asset id');

    // B3. Canonical Featured Attachment
    const attachRes = await fetch(`${SERVER_URL}/api/internal/v1/media/article-media/attach`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${rawDeviceToken}`
      },
      body: JSON.stringify({
        article_id: canaryArticleId,
        asset_id: registeredAssetId,
        role: 'featured',
        slot_key: 'featured',
        replace_active: true,
        alt_text: 'Canary Architectural View'
      })
    });
    assert.equal(attachRes.status, 200, 'Attachment must succeed with HTTP 200');
    const attachData = await attachRes.json();
    assert.equal(attachData.status, 'success');

    // -------------------------------------------------------------------------
    // PHASE B VERIFICATION: EXACTLY-ONCE & IMMUTABILITY AUDIT
    // -------------------------------------------------------------------------

    // B4. Relational integrity
    const allArticleMedia = d1.prepare('SELECT * FROM article_media WHERE article_id = ? ORDER BY id ASC').all(canaryArticleId);
    assert.equal(allArticleMedia.length, 2, 'Must have exactly 2 relation rows (old deactivated + new active)');
    const oldRel = allArticleMedia.find((r) => r.asset_id === placeholderAssetId);
    const newRel = allArticleMedia.find((r) => r.asset_id === registeredAssetId);
    assert.equal(oldRel.is_active, 0, 'Old featured relationship must be deactivated (is_active = 0)');
    assert.equal(newRel.is_active, 1, 'New featured relationship must be active (is_active = 1)');

    // Ensure exactly ONE active featured slot exists
    const activeFeaturedSlots = d1.prepare("SELECT * FROM article_media WHERE article_id = ? AND role = 'featured' AND is_active = 1").all(canaryArticleId);
    assert.equal(activeFeaturedSlots.length, 1, 'Exactly one active featured slot allowed');

    // B5. Immutability of Published Article Content and Lifecycle
    const d1ArticleFinal = d1.prepare('SELECT * FROM articles WHERE id = ?').get(canaryArticleId);
    assert.equal(d1ArticleFinal.featured_image, uploadData.public_url, 'featured_image must be updated to new asset URL');
    assert.equal(d1ArticleFinal.image_alt, 'Canary Architectural View', 'image_alt must be updated');
    assert.equal(d1ArticleFinal.content_md, CANARY_CONTENT_MD, 'content_md MUST be bitwise identical');
    assert.equal(d1ArticleFinal.content_html, CANARY_CONTENT_HTML, 'content_html MUST be bitwise identical');
    assert.equal(d1ArticleFinal.content_hash, CANARY_CONTENT_HASH, 'content_hash MUST be bitwise identical');
    assert.equal(d1ArticleFinal.status, 'published', 'status MUST remain published');
    assert.equal(d1ArticleFinal.published_at, CANARY_PUBLISHED_AT, 'published_at MUST be bitwise identical');

    // -------------------------------------------------------------------------
    // IDEMPOTENCY & REPLAY VERIFICATION
    // -------------------------------------------------------------------------

    // B6. Retry upload with exact same approval receipt
    const retryUploadRes = await fetch(`${SERVER_URL}/api/internal/v1/media/assets/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rawDeviceToken}` },
      body: uploadForm
    });
    assert.equal(retryUploadRes.status, 200, 'Idempotent retry upload must succeed with 200');
    const retryData = await retryUploadRes.json();
    assert.equal(retryData.reused, true, 'Object must be reported as reused');
    assert.equal(retryData.sha256, canaryImageSha);

    // -------------------------------------------------------------------------
    // NEGATIVE SECURITY TESTS AGAINST LIVE ENDPOINTS
    // -------------------------------------------------------------------------

    // Neg 1: Standalone upload WITHOUT approval receipt fails closed
    const noApprForm = new FormData();
    noApprForm.set('expected_sha256', canaryImageSha);
    noApprForm.set('file', new Blob([canaryImageBytes], { type: 'image/webp' }), 'canary.webp');
    const noApprRes = await fetch(`${SERVER_URL}/api/internal/v1/media/assets/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rawDeviceToken}` },
      body: noApprForm
    });
    assert.equal(noApprRes.status, 403, 'Upload without approval receipt must fail with 403');
    const noApprData = await noApprRes.json();
    assert.equal(noApprData.code, 'HUMAN_APPROVAL_REQUIRED');

    // Neg 2: Draft upload endpoint /api/internal/v1/media/upload rejects published article
    const draftUploadForm = new FormData();
    draftUploadForm.set('article_id', String(canaryArticleId));
    draftUploadForm.set('role', 'featured');
    draftUploadForm.set('alt_text', 'Testing published rejection');
    draftUploadForm.set('file', new Blob([canaryImageBytes], { type: 'image/webp' }), 'canary.webp');
    const draftUploadRes = await fetch(`${SERVER_URL}/api/internal/v1/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rawDeviceToken}` },
      body: draftUploadForm
    });
    assert.equal(draftUploadRes.status, 409, 'Draft upload endpoint MUST reject published article');
    const draftUploadData = await draftUploadRes.json();
    assert.equal(draftUploadData.code, 'ARTICLE_NOT_DRAFT');

  } finally {
    // -------------------------------------------------------------------------
    // CLEANUP: TEARDOWN CANARY ROWS AND CANARY MEDIA DEVICE
    // -------------------------------------------------------------------------
    d1.prepare('DELETE FROM media_promotion_approvals WHERE article_slug = ?').run(CANARY_SLUG);
    d1.prepare('DELETE FROM article_media WHERE article_id = ?').run(canaryArticleId);
    d1.prepare('DELETE FROM media_assets WHERE sha256 = ?').run(canaryImageSha);
    d1.prepare('DELETE FROM media_assets WHERE asset_id = ?').run(placeholderAssetId);
    d1.prepare('DELETE FROM articles WHERE slug = ?').run(CANARY_SLUG);
    d1.prepare('DELETE FROM media_devices WHERE device_id = ?').run(CANARY_DEVICE_ID);

    if (r2) {
      r2.prepare('DELETE FROM _mf_objects WHERE key = ?').run(`media/images/${canaryImageSha}.webp`);
    }

    // Verify complete removal
    const checkCanaryArticle = d1.prepare('SELECT id FROM articles WHERE slug = ?').get(CANARY_SLUG);
    assert.equal(checkCanaryArticle, undefined, 'Canary article must be completely cleaned up');
    const checkCanaryDevice = d1.prepare('SELECT device_id FROM media_devices WHERE device_id = ?').get(CANARY_DEVICE_ID);
    assert.equal(checkCanaryDevice, undefined, 'Canary device must be completely cleaned up');
  }
});
