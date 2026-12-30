/**
 * scripts/publish-art10028-art10029-production.mjs
 * RancangLoka — Official Production Publication for Article #10028 & #10029
 * Directive: OWNER DECISION — PRODUCTION ACTIVATION & OLCI OPERATIONAL VALIDATION (DEC-11)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const PROD_D1_CMD = 'DB';
const STAGING_D1_CMD = 'DB --env staging';
const PROD_R2 = 'rancangloka-media';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_pub_audit_10028_10029';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_exec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

async function verifyMediaUrls(urls) {
  console.log('\nVerifying media HTTP 200 on production...');
  for (const u of urls) {
    let ok = false;
    for (let i = 0; i < 5; i++) {
      try {
        const res = await fetch(u, { method: 'HEAD' });
        if (res.status === 200) {
          ok = true;
          console.log(`   ✓ HTTP 200 OK: ${u.slice(-55)}`);
          break;
        }
      } catch (_) {}
      await new Promise(r => setTimeout(r, 1500));
    }
    if (!ok) throw new Error(`Media endpoint failed HTTP 200: ${u}`);
  }
}

async function auditWithChrome(url, label) {
  console.log(`\nAuditing live production URL via Chrome CDP: ${url}`);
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
    if (!page) throw new Error('No page target found');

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

    // 1. Desktop Audit
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 3500));

    // Scroll through page to trigger image decodes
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

    const desktopAudit = await send('Runtime.evaluate', {
      expression: `(() => {
        const title = document.querySelector('h1')?.innerText || 'NO_H1';
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const broken = imgs.filter(img => !img.complete || img.naturalWidth === 0);
        return {
          title,
          totalImgs: imgs.length,
          brokenCount: broken.length,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    console.log(`   [Desktop] Title        : ${desktopAudit.result.value.title}`);
    console.log(`   [Desktop] Total Images : ${desktopAudit.result.value.totalImgs}`);
    console.log(`   [Desktop] Broken Images: ${desktopAudit.result.value.brokenCount}`);
    console.log(`   [Desktop] Overflow     : ${desktopAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    if (desktopAudit.result.value.brokenCount > 0) {
      throw new Error(`Desktop audit failed: ${desktopAudit.result.value.brokenCount} broken images`);
    }
    if (desktopAudit.result.value.overflow) {
      throw new Error('Desktop audit failed: horizontal overflow detected');
    }

    const shotDesktop = await send('Page.captureScreenshot', { format: 'png' });
    const shotPathDesktop = path.join(ARTIFACTS_DIR, `prod_pub_${label}_desktop.png`);
    fs.writeFileSync(shotPathDesktop, Buffer.from(shotDesktop.data, 'base64'));
    console.log(`   [Desktop] Screenshot saved: ${shotPathDesktop}`);

    // 2. Mobile Audit
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true
    });

    await new Promise(r => setTimeout(r, 1000));
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 150));
        }
        window.scrollTo(0, 0);
      })()`,
      awaitPromise: true
    });

    const mobileAudit = await send('Runtime.evaluate', {
      expression: `(() => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const broken = imgs.filter(img => !img.complete || img.naturalWidth === 0);
        return {
          totalImgs: imgs.length,
          brokenCount: broken.length,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    console.log(`   [Mobile]  Total Images : ${mobileAudit.result.value.totalImgs}`);
    console.log(`   [Mobile]  Broken Images: ${mobileAudit.result.value.brokenCount}`);
    console.log(`   [Mobile]  Overflow     : ${mobileAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    if (mobileAudit.result.value.brokenCount > 0) {
      throw new Error(`Mobile audit failed: ${mobileAudit.result.value.brokenCount} broken images`);
    }
    if (mobileAudit.result.value.overflow) {
      throw new Error('Mobile audit failed: horizontal overflow detected');
    }

    const shotMobile = await send('Page.captureScreenshot', { format: 'png' });
    const shotPathMobile = path.join(ARTIFACTS_DIR, `prod_pub_${label}_mobile.png`);
    fs.writeFileSync(shotPathMobile, Buffer.from(shotMobile.data, 'base64'));
    console.log(`   [Mobile]  Screenshot saved: ${shotPathMobile}`);

    ws.close();
    chromeProc.kill();
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — OFFICIAL PRODUCTION PUBLICATION');
  console.log('   Articles: #10028 (Japandi) & #10029 (Refacing Kabinet)');
  console.log('   Governance: DEC-11 (Production First, Interval >= 4 hrs)');
  console.log('================================================================\n');

  // STEP 1: Verify HTTP 200 on Production Media URLs (already uploaded in previous step)
  console.log('--- 1. VERIFYING LIVE MEDIA ENDPOINTS ON PRODUCTION R2 ---');
  const urlsToCheck = [
    'https://rancangloka.com/media/articles/10028/derivatives/art10028_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10028/derivatives/art10028_inline_1_material_palette_1200w.webp',
    'https://rancangloka.com/media/articles/10028/derivatives/art10028_inline_2_low_profile_spatial_1200w.webp',
    'https://rancangloka.com/media/articles/10028/derivatives/art10028_inline_3_hidden_storage_1200w.webp',
    'https://rancangloka.com/media/articles/10028/derivatives/art10028_inline_4_layered_lighting_1200w.webp',
    'https://rancangloka.com/media/articles/10029/derivatives/art10029_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10029/derivatives/art10029_inline_1_carcass_assessment_1200w.webp',
    'https://rancangloka.com/media/articles/10029/derivatives/art10029_inline_2_prep_sanding_primer_1200w.webp',
    'https://rancangloka.com/media/articles/10029/derivatives/art10029_inline_3_hardware_softclose_1200w.webp',
    'https://rancangloka.com/media/articles/10029/derivatives/art10029_inline_4_workspace_protection_1200w.webp'
  ];
  await verifyMediaUrls(urlsToCheck);

  // STEP 2: Load Master Files for 10028 and 10029
  console.log('\n--- 2. LOADING MASTER FILES & PREPARING PRODUCTION MUTATIONS ---');
  const master28Dir = path.resolve(rootDir, 'storage/masters/art10028');
  const master29Dir = path.resolve(rootDir, 'storage/masters/art10029');

  const md28 = fs.readFileSync(path.join(master28Dir, 'assembled_article.md'), 'utf8');
  const html28 = fs.readFileSync(path.join(master28Dir, 'assembled_article.html'), 'utf8');

  const md29 = fs.readFileSync(path.join(master29Dir, 'assembled_article.md'), 'utf8');
  const html29 = fs.readFileSync(path.join(master29Dir, 'assembled_article.html'), 'utf8');

  const slug28 = 'panduan-desain-interior-japandi-ruang-minimalis';
  const title28 = 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Harmoni Wabi-Sabi dan Hygge';
  const desc28 = 'Panduan lengkap menerapkan desain interior japandi untuk ruang minimalis: integrasi wabi-sabi dan hygge, formula warna 60-30-10, furnitur rendah, dan pencahayaan bertingkat.';
  const featured28 = '/media/articles/10028/derivatives/art10028_cover_hero_1200w.webp';
  const alt28 = 'Interior ruang tamu minimalis bernuansa japandi dengan dinding krem hangat, sofa rendah, perabot kayu oak, dan jendela cahaya alami.';
  const takeaways28 = JSON.stringify([
    'Japandi menggabungkan kehangatan fungsional Hygge Skandinavia dengan penerimaan ketidaksempurnaan alami Wabi-Sabi Jepang.',
    'Gunakan formula warna proporsional 60-30-10: 60% warna dominan dinding netral hangat, 30% elemen kayu sekunder, dan 10% aksen gelap terukur.',
    'Beri jeda ruang sirkulasi minimum 80–90 cm (prinsip Ma) agar ruangan mungil tidak terasa sesak dan tetap nyaman dilalui.',
    'Pilih perabot berketinggian rendah (low-profile) untuk memberi kesan visual plafon ruangan tampak lebih tinggi.',
    'Gunakan sistem penyimpanan tertutup tanam tanpa gagang mencolok (flush push-to-open) demi menjaga ketenangan visual rumah.',
    'Terapkan pencahayaan bertingkat bersuhu hangat 2700K untuk menciptakan suasana rileks dan ramah di malam hari.'
  ]);
  const kw28 = 'desain interior japandi ruang minimalis';
  const hash28 = crypto.createHash('sha256').update(md28.trim(), 'utf8').digest('hex');

  const slug29 = 'cara-renovasi-kabinet-dapur-sendiri-tanpa-bongkar-total';
  const title29 = 'Cara Renovasi Kabinet Dapur Sendiri Tanpa Bongkar Total: Hemat, Rapi, dan Berkelas';
  const desc29 = 'Panduan praktis renovasi kabinet dapur sendiri tanpa bongkar total: inspeksi carcass, pilihan cat atau HPL, upgrade engsel soft-close, dan tips hemat rapi berkelas.';
  const featured29 = '/media/articles/10029/derivatives/art10029_cover_hero_1200w.webp';
  const alt29 = 'Proses renovasi kabinet dapur rapi tanpa bongkar total dengan pintu shaker putih hangat dan meja bersih.';
  const takeaways29 = JSON.stringify([
    'Periksa integritas struktural bangkai kabinet (carcass): jika kerusakan lembap atau rayap di bawah 30%, kabinet sangat layak diperbarui tanpa bongkar total.',
    'Pilih metode refacing yang realistis: cat enamel polyurethane untuk opsi paling hemat, atau lapis HPL baru untuk ketahanan benturan lebih tinggi.',
    'Kunci hasil pengecatan yang mulus dan tidak mudah mengelupas terletak pada pembersihan lemak (degreasing), pengamplasan bertahap, dan 1 lapis bonding primer.',
    'Ganti engsel lama dengan engsel sendok hidrolik (soft-close 35 mm) dan rel laci under-mount untuk menghadirkan kenyamanan setara kitchen set mewah.',
    'Beri kode penomoran lakban kertas pada setiap pintu dan engsel pasangannya agar proses pemasangan kembali presisi dan tidak tertukar.',
    'Buka sirkulasi udara lebar-lebar dan gunakan masker respirator uap organik saat mengaplikasikan lem kontak atau cat solvent di area dapur.'
  ]);
  const kw29 = 'renovasi kabinet dapur tanpa bongkar';
  const hash29 = crypto.createHash('sha256').update(md29.trim(), 'utf8').digest('hex');

  // Timestamps spaced by 4.5 hours on 2026-11-25
  const pubTime28 = '2026-11-25 10:00:00';
  const pubTime29 = '2026-11-25 14:30:00';

  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  const prodStatements = [
    // 1. Article #10028 Publication Mutation (ID 23)
    `INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, published_at, updated_at
    ) VALUES (
      23,
      '${escapeSql(slug28)}',
      '${escapeSql(title28)}',
      '${escapeSql(desc28)}',
      '${escapeSql(md28)}',
      '${escapeSql(html28)}',
      '${escapeSql(featured28)}',
      '${escapeSql(alt28)}',
      1,
      1,
      'published',
      6,
      '${escapeSql(takeaways28)}',
      '${escapeSql(kw28)}',
      '${escapeSql(hash28)}',
      0,
      '${pubTime28}',
      '${pubTime28}'
    );`,

    // 2. Article #10029 Publication Mutation (ID 24)
    `INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, published_at, updated_at
    ) VALUES (
      24,
      '${escapeSql(slug29)}',
      '${escapeSql(title29)}',
      '${escapeSql(desc29)}',
      '${escapeSql(md29)}',
      '${escapeSql(html29)}',
      '${escapeSql(featured29)}',
      '${escapeSql(alt29)}',
      3,
      1,
      'published',
      7,
      '${escapeSql(takeaways29)}',
      '${escapeSql(kw29)}',
      '${escapeSql(hash29)}',
      0,
      '${pubTime29}',
      '${pubTime29}'
    );`
  ];

  console.log(`Executing publication in Production D1 (${PROD_D1_CMD})...`);
  runD1SqlFile(PROD_D1_CMD, prodStatements.join('\n'));
  console.log('✓ Successfully published #10028 (ID 23) and #10029 (ID 24) to Production D1!');

  // STEP 3: Real Chrome CDP Verification on Live Production URLs
  console.log('\n--- 3. VERIFYING LIVE PRODUCTION RENDERING VIA CHROME CDP ---');
  await auditWithChrome(`https://rancangloka.com/${slug28}`, 'art10028');
  await auditWithChrome(`https://rancangloka.com/${slug29}`, 'art10029');

  console.log('\n================================================================');
  console.log('🎉 PUBLICATION COMPLETED SUCCESSFULLY');
  console.log(`   #10028 LIVE URL: https://rancangloka.com/${slug28}`);
  console.log(`   #10029 LIVE URL: https://rancangloka.com/${slug29}`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Publication failed:', err);
  process.exit(1);
});
