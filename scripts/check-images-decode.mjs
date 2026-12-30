import { spawn } from 'node:child_process';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_img_decode_check';
const SLUG = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';

async function main() {
  const token = await createAdminSessionToken();
  const targetUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?mode=reader&token=${token}`;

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

    await send('Page.navigate', { url: targetUrl });
    await new Promise(r => setTimeout(r, 3000));

    // Scroll through the page and eager load all images
    const imgCheck = await send('Runtime.evaluate', {
      expression: `
      (async () => {
        const images = Array.from(document.querySelectorAll('article img, figure img'));
        for (const img of images) {
          img.loading = 'eager';
          try {
            await img.decode();
          } catch (e) {}
        }
        return images.map(img => ({
          src: img.src.split('/').pop(),
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          complete: img.complete
        }));
      })()
      `,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Decoded images:');
    console.table(imgCheck.result.value);

    ws.close();
    chromeProc.kill();
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

main();
