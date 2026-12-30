/**
 * Gravy Post Pipeline — Standard Validation, Watermark & SQL Builder
 * Enforces all RancangLoka editorial & SEO invariants before D1 insert/update.
 */
import sharp from 'sharp';

export function countWords(markdown) {
  return markdown.replace(/!\[.*?\]\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean).length;
}

export function validateArticle(article) {
  const errors = [];
  const { title, slug, description, focusKeyword, keyTakeaways, content_md, featured_image } = article;

  if (!title || title.length < 40 || title.length > 65) {
    errors.push(`Title length must be 40-65 chars (got ${title?.length ?? 0})`);
  }
  if (!slug) errors.push('Missing slug');
  if (!description || description.length < 100 || description.length > 160) {
    errors.push(`Meta description must be 100-160 chars (got ${description?.length ?? 0})`);
  }
  if (!focusKeyword) errors.push('Missing focusKeyword');
  if (!featured_image) errors.push('Missing featured_image');
  if (!Array.isArray(keyTakeaways) || keyTakeaways.length === 0) {
    errors.push('keyTakeaways must be a non-empty array');
  }

  const words = countWords(content_md || '');
  if (words < 1000) {
    errors.push(`Article must be >= 1000 words (got ${words})`);
  }
  const inlineCount = ((content_md || '').match(/!\[[^\]]*\]\([^)]+\)/g) || []).length;
  if (inlineCount < 4) {
    errors.push(`Article must have at least 4 inline images (got ${inlineCount})`);
  }
  if ((content_md || '').includes('—')) {
    errors.push('Em-dash (—) is strictly forbidden');
  }

  const paragraphs = (content_md || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length > 0 && focusKeyword) {
    const kw = focusKeyword.toLowerCase();
    if (!paragraphs[0].toLowerCase().includes(kw)) {
      errors.push(`Focus keyword "${focusKeyword}" missing from opening paragraph`);
    }
    if (!paragraphs[paragraphs.length - 1].toLowerCase().includes(kw)) {
      errors.push(`Focus keyword "${focusKeyword}" missing from closing paragraph`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`GRAVY_PIPELINE_VALIDATION_FAILED:\n- ${errors.join('\n- ')}`);
  }
  return { valid: true, words };
}

export function mdToHtml(markdown) {
  const blocks = markdown.replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks.map((b) => {
    const t = b.trim();
    if (!t) return '';
    if (t.startsWith('## ')) return `<h2>${t.slice(3)}</h2>`;
    if (t.startsWith('### ')) return `<h3>${t.slice(4)}</h3>`;
    const imgM = t.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgM) {
      return `<figure><img src="${imgM[2]}" alt="${imgM[1]}" loading="lazy" /><figcaption>${imgM[1]}</figcaption></figure>`;
    }
    const inline = t
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return `<p>${inline}</p>`;
  }).filter(Boolean).join('\n');
}

export async function applyWatermark(input, outPath, width = 1200) {
  const resized = await sharp(input).resize(width).toBuffer();
  const meta = await sharp(resized).metadata();
  const w = meta.width || width;
  const h = meta.height || Math.round((w * 9) / 16);
  const fontSize = Math.round(w * 0.022);
  const marginX = Math.round(w * 0.022);
  const marginY = Math.round(h * 0.028);

  const svg = Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <text x="${w - marginX}" y="${h - marginY}" text-anchor="end"
    font-family="system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    font-size="${fontSize}" font-weight="700"
    fill="rgba(255,255,255,0.82)"
    stroke="rgba(0,0,0,0.45)" stroke-width="1.5" paint-order="stroke">rancangloka.com</text>
</svg>`);

  await sharp(resized)
    .composite([{ input: svg, top: 0, left: 0 }])
    .webp({ quality: 75 })
    .toFile(outPath);
  return outPath;
}

const esc = (s) => String(s).replace(/'/g, "''");

/**
 * Generates a natural randomized UTC timestamp (01:00 - 14:59 UTC = 08:00 - 21:59 WIB)
 * for a given YYYY-MM-DD date string.
 */
export function randomPublishTime(dateStr) {
  const hour = String(1 + Math.floor(Math.random() * 14)).padStart(2, '0');
  const min = String(Math.floor(Math.random() * 60)).padStart(2, '0');
  return `${dateStr} ${hour}:${min}:00`;
}

export function buildInsertSql(article) {
  validateArticle(article);
  const html = mdToHtml(article.content_md);
  const status = article.status === 'scheduled' ? 'scheduled' : 'draft';
  const pubAt = article.published_at.length === 10 ? randomPublishTime(article.published_at) : article.published_at;
  return `INSERT INTO articles (
  title, slug, content_md, content_html, description, status, author_id, category_id,
  featured_image, image_alt, focus_keyword,
  key_takeaways, content_hash, published_at, created_at, updated_at
) VALUES (
  '${esc(article.title)}',
  '${esc(article.slug)}',
  '${esc(article.content_md)}',
  '${esc(html)}',
  '${esc(article.description)}',
  '${status}',
  3,
  ${Number(article.category_id || 1)},
  '${esc(article.featured_image)}',
  '${esc(article.image_alt || article.title)}',
  '${esc(article.focusKeyword)}',
  '${esc(JSON.stringify(article.keyTakeaways))}',
  '${esc(article.content_hash || `manual_${Date.now()}`)}',
  '${esc(pubAt)}',
  datetime('now'),
  datetime('now')
);`;
}
