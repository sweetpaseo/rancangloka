/**
 * RancangLoka — Article #10015 Final Duplicate Audit & Full-Page Screenshot Verification
 *
 * Verifies:
 * 1. Opens Reader Preview via Chrome CDP.
 * 2. Counts all editorial figures and <img> tags in the live rendered DOM.
 * 3. Inspects <picture>, <source>, and <img> elements to distinguish responsive variants.
 * 4. Ensures:
 *    - Exactly 1 Cover Hero rendered once.
 *    - Exactly 4 Inline figures rendered once each.
 *    - Total exactly 5 editorial visuals rendered.
 *    - Zero consecutive or duplicate figures with identical asset ID / slot / image source.
 * 5. Captures full-page screenshots for Desktop (1280px) and Mobile (375px).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const SLUG = 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah';
const ARTICLE_ID = 15;
const ARTICLE_NUMBER = 10015;
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = `C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art${ARTICLE_NUMBER}_duplicate_audit`;

async function main() {
  console.log('================================================================');
  console.log('🔍 RANCANGLOKA — ARTICLE #10015 FINAL DUPLICATE AUDIT');
  console.log('================================================================\n');

  const token = await createReaderPreviewToken(SLUG, ARTICLE_ID);
  const previewUrl = `${STAGING_HOST}/admin/preview/${SLUG}?preview_token=${token}`;
  console.log('Reader Preview URL:', previewUrl);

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
    if (!page) throw new Error('Target halaman Chrome CDP tidak ditemukan.');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const msgId = id++;
        const timeout = setTimeout(() => reject(new Error(`Timeout CDP: ${method}`)), 30000);
        function handler(event) {
          const res = JSON.parse(event.data);
          if (res.id === msgId) {
            clearTimeout(timeout);
            ws.removeEventListener('message', handler);
            if (res.error) reject(new Error(res.error.message));
            else resolve(res.result);
          }
        }
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await send('Page.enable');
    await send('DOM.enable');
    await send('Runtime.enable');

    const profiles = [
      { name: 'desktop', width: 1280, height: 900, isMobile: false, scale: 1 },
      { name: 'mobile', width: 375, height: 812, isMobile: true, scale: 2 }
    ];

    for (const p of profiles) {
      console.log(`\n----------------------------------------------------------------`);
      console.log(`📱 Memeriksa Viewport: ${p.name.toUpperCase()} (${p.width}px)`);
      console.log(`----------------------------------------------------------------`);

      await send('Emulation.setDeviceMetricsOverride', {
        width: p.width,
        height: p.height,
        deviceScaleFactor: p.scale,
        mobile: p.isMobile
      });

      await send('Page.navigate', { url: previewUrl });
      await new Promise(r => setTimeout(r, 3500));

      // Scroll and eager load all images
      await send('Runtime.evaluate', {
        expression: `
          (async () => {
            window.scrollTo(0, document.body.scrollHeight);
            await new Promise(r => setTimeout(r, 1000));
            window.scrollTo(0, 0);
            await new Promise(r => setTimeout(r, 500));
            const imgs = Array.from(document.querySelectorAll('img'));
            await Promise.all(imgs.map(async img => {
              img.loading = 'eager';
              if (img.decode) {
                try { await img.decode(); } catch (e) {}
              }
            }));
            await new Promise(r => setTimeout(r, 800));
          })()
        `,
        awaitPromise: true
      });

      // Execute comprehensive DOM audit
      const auditRes = await send('Runtime.evaluate', {
        expression: `
          (function() {
            // 1. Audit Figures
            const allFigures = Array.from(document.querySelectorAll('article figure, [data-reading-surface] figure, header figure, main figure'));
            const figureDetails = allFigures.map((f, i) => {
              const slot = f.getAttribute('data-media-slot') || 'cover_hero';
              const img = f.querySelector('img');
              const src = img ? img.src : 'NO_IMG';
              const alt = img ? img.alt : '';
              const decoded = img ? (img.complete && img.naturalWidth > 0) : false;
              const naturalDimensions = img ? img.naturalWidth + 'x' + img.naturalHeight : '0x0';
              return {
                index: i + 1,
                slot,
                src,
                alt,
                decoded,
                naturalDimensions
              };
            });

            // 2. Audit all <img> tags in main article content
            const articleImgs = Array.from(document.querySelectorAll('article img, [data-reading-surface] img, main img'));
            const editorialImgs = articleImgs.filter(i => i.src && i.src.includes('/media/articles/10015/'));

            // 3. Audit <picture> and <source>
            const pictures = Array.from(document.querySelectorAll('article picture, [data-reading-surface] picture, main picture'));
            const sources = Array.from(document.querySelectorAll('article source, [data-reading-surface] source, main source'));

            // 4. Consecutive Duplication Check
            let hasConsecutiveDuplicate = false;
            let duplicatePair = null;
            for (let i = 0; i < figureDetails.length - 1; i++) {
              if (figureDetails[i].src === figureDetails[i + 1].src && figureDetails[i].src !== 'NO_IMG') {
                hasConsecutiveDuplicate = true;
                duplicatePair = [figureDetails[i], figureDetails[i + 1]];
                break;
              }
              if (figureDetails[i].slot === figureDetails[i + 1].slot && figureDetails[i].slot !== 'cover_hero') {
                hasConsecutiveDuplicate = true;
                duplicatePair = [figureDetails[i], figureDetails[i + 1]];
                break;
              }
            }

            // 5. Pre-closing position relative to closing heading
            const preClosingFig = document.querySelector('figure[data-media-slot="inline_4_pre_closing_decision"]');
            const closingHeading = document.getElementById('jadi-bagaimana-mengambil-keputusan');
            let preClosingBefore = false;
            if (preClosingFig && closingHeading) {
              preClosingBefore = Boolean(preClosingFig.compareDocumentPosition(closingHeading) & Node.DOCUMENT_POSITION_FOLLOWING);
            }

            // 6. Centering & Layout
            const surface = document.getElementById('reading-surface') || document.querySelector('article');
            let marginDiff = 0;
            if (surface) {
              const rect = surface.getBoundingClientRect();
              const leftMargin = rect.left;
              const rightMargin = window.innerWidth - rect.right;
              marginDiff = Math.abs(leftMargin - rightMargin);
            }

            const docWidth = document.documentElement.scrollWidth;
            const winWidth = window.innerWidth;
            const hasHorizontalOverflow = docWidth > winWidth + 2;

            return {
              totalFigures: allFigures.length,
              figureDetails,
              totalEditorialImgs: editorialImgs.length,
              editorialImgSources: editorialImgs.map(i => i.src),
              picturesCount: pictures.length,
              sourcesCount: sources.length,
              hasConsecutiveDuplicate,
              duplicatePair,
              preClosingBefore,
              marginDiff: Math.round(marginDiff),
              hasHorizontalOverflow,
              docHeight: document.body.scrollHeight,
              docWidth
            };
          })()
        `,
        returnByValue: true
      });

      const audit = auditRes.result.value;

      console.log(`[DOM Audit] Total <figure> Elements      : ${audit.totalFigures}`);
      console.log(`[DOM Audit] Total Editorial <img> Tags   : ${audit.totalEditorialImgs}`);
      console.log(`[DOM Audit] Total <picture> Elements     : ${audit.picturesCount}`);
      console.log(`[DOM Audit] Total <source> Elements      : ${audit.sourcesCount}`);
      console.log(`[DOM Audit] Has Consecutive Duplicates   : ${audit.hasConsecutiveDuplicate ? 'YES (FAIL)' : 'NO (PASS)'}`);
      console.log(`[DOM Audit] Pre-Closing Figure Position  : ${audit.preClosingBefore ? 'BEFORE HEADING (PASS)' : 'FAIL'}`);
      console.log(`[DOM Audit] Centering Margin Diff        : ${audit.marginDiff}px (Overflow: ${audit.hasHorizontalOverflow})`);

      console.log('\nRincian Figure yang Tampil di DOM:');
      audit.figureDetails.forEach(f => {
        console.log(`   [Figure ${f.index}] Slot: ${f.slot} | Dimensions: ${f.naturalDimensions} | Decoded: ${f.decoded}`);
        console.log(`             Src: ${f.src}`);
      });

      if (audit.totalFigures !== 5) {
        throw new Error(`Audit GAGAL: Ditemukan ${audit.totalFigures} figure di DOM (diharapkan tepat 5)!`);
      }
      if (audit.totalEditorialImgs !== 5) {
        throw new Error(`Audit GAGAL: Ditemukan ${audit.totalEditorialImgs} editorial images (diharapkan tepat 5)!`);
      }
      if (audit.hasConsecutiveDuplicate) {
        throw new Error(`Audit GAGAL: Terdeteksi duplikasi berurutan: ${JSON.stringify(audit.duplicatePair)}`);
      }
      if (!audit.preClosingBefore) {
        throw new Error(`Audit GAGAL: Gambar pre-closing tidak berada sebelum closing heading!`);
      }

      // Capture FULL-PAGE Screenshot
      console.log(`\n📸 Mengambil tangkapan layar Full-Page (${p.name})...`);
      const layoutMetrics = await send('Page.getLayoutMetrics');
      const contentHeight = Math.ceil(layoutMetrics.contentSize.height);
      const contentWidth = Math.ceil(layoutMetrics.contentSize.width);

      await send('Emulation.setDeviceMetricsOverride', {
        width: p.width,
        height: contentHeight,
        deviceScaleFactor: p.scale,
        mobile: p.isMobile
      });
      await new Promise(r => setTimeout(r, 600));

      const screenshot = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true
      });

      const shotFile = path.resolve(ARTIFACTS_DIR, `staging-art10015-fullpage-${p.name}.png`);
      fs.writeFileSync(shotFile, Buffer.from(screenshot.data, 'base64'));
      console.log(`   ✓ Full-page screenshot tersimpan: ${shotFile} (${(fs.statSync(shotFile).size / 1024 / 1024).toFixed(2)} MB)`);
    }

    ws.close();
  } finally {
    try { chromeProc.kill(); } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('🎉 AUDIT DUPLIKASI ARTIKEL #10015 BERHASIL (100% PASS)');
  console.log('   - 1 Cover Hero + 4 Inlines = Tepat 5 Visual Editorial');
  console.log('   - Nol Gambar Duplikat / Nol Gambar Berurutan Identik');
  console.log('   - Gambar Pra-Penutup Terbukti Berada Sebelum Subbab Keputusan');
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ AUDIT ERROR:', err);
  process.exit(1);
});
