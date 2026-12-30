import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_preview_10019_final';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const PREVIEW_URL = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoicGVyYmFuZGluZ2FuLWdpcHN1bS12cy1wYXBhbi1zZW1lbi1ncmMta2Fsc2lib2FyZC1ydW1haC10aW5nZ2FsIiwiYXJ0aWNsZV9pZCI6MTAwMTksImlhdCI6MTc5NTU4MDUxMiwiZXhwIjoxNzk1NjY2OTEyLCJzY29wZSI6InJlYWRfb25seSJ9.oNHhWRhD3Jx0jHUr7MlcJlEpSZDZbZnT2fiVhr-i4b4';

async function main() {
  console.log('Target URL:', PREVIEW_URL);

  const res = await fetch(PREVIEW_URL);
  console.log(`HTTP Status: ${res.status}`);
  const html = await res.text();
  console.log(`Document length: ${html.length} bytes`);

  const h2Matches = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  console.log(`H2 Headings in DOM (${h2Matches.length}):`);
  h2Matches.forEach(h => console.log(`  • ${h}`));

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
    await send('Runtime.enable');

    // Desktop
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });
    await send('Page.navigate', { url: PREVIEW_URL });
    await new Promise(r => setTimeout(r, 4000));

    const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const desktopPngPath = resolve(ARTIFACTS_DIR, 'staging_art10019_final_desktop.png');
    writeFileSync(desktopPngPath, Buffer.from(desktopScreenshot.data, 'base64'));
    console.log('Saved Desktop Screenshot to:', desktopPngPath);

    // Mobile
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 667,
      deviceScaleFactor: 2,
      mobile: true
    });
    await send('Page.navigate', { url: PREVIEW_URL });
    await new Promise(r => setTimeout(r, 4000));

    const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const mobilePngPath = resolve(ARTIFACTS_DIR, 'staging_art10019_final_mobile.png');
    writeFileSync(mobilePngPath, Buffer.from(mobileScreenshot.data, 'base64'));
    console.log('Saved Mobile Screenshot to:', mobilePngPath);

    ws.close();
    console.log('✅ Chrome CDP Verification Complete!');
  } finally {
    try { chromeProc.kill(); } catch (_) {}
  }
}

main().catch(err => {
  console.error('Browser check failed:', err);
  process.exit(1);
});
