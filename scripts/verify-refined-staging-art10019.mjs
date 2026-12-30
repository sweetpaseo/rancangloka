import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const previewUrl = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoicGVyYmFuZGluZ2FuLWdpcHN1bS12cy1wYXBhbi1zZW1lbi1ncmMta2Fsc2lib2FyZC1ydW1haC10aW5nZ2FsIiwiYXJ0aWNsZV9pZCI6MTAwMTksImlhdCI6MTc5NTU3ODgzMywiZXhwIjoxNzk1NjY1MjMzLCJzY29wZSI6InJlYWRfb25seSJ9.AIXnA15uyAdMWIJRjWuhVt8-yizAuTCVsEnP8DTGA2M';

async function main() {
  console.log('--- 1. VERIFYING HTTP STATUS & PAYLOAD ---');
  const res = await fetch(previewUrl);
  console.log(`HTTP Status: ${res.status}`);
  const html = await res.text();
  console.log(`HTML Payload Length: ${html.length} chars`);

  const h2s = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/gi) || [];
  console.log(`\nH2 Headings in DOM (${h2s.length}):`);
  for (const h of h2s) {
    console.log(`  • ${h.replace(/<[^>]+>/g, '').trim()}`);
  }

  const figures = html.match(/<figure[^>]*>/gi) || [];
  console.log(`\nFigures count in DOM: ${figures.length}`);

  const details = html.match(/<details[^>]*>/gi) || [];
  console.log(`FAQ Details count in DOM: ${details.length}`);

  console.log('\n--- 2. HEADLESS CHROME CDP SCREENSHOT VERIFICATION ---');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  // Desktop
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto(previewUrl, { waitUntil: 'networkidle2', timeout: 60000 });
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  console.log(`Desktop (1280x800) Horizontal Overflow: ${desktopOverflow ? '❌ OVERFLOW' : '✅ 0 OVERFLOW'}`);

  const desktopScreenshot = path.resolve('storage/masters/art10019/refined_desktop.png');
  await page.screenshot({ path: desktopScreenshot, fullPage: false });
  console.log(`Saved Desktop Screenshot to: ${desktopScreenshot}`);

  // Mobile
  await page.setViewport({ width: 375, height: 667, isMobile: true, hasTouch: true });
  await page.reload({ waitUntil: 'networkidle2' });
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  console.log(`Mobile (375x667) Horizontal Overflow: ${mobileOverflow ? '❌ OVERFLOW' : '✅ 0 OVERFLOW'}`);

  const mobileScreenshot = path.resolve('storage/masters/art10019/refined_mobile.png');
  await page.screenshot({ path: mobileScreenshot, fullPage: false });
  console.log(`Saved Mobile Screenshot to: ${mobileScreenshot}`);

  await browser.close();
  console.log('\n✅ Verification Complete!');
}

main().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
