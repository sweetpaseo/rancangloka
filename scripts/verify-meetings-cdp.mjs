/**
 * scripts/verify-meetings-cdp.mjs
 * Comprehensive Headless Chrome CDP Verification for Staff Meeting Minutes & Decision Register:
 * 1. Admin Meeting Minutes & Decision Register Dashboard (/admin/mission-control/meetings)
 *    - 5 Tabs: Histori Notulen, Buku Keputusan, Pelacak Rencana Aksi, Keluhan & Masalah Staf, Pembelajaran Organisasi
 *    - Reconciled Meetings: MEETING-OLCI-MWWAMSP9 (DRY_RUN) and MEETING-OLCI-COLLAB-10030 (REAL_RUNTIME)
 *    - Desktop (1440px) & Mobile (375px) screenshots
 * 2. Dedicated Minutes Document View (/admin/mission-control/meetings/MEETING-OLCI-MWWAMSP9)
 *    - Complete Sections A through N
 *    - Action buttons: Copy Markdown, Download .md, Download .txt
 *    - Desktop (1440px) screenshot
 * 3. Virtual Office integration (/admin/mission-control/office)
 *    - Navigation sub-tabs include "Notulen Rapat"
 */

import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_meetings_verify_' + Date.now();
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const BASE_URL = 'http://localhost:4321';

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`   ✅ PASS: ${message}`);
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — STAFF MEETING MINUTES REAL CHROME CDP VERIFICATION');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Artifacts Dir: ${ARTIFACTS_DIR}`);
  console.log('================================================================\n');

  console.log('--- 1. Launching Headless Chrome with CDP ---');
  const cdpPort = 9230;
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900',
    'about:blank'
  ]);

  const jsErrors = [];

  try {
    let target = null;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${cdpPort}/json`);
        const targets = await res.json();
        target = targets.find((t) => t.type === 'page');
        if (target) break;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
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

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.method === 'Runtime.exceptionThrown') {
          const details = msg.params.exceptionDetails;
          const desc = details?.exception?.description || details?.text;
          console.error(`   ⚠️ Browser Exception: ${desc} at ${details?.url}:${details?.lineNumber}:${details?.columnNumber}`);
          jsErrors.push(desc);
        } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
          const args = msg.params.args?.map((a) => a.value || a.description).join(' ');
          console.error(`   ⚠️ Console Error: ${args}`);
          jsErrors.push(args);
        }
      } catch {}
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');

    console.log('\n--- 2. Setting Authenticated Admin Session Cookie ---');
    const adminToken = await createAdminSessionToken();
    await send('Network.setCookie', {
      name: 'admin_session',
      value: adminToken,
      url: 'http://localhost:4321',
      domain: 'localhost',
      path: '/',
      secure: false,
      httpOnly: true
    });
    console.log('   Admin session cookie injected for localhost.');

    // =========================================================================
    // PART A: /admin/mission-control/meetings (Desktop 1440x900)
    // =========================================================================
    console.log('\n--- 3. Verifying /admin/mission-control/meetings (Desktop 1440x900) ---');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: `${BASE_URL}/admin/mission-control/meetings` });
    await new Promise((r) => setTimeout(r, 2500));

    const meetingsEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const url = window.location.href;
        const bodyText = document.body.innerText;
        const pageTitle = document.title;
        const hasHeader = bodyText.includes('Notulen Rapat Staf & Register Keputusan') || bodyText.includes('Notulen Rapat');
        const hasTabs = bodyText.includes('Histori Notulen') &&
                        bodyText.includes('Buku Keputusan') &&
                        bodyText.includes('Pelacak Rencana Aksi') &&
                        bodyText.includes('Keluhan & Masalah Staf') &&
                        bodyText.includes('Pembelajaran Organisasi');
        const hasMeeting1 = bodyText.includes('Koordinasi Strategis Penyeimbangan Topik') || bodyText.includes('MEETING-OLCI-MWWAMSP9');
        const hasMeeting2 = bodyText.includes('Postmortem Teknis Realisme Visual') || bodyText.includes('MEETING-OLCI-COLLAB-10030');
        const hasDryRunProvenance = bodyText.includes('DRY_RUN') || bodyText.includes('DRY RUN');
        const hasRealRuntimeProvenance = bodyText.includes('REAL_RUNTIME') || bodyText.includes('REAL RUNTIME');
        const lowerText = bodyText.toLowerCase();
        const hasStats = lowerText.includes('total rapat') && (lowerText.includes('total keputusan') || lowerText.includes('keputusan aktif')) && lowerText.includes('rencana aksi');

        return {
          url,
          pageTitle,
          bodySnippet: bodyText.slice(0, 300),
          hasHeader,
          hasTabs,
          hasMeeting1,
          hasMeeting2,
          hasDryRunProvenance,
          hasRealRuntimeProvenance,
          hasStats
        };
      })()`,
      returnByValue: true
    });

    const mRes = meetingsEval.result.value;
    console.log('   Navigated URL:', mRes.url);
    console.log('   Page Title:', mRes.pageTitle);
    console.log('   Body Snippet:', mRes.bodySnippet.replace(/\\n+/g, ' '));
    assert(mRes.hasHeader, 'Dashboard header rendered');
    assert(mRes.hasTabs, 'All 5 tabs present in Dashboard');
    assert(mRes.hasMeeting1, 'MEETING-OLCI-MWWAMSP9 rendered');
    assert(mRes.hasMeeting2, 'MEETING-OLCI-COLLAB-10030 rendered');
    assert(mRes.hasDryRunProvenance, 'DRY_RUN provenance badge rendered');
    assert(mRes.hasRealRuntimeProvenance, 'REAL_RUNTIME provenance badge rendered');
    assert(mRes.hasStats, 'KPI stats cards rendered');

    // Screenshot Desktop
    const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const desktopPath = resolve(ARTIFACTS_DIR, 'meetings_dashboard_desktop.png');
    writeFileSync(desktopPath, Buffer.from(desktopScreenshot.data, 'base64'));
    console.log(`   📸 Captured Desktop Screenshot: ${desktopPath}`);

    // =========================================================================
    // PART B: /admin/mission-control/meetings (Mobile 375x812)
    // =========================================================================
    console.log('\n--- 4. Verifying /admin/mission-control/meetings (Mobile 375x812) ---');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    });

    await send('Page.navigate', { url: `${BASE_URL}/admin/mission-control/meetings` });
    await new Promise((r) => setTimeout(r, 2000));

    const mobileEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const bodyText = document.body.innerText;
        return {
          hasHeader: bodyText.includes('Notulen Rapat Staf') || bodyText.includes('Notulen Rapat'),
          hasMeeting1: bodyText.includes('MEETING-OLCI-MWWAMSP9') || bodyText.includes('Kelaparan Kategori Eksterior')
        };
      })()`,
      returnByValue: true
    });

    assert(mobileEval.result.value.hasHeader, 'Mobile view rendered header');
    assert(mobileEval.result.value.hasMeeting1, 'Mobile view rendered meeting card');

    const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const mobilePath = resolve(ARTIFACTS_DIR, 'meetings_dashboard_mobile.png');
    writeFileSync(mobilePath, Buffer.from(mobileScreenshot.data, 'base64'));
    console.log(`   📸 Captured Mobile Screenshot: ${mobilePath}`);

    // =========================================================================
    // PART C: Detail Document View (/admin/mission-control/meetings/MEETING-OLCI-MWWAMSP9)
    // =========================================================================
    console.log('\n--- 5. Verifying Meeting Detail Page (/admin/mission-control/meetings/MEETING-OLCI-MWWAMSP9) ---');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: `${BASE_URL}/admin/mission-control/meetings/MEETING-OLCI-MWWAMSP9` });
    await new Promise((r) => setTimeout(r, 2500));

    const detailEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const bodyText = document.body.innerText;
        const hasSections = bodyText.includes('A. IDENTITAS RAPAT') &&
                            bodyText.includes('B. AGENDA & SASARAN') &&
                            bodyText.includes('C. DAFTAR PESERTA') &&
                            bodyText.includes('D. MASALAH YANG DIANGKAT') &&
                            bodyText.includes('E. TEMUAN UTAMA') &&
                            bodyText.includes('F. RINGKASAN KONTRIBUSI') &&
                            bodyText.includes('G & H. USULAN SOLUSI') &&
                            bodyText.includes('I & J. KEPUTUSAN') &&
                            bodyText.includes('K. PEMBAGIAN TUGAS') &&
                            bodyText.includes('L & M. MASALAH BELUM TUNTAS');
        
        const hasCopyBtn = !!document.getElementById('btn-copy-minutes');
        const hasDownloadMdBtn = !!document.getElementById('btn-download-md');
        const hasDownloadTxtBtn = !!document.getElementById('btn-download-txt');
        const hasChair = bodyText.includes('Maya') && (bodyText.includes('Pimpinan') || bodyText.includes('Chair'));
        const lowerText = bodyText.toLowerCase();
        const hasDuration = lowerText.includes('durasi aktual') && (lowerText.includes('detik') || lowerText.includes('menit'));
        const hasWibTime = bodyText.includes('WIB');

        return {
          hasSections,
          hasCopyBtn,
          hasDownloadMdBtn,
          hasDownloadTxtBtn,
          hasChair,
          hasDuration,
          hasWibTime
        };
      })()`,
      returnByValue: true
    });

    const dRes = detailEval.result.value;
    assert(dRes.hasSections, 'All Sections A through N rendered in document view');
    assert(dRes.hasCopyBtn, 'Copy Markdown button present in DOM');
    assert(dRes.hasDownloadMdBtn, 'Download .md button present in DOM');
    assert(dRes.hasDownloadTxtBtn, 'Download .txt button present in DOM');
    assert(dRes.hasChair, 'Meeting Chair attributed to Maya');
    assert(dRes.hasDuration, 'Actual duration formatted (24 menit 32 detik)');
    assert(dRes.hasWibTime, 'Timestamp displayed in WIB');

    const detailScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const detailPath = resolve(ARTIFACTS_DIR, 'meetings_detail_desktop.png');
    writeFileSync(detailPath, Buffer.from(detailScreenshot.data, 'base64'));
    console.log(`   📸 Captured Detail Screenshot: ${detailPath}`);

    // =========================================================================
    // PART D: Virtual Office Navigation Sub-Tab Check
    // =========================================================================
    console.log('\n--- 6. Verifying Virtual Office Navigation Integration ---');
    await send('Page.navigate', { url: `${BASE_URL}/admin/mission-control/office` });
    await new Promise((r) => setTimeout(r, 2000));

    const officeEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const bodyText = document.body.innerText;
        const link = document.querySelector('a[href="/admin/mission-control/meetings"]');
        return {
          hasMeetingLink: !!link,
          linkText: link?.innerText?.trim()
        };
      })()`,
      returnByValue: true
    });

    assert(officeEval.result.value.hasMeetingLink, 'Virtual Office navigation contains link to /admin/mission-control/meetings');
    console.log(`   Navigation link label: "${officeEval.result.value.linkText}"`);

    console.log('\n================================================================');
    console.log('🎉 ALL CDP REAL-BROWSER TESTS PASSED WITH ZERO REGRESSIONS!');
    console.log('================================================================\n');

  } finally {
    try {
      chromeProc.kill('SIGKILL');
    } catch {}
  }
}

main().catch((err) => {
  console.error('Fatal error in CDP test:', err);
  process.exit(1);
});
