import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_centering_staging_audit';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const TARGET_URL = 'https://rancangloka-staging.chandrajoyko.workers.dev/perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';

const VIEWPORTS = [
  { name: 'desktop-1280', width: 1280, height: 800, isMobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
  { name: 'desktop-1728', width: 1728, height: 1080, isMobile: false },
  { name: 'mobile-375', width: 375, height: 812, isMobile: true },
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
];

async function main() {
  console.log('Generating admin session token for staging...');
  const token = await createAdminSessionToken();

  console.log('Target Staging URL:', TARGET_URL);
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
    if (!page) throw new Error('No page target');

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

    console.log('Setting admin_session cookie for staging domain...');
    await send('Network.setCookie', {
      name: 'admin_session',
      value: token,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/',
      secure: true
    });

    console.log('Navigating to target...');
    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 3500));

    const auditSummary = {};

    for (const vp of VIEWPORTS) {
      console.log(`\n================ Testing Viewport: ${vp.name} (${vp.width}x${vp.height}) ================`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.isMobile
      });

      await new Promise(r => setTimeout(r, 800));

      // Scroll down to load any lazy images and ensure full layout computation
      await send('Runtime.evaluate', {
        expression: `
          window.scrollTo(0, document.body.scrollHeight / 3);
        `
      });
      await new Promise(r => setTimeout(r, 400));
      await send('Runtime.evaluate', {
        expression: `
          window.scrollTo(0, 0);
        `
      });
      await new Promise(r => setTimeout(r, 400));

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
            const isCentered = Math.abs(diff) <= 2;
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
            '#article-body',
            '#article-bookmark-btn',
            'section.editorial-container'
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
      auditSummary[vp.name] = data;

      console.log(`Viewport: ${data.vw}px | Document: ${data.docW}px | Scroll: ${data.scrollW}px | Overflow: ${data.hasHScroll}`);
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

      // Capture screenshot
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const filename = `art10013-staging-centered-${vp.name}.png`;
      writeFileSync(`${ARTIFACTS_DIR}\\${filename}`, Buffer.from(shot.data, 'base64'));
      console.log(`   📸 Saved screenshot: ${filename}`);
    }

    ws.close();
    chromeProc.kill();

    console.log('\n================ AUDIT VERIFICATION COMPLETE ================');
  } catch (err) {
    console.error('Audit error:', err);
    chromeProc.kill();
  }
}

main();
