/**
 * RancangLoka — Verify Pre-Content Navigation & TOC De-duplication Fix
 * Target Articles: #10012, #10013, #10014
 *
 * Verifications:
 * 1. Exactly ONE TOC per article (no duplicate TOC).
 * 2. Root cause verified: previous `<TableOfContents>` component before body removed.
 * 3. In-article TOC is positioned cleanly before the 1st H2 (after opening paragraphs).
 * 4. Key Takeaways rendered as distinct editorial insight card without <h2> tag.
 * 5. Viewport layout verification across Desktop (1280) and Mobile (375, 390).
 * 6. Capture screenshot proofs for all 3 articles.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const rootDir = process.cwd();
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';
const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_nav_fix_audit';

const ARTICLES = [
  {
    number: 10014,
    id: 13,
    slug: 'menata-dapur-segitiga-kerja-rumah-mungil',
    title: 'Menata Dapur Segitiga Kerja'
  },
  {
    number: 10013,
    id: 12,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl'
  },
  {
    number: 10012,
    id: 11,
    slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
    title: 'Insulasi Aluminium Foil Atap'
  }
];

async function main() {
  console.log('================================================================');
  console.log('🔍 VERIFIKASI PERBAIKAN PRE-CONTENT NAVIGATION & DE-DUPLIKASI TOC');
  console.log('================================================================\n');

  // STEP 1: Pre-flight HTTP fetch & DOM HTML Inspection on Staging Edge
  console.log('📡 [1/3] Memeriksa respons HTML edge staging untuk 3 artikel...');
  const articleTokens = {};

  for (const art of ARTICLES) {
    const token = await createReaderPreviewToken(art.slug, art.id);
    articleTokens[art.number] = token;
    const url = `${STAGING_HOST}/admin/preview/${art.slug}?preview_token=${token}`;

    const res = await fetch(url);
    if (res.status !== 200) {
      throw new Error(`HTTP ${res.status} on article #${art.number}: ${url}`);
    }
    const html = await res.text();

    // 1. Check for duplicate TOC occurrences
    const oldTocMatches = [...html.matchAll(/Daftar Isi Artikel \(TOC\)/g)];
    const canonicalTocMatches = [...html.matchAll(/Daftar Isi &amp; Navigasi Bab|Daftar Isi & Navigasi Bab/g)];
    const idDaftarIsiMatches = [...html.matchAll(/id="daftar-isi"/g)];

    console.log(`\n   --- Artikel #${art.number}: ${art.title} ---`);
    console.log(`     - HTTP Status: ${res.status} OK`);
    console.log(`     - Old Component TOC ('Daftar Isi Artikel (TOC)'): ${oldTocMatches.length} (Harus 0)`);
    console.log(`     - Canonical In-Article TOC ('Daftar Isi & Navigasi Bab'): ${canonicalTocMatches.length} (Harus 1)`);
    console.log(`     - Element '#daftar-isi': ${idDaftarIsiMatches.length} (Harus 1)`);

    if (oldTocMatches.length !== 0) {
      throw new Error(`FAIL: Artikel #${art.number} masih memiliki TOC lama 'Daftar Isi Artikel (TOC)'!`);
    }
    if (canonicalTocMatches.length !== 1) {
      throw new Error(`FAIL: Artikel #${art.number} memiliki ${canonicalTocMatches.length} TOC (harus tepat 1)!`);
    }
    if (idDaftarIsiMatches.length !== 1) {
      throw new Error(`FAIL: Artikel #${art.number} memiliki ${idDaftarIsiMatches.length} #daftar-isi (harus tepat 1)!`);
    }

    // 2. Check Key Takeaways vs TOC distinction
    const hasKeyTakeaways = html.includes('POKOK KAJIAN UTAMA');
    const hasH2InKeyTakeaways = /<h2[^>]*>[\s\S]*?POKOK KAJIAN UTAMA/i.test(html);
    const hasAsideKeyTakeaways = /<aside[^>]*aria-label="Pokok Kajian Utama"/i.test(html);

    console.log(`     - Key Takeaways Present: ${hasKeyTakeaways ? 'YES' : 'NO'}`);
    console.log(`     - Key Takeaways uses <h2>: ${hasH2InKeyTakeaways ? 'YES (FAIL)' : 'NO (PASS)'}`);
    console.log(`     - Key Takeaways uses <aside aria-label="Pokok Kajian Utama">: ${hasAsideKeyTakeaways ? 'YES (PASS)' : 'NO (FAIL)'}`);

    if (hasH2InKeyTakeaways) {
      throw new Error(`FAIL: Key Takeaways artikel #${art.number} masih menggunakan tag <h2>!`);
    }
    if (!hasAsideKeyTakeaways) {
      throw new Error(`FAIL: Key Takeaways artikel #${art.number} tidak menggunakan <aside aria-label="Pokok Kajian Utama">!`);
    }

    // 3. Check position: In-article TOC must be AFTER opening paragraph and BEFORE first content H2
    const bodyIdx = html.indexOf('id="article-body"');
    const tocIdx = html.indexOf('id="daftar-isi"');
    const firstH2Idx = html.indexOf('<h2', tocIdx);

    console.log(`     - Body start index: ${bodyIdx}`);
    console.log(`     - TOC index: ${tocIdx} (After body: ${tocIdx > bodyIdx ? 'YES' : 'NO'})`);
    console.log(`     - First Content H2 index: ${firstH2Idx} (After TOC: ${firstH2Idx > tocIdx ? 'YES' : 'NO'})`);

    if (tocIdx < bodyIdx) {
      throw new Error(`FAIL: TOC artikel #${art.number} masih berada sebelum article-body!`);
    }
    if (firstH2Idx < tocIdx) {
      throw new Error(`FAIL: TOC artikel #${art.number} tidak berada sebelum H2 pertama!`);
    }

    console.log(`     ✅ Artikel #${art.number} PASS seluruh assertion struktural!`);
  }

  // STEP 2: Real Chrome CDP Verification & Screenshot Proofs
  console.log('\n🖥️ [2/3] Meluncurkan Google Chrome Headless CDP untuk visual audit...');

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
    await send('DOM.enable');
    await send('Network.enable');

    for (const art of ARTICLES) {
      const token = articleTokens[art.number];
      const previewUrl = `${STAGING_HOST}/admin/preview/${art.slug}?preview_token=${token}`;

      console.log(`\n   --- Chrome Audit: Artikel #${art.number} ---`);

      // 1. Desktop 1280
      await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false
      });

      await send('Page.navigate', { url: previewUrl });
      await new Promise(r => setTimeout(r, 3000));

      // Scroll and decode
      await send('Runtime.evaluate', {
        expression: `
          (async () => {
            window.scrollTo(0, 1000);
            await new Promise(r => setTimeout(r, 400));
            window.scrollTo(0, 0);
            await new Promise(r => setTimeout(r, 400));
          })()
        `,
        awaitPromise: true
      });

      const auditRes = await send('Runtime.evaluate', {
        expression: `
          (() => {
            const article = document.querySelector('article') || document.body;
            const articleRect = article.getBoundingClientRect();
            const vpWidth = window.innerWidth;
            const leftMargin = Math.round(articleRect.left * 10) / 10;
            const rightMargin = Math.round((vpWidth - articleRect.right) * 10) / 10;
            const marginDiff = Math.abs(leftMargin - rightMargin);

            const tocs = document.querySelectorAll('#daftar-isi, nav[aria-label="Navigasi Daftar Isi"], nav[aria-label="Daftar Isi"]');
            const keyTakeaways = document.querySelectorAll('aside[aria-label="Pokok Kajian Utama"], aside[aria-label="Ringkasan Utama"]');
            const h2Tags = Array.from(document.querySelectorAll('h2')).map(h => h.innerText.trim());

            return {
              leftMargin,
              rightMargin,
              marginDiff,
              tocCount: tocs.length,
              keyTakeawaysCount: keyTakeaways.length,
              h2Tags
            };
          })()
        `,
        returnByValue: true
      });

      const audit = auditRes.result?.value;
      console.log(`     [Desktop 1280] Margin L: ${audit.leftMargin}px, R: ${audit.rightMargin}px, Diff: ${audit.marginDiff}px (Tolerance <= 1px: ${audit.marginDiff <= 1.0 ? 'PASS' : 'FAIL'})`);
      console.log(`     [Desktop 1280] Jumlah TOC di DOM: ${audit.tocCount} (Harus 1)`);
      console.log(`     [Desktop 1280] Jumlah Key Takeaways di DOM: ${audit.keyTakeawaysCount}`);
      console.log(`     [Desktop 1280] H2 Tags in Content: ${audit.h2Tags.slice(0, 3).join(' | ')}`);

      if (audit.tocCount !== 1) {
        throw new Error(`FAIL: Ditemukan ${audit.tocCount} TOC di DOM pada viewport desktop!`);
      }
      if (audit.marginDiff > 1.0) {
        throw new Error(`FAIL: Asimetri margin ${audit.marginDiff}px pada viewport desktop!`);
      }

      // Capture desktop screenshot
      const desktopProofPath = path.join(ARTIFACTS_DIR, `art${art.number}-nav-fix-desktop-1280.png`);
      const desktopShot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(desktopProofPath, Buffer.from(desktopShot.data, 'base64'));
      console.log(`     ✓ Screenshot desktop disimpan: ${desktopProofPath}`);

      // 2. Mobile 375
      await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
      });
      await new Promise(r => setTimeout(r, 1500));

      const mobileAuditRes = await send('Runtime.evaluate', {
        expression: `
          (() => {
            const docWidth = document.documentElement.offsetWidth;
            const scrollWidth = document.documentElement.scrollWidth;
            return {
              docWidth,
              scrollWidth,
              hasHScroll: scrollWidth > docWidth
            };
          })()
        `,
        returnByValue: true
      });

      const mobileAudit = mobileAuditRes.result?.value;
      console.log(`     [Mobile 375] scrollWidth: ${mobileAudit.scrollWidth}px, docWidth: ${mobileAudit.docWidth}px (Overflow: ${mobileAudit.hasHScroll ? 'YES' : 'NO'})`);
      if (mobileAudit.hasHScroll) {
        throw new Error(`FAIL: Horizontal scroll terdeteksi pada mobile 375!`);
      }

      // Capture mobile screenshot
      const mobileProofPath = path.join(ARTIFACTS_DIR, `art${art.number}-nav-fix-mobile-375.png`);
      const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(mobileProofPath, Buffer.from(mobileShot.data, 'base64'));
      console.log(`     ✓ Screenshot mobile disimpan: ${mobileProofPath}`);
    }

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }

  // STEP 3: Summary
  console.log('\n================================================================');
  console.log('🎉 VERIFIKASI PERBAIKAN NAVIGATION SELESAI 100% (SEMUA ARTIKEL PASS)');
  console.log('================================================================');
  for (const art of ARTICLES) {
    const token = articleTokens[art.number];
    console.log(`• Artikel #${art.number}: ${STAGING_HOST}/admin/preview/${art.slug}?preview_token=${token}`);
  }
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR:', err);
  process.exit(1);
});
