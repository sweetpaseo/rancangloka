import type { APIRoute } from 'astro';
import { getDb } from '../../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../../lib/media/device-auth.ts';
import {
  ingestDraftArticle,
  validateArticlePackage,
  type BridgeArticlePackageInput
} from '../../../../../../lib/bridge/editorial-gateway-service.ts';

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;

  // 1. Device Authentication Guard
  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'UNAUTHORIZED_BRIDGE_DEVICE',
        message: auth.error || 'Autentikasi kredensial perangkat LokaBridge diperlukan.'
      }),
      {
        status: auth.statusCode || 401,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, private',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      }
    );
  }

  // 2. Parse JSON Payload
  let body: BridgeArticlePackageInput;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'INVALID_JSON_BODY',
        message: 'Payload request harus berupa JSON yang valid.'
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 3. Preflight Schema Validation
  if (!body.title || !body.content_md || !body.focus_keyword || !body.idempotency_key) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'MISSING_REQUIRED_FIELDS',
        message: 'Field title, content_md, focus_keyword, dan idempotency_key wajib diisi.'
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 4. Ingest Draft Article (Fail-safe, Draft Only, manual_hold = 1)
  try {
    const result = await ingestDraftArticle(db, env, body, auth.deviceId || 'bridge_operator_device');
    const httpStatus = result.status === 'replayed' ? 200 : 201;

    return new Response(
      JSON.stringify({
        status: 'success',
        data: result
      }),
      {
        status: httpStatus,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, private',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      }
    );
  } catch (err: any) {
    const isClientError = err.message.includes('DOD_GATE_A_REJECTED') || err.message.includes('IDEMPOTENCY_KEY_REQUIRED');
    return new Response(
      JSON.stringify({
        status: 'error',
        code: isClientError ? 'VALIDATION_FAILED' : 'INTERNAL_INGEST_ERROR',
        message: err.message
      }),
      {
        status: isClientError ? 422 : 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
};
