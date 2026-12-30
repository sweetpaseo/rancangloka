/**
 * Reproduce Owner Bug Report on Staging Image Lab
 */
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const STAGING_HOST = 'rancangloka-staging.chandrajoyko.workers.dev';
const TARGET_URL = `https://${STAGING_HOST}/admin/image-lab`;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_reproduce_bug';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

async function main() {
  console.log('--- Reproducing Owner Bug Report ---');

  const cdpPort = 9228;
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900'
  ]);

  const consoleLogs = [];
  const networkEvents = [];

  try {
    let target = null;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${cdpPort}/json`);
        const targets = await res.json();
        target = targets.find(t => t.type === 'page');
        if (target) break;
      } catch {
        await new Promise(r => setTimeout(r, 200));
      }
    }

    const { WebSocket } = await import('ws');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.on('open', res);
      ws.on('error', rej);
    });

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const handler = (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.id === id) {
            ws.off('message', handler);
            if (msg.error) reject(msg.error);
            else resolve(msg.result);
          }
        };
        ws.on('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.method === 'Runtime.consoleAPICalled') {
          const text = msg.params.args?.map(a => a.value || a.description).join(' ');
          consoleLogs.push(`[${msg.params.type}] ${text}`);
          console.log(`BROWSER CONSOLE [${msg.params.type}]: ${text}`);
        } else if (msg.method === 'Runtime.exceptionThrown') {
          const desc = msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text;
          consoleLogs.push(`[EXCEPTION] ${desc}`);
          console.error(`BROWSER EXCEPTION: ${desc}`);
        } else if (msg.method === 'Network.responseReceived') {
          networkEvents.push(`${msg.params.response.status} ${msg.params.response.url}`);
          console.log(`NETWORK: ${msg.params.response.status} ${msg.params.response.url}`);
        }
      } catch {}
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');

    // Login & get real cookie
    const loginRes = await fetch(`https://${STAGING_HOST}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const setCookie = loginRes.headers.get('set-cookie');
    const adminToken = setCookie.split('admin_session=')[1].split(';')[0];

    await send('Network.setCookie', {
      name: 'admin_session',
      value: adminToken,
      domain: STAGING_HOST,
      path: '/',
      secure: true,
      httpOnly: true
    });

    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 4000));

    // Select Model A = Kling Image 4.0 ('kling-v4')
    // Select Model B = Seedream 5.0 Pro ('bytedance/seedream/v5/pro/text-to-image')
    // Ensure Mode is Side-by-Side (tab-mode-comparison)
    console.log('Selecting Mode: Comparison, Model A: kling-v4, Model B: Seedream Pro...');
    const setupEval = await send('Runtime.evaluate', {
      expression: `(() => {
        document.getElementById('tab-mode-comparison').click();
        const selA = document.getElementById('model-a-select');
        selA.value = 'kling-v4';
        selA.dispatchEvent(new Event('change'));

        const selB = document.getElementById('model-b-select');
        selB.value = 'bytedance/seedream/v5/pro/text-to-image';
        selB.dispatchEvent(new Event('change'));

        return {
          modeA: selA.value,
          modeB: selB.value,
          isDryRun: document.getElementById('dry-run-toggle').checked,
          costText: document.getElementById('cost-display').textContent
        };
      })()`,
      returnByValue: true
    });
    console.log('Setup result:', setupEval.result.value);

    // Click Generate Button
    console.log('Clicking Generate Button...');
    await send('Runtime.evaluate', {
      expression: `document.getElementById('btn-generate').click()`
    });

    // Wait and inspect DOM every 500ms for 5 seconds
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 500));
      const inspect = await send('Runtime.evaluate', {
        expression: `(() => {
          const resultsSec = document.getElementById('results-section');
          const grid = document.getElementById('results-grid');
          const cards = grid ? Array.from(grid.querySelectorAll(':scope > div')) : [];
          return {
            resultsHidden: resultsSec ? resultsSec.classList.contains('hidden') : null,
            resultsOffsetHeight: resultsSec ? resultsSec.offsetHeight : 0,
            cardCount: cards.length,
            cardsInfo: cards.map(c => ({
              text: c.innerText.slice(0, 100),
              imgSrc: c.querySelector('img')?.src?.slice(0, 50) || null,
              imgNaturalWidth: c.querySelector('img')?.naturalWidth || 0,
              imgComplete: c.querySelector('img')?.complete || false
            }))
          };
        })()`,
        returnByValue: true
      });
      console.log(`Poll ${i+1}:`, inspect.result.value);
    }

    const ss = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(resolve(ARTIFACTS_DIR, 'reproduce_bug_screenshot.png'), Buffer.from(ss.data, 'base64'));

  } finally {
    try {
      chromeProc.kill();
    } catch {}
  }
}

main().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
