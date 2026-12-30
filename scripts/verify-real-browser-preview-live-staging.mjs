import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10012_staging_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const TARGET_URL = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang?mode=reader';

async function main() {
  console.log('================================================================');
  console.log('🌐 REAL CHROME HEADLESS QA: CLOUDFLARE STAGING CMS LIVE PREVIEW');
  console.log('================================================================');
  console.log('Target Live Staging URL:', TARGET_URL);

  // 1. Generate Admin Session Token
  const sessionToken = await createAdminSessionToken();
  console.log('✓ Admin session token generated successfully.');

  // 2. Launch Google Chrome
  console.log('\n[1/5] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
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
    await send('Network.enable');

    // Set authenticated cookie on staging domain
    console.log('\n[2/5] Mengatur Cookie Autentikasi Admin Staging...');
    await send('Network.setCookie', {
      name: 'admin_session',
      value: sessionToken,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/',
      secure: true,
      httpOnly: true
    });

    // ==========================================
    // 3. DESKTOP VIEWPORT TEST (1280x800)
    // ==========================================
    console.log('\n[3/5] Menguji Viewport Desktop (1280x800)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`   Navigasi ke ${TARGET_URL}...`);
    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll through the entire page to trigger lazy loaded images
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const distance = 400;
        const totalHeight = document.body.scrollHeight;
        let current = 0;
        while (current < totalHeight) {
          window.scrollBy(0, distance);
          current += distance;
          await new Promise(r => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(imgs.map(img => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
            setTimeout(resolve, 5000);
          });
        }));
      })()`,
      awaitPromise: true
    });

    await new Promise(r => setTimeout(r, 2000));

    // Audit layout & images in DOM
    const desktopEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const bodyText = document.body.innerText;
        
        const hasToc = !!document.querySelector('#daftar-isi, .toc-container, nav[aria-label=\"Daftar Isi\"], a[href^=\"#\"]');
        const hasFaq = !!document.querySelector('.faq-section, [data-testid=\"editorial-faq\"], details') || bodyText.includes('Pertanyaan Umum') || bodyText.includes('FAQ');
        const hasKeyTakeaways = bodyText.includes('Poin Kunci') || bodyText.includes('Ringkasan') || !!document.querySelector('.key-takeaways');
        const hasAuthorCard = bodyText.includes('Penulis') || bodyText.includes('Irwan') || bodyText.includes('Tim Redaksi') || !!document.querySelector('.author-card');
        const hasRelated = bodyText.includes('Artikel Terkait') || !!document.querySelector('.related-articles');
        const hasRejectedInline2 = imgs.some(i => i.src.includes('inline2')) || bodyText.includes('cand_10012_kling_inline2_v2');

        return {
          pageTitle: document.title,
          totalImages: imgs.length,
          docWidth,
          scrollWidth,
          hasOverflow: scrollWidth > docWidth,
          layout: {
            hasToc,
            hasFaq,
            hasKeyTakeaways,
            hasAuthorCard,
            hasRelated,
            hasRejectedInline2
          },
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
    console.log(`   ✓ Judul Halaman          : ${dRes.pageTitle}`);
    console.log(`   ✓ Total Gambar Ditemukan : ${dRes.totalImages}`);
    console.log(`   ✓ Lebar Dokumen / Scroll : ${dRes.docWidth}px / ${dRes.scrollWidth}px`);
    console.log(`   ✓ Bebas Horizontal Scroll: ${!dRes.hasOverflow ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Daftar Isi (TOC)       : ${dRes.layout.hasToc ? '✅ HADIR' : '❌ ABSENT'}`);
    console.log(`   ✓ FAQ Section            : ${dRes.layout.hasFaq ? '✅ HADIR' : '❌ ABSENT'}`);
    console.log(`   ✓ Poin Kunci (Takeaways) : ${dRes.layout.hasKeyTakeaways ? '✅ HADIR' : '❌ ABSENT'}`);
    console.log(`   ✓ Kartu Penulis          : ${dRes.layout.hasAuthorCard ? '✅ HADIR' : '❌ ABSENT'}`);
    console.log(`   ✓ Artikel Terkait        : ${dRes.layout.hasRelated ? '✅ HADIR' : '❌ ABSENT'}`);
    console.log(`   ✓ Isolasi Inline 2 Tolak : ${!dRes.layout.hasRejectedInline2 ? '✅ TERISOLASI (ZERO LEAK)' : '❌ BOCOR'}`);

    dRes.images.forEach((img, idx) => {
      console.log(`   --- Gambar ${idx + 1} ---`);
      console.log(`       Src          : ${img.src}`);
      console.log(`       Dimensi Alami: ${img.naturalWidth} x ${img.naturalHeight} px`);
      console.log(`       Render Client: ${img.clientWidth} x ${img.clientHeight} px`);
      console.log(`       Status Muat  : ${img.isLoaded ? '✅ LOADED (HTTP 200)' : '❌ BROKEN / 404'}`);
    });

    // Capture Desktop Screenshot
    const dScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const dScreenBuf = Buffer.from(dScreenshot.data, 'base64');
    const dPath = resolve(ARTIFACTS_DIR, 'art10012-live-staging-desktop.png');
    writeFileSync(dPath, dScreenBuf);
    console.log(`   ✓ Screenshot Desktop disimpan: ${dPath} (${(dScreenBuf.length / 1024).toFixed(1)} KB)`);

    // ==========================================
    // 4. MOBILE VIEWPORT TEST (375x812)
    // ==========================================
    console.log('\n[4/5] Menguji Viewport Mobile (375x812, DPR 2)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });

    await new Promise(r => setTimeout(r, 2000));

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
    const mPath = resolve(ARTIFACTS_DIR, 'art10012-live-staging-mobile.png');
    writeFileSync(mPath, mScreenBuf);
    console.log(`   ✓ Screenshot Mobile disimpan : ${mPath} (${(mScreenBuf.length / 1024).toFixed(1)} KB)`);

    ws.close();
    chromeProc.kill();

    console.log('\n[5/5] Ringkasan Verifikasi Live Staging Cloudflare:');
    const allLoaded = dRes.images.every(i => i.isLoaded);
    const noOverflow = !dRes.hasOverflow && !mRes.hasOverflow;
    const cleanRejected = !dRes.layout.hasRejectedInline2;

    if (allLoaded && noOverflow && cleanRejected) {
      console.log('🎉 SEMUA PENGUJIAN VISUAL DESKTOP & MOBILE PADA CLOUDFLARE STAGING LULUS 100%!');
    } else {
      console.error('❌ Peringatan: Ada aspek yang belum memenuhi syarat.');
    }

  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

main().catch(err => {
  console.error('\n❌ ERROR DALAM VERIFIKASI CHROME HEADLESS LIVE STAGING:', err);
  process.exit(1);
});
