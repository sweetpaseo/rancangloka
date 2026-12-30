import { spawn } from 'node:child_process';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/panduan-memilih-smart-lock-pintu-utama-rumah?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoicGFuZHVhbi1tZW1pbGloLXNtYXJ0LWxvY2stcGludHUtdXRhbWEtcnVtYWgiLCJhcnRpY2xlX2lkIjoxMDAzMCwiaWF0IjoxNzk1NTk5Njk2LCJleHAiOjE3OTYyMDQ0OTYsInNjb3BlIjoicmVhZF9vbmx5In0.nVFHzum44fCIitEmba9v1Mtx47bMCo-IN4wnC-MSz-Q';

const chromeProc = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--no-first-run',
  '--no-default-browser-check',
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
    const handler = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id === curId) {
        ws.removeEventListener('message', handler);
        res(msg.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url });
  await new Promise(r => setTimeout(r, 3000));

  // Scroll down progressively to trigger lazy loading
  for (let y = 0; y <= 5000; y += 800) {
    await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${y});` });
    await new Promise(r => setTimeout(r, 400));
  }
  await new Promise(r => setTimeout(r, 2000));

  const res = await send('Runtime.evaluate', {
    expression: `(() => {
      return Array.from(document.querySelectorAll('img')).map(img => ({
        src: img.src,
        loading: img.loading,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        complete: img.complete
      }));
    })()`,
    returnByValue: true
  });

  console.log(JSON.stringify(res.result.value, null, 2));
  ws.close();
} finally {
  chromeProc.kill('SIGTERM');
}
