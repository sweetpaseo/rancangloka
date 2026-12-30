/**
 * scripts/publish-art10019-art10020-production.mjs
 * RancangLoka — Official Production Publication for Article #10019 & #10020
 * Milestone: OWNER_APPROVED_PRODUCTION_PUBLICATION_10019_10020
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const PROD_D1_CMD = 'DB';
const STAGING_D1_CMD = 'DB --env staging';
const PROD_R2 = 'rancangloka-media';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_prod_pub_audit';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

function runD1Query(dbFlag, sql) {
  const tempFile = path.resolve(rootDir, `scratch/temp_query_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sql, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}" --json`;
    const out = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
    const match = out.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (!match) throw new Error('No JSON output from wrangler');
    return JSON.parse(match[0]);
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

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

async function generateResponsiveVariants(articleNumber) {
  const dir = path.resolve(rootDir, `public/media/articles/${articleNumber}/derivatives`);
  const files = fs.readdirSync(dir).filter(f => f.endsWith('_1200w.webp'));
  for (const f of files) {
    const baseName = f.replace('_1200w.webp', '');
    const srcPath = path.join(dir, f);
    const buf = fs.readFileSync(srcPath);

    const p800 = path.join(dir, `${baseName}_800w.webp`);
    if (!fs.existsSync(p800)) {
      const b800 = await sharp(buf).resize({ width: 800, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
      fs.writeFileSync(p800, b800);
      console.log(`   ✓ Created ${baseName}_800w.webp`);
    }

    const p400 = path.join(dir, `${baseName}_400w.webp`);
    if (!fs.existsSync(p400)) {
      const b400 = await sharp(buf).resize({ width: 400, fit: 'inside' }).webp({ quality: 84 }).toBuffer();
      fs.writeFileSync(p400, b400);
      console.log(`   ✓ Created ${baseName}_400w.webp`);
    }
  }
}

async function uploadToR2Prod(articleNumber) {
  const dir = path.resolve(rootDir, `public/media/articles/${articleNumber}/derivatives`);
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.webp'));
  console.log(`Uploading ${files.length} WebP files for Article #${articleNumber} to Production R2 (${PROD_R2})...`);

  for (const f of files) {
    const localFilePath = path.join(dir, f);
    const r2Key = `articles/${articleNumber}/derivatives/${f}`;
    const cmd = `npx wrangler r2 object put "${PROD_R2}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
    process.stdout.write(`   [R2 Prod] ${r2Key}... `);
    execSync(cmd, { cwd: rootDir, stdio: 'pipe' });
    console.log('✓ OK');
  }
}

async function verifyMediaUrls(urls) {
  console.log('Verifying media HTTP 200 on production...');
  for (const u of urls) {
    let ok = false;
    for (let i = 0; i < 5; i++) {
      try {
        const res = await fetch(u, { method: 'HEAD' });
        if (res.status === 200) {
          ok = true;
          console.log(`   ✓ HTTP 200 OK: ${u.slice(-50)}`);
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

    // Desktop
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 3000));

    // Scroll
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

    const audit = await send('Runtime.evaluate', {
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

    console.log(`   Title        : ${audit.result.value.title}`);
    console.log(`   Total Images : ${audit.result.value.totalImgs}`);
    console.log(`   Broken Images: ${audit.result.value.brokenCount}`);
    console.log(`   Overflow     : ${audit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const shotPath = path.join(ARTIFACTS_DIR, `prod_pub_${label}.png`);
    fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
    console.log(`   Screenshot saved: ${shotPath}`);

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
  console.log('   Articles: #10019 & #10020');
  console.log('   Invariants: Zero Code Deployment, R2 Assets + D1 Mutation');
  console.log('================================================================\n');

  // STEP 1: Generate responsive variants for 10020
  console.log('--- 1. GENERATING RESPONSIVE WEBP DERIVATIVES FOR #10020 ---');
  await generateResponsiveVariants(10020);

  // STEP 2: Upload WebP assets to Production R2
  console.log('\n--- 2. UPLOADING ASSETS TO PRODUCTION R2 (rancangloka-media) ---');
  await uploadToR2Prod(10019);
  await uploadToR2Prod(10020);

  // STEP 3: Verify HTTP 200 on Production Media URLs
  console.log('\n--- 3. VERIFYING LIVE MEDIA ENDPOINTS ---');
  const urlsToCheck = [
    'https://rancangloka.com/media/articles/10019/derivatives/art10019_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10019/derivatives/art10019_inline_1_apa_bedanya_karakter_pa_1_1200w.webp',
    'https://rancangloka.com/media/articles/10019/derivatives/art10019_inline_apa_bedanya_papan_gipsum__1_1200w.webp',
    'https://rancangloka.com/media/articles/10019/derivatives/art10019_inline_apa_yang_perlu_dicek_sebe_3_1200w.webp',
    'https://rancangloka.com/media/articles/10019/derivatives/art10019_inline_pre_closing_decision_1200w.webp',
    'https://rancangloka.com/media/articles/10020/derivatives/art10020_cover_hero_1200w.webp',
    'https://rancangloka.com/media/articles/10020/derivatives/art10020_inline_1_material_character_1200w.webp',
    'https://rancangloka.com/media/articles/10020/derivatives/art10020_inline_2_stain_acid_reality_1200w.webp',
    'https://rancangloka.com/media/articles/10020/derivatives/art10020_inline_3_heat_trivet_safety_1200w.webp',
    'https://rancangloka.com/media/articles/10020/derivatives/art10020_inline_4_decision_harmony_1200w.webp'
  ];
  await verifyMediaUrls(urlsToCheck);

  // STEP 4: Fetch staging rows for 10019 & 10020 to replicate faithfully to Production D1
  console.log('\n--- 4. FETCHING DATA FROM STAGING D1 & EXECUTING PRODUCTION MUTATION ---');
  const staging19Res = runD1Query(STAGING_D1_CMD, `SELECT * FROM articles WHERE id = 10019 LIMIT 1;`);
  const art19 = staging19Res[0]?.results?.[0];

  const staging20Res = runD1Query(STAGING_D1_CMD, `SELECT * FROM articles WHERE id = 10020 LIMIT 1;`);
  const art20 = staging20Res[0]?.results?.[0];

  if (!art19 || !art20) {
    throw new Error('Could not find articles 10019 or 10020 in staging D1');
  }

  // Determine production IDs
  // Article 10019 -> production ID 21 (or preserve existing slug if present)
  // Article 10020 -> production ID 22 (or preserve existing slug if present)
  const existing19 = runD1Query(PROD_D1_CMD, `SELECT id FROM articles WHERE slug = '${art19.slug}' LIMIT 1;`)[0]?.results?.[0];
  const prodId19 = existing19?.id || 21;

  const existing20 = runD1Query(PROD_D1_CMD, `SELECT id FROM articles WHERE slug = '${art20.slug}' LIMIT 1;`)[0]?.results?.[0];
  const prodId20 = existing20?.id || 22;

  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

  const prodStatements = [
    // 1. Article #10019 Publication Mutation
    `INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, published_at, updated_at
    ) VALUES (
      ${prodId19},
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

    // 2. Article #10020 Publication Mutation
    `INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, published_at, updated_at
    ) VALUES (
      ${prodId20},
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

  console.log(`Executing publication in Production D1 (${PROD_D1_CMD})...`);
  runD1SqlFile(PROD_D1_CMD, prodStatements.join('\n'));
  console.log('✓ Successfully published #10019 and #10020 to Production D1!');

  // STEP 5: Archive duplicate drafts #10025 and #10026 in Staging D1 (status stays 'draft' with manual_hold_reason)
  console.log('\n--- 5. ARCHIVING DUPLICATE DRAFTS #10025 & #10026 IN STAGING D1 ---');
  const archiveSql = `
    UPDATE articles SET manual_hold = 1, manual_hold_reason = 'ARCHIVED_DUPLICATE: Superseded by #10021 per Owner Backlog Consolidation', updated_at = CURRENT_TIMESTAMP WHERE id = 10025;
    UPDATE articles SET manual_hold = 1, manual_hold_reason = 'ARCHIVED_DUPLICATE: Superseded by #10022 per Owner Backlog Consolidation', updated_at = CURRENT_TIMESTAMP WHERE id = 10026;
  `;
  runD1SqlFile(STAGING_D1_CMD, archiveSql);
  console.log('✓ Archived drafts #10025 and #10026 in Staging D1 without permanent deletion.');

  // STEP 6: Real Chrome CDP Verification on Live Production URLs
  console.log('\n--- 6. VERIFYING LIVE PRODUCTION RENDERING VIA CHROME CDP ---');
  await auditWithChrome(`https://rancangloka.com/${art19.slug}`, 'art10019');
  await auditWithChrome(`https://rancangloka.com/${art20.slug}`, 'art10020');

  console.log('\n================================================================');
  console.log('🎉 PUBLICATION COMPLETED SUCCESSFULLY');
  console.log(`   #10019 LIVE URL: https://rancangloka.com/${art19.slug}`);
  console.log(`   #10020 LIVE URL: https://rancangloka.com/${art20.slug}`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Publication failed:', err);
  process.exit(1);
});
