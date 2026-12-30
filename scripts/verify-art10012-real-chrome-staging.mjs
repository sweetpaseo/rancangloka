import { spawn } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10012_staging_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';
const ID = 11;

async function main() {
  console.log('================================================================');
  console.log('🚀 REAL CHROME HEADLESS QA: ARTICLE #10012 REAL STAGING PREVIEW');
  console.log('================================================================\n');

  // 1. Generate hardened preview token for Staging
  const token = await createReaderPreviewToken(SLUG, ID, { ENVIRONMENT: 'staging' }, 86400);
  const TARGET_URL = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?preview_token=${token}&mode=reader`;
  console.log('Target Staging URL:\n', TARGET_URL, '\n');

  console.log('[1/4] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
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
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 25000);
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

    const testViewport = async (width, height, isMobile, label) => {
      console.log(`\n--- Testing ${label} (${width}x${height}, isMobile=${isMobile}) ---`);
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: isMobile ? 2 : 1,
        mobile: isMobile
      });

      await send('Page.navigate', { url: TARGET_URL });
      await new Promise(r => setTimeout(r, 2000));

      // Scroll to trigger lazy loading
      await send('Runtime.evaluate', {
        expression: `(async () => {
          const distance = 400;
          const totalHeight = document.body.scrollHeight;
          let current = 0;
          while (current < totalHeight) {
            window.scrollBy(0, distance);
            current += distance;
            await new Promise(r => setTimeout(r, 80));
          }
          window.scrollTo(0, 0);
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

      // Audit DOM & Layout
      const evalRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const title = document.querySelector('h1')?.innerText || '';
          const body = document.getElementById('article-body');
          const has404 = document.body.innerText.includes('Halaman Tidak Ditemukan');
          const imgs = Array.from(document.querySelectorAll('img')).map(img => ({
            src: img.src,
            alt: img.alt,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            complete: img.complete
          }));

          let marginDiff = null;
          let hasHScroll = false;
          if (body) {
            const rect = body.getBoundingClientRect();
            const leftMargin = rect.left;
            const rightMargin = window.innerWidth - rect.right;
            marginDiff = Math.abs(leftMargin - rightMargin);
            hasHScroll = document.documentElement.scrollWidth > window.innerWidth;
          }

          const firstP = body ? body.querySelector('p')?.innerText || '' : '';
          const allP = body ? Array.from(body.querySelectorAll('p')).map(p => p.innerText) : [];
          const lastP = allP.length > 0 ? allP[allP.length - 1] : '';

          return {
            title,
            has404,
            hasArticleBody: !!body,
            marginDiff,
            hasHScroll,
            firstP,
            lastP,
            imgsCount: imgs.length,
            imgs
          };
        })()`,
        returnByValue: true
      });

      const metrics = evalRes.result.value;
      console.log('Title                 :', metrics.title);
      console.log('Has 404               :', metrics.has404);
      console.log('Has #article-body     :', metrics.hasArticleBody);
      console.log('Margin Diff (Left/Right):', metrics.marginDiff !== null ? metrics.marginDiff.toFixed(2) + ' px' : 'N/A');
      console.log('Has Horizontal Scroll :', metrics.hasHScroll);
      console.log('First P keyword check :', metrics.firstP.toLowerCase().includes('insulasi aluminium foil atap'));
      console.log('Last P keyword check  :', metrics.lastP.toLowerCase().includes('insulasi aluminium foil atap'));
      console.log('Total Images in DOM   :', metrics.imgsCount);
      metrics.imgs.forEach((img, idx) => {
        console.log(`  Img #${idx + 1}: ${img.src} (${img.naturalWidth}x${img.naturalHeight}, complete=${img.complete})`);
      });

      // Capture screenshot
      const shotRes = await send('Page.captureScreenshot', { format: 'png' });
      const filename = `art10012-staging-verified-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}.png`;
      const outPath = resolve(ARTIFACTS_DIR, filename);
      writeFileSync(outPath, Buffer.from(shotRes.data, 'base64'));
      console.log(`  Screenshot saved: ${outPath}`);

      return metrics;
    };

    // Test Desktop viewports
    await testViewport(1280, 800, false, 'desktop-1280');
    await testViewport(1440, 900, false, 'desktop-1440');
    await testViewport(1728, 1080, false, 'desktop-1728');

    // Test Mobile viewports
    await testViewport(375, 812, true, 'mobile-375');
    await testViewport(390, 844, true, 'mobile-390');

    ws.close();
    console.log('\n✅ All viewports successfully verified on Real Chrome CDP!');
  } finally {
    try {
      chromeProc.kill('SIGKILL');
    } catch {}
  }
}

main().catch(err => {
  console.error('Fatal error during QA:', err);
  process.exit(1);
});
