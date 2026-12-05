export const GOOGLE_OAUTH_CALLBACK_PATH = '/admin/google/callback';

export function isGoogleOAuthCallbackRequest(pathname, method) {
  return pathname === GOOGLE_OAUTH_CALLBACK_PATH &&
    String(method || '').toUpperCase() === 'GET';
}

export function isGoogleOAuthStateValid(cookieState, queryState) {
  return typeof cookieState === 'string' &&
    typeof queryState === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(cookieState) &&
    cookieState === queryState;
}

export function isGoogleOAuthAuthorizationCodeValid(code) {
  return typeof code === 'string' && code.length > 0 && code.length <= 4096;
}
