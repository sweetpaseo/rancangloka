import type { APIRoute } from 'astro';
import { getDb } from '../../../../../lib/db.ts';
import { ADMIN_COOKIE_NAME, isValidAdminSession } from '../../../../../lib/auth.ts';
import {
  getArticleReviewState,
  recordTextApproval,
  recordTextRevisionRequest,
  recordMediaApproval,
  recordMediaRevisionRequest,
  replaceSlotMedia
} from '../../../../../lib/publication/editorial-review-service.ts';

export const GET: APIRoute = async ({ params, locals, cookies }) => {
  try {
    const env = (locals as any)?.runtime?.env || (import.meta as any).env || {};
    const sessionCookie = cookies.get(ADMIN_COOKIE_NAME);
    const isAuthenticated = await isValidAdminSession(sessionCookie, env);

    if (!isAuthenticated) {
      return new Response(JSON.stringify({ status: 'error', message: 'Unauthorized: Sesi admin tidak valid.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const rawId = String(params.id || '');
    const articleId = parseInt(rawId, 10);
    if (isNaN(articleId)) {
      return new Response(JSON.stringify({ status: 'error', message: 'Invalid article ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const db = (await getDb(locals)) || (locals as any)?.db || (locals as any)?.runtime?.env?.DB;
    const reviewState = await getArticleReviewState(db, articleId);

    return new Response(JSON.stringify({ status: 'success', reviewState }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    const statusCode = err.message?.includes('ARTICLE_NOT_FOUND') ? 404 : 500;
    return new Response(JSON.stringify({ status: 'error', message: err.message }), {
      status: statusCode,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST: APIRoute = async ({ params, request, locals, cookies }) => {
  try {
    const env = (locals as any)?.runtime?.env || (import.meta as any).env || {};
    const sessionCookie = cookies.get(ADMIN_COOKIE_NAME);
    const isAuthenticated = await isValidAdminSession(sessionCookie, env);

    if (!isAuthenticated) {
      return new Response(JSON.stringify({ status: 'error', message: 'Unauthorized: Sesi admin tidak valid.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const rawId = String(params.id || '');
    const articleId = parseInt(rawId, 10);
    if (isNaN(articleId)) {
      return new Response(JSON.stringify({ status: 'error', message: 'Invalid article ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const body = await request.json().catch(() => ({}));
    const action = body.action;
    const actor = body.actor || body.approved_by || 'Chief Editor';
    const notes = body.notes || body.review_notes || '';
    const reason = body.reason || body.rejection_reason || notes || '';

    const db = (await getDb(locals)) || (locals as any)?.db || (locals as any)?.runtime?.env?.DB;
    const bucket = env?.MEDIA_BUCKET;

    let result: any;

    switch (action) {
      case 'approve_text':
        result = await recordTextApproval(db, {
          articleId,
          approvedBy: actor,
          notes
        });
        break;

      case 'revision_text':
        result = await recordTextRevisionRequest(db, {
          articleId,
          requestedBy: actor,
          reason,
          notes
        });
        break;

      case 'approve_media': {
        const slotKey = body.slot_key || body.slotKey;
        const assetId = body.asset_id || body.assetId;
        if (!slotKey || !assetId) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Parameter slot_key dan asset_id wajib untuk persetujuan media.' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        result = await recordMediaApproval(db, {
          articleId,
          slotKey,
          assetId,
          approvedBy: actor,
          notes
        });
        break;
      }

      case 'revision_media': {
        const slotKey = body.slot_key || body.slotKey;
        if (!slotKey) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Parameter slot_key wajib dipilih untuk permohonan revisi gambar.' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        result = await recordMediaRevisionRequest(db, {
          articleId,
          slotKey,
          requestedBy: actor,
          reason,
          notes
        });
        break;
      }

      case 'replace_media': {
        const slotKey = body.slot_key || body.slotKey;
        const assetId = body.asset_id || body.assetId;
        const caption = body.caption;
        const altText = body.alt_text || body.altText;
        if (!slotKey || !assetId) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Parameter slot_key dan asset_id wajib untuk penggantian media.' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        result = await replaceSlotMedia(db, {
          articleId,
          slotKey,
          assetId,
          caption,
          altText,
          bucket
        });
        break;
      }

      default:
        return new Response(
          JSON.stringify({
            status: 'error',
            message: `Aksi tidak dikenali: '${action}'. Pilihan valid: approve_text, revision_text, approve_media, revision_media, replace_media`
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        action,
        reviewState: result.reviewState
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    const isClientError =
      err.message?.includes('REQUIRED') ||
      err.message?.includes('NOT_FOUND') ||
      err.message?.includes('INVALID');
    return new Response(JSON.stringify({ status: 'error', message: err.message }), {
      status: isClientError ? 400 : 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
