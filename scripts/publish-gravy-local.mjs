/**
 * Gravy Post Pipeline — End-to-End Local Runner
 * Validates editorial/SEO rules, applies transparent rancangloka.com watermark (1280x720 AVIF),
 * uploads 5 assets to R2, inserts article into D1 (author_id = 3), and triggers semantic auto-linking.
 *
 * Usage:
 *   node scripts/publish-gravy-local.mjs <path/to/payload.json>
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  allocateDailyScheduleSlot,
  applyWatermark,
  countWords,
  mdToHtml,
  randomPublishTime,
  splitFatParagraphs,
  validateArticle
} from './gravy-post-template.mjs';

const DAILY_ARTICLE_LIMIT = 10;

const payloadPath = process.argv[2];
if (!payloadPath) {
  console.error('Usage: node scripts/publish-gravy-local.mjs <payload.json>');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(payloadPath, 'utf8'));
const workDir = path.dirname(payloadPath);
const astroDir = process.cwd();

if (!Array.isArray(data.images) || data.images.length !== 5) {
  throw new Error('Exactly 5 images (1 cover + 4 inline) are required!');
}
for (const img of data.images) {
  if (!fs.existsSync(img.src)) {
    throw new Error(`Missing source image file: ${img.src}`);
  }
}

const lines = String(data.content_md || '')
  .split('\n')
  .filter((l) => !/^\{\{inline\d+\}\}$/.test(l.trim()));
const h2Indices = [];
for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('## ')) h2Indices.push(i);
}

// Pre-validate editorial & SEO prose before uploading anything to R2
validateArticle({
  title: data.title,
  slug: data.slug,
  description: data.description,
  focusKeyword: data.focus_keyword,
  keyTakeaways: data.key_takeaways,
  content_md: `${lines.join('\n')}\n\n![p1](/media/tmp1)\n![p2](/media/tmp2)\n![p3](/media/tmp3)\n![p4](/media/tmp4)`,
  featured_image: `/media/articles/${data.slug}/cover.avif`
});

// 1. Watermark transparan & konversi 1280x720 AVIF, upload ke R2
const r2Base = '/media';
const uploadedUrls = [];

for (let i = 0; i < data.images.length; i++) {
  const img = data.images[i];
  const r2Key = `articles/${data.slug}/${img.name}.avif`;
  const outAvif = path.join(workDir, `${data.slug}_${img.name}.avif`);

  await applyWatermark(img.src, outAvif, 1280, 720);

  execSync(`npx wrangler r2 object put rancangloka-media/${r2Key} --file="${outAvif}" --content-type=image/avif --remote`, {
    cwd: astroDir,
    stdio: 'inherit'
  });
  uploadedUrls.push(`${r2Base}/${r2Key}`);
}

const coverUrl = uploadedUrls[0];
const inlineUrls = uploadedUrls.slice(1);

// 2. Sisipkan 4 inline images di ~20%, ~40%, ~60%, ~80% posisi heading ##

const positions = [0.2, 0.4, 0.6, 0.8].map((p) =>
  Math.min(h2Indices.length - 1, Math.max(0, Math.floor(h2Indices.length * p)))
);
for (let i = 1; i < positions.length; i++) {
  if (positions[i] <= positions[i - 1]) positions[i] = Math.min(h2Indices.length - 1, positions[i - 1] + 1);
}

const insertedMap = new Map();
for (let i = 0; i < inlineUrls.length; i++) {
  const h2LineIdx = h2Indices[positions[i]];
  insertedMap.set(h2LineIdx, {
    url: inlineUrls[i],
    alt: data.images[i + 1].alt || data.images[i + 1].caption || data.title,
    caption: data.images[i + 1].caption || ''
  });
}

const finalMdLines = [];
for (let i = 0; i < lines.length; i++) {
  finalMdLines.push(lines[i]);
  if (insertedMap.has(i)) {
    const item = insertedMap.get(i);
    finalMdLines.push('');
    finalMdLines.push(`<figure><img src="${item.url}" alt="${item.alt}" loading="lazy" /><figcaption style="font-size:0.8125rem;color:#64748b;margin-top:0.5rem;text-align:center;">${item.caption}</figcaption></figure>`);
    finalMdLines.push('');
  }
}
const finalMd = splitFatParagraphs(finalMdLines.join('\n'));

// 3. Validasi Ketat Editorial, SEO, & Karantina setelah inline terpasang
const validationInput = {
  title: data.title,
  slug: data.slug,
  description: data.description,
  focusKeyword: data.focus_keyword,
  keyTakeaways: data.key_takeaways,
  content_md: finalMd,
  featured_image: coverUrl
};
const { words } = validateArticle(validationInput);
const contentHtml = mdToHtml(finalMd);
const readingTime = Math.max(4, Math.ceil(words / 200));
const status = data.status === 'scheduled' ? 'scheduled' : 'draft';
let pubAt = '';
if (data.published_at && data.published_at !== 'auto') {
  pubAt = data.published_at.length === 10 ? randomPublishTime(data.published_at) : data.published_at;
} else if (status === 'scheduled') {
  const rawSched = execSync('npx wrangler d1 execute rancangloka_db --remote --command "SELECT published_at FROM articles WHERE status IN (\'scheduled\', \'published\');" --json', { cwd: astroDir, encoding: 'utf8' });
  const existing = JSON.parse(rawSched)[0]?.results?.map((r) => r.published_at) || [];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  pubAt = allocateDailyScheduleSlot(existing, tomorrow, DAILY_ARTICLE_LIMIT, DAILY_ARTICLE_LIMIT);
}
const esc = (s) => String(s ?? '').replace(/'/g, "''");

let sql = `INSERT INTO articles (
  slug, title, description, content_md, content_html,
  featured_image, image_alt, category_id, author_id, status,
  reading_time_minutes, key_takeaways, focus_keyword, published_at, created_at, updated_at
) VALUES (
  '${esc(data.slug)}',
  '${esc(data.title)}',
  '${esc(data.description)}',
  '${esc(finalMd)}',
  '${esc(contentHtml)}',
  '${esc(coverUrl)}',
  '${esc(data.images[0].alt || data.title)}',
  ${Number(data.category_id || 1)},
  3,
  '${status}',
  ${readingTime},
  '${esc(JSON.stringify(data.key_takeaways))}',
  '${esc(data.focus_keyword)}',
  '${esc(pubAt)}',
  datetime('now'),
  datetime('now')
);
INSERT OR IGNORE INTO article_categories (article_id, category_id, is_primary)
SELECT id, category_id, 1 FROM articles WHERE slug = '${esc(data.slug)}';`;

if (Array.isArray(data.secondary_categories) && data.secondary_categories.length > 0) {
  const secSql = data.secondary_categories
    .map((cid) => `INSERT OR IGNORE INTO article_categories (article_id, category_id, is_primary) SELECT id, ${Number(cid)}, 0 FROM articles WHERE slug = '${esc(data.slug)}';`)
    .join('\n');
  sql += `\n${secSql}`;
}

const sqlPath = path.join(workDir, `${data.slug}.sql`);
fs.writeFileSync(sqlPath, sql, 'utf8');

execSync(`npx wrangler d1 execute rancangloka_db --remote --file="${sqlPath}"`, {
  cwd: astroDir,
  stdio: 'inherit'
});

// 4. Otomasi Internal Link Semantik via INTERNAL-LINK-ENGINE-1
execSync(`node scripts/auto-link-articles.mjs --slug "${data.slug}"`, {
  cwd: astroDir,
  stdio: 'inherit'
});

console.log(`SUCCESS: ${data.title} (${words} words) inserted as ${status} + auto-linked via INTERNAL-LINK-ENGINE-1.`);
