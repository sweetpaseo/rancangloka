import type { APIRoute } from 'astro';
import { getDb } from '../../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../../lib/media/device-auth.ts';
import {
  getImportJob,
  retryFailedAsset,
  processImportPipelines
} from '../../../../../../lib/bridge/import-orchestrator.ts';

export const GET: APIRoute = async ({ request, params, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;

  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'UNAUTHORIZED_BRIDGE_DEVICE' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const jobId = params.id;
  if (!jobId) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'MISSING_JOB_ID' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { job, asset_jobs } = await getImportJob(db, jobId);
    return new Response(
      JSON.stringify({
        status: 'success',
        job,
        asset_jobs
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, private'
        }
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'JOB_QUERY_FAILED',
        message: err.message || 'Gagal mengambil data status job.'
      }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const POST: APIRoute = async ({ request, params, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;

  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'UNAUTHORIZED_BRIDGE_DEVICE' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const jobId = params.id;
  if (!jobId) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'MISSING_JOB_ID' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch (_) {}

  const action = body.action || 'retry_pipelines';

  try {
    if (action === 'retry_asset' && body.visual_id) {
      const res = await retryFailedAsset(db, env, jobId, body.visual_id, body.replacement_url);
      return new Response(JSON.stringify({ status: 'success', retry_result: res }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      // Re-run all pipelines
      const updatedJob = await processImportPipelines(db, env, jobId);
      return new Response(JSON.stringify({ status: 'success', job: updatedJob }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'RETRY_FAILED',
        message: err.message || 'Gagal mengeksekusi retry.'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
