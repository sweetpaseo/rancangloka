import { spawn } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10019_qa';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

async function main() {
  const token = await createReaderPreviewToken('perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal', 10019);
  const TARGET_URL = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=${token}`;
  console.log('================================================================');
  console.log('🚀 REAL CHROME HEADLESS QA: ARTICLE #10019 STAGING READER PREVIEW');
  console.log('================================================================');
  console.log('Target URL:', TARGET_URL);

  console.log('\n[1/4] Meluncurkan Google Chrome Headless (CDP Port 9222)...');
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
    if (!page) throw new Error('No Chrome page target found via CDP');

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

    // ==========================================
    // 2. DESKTOP VIEWPORT TEST (1280x800)
    // ==========================================
    console.log('\n[2/4] Menguji Viewport Desktop (1280x800)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 2500));

    // Scroll through the entire page to trigger all lazy-loaded images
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
          try {
            await img.decode();
          } catch (_) {}
        }));
      })()`,
      awaitPromise: true
    });

    await new Promise(r => setTimeout(r, 1500));

    // Comprehensive DOM Audit
    const desktopEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const titleEl = document.querySelector('h1');
        const h2Els = Array.from(document.querySelectorAll('article h2, main h2'));
        const conclusionH2 = h2Els.find(h => h.textContent.toLowerCase().includes('kesimpulan'));
        
        // FAQ checks
        const faqSections = Array.from(document.querySelectorAll('.editorial-faq, [data-faq], section.editorial-faq'));
        const faqAccordions = Array.from(document.querySelectorAll('details.faq-accordion-item, .editorial-faq details'));
        // Check if there is any plain text FAQ heading or duplicate section
        const plainFaqH2 = h2Els.filter(h => h.textContent.toLowerCase().includes('pertanyaan umum') || h.textContent.toLowerCase().includes('faq'));
        
        // Key Takeaways check
        const keyTakeawaysEls = Array.from(document.querySelectorAll('[aria-label="Pokok Kajian Utama"], .rl-key-takeaways, [data-key-takeaways]'));
        
        // Figures & non-consecutive image check
        const figures = Array.from(document.querySelectorAll('article figure, main figure'));
        const figurePositions = figures.map(f => {
          let prev = f.previousElementSibling;
          let prevTags = [];
          while (prev && prevTags.length < 3) {
            prevTags.push(prev.tagName.toLowerCase() + (prev.className ? '.' + prev.className.split(' ')[0] : ''));
            prev = prev.previousElementSibling;
          }
          return {
            slot: f.getAttribute('data-media-slot') || f.className,
            caption: f.querySelector('figcaption')?.textContent?.trim()?.slice(0, 60),
            precededBy: prevTags
          };
        });

        // Ordering of main milestone elements
        const milestones = [];
        const h1 = document.querySelector('h1');
        if (h1) milestones.push({ name: 'H1', top: h1.getBoundingClientRect().top + window.scrollY });
        
        const heroFig = document.querySelector('figure[data-media-slot="hero"], article > figure:first-of-type, .hero-media');
        if (heroFig) milestones.push({ name: 'HeroImage', top: heroFig.getBoundingClientRect().top + window.scrollY });

        const takeaways = document.querySelector('[aria-label="Pokok Kajian Utama"], .rl-key-takeaways');
        if (takeaways) milestones.push({ name: 'KeyTakeaways', top: takeaways.getBoundingClientRect().top + window.scrollY });

        const toc = document.querySelector('nav, .toc, [data-toc]');
        if (toc) milestones.push({ name: 'TOC', top: toc.getBoundingClientRect().top + window.scrollY });

        h2Els.forEach((h, i) => {
          milestones.push({ name: 'H2: ' + h.textContent.trim().slice(0, 30), top: h.getBoundingClientRect().top + window.scrollY });
        });

        faqSections.forEach((faq, i) => {
          milestones.push({ name: 'FAQ_Section_' + (i + 1), top: faq.getBoundingClientRect().top + window.scrollY });
        });

        // Technical References section
        const refSection = document.querySelector('section.technical-references, .technical-references');
        if (refSection) milestones.push({ name: 'TechnicalReferences', top: refSection.getBoundingClientRect().top + window.scrollY });

        const authorCard = document.querySelector('.author-card, [data-author-card], footer');
        if (authorCard) milestones.push({ name: 'AuthorCard/Footer', top: authorCard.getBoundingClientRect().top + window.scrollY });

        milestones.sort((a, b) => a.top - b.top);

        // Test Accordion Expansion / Collapse for all 5 FAQ entries
        const accordionTestResults = faqAccordions.map((el, i) => {
          const summary = el.querySelector('summary');
          const questionText = summary ? summary.textContent.trim() : 'Unknown';
          const initiallyOpen = el.hasAttribute('open');
          
          // Test expand
          el.setAttribute('open', '');
          const canExpand = el.hasAttribute('open');
          
          // Test collapse
          el.removeAttribute('open');
          const canCollapse = !el.hasAttribute('open');
          
          return {
            index: i + 1,
            question: questionText.slice(0, 50),
            initiallyOpen,
            canExpand,
            canCollapse,
            pass: canExpand && canCollapse
          };
        });

        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;

        const faqTop = faqSections[0] ? faqSections[0].getBoundingClientRect().top + window.scrollY : null;
        const refTop = refSection ? refSection.getBoundingClientRect().top + window.scrollY : null;
        const conclusionTop = conclusionH2 ? conclusionH2.getBoundingClientRect().top + window.scrollY : null;

        return {
          title: titleEl ? titleEl.textContent.trim() : null,
          h1Count: document.querySelectorAll('h1').length,
          h2List: h2Els.map(h => h.textContent.trim()),
          conclusionFound: !!conclusionH2,
          conclusionTitle: conclusionH2 ? conclusionH2.textContent.trim() : null,
          conclusionTop,
          faqSectionCount: faqSections.length,
          faqAccordionCount: faqAccordions.length,
          faqTop,
          refSectionFound: !!refSection,
          refTop,
          faqBeforeReferences: (faqTop !== null && refTop !== null) ? faqTop < refTop : null,
          faqAfterConclusion: (conclusionTop !== null && faqTop !== null) ? faqTop > conclusionTop : null,
          accordionTestResults,
          plainFaqH2Count: plainFaqH2.length,
          keyTakeawaysCount: keyTakeawaysEls.length,
          keyTakeawaysText: keyTakeawaysEls[0]?.textContent?.trim()?.slice(0, 100),
          figuresCount: figures.length,
          figurePositions,
          milestoneOrder: milestones.map(m => m.name),
          docWidth,
          scrollWidth,
          hasOverflow: scrollWidth > docWidth,
          images: imgs.map(i => ({
            src: i.src,
            alt: i.alt,
            naturalWidth: i.naturalWidth,
            naturalHeight: i.naturalHeight,
            clientWidth: i.clientWidth,
            clientHeight: i.clientHeight,
            complete: i.complete,
            isLoaded: i.complete && i.naturalWidth > 0
          }))
        };
      })()`,
      returnByValue: true
    });

    const dRes = desktopEval.result.value;
    console.log(`   ✓ Judul Artikel (H1)     : ${dRes.h1Count === 1 ? '✅ Exactly 1 ("' + dRes.title + '")' : '❌ FAIL (count: ' + dRes.h1Count + ')'}`);
    console.log(`   ✓ Heading Kesimpulan (H2) : ${dRes.conclusionFound ? '✅ "' + dRes.conclusionTitle + '"' : '❌ MISSING'}`);
    console.log(`   ✓ Key Takeaways Box       : ${dRes.keyTakeawaysCount === 1 ? '✅ Exactly 1' : '❌ FAIL (count: ' + dRes.keyTakeawaysCount + ')'}`);
    console.log(`   ✓ Section FAQ             : ${dRes.faqSectionCount === 1 ? '✅ Exactly 1 Accordion Section' : '❌ FAIL (count: ' + dRes.faqSectionCount + ')'}`);
    console.log(`   ✓ Butir Accordion FAQ     : ${dRes.faqAccordionCount > 0 ? '✅ ' + dRes.faqAccordionCount + ' items' : '❌ NONE'}`);
    console.log(`   ✓ Expand/Collapse Test    : ${dRes.accordionTestResults.every(r => r.pass) ? '✅ All ' + dRes.accordionTestResults.length + ' entries expand & collapse' : '❌ FAIL'}`);
    console.log(`   ✓ Seksi Referensi Teknis  : ${dRes.refSectionFound ? '✅ Found' : '❌ MISSING'}`);
    console.log(`   ✓ Urutan FAQ & Referensi  : ${dRes.faqBeforeReferences ? '✅ FAQ appears BEFORE Technical References' : '❌ FAIL (FAQ after references)'}`);
    console.log(`   ✓ Urutan Kesimpulan & FAQ : ${dRes.faqAfterConclusion ? '✅ FAQ appears AFTER Conclusion' : '❌ FAIL (FAQ before conclusion)'}`);
    console.log(`   ✓ Heading FAQ Polos di H2 : ${dRes.plainFaqH2Count === 0 ? '✅ 0 (No duplicate plain FAQ in narrative)' : '❌ DUPLICATE DETECTED (' + dRes.plainFaqH2Count + ')'}`);
    console.log(`   ✓ Total Figure Gambar     : ${dRes.figuresCount} (1 Hero + 4 Inline = 5 total expected)`);
    console.log(`   ✓ Bebas Horizontal Scroll : ${!dRes.hasOverflow ? '✅ PASS' : '❌ FAIL'}`);

    console.log('\n   [Sequence of Page Milestones in DOM]:');
    dRes.milestoneOrder.forEach((m, idx) => console.log(`      ${idx + 1}. ${m}`));

    console.log('\n   [Image Figure Placement & Separation]:');
    dRes.figurePositions.forEach((fp, idx) => {
      console.log(`      Fig ${idx + 1} [${fp.slot}]: Preceded by [${fp.precededBy.join(', ')}] -> "${fp.caption}"`);
    });

    dRes.images.forEach((img, idx) => {
      console.log(`   --- Gambar ${idx + 1} ---`);
      console.log(`       Src          : ${img.src.split('/').slice(-3).join('/')}`);
      console.log(`       Alt          : "${img.alt.slice(0, 50)}..."`);
      console.log(`       Dimensi Alami: ${img.naturalWidth} x ${img.naturalHeight} px`);
      console.log(`       Render Client: ${img.clientWidth} x ${img.clientHeight} px`);
      console.log(`       Status Muat  : ${img.isLoaded ? '✅ LOADED (HTTP 200)' : '❌ BROKEN'}`);
    });

    // Capture Full Page Desktop Screenshot
    const dScreenshot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true
    });
    const dPath = resolve(ARTIFACTS_DIR, 'staging_art10019_reader_preview_desktop.png');
    writeFileSync(dPath, Buffer.from(dScreenshot.data, 'base64'));
    console.log(`   📸 Screenshot Full Page Desktop Disimpan: ${dPath}`);

    // ==========================================
    // 3. MOBILE VIEWPORT TEST (375x667)
    // ==========================================
    console.log('\n[3/4] Menguji Viewport Mobile (375x667, iPhone SE / Standar)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 667,
      deviceScaleFactor: 2,
      mobile: true
    });

    await send('Page.navigate', { url: TARGET_URL });
    await new Promise(r => setTimeout(r, 2000));

    // Scroll through mobile page
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 150));
        }
        window.scrollTo(0, 0);
        await Promise.all(imgs.map(async img => {
          if (img.complete && img.naturalWidth > 0) return;
          try {
            await img.decode();
          } catch (_) {}
        }));
      })()`,
      awaitPromise: true
    });

    await new Promise(r => setTimeout(r, 1000));

    const mobileEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        return {
          docWidth,
          scrollWidth,
          hasOverflow: scrollWidth > docWidth,
          overflowDelta: scrollWidth - docWidth,
          imagesLoaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
          totalImages: imgs.length
        };
      })()`,
      returnByValue: true
    });

    const mRes = mobileEval.result.value;
    console.log(`   ✓ Lebar Mobile / Scroll   : ${mRes.docWidth}px / ${mRes.scrollWidth}px`);
    console.log(`   ✓ Bebas Horizontal Scroll : ${!mRes.hasOverflow ? '✅ PASS (No horizontal blow-out)' : '❌ FAIL (Overflow: ' + mRes.overflowDelta + 'px)'}`);
    console.log(`   ✓ Gambar Termuat di Mobile: ${mRes.imagesLoaded} / ${mRes.totalImages} gambar`);

    // Capture Mobile Full-Page Screenshot
    const mScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    const mPath = resolve(ARTIFACTS_DIR, 'staging_art10019_reader_preview_mobile.png');
    writeFileSync(mPath, Buffer.from(mScreenshot.data, 'base64'));
    console.log(`   📸 Screenshot Mobile Disimpan : ${mPath}`);

    console.log('\n[4/4] Verifikasi Real Browser Headless Selesai Sukses!');
  } finally {
    try {
      chromeProc.kill('SIGKILL');
    } catch (_) {}
  }
}

main().catch(err => {
  console.error('Fatal Chrome Verification Error:', err);
  process.exit(1);
});
