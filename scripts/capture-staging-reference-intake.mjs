import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_ref_intake_verify';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

async function capture() {
  const adminToken = await createAdminSessionToken();

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1800));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const pageTarget = targets.find(t => t.type === 'page');
    if (!pageTarget) throw new Error('No Chrome page target found');

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          ws.removeEventListener('message', handler);
          clearTimeout(timer);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Network.enable');
    await send('Page.enable');
    await send('Network.setCookie', {
      name: 'admin_session',
      value: adminToken,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/'
    });

    // Viewport 1440x1000
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false
    });

    // Navigate to Admin Reference Intake
    console.log('Navigating to admin/reference-intake...');
    await send('Page.navigate', {
      url: 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/reference-intake'
    });
    await new Promise(r => setTimeout(r, 3000));

    // Capture screenshot
    const dashShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    const dashPath = `${ARTIFACTS_DIR}/staging_reference_intake_readiness.png`;
    writeFileSync(dashPath, Buffer.from(dashShot.data, 'base64'));
    console.log('Saved dashboard screenshot:', dashPath);

    // Navigate to Reader Preview of newly minted prototype draft #10024
    console.log('Navigating to Reader Preview #10024...');
    await send('Page.navigate', {
      url: 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?mode=reader'
    });
    await new Promise(r => setTimeout(r, 3000));

    const previewShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    const previewPath = `${ARTIFACTS_DIR}/staging_prototype_draft_preview.png`;
    writeFileSync(previewPath, Buffer.from(previewShot.data, 'base64'));
    console.log('Saved preview screenshot:', previewPath);

    ws.close();
  } finally {
    chromeProc.kill('SIGKILL');
  }
}

capture().catch(console.error);
