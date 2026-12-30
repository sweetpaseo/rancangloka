import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_diag_10029';

async function main() {
  const token = await createReaderPreviewToken('cara-renovasi-kabinet-dapur-sendiri-tanpa-bongkar-total', 10029);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-renovasi-kabinet-dapur-sendiri-tanpa-bongkar-total?preview_token=${token}`;

  try { fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true }); } catch (_) {}

  const p = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9223',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9223/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const cur = id++;
      const h = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === cur) {
          ws.removeEventListener('message', h);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', h);
      ws.send(JSON.stringify({ id: cur, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');
    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 4000));

    const audit = await send('Runtime.evaluate', {
      expression: `Array.from(document.querySelectorAll('article figure img, article img')).map(i => ({
        src: i.src,
        currentSrc: i.currentSrc,
        complete: i.complete,
        naturalWidth: i.naturalWidth,
        naturalHeight: i.naturalHeight
      }))`,
      returnByValue: true
    });

    console.log('Audited Images:', JSON.stringify(audit.result.value, null, 2));

    ws.close();
    p.kill();
  } catch (e) {
    p.kill();
    console.error(e);
  }
}

main();
