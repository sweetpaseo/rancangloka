/**
 * RancangLoka — Real Staging Admin Image Lab Live Browser CDP Verification
 * Comprehensive verification of Side-by-Side and Single Model Dry-Run Simulation:
 * 1. Admin authentication & page load
 * 2. Default selections: Model A = Kling Image 4.0, Model B = Seedream 5.0 Pro
 * 3. Button label: "Bandingkan Hasil"
 * 4. Side-by-Side Dry-Run simulation execution:
 *    - Exactly 2 cards render for Kling 4.0 & Seedream 5.0 Pro
 *    - Prominent warning badge: "⚠️ SIMULASI — BUKAN HASIL AI"
 *    - Image preview naturalWidth > 0, card clientWidth > 0
 *    - Cost strictly $0.0000 USD
 * 5. Mobile 375px responsive verification
 * 6. Single Model Dry-Run simulation execution
 * 7. Zero JavaScript console errors
 * 8. Screenshots captured for Desktop (1440px), Mobile (375px), and Single Model
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const STAGING_HOST = 'rancangloka-staging.chandrajoyko.workers.dev';
const TARGET_URL = `https://${STAGING_HOST}/admin/image-lab`;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_staging_image_lab_verify';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`   ✅ PASS: ${message}`);
}

async function main() {
  console.log('================================================================');
  console.log('🌐 RANCANGLOKA — REAL STAGING ADMIN IMAGE LAB CDP VERIFICATION');
  console.log(`Target: ${TARGET_URL}`);
  console.log('================================================================\n');

  console.log('--- 1. Launching Real Headless Chrome with CDP ---');
  const cdpPort = 9228;
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900'
  ]);

  const jsErrors = [];

  try {
    let target = null;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${cdpPort}/json`);
        const targets = await res.json();
        target = targets.find(t => t.type === 'page');
        if (target) break;
      } catch {
        await new Promise(r => setTimeout(r, 200));
      }
    }

    if (!target) {
      throw new Error('Failed to connect to Chrome CDP on port ' + cdpPort);
    }

    const { WebSocket } = await import('ws');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.on('open', res);
      ws.on('error', rej);
    });

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const handler = (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.id === id) {
            ws.off('message', handler);
            if (msg.error) reject(msg.error);
            else resolve(msg.result);
          }
        };
        ws.on('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    ws.on('message', async (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.method === 'Page.javascriptDialogOpening') {
          console.log(`   ℹ️ Handling JS Dialog: "${msg.params.message}" (${msg.params.type})`);
          try {
            await send('Page.handleJavaScriptDialog', { accept: true });
          } catch {}
        } else if (msg.method === 'Runtime.exceptionThrown') {
          const desc = msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text;
          console.error(`   ⚠️ Browser Exception: ${desc}`);
          jsErrors.push(desc);
        } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
          const args = msg.params.args?.map(a => a.value || a.description).join(' ');
          console.error(`   ⚠️ Console Error: ${args}`);
          jsErrors.push(args);
        }
      } catch {}
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');

    console.log('\n--- 2. Setting Authenticated Admin Session Cookie ---');
    const loginRes = await fetch(`https://${STAGING_HOST}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const setCookie = loginRes.headers.get('set-cookie');
    const adminToken = setCookie ? setCookie.split('admin_session=')[1].split(';')[0] : await createAdminSessionToken();

    await send('Network.setCookie', {
      name: 'admin_session',
      value: adminToken,
      domain: STAGING_HOST,
      path: '/',
      secure: true,
      httpOnly: true
    });
    console.log('   Admin session cookie injected.');

    console.log('\n--- 3. Navigating to Staging Admin Image Lab ---');
    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 4000));

    // Non-blocking alert override
    await send('Runtime.evaluate', {
      expression: `window.alert = function(msg) { console.log('NON_BLOCKING_ALERT:', msg); };`
    });

    // Verify initial selections and button label
    const initialCheck = await send('Runtime.evaluate', {
      expression: `({
        title: document.title,
        hasImageLabHeading: document.body.innerText.includes('Image Lab V1'),
        modelAValue: document.getElementById('model-a-select')?.value,
        modelBValue: document.getElementById('model-b-select')?.value,
        modelAText: document.getElementById('model-a-select')?.options[document.getElementById('model-a-select').selectedIndex]?.text,
        modelBText: document.getElementById('model-b-select')?.options[document.getElementById('model-b-select').selectedIndex]?.text,
        btnGenerateText: document.getElementById('btn-generate-text')?.textContent?.trim(),
        dryRunChecked: document.getElementById('dry-run-toggle')?.checked || false,
        costText: document.getElementById('cost-display')?.textContent || ''
      })`,
      returnByValue: true
    });

    const init = initialCheck.result.value;
    console.log('   Initial UI State:', JSON.stringify(init, null, 2));

    assert(init.hasImageLabHeading, 'Image Lab V1 heading is present');
    assert(init.modelAValue === 'kling-v4', 'Model A default is Kling Image 4.0');
    assert(init.modelBValue === 'bytedance/seedream/v5/pro/text-to-image', 'Model B default is Seedream 5.0 Pro');
    assert(init.btnGenerateText === 'Bandingkan Hasil', 'Button label is "Bandingkan Hasil"');
    assert(init.dryRunChecked === true, 'Dry-run toggle is checked by default');
    assert(init.costText.includes('$0.0000'), 'Estimated cost is $0.0000 USD (Dry-Run)');

    console.log('\n--- 4. Executing Side-by-Side Dry-Run Simulation ---');
    await send('Runtime.evaluate', {
      expression: `document.getElementById('btn-generate').click()`
    });

    // Wait for results section to become visible
    let sideBySideLoaded = false;
    for (let i = 0; i < 25; i++) {
      await new Promise(r => setTimeout(r, 500));
      const resCheck = await send('Runtime.evaluate', {
        expression: `({
          isResultsVisible: !document.getElementById('results-section').classList.contains('hidden'),
          resultCardsCount: document.querySelectorAll('#results-grid > div').length
        })`,
        returnByValue: true
      });
      if (resCheck.result.value.isResultsVisible && resCheck.result.value.resultCardsCount === 2) {
        sideBySideLoaded = true;
        console.log(`   Side-by-Side loaded! Found ${resCheck.result.value.resultCardsCount} comparison cards.`);
        break;
      }
    }

    assert(sideBySideLoaded, 'Side-by-Side simulation cards rendered successfully');

    // Verify comparison cards structure, badges, and image elements
    const cardsValidation = await send('Runtime.evaluate', {
      expression: `Array.from(document.querySelectorAll('#results-grid > div')).map(card => {
        const img = card.querySelector('img');
        const badge = card.innerText.includes('SIMULASI — BUKAN HASIL AI');
        return {
          modelTitle: card.querySelector('span.text-sm')?.textContent?.trim() || '',
          hasSimulationBadge: badge,
          costText: card.querySelector('span.text-emerald-700')?.textContent?.trim() || '',
          hasImg: !!img,
          naturalWidth: img?.naturalWidth || 0,
          naturalHeight: img?.naturalHeight || 0,
          cardWidth: card.clientWidth,
          cardHeight: card.clientHeight,
          imgSrcPrefix: img?.src?.slice(0, 35) || ''
        };
      })`,
      returnByValue: true
    });

    console.log('   Comparison Cards Details:', JSON.stringify(cardsValidation.result.value, null, 2));
    const [card1, card2] = cardsValidation.result.value;

    assert(card1.modelTitle.includes('Kling Image 4.0'), 'Card 1 is Kling Image 4.0');
    assert(card2.modelTitle.includes('Seedream 5.0 Pro'), 'Card 2 is Seedream 5.0 Pro');
    assert(card1.hasSimulationBadge, 'Card 1 has prominent "SIMULASI — BUKAN HASIL AI" badge');
    assert(card2.hasSimulationBadge, 'Card 2 has prominent "SIMULASI — BUKAN HASIL AI" badge');
    assert(card1.costText.includes('$0.0000'), 'Card 1 cost is $0.0000');
    assert(card2.costText.includes('$0.0000'), 'Card 2 cost is $0.0000');
    assert(card1.hasImg && card1.naturalWidth > 0, `Card 1 image rendered with naturalWidth=${card1.naturalWidth}`);
    assert(card2.hasImg && card2.naturalWidth > 0, `Card 2 image rendered with naturalWidth=${card2.naturalWidth}`);
    assert(card1.cardWidth > 200, `Card 1 dimensions valid (${card1.cardWidth}x${card1.cardHeight}px)`);
    assert(card2.cardWidth > 200, `Card 2 dimensions valid (${card2.cardWidth}x${card2.cardHeight}px)`);

    console.log('\n--- 5. Capturing Desktop 1440px Screenshot ---');
    const ssDesktop = await send('Page.captureScreenshot', { format: 'png', quality: 90 });
    const ssDesktopPath = resolve(ARTIFACTS_DIR, 'staging_image_lab_side_by_side_working.png');
    writeFileSync(ssDesktopPath, Buffer.from(ssDesktop.data, 'base64'));
    console.log(`   Saved desktop screenshot: ${ssDesktopPath}`);

    console.log('\n--- 6. Capturing Mobile 375px Screenshot ---');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 1000));
    const ssMobile = await send('Page.captureScreenshot', { format: 'png', quality: 90 });
    const ssMobilePath = resolve(ARTIFACTS_DIR, 'staging_image_lab_mobile_working.png');
    writeFileSync(ssMobilePath, Buffer.from(ssMobile.data, 'base64'));
    console.log(`   Saved mobile screenshot: ${ssMobilePath}`);

    // Reset emulation back to desktop
    await send('Emulation.clearDeviceMetricsOverride');
    await new Promise(r => setTimeout(r, 500));

    console.log('\n--- 7. Testing Single Model Dry-Run Simulation ---');
    // Switch to single model mode
    await send('Runtime.evaluate', {
      expression: `document.getElementById('tab-mode-single').click()`
    });
    await new Promise(r => setTimeout(r, 500));

    const singleModeCheck = await send('Runtime.evaluate', {
      expression: `({
        btnText: document.getElementById('btn-generate-text')?.textContent?.trim(),
        modelBVisible: !document.getElementById('model-b-container').classList.contains('hidden')
      })`,
      returnByValue: true
    });
    console.log('   Single Mode Toggle State:', JSON.stringify(singleModeCheck.result.value));
    assert(singleModeCheck.result.value.btnText === 'Generate Gambar', 'Button label updated to "Generate Gambar" in single mode');
    assert(!singleModeCheck.result.value.modelBVisible, 'Model B container is hidden in single mode');

    // Click generate in single mode
    await send('Runtime.evaluate', {
      expression: `document.getElementById('btn-generate').click()`
    });

    let singleLoaded = false;
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 500));
      const resCheck = await send('Runtime.evaluate', {
        expression: `({
          isResultsVisible: !document.getElementById('results-section').classList.contains('hidden'),
          resultCardsCount: document.querySelectorAll('#results-grid > div').length
        })`,
        returnByValue: true
      });
      if (resCheck.result.value.isResultsVisible && resCheck.result.value.resultCardsCount === 1) {
        singleLoaded = true;
        console.log(`   Single Model loaded! Found ${resCheck.result.value.resultCardsCount} preview card.`);
        break;
      }
    }
    assert(singleLoaded, 'Single model simulation rendered exactly 1 card');

    const singleCard = await send('Runtime.evaluate', {
      expression: `(() => {
        const card = document.querySelector('#results-grid > div');
        const img = card.querySelector('img');
        return {
          modelTitle: card.querySelector('span.text-sm')?.textContent?.trim() || '',
          hasSimulationBadge: card.innerText.includes('SIMULASI — BUKAN HASIL AI'),
          hasImg: !!img,
          naturalWidth: img?.naturalWidth || 0,
          costText: card.querySelector('span.text-emerald-700')?.textContent?.trim() || ''
        };
      })()`,
      returnByValue: true
    });
    console.log('   Single Model Card:', JSON.stringify(singleCard.result.value, null, 2));
    assert(singleCard.result.value.modelTitle.includes('Kling Image 4.0'), 'Single model card is Kling Image 4.0');
    assert(singleCard.result.value.hasSimulationBadge, 'Single model card has simulation badge');
    assert(singleCard.result.value.naturalWidth > 0, 'Single model image naturalWidth > 0');
    assert(singleCard.result.value.costText.includes('$0.0000'), 'Single model cost is $0.0000');

    console.log('\n--- 8. Capturing Single Model Screenshot ---');
    const ssSingle = await send('Page.captureScreenshot', { format: 'png', quality: 90 });
    const ssSinglePath = resolve(ARTIFACTS_DIR, 'staging_image_lab_single_working.png');
    writeFileSync(ssSinglePath, Buffer.from(ssSingle.data, 'base64'));
    console.log(`   Saved single model screenshot: ${ssSinglePath}`);

    console.log('\n--- 9. Verifying Zero JavaScript Console Errors ---');
    console.log(`   Captured errors count: ${jsErrors.length}`);
    if (jsErrors.length > 0) {
      console.warn('   Errors list:', jsErrors);
    }
    assert(jsErrors.length === 0, 'Zero JavaScript console errors on Staging Image Lab');

    console.log('\n================================================================');
    console.log('🎉 ALL CDP LIVE CHECKS PASSED: ZERO ERRORS & ZERO BILLABLE SPEND');
    console.log('================================================================\n');

  } finally {
    try {
      chromeProc.kill();
    } catch {}
  }
}

main().catch(err => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});
