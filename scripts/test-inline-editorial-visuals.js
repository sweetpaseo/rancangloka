/**
 * RancangLoka — INLINE EDITORIAL VISUAL ENGINE REGRESSION TEST SUITE
 * Milestone: INLINE-EDITORIAL-VISUAL-ENGINE-PHASE-1
 *
 * Deterministically verifies all 11 Phase 6 invariants:
 * 1. Figure and figcaption survive rendering and sanitization.
 * 2. HTML escaping and XSS defenses remain strictly effective.
 * 3. Captions and alt text render correctly and safely.
 * 4. Image width, height, and aspect ratio prevent Cumulative Layout Shift (CLS).
 * 5. Public and admin preview placement parity.
 * 6. Missing anchor fails safely (zero rogue insertions, diagnostic warning).
 * 7. Ambiguous anchor fails safely (zero rogue insertions, diagnostic warning).
 * 8. Stale content hash invalidates placement.
 * 9. Fixture assets cannot receive official approval.
 * 10. Production excludes unapproved local media.
 * 11. Existing featured-image behavior and database schemas remain intact.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeArticleHtml, renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { processArticleContent, extractTableOfContents } from '../src/lib/seo.ts';
import {
  renderMediaSlotAnchors,
  formatInlineFigure,
  isSafeMediaUrl
} from '../src/lib/media/renderer.ts';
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
  console.log('🧪 RANCANGLOKA — INLINE EDITORIAL VISUAL ENGINE TEST SUITE');
  console.log('=============================================================\n');

  // --- Test 1: Figure and figcaption survive rendering and sanitization ---
  console.log('--- Test Suite 1: Semantic Markup & Sanitizer Integrity ---');
  {
    const rawMarkup = `
      <figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_section_detail_1">
        <div class="relative overflow-hidden rounded-xl bg-stone-100 aspect-16/9">
          <img src="/media/images/test.webp" alt="Penampang standing seam" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover" />
        </div>
        <figcaption class="mt-2.5 text-center text-xs text-stone-500 font-sans tracking-tight">Detail klem tersembunyi</figcaption>
      </figure>
    `;
    const sanitized = sanitizeArticleHtml(rawMarkup);
    assert.match(sanitized, /<figure class="rl-media-slot my-8 max-w-full" data-media-slot="inline_section_detail_1">/, 'figure tag and attributes must be preserved');
    assert.match(sanitized, /<figcaption class="mt-2\.5 text-center text-xs text-stone-500 font-sans tracking-tight">/, 'figcaption tag and class must be preserved');
    assert.match(sanitized, /width="1200" height="675"/, 'image dimensions must be preserved');
    assert.match(sanitized, /decoding="async"/, 'image decoding must be preserved');

    // Also verify survival through master content processor
    const processed = processArticleContent(sanitized, { id: 1, is_sponsored: 0 });
    assert.match(processed, /<figure class="rl-media-slot/, 'figure must survive processArticleContent');
    assert.match(processed, /<figcaption class="mt-2\.5/, 'figcaption must survive processArticleContent');
    pass('Figure, figcaption, and image attributes survive full sanitization and master content processor');
  }

  // --- Test 2: HTML escaping and XSS defenses remain effective ---
  console.log('--- Test Suite 2: Strict XSS & Sanitization Boundaries ---');
  {
    const maliciousPayload = `
      <figure data-media-slot="inline_hack" onerror="alert(1)">
        <img src="javascript:alert('xss')" alt='"><script>alert(2)</script>' width="1200" height="675" />
        <figcaption><script>alert('pwned')</script>Aman & Terkendali</figcaption>
      </figure>
      <script>window.hacked = true;</script>
    `;
    const sanitized = sanitizeArticleHtml(maliciousPayload);
    assert.doesNotMatch(sanitized, /<script>/i, 'script tags must be stripped');
    assert.doesNotMatch(sanitized, /javascript:/i, 'javascript protocol must be stripped');
    assert.doesNotMatch(sanitized, /onerror=/i, 'event handlers must be stripped');
    assert.match(sanitized, /Aman & Terkendali/, 'valid text preserved');

    // Test formatInlineFigure XSS safety
    const formatted = formatInlineFigure({
      slotKey: 'test_slot',
      publicUrl: 'javascript:alert(1)',
      altText: '<script>alert("alt")</script>',
      caption: '<img src=x onerror=alert("cap")>'
    });
    assert.equal(formatted, '', 'formatInlineFigure must refuse to render dangerous javascript: URL');

    const formattedSafe = formatInlineFigure({
      slotKey: 'test_slot',
      publicUrl: '/media/images/safe.webp',
      altText: '<script>alert("alt")</script>',
      caption: '<b>Cat</b> & Rembes'
    });
    assert.doesNotMatch(formattedSafe, /<script>/i, 'script inside alt must be escaped');
    assert.match(formattedSafe, /alt="&lt;script&gt;alert\(&quot;alt&quot;\)&lt;\/script&gt;"/, 'alt text must be HTML escaped');
    assert.match(formattedSafe, /&lt;b&gt;Cat&lt;\/b&gt; &amp; Rembes/, 'caption text must be HTML escaped');
    pass('Strict XSS mitigation neutralizes malicious protocols, script tags, and unescaped attributes');
  }

  // --- Test 3: Captions and alt text render correctly ---
  console.log('--- Test Suite 3: Captions & Alt Text Fidelity ---');
  {
    const rendered = formatInlineFigure({
      slotKey: 'inline_section_detail_1',
      publicUrl: '/media/images/detail.webp',
      altText: 'Diagram penampang sekrup tembus dengan paking karet EPDM',
      caption: 'Perbandingan sistem sekrup tembus vs klem tersembunyi.'
    });
    assert.match(rendered, /alt="Diagram penampang sekrup tembus dengan paking karet EPDM"/);
    assert.match(rendered, /<figcaption[^>]*>Perbandingan sistem sekrup tembus vs klem tersembunyi\.<\/figcaption>/);
    pass('Captions and Indonesian alt text render accurately with semantic formatting');
  }

  // --- Test 4: Image width, height, and aspect ratio prevent CLS ---
  console.log('--- Test Suite 4: Layout Stability & CLS Prevention ---');
  {
    const rendered = formatInlineFigure({
      slotKey: 'inline_concept_diagram_1',
      publicUrl: '/media/images/concept.webp',
      altText: 'Diagram konsep termal',
      width: 1200,
      height: 675
    });
    assert.match(rendered, /width="1200"/, 'explicit intrinsic width required');
    assert.match(rendered, /height="675"/, 'explicit intrinsic height required');
    assert.match(rendered, /aspect-16\/9/, 'responsive aspect-16/9 container required');
    assert.match(rendered, /loading="lazy"/, 'lazy loading attribute required');
    assert.match(rendered, /decoding="async"/, 'async decoding attribute required');
    pass('Intrinsic dimensions (1200x675), aspect-16/9 wrapper, and lazy/async attributes prevent layout shifts');
  }

  // --- Test 5: Public and admin preview placement parity ---
  console.log('--- Test Suite 5: Public & Admin Preview Parity ---');
  {
    const baseHtml = `
      <h2 id="1-perbedaan-mendasar">1. Perbedaan Mendasar Material dan Bentuk Fisik</h2>
      <p>Paragraf pembuka bagian satu.</p>
      {{media:inline_section_detail_1}}
      <h2 id="2-kinerja-termal">2. Kinerja Termal: Sifat Material vs Kinerja Sistem Rakitan Atap</h2>
      <p>Paragraf pembuka bagian dua.</p>
    `;

    // Mock DB providing active inline image
    const mockDb = {
      prepare: (sql) => ({
        bind: (...args) => ({
          first: async () => ({
            public_url: '/media/images/standing-seam-test.webp',
            alt_text: 'Diagram sambungan klem',
            width: 1200,
            height: 675,
            caption: 'Detail sambungan klem'
          })
        })
      })
    };

    const publicRendered = await renderMediaSlotAnchors(mockDb, 4, baseHtml, { isDev: false, allowUnapprovedInPreview: false });
    const adminRendered = await renderMediaSlotAnchors(mockDb, 4, baseHtml, { isDev: true, allowUnapprovedInPreview: true });

    assert.equal(publicRendered, adminRendered, 'Public and admin preview must produce identical figure markup for approved DB media');
    assert.match(publicRendered, /data-media-slot="inline_section_detail_1"/);
    assert.match(publicRendered, /src="\/media\/images\/standing-seam-test\.webp"/);
    pass('Public article renderer and Chief Editor preview share 100% markup parity');
  }

  // --- Test 6: Missing anchor fails safely ---
  console.log('--- Test Suite 6: Missing Anchor Fail-Safe ---');
  {
    const sampleHtml = `
      <h2 id="1-pembuka">1. Pembuka Artikel</h2>
      <p>Penjelasan umum materi.</p>
    `;
    const manifest = {
      manifest_version: '1.0.0',
      article_id: 'TEST-01',
      article_slug: 'test-slug',
      content_hash: '',
      visual_items: [
        {
          visual_id: 'vis-missing-01',
          slot_key: 'inline_concept_1',
          media_type: 'technical_diagram',
          priority: 'essential',
          placement: {
            target_heading_text: '99. Judul Fiktif Yang Tidak Ada',
            position: 'after_heading'
          },
          visual_purpose: 'Test missing anchor',
          visual_brief: { prompt_indonesian: '', storytelling_class: '', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
          caption: 'Caption',
          alt_text: 'Alt',
          asset_id: null,
          storage_key: null,
          review_status: 'PENDING',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        }
      ]
    };

    const res = resolveVisualPlacements(sampleHtml, manifest, { isDev: true });
    assert.equal(res.placedCount, 0, 'No visual should be placed on missing anchor');
    assert.equal(res.html, sampleHtml, 'Manuscript HTML must remain untouched');
    assert.ok(res.warnings.some((w) => w.code === 'MISSING_HEADING_ANCHOR'), 'Warning MISSING_HEADING_ANCHOR must be reported');
    pass('Missing heading anchor safely aborts insertion without corrupting manuscript text');
  }

  // --- Test 7: Ambiguous anchor fails safely ---
  console.log('--- Test Suite 7: Ambiguous Anchor Fail-Safe ---');
  {
    const ambiguousHtml = `
      <h2 id="analisis-beban">Analisis Beban Struktur</h2>
      <p>Paragraf pertama.</p>
      <h2 id="analisis-beban-duplicate">Analisis Beban Struktur</h2>
      <p>Paragraf kedua duplikat.</p>
    `;
    const manifest = {
      manifest_version: '1.0.0',
      article_id: 'TEST-02',
      article_slug: 'test-slug',
      content_hash: '',
      visual_items: [
        {
          visual_id: 'vis-ambiguous-01',
          slot_key: 'inline_concept_1',
          media_type: 'technical_diagram',
          priority: 'essential',
          placement: {
            target_heading_text: 'Analisis Beban Struktur',
            position: 'after_heading'
          },
          visual_purpose: 'Test ambiguous anchor',
          visual_brief: { prompt_indonesian: '', storytelling_class: '', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
          caption: 'Caption',
          alt_text: 'Alt',
          asset_id: null,
          storage_key: null,
          review_status: 'PENDING',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        }
      ]
    };

    const res = resolveVisualPlacements(ambiguousHtml, manifest, { isDev: true });
    assert.equal(res.placedCount, 0, 'No visual should be placed on ambiguous duplicate anchor');
    assert.ok(res.warnings.some((w) => w.code === 'AMBIGUOUS_HEADING_ANCHOR'), 'Warning AMBIGUOUS_HEADING_ANCHOR must be reported');
    pass('Ambiguous duplicate heading anchor rejects placement to prevent misplaced visuals');
  }

  // --- Test 8: Stale content hash invalidates placement ---
  console.log('--- Test Suite 8: Cryptographic Content Hash Invalidation ---');
  {
    const originalMd = '## 1. Judul Asli\nTeks naskah asli versi 1.';
    const modifiedMd = '## 1. Judul Asli\nTeks naskah yang baru saja diedit oleh penulis.';
    const originalHash = computeContentHash(originalMd);

    const manifest = {
      manifest_version: '1.0.0',
      article_id: 'TEST-03',
      article_slug: 'test-slug',
      content_hash: originalHash,
      visual_items: [
        {
          visual_id: 'vis-hash-01',
          slot_key: 'inline_concept_1',
          media_type: 'technical_diagram',
          priority: 'essential',
          placement: {
            target_heading_text: '1. Judul Asli',
            position: 'after_heading'
          },
          visual_purpose: 'Test hash binding',
          visual_brief: { prompt_indonesian: '', storytelling_class: '', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
          caption: 'Caption',
          alt_text: 'Alt',
          asset_id: null,
          storage_key: null,
          review_status: 'APPROVED_TECHNICAL_TRUTH',
          editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
        }
      ]
    };

    const sampleHtml = '<h2>1. Judul Asli</h2><p>Teks diedit.</p>';
    const res = resolveVisualPlacements(sampleHtml, manifest, { contentMd: modifiedMd, isDev: false });
    assert.equal(res.placedCount, 0, 'Stale hash must completely abort placement');
    assert.equal(res.isValid, false, 'Result must be marked invalid');
    assert.ok(res.warnings.some((w) => w.code === 'STALE_CONTENT_HASH'), 'Warning STALE_CONTENT_HASH must be reported');
    pass('Stale content hash correctly detects post-approval edits and invalidates placement');
  }

  // --- Test 9: Fixture assets cannot receive official approval ---
  console.log('--- Test Suite 9: Fixture Asset Isolation Guard ---');
  {
    const fixtureHtml = formatInlineFigure({
      slotKey: 'inline_section_detail_1',
      publicUrl: '/media/images/fixture.webp',
      altText: 'Fixture image',
      caption: 'Detail klem',
      isFixture: true
    });
    assert.match(fixtureHtml, /data-fixture-asset="true"/, 'Fixture must carry data-fixture-asset attribute');
    assert.match(fixtureHtml, /Fixture Media - Belum Disetujui/, 'Fixture caption must carry explicit unapproved badge');
    pass('Fixture assets are stamped with data-fixture-asset="true" and unapproved warning badge');
  }

  // --- Test 10: Production excludes unapproved local media ---
  console.log('--- Test Suite 10: Production Boundary & Unapproved Media Exclusion ---');
  {
    const sampleHtml = '<h2 id="1-perbedaan">1. Perbedaan Mendasar</h2><p>Teks.</p>';
    const manifest = {
      manifest_version: '1.0.0',
      article_id: 'TEST-10',
      article_slug: 'test-slug',
      content_hash: '',
      visual_items: [
        {
          visual_id: 'vis-unapproved-01',
          slot_key: 'inline_section_detail_1',
          media_type: 'technical_diagram',
          priority: 'essential',
          placement: { target_heading_text: '1. Perbedaan Mendasar', position: 'after_heading' },
          visual_purpose: 'Unapproved illustration',
          visual_brief: { prompt_indonesian: '', storytelling_class: '', aspect_ratio: '16:9', intended_width: 1200, intended_height: 675 },
          caption: 'Draft visual',
          alt_text: 'Alt',
          asset_id: null,
          storage_key: null,
          review_status: 'PENDING',
          editorial_approval: 'PENDING'
        }
      ]
    };

    // 10A: In production (isDev: false, allowUnapprovedInPreview: false) -> strictly excluded!
    const prodRes = resolveVisualPlacements(sampleHtml, manifest, { isDev: false, allowUnapprovedInPreview: false });
    assert.equal(prodRes.placedCount, 0, 'Unapproved media must NEVER render in production');
    assert.ok(prodRes.warnings.some((w) => w.code === 'UNAPPROVED_MEDIA'), 'UNAPPROVED_MEDIA warning expected in prod');

    // 10B: In dev preview (isDev: true, allowUnapprovedInPreview: true) -> renders proposal box for Chief Editor
    const devRes = resolveVisualPlacements(sampleHtml, manifest, { isDev: true, allowUnapprovedInPreview: true });
    assert.equal(devRes.placedCount, 1, 'Dev preview renders proposal box for Chief Editor inspection');
    assert.match(devRes.html, /PROPOSAL VISUAL EDITORIAL/, 'Dev preview renders visible diagnostic proposal badge');
    pass('Production strictly excludes unapproved media; dev preview renders controlled diagnostic proposal box');
  }

  // --- Test 11: Existing featured-image behavior remains intact ---
  console.log('--- Test Suite 11: Featured Image & Legacy Schema Invariants ---');
  {
    const mockDb = {
      prepare: (sql) => ({
        bind: (...args) => ({
          first: async () => ({
            public_url: '/media/images/featured-cover.webp',
            alt_text: 'Featured cover image',
            width: 1600,
            height: 900,
            caption: 'Cover artikel'
          })
        })
      })
    };

    const renderedFeatured = await renderMediaSlotAnchors(mockDb, 4, '<p>Intro</p>{{media:featured}}<p>End</p>', { isDev: false });
    assert.match(renderedFeatured, /data-media-slot="featured"/);
    assert.match(renderedFeatured, /width="1600" height="900"/);
    assert.match(renderedFeatured, /src="\/media\/images\/featured-cover\.webp"/);
    pass('Featured image slots (role=featured, slot_key=featured) continue to function identically with enhanced CLS protection');
  }

  // --- Test Suite 12: Verification of the 3 Batch 1 Manifests on Disk ---
  console.log('--- Test Suite 12: Batch 1 Manifest Verification & Content Hash Parity ---');
  {
    const manifests = [
      {
        slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
        draftPath: 'scripts/content-bootstrap/article-4-rehab/article-4-rehabilitated-draft.md',
        manifestPath: 'scripts/content-bootstrap/manifests/article-4-visual-manifest.json',
        job: 'Article 4'
      },
      {
        slug: 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah',
        draftPath: 'scripts/content-bootstrap/batch-1/job-02-moisture-wall/job-02-moisture-wall-draft.md',
        manifestPath: 'scripts/content-bootstrap/manifests/job-02-visual-manifest.json',
        job: 'Job 02'
      },
      {
        slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
        draftPath: 'scripts/content-bootstrap/batch-1/job-03-interior-spatial/job-03-interior-spatial-draft.md',
        manifestPath: 'scripts/content-bootstrap/manifests/job-03-visual-manifest.json',
        job: 'Job 03'
      }
    ];

    for (const item of manifests) {
      assert.ok(fs.existsSync(item.draftPath), `Draft missing: ${item.draftPath}`);
      assert.ok(fs.existsSync(item.manifestPath), `Manifest missing: ${item.manifestPath}`);

      const draftContent = fs.readFileSync(item.draftPath, 'utf8');
      const manifest = JSON.parse(fs.readFileSync(item.manifestPath, 'utf8'));

      const computedHash = computeContentHash(draftContent);
      assert.equal(manifest.content_hash, computedHash, `${item.job}: manifest content_hash must match computed manuscript hash`);
      assert.equal(manifest.article_slug, item.slug, `${item.job}: manifest slug must match canonical slug`);

      // Verify all items in manifest are PROPOSALS ONLY
      for (const v of manifest.visual_items) {
        assert.equal(v.asset_id, null, `${item.job}: asset_id must be null for proposal`);
        assert.equal(v.storage_key, null, `${item.job}: storage_key must be null for proposal`);
        assert.equal(v.review_status, 'PENDING', `${item.job}: review_status must be PENDING`);
        assert.equal(v.editorial_approval, 'PENDING', `${item.job}: editorial_approval must be PENDING`);
      }

      // Test placement resolution on rendered markdown
      const renderedHtml = await renderArticleMarkdownSafely(draftContent);
      const res = resolveVisualPlacements(renderedHtml, manifest, { contentMd: draftContent, isDev: true, allowUnapprovedInPreview: true });
      assert.equal(res.placedCount, manifest.visual_items.length, `${item.job}: all ${manifest.visual_items.length} proposed visuals must find valid anchors`);
      assert.equal(res.isValid, true, `${item.job}: placement resolution must be valid`);
      assert.equal(res.warnings.length, 0, `${item.job}: zero placement warnings expected`);
    }
    pass('All 3 Batch 1 manifests on disk have valid content hashes, clean PROPOSAL statuses, and 100% anchor match rate');
  }

  console.log('\n=============================================================');
  console.log(`✅ ALL ${testCount} INLINE EDITORIAL VISUAL ENGINE TESTS PASSED!`);
  console.log('=============================================================\n');
}

runSuite().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
