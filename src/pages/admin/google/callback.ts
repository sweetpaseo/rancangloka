import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db.ts';
import {
  finishGoogleAuthorization,
  getGoogleStateCookieName,
  googleOAuthConfigured,
} from '../../../lib/growth/google.ts';
import {
  isGoogleOAuthStateValid,
  isGoogleOAuthAuthorizationCodeValid,
} from '../../../lib/growth/google-oauth-state.mjs';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const { cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const stateCookie = cookies.get(getGoogleStateCookieName())?.value || '';
  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  const providerError = url.searchParams.get('error');

  // Admin sessions stay SameSite=Strict. This exact GET is admitted by middleware
  // only so the browser's short-lived SameSite=Lax OAuth state cookie can complete
  // the cross-site return. Matching state proves this browser initiated the flow.
  cookies.delete(getGoogleStateCookieName(), { path: '/admin/google/callback' });
  if (!isGoogleOAuthStateValid(stateCookie, state)) {
    return context.redirect('/admin/google?google=state_invalid', 302);
  }
  if (providerError) return context.redirect('/admin/google?google=consent_denied', 302);
  if (!isGoogleOAuthAuthorizationCodeValid(code)) {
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
