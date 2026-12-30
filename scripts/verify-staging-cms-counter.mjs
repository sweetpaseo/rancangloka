/**
 * RancangLoka — Real Staging CMS Editor Counter & SEO Score Verification
 * 
 * Verifies live on https://rancangloka-staging.chandrajoyko.workers.dev/admin/posts/10018
 * 1. Admin authentication & page load
 * 2. Word count initialization (must be > 0 Kata)
 * 3. SEO score initialization (must be > 0%, e.g. 100%)
 * 4. Immediate response upon editing Markdown without saving
 * 5. Visual Magazine 5 slots integrity
 * 6. Zero JavaScript console errors
 * 7. Zero Staging D1 database mutation (before vs after check)
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const STAGING_HOST = 'rancangloka-staging.chandrajoyko.workers.dev';
const ARTICLE_ID = 10018;
const TARGET_URL = `https://${STAGING_HOST}/admin/posts/${ARTICLE_ID}`;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_staging_cms_counter_verify';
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
  console.log('🌐 RANCANGLOKA — REAL STAGING CMS EDITOR LIVE CDP VERIFICATION');
  console.log(`Target: ${TARGET_URL}`);
  console.log('================================================================\n');

  // 1. Pre-flight: Query D1 state for Article #10018 before test
  console.log('--- 1. Pre-flight Staging Admin Preview Fetch ---');
  const adminToken = await createAdminSessionToken();
  const previewResBefore = await fetch(`https://${STAGING_HOST}/admin/preview/memilih-waterproofing-dak-beton-rumah-bocor?mode=reader`, {
    headers: { 'Cookie': `admin_session=${adminToken}` }
  });
  const previewHtmlBefore = await previewResBefore.text();
  const contentHashBefore = previewHtmlBefore.length;
  console.log(`   Preview Article #10018 Status: ${previewResBefore.status}, Payload length: ${contentHashBefore} bytes`);
  assert(previewResBefore.status === 200, 'Staging reader preview returns HTTP 200');

  // 2. Launch real Headless Chrome with CDP
  console.log('\n--- 2. Launching Real Headless Chrome with CDP ---');
  const cdpPort = 9226;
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
    // Wait for CDP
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

    // Listen to console and runtime exceptions
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.method === 'Runtime.exceptionThrown') {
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

    // 3. Set authenticated admin session cookie
    console.log('\n--- 3. Setting Authenticated Admin Session Cookie ---');
    const adminToken = await createAdminSessionToken();
    await send('Network.setCookie', {
      name: 'admin_session',
      value: adminToken,
      domain: STAGING_HOST,
      path: '/',
      secure: true,
      httpOnly: true
    });
    console.log('   Admin session cookie injected into Chrome CDP context.');

    // 4. Navigate to Staging Admin Article #10018
    console.log(`\n--- 4. Navigating to ${TARGET_URL} ---`);
    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 3000)); // Allow hydration & initial calculations

    // 5. Verify Initial Calculations on Real Staging Editor
    console.log('\n--- 5. Evaluating Staging Editor Initial State ---');
    const initEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const wordCountEl = document.getElementById('word-count');
        const seoScoreEl = document.getElementById('seo-score-badge');
        const descCharCountEl = document.getElementById('desc-char-count');
        const titleInput = document.getElementById('post-title');
        const contentMd = document.getElementById('post-content-md');
        const descInput = document.getElementById('post-description');
        const keywordInput = document.getElementById('post-keyword');
        const takeawaysInput = document.getElementById('post-key-takeaways');
        const coverUrlInput = document.getElementById('post-cover-url');

        // Visual Magazine Slots
        const vmContainer = document.getElementById('visual-magazine-slots-container');
        const coverThumb = document.getElementById('vm-cover-thumb');
        const inlineCards = document.querySelectorAll('.inline-slot-card');

        // Checklist items
        const chkTitle = document.getElementById('chk-title')?.querySelector('.chk-icon')?.textContent;
        const chkKeyword = document.getElementById('chk-keyword')?.querySelector('.chk-icon')?.textContent;
        const chkDesc = document.getElementById('chk-desc')?.querySelector('.chk-icon')?.textContent;
        const chkCover = document.getElementById('chk-cover')?.querySelector('.chk-icon')?.textContent;
        const chkContent = document.getElementById('chk-content')?.querySelector('.chk-icon')?.textContent;
        const chkTakeaways = document.getElementById('chk-takeaways')?.querySelector('.chk-icon')?.textContent;

        const actualWordsInTextarea = contentMd?.value?.trim().split(/\\s+/).filter(Boolean).length || 0;

        return {
          titleValue: titleInput?.value,
          actualWordsInTextarea,
          wordCountText: wordCountEl?.innerText,
          seoScoreText: seoScoreEl?.innerText,
          descCharCountText: descCharCountEl?.innerText,
          descLength: descInput?.value?.length || 0,
          vm: {
            containerExists: Boolean(vmContainer),
            hasCover: Boolean(coverThumb),
            inlineSlotsCount: inlineCards.length,
            totalSlots: (coverThumb ? 1 : 0) + inlineCards.length
          },
          checklist: { chkTitle, chkKeyword, chkDesc, chkCover, chkContent, chkTakeaways }
        };
      })()`,
      returnByValue: true
    });

    const init = initEval.result.value;
    console.log(`   Article Title: "${init.titleValue}"`);
    console.log(`   Actual Markdown Words in Textarea: ${init.actualWordsInTextarea}`);
    console.log(`   Word Count UI Element: "${init.wordCountText}" Kata`);
    console.log(`   Realtime SEO Score UI Element: "${init.seoScoreText}"`);
    console.log(`   Meta Description Char Count UI: ${init.descCharCountText} / 160 (Actual: ${init.descLength})`);
    console.log(`   Checklist Icons:`, init.checklist);
    console.log(`   Visual Magazine Slots: Cover: ${init.vm.hasCover}, Inline: ${init.vm.inlineSlotsCount}, Total: ${init.vm.totalSlots}`);

    assert(init.wordCountText !== '0' && parseInt(init.wordCountText, 10) > 500, `Word count initialized to non-zero (${init.wordCountText} Kata)`);
    assert(parseInt(init.wordCountText, 10) === init.actualWordsInTextarea, `Word count matches actual textarea words (${init.wordCountText} === ${init.actualWordsInTextarea})`);
    assert(init.seoScoreText !== '0%' && parseInt(init.seoScoreText, 10) >= 80, `SEO score initialized correctly (${init.seoScoreText})`);
    assert(init.vm.totalSlots === 5, `Visual Magazine displays all 5 canonical slots (Cover + 4 Inline)`);

    // Capture Initial Screenshot
    const ss1 = await send('Page.captureScreenshot', { format: 'png' });
    const ss1Path = resolve(ARTIFACTS_DIR, 'staging_editor_art10018_initial.png');
    writeFileSync(ss1Path, Buffer.from(ss1.data, 'base64'));
    console.log(`   📸 Captured Initial Staging Screenshot: ${ss1Path}`);

    // 6. Edit Markdown WITHOUT Saving & Verify Immediate Dynamic Response
    console.log('\n--- 6. Editing Markdown in Browser WITHOUT Saving ---');
    const editEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const contentMd = document.getElementById('post-content-md');
        const originalContent = contentMd.value;
        
        // Append 50 words to simulate authoring / editing
        const addition = '\\n\\nCatatan editorial tambahan pengujian live: Penerapan waterproofing dak beton memerlukan ketelitian ekstra pada detail chamfer sudut parapet dan persiapan substrat beton agar lapisan kedap air dapat merekat sempurna tanpa adanya gelembung udara mikro atau retakan rambut yang berpotensi memicu kebocoran saat musim hujan tiba di wilayah tropis Indonesia.';
        contentMd.value = originalContent + addition;
        
        // Dispatch input event
        contentMd.dispatchEvent(new Event('input', { bubbles: true }));

        const updatedWordCount = document.getElementById('word-count')?.innerText;
        const updatedScore = document.getElementById('seo-score-badge')?.innerText;

        return {
          originalWords: originalContent.trim().split(/\\s+/).filter(Boolean).length,
          newWordsInTextarea: contentMd.value.trim().split(/\\s+/).filter(Boolean).length,
          updatedWordCount,
          updatedScore
        };
      })()`,
      returnByValue: true
    });

    const edit = editEval.result.value;
    console.log(`   Original Words: ${edit.originalWords}`);
    console.log(`   Expected New Words: ${edit.newWordsInTextarea}`);
    console.log(`   Updated Word Count UI: "${edit.updatedWordCount}" Kata`);
    console.log(`   Updated SEO Score UI: "${edit.updatedScore}"`);

    assert(parseInt(edit.updatedWordCount, 10) === edit.newWordsInTextarea, `Word count immediately updated on input (${edit.updatedWordCount} === ${edit.newWordsInTextarea})`);
    assert(parseInt(edit.updatedWordCount, 10) > edit.originalWords, `Word count increased after adding text`);

    // Capture Edited Screenshot
    const ss2 = await send('Page.captureScreenshot', { format: 'png' });
    const ss2Path = resolve(ARTIFACTS_DIR, 'staging_editor_art10018_edited.png');
    writeFileSync(ss2Path, Buffer.from(ss2.data, 'base64'));
    console.log(`   📸 Captured Edited Staging Screenshot: ${ss2Path}`);

    // 7. Verify Zero JavaScript Console Errors
    console.log('\n--- 7. Verifying Browser JavaScript Console Health ---');
    console.log(`   Total JS Errors Captured: ${jsErrors.length}`);
    if (jsErrors.length > 0) {
      console.error('   JS Errors:', jsErrors);
    }
    assert(jsErrors.length === 0, 'Zero browser JavaScript console errors or unhandled exceptions');

    // 8. Navigate AWAY without clicking Save
    console.log('\n--- 8. Navigating Away WITHOUT Saving ---');
    await send('Page.navigate', { url: `https://${STAGING_HOST}/admin/posts` });
    await new Promise(r => setTimeout(r, 2000));
    console.log('   Navigated back to /admin/posts without saving.');

    // 9. Post-flight: Confirm NO Article Data Was Modified in Staging D1
    console.log('\n--- 9. Confirming Zero Mutation on Staging Article Data ---');
    const previewResAfter = await fetch(`https://${STAGING_HOST}/admin/preview/memilih-waterproofing-dak-beton-rumah-bocor?mode=reader`, {
      headers: { 'Cookie': `admin_session=${adminToken}` }
    });
    const previewHtmlAfter = await previewResAfter.text();
    const contentHashAfter = previewHtmlAfter.length;
    console.log(`   Preview Article #10018 Status: ${previewResAfter.status}, Payload length: ${contentHashAfter} bytes`);

    assert(contentHashBefore === contentHashAfter, `Article preview length in Staging remains unchanged (${contentHashBefore} === ${contentHashAfter})`);
    assert(previewHtmlAfter.includes('Waterproofing Dak Beton'), 'Article content remains intact');

    ws.close();
    chromeProc.kill();

    console.log('\n================================================================');
    console.log('🎉 ALL 9 REAL STAGING CMS EDITOR CHECKS PASSED 100%!');
    console.log('================================================================');

  } catch (err) {
    console.error('Staging verification error:', err);
    chromeProc.kill();
    process.exit(1);
  }
}

main();
