import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../lib/auth.ts';
import { getDb } from '../../../lib/db.ts';
import {
  finishGoogleAuthorization,
  getGoogleStateCookieName,
  googleOAuthConfigured,
} from '../../../lib/growth/google.ts';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) {
    cookies.delete(getGoogleStateCookieName(), { path: '/admin/google/callback' });
    return context.redirect('/admin/login?redirect=' + encodeURIComponent(url.pathname), 302);
  }

  const stateCookie = cookies.get(getGoogleStateCookieName())?.value || '';
  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  const providerError = url.searchParams.get('error');
  cookies.delete(getGoogleStateCookieName(), { path: '/admin/google/callback' });

  if (providerError) return context.redirect('/admin/google?google=consent_denied', 302);
  if (!stateCookie || !state || stateCookie !== state || !code || code.length > 4096) {
    return context.redirect('/admin/google?google=state_invalid', 302);
  }
  if (!googleOAuthConfigured(env)) return context.redirect('/admin/google?google=setup_required', 302);

  try {
    const db = await getDb(locals);
    if (!db) return context.redirect('/admin/google?google=database_unavailable', 302);
    await finishGoogleAuthorization(db, env, code, url.origin);
    return context.redirect('/admin/google?google=connected', 302);
  } catch (error: any) {
    const code = typeof error?.message === 'string' && error.message.startsWith('GOOGLE_')
      ? error.message.toLowerCase()
      : 'connect_failed';
    return context.redirect('/admin/google?google=' + encodeURIComponent(code), 302);
  }
};
