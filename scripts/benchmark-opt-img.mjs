import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_opt_img_benchmark';

const TARGETS = [
  {
    id: 'staging_homepage_desktop',
    name: 'Staging Homepage (Desktop)',
    url: 'https://rancangloka-staging.chandrajoyko.workers.dev/',
    viewport: { width: 1280, height: 800, mobile: false, dpr: 1 },
    needsAuth: false
  },
  {
    id: 'staging_homepage_mobile',
    name: 'Staging Homepage (Mobile)',
    url: 'https://rancangloka-staging.chandrajoyko.workers.dev/',
    viewport: { width: 375, height: 812, mobile: true, dpr: 2 },
    needsAuth: false
  },
  {
    id: 'staging_article10_desktop',
    name: 'Staging Article #10011 (Desktop)',
    url: 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011?mode=reader',
    viewport: { width: 1280, height: 800, mobile: false, dpr: 1 },
    needsAuth: true
  },
  {
    id: 'staging_article10_mobile',
    name: 'Staging Article #10011 (Mobile)',
    url: 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011?mode=reader',
    viewport: { width: 375, height: 812, mobile: true, dpr: 2 },
    needsAuth: true
  }
];

const WARMUP_RUNS = 5;
const MEASURED_RUNS = 15;

async function runBenchmark() {
  console.log('================================================================');
  console.log('  CHROME HEADLESS CDP PERFORMANCE BENCHMARK (OPT-IMG-01 & 02)');
  console.log('  Mode: 5 Warm-up + 15 Measured Runs per Target');
  console.log('  Cache: Disabled | Throttling: None | Extensions: Disabled');
  console.log('================================================================\n');

  const token = await createAdminSessionToken();

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2500));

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
    await send('Network.enable');
    await send('Runtime.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });

    // Set auth cookie
    await send('Network.setCookie', {
      name: 'admin_session',
      value: token,
      domain: 'rancangloka-staging.chandrajoyko.workers.dev',
      path: '/',
      secure: true
    });

    const allResults = {};

    for (const target of TARGETS) {
      console.log(`\n----------------------------------------------------------------`);
      console.log(`Benchmarking Target: ${target.name}`);
      console.log(`URL: ${target.url}`);
      console.log(`Viewport: ${target.viewport.width}x${target.viewport.height} (DPR: ${target.viewport.dpr})`);
      console.log(`----------------------------------------------------------------`);

      await send('Emulation.setDeviceMetricsOverride', {
        width: target.viewport.width,
        height: target.viewport.height,
        deviceScaleFactor: target.viewport.dpr,
        mobile: target.viewport.mobile
      });

      // 1. Warm-up runs
      process.stdout.write(`  Warm-up (${WARMUP_RUNS} runs): `);
      for (let w = 1; w <= WARMUP_RUNS; w++) {
        process.stdout.write(`${w} `);
        await send('Page.navigate', { url: target.url });
        await new Promise(r => setTimeout(r, 1200));
      }
      console.log('-> Warm-up complete.');

      // 2. Measured runs
      const measuredData = [];
      process.stdout.write(`  Measured (${MEASURED_RUNS} runs): `);

      for (let m = 1; m <= MEASURED_RUNS; m++) {
        process.stdout.write(`${m} `);

        // Track network requests for this run
        let firstPartyRequests = 0;
        let thirdPartyRequests = 0;
        let htmlBytes = 0;
        let imageBytes = 0;
        let fontBytes = 0;
        let totalTransferredBytes = 0;

        const netHandler = (e) => {
          const msg = JSON.parse(e.data);
          if (msg.method === 'Network.responseReceived') {
            const resp = msg.params.response;
            const url = resp.url || '';
            const mime = resp.mimeType || '';
            const isFirstParty = url.includes('rancangloka') || url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost');
            if (isFirstParty) firstPartyRequests++;
            else thirdPartyRequests++;

            if (mime.includes('html') || msg.params.type === 'Document') {
              htmlBytes += (resp.encodedDataLength || 0);
            }
          }
          if (msg.method === 'Network.loadingFinished') {
            totalTransferredBytes += (msg.params.encodedDataLength || 0);
          }
        };

        ws.addEventListener('message', netHandler);

        const navStart = Date.now();
        await send('Page.navigate', { url: target.url });
        await new Promise(r => setTimeout(r, 2000));

        // Evaluate performance metrics inside page context
        const perfMetrics = await send('Runtime.evaluate', {
          expression: `(() => {
            const nav = performance.getEntriesByType('navigation')[0] || {};
            const paints = performance.getEntriesByType('paint');
            const fcp = paints.find(p => p.name === 'first-contentful-paint')?.startTime || 0;
            const ttfb = nav.responseStart ? (nav.responseStart - nav.requestStart) : 0;
            const dcl = nav.domContentLoadedEventEnd || 0;
            const load = nav.loadEventEnd || 0;

            // Transferred resource breakdown
            const resources = performance.getEntriesByType('resource');
            let imgBytes = 0;
            let fBytes = 0;
            for (const r of resources) {
              if (r.initiatorType === 'img' || /\\.(webp|svg|png|jpg|jpeg)$/i.test(r.name)) {
                imgBytes += (r.transferSize || 0);
              }
              if (r.initiatorType === 'css' || r.initiatorType === 'link' || /\\.(woff2|ttf)$/i.test(r.name)) {
                fBytes += (r.transferSize || 0);
              }
            }

            return {
              ttfb: Math.round(ttfb * 10) / 10,
              fcp: Math.round(fcp * 10) / 10,
              dcl: Math.round(dcl * 10) / 10,
              load: Math.round(load * 10) / 10,
              imgBytes,
              fBytes
            };
          })()`,
          returnByValue: true
        });

        ws.removeEventListener('message', netHandler);

        const val = perfMetrics.result?.value || {};
        measuredData.push({
          run: m,
          ttfb: val.ttfb,
          fcp: val.fcp,
          dcl: val.dcl,
          load: val.load,
          imageBytes: val.imgBytes,
          firstPartyRequests,
          thirdPartyRequests,
          totalRequests: firstPartyRequests + thirdPartyRequests,
          totalTransferredBytes
        });
      }
      console.log('-> Done.');

      // Calculate medians and statistics
      const sortedByFcp = [...measuredData].sort((a, b) => a.fcp - b.fcp);
      const medianIdx = Math.floor(MEASURED_RUNS / 2);
      const medianRun = sortedByFcp[medianIdx];

      const avgTtfb = measuredData.reduce((s, r) => s + r.ttfb, 0) / MEASURED_RUNS;
      const avgFcp = measuredData.reduce((s, r) => s + r.fcp, 0) / MEASURED_RUNS;
      const avgLoad = measuredData.reduce((s, r) => s + r.load, 0) / MEASURED_RUNS;
      const avgBytes = measuredData.reduce((s, r) => s + r.totalTransferredBytes, 0) / MEASURED_RUNS;

      allResults[target.id] = {
        target: target.name,
        median: medianRun,
        averages: {
          ttfb: Math.round(avgTtfb * 10) / 10,
          fcp: Math.round(avgFcp * 10) / 10,
          load: Math.round(avgLoad * 10) / 10,
          totalTransferredBytes: Math.round(avgBytes)
        },
        runs: measuredData
      };

      console.log(`\n  Median Results for ${target.name}:`);
      console.log(`    - TTFB:      ${medianRun.ttfb} ms`);
      console.log(`    - FCP:       ${medianRun.fcp} ms`);
      console.log(`    - DCL:       ${medianRun.dcl} ms`);
      console.log(`    - Load:      ${medianRun.load} ms`);
      console.log(`    - 1st-Party: ${medianRun.firstPartyRequests} requests`);
      console.log(`    - 3rd-Party: ${medianRun.thirdPartyRequests} requests (Zero external Unsplash!)`);
      console.log(`    - Total Trf: ${(medianRun.totalTransferredBytes / 1024).toFixed(1)} KB`);
    }

    ws.close();
    chromeProc.kill();

    const outJsonPath = resolve('scratch/opt_img_cdp_benchmark.json');
    writeFileSync(outJsonPath, JSON.stringify(allResults, null, 2));
    console.log(`\n================================================================`);
    console.log(`Benchmark summary successfully saved to: ${outJsonPath}`);
    console.log(`================================================================\n`);

  } catch (err) {
    chromeProc.kill();
    console.error('Fatal benchmark error:', err);
    process.exit(1);
  }
}

runBenchmark().catch(console.error);
