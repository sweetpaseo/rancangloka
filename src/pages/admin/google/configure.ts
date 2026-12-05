import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../lib/auth.ts';
import { getDb } from '../../../lib/db.ts';
import { saveGoogleProperties } from '../../../lib/growth/google.ts';

export const prerender = false;

export const POST: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) return new Response('Unauthorized', { status: 401 });
  if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });

  try {
    const form = await request.formData();
    const siteUrl = String(form.get('gscSiteUrl') || '');
    const ga4PropertyId = String(form.get('ga4PropertyId') || '');
    const db = await getDb(locals);
    if (!db) throw new Error('DATABASE_UNAVAILABLE');
    await saveGoogleProperties(db, env, siteUrl, ga4PropertyId);
    return context.redirect('/admin/google?google=properties_saved', 303);
  } catch (error: any) {
    const code = typeof error?.message === 'string' && /^[A-Z0-9_:-]{1,80}$/i.test(error.message)
      ? error.message.toLowerCase()
      : 'property_save_failed';
    return context.redirect('/admin/google?google=' + encodeURIComponent(code), 303);
  }
};
