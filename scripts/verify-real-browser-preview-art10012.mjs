import { spawn } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10012_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const TARGET_URL = 'http://127.0.0.1:4321/experimental-media/art10012-reader-preview-approved.html';

async function main() {
  console.log('================================================================');
  console.log('🚀 REAL CHROME HEADLESS QA: ARTICLE #10012 STAGING READER PREVIEW');
  console.log('================================================================');
  console.log('Target URL:', TARGET_URL);

  console.log('\n[1/4] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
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
    if (!page) throw new Error('No Chrome page target found via CDP');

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
    await send('DOM.enable');

    // ==========================================
    // 2. DESKTOP VIEWPORT TEST (1280x800)
    // ==========================================
    console.log('\n[2/4] Menguji Viewport Desktop (1280x800)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 1500));

    // Scroll through the entire page to trigger all lazy-loaded images
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const distance = 400;
        const totalHeight = document.body.scrollHeight;
        let current = 0;
        while (current < totalHeight) {
          window.scrollBy(0, distance);
          current += distance;
          await new Promise(r => setTimeout(r, 100));
        }
        window.scrollTo(0, 0);
        // Wait for all images to decode and complete
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(imgs.map(img => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
            setTimeout(resolve, 3000);
          });
        }));
      })()`,
      awaitPromise: true
    });

    await new Promise(r => setTimeout(r, 1500));

    // Audit images in DOM
    const desktopEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        return {
          totalImages: imgs.length,
          docWidth,
          scrollWidth,
          hasOverflow: scrollWidth > docWidth,
          images: imgs.map(i => ({
            src: i.src,
            alt: i.alt,
            naturalWidth: i.naturalWidth,
            naturalHeight: i.naturalHeight,
            clientWidth: i.clientWidth,
            clientHeight: i.clientHeight,
            complete: i.complete,
            isLoaded: i.complete && i.naturalWidth > 0
          }))
        };
      })()`,
      returnByValue: true
    });

    const dRes = desktopEval.result.value;
    console.log(`   ✓ Total Gambar Ditemukan  : ${dRes.totalImages}`);
    console.log(`   ✓ Lebar Dokumen / Scroll  : ${dRes.docWidth}px / ${dRes.scrollWidth}px`);
    console.log(`   ✓ Bebas Horizontal Scroll : ${!dRes.hasOverflow ? '✅ PASS' : '❌ FAIL'}`);

    dRes.images.forEach((img, idx) => {
      console.log(`   --- Gambar ${idx + 1} ---`);
      console.log(`       Src          : ${img.src.split('/').slice(-3).join('/')}`);
      console.log(`       Dimensi Alami: ${img.naturalWidth} x ${img.naturalHeight} px`);
      console.log(`       Render Client: ${img.clientWidth} x ${img.clientHeight} px`);
      console.log(`       Status Muat  : ${img.isLoaded ? '✅ LOADED (HTTP 200)' : '❌ BROKEN'}`);
    });

    // Capture Desktop Screenshot
    const dScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const dScreenBuf = Buffer.from(dScreenshot.data, 'base64');
    const dPath = resolve(ARTIFACTS_DIR, 'art10012-staging-desktop-preview.png');
    writeFileSync(dPath, dScreenBuf);
    console.log(`   ✓ Screenshot Desktop disimpan: ${dPath} (${(dScreenBuf.length / 1024).toFixed(1)} KB)`);

    // ==========================================
    // 3. MOBILE VIEWPORT TEST (375x812)
    // ==========================================
    console.log('\n[3/4] Menguji Viewport Mobile (375x812, DPR 2)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });

    await new Promise(r => setTimeout(r, 1500));

    const mobileEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        return {
          totalImages: imgs.length,
          docWidth,
          scrollWidth,
          hasOverflow: scrollWidth > docWidth,
          images: imgs.map(i => ({
            src: i.src,
            clientWidth: i.clientWidth,
            clientHeight: i.clientHeight,
            isLoaded: i.complete && i.naturalWidth > 0
          }))
        };
      })()`,
      returnByValue: true
    });

    const mRes = mobileEval.result.value;
    console.log(`   ✓ Total Gambar Ditemukan  : ${mRes.totalImages}`);
    console.log(`   ✓ Lebar Dokumen / Scroll  : ${mRes.docWidth}px / ${mRes.scrollWidth}px`);
    console.log(`   ✓ Bebas Horizontal Scroll : ${!mRes.hasOverflow ? '✅ PASS (Responsif Sempurna)' : '❌ FAIL'}`);

    // Capture Mobile Screenshot
    const mScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const mScreenBuf = Buffer.from(mScreenshot.data, 'base64');
    const mPath = resolve(ARTIFACTS_DIR, 'art10012-staging-mobile-preview.png');
    writeFileSync(mPath, mScreenBuf);
    console.log(`   ✓ Screenshot Mobile disimpan : ${mPath} (${(mScreenBuf.length / 1024).toFixed(1)} KB)`);

    ws.close();
    chromeProc.kill();

    console.log('\n[4/4] Ringkasan Verifikasi Chrome Headless:');
    const allLoaded = dRes.images.every(i => i.isLoaded);
    const noOverflow = !dRes.hasOverflow && !mRes.hasOverflow;

    if (allLoaded && noOverflow) {
      console.log('🎉 SEMUA PENGUJIAN VISUAL DESKTOP & MOBILE LULUS 100%!');
    } else {
      throw new Error('Verifikasi visual gagal!');
    }

  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

main().catch(err => {
  console.error('\n❌ ERROR DALAM VERIFIKASI CHROME HEADLESS:', err);
  process.exit(1);
});
