import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_centering_audit';
const TARGET_URL = 'https://rancangloka.com/perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';

const VIEWPORTS = [
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1728', width: 1728, height: 1080 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
];

async function main() {
  console.log('Target URL:', TARGET_URL);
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

    console.log('Navigating to target...');
    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 3000));

    const results = {};

    for (const vp of VIEWPORTS) {
      console.log(`\n================ Testing Viewport: ${vp.name} (${vp.width}x${vp.height}) ================`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 600
      });

      await new Promise(r => setTimeout(r, 500));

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
              isCentered,
              display: window.getComputedStyle(el).display,
              maxWidth: window.getComputedStyle(el).maxWidth
            };
          }

          const elements = [
            'header.editorial-container',
            'nav',
            'article',
            'article header',
            'article figure',
            'article .grid',
            '#article-body',
            'article aside',
            '.article-comparison-matrix',
            'section.editorial-container'
          ];

          const elementMetrics = {};
          for (const sel of elements) {
            elementMetrics[sel] = getMetrics(sel);
          }

          // Check aside content and visibility
          const aside = document.querySelector('article aside');
          const asideVisible = aside ? window.getComputedStyle(aside).display !== 'none' : false;
          const asideHeight = aside ? aside.getBoundingClientRect().height : 0;
          const bodyHeight = document.querySelector('#article-body') ? document.querySelector('#article-body').getBoundingClientRect().height : 0;

          return {
            vw,
            docW,
            scrollW,
            hasHScroll,
            asideVisible,
            asideHeight,
            bodyHeight,
            elements: elementMetrics
          };
        })()
        `,
        returnByValue: true
      });

      const data = evalRes.result.value;
      results[vp.name] = data;

      console.log(`Viewport: ${data.vw}px | Document: ${data.docW}px | Scroll: ${data.scrollW}px | Overflow: ${data.hasHScroll}`);
      console.log(`Aside visible: ${data.asideVisible} (Height: ${data.asideHeight}px vs Body Height: ${data.bodyHeight}px)`);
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
    }

    ws.close();
    chromeProc.kill();
  } catch (err) {
    console.error('Audit error:', err);
    chromeProc.kill();
  }
}

main();
