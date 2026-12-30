/**
 * RancangLoka — Comprehensive Simulation & Validation: Permanent Pre-Closing Visual Placement Rule v1.1
 * File: scripts/test-pre-closing-visual-rule.mjs
 *
 * ARTICLE: #10015
 * POLICY: OBJECT-FIRST v1.1
 * MODE: Simulation (Zero Paid API Calls)
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

import {
  detectClosingSectionHeading,
  CANONICAL_EDITORIAL_VISUAL_TARGETS,
  CANONICAL_OBJECT_FIRST_NEGATIVES
} from '../src/lib/editorial/object-first-visual-policy.ts';
import { generateVisualStoryboard } from '../src/lib/editorial/nadia-visual-storyboard.ts';
import { resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';
import { buildPromptMatrix } from '../src/lib/editorial/budi-prompt-engine.ts';

console.log('================================================================');
console.log('🧪 FINAL VISUAL POLICY VALIDATION: ARTICLE #10015 (OBJECT-FIRST v1.1)');
console.log('   Target: Exactly 5 Visuals (1 Cover + 3 Supporting + 1 Pre-Closing)');
console.log('   Mode: Zero Paid API Simulation');
console.log('================================================================\n');

// 1. AUDIT ARTICLE #10015 CANONICAL MANUSCRIPT
const art10015MdPath = path.join(rootDir, 'docs/articles/10015-kompor-induksi-vs-gas.md');
assert.ok(fs.existsSync(art10015MdPath), 'docs/articles/10015-kompor-induksi-vs-gas.md must exist');
const art10015Markdown = fs.readFileSync(art10015MdPath, 'utf8');

// Extract all H2 headings from Article #10015
const h2Lines = art10015Markdown.split('\n').filter(l => l.startsWith('## ')).map(l => l.replace(/^##\s+/, '').trim());
console.log(`Audited Article #10015 H2 Headings (${h2Lines.length} sections found):`);
h2Lines.forEach((h, i) => console.log(`   [${i + 1}] ${h}`));

// 2. IDENTIFY CLOSING HEADING
const detectedClosing = detectClosingSectionHeading(h2Lines);
console.log(`\nDetected Pre-Closing Target Heading: "${detectedClosing}"`);
assert.strictEqual(detectedClosing, 'Jadi, bagaimana mengambil keputusan?', 'Must identify the exact closing decision heading for #10015');
console.log('  ✅ Heading penutup teridentifikasi dengan tepat: PASS');

// 3. STORYBOARD VALIDATION (NADIA ENGINE)
console.log('\n--- 1. AUDIT NADIA VISUAL STORYBOARD ENGINE ---');
const storyboard = generateVisualStoryboard({
  id: 10015,
  slug: 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah',
  title: 'Kompor Induksi vs Kompor Gas: Mana yang Lebih Efisien dan Aman untuk Dapur Rumah?',
  markdown: art10015Markdown
});

console.log(`Cover Slot: ${storyboard.cover.slot_key} (${storyboard.cover.photo_role})`);
console.log(`Total Inline Slots: ${storyboard.inline_slots.length}`);
storyboard.inline_slots.forEach((s, i) => {
  console.log(`   Slot [${i + 1}]: key='${s.slot_key}', role='${s.photo_role}', position='${s.placement_position}', heading='${s.section_title}'`);
});

assert.strictEqual(storyboard.cover.slot_key, 'cover_hero');
assert.strictEqual(storyboard.inline_slots.length, 4, 'Must have exactly 4 inline slots (3 supporting + 1 pre-closing)');
assert.strictEqual(storyboard.total_visual_slots, 5, 'Must have exactly 5 total visual slots');

const supportingSlots = storyboard.inline_slots.filter(s => s.photo_role !== 'pre_closing_decision');
const preClosingSlot = storyboard.inline_slots.find(s => s.photo_role === 'pre_closing_decision');

assert.strictEqual(supportingSlots.length, 3, 'Must have exactly 3 supporting inline slots');
assert.ok(preClosingSlot, 'Must have 1 pre-closing decision slot');
assert.strictEqual(preClosingSlot.placement_position, 'before_heading', 'Pre-closing slot position MUST be before_heading');
assert.strictEqual(preClosingSlot.section_title, 'Jadi, bagaimana mengambil keputusan?');
console.log('  ✅ Nadia Visual Storyboard Contract: 1 Cover + 3 Supporting Inlines + 1 Pre-Closing = 5 Visuals: PASS');

// 4. BUDI PROMPT ENGINE (ZERO PAID API SIMULATION)
console.log('\n--- 2. AUDIT BUDI PROMPT ENGINE CONTRACT ---');
const promptMatrix = buildPromptMatrix(storyboard, 'BENCHMARK', ['kling-v3']);
console.log(`Compiled Budi Prompts count: ${promptMatrix.length}`);
assert.strictEqual(promptMatrix.length, 5, 'Budi must compile prompts for exactly 5 slots (1 cover + 4 inlines)');

const preClosingPromptSpec = promptMatrix.find(p => p.slot_key === preClosingSlot.slot_key);
assert.ok(preClosingPromptSpec, 'Pre-closing prompt spec must be compiled by Budi');
assert.ok(preClosingPromptSpec.positive_prompt.includes('practical decision outcome') || preClosingPromptSpec.positive_prompt.includes('architectural photograph'), 'Prompt must focus on architectural outcome');
console.log(`Pre-Closing Prompt preview: "${preClosingPromptSpec.positive_prompt.slice(0, 110)}..."`);
console.log('  ✅ Budi Prompt Engine Contract: PASS');

// 5. ANCHOR RESOLVER PLACEMENT & POSITION VERIFICATION
console.log('\n--- 3. AUDIT ANCHOR RESOLVER (BEFORE_HEADING INJECTION) ---');
const sampleHtml = `
<p>Paragraf pembuka kompor induksi vs kompor gas.</p>
<h2 id="apa-yang-perlu-dibandingkan">Apa yang perlu dibandingkan dari cara kerja kedua kompor?</h2>
<p>Penjelasan cara kerja.</p>
<h2 id="mana-yang-lebih-efisien">Mana yang lebih efisien untuk kebutuhan memasakmu?</h2>
<p>Penjelasan efisiensi.</p>
<h2 id="apa-yang-perlu-disiapkan">Apa yang perlu disiapkan sebelum pemasangan?</h2>
<p>Penjelasan instalasi listrik.</p>
<h2 id="jadi-bagaimana-mengambil-keputusan">Jadi, bagaimana mengambil keputusan?</h2>
<p>Pertimbangan akhir memilih kompor untuk rumahmu.</p>
`;

const mockVisualManifest = {
  manifest_version: '1.0.0',
  article_id: '15',
  article_slug: 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah',
  visual_items: [
    {
      visual_id: 'cand_10015_kling_inline1_efficiency',
      slot_key: 'inline_1_efficiency',
      media_type: 'photograph',
      priority: 'essential',
      placement: { target_heading_text: 'Apa yang perlu dibandingkan dari cara kerja kedua kompor?', position: 'after_heading' },
      visual_purpose: 'Perbandingan fisik kompor induksi datar vs tungku kompor gas',
      visual_brief: { prompt_indonesian: 'detail', storytelling_class: 'INLINE', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
      caption: 'Perbandingan fisik permukaan kompor induksi kaca rata dan kompor gas.',
      alt_text: 'Foto perbandingan kompor induksi dan kompor gas.',
      asset_id: 'ast_10015_inline1',
      storage_key: '/media/cand_10015_inline1.webp',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'cand_10015_kling_inline2_thermal_transfer',
      slot_key: 'inline_2_thermal_transfer',
      media_type: 'photograph',
      priority: 'essential',
      placement: { target_heading_text: 'Mana yang lebih efisien untuk kebutuhan memasakmu?', position: 'after_heading' },
      visual_purpose: 'Efisiensi perpindahan panas induksi ke dasar panci',
      visual_brief: { prompt_indonesian: 'detail', storytelling_class: 'INLINE', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
      caption: 'Uji efisiensi transfer kalor induksi langsung ke dasar panci.',
      alt_text: 'Foto perebusan air di atas kompor induksi.',
      asset_id: 'ast_10015_inline2',
      storage_key: '/media/cand_10015_inline2.webp',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'cand_10015_kling_inline3_safety',
      slot_key: 'inline_3_safety_electrical',
      media_type: 'photograph',
      priority: 'essential',
      placement: { target_heading_text: 'Apa yang perlu disiapkan sebelum pemasangan?', position: 'after_heading' },
      visual_purpose: 'Instalasi kabel sirkuit MCB khusus dan uji magnetik wajan',
      visual_brief: { prompt_indonesian: 'detail', storytelling_class: 'INLINE', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
      caption: 'Pengujian dasar magnetik wajan dengan instalasi kelistrikan aman.',
      alt_text: 'Foto pengujian dasar magnetik wajan dan instalasi listrik.',
      asset_id: 'ast_10015_inline3',
      storage_key: '/media/cand_10015_inline3.webp',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'cand_10015_kling_inline4_pre_closing',
      slot_key: 'inline_4_pre_closing_decision',
      media_type: 'photograph',
      priority: 'essential',
      placement: { target_heading_text: 'Jadi, bagaimana mengambil keputusan?', position: 'before_heading' },
      visual_purpose: 'Penerapan rapi kompor pada dapur lived-in sebelum subbab penutup',
      visual_brief: { prompt_indonesian: 'detail', storytelling_class: 'INLINE', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
      caption: 'Penerapan kompor yang selaras dengan kapasitas listrik menghadirkan dapur rumah yang aman dan nyaman.',
      alt_text: 'Foto interior dapur rumah tropis yang tertata rapi sebelum keputusan akhir.',
      asset_id: 'ast_10015_inline4',
      storage_key: '/media/cand_10015_inline4.webp',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ]
};

const resolveResult = resolveVisualPlacements(sampleHtml, mockVisualManifest, { isDev: true });
console.log(`Placed Visual Count: ${resolveResult.placedCount}/4 inlines`);
assert.strictEqual(resolveResult.placedCount, 4, 'All 4 inline items must be successfully placed');

const preClosingFigIdx = resolveResult.html.indexOf('inline_4_pre_closing_decision');
const closingHeadingIdx = resolveResult.html.indexOf('<h2 id="jadi-bagaimana-mengambil-keputusan">');
assert.ok(preClosingFigIdx !== -1, 'Pre-closing figure must exist in rendered HTML');
assert.ok(closingHeadingIdx !== -1, 'Closing heading must exist in rendered HTML');
assert.ok(preClosingFigIdx < closingHeadingIdx, 'Pre-closing figure MUST appear BEFORE closing heading');
console.log(`  ✅ Pre-Closing Figure Position: Index ${preClosingFigIdx} < Closing Heading Index ${closingHeadingIdx}: PASS`);

// 6. PUBLICATION GATE EVALUATION (TASK 9 & TASK 10)
console.log('\n--- 4. AUDIT PUBLICATION GATE (DOD GATE B) ---');

// Case 9A: Article #10015 WITHOUT Pre-Closing Visual -> MUST FAIL (TASK 9)
const manifestMissingPreClosing = {
  ...mockVisualManifest,
  visual_items: mockVisualManifest.visual_items.filter(i => i.slot_key !== 'inline_4_pre_closing_decision')
};
const dodFailTest = evaluateArticleDoD({
  id: 15,
  title: 'Kompor Induksi vs Kompor Gas',
  slug: 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah',
  content_md: art10015Markdown,
  content_html: resolveResult.html,
  featured_image: '/media/cand_10015_cover.webp',
  image_alt: 'Cover alt',
  manual_hold: 1,
  visual_manifest: manifestMissingPreClosing,
  approved_photos: { cover_approved: true, inline_approved_count: 3, total_inline_slots: 3 }
});

const b7CheckFail = dodFailTest.gateB.checks.find(c => c.id === 'B.7_PRE_CLOSING_VISUAL');
console.log(`Case 9A (New Article #10015 Missing Pre-Closing): Status = ${b7CheckFail.status} (Gate B = ${dodFailTest.gateB.status})`);
assert.strictEqual(b7CheckFail.status, 'BLOCKED', 'New article without pre-closing visual MUST be BLOCKED');
assert.strictEqual(dodFailTest.gateB.status, 'BLOCKED', 'Gate B MUST be BLOCKED when pre-closing visual is missing on new article');
console.log('  ✅ Task 9 Verified: Publication gate fails closed when pre-closing visual is missing: PASS');

// Case 9B: Article #10015 WITH All 5 Visuals -> MUST PASS
const dodPassTest = evaluateArticleDoD({
  id: 15,
  title: 'Kompor Induksi vs Kompor Gas',
  slug: 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah',
  content_md: art10015Markdown,
  content_html: resolveResult.html,
  featured_image: '/media/cand_10015_cover.webp',
  image_alt: 'Cover alt',
  manual_hold: 1,
  visual_manifest: mockVisualManifest,
  approved_photos: { cover_approved: true, inline_approved_count: 4, total_inline_slots: 4 }
});
const b7CheckPass = dodPassTest.gateB.checks.find(c => c.id === 'B.7_PRE_CLOSING_VISUAL');
console.log(`Case 9B (New Article #10015 With All 5 Visuals): Status = ${b7CheckPass.status} (Gate B = ${dodPassTest.gateB.status})`);
assert.strictEqual(b7CheckPass.status, 'PASS');
console.log('  ✅ Case 9B Verified: Publication gate passes when all 5 visuals are present: PASS');

// Case 10: Legacy Published Article (e.g. #14, published) WITHOUT Pre-Closing Visual -> MUST NOT BLOCK (TASK 10)
const dodLegacyTest = evaluateArticleDoD({
  id: 14,
  title: 'Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia?',
  slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
  content_md: '# Insulasi Aluminium Foil Atap\n\nNaskah artikel 10012.\n\n## 1. Subbab 1\nIsi 1\n\n## 2. Subbab 2\nIsi 2\n\n## 3. Subbab 3\nIsi 3\n\n### FAQ\n- Q: Tanya\n  A: Jawab\n- Q: Tanya 2\n  A: Jawab 2\n- Q: Tanya 3\n  A: Jawab 3',
  content_html: '<h2>Subbab 1</h2><p>1</p><h2>Subbab 2</h2><p>2</p><h2>Subbab 3</h2><p>3</p>',
  featured_image: '/media/cover.webp',
  image_alt: 'Cover alt',
  status: 'published',
  manual_hold: 0,
  visual_manifest: {
    manifest_version: '1.0.0',
    article_id: '14',
    article_slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
    visual_items: [
      { visual_id: 'ast_1', slot_key: 'inline_1', placement: { target_heading_text: 'Subbab 1', position: 'after_heading' }, review_status: 'APPROVED_TECHNICAL_TRUTH', editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION' },
      { visual_id: 'ast_2', slot_key: 'inline_2', placement: { target_heading_text: 'Subbab 2', position: 'after_heading' }, review_status: 'APPROVED_TECHNICAL_TRUTH', editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION' }
    ]
  },
  approved_photos: { cover_approved: true, inline_approved_count: 2, total_inline_slots: 2 }
});

const b7CheckLegacy = dodLegacyTest.gateB.checks.find(c => c.id === 'B.7_PRE_CLOSING_VISUAL');
console.log(`Case 10 (Legacy Published Article #14): Status = ${b7CheckLegacy.status} (${b7CheckLegacy.message})`);
assert.strictEqual(b7CheckLegacy.status, 'WARNING', 'Legacy published article without pre-closing visual MUST be WARNING, NOT BLOCKED');
console.log('  ✅ Task 10 Verified: Legacy production articles are protected from retroactive blockage: PASS');

console.log('\n================================================================');
console.log('🎉 ALL TASKS VALIDATED: EXACTLY 5 VISUALS CONTRACT CONFIRMED (100% PASS)');
console.log('================================================================\n');
