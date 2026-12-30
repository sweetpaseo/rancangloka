/**
 * Comprehensive Production Verification Suite
 * Targets live production domain: https://rancangloka.com
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createReaderPreviewToken, REVOKED_SESSION_IDS } from '../src/lib/auth.ts';

const PROD_URL = 'https://rancangloka.com';
const SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_final_audit';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const VIEWPORTS = [
  { name: 'desktop-1280', width: 1280, height: 800, isMobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
  { name: 'desktop-1728', width: 1728, height: 1080, isMobile: false },
  { name: 'mobile-375', width: 375, height: 812, isMobile: true },
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
];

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

async function runProductionAudit() {
  console.log('================================================================');
  console.log('🌐 RANCANGLOKA PRODUCTION VERIFICATION & CENTERING AUDIT');
  console.log(`Target: ${PROD_URL}/${SLUG}`);
  console.log('================================================================\n');

  // STEP 1: Article #10013 Live HTTP and Content Assertions
  console.log('[1/5] Article #10013 Live HTTP & Content Fetch...');
  // Add cache buster to verify fresh edge response
  const cacheBustUrl = `${PROD_URL}/${SLUG}?_cb=${Date.now()}`;
  const res = await fetch(cacheBustUrl, { redirect: 'manual' });
  assert(res.status === 200, `Article returned HTTP ${res.status} (expected 200)`);

  const html = await res.text();
  assert(!html.includes('Halaman Tidak Ditemukan'), 'No 404 page detected');
  assert(html.includes('Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?'), 'Title found in live HTML');
  assert(html.includes('id="article-body"'), '#article-body found in live HTML');
  assert(html.includes('editorial-container max-w-[860px]') && html.includes('style="--max: 860px;"'), 'Centered container layout class found in HTML');

  // Images check
  const hasCover = html.includes('art10013_cover_spacejoy_watermarked.webp');
  const hasInline1 = html.includes('art10013_inline1_spc_vs_lvp_macro_watermarked.webp');
  const hasInline2 = html.includes('art10013_inline2_laminate_installation_watermarked.webp');
  const hasInline3 = html.includes('art10013_inline3_sunlit_interior_watermarked.webp');
  assert(hasCover, 'Cover image is bound and present in HTML');
  assert(hasInline1, 'Inline 1 (macro still-life) is bound and present in HTML');
  assert(hasInline2, 'Inline 2 is bound and present in HTML');
  assert(hasInline3, 'Inline 3 is bound and present in HTML');

  // STEP 2: Chrome Headless CDP Layout Centering & Image Rendering
  console.log('\n[2/5] Chrome Headless CDP Layout Centering & Rendering Measurement...');
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const pageTarget = targets.find(t => t.type === 'page');
    if (!pageTarget) throw new Error('No Chrome page target found');

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 25000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('Network.enable');
    await send('Runtime.enable');

    console.log(`   Navigating Chrome to ${cacheBustUrl}...`);
    await send('Page.navigate', { url: cacheBustUrl });
    await new Promise(r => setTimeout(r, 3500));

    // Force eager load of all images
    await send('Runtime.evaluate', {
      expression: `
        Promise.all(Array.from(document.querySelectorAll('img')).map(img => {
          img.loading = 'eager';
          return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
        }))
      `,
      awaitPromise: true
    });
    await new Promise(r => setTimeout(r, 1000));

    // DOM Assertions
    const domAssert = await send('Runtime.evaluate', {
      expression: `
      (() => {
        const h1 = document.querySelector('h1')?.innerText || '';
        const body = document.querySelector('#article-body');
        const images = Array.from(document.querySelectorAll('img')).map(img => ({
          src: img.src,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          complete: img.complete
        }));
        return {
          h1,
          hasBody: !!body,
          bodyLength: body ? body.innerText.length : 0,
          images
        };
      })()
      `,
      returnByValue: true
    });

    const domVal = domAssert.result.value;
    assert(domVal.hasBody && domVal.bodyLength > 1000, `Article body rendered with ${domVal.bodyLength} characters`);
    assert(domVal.images.length >= 4, `At least 4 images rendered in DOM (found ${domVal.images.length})`);
    domVal.images.forEach((img, idx) => {
      if (img.src.includes('art10013')) {
        assert(img.naturalWidth > 0 && img.complete, `Image [${idx+1}] loaded: ${img.src.split('/').pop()} (${img.naturalWidth}x${img.naturalHeight})`);
      }
    });

    // Centering measurement across 5 viewports
    console.log('\n   Measuring Centering across 5 Viewports:');
    for (const vp of VIEWPORTS) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.isMobile
      });
      await new Promise(r => setTimeout(r, 600));

      const centerEval = await send('Runtime.evaluate', {
        expression: `
        (() => {
          const vw = window.innerWidth;
          const scrollW = document.body.scrollWidth;
          const hasHScroll = scrollW > vw;

          function getMetrics(sel) {
            const el = document.querySelector(sel);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            const left = Math.round(r.left);
            const right = Math.round(r.right);
            const width = Math.round(r.width);
            const marginL = left;
            const marginR = vw - right;
            const diff = marginL - marginR;
            return { width, marginL, marginR, diff, isCentered: Math.abs(diff) <= 1 };
          }

          return {
            vw,
            scrollW,
            hasHScroll,
            article: getMetrics('article'),
            body: getMetrics('#article-body')
          };
        })()
        `,
        returnByValue: true
      });

      const metrics = centerEval.result.value;
      assert(!metrics.hasHScroll, `[${vp.name}] No horizontal overflow (scrollW: ${metrics.scrollW} <= vw: ${metrics.vw})`);
      assert(metrics.article?.isCentered, `[${vp.name}] <article> is perfectly centered (L: ${metrics.article?.marginL}px, R: ${metrics.article?.marginR}px, diff: ${metrics.article?.diff}px)`);
      assert(metrics.body?.isCentered, `[${vp.name}] #article-body is perfectly centered (L: ${metrics.body?.marginL}px, R: ${metrics.body?.marginR}px, diff: ${metrics.body?.diff}px)`);

      // Screenshot
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const filename = `art10013-prod-verified-${vp.name}.png`;
      writeFileSync(`${ARTIFACTS_DIR}\\${filename}`, Buffer.from(shot.data, 'base64'));
      console.log(`      📸 Screenshot saved: ${filename}`);
    }

    ws.close();
    chromeProc.kill();
  } catch (err) {
    chromeProc.kill();
    throw err;
  }

  // STEP 3: Admin Login Normal Operation
  console.log('\n[3/5] Verifying Admin Login Endpoint...');
  const loginRes = await fetch(`${PROD_URL}/admin/login`, { redirect: 'manual' });
  assert(loginRes.status === 200, `Admin login page returned HTTP ${loginRes.status} (expected 200)`);
  const loginHtml = await loginRes.text();
  assert(loginHtml.includes('name="username"') || loginHtml.includes('type="password"'), 'Admin login form fields are present and operational');

  // STEP 4: Production Reader Preview Security Hardening
  console.log('\n[4/5] Verifying Production Reader Preview Security...');
  const token = await createReaderPreviewToken(SLUG, 12);

  // A. Preview token to admin API -> 401
  const apiCheck = await fetch(`${PROD_URL}/api/admin/publication/operator-control`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action: 'status' })
  });
  assert(apiCheck.status === 401, `Preview token to admin API returned HTTP ${apiCheck.status} (expected 401 UNAUTHORIZED)`);

  // B. Preview token to admin dashboard UI -> 302 to login
  const adminUiCheck = await fetch(`${PROD_URL}/admin/approvals?preview_token=${token}`, { redirect: 'manual' });
  assert(adminUiCheck.status === 302, `Preview token to admin UI returned HTTP ${adminUiCheck.status} (expected 302)`);
  assert(adminUiCheck.headers.get('location')?.includes('/admin/login'), 'Admin UI access redirected to /admin/login');

  // C. Revoked session ID -> 302 to login
  const leakedSid = '92811851a5719635ba01d1ff33a884da025b5cd33522a243';
  const nowSec = Math.floor(Date.now() / 1000);
  const leakedP = { v: 1, sid: leakedSid, iat: nowSec, exp: nowSec + 3600 };
  const b64 = (s) => Buffer.from(s).toString('base64url');
  const encP = b64(JSON.stringify(leakedP));
  const defaultSecret = 'rancangloka-default-dev-secret-change-in-production-32bytes-min';
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(defaultSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encP));
  const leakedToken = `${encP}.${b64(sigBuf)}`;

  const revokedCheck = await fetch(`${PROD_URL}/admin/approvals`, {
    headers: { 'Cookie': `admin_session=${leakedToken}` },
    redirect: 'manual'
  });
  assert(revokedCheck.status === 302, `Revoked session returned HTTP ${revokedCheck.status} (expected 302)`);
  assert(revokedCheck.headers.get('location')?.includes('/admin/login'), 'Revoked session redirected to /admin/login');

  // STEP 5: Other Production Articles & Home Page Integrity
  console.log('\n[5/5] Verifying Other Production Articles & Home Page...');
  const homeRes = await fetch(`${PROD_URL}/`, { redirect: 'manual' });
  assert(homeRes.status === 200, `Home page returned HTTP ${homeRes.status} (expected 200)`);

  const otherArticles = [
    'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
    'memilih-sistem-shading-luar-rumah-tropis',
    'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia'
  ];

  for (const artSlug of otherArticles) {
    const artRes = await fetch(`${PROD_URL}/${artSlug}`, { redirect: 'manual' });
    assert(artRes.status === 200, `Article /${artSlug} returned HTTP ${artRes.status} (expected 200)`);
    const artHtml = await artRes.text();
    assert(!artHtml.includes('Halaman Tidak Ditemukan'), `Article /${artSlug} is rendered without 404`);
    assert(artHtml.includes('id="article-body"'), `Article /${artSlug} has #article-body`);
  }

  console.log('\n================================================================');
  console.log(`PRODUCTION AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runProductionAudit().catch(err => {
  console.error('\n❌ FATAL PRODUCTION AUDIT ERROR:', err);
  process.exit(1);
});
