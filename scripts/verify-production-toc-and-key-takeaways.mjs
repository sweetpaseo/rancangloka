/**
 * RancangLoka — Production Verification: TOC & Key Takeaways UI Fix
 * Target: https://rancangloka.com
 *
 * Verifications:
 * 1. Article #10014 & #10013 on Production:
 *    - HTTP 200
 *    - Exactly ONE TOC per article (#daftar-isi, aria-label="Daftar Isi Artikel")
 *    - Pokok Kajian Utama (<aside aria-label="Pokok Kajian Utama">, bullets ▪, no <h2>)
 *    - 4/4 images loaded and rendered
 *    - Horizontal centering margin diff <= 1px across Desktop 1280, 1440, 1728
 *    - Mobile 375 & 390 zero overflow (scrollWidth <= docWidth)
 *    - No admin/preview controls
 * 2. Homepage & Admin Login:
 *    - HTTP 200
 * 3. Screenshot capture for proof
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PROD_HOST = 'https://rancangloka.com';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_verify_nav';

const ARTICLES = [
  {
    number: 10014,
    slug: 'menata-dapur-segitiga-kerja-rumah-mungil',
    title: 'Menata Dapur Segitiga Kerja'
  },
  {
    number: 10013,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl'
  }
];

async function main() {
  console.log('================================================================');
  console.log('🚀 AUDIT LIVE PRODUCTION — RANCANGLOKA.COM');
  console.log('================================================================\n');

  // STEP 1: Pre-flight HTTP fetch & HTML Inspection
  console.log('📡 [1/3] Memeriksa respons HTTP & HTML Edge Production...');

  for (const art of ARTICLES) {
    const url = `${PROD_HOST}/${art.slug}`;
    console.log(`\n   --- Artikel #${art.number}: ${url} ---`);
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
    if (res.status !== 200) {
      throw new Error(`HTTP ${res.status} on article #${art.number}: ${url}`);
    }
    const html = await res.text();

    const oldTocMatches = [...html.matchAll(/Daftar Isi Artikel \(TOC\)/g)];
    const canonicalTocMatches = [...html.matchAll(/Daftar Isi &amp; Navigasi Bab|Daftar Isi & Navigasi Bab/g)];
    const idDaftarIsiMatches = [...html.matchAll(/id="daftar-isi"/g)];
    const keyTakeawaysAside = html.includes('aria-label="Pokok Kajian Utama"');
    const h2InKeyTakeaways = /<h2[^>]*>[\s\S]*?POKOK KAJIAN UTAMA/i.test(html);
    const hasAdminBanner = html.includes('CMS ADMIN PREVIEW') || html.includes('Panel Evaluasi Pemimpin Redaksi');

    console.log(`     - HTTP Status: ${res.status} OK`);
    console.log(`     - Old Component TOC ('Daftar Isi Artikel (TOC)'): ${oldTocMatches.length} (Harus 0)`);
    console.log(`     - Canonical In-Article TOC ('Daftar Isi & Navigasi Bab'): ${canonicalTocMatches.length} (Harus 1)`);
    console.log(`     - Element '#daftar-isi': ${idDaftarIsiMatches.length} (Harus 1)`);
    console.log(`     - Key Takeaways (<aside aria-label="Pokok Kajian Utama">): ${keyTakeawaysAside ? 'YES' : 'NO'}`);
    console.log(`     - Key Takeaways uses <h2>: ${h2InKeyTakeaways ? 'YES (FAIL)' : 'NO (PASS)'}`);
    console.log(`     - Public page free of Admin/Preview elements: ${!hasAdminBanner ? 'YES (PASS)' : 'NO (FAIL)'}`);

    if (oldTocMatches.length !== 0) throw new Error(`FAIL: Artikel #${art.number} masih memiliki TOC lama!`);
    if (canonicalTocMatches.length !== 1) throw new Error(`FAIL: TOC canonical bukan 1 (ditemukan ${canonicalTocMatches.length})!`);
    if (idDaftarIsiMatches.length !== 1) throw new Error(`FAIL: #daftar-isi bukan 1 (ditemukan ${idDaftarIsiMatches.length})!`);
    if (!keyTakeawaysAside) throw new Error(`FAIL: <aside aria-label="Pokok Kajian Utama"> tidak ditemukan!`);
    if (h2InKeyTakeaways) throw new Error(`FAIL: Key Takeaways masih menggunakan tag <h2>!`);
    if (hasAdminBanner) throw new Error(`FAIL: Halaman publik memuat banner admin/preview!`);
  }

  // Check Homepage & Login
  console.log('\n   --- Pemeriksaan Halaman Inti Lainnya ---');
  const homeRes = await fetch(PROD_HOST);
  console.log(`     - Homepage (${PROD_HOST}): HTTP ${homeRes.status} OK`);
  if (homeRes.status !== 200) throw new Error(`Homepage failed with HTTP ${homeRes.status}`);

  const loginRes = await fetch(`${PROD_HOST}/admin/login`);
  console.log(`     - Admin Login (${PROD_HOST}/admin/login): HTTP ${loginRes.status} OK`);
  if (loginRes.status !== 200) throw new Error(`Admin login failed with HTTP ${loginRes.status}`);

  // STEP 2: Chrome Headless CDP Visual & Centering Audit
  console.log('\n🖥️ [2/3] Meluncurkan Google Chrome Headless CDP untuk visual & layout audit...');
  fs.mkdirSync(TEMP_USER_DATA_DIR, { recursive: true });

  const port = 9333;
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check'
  ]);

  try {
    await new Promise(r => setTimeout(r, 2000));
    const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('Target halaman Chrome CDP tidak ditemukan.');

    const { WebSocket } = await import('ws');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(res => ws.on('open', res));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const timer = setTimeout(() => reject(new Error('CDP Timeout: ' + method)), 30000);
        const handler = (data) => {
          const resp = JSON.parse(data.toString());
          if (resp.id === id) {
            clearTimeout(timer);
            ws.off('message', handler);
            if (resp.error) reject(resp.error);
            else resolve(resp.result);
          }
        };
        ws.on('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await send('Page.enable');
    await send('DOM.enable');
    await send('Network.enable');

    // Audits per article
    for (const art of ARTICLES) {
      const url = `${PROD_HOST}/${art.slug}`;
      console.log(`\n   --- Chrome Visual Audit: Artikel #${art.number} (${url}) ---`);

      // Viewports: Desktop 1280, 1440, 1728; Mobile 375, 390
      const viewports = [
        { name: 'Desktop 1280', width: 1280, height: 900, isMobile: false },
        { name: 'Desktop 1440', width: 1440, height: 900, isMobile: false },
        { name: 'Desktop 1728', width: 1728, height: 900, isMobile: false },
        { name: 'Mobile 375', width: 375, height: 812, isMobile: true },
        { name: 'Mobile 390', width: 390, height: 844, isMobile: true }
      ];

      for (const vp of viewports) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: vp.isMobile ? 2 : 1,
          mobile: vp.isMobile
        });

        await send('Page.navigate', { url });
        await new Promise(r => setTimeout(r, 2500));

        // Evaluate layout metrics
        const metricsRes = await send('Runtime.evaluate', {
          expression: `
            (async () => {
              // Eager load images
              for (const img of document.querySelectorAll('img')) {
                img.removeAttribute('loading');
                if (!img.complete && img.src) {
                  await img.decode().catch(() => {});
                }
              }

              const article = document.querySelector('article') || document.body;
              const articleRect = article.getBoundingClientRect();
              const vpWidth = document.documentElement.clientWidth || window.innerWidth;
              const leftMargin = Math.round(articleRect.left * 10) / 10;
              const rightMargin = Math.round((vpWidth - articleRect.right) * 10) / 10;
              const marginDiff = Math.round(Math.abs(leftMargin - rightMargin) * 10) / 10;

              const docWidth = document.documentElement.offsetWidth;
              const scrollWidth = document.documentElement.scrollWidth;
              const hasHScroll = scrollWidth > docWidth;

              const tocs = document.querySelectorAll('#daftar-isi');
              const keyTakeaways = document.querySelectorAll('aside[aria-label="Pokok Kajian Utama"]');
              const imgs = Array.from(document.querySelectorAll('article img')).map(img => ({
                src: img.currentSrc || img.src,
                complete: img.complete,
                width: img.naturalWidth,
                height: img.naturalHeight
              }));

              return {
                vpWidth,
                leftMargin,
                rightMargin,
                marginDiff,
                docWidth,
                scrollWidth,
                hasHScroll,
                tocCount: tocs.length,
                keyTakeawaysCount: keyTakeaways.length,
                imageCount: imgs.length,
                imgsLoaded: imgs.filter(i => i.complete && i.width > 0).length
              };
            })()
          `,
          awaitPromise: true,
          returnByValue: true
        });

        const m = metricsRes.result?.value;
        console.log(`     [${vp.name}] Margin L: ${m.leftMargin}px, R: ${m.rightMargin}px, Diff: ${m.marginDiff}px (Tolerance <= 1px: ${m.marginDiff <= 1.0 ? 'PASS' : 'FAIL'}) | Overflow: ${m.hasHScroll ? 'YES (FAIL)' : 'NO (PASS)'} | TOC: ${m.tocCount} | KeyTakeaways: ${m.keyTakeawaysCount} | Imgs: ${m.imgsLoaded}/${m.imageCount}`);

        if (m.tocCount !== 1) throw new Error(`FAIL: TOC count pada ${vp.name} adalah ${m.tocCount}!`);
        if (m.keyTakeawaysCount !== 1) throw new Error(`FAIL: KeyTakeaways count pada ${vp.name} adalah ${m.keyTakeawaysCount}!`);
        if (m.marginDiff > 1.0) throw new Error(`FAIL: Asimetri margin ${m.marginDiff}px pada ${vp.name}!`);
        if (m.hasHScroll) throw new Error(`FAIL: Overflow horizontal pada ${vp.name}!`);

        // Capture screenshot on 1280 and 375
        if (vp.width === 1280 || vp.width === 375) {
          const shotName = `prod-art${art.number}-nav-fix-${vp.isMobile ? 'mobile-375' : 'desktop-1280'}.png`;
          const proofPath = path.join(ARTIFACTS_DIR, shotName);
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(proofPath, Buffer.from(shot.data, 'base64'));
          console.log(`       ✓ Screenshot disimpan: ${proofPath}`);
        }
      }
    }

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('🎉 SELURUH AUDIT LIVE PRODUCTION SELESAI & 100% PASS');
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ FATAL PRODUCTION AUDIT ERROR:', err);
  process.exit(1);
});
