import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

async function audit() {
  const token = await createReaderPreviewToken('cara-membuat-partisi-drywall-kedap-suara-antarkamar', 17);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-membuat-partisi-drywall-kedap-suara-antarkamar?preview_token=${token}`;
  console.log('Valid Preview URL:', previewUrl);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const tempUserDataDir = path.resolve('.tmp-chrome-audit-art10017-revised-2');
  if (!fs.existsSync(tempUserDataDir)) fs.mkdirSync(tempUserDataDir, { recursive: true });

  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${tempUserDataDir}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('No page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = () => r(null));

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

    console.log('Navigating to Reader Preview...');
    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 6000));

    // Audit figures count
    const evalResult = await send('Runtime.evaluate', {
      expression: `(() => {
        const figures = Array.from(document.querySelectorAll('figure')).map(f => ({
          slot: f.getAttribute('data-media-slot') || f.className,
          src: f.querySelector('img')?.src,
          alt: f.querySelector('img')?.alt
        }));
        const h2s = Array.from(document.querySelectorAll('article h2')).map(h => h.innerText.trim());
        const title = document.querySelector('h1')?.innerText.trim();
        return { figuresCount: figures.length, figures, h2s, title };
      })()`,
      returnByValue: true
    });

    console.log('Audit DOM Evaluation:', JSON.stringify(evalResult.result.value, null, 2));

    // Desktop Screenshot
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const snapDesktop = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/staging-art10017-revised-desktop.png', Buffer.from(snapDesktop.data, 'base64'));

    // Mobile Screenshot
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
    await new Promise(r => setTimeout(r, 1000));
    const snapMobile = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/staging-art10017-revised-mobile-375.png', Buffer.from(snapMobile.data, 'base64'));

    console.log('Screenshots saved successfully.');
    ws.close();
  } finally {
    chromeProc.kill('SIGTERM');
    try { fs.rmSync(tempUserDataDir, { recursive: true, force: true }); } catch (_) {}
  }
}

audit().catch(console.error);
