import type { APIRoute } from 'astro';
import { getDb } from '../../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../../lib/media/device-auth.ts';
import { getCalendarPublicationSlots } from '../../../../../../lib/bridge/import-orchestrator.ts';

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

  const dateParam = url.searchParams.get('date') || undefined;

  try {
    const calendar = await getCalendarPublicationSlots(db, dateParam);
    return new Response(JSON.stringify({ status: 'success', calendar }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, private'
      }
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        status: 'error',
        code: 'CALENDAR_QUERY_FAILED',
        message: err.message
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
