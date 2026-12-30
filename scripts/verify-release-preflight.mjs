import { spawn } from 'node:child_process';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_preflight_qa';
const STAGING_HOST = 'rancangloka-staging.chandrajoyko.workers.dev';

const ARTICLES = [
  { name: 'Article #10018', slug: 'memilih-waterproofing-dak-beton-rumah-bocor' },
  { name: 'Article #10017', slug: 'cara-membuat-partisi-drywall-kedap-suara-antarkamar' }
];

const VIEWPORTS = [
  { name: 'Desktop (1440px)', width: 1440, height: 900, isMobile: false, expectedSidebar: true, expectedInArticle: false },
  { name: 'Laptop Boundary (1024px)', width: 1024, height: 768, isMobile: false, expectedSidebar: true, expectedInArticle: false },
  { name: 'Tablet (768px)', width: 768, height: 1024, isMobile: false, expectedSidebar: false, expectedInArticle: true },
  { name: 'Mobile (375px)', width: 375, height: 812, isMobile: true, expectedSidebar: false, expectedInArticle: true },
];

async function main() {
  console.log('================================================================');
  console.log('🔍 PREFLIGHT QA: HORIZONTAL OVERFLOW & COMPREHENSIVE VALIDATION');
  console.log('================================================================');

  const sessionToken = await createAdminSessionToken();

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
    if (!page) throw new Error('No Chrome page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('Timeout: ' + method)), 25000);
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

    await send('Network.setCookie', {
      name: 'admin_session',
      value: sessionToken,
      domain: STAGING_HOST,
      path: '/',
      secure: true,
      httpOnly: true
    });

    let allPass = true;

    for (const art of ARTICLES) {
      console.log(`\n============================================================`);
      console.log(`Auditing ${art.name} (/${art.slug})`);
      console.log(`============================================================`);

      for (const vp of VIEWPORTS) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 2,
          mobile: vp.isMobile
        });

        await send('Page.navigate', { url: `https://${STAGING_HOST}/${art.slug}` });
        await new Promise(r => setTimeout(r, 2500));

        const metrics = await send('Runtime.evaluate', {
          expression: `(() => {
            const scrollWidth = document.documentElement.scrollWidth;
            const clientWidth = document.documentElement.clientWidth;
            const hasHOverflow = scrollWidth > clientWidth;

            const inArticleToc = document.getElementById('daftar-isi');
            const inArticleVisible = inArticleToc ? (
              window.getComputedStyle(inArticleToc).display !== 'none' &&
              inArticleToc.offsetHeight > 0
            ) : false;

            const sidebarHeading = Array.from(document.querySelectorAll('aside strong')).find(
              el => el.textContent.includes('Daftar Isi')
            );
            const sidebarAside = sidebarHeading ? sidebarHeading.closest('aside') : null;
            const sidebarVisible = sidebarAside ? (
              window.getComputedStyle(sidebarAside).display !== 'none' &&
              sidebarAside.offsetHeight > 0
            ) : false;

            const figures = Array.from(document.querySelectorAll('figure img'));

            return {
              scrollWidth,
              clientWidth,
              hasHOverflow,
              inArticleVisible,
              sidebarVisible,
              visibleTocCount: (inArticleVisible ? 1 : 0) + (sidebarVisible ? 1 : 0),
              totalFigures: figures.length
            };
          })()`,
          returnByValue: true
        });

        const m = metrics.result.value;
        const overflowOk = !m.hasHOverflow;
        const inArticleOk = m.inArticleVisible === vp.expectedInArticle;
        const sidebarOk = m.sidebarVisible === vp.expectedSidebar;
        const tocCountOk = m.visibleTocCount === 1;

        console.log(`Viewport ${vp.name}:`);
        console.log(`  - Horizontal Overflow: ${m.hasHOverflow ? `FAIL (${m.scrollWidth}px > ${m.clientWidth}px)` : 'PASS (0px overflow)'}`);
        console.log(`  - In-Article TOC: ${m.inArticleVisible} (expected ${vp.expectedInArticle}) -> ${inArticleOk ? 'PASS' : 'FAIL'}`);
        console.log(`  - Sidebar TOC: ${m.sidebarVisible} (expected ${vp.expectedSidebar}) -> ${sidebarOk ? 'PASS' : 'FAIL'}`);
        console.log(`  - Visible TOCs count: ${m.visibleTocCount} -> ${tocCountOk ? 'PASS' : 'FAIL'}`);
        console.log(`  - Total Figures: ${m.totalFigures}`);

        if (!overflowOk || !inArticleOk || !sidebarOk || !tocCountOk) {
          allPass = false;
        }
      }
    }

    // CMS Visual Magazine Panel Check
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
    await new Promise(r => setTimeout(r, 2500));

    const cmsCheck = await send('Runtime.evaluate', {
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

    const cms = cmsCheck.result.value;
    console.log('CMS Panel Metrics:', cms);
    const cmsOk = cms.containerExists && cms.totalSlots === 5;
    console.log(`CMS Panel 5 Slots Verification: ${cmsOk ? 'PASS' : 'FAIL'}`);
    if (!cmsOk) allPass = false;

    ws.close();

    console.log(`\n============================================================`);
    if (allPass) {
      console.log('🎉 ALL PREFLIGHT METRICS & INVARIANTS PASSED 100%!');
    } else {
      console.error('❌ SOME PREFLIGHT CHECKS FAILED!');
      process.exit(1);
    }
    console.log(`============================================================`);
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('Preflight error:', err);
  process.exit(1);
});
