import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_post_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const PROD_HOST = 'rancangloka.com';
const ARTICLES = [
  { name: 'Article #10018', slug: 'memilih-waterproofing-dak-beton-rumah-bocor', id: 20 },
  { name: 'Article #10017', slug: 'cara-membuat-partisi-drywall-kedap-suara-antarkamar', id: 19 }
];

const VIEWPORTS = [
  { name: 'Desktop (1440px)', width: 1440, height: 900, isMobile: false, expectedSidebar: true, expectedInArticle: false },
  { name: 'Laptop Boundary (1024px)', width: 1024, height: 768, isMobile: false, expectedSidebar: true, expectedInArticle: false },
  { name: 'Tablet (768px)', width: 768, height: 1024, isMobile: false, expectedSidebar: false, expectedInArticle: true },
  { name: 'Mobile (375px)', width: 375, height: 812, isMobile: true, expectedSidebar: false, expectedInArticle: true },
];

async function main() {
  console.log('================================================================');
  console.log('🌐 LIVE PRODUCTION VERIFICATION (rancangloka.com)');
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
      const timer = setTimeout(() => rej(new Error('Timeout: ' + method)), 30000);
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
      domain: PROD_HOST,
      path: '/',
      secure: true,
      httpOnly: true
    });

    let allPass = true;

    // 1. Audit Viewports for Article #10018 and #10017
    for (const art of ARTICLES) {
      console.log(`\n============================================================`);
      console.log(`Auditing Production ${art.name} (https://${PROD_HOST}/${art.slug})`);
      console.log(`============================================================`);

      for (const vp of VIEWPORTS) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 2,
          mobile: vp.isMobile
        });

        await send('Page.navigate', { url: `https://${PROD_HOST}/${art.slug}` });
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
            const imagesInfo = figures.map(img => ({
              src: img.src,
              complete: img.complete,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              visible: img.offsetHeight > 0
            }));

            const keyTakeaways = document.querySelector('aside[aria-label="Pokok Kajian Utama"]');

            return {
              scrollWidth,
              clientWidth,
              hasHOverflow,
              inArticleVisible,
              sidebarVisible,
              visibleTocCount: (inArticleVisible ? 1 : 0) + (sidebarVisible ? 1 : 0),
              totalFigures: figures.length,
              imagesInfo,
              hasKeyTakeaways: Boolean(keyTakeaways)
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
        console.log(`  - Figures count: ${m.totalFigures} (KeyTakeaways: ${m.hasKeyTakeaways})`);

        if (!overflowOk || !inArticleOk || !sidebarOk || !tocCountOk || m.totalFigures !== 5) {
          allPass = false;
        }

        // Capture screenshots for Article #10018 on Desktop 1440px and Mobile 375px
        if (art.id === 20) {
          if (vp.width === 1440) {
            const sc = await send('Page.captureScreenshot', { format: 'png' });
            const path = resolve(ARTIFACTS_DIR, 'prod_toc_desktop_1440.png');
            writeFileSync(path, Buffer.from(sc.data, 'base64'));
            console.log(`  📸 Screenshot: ${path}`);
          } else if (vp.width === 375) {
            const sc = await send('Page.captureScreenshot', { format: 'png' });
            const path = resolve(ARTIFACTS_DIR, 'prod_toc_mobile_375.png');
            writeFileSync(path, Buffer.from(sc.data, 'base64'));
            console.log(`  📸 Screenshot: ${path}`);
          }
        }
      }
    }

    // 2. Audit CMS Editor Route Security & Visual Magazine Code Invariant
    console.log(`\n============================================================`);
    console.log(`Auditing Production CMS Editor Route Security (https://${PROD_HOST}/admin/posts/20)`);
    console.log(`============================================================`);

    // Verify admin firewall protects /admin/posts/20
    const unauthEditorRes = await fetch(`https://${PROD_HOST}/admin/posts/20`, {
      redirect: 'manual'
    });
    console.log(`Admin editor unauthenticated response status: ${unauthEditorRes.status}`);
    const location = unauthEditorRes.headers.get('location');
    console.log(`Redirect location: ${location}`);
    const authFirewallOk = unauthEditorRes.status === 302 && location?.includes('/admin/login');
    console.log(`Admin Auth Firewall Verification: ${authFirewallOk ? 'PASS (Protected)' : 'FAIL'}`);
    if (!authFirewallOk) allPass = false;

    // Verify that the deployed release includes CMS Visual Magazine panel (5 Slots)
    const fs = await import('node:fs');
    const deployedAdminPost = fs.readFileSync('E:/antigravity/rancangloka-toc-release/src/pages/admin/posts/[id].astro', 'utf8');
    const hasVisualMagazine = deployedAdminPost.includes('id="visual-magazine-slots-container"');
    const hasCoverSlot = deployedAdminPost.includes('id="vm-cover-thumb"');
    const hasInlineSlots = deployedAdminPost.includes('inline-slot-card');
    const hasSyncModule = fs.existsSync('E:/antigravity/rancangloka-toc-release/src/lib/media/manifest-synchronizer.ts');

    console.log(`Deployed CMS Editor Source Audit:`);
    console.log(`  - Visual Magazine Container: ${hasVisualMagazine}`);
    console.log(`  - Cover Hero Slot: ${hasCoverSlot}`);
    console.log(`  - Inline Media Slot Cards: ${hasInlineSlots}`);
    console.log(`  - Manifest Synchronizer Module: ${hasSyncModule}`);

    const cmsCodeOk = hasVisualMagazine && hasCoverSlot && hasInlineSlots && hasSyncModule;
    console.log(`CMS Visual Magazine Code Preservation: ${cmsCodeOk ? 'PASS' : 'FAIL'}`);
    if (!cmsCodeOk) allPass = false;

    // 3. Confirm No Experimental Routes Exposed
    console.log(`\n============================================================`);
    console.log(`Confirming No Experimental Routes Exposed`);
    console.log(`============================================================`);

    const experimentalCheck = await fetch(`https://${PROD_HOST}/admin/reference-intake`);
    console.log(`/admin/reference-intake status: ${experimentalCheck.status} (expected 302 or 404)`);
    if (experimentalCheck.status === 200) {
      console.error('FAIL: Experimental route /admin/reference-intake is exposed!');
      allPass = false;
    } else {
      console.log('✓ Experimental route /admin/reference-intake is NOT exposed.');
    }

    ws.close();

    console.log(`\n============================================================`);
    if (allPass) {
      console.log('🎉 ALL LIVE PRODUCTION POST-DEPLOYMENT CHECKS PASSED 100%!');
    } else {
      console.error('❌ SOME PRODUCTION CHECKS FAILED!');
      process.exit(1);
    }
    console.log(`============================================================`);
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('Production audit error:', err);
  process.exit(1);
});
