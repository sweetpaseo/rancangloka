import type { APIRoute } from 'astro';
import { getDb } from '../../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../../lib/media/device-auth.ts';
import {
  checkKeywordCannibalization,
  reserveBridgeTopicPreProduction
} from '../../../../../../lib/bridge/editorial-gateway-service.ts';

export const GET: APIRoute = async ({ request, url, locals }) => {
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

  const keyword = url.searchParams.get('keyword') || '';
  const slug = url.searchParams.get('slug') || '';

  if (!keyword && !slug) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'PARAM_REQUIRED',
        message: 'Parameter "keyword" atau "slug" wajib disertakan.'
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // 2. Perform Cannibalization & Slug Check
  const result = await checkKeywordCannibalization(db, keyword, slug);

  return new Response(
    JSON.stringify({
      status: 'success',
      data: result
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    }
  );
};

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

  let body: any;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.'
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const focusKeyword = body.focus_keyword || body.keyword || '';
  const title = body.title || focusKeyword;
  const slug = body.slug || '';
  const idempotencyKey = body.idempotency_key || `idemp_bridge_${Date.now()}`;
  const categoryId = Number(body.category_id || 1);

  if (!focusKeyword) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'KEYWORD_REQUIRED',
        message: 'Field "focus_keyword" wajib diisi.'
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 2. Perform Pre-Production Topic Reservation
  const reservationResult = await reserveBridgeTopicPreProduction(db, {
    topic_id: body.topic_id,
    focus_keyword: focusKeyword,
    title,
    slug,
    category_id: categoryId,
    device_id: auth.deviceId || 'bridge_operator_device',
    idempotency_key: idempotencyKey,
    task_id: body.task_id,
    lease_ttl_minutes: body.lease_ttl_minutes || 120
  });

  const httpStatus = reservationResult.success ? 200 : (reservationResult.screening?.action === 'BLOCK' ? 409 : 422);

  return new Response(
    JSON.stringify({
      status: reservationResult.success ? 'success' : 'error',
      data: reservationResult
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
};
