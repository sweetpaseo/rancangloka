import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../lib/auth.ts';
import {
  buildGoogleAuthorizationUrl,
  createGoogleOAuthState,
  getGoogleStateCookieName,
  googleOAuthConfigured,
} from '../../../lib/growth/google.ts';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) {
    return context.redirect('/admin/login?redirect=' + encodeURIComponent(url.pathname), 302);
  }
  if (!googleOAuthConfigured(env)) {
    return context.redirect('/admin/google?google=setup_required', 302);
  }

  const state = createGoogleOAuthState();
  const secure = url.protocol === 'https:';
  cookies.set(getGoogleStateCookieName(), state, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/admin/google/callback',
    maxAge: 600,
  });
  try {
    return context.redirect(buildGoogleAuthorizationUrl(url.origin, state, env), 302);
  } catch {
    cookies.delete(getGoogleStateCookieName(), { path: '/admin/google/callback' });
    return context.redirect('/admin/google?google=setup_required', 302);
  }
};
