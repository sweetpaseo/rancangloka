/**
 * RancangLoka — Rehabilitate Article #9993 in Local Miniflare D1 Database
 * Focus: Semantic Placement of Rising Damp visual directly to Section 2.A Rising Damp!
 */

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { parseArticleMarkdown } from '../src/lib/article/parser.ts';
import { validateArticle } from '../src/lib/article/validator.ts';
import { generateContentHash, calculateReadingTime } from '../src/lib/seo.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { computeCanonicalContentHash } from '../src/lib/media/anchor-resolver.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const mdPath = path.resolve(__dirname, 'content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md');
const rawMd = fs.readFileSync(mdPath, 'utf8');

const validation = validateArticle(rawMd);
if (!validation.isValid) {
  console.error('Article validation failed:', validation.errors);
  process.exit(1);
}

const parsed = parseArticleMarkdown(rawMd);
const contentHash = await generateContentHash(parsed.markdownBody);
const canonicalHash = computeCanonicalContentHash(parsed.markdownBody);
const readingTime = calculateReadingTime(parsed.markdownBody);
const renderedHtml = await renderArticleMarkdownSafely(parsed.markdownBody);

console.log('--- REHABILITATION STATS ---');
console.log('Canonical Hash:', contentHash);
console.log('Reading Time:', readingTime, 'minutes');
console.log('HTML Length:', renderedHtml.length);
console.log('HTML Has Duplicate H1?', /<h1[^>]*>/i.test(renderedHtml));

// Update Manifests with SEMANTIC PLACEMENT:
// Item 1 -> Heading 2 (Overview of 3 ingress pathways)
// Item 2 -> Heading 2.A (Detail Rising Damp physical tide mark & efflorescence)
const manifestPaths = [
  path.resolve(__dirname, 'content-bootstrap/manifests/job-02-visual-manifest.json'),
  path.resolve(__dirname, 'content-bootstrap/manifests/article-9993-visual-manifest.json'),
  path.resolve(__dirname, 'content-bootstrap/manifests/dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah-visual-manifest.json')
];

const updatedManifest = {
  manifest_version: '1.0.0',
  article_id: 'JOB-02-MOISTURE-WALL',
  article_slug: 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah',
  content_hash: contentHash,
  visual_items: [
    {
      visual_id: 'vis-job02-01-moisture-ingress-pathways',
      slot_key: 'inline_concept_diagram_1',
      media_type: 'annotated_illustration',
      priority: 'essential',
      placement: {
        target_heading_text: '2. Dari Mana Sebenarnya Air Merembes ke Dinding?',
        position: 'after_heading'
      },
      visual_purpose: 'Menggambarkan secara visual tiga arah rambatan kelembapan pada dinding bangunan tropis: kapilaritas air tanah di zona bawah, penetrasi tempias hujan pada zona tengah, dan rembesan gravitasi dari dak talang atap di zona atas.',
      visual_brief: {
        prompt_indonesian: 'Diagram potongan arsitektural dinding rumah tinggal 1 lantai di iklim tropis. Menunjukkan tiga vektor perambatan air: (1) panah kapilaritas air tanah naik melalui pori bata di atas sloof yang tidak memiliki trasram, (2) panah tempias hujan mendorong air masuk melalui retak rambut plesteran luar, (3) panah rembesan air gravitasi turun dari dak talang atap yang retak atau tersumbat. Anotasi jelas dan akurat secara teknik bangunan.',
        storytelling_class: 'FAILURE_ANATOMY_VISUAL',
        aspect_ratio: '16:9',
        intended_width: 1200,
        intended_height: 675
      },
      caption: 'Tiga jalur utama air masuk ke dinding rumah: tarikan air tanah dari bawah lantai, tempias hujan pada dinding luar, dan luapan talang atau dak bocor di atap.',
      alt_text: 'Diagram potongan dinding rumah memperlihatkan arah rembesan air dari tanah di bawah, tempias hujan di tengah, dan bocor talang di atas.',
      asset_id: 'ast_e196fbb21afe7d834ec0765e',
      storage_key: '/experimental-media/candidate-9993-s1-jalur-rembesan-svg.svg',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'vis-job02-02-rising-damp-detail',
      slot_key: 'inline_detail_close_up_1',
      media_type: 'detail_close_up',
      priority: 'essential',
      placement: {
        target_heading_text: 'A. Air Tanah yang Merayap Naik dari Bawah Lantai (*Rising Damp*)',
        position: 'after_heading'
      },
      visual_purpose: 'Menampilkan bukti fisik nyata kapilaritas air tanah (rising damp) pada zona bawah dinding: garis pasang surut horizontal (tide mark) 30–50 cm di atas plin keramik dan kristalisasi garam putih efloresensi.',
      visual_brief: {
        prompt_indonesian: 'Foto detail makro plesteran dinding bawah rumah tropis dengan garis batas pasang surut air tanah mendatar dan kristal garam putih efloresensi di atas plin keramik.',
        storytelling_class: 'FAILURE_ANATOMY_VISUAL',
        aspect_ratio: '16:9',
        intended_width: 1312,
        intended_height: 672
      },
      caption: 'Ciri khas air tanah yang merayap naik: garis batas basah mendatar di atas plin lantai, disertai rontokan serbuk garam putih (efloresensi) dan lapisan cat yang melepuh.',
      alt_text: 'Foto makro bagian bawah dinding di atas plin keramik memperlihatkan garis batas basah mendatar dan serbuk garam putih akibat naiknya air tanah.',
      asset_id: 'ast_art9993_inline_seedream_pro',
      storage_key: '/experimental-media/candidates/art9993_inline_seedream-pro.jpg',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ]
};

for (const mPath of manifestPaths) {
  fs.writeFileSync(mPath, JSON.stringify(updatedManifest, null, 2), 'utf8');
  console.log('Saved manifest to:', path.basename(mPath));
}

// Update Miniflare D1 SQLite
const dbPath = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const db = new DatabaseSync(dbPath);

const coverHeroUrl = '/experimental-media/candidates/art9993_cover_v2_seedream-pro.jpg';
const coverHeroAlt = 'Dinding interior rumah tinggal Indonesia memperlihatkan kantung cat melepuh dan terkelupas halus akibat tekanan kelembapan dinding, tersorot cahaya matahari pagi alami dari jendela samping.';

const updateArtStmt = db.prepare(`
  UPDATE articles
  SET content_md = ?,
      content_html = ?,
      content_hash = ?,
      reading_time_minutes = ?,
      featured_image = ?,
      image_alt = ?,
      description = ?,
      updated_at = datetime('now')
  WHERE id = 9993
`);

updateArtStmt.run(
  parsed.markdownBody,
  renderedHtml,
  contentHash,
  readingTime,
  coverHeroUrl,
  coverHeroAlt,
  parsed.frontmatter.description
);

console.log('Article 9993 successfully updated in D1 database!');

// Update article_media and media_assets in D1
// 1. Featured Asset
const upsertCoverAsset = db.prepare(`
  INSERT INTO media_assets (asset_id, media_type, source_type, storage_key, public_url, mime_type, width, height, file_size, sha256, alt_text, status, role)
  VALUES ('ast_art9993_cover_v2_seedream_pro', 'image', 'fal_generated', 'storage/experimental-media/candidates/art9993_cover_v2_seedream-pro.jpg', ?, 'image/jpeg', 1312, 672, 164659, 'cb7de8b1c1ea2c91585676e082ab8b7a1ecd7276d1e0b0409f4229f7e7402540', ?, 'VALIDATED', 'featured')
  ON CONFLICT(asset_id) DO UPDATE SET
    public_url = excluded.public_url,
    alt_text = excluded.alt_text,
    status = 'VALIDATED'
`);
upsertCoverAsset.run(coverHeroUrl, coverHeroAlt);

// 2. Inline 1 Asset (SVG diagram)
const updateSvgAsset = db.prepare(`
  UPDATE media_assets
  SET alt_text = ?,
      public_url = '/experimental-media/candidate-9993-s1-jalur-rembesan-svg.svg',
      status = 'VALIDATED'
  WHERE storage_key = 'storage/experimental-media/candidate-9993-s1-jalur-rembesan-svg.svg'
`);
updateSvgAsset.run('Diagram potongan arsitektural dinding rumah memperlihatkan arah pergerakan air dari kapilaritas tanah di bawah sloof, tempias angin pada dinding luar, dan rembesan talang atap di dekat plafon.');

// 3. Inline 2 Asset (Detail Rising Damp Seedream Pro)
const upsertInlineAsset = db.prepare(`
  INSERT INTO media_assets (asset_id, media_type, source_type, storage_key, public_url, mime_type, width, height, file_size, sha256, alt_text, status, role)
  VALUES ('ast_art9993_inline_seedream_pro', 'image', 'fal_generated', 'storage/experimental-media/candidates/art9993_inline_seedream-pro.jpg', '/experimental-media/candidates/art9993_inline_seedream-pro.jpg', 'image/jpeg', 1312, 672, 293888, 'b2314a2eb', ?, 'VALIDATED', 'inline')
  ON CONFLICT(asset_id) DO UPDATE SET
    public_url = excluded.public_url,
    alt_text = excluded.alt_text,
    status = 'VALIDATED'
`);
upsertInlineAsset.run('Foto makro zona bawah dinding di atas plin keramik memperlihatkan garis pasang surut horizontal dan kristal garam putih efloresensi akibat naiknya air tanah.');

// Bind article_media slots
db.prepare('DELETE FROM article_media WHERE article_id = 9993').run();

const insertMediaSlot = db.prepare(`
  INSERT INTO article_media (article_id, asset_id, role, slot_key, is_active, sort_order, caption)
  VALUES (?, ?, ?, ?, 1, ?, ?)
`);

insertMediaSlot.run(9993, 'ast_art9993_cover_v2_seedream_pro', 'featured', 'featured', 0, coverHeroAlt);
insertMediaSlot.run(9993, 'ast_e196fbb21afe7d834ec0765e', 'inline', 'inline_concept_diagram_1', 1, 'Tiga jalur utama air masuk ke dinding rumah: tarikan air tanah dari bawah lantai, tempias hujan pada dinding luar, dan luapan talang atau dak bocor di atap.');
insertMediaSlot.run(9993, 'ast_art9993_inline_seedream_pro', 'inline', 'inline_detail_close_up_1', 2, 'Ciri khas air tanah yang merayap naik: garis batas basah mendatar di atas plin lantai, disertai rontokan serbuk garam putih (efloresensi) dan lapisan cat yang melepuh.');

console.log('article_media slots rebound successfully for Article 9993!');

// Also save manifest in settings table so DB resolution succeeds immediately
const settingsStmt = db.prepare(`
  INSERT INTO settings (key, value, updated_at)
  VALUES ('visual_manifest:article:9993', ?, datetime('now'))
  ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
`);
settingsStmt.run(JSON.stringify(updatedManifest));

console.log('Saved visual manifest in settings table for article 9993.');
