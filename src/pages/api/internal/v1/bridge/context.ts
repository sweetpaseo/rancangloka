import type { APIRoute } from 'astro';
import { getDb } from '../../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../../lib/media/device-auth.ts';
import { getEditorialContext } from '../../../../../lib/bridge/editorial-gateway-service.ts';

export const GET: APIRoute = async ({ request, locals }) => {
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

  // 2. Return Comprehensive Editorial Context
  const context = getEditorialContext();

  return new Response(
    JSON.stringify({
      status: 'success',
      data: context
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
