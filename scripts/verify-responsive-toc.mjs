import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_toc_staging_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const STAGING_HOST = 'rancangloka-staging.chandrajoyko.workers.dev';
const ARTICLE_10018_URL = `https://${STAGING_HOST}/memilih-waterproofing-dak-beton-rumah-bocor`;
const ARTICLE_10017_URL = `https://${STAGING_HOST}/cara-membuat-partisi-drywall-kedap-suara-antarkamar`;

const VIEWPORTS = [
  { name: 'Desktop (1440px)', width: 1440, height: 900, isMobile: false, expectedSidebar: true, expectedInArticle: false },
  { name: 'Laptop (1024px)', width: 1024, height: 768, isMobile: false, expectedSidebar: true, expectedInArticle: false },
  { name: 'Tablet (768px)', width: 768, height: 1024, isMobile: false, expectedSidebar: false, expectedInArticle: true },
  { name: 'Mobile (375px)', width: 375, height: 812, isMobile: true, expectedSidebar: false, expectedInArticle: true },
];

async function main() {
  console.log('================================================================');
  console.log('🌐 REAL CHROME HEADLESS QA: RESPONSIVE TOC AUDIT ON STAGING');
  console.log('================================================================');

  const sessionToken = await createAdminSessionToken();
  console.log('✓ Admin session token generated.');

  console.log('\n[1/4] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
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
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 30000);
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
    await send('DOM.enable');
    await send('Network.enable');

    // Set authenticated cookie on staging
    await send('Network.setCookie', {
      name: 'admin_session',
      value: sessionToken,
      domain: STAGING_HOST,
      path: '/',
      secure: true,
      httpOnly: true
    });

    // Test Articles: #10018 and #10017
    const articlesToTest = [
      { name: 'Article #10018', url: ARTICLE_10018_URL },
      { name: 'Article #10017', url: ARTICLE_10017_URL }
    ];

    for (const art of articlesToTest) {
      console.log(`\n============================================================`);
      console.log(`Auditing ${art.name}: ${art.url}`);
      console.log(`============================================================`);

      for (const vp of VIEWPORTS) {
        console.log(`\n--- Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
        await send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 2,
          mobile: vp.isMobile
        });

        await send('Page.navigate', { url: art.url });
        await new Promise(r => setTimeout(r, 2500));

        const evalRes = await send('Runtime.evaluate', {
          expression: `(() => {
            const inArticleToc = document.getElementById('daftar-isi');
            const inArticleVisible = inArticleToc ? (
              window.getComputedStyle(inArticleToc).display !== 'none' &&
              inArticleToc.offsetHeight > 0 &&
              window.getComputedStyle(inArticleToc).visibility !== 'hidden'
            ) : false;

            const sidebarTocHeading = Array.from(document.querySelectorAll('aside strong')).find(
              el => el.textContent.includes('Daftar Isi')
            );
            const sidebarAside = sidebarTocHeading ? sidebarTocHeading.closest('aside') : null;
            const sidebarVisible = sidebarAside ? (
              window.getComputedStyle(sidebarAside).display !== 'none' &&
              sidebarAside.offsetHeight > 0 &&
              window.getComputedStyle(sidebarAside).visibility !== 'hidden'
            ) : false;

            const visibleTocCount = (inArticleVisible ? 1 : 0) + (sidebarVisible ? 1 : 0);

            // Images check
            const figures = Array.from(document.querySelectorAll('figure img'));
            const images = figures.map(img => ({
              src: img.src,
              complete: img.complete,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              visible: img.offsetHeight > 0
            }));

            // Key Takeaways check
            const keyTakeaways = document.querySelector('aside[aria-label="Pokok Kajian Utama"]');
            const keyTakeawaysVisible = keyTakeaways ? keyTakeaways.offsetHeight > 0 : false;

            return {
              inArticleVisible,
              inArticleOffsetHeight: inArticleToc ? inArticleToc.offsetHeight : null,
              inArticleDisplay: inArticleToc ? window.getComputedStyle(inArticleToc).display : null,
              sidebarVisible,
              sidebarOffsetHeight: sidebarAside ? sidebarAside.offsetHeight : null,
              sidebarDisplay: sidebarAside ? window.getComputedStyle(sidebarAside).display : null,
              visibleTocCount,
              totalFigures: figures.length,
              allImagesLoaded: images.every(i => i.complete && i.naturalWidth > 0 && i.visible),
              imagesCount: images.length,
              keyTakeawaysVisible
            };
          })()`,
          returnByValue: true
        });

        const r = evalRes.result.value;
        console.log(`  - In-Article TOC (#daftar-isi): visible=${r.inArticleVisible} (display=${r.inArticleDisplay}, height=${r.inArticleOffsetHeight}px)`);
        console.log(`  - Sidebar TOC (<aside>): visible=${r.sidebarVisible} (display=${r.sidebarDisplay}, height=${r.sidebarOffsetHeight}px)`);
        console.log(`  - Total Visible TOCs: ${r.visibleTocCount}`);
        console.log(`  - Editorial Images: ${r.imagesCount} images (allLoaded=${r.allImagesLoaded})`);
        console.log(`  - Key Takeaways: visible=${r.keyTakeawaysVisible}`);

        // Assertions
        const inArticlePass = r.inArticleVisible === vp.expectedInArticle;
        const sidebarPass = r.sidebarVisible === vp.expectedSidebar;
        const exactlyOneToc = r.visibleTocCount === 1;

        console.log(`  > In-Article matches expectation (${vp.expectedInArticle}): ${inArticlePass ? 'PASS' : 'FAIL'}`);
        console.log(`  > Sidebar matches expectation (${vp.expectedSidebar}): ${sidebarPass ? 'PASS' : 'FAIL'}`);
        console.log(`  > Exactly 1 TOC rendered: ${exactlyOneToc ? 'PASS' : 'FAIL'}`);

        if (!inArticlePass || !sidebarPass || !exactlyOneToc) {
          throw new Error(`TOC responsive invariant violated on ${art.name} at ${vp.name}!`);
        }

        // Capture screenshots for Article #10018 on Desktop 1440px and Mobile 375px
        if (art.name === 'Article #10018') {
          if (vp.width === 1440) {
            const sc = await send('Page.captureScreenshot', { format: 'png' });
            const path = resolve(ARTIFACTS_DIR, 'staging_toc_desktop_1440.png');
            writeFileSync(path, Buffer.from(sc.data, 'base64'));
            console.log(`  📸 Screenshot saved: ${path}`);
          } else if (vp.width === 375) {
            const sc = await send('Page.captureScreenshot', { format: 'png' });
            const path = resolve(ARTIFACTS_DIR, 'staging_toc_mobile_375.png');
            writeFileSync(path, Buffer.from(sc.data, 'base64'));
            console.log(`  📸 Screenshot saved: ${path}`);
          }
        }
      }
    }

    // Also check CMS Editor on staging for Article #10018 (Staging Post ID 10018)
    console.log(`\n============================================================`);
    console.log(`Auditing CMS Editor: https://${STAGING_HOST}/admin/posts/10018`);
    console.log(`============================================================`);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false
    });

    await send('Page.navigate', { url: `https://${STAGING_HOST}/admin/posts/10018` });
    await new Promise(r => setTimeout(r, 3000));

    const cmsEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const container = document.getElementById('visual-magazine-slots-container');
        const coverThumb = document.getElementById('vm-cover-thumb');
        const inlineCards = document.querySelectorAll('.inline-slot-card');
        return {
          containerExists: Boolean(container),
          hasCover: Boolean(coverThumb),
          inlineSlotsCount: inlineCards.length,
          totalSlots: (coverThumb ? 1 : 0) + inlineCards.length
        };
      })()`,
      returnByValue: true
    });

    console.log('CMS Visual Magazine Panel check:', cmsEval.result.value);
    if (!cmsEval.result.value.containerExists || cmsEval.result.value.totalSlots !== 5) {
      throw new Error('CMS Visual Magazine Panel missing or incomplete!');
    }
    console.log('✓ CMS Visual Magazine Panel verified with all 5 slots.');

    ws.close();
    console.log('\n============================================================');
    console.log('🎉 ALL RESPONSIVE TOC INVARIANTS & AUDITS PASSED 100%!');
    console.log('============================================================');
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('❌ QA FAILED:', err);
  process.exit(1);
});
