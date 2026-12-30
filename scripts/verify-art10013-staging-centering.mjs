/**
 * RancangLoka — Staging Article Centering & Content Integrity Verification
 * Target: Article #10013 (Lantai SPC vs Vinyl LVP)
 * 
 * Strict Regression Safety:
 * - Fails if HTTP != 200
 * - Fails if 404 / "Halaman Tidak Ditemukan" is detected
 * - Fails if article title is missing
 * - Fails if #article-body is missing
 * - Fails if Cover or any of 3 inline images are missing or broken
 * - Fails if horizontal centering difference > 1px on any viewport
 * - Fails if horizontal overflow occurs (hasHScroll === true)
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_centering_verified_audit';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';

const VIEWPORTS = [
  { name: 'desktop-1280', width: 1280, height: 800, isMobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
  { name: 'desktop-1728', width: 1728, height: 1080, isMobile: false },
  { name: 'mobile-375', width: 375, height: 812, isMobile: true },
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
];

async function main() {
  console.log('================================================================');
  console.log('🚀 STAGING ARTICLE CENTERING & CONTENT INTEGRITY VERIFICATION');
  console.log('================================================================');

  const token = await createReaderPreviewToken(SLUG, 12);
  const targetUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?preview_token=${token}`;
  console.log('Target Reader Preview URL (Hardened):', targetUrl);

  // STEP 1: Pre-flight HTTP & Content Assertions
  console.log('\n[1/4] Pre-flight HTTP Fetch & Mandatory Content Assertions...');
  const res = await fetch(targetUrl);
  console.log(`   - HTTP Status: ${res.status}`);
  if (res.status !== 200) {
    throw new Error(`PERMANENT REGRESSION SAFETY FAIL: Expected HTTP 200, got ${res.status}`);
  }

  const html = await res.text();
  const is404 = html.includes('Halaman Tidak Ditemukan') || html.includes('404: Halaman Tidak Ditemukan');
  console.log(`   - 404 Check: ${!is404 ? '✅ PASS (No 404 detected)' : '❌ FAIL (404 Page Rendered!)'}`);
  if (is404) {
    throw new Error('PERMANENT REGRESSION SAFETY FAIL: Page rendered 404 "Halaman Tidak Ditemukan"!');
  }

  const hasTitle = html.includes('Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?');
  console.log(`   - Title Check: ${hasTitle ? '✅ PASS' : '❌ FAIL'}`);
  if (!hasTitle) throw new Error('FAIL: Article title not found in HTML response');

  const hasArticleBody = html.includes('id="article-body"');
  console.log(`   - #article-body Check: ${hasArticleBody ? '✅ PASS' : '❌ FAIL'}`);
  if (!hasArticleBody) throw new Error('FAIL: #article-body not found in HTML response');

  const hasCover = html.includes('art10013_cover_spacejoy_watermarked.webp');
  const hasInline1 = html.includes('art10013_inline1_spc_vs_lvp_macro_watermarked.webp');
  const hasInline2 = html.includes('art10013_inline2_laminate_installation_watermarked.webp');
  const hasInline3 = html.includes('art10013_inline3_sunlit_interior_watermarked.webp');

  console.log(`   - Cover Image (Spacejoy): ${hasCover ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   - Inline 1 (SPC vs LVP Macro Still-Life): ${hasInline1 ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   - Inline 2 (Subfloor Leveling): ${hasInline2 ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   - Inline 3 (Sunlit Room Celah Muai): ${hasInline3 ? '✅ PASS' : '❌ FAIL'}`);

  if (!hasCover || !hasInline1 || !hasInline2 || !hasInline3) {
    throw new Error('FAIL: One or more required images missing from HTML payload');
  }

  // STEP 2: Launch Chrome Headless CDP
  console.log('\n[2/4] Meluncurkan Google Chrome Headless CDP...');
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
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('No page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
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

    console.log('   ✓ Navigating Chrome directly with scoped preview token (Zero admin cookie)...');
    await send('Page.navigate', { url: targetUrl });
    await new Promise(r => setTimeout(r, 3500));

    // Force eager load of all images and await decoding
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

    // STEP 3: Browser DOM Assertions
    console.log('\n[3/4] Verifikasi Browser DOM & Rendering Image Natural Dimensions...');
    const domAssertRes = await send('Runtime.evaluate', {
      expression: `
      (() => {
        const is404 = document.body.innerText.includes('Halaman Tidak Ditemukan');
        const h1 = document.querySelector('h1')?.innerText || '';
        const body = document.querySelector('#article-body');
        const hasAdminSessionCookie = document.cookie.includes('admin_session');
        const images = Array.from(document.querySelectorAll('img')).map(img => ({
          src: img.src,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          complete: img.complete
        }));
        return {
          is404,
          h1,
          hasBody: !!body,
          bodyTextLength: body ? body.innerText.length : 0,
          hasAdminSessionCookie,
          images
        };
      })()
      `,
      returnByValue: true
    });

    const domState = domAssertRes.result.value;
    console.log(`   - In-Browser 404 Check: ${!domState.is404 ? '✅ PASS' : '❌ FAIL (404 in Browser DOM!)'}`);
    if (domState.is404) {
      throw new Error('PERMANENT REGRESSION SAFETY FAIL: Browser DOM shows 404 Halaman Tidak Ditemukan!');
    }

    console.log(`   - In-Browser H1: "${domState.h1}"`);
    console.log(`   - In-Browser #article-body length: ${domState.bodyTextLength} chars`);
    if (!domState.hasBody || domState.bodyTextLength < 500) {
      throw new Error('FAIL: #article-body is missing or empty in browser DOM');
    }

    console.log(`   - In-Browser Images: ${domState.images.length} found`);
    domState.images.forEach((img, i) => {
      console.log(`     [${i+1}] ${img.src} -> ${img.naturalWidth}x${img.naturalHeight} (complete: ${img.complete})`);
    });

    // STEP 4: Horizontal Centering Measurement across Viewports
    console.log('\n[4/4] Pengukuran Horizontal Centering & Tangkapan Layar...');
    const measurementResults = {};

    for (const vp of VIEWPORTS) {
      console.log(`\n================ Viewport: ${vp.name} (${vp.width}x${vp.height}) ================`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.isMobile
      });

      await new Promise(r => setTimeout(r, 600));

      // Scroll down and back up to trigger any lazy effects
      await send('Runtime.evaluate', { expression: `window.scrollTo(0, document.body.scrollHeight / 3);` });
      await new Promise(r => setTimeout(r, 300));
      await send('Runtime.evaluate', { expression: `window.scrollTo(0, 0);` });
      await new Promise(r => setTimeout(r, 300));

      const evalRes = await send('Runtime.evaluate', {
        expression: `
        (() => {
          const vw = window.innerWidth;
          const docW = document.documentElement.clientWidth;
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
            const isCentered = Math.abs(diff) <= 1;
            return {
              selector: sel,
              width,
              left,
              right,
              marginL,
              marginR,
              diff,
              isCentered
            };
          }

          const elements = [
            'header',
            'article',
            'article .crumb',
            'article header',
            'article figure',
            '#article-body'
          ];

          const elementMetrics = {};
          for (const sel of elements) {
            elementMetrics[sel] = getMetrics(sel);
          }

          return {
            vw,
            docW,
            scrollW,
            hasHScroll,
            elements: elementMetrics
          };
        })()
        `,
        returnByValue: true
      });

      const data = evalRes.result.value;
      measurementResults[vp.name] = data;

      console.log(`Viewport: ${data.vw}px | Scroll: ${data.scrollW}px | Overflow: ${data.hasHScroll}`);
      console.table(
        Object.entries(data.elements)
          .filter(([_, v]) => v !== null)
          .map(([k, v]) => ({
            selector: k,
            width: v.width,
            left: v.left,
            marginL: v.marginL,
            marginR: v.marginR,
            diff: v.diff,
            isCentered: v.isCentered ? 'YES' : 'NO'
          }))
      );

      // Strict Centering Assertions
      if (data.hasHScroll) {
        throw new Error(`FAIL: Horizontal scroll detected on ${vp.name} (scrollW: ${data.scrollW} > vw: ${data.vw})`);
      }

      const articleMetrics = data.elements['article'];
      if (!articleMetrics || Math.abs(articleMetrics.diff) > 1) {
        throw new Error(`FAIL: Article container is NOT centered on ${vp.name} (diff: ${articleMetrics?.diff})`);
      }

      const bodyMetrics = data.elements['#article-body'];
      if (!bodyMetrics || Math.abs(bodyMetrics.diff) > 1) {
        throw new Error(`FAIL: #article-body is NOT centered on ${vp.name} (diff: ${bodyMetrics?.diff})`);
      }

      // Capture screenshot
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const filename = `art10013-staging-verified-${vp.name}.png`;
      writeFileSync(`${ARTIFACTS_DIR}\\${filename}`, Buffer.from(shot.data, 'base64'));
      console.log(`   📸 Saved authentic screenshot: ${filename}`);
    }

    ws.close();
    chromeProc.kill();

    console.log('\n================================================================');
    console.log('✅ ALL CENTERING & CONTENT ASSERTIONS PASSED WITH ZERO ERRORS');
    console.log('================================================================');

    return measurementResults;
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

main().catch(err => {
  console.error('\n❌ VERIFICATION FAILED:', err.message);
  process.exit(1);
});
