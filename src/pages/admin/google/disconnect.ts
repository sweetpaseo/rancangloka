import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../lib/auth.ts';
import { getDb } from '../../../lib/db.ts';
import { disconnectGoogleGrowth } from '../../../lib/growth/google.ts';

export const prerender = false;

export const POST: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) return new Response('Unauthorized', { status: 401 });
  if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });
  try {
    const db = await getDb(locals);
    if (!db) throw new Error('DATABASE_UNAVAILABLE');
    await disconnectGoogleGrowth(db, env);
    return context.redirect('/admin/google?google=disconnected', 303);
  } catch {
    return context.redirect('/admin/google?google=disconnect_failed', 303);
  }
};
