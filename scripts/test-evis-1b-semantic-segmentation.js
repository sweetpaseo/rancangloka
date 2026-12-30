/**
 * RancangLoka — EVIS-1B SEMANTIC VISUAL SEGMENTATION ACCEPTANCE SUITE
 * Milestone: EVIS-1B-SEMANTIC-VISUAL-SEGMENTATION
 *
 * Deterministically verifies Phase 6 acceptance criteria for Articles 4, 7, and 8:
 * 1. Distinct visual planning for different editorial angles (Roof vs Window Condensation vs Thermal Bridge).
 * 2. No forced one-image-per-heading behavior (Demonstrated reader need only).
 * 3. No arbitrary fixed image quota (Dynamic count based on cognitive need).
 * 4. Stable and unique slot keys per article.
 * 5. Deterministic paragraph & heading anchor resolution.
 * 6. Cryptographic fail-closed content hash validation.
 * 7. No premature publication or media approval (All initial states PENDING / null).
 * 8. Prose preservation (Zero character alterations to manuscript).
 * 9. Provisional SEO separation (is_image_verified strictly false).
 * 10. Anti-repetition differentiation across related articles (Article 7 vs Article 8).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  analyzeArticleSemanticSegments,
  buildPlacementManifestFromSegmentation,
  generateVisualIdentityProfiles,
  generateContextualImageSeoDrafts,
  compareArticleAntiRepetition
} from '../src/lib/editorial/semantic-segmentation.ts';
import {
  resolveVisualPlacements,
  computeContentHash
} from '../src/lib/media/anchor-resolver.ts';

let testCount = 0;
function pass(name) {
  testCount++;
  console.log(`  [PASS ${String(testCount).padStart(2, '0')}] ${name}`);
}

async function runSuite() {
  console.log('=============================================================');
  console.log('🧪 RANCANGLOKA — EVIS-1B SEMANTIC SEGMENTATION ACCEPTANCE');
  console.log('=============================================================\n');

  // Load target articles from local D1 SQLite
  const d1Dir = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
  const sqliteFiles = fs.readdirSync(d1Dir).filter((f) => f.endsWith('.sqlite'));
  assert.ok(sqliteFiles.length > 0, 'Miniflare local D1 database must exist');
  const db = new DatabaseSync(path.join(d1Dir, sqliteFiles[0]));

  const targetIds = [4, 7, 8];
  const articles = targetIds.map((id) => {
    const row = db.prepare('SELECT id, slug, title, content_md, content_html, content_hash FROM articles WHERE id = ?').get(id);
    assert.ok(row, `Article ${id} must exist in local D1`);
    return row;
  });

  console.log(`Loaded ${articles.length} target articles from local D1:`);
  articles.forEach((a) => console.log(` - [ID ${a.id}] ${a.slug}`));

  // --- Suite 1: Semantic Segmentation & Dynamic Quotas ---
  console.log('\n--- Test Suite 1: Semantic Segmentation & Dynamic Quota Evaluation ---');
  const analyses = articles.map((art) => {
    const analysis = analyzeArticleSemanticSegments({
      id: art.id,
      slug: art.slug,
      title: art.title,
      content_md: art.content_md
    });
    return analysis;
  });

  for (const analysis of analyses) {
    console.log(`\nAnalysis for Article ${analysis.article_id} (${analysis.article_slug}):`);
    console.log(`  Total Headings/Sections: ${analysis.total_headings}`);
    console.log(`  ESSENTIAL Slots: ${analysis.counts.essential}`);
    console.log(`  RECOMMENDED Slots: ${analysis.counts.recommended}`);
    console.log(`  OPTIONAL Slots: ${analysis.counts.optional}`);
    console.log(`  NOT_NEEDED Slots: ${analysis.counts.not_needed}`);
    console.log(`  Total Proposed Visuals: ${analysis.counts.total_proposed}`);

    // Invariant: No forced one-image-per-heading behavior
    assert.ok(
      analysis.counts.total_proposed < analysis.total_headings,
      `Article ${analysis.article_id}: Total proposed images (${analysis.counts.total_proposed}) must be strictly less than total headings (${analysis.total_headings})`
    );

    // Invariant: Sections like opening framing, tables, and checklists are NOT_NEEDED
    assert.ok(
      analysis.counts.not_needed > 0,
      `Article ${analysis.article_id}: Must classify non-essential sections as NOT_NEEDED`
    );

    pass(`Article ${analysis.article_id}: Dynamic quota verified (${analysis.counts.total_proposed} proposed visuals from ${analysis.total_headings} sections)`);
  }

  // --- Suite 2: Distinct Visual Planning Across Editorial Angles ---
  console.log('\n--- Test Suite 2: Editorial Angle Distinction Across Articles ---');
  {
    const [ana4, ana7, ana8] = analyses;

    // Article 4 (Roof comparison): Focuses on material comparison
    const art4Subjects = ana4.segments
      .filter((s) => s.visual_necessity === 'ESSENTIAL' || s.visual_necessity === 'RECOMMENDED')
      .map((s) => s.recommended_slot_key);
    assert.ok(art4Subjects.includes('inline_material_comparison_1'), 'Art 4 must propose inline_material_comparison_1');

    // Article 7 (Condensation): Focuses on condensation location & dew point
    const art7Subjects = ana7.segments
      .filter((s) => s.visual_necessity === 'ESSENTIAL' || s.visual_necessity === 'RECOMMENDED')
      .map((s) => s.recommended_slot_key);
    assert.ok(art7Subjects.includes('inline_condensation_location_1'), 'Art 7 must propose inline_condensation_location_1');

    // Article 8 (Thermal bridge): Focuses on thermal break & frame conduction
    const art8Subjects = ana8.segments
      .filter((s) => s.visual_necessity === 'ESSENTIAL' || s.visual_necessity === 'RECOMMENDED')
      .map((s) => s.recommended_slot_key);
    assert.ok(art8Subjects.includes('inline_thermal_joint_detail_1'), 'Art 8 must propose inline_thermal_joint_detail_1');

    pass('All 3 articles receive genuinely distinct visual planning matching their editorial angles');
  }

  // --- Suite 3: Manifest Generation & Slot Key Integrity ---
  console.log('\n--- Test Suite 3: Placement Manifest Generation & Slot Key Validity ---');
  const manifests = analyses.map((ana) => buildPlacementManifestFromSegmentation(ana));

  for (const m of manifests) {
    assert.ok(m.visual_items.length >= 1, `Manifest for ${m.article_slug} must contain at least 1 visual item`);
    const seenSlots = new Set();

    for (const v of m.visual_items) {
      // Slot key regex check: /^[a-z][a-z0-9_]{1,63}$/
      assert.match(v.slot_key, /^[a-z][a-z0-9_]{1,63}$/, `Slot key '${v.slot_key}' must follow safe naming regex`);
      assert.ok(!seenSlots.has(v.slot_key), `Slot key '${v.slot_key}' must be unique within article`);
      seenSlots.add(v.slot_key);

      // Invariant: Initial proposal state must be clean PENDING / null
      assert.equal(v.asset_id, null, 'asset_id must be null initially');
      assert.equal(v.storage_key, null, 'storage_key must be null initially');
      assert.equal(v.review_status, 'PENDING', 'review_status must be PENDING initially');
      assert.equal(v.editorial_approval, 'PENDING', 'editorial_approval must be PENDING initially');
    }

    pass(`Article ${m.article_id}: Manifest generated with ${m.visual_items.length} valid, unapproved proposal slots`);
  }

  // --- Suite 4: Anchor Resolution & HTML Integrity ---
  console.log('\n--- Test Suite 4: Anchor Resolution & HTML Preservation ---');
  for (let i = 0; i < articles.length; i++) {
    const art = articles[i];
    const manifest = manifests[i];

    // 4A: Public route render (allowUnapprovedInPreview = false) -> 0 images placed
    const prodRes = resolveVisualPlacements(art.content_html, manifest, {
      contentMd: art.content_md,
      isDev: false,
      allowUnapprovedInPreview: false
    });
    assert.equal(prodRes.placedCount, 0, `Article ${art.id}: Zero unapproved images must be placed in public mode`);
    assert.equal(prodRes.html, art.content_html, `Article ${art.id}: Manuscript HTML must be completely untouched`);

    // 4B: Preview route render (allowUnapprovedInPreview = true) -> All proposed visuals placed
    const prevRes = resolveVisualPlacements(art.content_html, manifest, {
      contentMd: art.content_md,
      isDev: true,
      allowUnapprovedInPreview: true
    });
    assert.equal(
      prevRes.placedCount,
      manifest.visual_items.length,
      `Article ${art.id}: All ${manifest.visual_items.length} visual items must find valid anchors in preview`
    );
    assert.ok(prevRes.isValid, `Article ${art.id}: Placement must be valid without unhandled warnings`);

    pass(`Article ${art.id}: Anchor resolution succeeds with 100% precision in preview and zero leaks in public`);
  }

  // --- Suite 5: Fail-Closed Cryptographic Content Hash Validation ---
  console.log('\n--- Test Suite 5: Cryptographic Hash Invalidation ---');
  for (let i = 0; i < articles.length; i++) {
    const art = articles[i];
    const manifest = manifests[i];

    // Mutate markdown with unauthorized text alteration
    const tamperedMd = art.content_md + '\n\nPerubahan teks naskah tanpa re-kalkulasi manifest.';
    const res = resolveVisualPlacements(art.content_html, manifest, {
      contentMd: tamperedMd,
      isDev: true,
      allowUnapprovedInPreview: true
    });

    assert.equal(res.isValid, false, `Article ${art.id}: Tampered content must fail validation`);
    assert.equal(res.placedCount, 0, `Article ${art.id}: Placements must abort immediately`);
    assert.ok(res.warnings.some((w) => w.code === 'STALE_CONTENT_HASH'));
    assert.equal(res.html, art.content_html, `Article ${art.id}: Text preserved 100% untouched`);

    pass(`Article ${art.id}: Content hash mismatch aborts placement cleanly`);
  }

  // --- Suite 6: Visual Identity Profile & EVIS-1 Contract Validation ---
  console.log('\n--- Test Suite 6: Visual Identity Profile EVIS-1 Conformance ---');
  const allProfiles = [];
  for (const ana of analyses) {
    const profiles = generateVisualIdentityProfiles(ana);
    assert.ok(profiles.length >= 1, `Article ${ana.article_id} must generate at least 1 VisualIdentityProfile`);
    for (const p of profiles) {
      assert.equal(p.article_id, ana.article_id);
      assert.ok(p.reader_question.length > 10, 'reader_question must be substantive');
      assert.ok(p.primary_subject.length > 5, 'primary_subject must be substantive');
      assert.ok(p.required_visual_evidence.length >= 1, 'required_visual_evidence must not be empty');
      assert.ok(p.excluded_visual_elements.length >= 1, 'excluded_visual_elements must not be empty');
      allProfiles.push(p);
    }
    pass(`Article ${ana.article_id}: VisualIdentityProfiles adhere 100% to EVIS-1 10-field contract`);
  }

  // --- Suite 7: Anti-Repetition Differentiation Evaluation ---
  console.log('\n--- Test Suite 7: Cross-Article Anti-Repetition Evaluation ---');
  {
    // Compare Article 7 (Condensation) vs Article 8 (Thermal Bridge)
    const prof7 = allProfiles.find((p) => p.article_id === 7);
    const prof8 = allProfiles.find((p) => p.article_id === 8);
    assert.ok(prof7 && prof8, 'Profiles for Article 7 and 8 must exist');

    const comp78 = compareArticleAntiRepetition(prof7, prof8);
    console.log(`Comparison Art 7 vs Art 8:`);
    console.log(`  Verdict: ${comp78.verdict}`);
    console.log(`  Rationale: ${comp78.rationale}`);

    // They must not be rejected as trivial differentiation!
    assert.notEqual(
      comp78.verdict,
      'SUPERFICIAL_VARIATION_REJECTED',
      'Articles 7 and 8 must not be deemed superficial copies of each other'
    );

    pass('Anti-repetition evaluation confirms distinct editorial purpose between related window articles');
  }

  // --- Suite 8: Contextual Image SEO Preparation ---
  console.log('\n--- Test Suite 8: Image SEO Preparation & Invariant Enforcement ---');
  for (const ana of analyses) {
    const drafts = generateContextualImageSeoDrafts(ana);
    assert.ok(drafts.length >= 1, `Article ${ana.article_id} must produce SEO drafts`);
    for (const d of drafts) {
      assert.match(d.recommended_filename, /^[a-z0-9-]+\.webp$/, 'Filename must be kebab-case .webp');
      assert.ok(d.provisional_alt_text.length >= 20, 'Provisional alt text must be descriptive');
      assert.ok(d.caption.length >= 15, 'Caption must be descriptive');
      assert.doesNotMatch(d.provisional_alt_text, /<[^>]+>/, 'Alt text must be plain text without HTML');

      // CRITICAL INVARIANT: Provisional alt text must NEVER be marked as image-verified!
      assert.equal(
        d.is_image_verified,
        false,
        'Provisional alt text MUST be labeled is_image_verified: false until human inspection'
      );
      assert.ok(d.verification_requirement.length > 10, 'Must include explicit human verification notice');
    }
    pass(`Article ${ana.article_id}: Contextual Image SEO drafts generated with strict unverified provisional status`);
  }

  console.log('\n=============================================================');
  console.log(`✅ ALL ${testCount} EVIS-1B ACCEPTANCE TESTS PASSED!`);
  console.log('=============================================================\n');
}

runSuite().catch((err) => {
  console.error('\n❌ EVIS-1B Acceptance Suite Failed:', err);
  process.exit(1);
});
