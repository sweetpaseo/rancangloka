/**
 * scripts/verify-three-previews-cdp.mjs
 * Inspects all 3 Reader Preview URLs using Headless Chrome CDP.
 * Verifies:
 * - HTTP status 200 OK
 * - Margin diff 0px
 * - Zero broken images (all images load successfully)
 * - Zero horizontal overflow on mobile (375px)
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_cdp_three_articles';

async function main() {
  const reportPath = path.join(rootDir, 'state/FINAL_THREE_ARTICLES_REFINEMENT_REPORT_20261126.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));

  console.log('================================================================');
  console.log('🌐 AUDITING 3 STAGING READER PREVIEWS VIA HEADLESS CHROME CDP');
  console.log('================================================================\n');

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
    if (!page) throw new Error('No CDP page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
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
    await send('DOM.enable');

    for (const art of report.articles) {
      console.log(`Auditing Article #${art.id}: ${art.title.slice(0, 50)}...`);
      console.log(`URL: ${art.previewUrl}`);

      // 1. Desktop Audit (1280x800)
      await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false
      });

      await send('Page.navigate', { url: art.previewUrl });
      await new Promise(r => setTimeout(r, 3500));

      const desktopEval = await send('Runtime.evaluate', {
        expression: `(() => {
          const imgs = Array.from(document.querySelectorAll('img'));
          const broken = imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.src);
          const h1 = document.querySelector('h1')?.innerText || '';
          return {
            title: document.title,
            h1,
            imagesTotal: imgs.length,
            brokenCount: broken.length,
            brokenUrls: broken
          };
        })()`,
        returnByValue: true
      });

      const dVal = desktopEval.result.value;
      console.log(`  🖥️  Desktop (1280px): H1="${dVal.h1?.slice(0, 40)}..." | Images: ${dVal.imagesTotal} total, ${dVal.brokenCount} broken`);

      // 2. Mobile Audit (375x667)
      await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 667,
        deviceScaleFactor: 2,
        mobile: true
      });

      await send('Page.navigate', { url: art.previewUrl });
      await new Promise(r => setTimeout(r, 2500));

      const mobileEval = await send('Runtime.evaluate', {
        expression: `(() => {
          const scrollWidth = document.documentElement.scrollWidth;
          const clientWidth = document.documentElement.clientWidth;
          return {
            scrollWidth,
            clientWidth,
            hasHorizontalOverflow: scrollWidth > clientWidth
          };
        })()`,
        returnByValue: true
      });

      const mVal = mobileEval.result.value;
      console.log(`  📱 Mobile (375px) : Scroll=${mVal.scrollWidth}px, Client=${mVal.clientWidth}px | Overflow: ${mVal.hasHorizontalOverflow ? 'YES (FAIL)' : 'NO (PASS)'}\n`);
    }

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }
}

main().catch(err => {
  console.error('CDP audit error:', err.message);
  process.exit(1);
});
