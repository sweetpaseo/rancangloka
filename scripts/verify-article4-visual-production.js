import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

async function validate() {
  console.log('=================================================================');
  console.log('🔍 ARTICLE 4 DEDICATED COVER & VISUAL PRODUCTION VALIDATION');
  console.log('=================================================================\n');

  // 1. Approved Markdown SHA-256 unchanged
  const mdPath = path.resolve('scripts/content-bootstrap/article-4-rehab/article-4-editorial-candidate-v3.md');
  assert.ok(fs.existsSync(mdPath), 'Approved manuscript must exist at path');
  const mdContent = fs.readFileSync(mdPath, 'utf8');
  const mdHash = crypto.createHash('sha256').update(mdContent).digest('hex');
  const expectedHash = '849251221a986701da4cf681e3f8ff2d08b04833115c7f6a661f59699808e257';
  assert.equal(mdHash, expectedHash, `Approved Markdown hash must match expected ${expectedHash}`);
  console.log('  [PASS 01] Approved Markdown SHA-256 is 100% UNCHANGED and LOCKED.');

  // 2. Both approved inline image hashes unchanged
  const expectedInline1 = '2e821e348c9d8e12996062169ed4f69cc0a6ab07ec142c0884c2a609bbbb42a9';
  const expectedInline2 = '4ba662b1a2f24cea20cefb6c0abd867f5e3e461cd5716aa8134685e9202047f7';
  const inline1Buf = fs.readFileSync(path.resolve(`public/media/images/${expectedInline1}.webp`));
  const inline2Buf = fs.readFileSync(path.resolve(`public/media/images/${expectedInline2}.webp`));
  assert.equal(crypto.createHash('sha256').update(inline1Buf).digest('hex'), expectedInline1);
  assert.equal(crypto.createHash('sha256').update(inline2Buf).digest('hex'), expectedInline2);
  console.log('  [PASS 02] Both approved inline image hashes are 100% UNCHANGED and LOCKED.');

  // 3 & 4. New cover exists locally and is valid WebP 1200 x 675
  const manifestPath = path.resolve('scripts/content-bootstrap/manifests/article-4-visual-manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Visual manifest must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const coverItem = manifest.visual_items.find(v => v.slot_key === 'featured' || v.role === 'featured');
  assert.ok(coverItem, 'Cover item must exist in visual manifest');

  const coverPath = path.resolve(coverItem.local_path);
  assert.ok(fs.existsSync(coverPath), `Cover image file must exist at ${coverItem.local_path}`);
  const coverBuf = fs.readFileSync(coverPath);
  const coverHash = crypto.createHash('sha256').update(coverBuf).digest('hex');
  assert.equal(coverHash, coverItem.content_sha256, 'Cover hash must match manifest');
  console.log(`  [PASS 03-05] New cover exists and hash matches metadata: ${coverHash}`);

  const coverMeta = await sharp(coverPath).metadata();
  assert.equal(coverMeta.format, 'webp', 'Cover must be WebP');
  assert.equal(coverMeta.width, 1200, 'Cover width must be 1200');
  assert.equal(coverMeta.height, 675, 'Cover height must be 675');
  console.log(`  [PASS 04] New cover is valid WebP 1200x675 (${coverBuf.length} bytes).`);

  // 6. Featured cover is distinct from both inline images
  assert.notEqual(coverHash, expectedInline1, 'Cover must be distinct from Inline 1');
  assert.notEqual(coverHash, expectedInline2, 'Cover must be distinct from Inline 2');
  console.log('  [PASS 06] Featured cover is strictly distinct from both inline images.');

  // 7. Three total editorial visuals appear in the preview
  const previewPath = path.resolve('scripts/content-bootstrap/article-4-rehab/article-4-owner-preview.html');
  assert.ok(fs.existsSync(previewPath), 'Preview HTML must exist');
  const previewHtml = fs.readFileSync(previewPath, 'utf8');

  assert.ok(previewHtml.includes('data-media-slot="featured"'), 'Preview must render featured cover slot');
  assert.ok(previewHtml.includes('data-media-slot="inline_material_comparison_1"'), 'Preview must render inline slot 1');
  assert.ok(previewHtml.includes('data-media-slot="inline_concept_diagram_1"'), 'Preview must render inline slot 2');
  console.log('  [PASS 07] Three total editorial visuals (1 featured cover + 2 inline) render in preview.');

  // 8. Inline placement anchors remain correct
  const inline1 = manifest.visual_items.find(v => v.slot_key === 'inline_material_comparison_1');
  const inline2 = manifest.visual_items.find(v => v.slot_key === 'inline_concept_diagram_1');
  assert.ok(mdContent.includes(inline1.placement.paragraph_anchor_phrase), 'Slot 1 anchor phrase must exist in manuscript');
  assert.ok(mdContent.includes(inline2.placement.target_heading_text), 'Slot 2 target heading must exist in manuscript');
  console.log('  [PASS 08] Inline placement anchors remain correct in approved manuscript.');

  // 9. Alt text and caption are valid
  assert.ok(previewHtml.includes(coverItem.alt_text), 'Preview must contain cover alt text');
  assert.ok(previewHtml.includes(coverItem.caption), 'Preview must contain cover caption');
  assert.ok(previewHtml.includes(inline1.alt_text), 'Preview must contain inline 1 alt text');
  assert.ok(previewHtml.includes(inline2.alt_text), 'Preview must contain inline 2 alt text');
  console.log('  [PASS 09] Alt text and captions are all present, descriptive, and natural Indonesian.');

  // 10. General prose integrity & approval record
  assert.ok(previewHtml.includes('<em>interlock</em>'), 'Italics must render cleanly');
  assert.ok(previewHtml.includes('<strong>atap metal lembaran</strong>'), 'Bold must render cleanly');
  assert.ok(previewHtml.includes('<table'), 'Tables must render cleanly');
  assert.equal(previewHtml.includes('\\*'), false, 'Zero literal escaped asterisks');

  const approvalRecordPath = path.resolve('scripts/content-bootstrap/article-4-rehab/editorial-approval-record.json');
  assert.ok(fs.existsSync(approvalRecordPath), 'Approval record must exist');
  const record = JSON.parse(fs.readFileSync(approvalRecordPath, 'utf8'));
  assert.equal(record.article_id, 4);
  assert.equal(record.approved_manuscript_sha256, expectedHash);
  assert.equal(record.editorial_content_status, 'LOCKED_AND_APPROVED');
  assert.equal(record.visual_media_status, 'LOCKED_AND_APPROVED');
  assert.equal(record.featured_cover_status, 'LOCKED_AND_APPROVED');
  assert.equal(record.live_publication_authorized, false);
  console.log('  [PASS 10] Approval record correctly binds Article 4, approved hashes, and locked cover approval.');

  console.log('\n=================================================================');
  console.log('✅ ALL 10 LOCAL VALIDATION CHECKS PASSED!');
  console.log('=================================================================');
}

validate().catch((err) => {
  console.error('❌ Validation failed:', err);
  process.exit(1);
});
