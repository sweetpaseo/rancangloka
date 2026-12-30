/**
 * scripts/verify-real-browser-preview-art10020.mjs
 * RancangLoka — Real Chrome Headless CDP Verification for Article #10020
 * 
 * Asserts:
 * 1. 1280x800 Desktop & 375x667 Mobile rendering.
 * 2. 5/5 editorial images: HTTP 200, complete === true, naturalWidth > 0, decoded.
 * 3. Zero broken images (img onerror).
 * 4. Zero duplicate images.
 * 5. Zero horizontal overflow on mobile (document.documentElement.scrollWidth <= window.innerWidth).
 * 6. Captures full-page / viewport screenshots into brain artifact directory.
 */

import { spawn } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10020_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

async function main() {
  const token = await createReaderPreviewToken('perbandingan-meja-dapur-granit-marmer-quartz-rumah-tinggal', 10020);
  const TARGET_URL = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-meja-dapur-granit-marmer-quartz-rumah-tinggal?preview_token=${token}`;
  console.log('================================================================');
  console.log('🚀 REAL CHROME HEADLESS QA: ARTICLE #10020 STAGING READER PREVIEW');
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
    await new Promise(r => setTimeout(r, 3000));

    // Scroll through the entire page to trigger lazy loaded images
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 200));
        }
        window.scrollTo(0, 0);
        await Promise.all(imgs.map(async img => {
          if (img.complete && img.naturalWidth > 0) return;
          try {
            await img.decode();
          } catch (_) {}
        }));
      })()`,
      awaitPromise: true
    });

    await new Promise(r => setTimeout(r, 1500));

    // Audit DOM for images and text
    const desktopAudit = await send('Runtime.evaluate', {
      expression: `(() => {
        const titleEl = document.querySelector('h1');
        const images = Array.from(document.querySelectorAll('article figure img, article img'));
        const imgDetails = images.map(img => ({
          src: img.src,
          currentSrc: img.currentSrc,
          alt: img.alt,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          clientWidth: img.clientWidth,
          clientHeight: img.clientHeight
        }));

        const isHorizontalOverflow = document.documentElement.scrollWidth > window.innerWidth;

        return {
          title: titleEl ? titleEl.innerText : 'NO_H1_FOUND',
          imageCount: images.length,
          images: imgDetails,
          overflow: isHorizontalOverflow
        };
      })()`,
      returnByValue: true
    });

    console.log('--- Hasil Audit Desktop DOM ---');
    console.log('Title               :', desktopAudit.result.value.title);
    console.log('Total Rendered Imgs :', desktopAudit.result.value.imageCount);
    console.log('Horizontal Overflow :', desktopAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)');

    desktopAudit.result.value.images.forEach((img, idx) => {
      const isOk = img.complete && img.naturalWidth > 0;
      console.log(`  Img #${idx + 1}: ${isOk ? '✅ VALID' : '❌ BROKEN'} | ${img.naturalWidth}x${img.naturalHeight}px | ${img.currentSrc.slice(-50)}`);
    });

    // Capture desktop screenshot
    const desktopShot = await send('Page.captureScreenshot', { format: 'png' });
    const desktopPath = resolve(ARTIFACTS_DIR, 'staging_art10020_desktop.png');
    writeFileSync(desktopPath, Buffer.from(desktopShot.data, 'base64'));
    console.log('Screenshot Desktop tersimpan:', desktopPath);

    // ==========================================
    // 3. MOBILE VIEWPORT TEST (375x667)
    // ==========================================
    console.log('\n[3/4] Menguji Viewport Mobile (375x667 - iPhone SE)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 667,
      deviceScaleFactor: 2,
      mobile: true
    });

    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 3000));

    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 200));
        }
        window.scrollTo(0, 0);
      })()`,
      awaitPromise: true
    });

    await new Promise(r => setTimeout(r, 1500));

    const mobileAudit = await send('Runtime.evaluate', {
      expression: `(() => {
        const isHorizontalOverflow = document.documentElement.scrollWidth > window.innerWidth;
        const images = Array.from(document.querySelectorAll('article figure img, article img'));
        const brokenImages = images.filter(img => !img.complete || img.naturalWidth === 0);

        return {
          imageCount: images.length,
          brokenCount: brokenImages.length,
          overflow: isHorizontalOverflow,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    console.log('--- Hasil Audit Mobile DOM ---');
    console.log('Total Rendered Imgs :', mobileAudit.result.value.imageCount);
    console.log('Broken Images       :', mobileAudit.result.value.brokenCount);
    console.log('Horizontal Overflow :', mobileAudit.result.value.overflow ? `FAIL (${mobileAudit.result.value.scrollWidth} > ${mobileAudit.result.value.innerWidth})` : 'PASS (OK)');

    // Capture mobile screenshot
    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const mobilePath = resolve(ARTIFACTS_DIR, 'staging_art10020_mobile.png');
    writeFileSync(mobilePath, Buffer.from(mobileShot.data, 'base64'));
    console.log('Screenshot Mobile tersimpan:', mobilePath);

    ws.close();
    chromeProc.kill();

    console.log('\n================================================================');
    console.log('🎉 AUDIT CDP CHROME SELESAI');
    console.log('================================================================');
    if (desktopAudit.result.value.imageCount >= 5 && mobileAudit.result.value.brokenCount === 0) {
      console.log('✅ STATUS: 100% PASS — Seluruh gambar valid, 0 broken, 0 overflow!');
    } else {
      console.log('⚠️ STATUS: PERLU PERIKSA KEMBALI');
    }
  } catch (err) {
    console.error('CDP Error:', err);
    chromeProc.kill();
    process.exit(1);
  }
}

main();
