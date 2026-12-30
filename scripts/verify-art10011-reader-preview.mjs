/**
 * RANCANGLOKA — REAL CHROME HEADLESS QA & SCREENSHOT VERIFICATION
 * Target: Staging Article ID 10 (Canary #10011) Reader Preview
 *
 * Verifies live Cloudflare Staging edge execution:
 * 1. Desktop viewport (1280x800) render of Cover & Inline Shot 2.
 * 2. Mobile viewport (375x812) responsive scaling and zero horizontal overflow.
 * 3. Broken image check (complete === true, naturalWidth > 0).
 * 4. Zero SVG diagrams present in article body.
 * 5. Saves authentic PNG screenshots to the artifact directory.
 */

import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_canary10011_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const SLUG = 'ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011';
const PREVIEW_URL = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?mode=reader`;

async function main() {
  console.log('================================================================');
  console.log('🚀 REAL CHROME HEADLESS QA: STAGING ARTICLE ID 10 READER PREVIEW');
  console.log('================================================================');
  console.log('Preview URL:', PREVIEW_URL);

  const token = await createAdminSessionToken();

  console.log('\n[1/3] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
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
    if (!page) throw new Error('No Chrome page target found via CDP');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 15000);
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

    // Set cookie for staging domain
    console.log('   ✓ Setting admin_session cookie for staging domain...');
    await send('Network.setCookie', {
      name: 'admin_session',
      value: token,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/',
      secure: true
    });

    // =========================================================================
    // DESKTOP VIEWPORT (1280x800)
    // =========================================================================
    console.log('\n[2/3] Menguji Render Desktop (1280x800)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: PREVIEW_URL });
    await new Promise(r => setTimeout(r, 3000));

    // Force decoding all images on page (including below fold)
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const images = Array.from(document.querySelectorAll('article img'));
        for (const img of images) {
          try {
            img.scrollIntoView({ behavior: 'instant', block: 'center' });
            await img.decode();
          } catch (e) {}
        }
      })()`,
      awaitPromise: true
    });
    await new Promise(r => setTimeout(r, 1000));

    const desktopEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const figures = Array.from(document.querySelectorAll('figure'));
        const images = Array.from(document.querySelectorAll('article img'));
        const diagrams = Array.from(document.querySelectorAll('article svg.technical-diagram, article svg[data-diagram]'));
        
        return {
          title: document.title,
          url: window.location.href,
          figureCount: figures.length,
          imageCount: images.length,
          diagramCount: diagrams.length,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          images: images.map(img => {
            const rect = img.getBoundingClientRect();
            return {
              src: img.src,
              alt: img.alt,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              renderedWidth: rect.width,
              renderedHeight: rect.height,
              aspectRatio: (rect.width / rect.height).toFixed(3),
              complete: img.complete,
              isBroken: !img.complete || img.naturalWidth === 0
            };
          })
        };
      })()`,
      returnByValue: true
    });

    const dRes = desktopEval.result.value;
    console.log('   ✓ Page Title           :', dRes.title);
    console.log('   ✓ Total Images in body :', dRes.imageCount);
    console.log('   ✓ Total SVG Diagrams   :', dRes.diagramCount);
    console.log('   ✓ Zero Horiz Overflow  :', !dRes.hasHorizontalOverflow ? '✅ PASS' : '❌ FAIL');

    for (let i = 0; i < dRes.images.length; i++) {
      const img = dRes.images[i];
      console.log(`\n   --- Desktop Image [${i + 1}] ---`);
      console.log(`       Src          : ${img.src}`);
      console.log(`       Alt          : "${img.alt}"`);
      console.log(`       Natural Size : ${img.naturalWidth} x ${img.naturalHeight} px`);
      console.log(`       Render Size  : ${img.renderedWidth.toFixed(1)} x ${img.renderedHeight.toFixed(1)} px`);
      console.log(`       Broken Check : ${!img.isBroken ? '✅ LOADED (NOT BROKEN)' : '❌ BROKEN IMAGE'}`);
    }

    // Capture Desktop Cover Hero screenshot
    await send('Runtime.evaluate', {
      expression: `window.scrollTo({ top: 0, behavior: 'instant' })`
    });
    await new Promise(r => setTimeout(r, 600));

    const shotDesktopCover = await send('Page.captureScreenshot', { format: 'png' });
    const fileDesktopCover = resolve(ARTIFACTS_DIR, 'art10011-staging-desktop-cover.png');
    writeFileSync(fileDesktopCover, Buffer.from(shotDesktopCover.data, 'base64'));
    console.log('\n   ✓ Desktop Cover Screenshot tersimpan :', fileDesktopCover);

    // Scroll to Inline Shot 2 and capture screenshot
    await send('Runtime.evaluate', {
      expression: `(() => {
        const slot = document.querySelector('figure[data-media-slot]');
        if (slot) slot.scrollIntoView({ behavior: 'instant', block: 'center' });
      })()`
    });
    await new Promise(r => setTimeout(r, 600));

    const shotDesktopInline = await send('Page.captureScreenshot', { format: 'png' });
    const fileDesktopInline = resolve(ARTIFACTS_DIR, 'art10011-staging-desktop-shot2.png');
    writeFileSync(fileDesktopInline, Buffer.from(shotDesktopInline.data, 'base64'));
    console.log('   ✓ Desktop Shot 2 Screenshot tersimpan:', fileDesktopInline);

    // =========================================================================
    // MOBILE VIEWPORT (375x812 - iPhone)
    // =========================================================================
    console.log('\n[3/3] Menguji Render Mobile (375x812)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });

    await new Promise(r => setTimeout(r, 1200));

    const mobileEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const images = Array.from(document.querySelectorAll('article img'));
        const viewportWidth = window.innerWidth;
        const scrollWidth = document.documentElement.scrollWidth;

        return {
          viewportWidth,
          scrollWidth,
          hasHorizontalOverflow: scrollWidth > viewportWidth,
          images: images.map(img => {
            const rect = img.getBoundingClientRect();
            return {
              src: img.src,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              renderedWidth: rect.width,
              renderedHeight: rect.height,
              aspectRatio: (rect.width / rect.height).toFixed(3),
              fitsViewport: rect.width <= viewportWidth,
              isBroken: !img.complete || img.naturalWidth === 0
            };
          })
        };
      })()`,
      returnByValue: true
    });

    const mRes = mobileEval.result.value;
    console.log(`   ✓ Mobile Viewport Width : ${mRes.viewportWidth}px`);
    console.log(`   ✓ Scroll Width          : ${mRes.scrollWidth}px`);
    console.log(`   ✓ Zero Horiz Overflow   : ${!mRes.hasHorizontalOverflow ? '✅ PASS' : '❌ FAIL'}`);

    for (let i = 0; i < mRes.images.length; i++) {
      const img = mRes.images[i];
      console.log(`\n   --- Mobile Image [${i + 1}] ---`);
      console.log(`       Render Size   : ${img.renderedWidth.toFixed(1)} x ${img.renderedHeight.toFixed(1)} px`);
      console.log(`       Fits Viewport : ${img.fitsViewport ? '✅ YES' : '❌ NO'}`);
      console.log(`       Broken Check  : ${!img.isBroken ? '✅ LOADED (NOT BROKEN)' : '❌ BROKEN IMAGE'}`);
    }

    // Scroll to Top on mobile
    await send('Runtime.evaluate', {
      expression: `window.scrollTo({ top: 0, behavior: 'instant' })`
    });
    await new Promise(r => setTimeout(r, 600));

    const shotMobileCover = await send('Page.captureScreenshot', { format: 'png' });
    const fileMobileCover = resolve(ARTIFACTS_DIR, 'art10011-staging-mobile-cover.png');
    writeFileSync(fileMobileCover, Buffer.from(shotMobileCover.data, 'base64'));
    console.log('\n   ✓ Mobile Cover Screenshot tersimpan  :', fileMobileCover);

    // Scroll to Shot 2 on mobile
    await send('Runtime.evaluate', {
      expression: `(() => {
        const slot = document.querySelector('figure[data-media-slot]');
        if (slot) slot.scrollIntoView({ behavior: 'instant', block: 'center' });
      })()`
    });
    await new Promise(r => setTimeout(r, 600));

    const shotMobileInline = await send('Page.captureScreenshot', { format: 'png' });
    const fileMobileInline = resolve(ARTIFACTS_DIR, 'art10011-staging-mobile-shot2.png');
    writeFileSync(fileMobileInline, Buffer.from(shotMobileInline.data, 'base64'));
    console.log('   ✓ Mobile Shot 2 Screenshot tersimpan :', fileMobileInline);

    ws.close();

    console.log('\n================================================================');
    console.log('🎉 REAL CHROME QA & SCREENSHOT VERIFICATION COMPLETED!');
    console.log('================================================================\n');

    return {
      desktop: dRes,
      mobile: mRes,
      screenshots: {
        desktopCover: fileDesktopCover,
        desktopInline: fileDesktopInline,
        mobileCover: fileMobileCover,
        mobileInline: fileMobileInline
      }
    };
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('❌ Verification Error:', err);
  process.exit(1);
});
