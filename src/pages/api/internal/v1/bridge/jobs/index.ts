import type { APIRoute } from 'astro';
import { getDb } from '../../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../../lib/media/device-auth.ts';
import {
  admitAndStagePackage,
  processImportPipelines,
  type BridgeStructuredPackage
} from '../../../../../../lib/bridge/import-orchestrator.ts';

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

  // 2. Parse Package Payload
  let payload: BridgeStructuredPackage;
  try {
    payload = await request.json();
  } catch (_) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'INVALID_JSON_PAYLOAD',
        message: 'Request body bukan JSON yang valid.'
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 3. Admission & Staging
  try {
    const { job, is_replayed } = await admitAndStagePackage(
      db,
      env,
      payload,
      auth.deviceId || 'bridge_studio_device'
    );

    if (is_replayed) {
      return new Response(
        JSON.stringify({
          status: 'success',
          action: 'replayed',
          job_id: job.job_id,
          production_id: job.production_id,
          overall_status: job.overall_status,
          reader_preview_url: job.reader_preview_url,
          job
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store, private'
          }
        }
      );
    }

    // Process pipelines asynchronously or synchronously for fast response
    // For cloudflare worker safety, we kick off pipeline processing
    let processedJob = job;
    try {
      processedJob = await processImportPipelines(db, env, job.job_id);
    } catch (pipelineErr: any) {
      console.warn('[Bridge Jobs API] Pipeline validation notice:', pipelineErr.message);
      // Even if pipeline validation fails (e.g. NEEDS_ATTENTION), job is saved durably in D1
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        action: 'staged_and_accepted',
        job_id: job.job_id,
        production_id: job.production_id,
        overall_status: processedJob.overall_status,
        reader_preview_url: processedJob.reader_preview_url,
        job: processedJob
      }),
      {
        status: 201,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, private'
        }
      }
    );
  } catch (err: any) {
    console.error('[Bridge Jobs API] Admission error:', err);
    const status = err.statusCode || 500;
    return new Response(
      JSON.stringify({
        status: 'error',
        code: err.code || 'ADMISSION_FAILED',
        message: err.message || 'Gagal memproses paket draf editorial.',
        validation_results: err.validationResults || null
      }),
      {
        status,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
};

export const GET: APIRoute = async ({ request, url, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;

  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return new Response(
      JSON.stringify({ status: 'error', code: 'UNAUTHORIZED_BRIDGE_DEVICE' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const productionId = url.searchParams.get('production_id');

  try {
    let query = 'SELECT job_id, production_id, article_id, overall_status, reader_preview_url, created_at, updated_at FROM bridge_import_jobs';
    const params: any[] = [];

    if (productionId) {
      query += ' WHERE production_id = ? ORDER BY id DESC LIMIT 20';
      params.push(productionId);
    } else {
      query += ' ORDER BY id DESC LIMIT 20';
    }

    const rows = await db.prepare(query).bind(...params).all();

    return new Response(
      JSON.stringify({
        status: 'success',
        jobs: rows?.results || []
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: err.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
