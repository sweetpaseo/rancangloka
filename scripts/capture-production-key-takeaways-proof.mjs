/**
 * RancangLoka — Production Key Takeaways & TOC Verification Proof
 * Capture visual screenshots of Article #10014 and #10013 Key Takeaways section
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_proof_key_takeaways';

const ARTICLES = [
  {
    num: 10014,
    slug: 'menata-dapur-segitiga-kerja-rumah-mungil',
    title: 'Menata Dapur Segitiga Kerja'
  },
  {
    num: 10013,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl'
  }
];

async function main() {
  console.log('================================================================');
  console.log('🔍 VERIFIKASI EMPIRIS KEY TAKEAWAYS & TOC — RANCANGLOKA.COM');
  console.log('================================================================\n');

  fs.mkdirSync(TEMP_USER_DATA_DIR, { recursive: true });
  const port = 9444;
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
    if (!page) throw new Error('Target Chrome tidak ditemukan');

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

    for (const art of ARTICLES) {
      const url = `https://rancangloka.com/${art.slug}?_cb=${Date.now()}`;
      console.log(`\n--- Memeriksa #${art.num} (${url}) ---`);

      await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 1200,
        deviceScaleFactor: 1,
        mobile: false
      });

      await send('Page.navigate', { url });
      await new Promise(r => setTimeout(r, 3000));

      // Scroll slightly down to make Key Takeaways and TOC visible
      await send('Runtime.evaluate', {
        expression: `
          (async () => {
            for (const img of document.querySelectorAll('img')) {
              img.removeAttribute('loading');
              if (!img.complete && img.src) await img.decode().catch(() => {});
            }
            const el = document.querySelector('aside[aria-label=\"Pokok Kajian Utama\"], aside[aria-label=\"Ringkasan Utama\"]');
            if (el) {
              el.scrollIntoView({ behavior: 'instant', block: 'center' });
            }
          })()
        `,
        awaitPromise: true
      });
      await new Promise(r => setTimeout(r, 1000));

      const evalRes = await send('Runtime.evaluate', {
        expression: `
          (() => {
            const ktAside = document.querySelector('aside[aria-label=\"Pokok Kajian Utama\"]');
            const softNoteAside = document.querySelector('aside[aria-label=\"Ringkasan Utama\"], .soft-note');
            const bullets = ktAside ? Array.from(ktAside.querySelectorAll('li')).map(li => li.innerText.trim()) : [];
            const tocs = document.querySelectorAll('#daftar-isi');
            const h2Tags = Array.from(document.querySelectorAll('h2')).map(h => h.innerText.trim());

            return {
              hasPokokKajian: !!ktAside,
              hasSoftNote: !!softNoteAside,
              bulletCount: bullets.length,
              bullets,
              tocCount: tocs.length,
              h2Count: h2Tags.length
            };
          })()
        `,
        returnByValue: true
      });

      const data = evalRes.result?.value;
      console.log(`  • Komponen 'POKOK KAJIAN UTAMA' (aside aria-label="Pokok Kajian Utama"): ${data.hasPokokKajian ? 'TERSEDIA (PASS)' : 'TIDAK ADA'}`);
      console.log(`  • Komponen Fallback 'Ringkasan Utama' (soft-note): ${data.hasSoftNote ? 'MUNCUL (FAIL)' : 'TIDAK MUNCUL (PASS)'}`);
      console.log(`  • Jumlah Bullet Pokok Kajian: ${data.bulletCount} (Harus 4)`);
      data.bullets.forEach((b, idx) => console.log(`      ${idx + 1}. ${b}`));
      console.log(`  • Jumlah TOC di DOM: ${data.tocCount} (Harus 1)`);

      // Capture screenshot centered on Key Takeaways
      const proofFile = path.join(ARTIFACTS_DIR, `prod-art${art.num}-key-takeaways-empirical-proof.png`);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(proofFile, Buffer.from(shot.data, 'base64'));
      console.log(`  ✓ Screenshot tersimpan: ${proofFile}`);
    }

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (_) {}
  }

  console.log('\n================================================================');
  console.log('🎉 AUDIT EMPIRIS SELESAI');
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ FATAL ERROR:', err);
  process.exit(1);
});
