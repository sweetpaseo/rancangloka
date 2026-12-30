/**
 * Regression Test: Anchor Resolver Idempotency & Figure Deduplication
 * Verifies that multiple invocations of resolveVisualPlacements never produce duplicate figures.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

import { resolveVisualPlacements, deduplicateFigures } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

console.log('================================================================');
console.log('🧪 TEST: ANCHOR RESOLVER IDEMPOTENCY & FIGURE DEDUPLICATION');
console.log('================================================================\n');

// 1. Load canonical Article #10015 manuscript
const mdPath = path.join(rootDir, 'docs/articles/10015-kompor-induksi-vs-gas.md');
const markdown = fs.readFileSync(mdPath, 'utf8');
const rawHtml = await renderArticleMarkdownSafely(markdown);

const mockManifest = {
  manifest_version: '3.3.0_test',
  article_id: '15',
  article_slug: 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah',
  visual_items: [
    {
      visual_id: 'cand_10015_inline1',
      slot_key: 'inline_1_efficiency',
      placement: { target_heading_text: 'Apa yang perlu dibandingkan dari cara kerja kedua kompor?', position: 'after_heading' },
      storage_key: '/media/articles/10015/derivatives/art10015_inline1.webp',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'cand_10015_inline2',
      slot_key: 'inline_2_thermal_transfer',
      placement: { target_heading_text: 'Mana yang lebih efisien untuk kebutuhan memasakmu?', position: 'after_heading' },
      storage_key: '/media/articles/10015/derivatives/art10015_inline2.webp',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'cand_10015_inline3',
      slot_key: 'inline_3_safety_electrical',
      placement: { target_heading_text: 'Apa batasan dan pertimbangan keamanannya?', position: 'after_heading' },
      storage_key: '/media/articles/10015/derivatives/art10015_inline3.webp',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'cand_10015_inline4',
      slot_key: 'inline_4_pre_closing_decision',
      placement: { target_heading_text: 'Jadi, bagaimana mengambil keputusan?', position: 'before_heading' },
      storage_key: '/media/articles/10015/derivatives/art10015_inline4.webp',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ]
};

// TEST 1: First Placement Pass
console.log('--- TEST 1: First Placement Pass ---');
const pass1 = resolveVisualPlacements(rawHtml, mockManifest, { isDev: true });
console.log(`Pass 1 placedCount: ${pass1.placedCount}`);
const pass1Figures = [...pass1.html.matchAll(/<figure\b([^>]*)>([\s\S]*?)<\/figure>/gi)];
console.log(`Pass 1 total figures in HTML: ${pass1Figures.length}`);
assert.strictEqual(pass1.placedCount, 4, 'Pass 1 must place exactly 4 inlines');
assert.strictEqual(pass1Figures.length, 4, 'Pass 1 HTML must contain exactly 4 figure elements');
console.log('  ✅ Pass 1: Exactly 4 inlines placed');

// TEST 2: Second Placement Pass (Strict Idempotency)
console.log('\n--- TEST 2: Second Placement Pass (Idempotency) ---');
const pass2 = resolveVisualPlacements(pass1.html, mockManifest, { isDev: true });
console.log(`Pass 2 placedCount: ${pass2.placedCount}`);
const pass2Figures = [...pass2.html.matchAll(/<figure\b([^>]*)>([\s\S]*?)<\/figure>/gi)];
console.log(`Pass 2 total figures in HTML: ${pass2Figures.length}`);
assert.strictEqual(pass2.placedCount, 4, 'Pass 2 must report 4 inlines placed');
assert.strictEqual(pass2Figures.length, 4, 'Pass 2 HTML must still contain exactly 4 figures (ZERO duplicates)');
assert.strictEqual(pass2.html, pass1.html, 'Pass 2 HTML must be identical to Pass 1 HTML (pure idempotency)');
console.log('  ✅ Pass 2: Strictly idempotent (zero duplicate figures, identical HTML)');

// TEST 3: Preexisting Duplicate HTML Cleanup
console.log('\n--- TEST 3: Preexisting Duplicate HTML Cleanup ---');
// Intentionally duplicate figure 1 and figure 4 in the HTML
const duplicatedHtml = pass1.html.replace(
  /<figure\b[^>]*data-media-slot="inline_1_efficiency"[\s\S]*?<\/figure>/i,
  `$& $&`
);
const dupCountBefore = [...duplicatedHtml.matchAll(/<figure\b/gi)].length;
console.log(`HTML with simulated duplicate: ${dupCountBefore} figures`);
assert.strictEqual(dupCountBefore, 5, 'Must have 5 figures before cleanup');

const cleanedHtml = deduplicateFigures(duplicatedHtml);
const dupCountAfter = [...cleanedHtml.matchAll(/<figure\b/gi)].length;
console.log(`HTML after deduplicateFigures: ${dupCountAfter} figures`);
assert.strictEqual(dupCountAfter, 4, 'deduplicateFigures must eliminate duplicate to return exactly 4 figures');
console.log('  ✅ deduplicateFigures: Successfully removed duplicate figure');

// TEST 4: Third Pass on Duplicated HTML via resolveVisualPlacements
console.log('\n--- TEST 4: resolveVisualPlacements On Dirty HTML ---');
const pass3 = resolveVisualPlacements(duplicatedHtml, mockManifest, { isDev: true });
const pass3Figures = [...pass3.html.matchAll(/<figure\b/gi)];
console.log(`Pass 3 figures on dirty HTML: ${pass3Figures.length}`);
assert.strictEqual(pass3Figures.length, 4, 'resolveVisualPlacements must self-clean dirty HTML to exactly 4 figures');
console.log('  ✅ Pass 3: Self-cleans dirty HTML to exactly 4 figures');

// TEST 5: Verify Consecutive Figure Integrity
console.log('\n--- TEST 5: Verify Consecutive Figure Integrity ---');
const slots = pass1Figures.map(f => {
  const m = f[1].match(/data-media-slot=["']([^"']+)["']/i);
  return m ? m[1] : '';
});
console.log('Rendered figure slots in order:', slots);
for (let i = 0; i < slots.length - 1; i++) {
  assert.notStrictEqual(slots[i], slots[i + 1], `Consecutive slots must never be identical: [${slots[i]}] === [${slots[i+1]}]`);
}
console.log('  ✅ Zero consecutive identical figures: PASS');

console.log('\n================================================================');
console.log('🎉 ALL IDEMPOTENCY & DEDUPLICATION REGRESSION TESTS PASSED (100%)');
console.log('================================================================\n');
