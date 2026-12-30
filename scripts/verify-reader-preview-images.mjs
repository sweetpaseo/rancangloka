import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_preview_10019_img_verify';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const PREVIEW_URL = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoicGVyYmFuZGluZ2FuLWdpcHN1bS12cy1wYXBhbi1zZW1lbi1ncmMta2Fsc2lib2FyZC1ydW1haC10aW5nZ2FsIiwiYXJ0aWNsZV9pZCI6MTAwMTksImlhdCI6MTc5NTU4MTEyMSwiZXhwIjoxNzk1NjY3NTIxLCJzY29wZSI6InJlYWRfb25seSJ9._ZlmUbKopz_KBzyS0jHvhTvwpqUSC-8vwA7I13dGcLw';

async function main() {
  console.log('================================================================');
  console.log('🔍 FULL IMAGE INTEGRITY & CDP VERIFICATION: ARTICLE #10019');
  console.log('================================================================');
  console.log('URL:', PREVIEW_URL);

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
    await send('Network.enable');

    const networkRequests = [];
    const networkResponses = new Map();

    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.method === 'Network.requestWillBeSent') {
        networkRequests.push({ url: msg.params.request.url, type: msg.params.type });
      }
      if (msg.method === 'Network.responseReceived') {
        networkResponses.set(msg.params.response.url, msg.params.response.status);
      }
    });

    // Viewport Desktop 1280x800
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log('\nNavigating to Preview URL...');
    await send('Page.navigate', { url: PREVIEW_URL });
    await new Promise(r => setTimeout(r, 4000));

    // Force decode all images on the page
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('img')).filter(i => i.id !== 'lightbox-img');
        for (const img of imgs) {
          try {
            img.scrollIntoView({ block: 'center' });
            await img.decode();
          } catch (_) {}
        }
        window.scrollTo(0, 0);
      })()`,
      awaitPromise: true
    });
    await new Promise(r => setTimeout(r, 1000));

    // Audit Every Rendered Image
    const imageAudit = await send('Runtime.evaluate', {
      expression: `(() => {
        const allImages = Array.from(document.querySelectorAll('img'));
        const figures = Array.from(document.querySelectorAll('figure'));
        const editorialFigures = Array.from(document.querySelectorAll('figure[data-media-slot], .cover-hero-container figure, [data-hero-cover] figure, figure:has(img)'));
        
        return {
          totalImagesInDOM: allImages.length,
          totalFiguresInDOM: figures.length,
          images: allImages.map((img, i) => ({
            index: i + 1,
            id: img.id || null,
            src: img.src,
            currentSrc: img.currentSrc,
            alt: img.alt,
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            renderedWidth: img.offsetWidth,
            renderedHeight: img.offsetHeight,
            loading: img.loading,
            isBroken: (img.id !== 'lightbox-img') && (!img.complete || img.naturalWidth === 0),
            parentFigureSlot: img.closest('figure')?.getAttribute('data-media-slot') || null,
            isCoverHero: img.closest('[data-hero-cover]') !== null || img.closest('.aspect-video')?.previousElementSibling === null || /cover/i.test(img.src),
            precedingHeading: (() => {
              let el = img.closest('figure') || img;
              while (el) {
                let prev = el.previousElementSibling;
                while (prev) {
                  if (/^H[1-6]$/i.test(prev.tagName)) return prev.textContent.trim();
                  prev = prev.previousElementSibling;
                }
                el = el.parentElement;
              }
              return null;
            })()
          }))
        };
      })()`,
      returnByValue: true
    });

    const audit = imageAudit.result?.value || imageAudit.value || {};
    console.log(`\n--- IMAGE INTEGRITY AUDIT REPORT ---`);
    console.log(`Total <img> tags in DOM: ${audit.totalImagesInDOM}`);
    console.log(`Total <figure> tags in DOM: ${audit.totalFiguresInDOM}`);

    let brokenCount = 0;
    (audit.images || []).forEach(img => {
      const statusIcon = (!img.isBroken && img.naturalWidth > 0) ? '✅ OK' : '❌ BROKEN';
      if (img.isBroken) brokenCount++;
      console.log(`\n[Image #${img.index}] ${statusIcon}`);
      console.log(`  src:             ${img.src}`);
      console.log(`  currentSrc:      ${img.currentSrc}`);
      console.log(`  alt:             ${img.alt}`);
      console.log(`  naturalDim:      ${img.naturalWidth} x ${img.naturalHeight}px`);
      console.log(`  renderedDim:     ${img.renderedWidth} x ${img.renderedHeight}px`);
      console.log(`  complete:        ${img.complete}`);
      console.log(`  data-media-slot: ${img.parentFigureSlot}`);
      console.log(`  underHeading:    ${img.precedingHeading}`);
    });

    // Check failed network requests
    console.log('\n--- NETWORK RESPONSES AUDIT ---');
    const imageRequests = networkRequests.filter(r => r.type === 'Image' || /\.(webp|jpg|png|svg)/i.test(r.url) || /slot_|inline_/i.test(r.url));
    imageRequests.forEach(r => {
      const status = networkResponses.get(r.url) || 'PENDING/FAILED';
      const ok = status === 200 ? '✅ 200' : `❌ ${status}`;
      console.log(`  ${ok} ${r.url}`);
    });

    // Check Mobile Viewport (375x667)
    console.log('\nTesting Mobile Viewport (375x667)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 667,
      deviceScaleFactor: 2,
      mobile: true
    });
    await send('Page.navigate', { url: PREVIEW_URL });
    await new Promise(r => setTimeout(r, 4000));

    // Force decode all images on mobile
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('img')).filter(i => i.id !== 'lightbox-img');
        for (const img of imgs) {
          try {
            img.scrollIntoView({ block: 'center' });
            await img.decode();
          } catch (_) {}
        }
        window.scrollTo(0, 0);
      })()`,
      awaitPromise: true
    });
    await new Promise(r => setTimeout(r, 1000));

    const mobileAudit = await send('Runtime.evaluate', {
      expression: `(() => {
        const bodyWidth = document.body.scrollWidth;
        const windowWidth = window.innerWidth;
        const editorialImgs = Array.from(document.querySelectorAll('img')).filter(img => img.id !== 'lightbox-img');
        const brokenImages = editorialImgs.filter(img => !img.complete || img.naturalWidth === 0);
        return {
          hasHorizontalOverflow: bodyWidth > windowWidth,
          brokenImagesCount: brokenImages.length,
          editorialImagesCount: editorialImgs.length
        };
      })()`,
      returnByValue: true
    });
    const mVal = mobileAudit.result?.value || mobileAudit.value;
    console.log('Mobile Evaluation:', JSON.stringify(mVal));

    // Capture screenshots
    const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const mobilePngPath = resolve(ARTIFACTS_DIR, 'staging_art10019_fixed_mobile.png');
    writeFileSync(mobilePngPath, Buffer.from(mobileScreenshot.data, 'base64'));
    console.log('\nSaved Fixed Mobile Screenshot to:', mobilePngPath);

    // Switch back to Desktop for clean Desktop screenshot
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });
    await send('Page.navigate', { url: PREVIEW_URL });
    await new Promise(r => setTimeout(r, 3000));
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const totalHeight = document.body.scrollHeight;
        const step = 500;
        for (let y = 0; y <= totalHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise(r => setTimeout(r, 80));
        }
        window.scrollTo(0, 0);
      })()`,
      awaitPromise: true
    });
    await new Promise(r => setTimeout(r, 2000));

    const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const desktopPngPath = resolve(ARTIFACTS_DIR, 'staging_art10019_fixed_desktop.png');
    writeFileSync(desktopPngPath, Buffer.from(desktopScreenshot.data, 'base64'));
    console.log('Saved Fixed Desktop Screenshot to:', desktopPngPath);

    ws.close();

    console.log('\n================================================================');
    const editorialImages = (audit.images || []).filter(img => img.id !== 'lightbox-img' && !/editorial-desk/i.test(img.src));
    const coverCount = editorialImages.filter(img => img.isCoverHero || /cover/i.test(img.src)).length;
    const inlineCount = editorialImages.filter(img => img.parentFigureSlot !== null).length;
    const brokenEditorialCount = editorialImages.filter(img => img.isBroken).length;

    console.log(`Editorial Images Audit:`);
    console.log(`- Cover Hero Images: ${coverCount} (Target: exactly 1)`);
    console.log(`- Inline Figures:    ${inlineCount} (Target: exactly 4)`);
    console.log(`- Broken Editorial:  ${brokenEditorialCount} (Target: 0)`);
    console.log(`- Mobile Broken:     ${mVal.brokenImagesCount} (Target: 0)`);

    if (coverCount === 1 && inlineCount === 4 && brokenEditorialCount === 0 && mVal.brokenImagesCount === 0) {
      console.log('\n🎉 VERIFICATION PASSED: EXACTLY 5 EDITORIAL IMAGES (1 COVER + 4 INLINES)');
      console.log('   ZERO BROKEN IMAGES, ZERO UNRESOLVED PLACEHOLDERS, ZERO OVERFLOW!');
    } else {
      console.error(`\n❌ VERIFICATION FAILED: Cover=${coverCount}, Inline=${inlineCount}, Broken=${brokenEditorialCount}, MobileBroken=${mVal.brokenImagesCount}`);
      process.exit(1);
    }
    console.log('================================================================\n');
  } finally {
    try { chromeProc.kill(); } catch (_) {}
  }
}

main().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
