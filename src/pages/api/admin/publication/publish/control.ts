import type { APIRoute } from 'astro';
import { getDb } from '../../../../../lib/db.ts';
import { getArticleReadiness } from '../../../../../lib/publication/service.ts';
import { getArticleReviewState } from '../../../../../lib/publication/editorial-review-service.ts';
import {
  schedulePlanForExecution,
  publishNow,
  cancelExecution,
  retryExecution,
  inspectExecution
} from '../../../../../lib/publication/publisher-service.ts';

/**
 * Scheduled Publisher Operator Controls API Endpoint (PUBLICATION-2)
 *
 * Provides human-in-the-loop actions:
 * - GET: Inspects an execution and its audit history (?execution_id=...)
 * - POST:
 *   - action: 'schedule' -> schedules an active plan for execution
 *   - action: 'publish_now' -> runs pre-publish gate and publishes immediately (NO BYPASS!)
 *   - action: 'cancel' -> cancels a scheduled or retrying execution
 *   - action: 'retry' -> resets a failed execution for another attempt
 */
export const GET: APIRoute = async ({ url, locals }) => {
  try {
    const db = (await getDb(locals)) || (locals as any)?.db || (locals as any)?.runtime?.env?.DB;
    const executionId = url.searchParams.get('execution_id');

    if (!executionId) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Missing execution_id query parameter' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await inspectExecution(db, executionId);

    return new Response(
      JSON.stringify({ status: 'success', data }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: err.message }),
      { status: err.message.includes('NOT_FOUND') ? 404 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = await request.json();
    const db = (await getDb(locals)) || (locals as any)?.db || (locals as any)?.runtime?.env?.DB;
    const action = body.action;
    const actor = body.actor || 'admin_operator';

    if (!action) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Missing action field' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    switch (action) {
      case 'schedule': {
        if (!body.plan_id) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Missing plan_id for schedule action' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        const execution = await schedulePlanForExecution(db, body.plan_id, actor);
        return new Response(
          JSON.stringify({ status: 'success', execution }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      case 'publish_now': {
        let targetId = body.execution_id || body.plan_id;

        // Support direct article_id dispatch from editorial review
        if (!targetId && body.article_id) {
          const articleId = Number(body.article_id);
          if (!Number.isFinite(articleId)) {
            return new Response(
              JSON.stringify({ status: 'error', message: 'Invalid article_id parameter' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
          }

          // 1. Fresh revalidation of readiness (skipCache: true)
          const readiness = await getArticleReadiness(db, articleId, { skipCache: true });
          if (!readiness || !readiness.is_ready) {
            return new Response(
              JSON.stringify({
                status: 'error',
                errorClass: 'READINESS_NOT_READY',
                message: 'Article is not ready for publication',
                blockers: readiness?.blockers || []
              }),
              { status: 412, headers: { 'Content-Type': 'application/json' } }
            );
          }

          // 1b. Fresh revalidation of decoupled editorial review state (all media slots)
          const reviewState = await getArticleReviewState(db, articleId);
          const isReviewPublishable = reviewState?.overall?.can_publish ?? false;
          if (!reviewState || !isReviewPublishable) {
            return new Response(
              JSON.stringify({
                status: 'error',
                errorClass: 'EDITORIAL_APPROVAL_INCOMPLETE',
                message: 'Article has incomplete editorial or media approvals',
                blockers: reviewState?.overall?.blockers || []
              }),
              { status: 412, headers: { 'Content-Type': 'application/json' } }
            );
          }

          // 2. Fresh revalidation of article status and content_hash
          const article = await db
            .prepare('SELECT id, status, content_hash FROM articles WHERE id = ? LIMIT 1')
            .bind(articleId)
            .first();

          if (!article) {
            return new Response(
              JSON.stringify({ status: 'error', message: 'Article not found' }),
              { status: 404, headers: { 'Content-Type': 'application/json' } }
            );
          }

          if (article.status === 'published') {
            return new Response(
              JSON.stringify({ status: 'error', message: 'Article is already published' }),
              { status: 409, headers: { 'Content-Type': 'application/json' } }
            );
          }

          // 3. Resolve active plan or create manual dispatch plan
          let activePlan = await db
            .prepare("SELECT plan_id, content_hash FROM article_publication_plans WHERE article_id = ? AND plan_status = 'PLANNED' ORDER BY created_at DESC LIMIT 1")
            .bind(articleId)
            .first();

          if (activePlan && activePlan.content_hash === article.content_hash) {
            targetId = activePlan.plan_id;
          } else {
            const readinessRow = await db
              .prepare("SELECT id FROM article_publication_readiness WHERE article_id = ? ORDER BY evaluated_at DESC, id DESC LIMIT 1")
              .bind(articleId)
              .first();

            const readinessId = readinessRow?.id || 1;
            const featuredAssetId = readiness.media?.asset_id || '';
            const planRandomSuffix = Math.random().toString(36).substring(2, 10);
            const planId = `plan_man_${planRandomSuffix}`;

            await db
              .prepare(`
                INSERT INTO article_publication_plans (
                  plan_id, article_id, readiness_id, content_hash, featured_asset_id,
                  target_publish_at, target_publish_local, timezone, plan_status,
                  planner_profile, planner_version, priority_score, slot_index,
                  jitter_seconds, reason_codes, scheduling_mode
                ) VALUES (
                  ?, ?, ?, ?, ?,
                  datetime('now'), 'MANUAL_PUBLISH_NOW', 'Asia/Jakarta', 'PLANNED',
                  'MANUAL_DISPATCH', '1.0.0', 100.0, 1,
                  0, '["OPERATOR_PUBLISH_NOW"]', 'editorial_signoff'
                )
              `)
              .bind(planId, articleId, readinessId, article.content_hash, featuredAssetId)
              .run();

            targetId = planId;
          }

          if (!targetId) {
            return new Response(
              JSON.stringify({
                status: 'error',
                errorClass: 'PLANNING_FAILED',
                message: 'Failed to create or resolve active publication plan for article'
              }),
              { status: 422, headers: { 'Content-Type': 'application/json' } }
            );
          }
        }

        if (!targetId) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Missing execution_id, plan_id, or article_id for publish_now action' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        // Exactly same gate - NO BYPASS!
        const ctx = (locals as any)?.runtime?.ctx || (locals as any)?.ctx;
        const result = await publishNow(db, targetId, actor, body.nowUtc, { ctx });
        return new Response(
          JSON.stringify({ status: 'success', result }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      case 'cancel': {
        if (!body.execution_id) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Missing execution_id for cancel action' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        await cancelExecution(db, body.execution_id, actor, body.reason);
        return new Response(
          JSON.stringify({ status: 'success', message: 'Execution cancelled' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      case 'retry': {
        if (!body.execution_id) {
          return new Response(
            JSON.stringify({ status: 'error', message: 'Missing execution_id for retry action' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        const execution = await retryExecution(db, body.execution_id, actor);
        return new Response(
          JSON.stringify({ status: 'success', execution }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ status: 'error', message: `Unknown action: ${action}` }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: err.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
