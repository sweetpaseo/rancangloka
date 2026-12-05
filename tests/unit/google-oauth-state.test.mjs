import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_OAUTH_CALLBACK_PATH,
  isGoogleOAuthCallbackRequest,
  isGoogleOAuthStateValid,
  isGoogleOAuthAuthorizationCodeValid,
} from '../../src/lib/growth/google-oauth-state.mjs';

const state = 'A'.repeat(43);

test('only the exact OAuth callback GET bypasses the Admin session gate', () => {
  assert.equal(isGoogleOAuthCallbackRequest(GOOGLE_OAUTH_CALLBACK_PATH, 'GET'), true);
  assert.equal(isGoogleOAuthCallbackRequest(GOOGLE_OAUTH_CALLBACK_PATH, 'POST'), false);
  assert.equal(isGoogleOAuthCallbackRequest('/admin/google/callback/extra', 'GET'), false);
  assert.equal(isGoogleOAuthCallbackRequest('/admin/google/connect', 'GET'), false);
});

test('OAuth state is bound to the initiating browser cookie', () => {
  assert.equal(isGoogleOAuthStateValid(state, state), true);
  assert.equal(isGoogleOAuthStateValid(state, 'B'.repeat(43)), false);
  assert.equal(isGoogleOAuthStateValid('', state), false);
  assert.equal(isGoogleOAuthStateValid('bad-state', 'bad-state'), false);
});

test('authorization code validation is bounded and can be checked after OAuth error state', () => {
  assert.equal(isGoogleOAuthAuthorizationCodeValid('google-code'), true);
  assert.equal(isGoogleOAuthAuthorizationCodeValid(''), false);
  assert.equal(isGoogleOAuthAuthorizationCodeValid('x'.repeat(4097)), false);
});
