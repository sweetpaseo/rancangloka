/**
 * scripts/verify-real-browser-preview-art10028.mjs
 * RancangLoka — Real Headless Chrome CDP Verification for Article #10028 Staging Reader Preview
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_staging_10028_audit';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

async function main() {
  const slug = 'panduan-desain-interior-japandi-ruang-minimalis';
  const token = await createReaderPreviewToken(slug, 10028);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${slug}?preview_token=${token}`;

  console.log('================================================================');
  console.log('🔍 AUDITING ARTICLE #10028 STAGING READER PREVIEW VIA CHROME CDP');
  console.log(`   URL: ${previewUrl}`);
  console.log('================================================================\n');

  try {
    fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true });
  } catch (_) {}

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
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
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

    // Desktop
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`Navigating to preview URL...`);
    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll through page to decode all images
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 250));
        }
        window.scrollTo(0, 0);
        await Promise.all(imgs.map(async img => {
          if (img.complete && img.naturalWidth > 0) return;
          try { await img.decode(); } catch (_) {}
        }));
      })()`,
      awaitPromise: true
    });

    const audit = await send('Runtime.evaluate', {
      expression: `(() => {
        const title = document.querySelector('h1')?.innerText || 'NO_H1';
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const details = imgs.map(img => ({
          src: img.src,
          currentSrc: img.currentSrc,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          alt: img.alt
        }));
        const broken = details.filter(d => !d.complete || d.naturalWidth === 0);
        return {
          title,
          totalImgs: imgs.length,
          brokenCount: broken.length,
          brokenDetails: broken,
          allImages: details,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    const res = audit.result.value;
    console.log(`   Title        : ${res.title}`);
    console.log(`   Total Images : ${res.totalImgs}`);
    console.log(`   Broken Images: ${res.brokenCount}`);
    console.log(`   Overflow     : ${res.overflow ? 'FAIL' : 'PASS (OK)'}`);

    if (res.brokenCount > 0) {
      console.log('   Broken image details:', JSON.stringify(res.brokenDetails, null, 2));
    }

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const shotPath = path.join(ARTIFACTS_DIR, `staging_art10028_desktop.png`);
    fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
    console.log(`   Desktop Screenshot saved: ${shotPath}`);

    // Mobile check
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1500));
    const mobileAudit = await send('Runtime.evaluate', {
      expression: `(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth
      }))()`,
      returnByValue: true
    });
    console.log(`   Mobile Overflow: ${mobileAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const mobileShotPath = path.join(ARTIFACTS_DIR, `staging_art10028_mobile.png`);
    fs.writeFileSync(mobileShotPath, Buffer.from(mobileShot.data, 'base64'));
    console.log(`   Mobile Screenshot saved: ${mobileShotPath}`);

    ws.close();
    chromeProc.kill();

    if (res.brokenCount > 0 || res.overflow) {
      throw new Error('Reader Preview audit failed: broken images or layout overflow');
    }

    console.log('\n✅ ARTICLE #10028 STAGING READER PREVIEW AUDIT PASSED 100%!');
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

main().catch(err => {
  console.error('\n❌ Audit error:', err);
  process.exit(1);
});
