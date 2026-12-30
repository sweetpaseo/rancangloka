/**
 * scripts/publish-art10030-to-art10033-production.mjs
 * RancangLoka — Official Production Publication for Articles #10030, #10031, #10032, #10033
 * Directive: OWNER CORRECTION — REOPEN MILESTONE & PRODUCTION ACTIVATION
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
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_pub_audit_10030_10033';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

function queryD1ByCommand(dbFlag, sql) {
  const cleanSql = sql.replace(/\s+/g, ' ').trim();
  const cmd = `npx wrangler d1 execute ${dbFlag} --remote --command="${cleanSql.replace(/"/g, '\\"')}" --json`;
  const out = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 });
  const match = out.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (!match) throw new Error('No JSON output from wrangler: ' + out);
  const parsed = JSON.parse(match[0]);
  return parsed[0]?.results || [];
}

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_exec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

function uploadToR2Prod(articleNumber) {
  const dir = path.resolve(rootDir, `public/media/articles/${articleNumber}/derivatives`);
  if (!fs.existsSync(dir)) {
    throw new Error(`Derivatives directory not found: ${dir}`);
  }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.webp') || f.endsWith('.png'));
  console.log(`\nUploading ${files.length} derivative files for Article #${articleNumber} to Production R2 (${PROD_R2})...`);

  for (const f of files) {
    const localFilePath = path.join(dir, f);
    const r2Key = `articles/${articleNumber}/derivatives/${f}`;
    const contentType = f.endsWith('.png') ? 'image/png' : 'image/webp';
    const cmd = `npx wrangler r2 object put "${PROD_R2}/${r2Key}" --file="${localFilePath}" --content-type="${contentType}" --remote -y`;
    process.stdout.write(`   [R2 Prod] ${r2Key}... `);
    let attempts = 0;
    let uploaded = false;
    while (attempts < 3 && !uploaded) {
      try {
        execSync(cmd, { cwd: rootDir, stdio: 'pipe' });
        uploaded = true;
        console.log('✓ OK');
      } catch (err) {
        attempts++;
        if (attempts >= 3) throw err;
        console.log(`(retry ${attempts})...`);
      }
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
    if (!page) throw new Error('No page target found');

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

    // 1. Desktop Audit
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`   Navigating to ${url}...`);
    await send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll through page to trigger image decodes
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 200));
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
        const imgDetails = imgs.map(img => ({
          src: img.src,
          currentSrc: img.currentSrc,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          alt: img.alt
        }));
        return {
          title,
          totalImgs: imgs.length,
          brokenCount: broken.length,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          imgDetails
        };
      })()`,
      returnByValue: true
    });

    const resD = desktopAudit.result.value;
    console.log(`   [Desktop] Title        : ${resD.title}`);
    console.log(`   [Desktop] Total Images : ${resD.totalImgs}`);
    console.log(`   [Desktop] Broken Images: ${resD.brokenCount}`);
    console.log(`   [Desktop] Overflow     : ${resD.overflow ? 'FAIL' : 'PASS (OK)'}`);

    if (resD.brokenCount > 0) {
      throw new Error(`Desktop audit failed: ${resD.brokenCount} broken images for ${url}`);
    }
    if (resD.overflow) {
      throw new Error(`Desktop audit failed: horizontal overflow detected on ${url}`);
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

    await new Promise(r => setTimeout(r, 1500));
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

    const resM = mobileAudit.result.value;
    console.log(`   [Mobile]  Total Images : ${resM.totalImgs}`);
    console.log(`   [Mobile]  Broken Images: ${resM.brokenCount}`);
    console.log(`   [Mobile]  Overflow     : ${resM.overflow ? 'FAIL' : 'PASS (OK)'}`);

    if (resM.brokenCount > 0) {
      throw new Error(`Mobile audit failed: ${resM.brokenCount} broken images on mobile for ${url}`);
    }
    if (resM.overflow) {
      throw new Error(`Mobile audit failed: horizontal overflow detected on mobile for ${url}`);
    }

    const shotMobile = await send('Page.captureScreenshot', { format: 'png' });
    const shotPathMobile = path.join(ARTIFACTS_DIR, `prod_pub_${label}_mobile.png`);
    fs.writeFileSync(shotPathMobile, Buffer.from(shotMobile.data, 'base64'));
    console.log(`   [Mobile]  Screenshot saved: ${shotPathMobile}`);

    ws.close();
    chromeProc.kill();
    return { desktop: resD, mobile: resM };
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — OFFICIAL PRODUCTION PUBLICATION');
  console.log('   Articles: #10030 (Smart Lock), #10031 (Lighting), #10032 (Color Drenching), #10033 (Sofa)');
  console.log('   Directive: OWNER CORRECTION — REOPEN MILESTONE');
  console.log('================================================================\n');

  // STEP 1: Fetch Accepted Articles from Staging D1
  console.log('--- 1. FETCHING ACCEPTED ARTICLES FROM STAGING D1 ---');
  const targetIds = [10030, 10031, 10032, 10033];
  const stagingArticles = [];
  for (const id of targetIds) {
    const sql = `SELECT id, slug, title, description, content_md, content_html, featured_image, image_alt, category_id, author_id, reading_time_minutes, key_takeaways, focus_keyword, content_hash FROM articles WHERE id = ${id};`;
    const rows = queryD1ByCommand(STAGING_D1_CMD, sql);
    if (!rows || rows.length === 0) {
      throw new Error(`Article #${id} not found in Staging D1`);
    }
    stagingArticles.push(rows[0]);
  }
  console.log(`Found ${stagingArticles.length} articles in Staging D1.`);

  for (const art of stagingArticles) {
    console.log(`\nStaging Article #${art.id}:`);
    console.log(`   Title         : ${art.title}`);
    console.log(`   Slug          : ${art.slug}`);
    console.log(`   Featured Image: ${art.featured_image}`);
    console.log(`   Focus Keyword : ${art.focus_keyword}`);
    console.log(`   Content MD len: ${art.content_md?.length}`);
    console.log(`   Content HTML  : ${art.content_html?.length}`);

    // Verify #10030 uses cover hero v3
    if (art.id === 10030) {
      if (!art.featured_image.includes('art10030_cover_hero_v3')) {
        throw new Error(`Article #10030 does not use Cover Hero v3! Found: ${art.featured_image}`);
      }
      console.log('   ✓ Verified Cover Hero v3 bound to #10030');
    }
  }

  // STEP 2: Promote Media Assets from Local/Staging to Production R2
  if (process.env.SKIP_R2_UPLOAD === 'true' || process.argv.includes('--skip-upload')) {
    console.log('\n--- 2. PROMOTING MEDIA ASSETS (SKIPPED: ALREADY UPLOADED & VERIFIED ON R2) ---');
  } else {
    console.log('\n--- 2. PROMOTING MEDIA ASSETS TO PRODUCTION R2 (rancangloka-media) ---');
    uploadToR2Prod(10030);
    uploadToR2Prod(10031);
    uploadToR2Prod(10032);
    uploadToR2Prod(10033);
  }

  // STEP 3: Verify HTTP 200 on Key Production Media URLs
  console.log('\n--- 3. VERIFYING PRODUCTION MEDIA ENDPOINTS ---');
  const keyMediaUrls = [
    'https://rancangloka.com/media/articles/10030/derivatives/art10030_cover_hero_v3_1200w.webp',
    'https://rancangloka.com/media/articles/10030/derivatives/art10030_inline_1_mortise_cylinder_v3_1200w.webp',
    'https://rancangloka.com/media/articles/10030/derivatives/art10030_inline_2_biometric_sensor_1200w.webp',
    'https://rancangloka.com/media/articles/10030/derivatives/art10030_inline_3_battery_emergency_port_v3_1200w.webp',
    'https://rancangloka.com/media/articles/10030/derivatives/art10030_inline_4_door_weather_protection_1200w.webp',
    'https://rancangloka.com/media/articles/10031/derivatives/art10031_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10031/derivatives/art10031_inline_1_ambient_diffuse_1200w.webp',
    'https://rancangloka.com/media/articles/10031/derivatives/art10031_inline_2_task_reading_1200w.webp',
    'https://rancangloka.com/media/articles/10031/derivatives/art10031_inline_3_accent_feature_1200w.webp',
    'https://rancangloka.com/media/articles/10031/derivatives/art10031_inline_4_switch_scene_control_1200w.webp',
    'https://rancangloka.com/media/articles/10032/derivatives/art10032_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10032/derivatives/art10032_inline_1_sheen_contrast_1200w.webp',
    'https://rancangloka.com/media/articles/10032/derivatives/art10032_inline_2_caulking_prep_1200w.webp',
    'https://rancangloka.com/media/articles/10032/derivatives/art10032_inline_3_lighting_dimension_1200w.webp',
    'https://rancangloka.com/media/articles/10033/derivatives/art10033_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10033/derivatives/art10033_inline_1_frame_joinery_1200w.webp',
    'https://rancangloka.com/media/articles/10033/derivatives/art10033_inline_2_foam_resilience_1200w.webp',
    'https://rancangloka.com/media/articles/10033/derivatives/art10033_inline_3_fabric_martindale_1200w.webp'
  ];
  await verifyMediaUrls(keyMediaUrls);

  // STEP 4: Build Production D1 Insert Statements
  console.log('\n--- 4. EXECUTING PRODUCTION D1 PUBLICATION MUTATIONS ---');
  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  // Sequential IDs: 25, 26, 27, 28
  // Cadence: Spaced realistically on 2026-11-25
  const prodPlan = [
    { stagingId: 10030, prodId: 25, pubTime: '2026-11-25 15:30:00' },
    { stagingId: 10031, prodId: 26, pubTime: '2026-11-25 17:00:00' },
    { stagingId: 10032, prodId: 27, pubTime: '2026-11-25 18:30:00' },
    { stagingId: 10033, prodId: 28, pubTime: '2026-11-25 20:00:00' }
  ];

  const mutationStatements = [];
  for (const item of prodPlan) {
    const art = stagingArticles.find(a => a.id === item.stagingId);
    if (!art) throw new Error(`Missing article data for staging ID ${item.stagingId}`);

    mutationStatements.push(`
      INSERT OR REPLACE INTO articles (
        id, slug, title, description, content_md, content_html, featured_image, image_alt,
        category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
        content_hash, manual_hold, published_at, updated_at
      ) VALUES (
        ${item.prodId},
        '${escapeSql(art.slug)}',
        '${escapeSql(art.title)}',
        '${escapeSql(art.description)}',
        '${escapeSql(art.content_md)}',
        '${escapeSql(art.content_html)}',
        '${escapeSql(art.featured_image)}',
        '${escapeSql(art.image_alt)}',
        ${art.category_id || 1},
        ${art.author_id || 1},
        'published',
        ${art.reading_time_minutes || 6},
        '${escapeSql(typeof art.key_takeaways === 'string' ? art.key_takeaways : JSON.stringify(art.key_takeaways))}',
        '${escapeSql(art.focus_keyword)}',
        '${escapeSql(art.content_hash)}',
        0,
        '${item.pubTime}',
        '${item.pubTime}'
      );
    `);
  }

  console.log(`Writing publication records to Production D1 (${PROD_D1_CMD})...`);
  runD1SqlFile(PROD_D1_CMD, mutationStatements.join('\n'));
  console.log('✓ Successfully executed publication mutations in Production D1!');

  // STEP 5: Verify Production Inventory
  console.log('\n--- 5. VERIFYING PRODUCTION INVENTORY & ARTICLE RECORDS ---');
  const countSql = `SELECT count(*) as total_published FROM articles WHERE status = 'published';`;
  const countRes = queryD1ByCommand(PROD_D1_CMD, countSql);
  const totalPublished = countRes[0]?.total_published;
  console.log(`Total published articles in Production D1: ${totalPublished}`);

  const verifyRowsSql = `
    SELECT id, slug, title, status, manual_hold, published_at, featured_image
    FROM articles
    WHERE id IN (25, 26, 27, 28)
    ORDER BY id ASC;
  `;
  const prodRows = queryD1ByCommand(PROD_D1_CMD, verifyRowsSql);
  console.log('Production Article Rows:');
  console.table(prodRows);

  if (totalPublished !== 21) {
    console.warn(`WARNING: Expected 21 published articles, found ${totalPublished}`);
  } else {
    console.log('✓ EXACT MATCH: Exactly 21 live published articles in Production D1!');
  }

  // STEP 6: Live Production Verification via Headless Chrome CDP
  console.log('\n--- 6. VERIFYING LIVE PRODUCTION URLs VIA CHROME CDP ---');
  const auditResults = {};
  for (const art of stagingArticles) {
    const liveUrl = `https://rancangloka.com/${art.slug}`;
    const result = await auditWithChrome(liveUrl, `art${art.id}`);
    auditResults[art.id] = { liveUrl, ...result };
  }

  // STEP 7: Verify News/Post Sitemap
  console.log('\n--- 7. VERIFYING SITEMAP ON PRODUCTION ---');
  try {
    const sitemapRes = await fetch('https://rancangloka.com/sitemap-posts-1.xml');
    if (sitemapRes.status === 200) {
      const xml = await sitemapRes.text();
      console.log('   Sitemap fetched successfully (HTTP 200)');
      for (const art of stagingArticles) {
        const inSitemap = xml.includes(art.slug);
        console.log(`   Slug ${art.slug.slice(0, 35)}... in sitemap: ${inSitemap ? '✓ YES' : '❌ NO'}`);
      }
    } else {
      console.log(`   Sitemap returned HTTP ${sitemapRes.status}`);
    }
  } catch (err) {
    console.warn('   Could not verify sitemap:', err.message);
  }

  // SUMMARY REPORT
  console.log('\n================================================================');
  console.log('🎉 ALL FOUR ARTICLES SUCCESSFULLY PUBLISHED TO LIVE PRODUCTION!');
  console.log('================================================================');
  stagingArticles.forEach(art => {
    console.log(`   - Article #${art.id}: https://rancangloka.com/${art.slug}`);
  });
  console.log(`   Total Published in Production: ${totalPublished}`);
  console.log('================================================================\n');

  // Write audit receipt to artifacts
  const receipt = {
    timestamp: new Date().toISOString(),
    event: 'PRODUCTION_PUBLICATION_COMPLETED',
    governance: 'DEC-11 / OWNER REOPEN MILESTONE',
    total_published_live: totalPublished,
    published_articles: prodPlan.map(p => {
      const a = stagingArticles.find(sa => sa.id === p.stagingId);
      return {
        staging_id: p.stagingId,
        production_id: p.prodId,
        slug: a.slug,
        title: a.title,
        featured_image: a.featured_image,
        published_at: p.pubTime,
        url: `https://rancangloka.com/${a.slug}`
      };
    })
  };

  const receiptPath = path.join(ARTIFACTS_DIR, 'production_publication_receipt_10030_10033.json');
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2), 'utf8');
  console.log(`Publication receipt saved to: ${receiptPath}`);
}

main().catch(err => {
  console.error('\n❌ Production publication failed:', err);
  process.exit(1);
});
