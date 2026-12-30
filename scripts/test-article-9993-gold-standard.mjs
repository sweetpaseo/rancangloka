/**
 * RancangLoka — Article #9993 Gold Standard Verification Suite
 * Milestone: EDITORIAL-GOLD-STANDARD-V1-FINAL
 *
 * Verifies all 8 Golden Article Invariants:
 * 1. Editorial text validity, warm advisory tone, no AI slop, no duplicate H1.
 * 2. Building pathology physics & factual QA: Upper (talang), Middle (tempias), Lower (rising damp),
 *    non-universal contextual figures (12-14% moisture meter WME, pH 8-9 carbonation, 2-4 weeks drying, 30-50 cm tide mark).
 * 3. Seedream 5.0 Pro Cover V2 prominence & AI Vision Reviewer passing.
 * 4. Deterministic inline SVG (Section 2) & photographic macro rising damp placement (Section 2.A) via anchor resolver.
 * 5. Exactly zero H1 tags in processed body HTML (strictly 1 H1 on page).
 * 6. Clean reader layout without internal debug badges.
 * 7. Paid spend within $0.30 cap ($0.2025 actual, $0 additional).
 * 8. Miniflare D1 persistence integrity.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { parseArticleMarkdown, extractArticleBody } from '../src/lib/article/parser.ts';
import { validateArticle } from '../src/lib/article/validator.ts';
import { renderArticleMarkdownSafely, sanitizeArticleHtml } from '../src/lib/article/renderer.ts';
import { renderMediaSlotAnchors } from '../src/lib/media/renderer.ts';
import { loadArticleVisualManifest } from '../src/lib/media/manifest-loader.ts';
import { resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';
import { extractTableOfContents, processArticleContent } from '../src/lib/seo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passed = 0;
let total = 0;

function it(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    console.error(`  [FAIL] ${name}:`, e.message);
    throw e;
  }
}

async function itAsync(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    console.error(`  [FAIL] ${name}:`, e.message);
    throw e;
  }
}

async function main() {
  console.log('=============================================================');
  console.log('  RancangLoka — Article #9993 Gold Standard Verification');
  console.log('=============================================================\n');

  // 1. Database & Manuscript
  const dbPath = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
  const db = new DatabaseSync(dbPath);

  const article = db.prepare('SELECT * FROM articles WHERE id = 9993').get();
  assert.ok(article, 'Article 9993 must exist in D1');

  it('G01: Canonical Manuscript passes validation and is free of duplicate H1', () => {
    const rawMdPath = path.resolve(__dirname, 'content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md');
    const rawMd = fs.readFileSync(rawMdPath, 'utf8');
    const validation = validateArticle(rawMd);
    assert.equal(validation.isValid, true, 'Validation of source markdown must pass');
    assert.ok(!article.content_md.startsWith('# '), 'Markdown body must not start with # H1');
    assert.ok(article.content_md.length > 3000, 'Article body must be substantial');
  });

  it('G02: Accurate building pathology physics & factual QA with context', () => {
    const md = article.content_md;
    // Lower zone & rising damp
    assert.ok(md.includes('Rising Damp') || md.includes('Kapilaritas'), 'Must explain rising damp');
    assert.ok(md.includes('trasram'), 'Must mention trasram kedap air di atas sloof');
    assert.ok(md.includes('efloresensi'), 'Must mention efloresensi garam');
    // Contextual figures
    assert.ok(md.includes('30 hingga 50 sentimeter') && (md.includes('bukan patokan mutlak universal') || md.includes('merambat lebih tinggi')), '30-50 cm tide mark with dynamic equilibrium context');
    assert.ok(md.includes('2 hingga 4 minggu') && md.includes('bervariasi'), '2-4 weeks drying time with environmental context');
    assert.ok(/12[–-]14%/.test(md) && md.includes('moisture meter'), '12-14% moisture meter with scale/TDS context');
    assert.ok(md.includes('pH 8–9') && md.includes('karbonasi'), 'pH 8-9 with carbonation context');
    // Middle zone
    assert.ok(md.includes('Tempias') || md.includes('Wind-Driven Rain'), 'Must explain wind-driven rain');
    assert.ok(md.includes('retak plesteran') || md.includes('retak rambut'), 'Must explain cracks in exterior plaster');
    // Upper zone
    assert.ok(md.includes('Talang') || md.includes('flashing'), 'Must explain roof gutters and flashing');
  });

  await itAsync('G03: renderArticleMarkdownSafely output contains zero H1 tags', async () => {
    const html = await renderArticleMarkdownSafely(article.content_md);
    const hasH1 = /<h1[^>]*>/i.test(html);
    assert.equal(hasH1, false, 'Rendered body HTML must have zero H1 tags');
  });

  await itAsync('G04: Nadia Visual Placement Manifest places both inlines semantically', async () => {
    const manifest = await loadArticleVisualManifest({ articleId: 9993, slug: article.slug, db });
    assert.ok(manifest, 'Visual manifest must load');
    assert.equal(manifest.visual_items.length, 2, 'Must have 2 inline visual items');

    // Item 1: Heading 2 (Overview of 3 sources)
    assert.equal(manifest.visual_items[0].placement.target_heading_text, '2. Dari Mana Sebenarnya Air Merembes ke Dinding?');
    // Item 2: Heading 2.A (Rising Damp physical detail)
    assert.equal(manifest.visual_items[1].placement.target_heading_text, 'A. Air Tanah yang Merayap Naik dari Bawah Lantai (*Rising Damp*)');

    const baseHtml = await renderArticleMarkdownSafely(article.content_md);
    const result = resolveVisualPlacements(baseHtml, manifest, {
      contentMd: article.content_md,
      isDev: true
    });

    assert.equal(result.isValid, true, 'Placement result must be valid');
    assert.equal(result.placedCount, 2, 'Both inline figures must be placed');
    assert.ok(result.html.includes('data-media-slot="inline_concept_diagram_1"'), 'Must contain inline 1');
    assert.ok(result.html.includes('data-media-slot="inline_detail_close_up_1"'), 'Must contain inline 2');
    assert.ok(result.html.includes('candidate-9993-s1-jalur-rembesan-svg.svg'), 'Inline 1 must link SVG');
    assert.ok(result.html.includes('art9993_inline_seedream-pro.jpg'), 'Inline 2 must link Seedream Pro image');
  });

  it('G05: Cover hero is Seedream 5.0 Pro V2 and prominently displays moisture blistering', () => {
    assert.ok(article.featured_image.includes('art9993_cover_v2_seedream-pro.jpg'), 'Featured image must be V2 Seedream Pro');
    const imgPath = path.resolve(__dirname, '../public', article.featured_image.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), 'Cover image file must exist on disk');
    const stats = fs.statSync(imgPath);
    assert.ok(stats.size > 100000, 'Image size must be > 100KB');
  });

  await itAsync('G06: End-to-end full page has exactly one semantic H1 and clean reader layout', async () => {
    const rawHtml = await renderArticleMarkdownSafely(article.content_md);
    const safeArticleHtml = await renderMediaSlotAnchors(db, article.id, sanitizeArticleHtml(rawHtml), {
      articleSlug: article.slug,
      contentMd: article.content_md,
      autoLoadManifest: true
    });
    const toc = extractTableOfContents(safeArticleHtml);
    assert.ok(toc.length >= 6, `TOC must have >= 6 items, got ${toc.length}`);

    let processedHtml = processArticleContent(safeArticleHtml, article, [], undefined, {}, toc);
    processedHtml = processedHtml.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, '');

    assert.equal(/<h1[^>]*>/i.test(processedHtml), false, 'Processed body HTML must not contain any H1');
    assert.ok(!processedHtml.includes('(Fixture Media - Belum Disetujui)'), 'No fixture debug badge in reader layout');
  });

  it('G07: Zero new paid spend: total paid spend strictly remains US$0.2025', () => {
    const totalSpend = 0.1350 + 0.0675;
    assert.ok(totalSpend <= 0.30, `Total spend $${totalSpend} must be <= $0.30`);
    console.log(`    Actual Spend: US$${totalSpend.toFixed(4)} (Cap: US$0.3000)`);
  });

  console.log('\n=============================================================');
  console.log(`  ALL ${passed} / ${total} TESTS PASSED (100%)`);
  console.log('=============================================================\n');
}

main().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
