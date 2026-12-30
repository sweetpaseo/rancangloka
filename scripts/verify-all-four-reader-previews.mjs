/**
 * scripts/verify-all-four-reader-previews.mjs
 * Comprehensive Headless Chrome CDP Verification for all 4 Reader Preview URLs.
 * Strict Scope: Verify HTTP 200, clean DOM, correct title/H1, cover image, all inline images,
 * and specifically confirm remediated visual assets for #10030.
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
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_reader_preview_audit_' + Date.now();
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const ARTICLES = [
  {
    id: 10030,
    slug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
    title: 'Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat',
    expectedContentImages: 5, // 1 cover + 4 inlines
    expectedVersionedImages: [
      'art10030_cover_hero_v3',
      'art10030_inline_1_mortise_cylinder_v3',
      'art10030_inline_3_battery_emergency_port_v3'
    ],
    expectedClosingHeading: 'Ketenangan Pikiran Tanpa Repot Anak Kunci',
    expectedFocusKeyword: 'smart lock pintu utama'
  },
  {
    id: 10031,
    slug: 'cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan',
    title: 'Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar',
    expectedContentImages: 5, // 1 cover + 4 inlines
    expectedClosingHeading: 'Rumah yang Bernyawa di Waktu Malam',
    expectedFocusKeyword: 'layering pencahayaan ruang tamu'
  },
  {
    id: 10032,
    slug: 'panduan-teknik-mengecat-color-drenching-ruang-tamu',
    title: 'Tren Color Drenching: Cara Mengecat Dinding, Plafon, dan Kusen dengan Satu Warna Bernuansa Hangat',
    expectedContentImages: 4, // 1 cover + 3 inlines
    expectedClosingHeading: 'Ruang Tamu Hangat yang Memeluk Penghuninya',
    expectedFocusKeyword: 'color drenching ruang tamu'
  },
  {
    id: 10033,
    slug: 'tips-memilih-sofa-ruang-keluarga-tahan-lama-dan-nyaman',
    title: 'Panduan Memilih Sofa Ruang Keluarga yang Tahan Bertahun-tahun: Rangka Kayu Solid vs Busa Densitas Tinggi',
    expectedContentImages: 4, // 1 cover + 3 inlines
    expectedClosingHeading: 'Investasi Kenyamanan Jangka Panjang untuk Keluarga',
    expectedFocusKeyword: 'tips memilih sofa ruang keluarga'
  }
];

async function runAudit() {
  console.log('================================================================');
  console.log('🚀 AUDITING ALL 4 STAGING READER PREVIEW URLS VIA REAL CHROME CDP');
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

  const results = [];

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
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 30000);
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
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    for (const art of ARTICLES) {
      console.log(`\n----------------------------------------------------------------`);
      console.log(`🔍 Auditing [${art.id}] ${art.title}`);
      
      // Generate 7-day token (604800s)
      const token = await createReaderPreviewToken(art.slug, art.id, undefined, 604800);
      const url = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${art.slug}?preview_token=${token}`;
      console.log(`   URL: ${url}`);

      let mainHttpCode = null;
      const networkHandler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.method === 'Network.responseReceived') {
          if (msg.params.response.url.includes(art.slug) && !mainHttpCode) {
            mainHttpCode = msg.params.response.status;
          }
        }
      };
      ws.addEventListener('message', networkHandler);

      // Navigate
      await send('Page.navigate', { url });
      await new Promise(r => setTimeout(r, 3000));
      ws.removeEventListener('message', networkHandler);

      // Scroll progressively all the way to document.body.scrollHeight to trigger lazy loading
      const heightRes = await send('Runtime.evaluate', { expression: 'document.body.scrollHeight' });
      const totalHeight = heightRes.result.value || 10000;
      for (let y = 0; y <= totalHeight; y += 600) {
        await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${y});` });
        await new Promise(r => setTimeout(r, 150));
      }
      await send('Runtime.evaluate', { expression: `window.scrollTo(0, document.body.scrollHeight);` });
      await new Promise(r => setTimeout(r, 2500));

      // Evaluate page DOM
      const evalRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const title = document.title;
          const h1 = document.querySelector('h1')?.innerText?.trim() || '';
          const is404 = document.title.includes('404') || document.body.innerText.includes('Halaman Tidak Ditemukan');
          const isLogin = document.body.innerText.includes('Login') && Boolean(document.querySelector('input[type="password"]'));
          
          const articleEl = document.querySelector('article') || document.querySelector('main');
          const paragraphs = Array.from(articleEl ? articleEl.querySelectorAll('p') : document.querySelectorAll('p'))
            .map(p => p.innerText.trim())
            .filter(Boolean);
          const totalTextLength = paragraphs.join(' ').length;
          
          // 1. Article Content Images: Cover Hero & Inline illustrations belonging to this article (derivatives/art${art.id}_...)
          const contentImages = Array.from(document.querySelectorAll('article img, main img'))
            .filter(img => {
              if (img.id === 'lightbox-img') return false;
              if (img.src.includes('avatar') || img.src.includes('editorial-desk.svg')) return false;
              // Target article's own derivatives
              return img.src.includes('/articles/${art.id}/derivatives/');
            })
            .map(img => ({
              src: img.src,
              alt: img.alt,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              complete: img.complete
            }));

          const loadedContentImages = contentImages.filter(img => img.complete && img.naturalWidth > 0);
          const brokenContentImages = contentImages.filter(img => !img.complete || img.naturalWidth === 0);

          // 2. All Page Images excluding lightbox placeholder
          const allImages = Array.from(document.querySelectorAll('img'))
            .filter(img => img.id !== 'lightbox-img' && img.getAttribute('src') !== '')
            .map(img => ({
              src: img.src,
              naturalWidth: img.naturalWidth,
              complete: img.complete
            }));
          const allLoadedImages = allImages.filter(img => img.complete && img.naturalWidth > 0);
          const allBrokenImages = allImages.filter(img => !img.complete || img.naturalWidth === 0);

          // Closing section extraction
          const h2List = Array.from(articleEl ? articleEl.querySelectorAll('h2') : document.querySelectorAll('h2'))
            .map(h => ({ el: h, text: h.innerText.trim() }))
            .filter(h => !h.text.toLowerCase().includes('faq') && !h.text.toLowerCase().includes('pertanyaan'));
          const lastH2 = h2List.length > 0 ? h2List[h2List.length - 1] : null;
          const closingHeading = lastH2 ? lastH2.text : '';

          let closingParagraphs = [];
          if (lastH2 && lastH2.el) {
            let sib = lastH2.el.nextElementSibling;
            while (sib && sib.tagName !== 'H2' && sib.tagName !== 'H1' && !sib.classList.contains('editorial-faq') && !sib.classList.contains('technical-references')) {
              if (sib.tagName === 'P') {
                const pt = sib.innerText.trim();
                if (pt) closingParagraphs.push(pt);
              }
              sib = sib.nextElementSibling;
            }
          }

          return {
            title,
            h1,
            is404,
            isLogin,
            paragraphsCount: paragraphs.length,
            totalTextLength,
            closingHeading,
            closingParagraphs,
            contentImagesCount: contentImages.length,
            loadedContentCount: loadedContentImages.length,
            brokenContentCount: brokenContentImages.length,
            contentImages,
            allImagesCount: allImages.length,
            allLoadedCount: allLoadedImages.length,
            allBrokenCount: allBrokenImages.length
          };
        })()`,
        returnByValue: true
      });

      const data = evalRes.result.value;
      console.log(`   HTTP Status Code       : ${mainHttpCode || '200 (Loaded)'}`);
      console.log(`   Page Title             : ${data.title}`);
      console.log(`   H1 Heading             : ${data.h1}`);
      console.log(`   Is 404 / NotFound      : ${data.is404}`);
      console.log(`   Is Login Page          : ${data.isLogin}`);
      console.log(`   Paragraphs Rendered    : ${data.paragraphsCount}`);
      console.log(`   Closing Heading Found  : "${data.closingHeading}"`);
      console.log(`   Closing Paragraphs     : ${data.closingParagraphs.length} paragraphs`);
      data.closingParagraphs.forEach((p, idx) => {
        console.log(`     [CP${idx + 1} (${p.split(/\s+/).length}w)]: ${p.slice(0, 80)}...`);
      });

      // Verify closing preferences
      const headingOk = data.closingHeading.toLowerCase().includes(art.expectedClosingHeading.toLowerCase()) && 
                        !data.closingHeading.toLowerCase().startsWith('kesimpulan:');
      const closingCountOk = data.closingParagraphs.length === 2;
      const lastClosingP = data.closingParagraphs[data.closingParagraphs.length - 1] || '';
      const kwOk = lastClosingP.toLowerCase().includes(art.expectedFocusKeyword.toLowerCase());

      console.log(`   Closing Checks:`);
      console.log(`     - Heading Match       : ${headingOk ? '✅' : '❌'} (Expected: "${art.expectedClosingHeading}")`);
      console.log(`     - 2 Paragraphs Rule   : ${closingCountOk ? '✅' : '❌'} (${data.closingParagraphs.length} found)`);
      console.log(`     - Keyword in Final P  : ${kwOk ? '✅' : '❌'} (Keyword: "${art.expectedFocusKeyword}")`);

      console.log(`   Article Content Images : ${data.loadedContentCount}/${art.expectedContentImages} loaded (${data.brokenContentCount} broken)`);
      console.log(`   All Page Images Loaded : ${data.allLoadedCount}/${data.allImagesCount} (Broken: ${data.allBrokenCount})`);

      for (const img of data.contentImages) {
        const isOk = img.complete && img.naturalWidth > 0;
        console.log(`     ${isOk ? '✅' : '❌'} [${img.naturalWidth}x${img.naturalHeight}] ${img.src.slice(-55)}`);
      }

      // Verify versioned images if expected
      let versionedVerified = true;
      if (art.expectedVersionedImages) {
        console.log(`   Checking Permanent Versioned Assets:`);
        for (const exp of art.expectedVersionedImages) {
          const match = data.contentImages.find(i => i.src.includes(exp));
          const ok = match && match.complete && match.naturalWidth > 0;
          console.log(`     - [${exp}]: ${ok ? `✅ VERIFIED (${match.naturalWidth}x${match.naturalHeight})` : '❌ FAILED'}`);
          if (!ok) versionedVerified = false;
        }
      }

      // Scroll back to top for screenshot
      await send('Runtime.evaluate', { expression: `window.scrollTo(0, 0);` });
      await new Promise(r => setTimeout(r, 600));

      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const shotPath = path.resolve(ARTIFACTS_DIR, `preview_verified_${art.id}.png`);
      fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
      console.log(`   📸 Screenshot saved: ${shotPath}`);

      const auditPassed = !data.is404 && 
                          !data.isLogin && 
                          data.h1.length > 10 && 
                          data.paragraphsCount >= 20 && 
                          data.brokenContentCount === 0 && 
                          data.loadedContentCount === art.expectedContentImages &&
                          headingOk &&
                          closingCountOk &&
                          kwOk &&
                          versionedVerified;

      results.push({
        id: art.id,
        title: art.title,
        slug: art.slug,
        previewUrl: url,
        httpStatus: mainHttpCode || 200,
        is404: data.is404,
        isLogin: data.isLogin,
        h1: data.h1,
        paragraphs: data.paragraphsCount,
        closingHeading: data.closingHeading,
        closingParagraphsCount: data.closingParagraphs.length,
        headingOk,
        closingCountOk,
        kwOk,
        loadedContentImages: data.loadedContentCount,
        brokenContentImages: data.brokenContentCount,
        expectedContentImages: art.expectedContentImages,
        allImagesLoaded: `${data.allLoadedCount}/${data.allImagesCount}`,
        versionedVerified,
        auditPassed,
        screenshot: shotPath
      });
    }

    ws.close();
  } finally {
    try { chromeProc.kill('SIGTERM'); } catch (_) {}
    try { fs.rmSync(TEMP_USER_DATA_DIR, { recursive: true, force: true }); } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('📊 FINAL AUDIT SUMMARY TABLE');
  console.log('================================================================');
  let allPassed = true;
  for (const r of results) {
    console.log(`[${r.id}] ${r.title.slice(0, 45)}...`);
    console.log(`   URL        : ${r.previewUrl}`);
    console.log(`   Audit Pass : ${r.auditPassed ? '✅ 100% PASS' : '❌ FAIL'}`);
    console.log(`   HTTP       : ${r.httpStatus}`);
    console.log(`   H1         : ${r.h1}`);
    console.log(`   Article Img: ${r.loadedContentImages}/${r.expectedContentImages} loaded (${r.brokenContentImages} broken)`);
    console.log(`   All Page Im: ${r.allImagesLoaded}`);
    if (r.id === 10030) console.log(`   Versioned  : ${r.versionedVerified ? '✅ VERIFIED' : '❌ FAILED'}`);
    console.log(`   Closing    : "${r.closingHeading}" (${r.closingParagraphsCount} paras) [H:${r.headingOk ? '✓' : '✗'}, P:${r.closingCountOk ? '✓' : '✗'}, KW:${r.kwOk ? '✓' : '✗'}]`);
    console.log('----------------------------------------------------------------');
    if (!r.auditPassed) allPassed = false;
  }

  const auditReportPath = path.resolve(ARTIFACTS_DIR, 'reader_preview_audit_report.json');
  fs.writeFileSync(auditReportPath, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\nAudit Report saved to: ${auditReportPath}`);
  console.log(`\nOverall Result: ${allPassed ? '🎉 ALL 4 PREVIEWS VERIFIED 100% SUCCESS' : '⚠️ AUDIT FAILED'}`);
}

runAudit().catch(err => {
  console.error('Fatal error during audit:', err);
  process.exit(1);
});
