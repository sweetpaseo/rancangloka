/**
 * RancangLoka — Batch 1 Publication Blocker Stabilization Regression Suite
 * Tests:
 * 1. Equivalent whitespace normalization (CRLF/LF, multi-spaces, tabs).
 * 2. Real content changes detection (tamper detection).
 * 3. Valid existing approval integrity (Approval ID #6 on Article #9993).
 * 4. Stale approval detection on content mutation.
 * 5. Manifest hash matching across all Batch 1 manifests.
 * 6. Inline media anchor resolution with zero STALE_CONTENT_HASH warnings.
 * 7. Category validation gate passes for 'sistem-konstruksi-rumah' (Article #9993).
 * 8. Exactly 9 canonical media bindings active in local D1.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const dbPath = path.resolve(
  rootDir,
  '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite'
);

const { generateContentHash, normalizeContentForHash } = await import('../src/lib/seo.ts');
const { computeCanonicalContentHash, computeContentHash, resolveVisualPlacements } = await import('../src/lib/media/anchor-resolver.ts');
const { loadArticleVisualManifest } = await import('../src/lib/media/manifest-loader.ts');
const { evaluateArticleReadiness } = await import('../src/lib/publication/service.ts');
const { normalizeDb } = await import('../src/lib/media/candidate-promotion.ts');

test('Batch 1 Publication Blocker Stabilization Suite', async (t) => {
  const sqlite = new DatabaseSync(dbPath, { open: true, readOnly: true });
  const db = normalizeDb(sqlite);

  // ---------------------------------------------------------------------------
  // TEST 1: Equivalent whitespace normalization
  // ---------------------------------------------------------------------------
  await t.test('1. Equivalent whitespace normalization produces identical canonical hashes', async () => {
    const baseText = '# Judul Artikel Panduan\n\nParagraf pertama dengan penjelasan teknis.';
    const crlfText = '# Judul Artikel Panduan\r\n\r\nParagraf pertama dengan penjelasan teknis.';
    const extraSpaceText = '  # Judul   Artikel   Panduan \n\n  Paragraf   pertama   dengan   penjelasan   teknis.  ';
    const tabText = '# Judul\tArtikel\tPanduan\n\nParagraf\tpertama\tdengan\tpenjelasan\tteknis.';

    const hashBaseAsync = await generateContentHash(baseText);
    const hashBaseSync = computeCanonicalContentHash(baseText);
    const hashBaseAlias = computeContentHash(baseText);

    assert.equal(hashBaseAsync, hashBaseSync, 'seo.ts and anchor-resolver.ts must produce identical hashes');
    assert.equal(hashBaseSync, hashBaseAlias, 'computeContentHash must be alias of computeCanonicalContentHash');

    const hashCrlf = computeCanonicalContentHash(crlfText);
    const hashExtraSpace = computeCanonicalContentHash(extraSpaceText);
    const hashTab = computeCanonicalContentHash(tabText);

    assert.equal(hashCrlf, hashBaseSync, 'CRLF and LF must produce identical canonical content hash');
    assert.equal(hashExtraSpace, hashBaseSync, 'Extra whitespace must produce identical canonical content hash');
    assert.equal(hashTab, hashBaseSync, 'Tabs and spaces must produce identical canonical content hash');
  });

  // ---------------------------------------------------------------------------
  // TEST 2: Real content changes detection
  // ---------------------------------------------------------------------------
  await t.test('2. Real content changes strictly produce different hashes', async () => {
    const textA = '# Panduan Talang Air\n\nPeriksa kemiringan talang minimal 1 persen.';
    const textB = '# Panduan Talang Air\n\nPeriksa kemiringan talang minimal 2 persen.';

    const hashA = computeCanonicalContentHash(textA);
    const hashB = computeCanonicalContentHash(textB);

    assert.notEqual(hashA, hashB, 'Substantive text changes must never produce the same hash');
  });

  // ---------------------------------------------------------------------------
  // TEST 3: Valid existing approval (Approval ID #6 on Article #9993)
  // ---------------------------------------------------------------------------
  await t.test('3. Article #9993 Approval ID #6 matches stored content_hash and active media', () => {
    const article = sqlite.prepare('SELECT id, slug, status, content_md, content_hash FROM articles WHERE id = 9993').get();
    assert.ok(article, 'Article #9993 must exist in local D1');

    const approval = sqlite.prepare('SELECT * FROM article_editorial_approvals WHERE article_id = 9993 AND id = 6').get();
    assert.ok(approval, 'Approval ID #6 must exist');
    assert.equal(approval.approval_status, 'APPROVED');
    assert.equal(approval.approved_by, 'editorial_editor');

    // Canonical content hash verification
    const computedCanonical = computeCanonicalContentHash(article.content_md);
    assert.equal(article.content_hash, computedCanonical, 'Article content_hash in D1 must match canonical hash');
    assert.equal(approval.approved_content_hash, article.content_hash, 'Approval approved_content_hash must match D1 content_hash');
    assert.equal(approval.approved_content_hash, computedCanonical, 'Approval must match fresh canonical hash of content_md');

    // Canonical featured media verification
    const featuredMedia = sqlite.prepare(
      "SELECT asset_id FROM article_media WHERE article_id = 9993 AND role = 'featured' AND is_active = 1"
    ).get();
    assert.ok(featuredMedia, 'Article #9993 must have active featured media');
    assert.equal(approval.approved_asset_id, featuredMedia.asset_id, 'Approval must be bound to active featured asset_id');
  });

  // ---------------------------------------------------------------------------
  // TEST 4: Stale approval detection on content mutation
  // ---------------------------------------------------------------------------
  await t.test('4. Stale approval detection identifies drifted content without false negatives', () => {
    const article = sqlite.prepare('SELECT content_md, content_hash FROM articles WHERE id = 9993').get();
    const approval = sqlite.prepare('SELECT approved_content_hash FROM article_editorial_approvals WHERE id = 6').get();

    // With unchanged content:
    const freshHash = computeCanonicalContentHash(article.content_md);
    assert.equal(freshHash === approval.approved_content_hash, true, 'Unchanged content is valid');

    // With mutated content:
    const mutatedContent = article.content_md + '\n\nParagraf baru yang belum disetujui editor.';
    const mutatedHash = computeCanonicalContentHash(mutatedContent);
    assert.notEqual(mutatedHash, approval.approved_content_hash, 'Mutated content must trigger drift');
    assert.equal(mutatedHash === approval.approved_content_hash, false, 'Mutated content strictly fails check');
  });

  // ---------------------------------------------------------------------------
  // TEST 5: Manifest hash matching across all Batch 1 manifests
  // ---------------------------------------------------------------------------
  await t.test('5. All 3 Batch 1 manifests match canonical content hashes of local articles', async () => {
    const manifestMappings = [
      { articleId: 9993, manifestPath: 'scripts/content-bootstrap/manifests/job-02-visual-manifest.json' },
      { articleId: 9999, manifestPath: 'scripts/content-bootstrap/manifests/job-04-balkon-visual-manifest.json' },
      { articleId: 10000, manifestPath: 'scripts/content-bootstrap/manifests/job-03-visual-manifest.json' }
    ];

    for (const m of manifestMappings) {
      const art = sqlite.prepare('SELECT id, slug, content_md, content_hash FROM articles WHERE id = ?').get(m.articleId);
      const manifest = JSON.parse(fs.readFileSync(m.manifestPath, 'utf8'));

      const canonicalHash = computeCanonicalContentHash(art.content_md);
      assert.equal(art.content_hash, canonicalHash, `Article #${art.id} D1 content_hash must match canonical hash`);
      assert.equal(manifest.content_hash, canonicalHash, `Manifest ${m.manifestPath} must match canonical hash`);
      assert.equal(manifest.content_hash, art.content_hash, `Manifest and Article D1 hash must match identically`);
    }
  });

  // ---------------------------------------------------------------------------
  // TEST 6: Inline media anchor resolution with zero STALE_CONTENT_HASH warnings
  // ---------------------------------------------------------------------------
  await t.test('6. Inline media anchor resolution succeeds with zero STALE_CONTENT_HASH warnings', async () => {
    for (const id of [9993, 9999, 10000]) {
      const art = sqlite.prepare('SELECT id, slug, content_md, content_html FROM articles WHERE id = ?').get(id);
      const manifest = await loadArticleVisualManifest({ slug: art.slug });
      assert.ok(manifest, `Manifest for article #${id} must load successfully`);

      const result = resolveVisualPlacements(art.content_html, manifest, {
        contentMd: art.content_md,
        isDev: true,
        allowUnapprovedInPreview: true
      });

      assert.equal(result.isValid, true, `Article #${id} placement resolution must be valid`);
      assert.equal(result.placedCount, 2, `Article #${id} must place both supporting visuals`);
      assert.equal(result.warnings.length, 0, `Article #${id} must have 0 warnings (no STALE_CONTENT_HASH)`);
    }
  });

  // ---------------------------------------------------------------------------
  // TEST 7: Category validation gate passes for 'sistem-konstruksi-rumah' (Article #9993)
  // ---------------------------------------------------------------------------
  await t.test('7. Category gate passes for Article #9993 without CATEGORY_INVALID blocker', async () => {
    const res = await evaluateArticleReadiness(db, 9993);

    assert.equal(res.checks.article_integrity, 'PASS', 'article_integrity check must PASS');
    assert.equal(res.checks.publication_metadata, 'PASS', 'publication_metadata check must PASS');
    assert.equal(res.checks.human_approval, 'PASS', 'human_approval check must PASS');
    assert.equal(res.checks.visual_media, 'PASS', 'visual_media check must PASS');
    assert.equal(res.checks.editorial_guards, 'PASS', 'editorial_guards check must PASS');
    assert.equal(res.checks.evidence_and_citations, 'PASS', 'evidence_and_citations check must PASS');

    assert.equal(res.blockers.includes('CATEGORY_INVALID'), false, 'CATEGORY_INVALID must not be present');
    assert.equal(res.blockers.length, 0, 'Article #9993 must have 0 blockers');
    assert.equal(res.is_ready, true, 'Article #9993 must be is_ready = true');
    assert.equal(res.overall_status, 'READY_TO_SCHEDULE', 'Article #9993 must be READY_TO_SCHEDULE');
  });

  // ---------------------------------------------------------------------------
  // TEST 8: Canonical media bindings completeness (9/9)
  // ---------------------------------------------------------------------------
  await t.test('8. Exactly 9 canonical media bindings are active in local D1', () => {
    const rows = sqlite.prepare(`
      SELECT am.id, am.article_id, am.slot_key, am.role, am.asset_id, am.is_active,
             ma.status as asset_status, ma.public_url
      FROM article_media am
      JOIN media_assets ma ON am.asset_id = ma.asset_id
      WHERE am.article_id IN (9993, 9999, 10000) AND am.is_active = 1
      ORDER BY am.article_id, am.role, am.slot_key
    `).all();

    assert.equal(rows.length, 9, 'Must have exactly 9 active canonical bindings across Batch 1');

    const byArticle = {
      9993: rows.filter((r) => r.article_id === 9993),
      9999: rows.filter((r) => r.article_id === 9999),
      10000: rows.filter((r) => r.article_id === 10000)
    };

    assert.equal(byArticle[9993].length, 3, 'Article #9993 must have exactly 3 bindings (1 featured + 2 inline)');
    assert.equal(byArticle[9999].length, 3, 'Article #9999 must have exactly 3 bindings (1 featured + 2 inline)');
    assert.equal(byArticle[10000].length, 3, 'Article #10000 must have exactly 3 bindings (1 featured + 2 inline)');

    // Verify all assets are VALIDATED and local files exist on disk
    for (const r of rows) {
      assert.equal(r.asset_status, 'VALIDATED', `Asset ${r.asset_id} must be VALIDATED`);
      const publicPath = path.resolve(rootDir, 'public' + r.public_url);
      assert.ok(fs.existsSync(publicPath), `Aset file must exist at ${publicPath}`);
    }

    // Verify specific missing candidates are now bound:
    const s1_9993 = byArticle[9993].find((r) => r.slot_key === 'inline_concept_diagram_1');
    assert.ok(s1_9993, 'Article #9993 must have inline_concept_diagram_1 binding');
    assert.ok(s1_9993.public_url.includes('candidate-9993-s1-jalur-rembesan-svg'), 'Must bind candidate-9993-s1-jalur-rembesan-svg');

    const s1_9999 = byArticle[9999].find((r) => r.slot_key === 'inline_concept_diagram_1');
    assert.ok(s1_9999, 'Article #9999 must have inline_concept_diagram_1 binding');
    assert.ok(s1_9999.public_url.includes('candidate-9999-s1-meja-gantung-railing-flux-v2'), 'Must bind candidate-9999-s1-meja-gantung-railing-flux-v2');
  });

  // ---------------------------------------------------------------------------
  // TEST 9: Safety Invariants: Articles strictly remain draft
  // ---------------------------------------------------------------------------
  await t.test('9. Safety Invariants: All Batch 1 articles remain in draft status', () => {
    const articles = sqlite.prepare('SELECT id, status FROM articles WHERE id IN (9993, 9999, 10000)').all();
    for (const a of articles) {
      assert.equal(a.status, 'draft', `Article #${a.id} must strictly remain draft`);
    }
  });
});

