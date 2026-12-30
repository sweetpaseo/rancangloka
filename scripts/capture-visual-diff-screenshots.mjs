import { spawn } from 'node:child_process';
import { writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_capture_profile';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const chromeProc = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${TEMP_USER_DATA_DIR}`,
  'about:blank'
]);

await new Promise(r => setTimeout(r, 1500));

try {
  const listRes = await fetch('http://127.0.0.1:9222/json');
  const targets = await listRes.json();
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('No page target found');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method, params = {}) => new Promise((res, rej) => {
    const curId = id++;
    const t = setTimeout(() => rej(new Error('Timeout on ' + method)), 8000);
    const h = (e) => {
      const m = JSON.parse(e.data);
      if (m.id === curId) {
        clearTimeout(t);
        ws.removeEventListener('message', h);
        if (m.error) rej(new Error(m.error.message));
        else res(m.result);
      }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Network.enable');

  // Set desktop viewport 1440x900
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  });

  // Set admin session cookie for 127.0.0.1
  const token = await createAdminSessionToken();
  await send('Network.setCookie', {
    name: 'admin_session',
    value: token,
    domain: '127.0.0.1',
    path: '/'
  });

  const slug = 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah';
  const approvalUrl = `http://127.0.0.1:4321/admin/preview/${slug}`;
  const readerUrl = `http://127.0.0.1:4321/admin/preview/${slug}?mode=reader`;

  // 1. Capture Approval Mode
  console.log('1. Loading Approval Mode:', approvalUrl);
  await send('Page.navigate', { url: approvalUrl });
  await new Promise(r => setTimeout(r, 2000));
  const shotApproval = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width: 1440, height: 800, scale: 1 }
  });
  const pathApproval = resolve(import.meta.dirname, '../public/experimental-media/screenshot-approval-mode.png');
  writeFileSync(pathApproval, Buffer.from(shotApproval.data, 'base64'));
  const artifactApproval = resolve(ARTIFACTS_DIR, 'screenshot-approval-mode.png');
  writeFileSync(artifactApproval, Buffer.from(shotApproval.data, 'base64'));
  console.log('-> Captured Approval Mode Screenshot:', pathApproval);

  // 2. Capture Reader Mode
  console.log('2. Loading Reader Mode:', readerUrl);
  await send('Page.navigate', { url: readerUrl });
  await new Promise(r => setTimeout(r, 2000));
  const shotReader = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width: 1440, height: 800, scale: 1 }
  });
  const pathReader = resolve(import.meta.dirname, '../public/experimental-media/screenshot-reader-mode.png');
  writeFileSync(pathReader, Buffer.from(shotReader.data, 'base64'));
  const artifactReader = resolve(ARTIFACTS_DIR, 'screenshot-reader-mode.png');
  writeFileSync(artifactReader, Buffer.from(shotReader.data, 'base64'));
  console.log('-> Captured Reader Mode Screenshot:', pathReader);

  ws.close();
  console.log('\n>>> VISUAL SCREENSHOTS CAPTURED AND SAVED SUCCESSFULLY! <<<');
} catch (err) {
  console.error('Capture error:', err.message);
  process.exit(1);
} finally {
  chromeProc.kill();
}
