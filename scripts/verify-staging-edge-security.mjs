/**
 * Live Staging Edge Verification Script
 * Tests edge behavior on https://rancangloka-staging.chandrajoyko.workers.dev
 */
import {
  createReaderPreviewToken,
  createAdminSessionToken
} from '../src/lib/auth.ts';

const BASE_URL = 'https://rancangloka-staging.chandrajoyko.workers.dev';
const TARGET_SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
const OTHER_SLUG = 'rumah-tropis-yang-tidak-takut-matahari';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

async function runLiveVerification() {
  console.log('=== LIVE EDGE SECURITY SUITE: Staging Cloudflare Worker ===\n');

  // Generate tokens
  const validPreviewToken = await createReaderPreviewToken(TARGET_SLUG, 12);
  const expiredPreviewToken = await createReaderPreviewToken(TARGET_SLUG, 12, undefined, -100);
  const otherSlugPreviewToken = await createReaderPreviewToken(OTHER_SLUG, 99);

  // 1. Public request without token to draft slug -> HTTP 404
  console.log('1. Public access without token to draft slug');
  const pubRes = await fetch(`${BASE_URL}/${TARGET_SLUG}`, { redirect: 'manual' });
  assert(pubRes.status === 404, `Public request returned HTTP ${pubRes.status} (expected 404)`);
  const pubText = await pubRes.text();
  assert(pubText.includes('Halaman Tidak Ditemukan'), 'Public response renders 404 Not Found page');

  // 2. Valid Reader Preview Token to /admin/preview/[slug] -> HTTP 200
  console.log('\n2. Valid Reader Preview Token to /admin/preview/[slug]');
  const prevRes = await fetch(`${BASE_URL}/admin/preview/${TARGET_SLUG}?preview_token=${validPreviewToken}`, { redirect: 'manual' });
  assert(prevRes.status === 200, `Preview returned HTTP ${prevRes.status} (expected 200)`);
  assert(prevRes.headers.get('referrer-policy') === 'no-referrer', 'Referrer-Policy is no-referrer');
  assert(prevRes.headers.get('x-robots-tag')?.includes('noindex'), 'X-Robots-Tag includes noindex');
  const setCookie = prevRes.headers.get('set-cookie') || '';
  assert(!setCookie.includes('admin_session='), 'Response does NOT set admin_session cookie');
  const prevText = await prevRes.text();
  assert(prevText.includes('Lantai SPC vs Vinyl (LVP)'), 'Article title rendered in preview');
  assert(prevText.includes('id="article-body"'), '#article-body container is present');
  assert(!prevText.includes('Halaman Tidak Ditemukan'), 'Does not render 404 error');
  assert(prevText.includes('PRATINJAU REDAKSI (READ-ONLY)'), 'Displays Read-Only Reader Preview badge');
  assert(!prevText.includes('Edit di CMS'), 'Does NOT expose CMS edit link in reader mode');
  assert(!prevText.includes('Inbox Persetujuan'), 'Does NOT expose CMS approvals link in reader mode');

  // 3. Expired Preview Token to /admin/preview/[slug] -> 302 Redirect to /admin/login
  console.log('\n3. Expired Preview Token Rejection');
  const expRes = await fetch(`${BASE_URL}/admin/preview/${TARGET_SLUG}?preview_token=${expiredPreviewToken}`, { redirect: 'manual' });
  assert(expRes.status === 302, `Expired preview returned HTTP ${expRes.status} (expected 302 redirect)`);
  assert(expRes.headers.get('location')?.includes('/admin/login'), 'Redirects to /admin/login');

  // 4. Slug Mismatch Rejection (token for slug A accessing slug B)
  console.log('\n4. Cross-Slug Access Rejection');
  const mismatchRes = await fetch(`${BASE_URL}/admin/preview/${TARGET_SLUG}?preview_token=${otherSlugPreviewToken}`, { redirect: 'manual' });
  assert(mismatchRes.status === 302, `Cross-slug preview returned HTTP ${mismatchRes.status} (expected 302 redirect)`);
  assert(mismatchRes.headers.get('location')?.includes('/admin/login'), 'Redirects to /admin/login');

  // 5. Preview Token attempting to access Admin API -> HTTP 401 UNAUTHORIZED
  console.log('\n5. Preview Token Accessing Admin API Protection');
  const apiRes = await fetch(`${BASE_URL}/api/admin/publication/operator-control`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${validPreviewToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action: 'test' })
  });
  assert(apiRes.status === 401, `Admin API returned HTTP ${apiRes.status} (expected 401)`);
  const apiJson = await apiRes.json();
  assert(apiJson.code === 'UNAUTHORIZED', 'API error code is UNAUTHORIZED');

  // 6. Preview Token attempting to access Admin UI (/admin/approvals) -> 302 to login
  console.log('\n6. Preview Token Accessing Admin Dashboard Protection');
  const adminUiRes = await fetch(`${BASE_URL}/admin/approvals?preview_token=${validPreviewToken}`, { redirect: 'manual' });
  assert(adminUiRes.status === 302, `Admin approvals returned HTTP ${adminUiRes.status} (expected 302 redirect)`);
  assert(adminUiRes.headers.get('location')?.includes('/admin/login'), 'Redirects to /admin/login');

  // 7. Revoked Leaked Session ID Protection
  console.log('\n7. Revoked Session ID Invalidation');
  const leakedSid = '92811851a5719635ba01d1ff33a884da025b5cd33522a243';
  // Synthesize token with leaked sid
  const nowSec = Math.floor(Date.now() / 1000);
  const leakedPayload = { v: 1, sid: leakedSid, iat: nowSec, exp: nowSec + 3600 };
  const b64 = (s) => Buffer.from(s).toString('base64url');
  const encP = b64(JSON.stringify(leakedPayload));
  const defaultDevSecret = 'rancangloka-default-dev-secret-change-in-production-32bytes-min';
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(defaultDevSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encP));
  const leakedToken = `${encP}.${b64(sigBuf)}`;

  const leakedReq = await fetch(`${BASE_URL}/admin/approvals`, {
    headers: {
      'Cookie': `admin_session=${leakedToken}`
    },
    redirect: 'manual'
  });
  assert(leakedReq.status === 302, `Leaked session request returned HTTP ${leakedReq.status} (expected 302 redirect)`);
  assert(leakedReq.headers.get('location')?.includes('/admin/login'), 'Redirects to /admin/login');

  // 8. Public route preview with ?preview_token=... (Read-Only)
  console.log('\n8. Public Route Draft Preview with ?preview_token=...');
  const pubPrevRes = await fetch(`${BASE_URL}/${TARGET_SLUG}?preview_token=${validPreviewToken}`, { redirect: 'manual' });
  assert(pubPrevRes.status === 200, `Public route preview returned HTTP ${pubPrevRes.status} (expected 200)`);
  const pubPrevCookie = pubPrevRes.headers.get('set-cookie') || '';
  assert(!pubPrevCookie.includes('admin_session='), 'Public route preview does NOT set admin_session cookie');
  const pubPrevText = await pubPrevRes.text();
  assert(pubPrevText.includes('Lantai SPC vs Vinyl (LVP)'), 'Article title present on public route preview');
  assert(pubPrevText.includes('id="article-body"'), '#article-body present on public route preview');

  console.log(`\n=== Live Edge Verification: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

runLiveVerification().catch(err => {
  console.error('Live edge verification fatal error:', err);
  process.exit(1);
});
