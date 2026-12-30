/**
 * RancangLoka — EVIS P0 MANIFEST RENDER INTEGRATION ACCEPTANCE TEST
 * Milestone: EVIS-P0-MANIFEST-RENDER-INTEGRATION
 *
 * Verifies all Phase 4 acceptance criteria for Article 4:
 * 1. Manifest can be resolved (via loadArticleVisualManifest & autoLoadManifest).
 * 2. Content hash matches actual manuscript content.
 * 3. Correct inline slot is placed at intended anchor (paragraph anchor).
 * 4. Duplicate prevention (zero repeated slots).
 * 5. Public rendering strictly rejects unapproved media (zero leakage on public route).
 * 6. Admin preview renders allowed test fixtures and diagnostic proposals.
 * 7. Content tampering / mutation invalidates placement (stale content hash fails closed).
 * 8. Existing cover / featured image remains intact and unaffected.
 * 9. Attached media alt text fidelity (verified alt text overrides prompt placeholder).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { marked } from 'marked';

import {
  renderMediaSlotAnchors,
  formatInlineFigure,
  isSafeMediaUrl
} from '../src/lib/media/renderer.ts';
import {
  resolveVisualPlacements,
  computeContentHash
} from '../src/lib/media/anchor-resolver.ts';
import { loadArticleVisualManifest } from '../src/lib/media/manifest-loader.ts';

let testCount = 0;
function pass(name) {
  testCount++;
  console.log(`  [PASS ${String(testCount).padStart(2, '0')}] ${name}`);
}

async function runSuite() {
  console.log('=============================================================');
  console.log('🧪 RANCANGLOKA — EVIS P0 MANIFEST RENDER ACCEPTANCE SUITE');
  console.log('=============================================================\n');

  // Load real Article 4 from local D1 SQLite
  const d1Dir = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
  const sqliteFiles = fs.readdirSync(d1Dir).filter((f) => f.endsWith('.sqlite'));
  assert.ok(sqliteFiles.length > 0, 'Miniflare local D1 database must exist');
  const db = new DatabaseSync(path.join(d1Dir, sqliteFiles[0]));

  const article = db.prepare(`
    SELECT id, slug, title, content_md, content_html, featured_image, image_alt, content_hash
    FROM articles
    WHERE id = 4 OR slug = 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis'
  `).get();

  assert.ok(article, 'Real Article 4 must exist in local D1 database');
  console.log(`Target Article: ID ${article.id} | Slug: ${article.slug}`);

  // --- Test 1: Manifest Resolution ---
  console.log('\n--- 1. Manifest Resolution ---');
  {
    const manifestBySlug = await loadArticleVisualManifest({ slug: article.slug });
    assert.ok(manifestBySlug, 'Manifest must be resolved by article slug');
    assert.equal(manifestBySlug.article_slug, article.slug);
    assert.ok(Array.isArray(manifestBySlug.visual_items));
    assert.equal(manifestBySlug.visual_items.length, 2);

    const manifestById = await loadArticleVisualManifest({ articleId: article.id });
    assert.ok(manifestById, 'Manifest must be resolved by canonical article ID');
    assert.equal(manifestById.article_slug, article.slug);

    pass('Manifest successfully resolved by slug and article ID');
  }

  // --- Test 2: Content Hash Matching ---
  console.log('\n--- 2. Content Hash Fidelity ---');
  {
    const manifest = await loadArticleVisualManifest({ slug: article.slug });
    const computedHash = computeContentHash(article.content_md);

    assert.equal(
      manifest.content_hash,
      computedHash,
      `Manifest content hash (${manifest.content_hash}) must match computed manuscript hash (${computedHash})`
    );
    assert.equal(
      article.content_hash,
      computedHash,
      'D1 stored content_hash must match computed manuscript hash'
    );

    pass(`Cryptographic content hash verified: ${computedHash.slice(0, 16)}...`);
  }

  // --- Test 3: Anchor Placement at Intended Anchor ---
  console.log('\n--- 3. Heading & Paragraph Anchor Precision ---');
  {
    const manifest = await loadArticleVisualManifest({ slug: article.slug });
    const targetSlot = manifest.visual_items.find((v) => v.slot_key === 'inline_material_comparison_1');
    assert.ok(targetSlot, 'Slot inline_material_comparison_1 must exist in manifest');
    assert.equal(targetSlot.placement.position, 'after_paragraph_containing');

    // Render with allowed preview to verify placement coordinates
    const previewResult = resolveVisualPlacements(article.content_html, manifest, {
      contentMd: article.content_md,
      isDev: true,
      allowUnapprovedInPreview: true
    });

    assert.ok(previewResult.isValid, 'Placement resolution must be valid');
    assert.ok(previewResult.html.includes('data-media-slot="inline_material_comparison_1"'));

    const pPhrase = targetSlot.placement.paragraph_anchor_phrase;
    const phraseIdx = previewResult.html.indexOf(pPhrase);
    const slotIdx = previewResult.html.indexOf('data-media-slot="inline_material_comparison_1"');

    assert.ok(phraseIdx !== -1, 'Anchor phrase must exist in rendered HTML');
    assert.ok(slotIdx > phraseIdx, 'Figure must be placed AFTER the anchor paragraph');

    pass('Slot inline_material_comparison_1 anchored precisely after designated paragraph');
  }

  // --- Test 4: Duplicate Slot Key Prevention ---
  console.log('\n--- 4. Duplicate Slot Key Prevention ---');
  {
    const manifest = await loadArticleVisualManifest({ slug: article.slug });
    const duplicateManifest = JSON.parse(JSON.stringify(manifest));
    duplicateManifest.visual_items.push({
      ...duplicateManifest.visual_items[0],
      visual_id: 'vis-duplicate-test'
    });

    const res = resolveVisualPlacements(article.content_html, duplicateManifest, {
      contentMd: article.content_md,
      isDev: true,
      allowUnapprovedInPreview: true
    });

    assert.equal(res.isValid, false, 'Duplicate slot keys must fail validation');
    assert.equal(res.placedCount, 0, 'Zero placements allowed when duplicate slot key detected');
    assert.ok(res.warnings.some((w) => w.code === 'DUPLICATE_SLOT_KEY'));

    pass('Duplicate slot key detection strictly prevents duplicate image placement');
  }

  // --- Test 5: Public Rendering Rejects Unapproved Media ---
  console.log('\n--- 5. Public Route Protection (Zero Unapproved Media Leak) ---');
  {
    // Calling renderMediaSlotAnchors under public production conditions
    const publicHtml = await renderMediaSlotAnchors(db, article.id, article.content_html, {
      articleSlug: article.slug,
      contentMd: article.content_md,
      autoLoadManifest: true,
      isDev: false,
      allowUnapprovedInPreview: false
    });

    // Since no row exists in article_media for article 4, all manifest proposals are UNAPPROVED
    assert.doesNotMatch(publicHtml, /rl-media-slot/, 'Public render must contain 0 unapproved figure slots');
    assert.doesNotMatch(publicHtml, /PROPOSAL VISUAL EDITORIAL/, 'Public render must never leak proposal badges');
    assert.doesNotMatch(publicHtml, /Belum Disetujui/, 'Public render must never leak draft placeholders');

    pass('Public page strictly excludes unapproved media proposals (Zero Leak)');
  }

  // --- Test 6: Admin Preview Renders Allowed Test Fixtures / Proposals ---
  console.log('\n--- 6. Admin Preview Inspection Fidelity ---');
  {
    const previewHtml = await renderMediaSlotAnchors(db, article.id, article.content_html, {
      articleSlug: article.slug,
      contentMd: article.content_md,
      autoLoadManifest: true,
      isDev: true,
      allowUnapprovedInPreview: true
    });

    assert.match(previewHtml, /rl-media-slot/, 'Admin preview must render media slot containers');
    assert.match(previewHtml, /data-media-slot="inline_material_comparison_1"/, 'Preview must place inline_material_comparison_1');
    assert.match(previewHtml, /PROPOSAL VISUAL EDITORIAL/, 'Preview must show diagnostic proposal badge');
    assert.match(previewHtml, /Draft Proposal/, 'Preview must show draft proposal label');

    pass('Admin preview renders controlled diagnostic proposal box for Chief Editor review');
  }

  // --- Test 7: Stale Content Hash Invalidation ---
  console.log('\n--- 7. Content Hash Invalidation (Fail-Closed on Edit) ---');
  {
    // Simulate user editing the article content (changing 1 word in markdown)
    const tamperedContentMd = article.content_md + '\n\nTambahan paragraf baru revisi editorial.';
    const manifest = await loadArticleVisualManifest({ slug: article.slug });

    const tamperedResult = resolveVisualPlacements(article.content_html, manifest, {
      contentMd: tamperedContentMd,
      isDev: true,
      allowUnapprovedInPreview: true
    });

    assert.equal(tamperedResult.isValid, false, 'Tampered markdown must fail hash validation');
    assert.equal(tamperedResult.placedCount, 0, 'Zero placements allowed on stale content hash');
    assert.ok(tamperedResult.warnings.some((w) => w.code === 'STALE_CONTENT_HASH'));
    assert.equal(tamperedResult.html, article.content_html, 'Original HTML must remain 100% intact');

    pass('Stale content hash immediately invalidates all placements and preserves text integrity');
  }

  // --- Test 8: Featured Cover Image Invariant ---
  console.log('\n--- 8. Featured Cover Image Invariant ---');
  {
    const initialFeatured = article.featured_image;

    // Ensure running renderMediaSlotAnchors does not alter featured cover references
    const renderedHtml = await renderMediaSlotAnchors(db, article.id, article.content_html, {
      articleSlug: article.slug,
      contentMd: article.content_md,
      autoLoadManifest: true,
      isDev: false
    });

    assert.equal(article.featured_image, initialFeatured, 'Featured cover must not be mutated by inline slot resolver');
    assert.doesNotMatch(renderedHtml, /data-media-slot="featured"/, 'Inline slot resolver must not hijack featured cover');

    pass(`Featured cover image preserved (state: ${initialFeatured || 'null / unassigned'})`);
  }

  // --- Test 9: Alt Text Fidelity on Approved Attachment ---
  console.log('\n--- 9. Verified Alt Text Fidelity on Active Attachment ---');
  {
    // Simulate mock DB with an officially approved attached asset in article_media
    const verifiedAltText = 'Foto makro komparasi genteng beton Cisankan vs atap spandek galvalum 0.35mm pada rumah tropis';
    const verifiedCaption = 'Dokumentasi perbandingan material genteng beton dan atap metal galvalum.';

    const mockDbWithApprovedMedia = {
      prepare: (sql) => ({
        bind: (...args) => ({
          all: async () => [
            {
              slot_key: 'inline_material_comparison_1',
              caption: verifiedCaption,
              asset_id: 'asset_real_approved_001',
              storage_key: 'images/real_approved_comparison.webp',
              public_url: '/media/images/real_approved_comparison.webp',
              alt_text: verifiedAltText,
              width: 1200,
              height: 675
            }
          ],
          first: async () => null
        })
      })
    };

    const approvedPublicHtml = await renderMediaSlotAnchors(mockDbWithApprovedMedia, article.id, article.content_html, {
      articleSlug: article.slug,
      contentMd: article.content_md,
      autoLoadManifest: true,
      isDev: false,
      allowUnapprovedInPreview: false
    });

    assert.match(approvedPublicHtml, /data-media-slot="inline_material_comparison_1"/, 'Approved media MUST render on public route');
    assert.match(approvedPublicHtml, /src="\/media\/images\/real_approved_comparison\.webp"/);
    assert.match(approvedPublicHtml, new RegExp(verifiedAltText), 'Rendered alt text MUST match verified attached image');
    assert.match(approvedPublicHtml, new RegExp(verifiedCaption), 'Rendered caption MUST match verified caption');
    assert.doesNotMatch(approvedPublicHtml, /PROPOSAL VISUAL EDITORIAL/, 'No proposal badge on approved public render');
    assert.doesNotMatch(approvedPublicHtml, /data-fixture-asset="true"/, 'No fixture badge on approved public render');

    pass('Verified alt text and caption override prompt placeholder on approved publication');
  }

  console.log('\n=============================================================');
  console.log(`✅ ALL ${testCount} EVIS P0 ACCEPTANCE TESTS PASSED!`);
  console.log('=============================================================\n');
}

runSuite().catch((err) => {
  console.error('\n❌ Acceptance Test Failed:', err);
  process.exit(1);
});
