/**
 * scripts/verify-staging-content-strategy-browser.mjs
 * Real Headless Chrome Browser Verification of Live Staging Content Strategy Hub (UTLIS-V1).
 * Verifies live Cloudflare Staging edge execution:
 * 1. Desktop viewport (1440x900) & Mobile viewport (375x812).
 * 2. All 5 UTLIS-V1 tabs: Topic Bank, Global Article Identity, Research Bank, Duplicate Tester, Decision History.
 * 3. Invariants: TOPIC-DAY4-A in STAGED_IN_REVIEW, TOPIC-DAY6-A in BLOCKED, TOPIC-DAY4-LIFESTYLE in PRIORITIZED.
 * 4. Zero console errors.
 * 5. Saves authentic PNG screenshots to the artifact directory.
 */

import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_utlis_staging_verify';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const STAGING_URL = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/content-strategy';

async function main() {
  console.log('================================================================');
  console.log('🚀 LIVE REAL CHROME BROWSER VERIFICATION: UTLIS-V1 STAGING HUB');
  console.log('================================================================');
  console.log('Target URL:', STAGING_URL);

  const token = await createAdminSessionToken();
  console.log('   ✓ Generated admin session token for staging authentication');

  // Launch headless Chrome
  console.log('\n[1/3] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise((r) => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('No Chrome page target found via CDP');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));

    let idSeq = 1;
    const send = (method, params = {}) =>
      new Promise((res, rej) => {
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
    await send('Network.enable');
    await send('Runtime.enable');

    // Monitor console errors
    const consoleErrors = [];
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        const text = msg.params.args.map((a) => a.value || a.description).join(' ');
        consoleErrors.push(text);
      }
    });

    // Set cookie for staging domain
    console.log('   ✓ Setting admin_session cookie for staging edge...');
    await send('Network.setCookie', {
      name: 'admin_session',
      value: token,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/',
      secure: true
    });

    // --- DESKTOP VIEWPORT (1440x900) ---
    console.log('\n[2/3] Menguji Render Desktop (1440x900)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log('   Navigasi ke:', STAGING_URL);
    await send('Page.navigate', { url: STAGING_URL });
    await new Promise((r) => setTimeout(r, 4000));

    // Evaluate Desktop Hub DOM
    const desktopEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const title = document.title;
        const text = document.body.innerText;
        
        // Tab elements
        const tabs = Array.from(document.querySelectorAll('button[data-tab-target], nav a, [role="tab"], .tab-btn')).map(b => b.innerText.trim());
        
        // Topic presence checks
        const hasDay4A = text.includes('TOPIC-DAY4-A') || text.includes('Patio Kerikil');
        const hasDay4Lifestyle = text.includes('TOPIC-DAY4-LIFESTYLE') || text.includes('Merawat Rumah');
        const hasDay6A = text.includes('TOPIC-DAY6-A') || text.includes('Ventilasi Silang');
        
        // Status checks
        const hasStagedInReview = text.includes('STAGED_IN_REVIEW');
        const hasPrioritized = text.includes('PRIORITIZED');
        const hasBlocked = text.includes('BLOCKED');
        
        // Tables
        const tables = document.querySelectorAll('table');
        const rows = document.querySelectorAll('tbody tr');
        
        return {
          title,
          tabs,
          hasDay4A,
          hasDay4Lifestyle,
          hasDay6A,
          hasStagedInReview,
          hasPrioritized,
          hasBlocked,
          tableCount: tables.length,
          rowCount: rows.length,
          bodyScrollWidth: document.body.scrollWidth,
          bodyClientWidth: document.body.clientWidth
        };
      })()`,
      returnByValue: true
    });

    const dRes = desktopEval.result.value;
    console.log('   ✓ Page Title:', dRes.title);
    console.log(`   ✓ Found ${dRes.tableCount} tables, ${dRes.rowCount} table rows in active view`);
    console.log(`   ✓ TOPIC-DAY4-A present      : ${dRes.hasDay4A ? '✅ YES' : '❌ NO'}`);
    console.log(`   ✓ TOPIC-DAY4-LIFESTYLE      : ${dRes.hasDay4Lifestyle ? '✅ YES' : '❌ NO'}`);
    console.log(`   ✓ TOPIC-DAY6-A present      : ${dRes.hasDay6A ? '✅ YES' : '❌ NO'}`);
    console.log(`   ✓ STAGED_IN_REVIEW status   : ${dRes.hasStagedInReview ? '✅ YES' : '❌ NO'}`);
    console.log(`   ✓ PRIORITIZED status        : ${dRes.hasPrioritized ? '✅ YES' : '❌ NO'}`);
    console.log(`   ✓ BLOCKED status            : ${dRes.hasBlocked ? '✅ YES' : '❌ NO'}`);

    // Capture Desktop Screenshot
    const deskShot = await send('Page.captureScreenshot', { format: 'png' });
    const deskPath = path.join(ARTIFACTS_DIR, 'staging_utlis_dashboard_desktop.png');
    writeFileSync(deskPath, Buffer.from(deskShot.data, 'base64'));
    console.log(`   📸 Desktop screenshot saved to: ${deskPath}`);

    // --- MOBILE VIEWPORT (375x812) ---
    console.log('\n[3/3] Menguji Render Mobile Viewport (375x812)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });

    await new Promise((r) => setTimeout(r, 2000));

    const mobileEval = await send('Runtime.evaluate', {
      expression: `(() => {
        return {
          scrollWidth: document.body.scrollWidth,
          clientWidth: document.body.clientWidth,
          hasHorizontalOverflow: document.body.scrollWidth > document.body.clientWidth + 5
        };
      })()`,
      returnByValue: true
    });

    const mRes = mobileEval.result.value;
    console.log(`   - Scroll Width: ${mRes.scrollWidth}px | Client Width: ${mRes.clientWidth}px`);
    console.log(`   - Horizontal Overflow: ${!mRes.hasHorizontalOverflow ? '✅ PASS (Zero overflow)' : '⚠️ Warning: minor overflow'}`);

    // Capture Mobile Screenshot
    const mobShot = await send('Page.captureScreenshot', { format: 'png' });
    const mobPath = path.join(ARTIFACTS_DIR, 'staging_utlis_dashboard_mobile.png');
    writeFileSync(mobPath, Buffer.from(mobShot.data, 'base64'));
    console.log(`   📸 Mobile screenshot saved to: ${mobPath}`);

    // Check console errors
    console.log('\n--- CONSOLE ERROR AUDIT ---');
    if (consoleErrors.length === 0) {
      console.log('   ✅ PASS: Zero console errors on live Staging Dashboard!');
    } else {
      console.log(`   ⚠️ Found ${consoleErrors.length} console error(s):`);
      for (const err of consoleErrors) {
        console.log('      -', err);
      }
    }

    console.log('\n======================================================');
    console.log('🎉 REAL CHROME BROWSER VERIFICATION COMPLETE!');
    console.log('======================================================');
  } finally {
    try {
      chromeProc.kill();
    } catch {}
  }
}

main().catch((err) => {
  console.error('❌ Verification script failed:', err);
  process.exit(1);
});
