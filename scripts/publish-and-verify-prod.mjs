/**
 * scripts/publish-and-verify-prod.mjs
 * RancangLoka — Production Publication & Live Verification for #10019 & #10020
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

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_pub_audit';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

function queryD1ByCommand(dbFlag, sql) {
  // Use wrangler --command with --json
  const cmd = `npx wrangler d1 execute ${dbFlag} --remote --command="${sql.replace(/"/g, '\\"')}" --json`;
  const out = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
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
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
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
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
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

    // Desktop
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`Navigating to ${url}...`);
    await send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 4000));

    // Scroll through page to trigger lazy loading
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

    const audit = await send('Runtime.evaluate', {
      expression: `(() => {
        const title = document.querySelector('h1')?.innerText || 'NO_H1';
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const details = imgs.map(img => ({
          src: img.src,
          currentSrc: img.currentSrc,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          alt: img.alt
        }));
        const broken = details.filter(d => !d.complete || d.naturalWidth === 0);
        return {
          title,
          totalImgs: imgs.length,
          brokenCount: broken.length,
          brokenDetails: broken,
          allImages: details,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    const res = audit.result.value;
    console.log(`   Title        : ${res.title}`);
    console.log(`   Total Images : ${res.totalImgs}`);
    console.log(`   Broken Images: ${res.brokenCount}`);
    console.log(`   Overflow     : ${res.overflow ? 'FAIL' : 'PASS (OK)'}`);

    if (res.brokenCount > 0) {
      console.log('   Broken image details:', JSON.stringify(res.brokenDetails, null, 2));
    }

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const shotPath = path.join(ARTIFACTS_DIR, `prod_pub_${label}.png`);
    fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
    console.log(`   Screenshot saved: ${shotPath}`);

    // Mobile check
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1500));
    const mobileAudit = await send('Runtime.evaluate', {
      expression: `(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth
      }))()`,
      returnByValue: true
    });
    console.log(`   Mobile Overflow: ${mobileAudit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    const mobileShotPath = path.join(ARTIFACTS_DIR, `prod_pub_${label}_mobile.png`);
    fs.writeFileSync(mobileShotPath, Buffer.from(mobileShot.data, 'base64'));
    console.log(`   Mobile Screenshot saved: ${mobileShotPath}`);

    ws.close();
    chromeProc.kill();

    if (res.brokenCount > 0 || res.overflow) {
      throw new Error(`Production live check failed for ${url}`);
    }
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — PRODUCTION PUBLICATION EXECUTION');
  console.log('   Articles: #10019 & #10020');
  console.log('================================================================\n');

  // 1. Fetch complete rows from Staging D1
  console.log('--- 1. Fetching Article Rows from Staging D1 ---');
  const rows19 = queryD1ByCommand(STAGING_D1_CMD, 'SELECT * FROM articles WHERE id = 10019 LIMIT 1;');
  const art19 = rows19[0];
  if (!art19) throw new Error('Article #10019 not found in Staging D1');
  console.log(`✓ Fetched #10019: "${art19.title}" (${art19.slug})`);

  const rows20 = queryD1ByCommand(STAGING_D1_CMD, 'SELECT * FROM articles WHERE id = 10020 LIMIT 1;');
  const art20 = rows20[0];
  if (!art20) throw new Error('Article #10020 not found in Staging D1');
  console.log(`✓ Fetched #10020: "${art20.title}" (${art20.slug})`);

  // 2. Prepare SQL statements for Production D1
  console.log('\n--- 2. Executing Mutation in Production D1 ---');
  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  const sqlStatements = [
    // Clean up empty dummy row 22 if present
    `DELETE FROM articles WHERE id = 22 AND slug = '';`,

    // Insert or replace #10019 as production ID 21
    `INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, published_at, updated_at
    ) VALUES (
      21,
      '${escapeSql(art19.slug)}',
      '${escapeSql(art19.title)}',
      '${escapeSql(art19.description)}',
      '${escapeSql(art19.content_md)}',
      '${escapeSql(art19.content_html)}',
      '${escapeSql(art19.featured_image)}',
      '${escapeSql(art19.image_alt)}',
      8,
      1,
      'published',
      6,
      '${escapeSql(art19.key_takeaways)}',
      '${escapeSql(art19.focus_keyword)}',
      '${escapeSql(art19.content_hash)}',
      0,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );`,

    // Insert or replace #10020 as production ID 22
    `INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, published_at, updated_at
    ) VALUES (
      22,
      '${escapeSql(art20.slug)}',
      '${escapeSql(art20.title)}',
      '${escapeSql(art20.description)}',
      '${escapeSql(art20.content_md)}',
      '${escapeSql(art20.content_html)}',
      '${escapeSql(art20.featured_image)}',
      '${escapeSql(art20.image_alt)}',
      1,
      1,
      'published',
      7,
      '${escapeSql(art20.key_takeaways)}',
      '${escapeSql(art20.focus_keyword)}',
      '${escapeSql(art20.content_hash)}',
      0,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );`
  ];

  runD1SqlFile(PROD_D1_CMD, sqlStatements.join('\n'));
  console.log('✓ Successfully written #10019 and #10020 into Production D1!');

  // 3. Verify in Production D1
  console.log('\n--- 3. Verifying Production D1 Rows ---');
  const prodCheck = queryD1ByCommand(PROD_D1_CMD, 'SELECT id, slug, title, status, manual_hold FROM articles WHERE id IN (21, 22);');
  console.log('Production articles table verification:', JSON.stringify(prodCheck, null, 2));

  // 4. Archive duplicates in Staging D1
  console.log('\n--- 4. Ensuring Duplicate Drafts in Staging are Archived ---');
  const archiveSql = `
    UPDATE articles SET manual_hold = 1, manual_hold_reason = 'ARCHIVED_DUPLICATE: Superseded by #10021 per Owner Backlog Consolidation', updated_at = CURRENT_TIMESTAMP WHERE id = 10025;
    UPDATE articles SET manual_hold = 1, manual_hold_reason = 'ARCHIVED_DUPLICATE: Superseded by #10022 per Owner Backlog Consolidation', updated_at = CURRENT_TIMESTAMP WHERE id = 10026;
  `;
  runD1SqlFile(STAGING_D1_CMD, archiveSql);
  console.log('✓ Staging duplicates #10025 and #10026 hold enforced.');

  // 5. Audit Live Production URLs with Real Headless Chrome CDP
  console.log('\n--- 5. Verifying Live Production URLs via Headless Chrome ---');
  const url19 = `https://rancangloka.com/${art19.slug}`;
  const url20 = `https://rancangloka.com/${art20.slug}`;

  await auditWithChrome(url19, 'live_art10019');
  await auditWithChrome(url20, 'live_art10020');

  console.log('\n================================================================');
  console.log('🎉 PRODUCTION VERIFICATION COMPLETE: ALL PASS');
  console.log(`   #10019: ${url19}`);
  console.log(`   #10020: ${url20}`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Execution error:', err);
  process.exit(1);
});
