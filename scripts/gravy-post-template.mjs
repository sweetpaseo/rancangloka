/**
 * Gravy Post Pipeline — Standard Validation, Watermark, HTML Converter & SQL Builder
 * Enforces all RancangLoka editorial, SEO, quarantine, and media invariants before D1 insert/update.
 */
import sharp from 'sharp';
import { isQuarantined } from '../src/lib/quarantine.ts';

export function countWords(markdown) {
  return String(markdown || '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function extractMarkdownLinks(markdown) {
  const links = [];
  const regex = /(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;
  let match;
  while ((match = regex.exec(String(markdown || ''))) !== null) {
    links.push({ anchor: match[1], href: match[2], title: match[3] || '' });
  }
  return links;
}

export function splitFatParagraphs(
  markdown,
  { maxParagraphWords = 35, maxSentenceWords = 22 } = {}
) {
  const blocks = String(markdown || '').split(/\n{2,}/);
  const out = [];
  for (const rawBlock of blocks) {
    const b = rawBlock.trim();
    if (!b) continue;
    if (
      b.startsWith('#') ||
      b.startsWith('<') ||
      b.startsWith('![') ||
      b.startsWith('|') ||
      b.startsWith('```') ||
      /^[-*]\s+/.test(b) ||
      /^\d+\.\s+/.test(b)
    ) {
      out.push(b);
      continue;
    }
    const sents = b.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (sents.length === 2) {
      const totalWords = countWords(b);
      const hasFatSentence = sents.some((s) => countWords(s) >= maxSentenceWords);
      if (totalWords > maxParagraphWords || hasFatSentence) {
        out.push(sents[0], sents[1]);
        continue;
      }
    }
    out.push(b);
  }
  return out.join('\n\n');
}

export function validateArticle(article) {
  const errors = [];
  const { title, slug, description, focusKeyword, keyTakeaways, content_md, featured_image } = article;
  const md = String(content_md || '');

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

  if ([title, description, md].some((s) => String(s || '').includes('—'))) {
    errors.push('Em-dash (—) is strictly forbidden');
  }
  if (/\bAnda\b/.test(md) || /\bAnda\b/.test(String(title || '')) || /\bAnda\b/.test(String(description || ''))) {
    errors.push('Formal "Anda" is forbidden in Gravy voice (use "kamu" or "kita")');
  }
  if ([title, description, md].some((s) => /\b(forum|quora)\b/i.test(String(s || '')))) {
    errors.push('Source-leak words ("forum", "Quora") are strictly forbidden in article text');
  }
  if (/^#{1,6}\s+Penutup\s*[:\-]/im.test(md)) {
    errors.push('Heading prefix "Penutup:" is forbidden (use natural flowing heading)');
  }

  const words = countWords(md);
  if (words < 1000) {
    errors.push(`Article must be >= 1000 words (got ${words})`);
  }

  const mdImages = (md.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length;
  const figureImages = (md.match(/<figure[\s\S]*?<img\b[^>]*>/gi) || []).length;
  const inlineCount = mdImages + figureImages;
  if (inlineCount < 4) {
    errors.push(`Article must have at least 4 inline images (got ${inlineCount})`);
  }

  const proseParas = md
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith('#') && !p.startsWith('<figure') && !p.startsWith('![') && !p.startsWith('|') && !/^[-*]\s+/.test(p) && !/^\d+\.\s+/.test(p));

  const longParas = proseParas.filter((p) => p.split(/[.!?]+/).filter((z) => z.trim().length > 0).length > 2);
  if (longParas.length > 0) {
    errors.push(`Found ${longParas.length} paragraphs exceeding max 2 sentences`);
  }

  if (proseParas.length > 0 && focusKeyword) {
    const kw = focusKeyword.toLowerCase();
    if (!proseParas[0].toLowerCase().includes(kw)) {
      errors.push(`Focus keyword "${focusKeyword}" missing from opening paragraph`);
    }
    if (!proseParas[proseParas.length - 1].toLowerCase().includes(kw)) {
      errors.push(`Focus keyword "${focusKeyword}" missing from closing paragraph`);
    }
  }

  for (const link of extractMarkdownLinks(md)) {
    if (/^(javascript|data|vbscript):/i.test(link.href)) {
      errors.push(`Unsafe link scheme detected: ${link.href}`);
    }
    const cleanSlug = link.href.replace(/^https?:\/\/rancangloka\.com/i, '').replace(/^\/+/, '').split(/[?#]/)[0];
    if (cleanSlug && isQuarantined(cleanSlug)) {
      errors.push(`Quarantined internal link target forbidden: ${link.href}`);
    }
  }

  for (const m of md.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    const src = m[1].trim();
    if (!src.startsWith('/media/') || /\.(jpg|jpeg|png)$/i.test(src) || src.includes('undefined')) {
      errors.push(`Invalid inline image URL in content_md (must start with /media/ and not be local .jpg/.png): ${src}`);
    }
  }
  for (const m of md.matchAll(/<img\b[^>]*src=["']([^"']+)["']/gi)) {
    const src = m[1].trim();
    if (!src.startsWith('/media/') || /\.(jpg|jpeg|png)$/i.test(src) || src.includes('undefined')) {
      errors.push(`Invalid inline <img> URL (must start with /media/ and not be local .jpg/.png): ${src}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`GRAVY_PIPELINE_VALIDATION_FAILED:\n- ${errors.join('\n- ')}`);
  }
  return { valid: true, words };
}

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatInlineMarkdown(text) {
  let out = String(text || '');
  out = out.replace(/(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, anchor, rawHref, title) => {
    const href = /^(javascript|data|vbscript):/i.test(rawHref) ? '#' : rawHref;
    const titleAttr = title ? ` title="${escapeHtmlAttr(title)}"` : '';
    return `<a href="${escapeHtmlAttr(href)}"${titleAttr}>${anchor}</a>`;
  });
  return out
    .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

export function mdToHtml(markdown) {
  const blocks = String(markdown || '').replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks
    .map((b) => {
      const t = b.trim();
      if (!t) return '';
      if (t.startsWith('## ')) return `<h2>${formatInlineMarkdown(t.slice(3).trim())}</h2>`;
      if (t.startsWith('### ')) return `<h3>${formatInlineMarkdown(t.slice(4).trim())}</h3>`;
      if (t.startsWith('<figure')) return t;
      const imgM = t.match(/^!\[([^\]]*)\]\(([^)]+)\)(?:\n\*([^*]+)\*)?$/);
      if (imgM) {
        const caption = imgM[3] ? `<figcaption>${formatInlineMarkdown(imgM[3])}</figcaption>` : `<figcaption>${escapeHtmlAttr(imgM[1])}</figcaption>`;
        return `<figure><img src="${escapeHtmlAttr(imgM[2])}" alt="${escapeHtmlAttr(imgM[1])}" loading="lazy" />${caption}</figure>`;
      }
      if (t.startsWith('|')) {
        const rows = t.split('\n').filter((r) => r.trim().startsWith('|'));
        if (rows.length >= 2) {
          const headers = rows[0].split('|').slice(1, -1).map((c) => `<th>${formatInlineMarkdown(c.trim())}</th>`).join('');
          const bodyRows = rows.slice(2).map((r) => {
            const cells = r.split('|').slice(1, -1).map((c) => `<td>${formatInlineMarkdown(c.trim())}</td>`).join('');
            return `<tr>${cells}</tr>`;
          }).join('');
          return `<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table>`;
        }
      }
      if (/^[-*] /.test(t)) {
        const items = t.split('\n').map((l) => `<li>${formatInlineMarkdown(l.replace(/^[-*]\s+/, '').trim())}</li>`).join('');
        return `<ul>${items}</ul>`;
      }
      if (/^\d+\.\s/.test(t)) {
        const items = t.split('\n').map((l) => `<li>${formatInlineMarkdown(l.replace(/^\d+\.\s+/, '').trim())}</li>`).join('');
        return `<ol>${items}</ol>`;
      }
      return `<p>${formatInlineMarkdown(t.replace(/\n/g, ' '))}</p>`;
    })
    .filter(Boolean)
    .join('\n');
}

export async function applyWatermark(input, outPath, width = 1280, height = 720) {
  const resized = await sharp(input).resize(width, height, { fit: 'cover' }).toBuffer();
  const meta = await sharp(resized).metadata();
  const w = meta.width || width;
  const h = meta.height || height;
  const fontSize = Math.round(w * 0.02);
  const marginX = Math.round(w * 0.025);
  const marginY = Math.round(h * 0.04);

  const svg = Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <text x="${w - marginX + 2}" y="${h - marginY + 2}" text-anchor="end"
    font-family="Arial, system-ui, -apple-system, sans-serif"
    font-size="${fontSize}" font-weight="700"
    fill="rgba(0,0,0,0.45)">rancangloka.com</text>
  <text x="${w - marginX}" y="${h - marginY}" text-anchor="end"
    font-family="Arial, system-ui, -apple-system, sans-serif"
    font-size="${fontSize}" font-weight="700"
    fill="rgba(255,255,255,0.85)">rancangloka.com</text>
</svg>`);

  const pipeline = sharp(resized).composite([{ input: svg, top: 0, left: 0 }]);
  if (String(outPath).toLowerCase().endsWith('.webp')) {
    await pipeline.webp({ quality: 75 }).toFile(outPath);
  } else {
    await pipeline.avif({ quality: 75 }).toFile(outPath);
  }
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

/**
 * Allocates the earliest date >= startDateYmd that has fewer than target (3-5) articles,
 * picking a randomized UTC time (01:00 - 14:59 UTC = 08:00 - 21:59 WIB) spaced >= 90 min apart.
 */
export function allocateDailyScheduleSlot(existingPublishedAts = [], startDateYmd, minPerDay = 3, maxPerDay = 5) {
  const byDay = new Map();
  for (const ts of existingPublishedAts) {
    const s = String(ts || '').trim();
    if (s.length < 10) continue;
    const day = s.slice(0, 10);
    const timePart = s.slice(11, 16);
    const [hh, mm] = timePart.split(':').map(Number);
    const mins = Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : 360;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(mins);
  }

  let cur = new Date(`${startDateYmd}T00:00:00Z`);
  for (let d = 0; d < 730; d++) {
    const ymd = cur.toISOString().slice(0, 10);
    const used = byDay.get(ymd) || [];
    // Deterministic 3-5 daily target per date hash so days naturally vary 3, 4, or 5
    const seed = ymd.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const dayTarget = minPerDay + (seed % (maxPerDay - minPerDay + 1));
    if (used.length < dayTarget) {
      let chosen = null;
      for (let attempt = 0; attempt < 40; attempt++) {
        const cand = 60 + Math.floor(Math.random() * (14 * 60)); // 01:00..14:59 UTC (08:00..21:59 WIB)
        if (used.every((u) => Math.abs(u - cand) >= 90)) {
          chosen = cand;
          break;
        }
      }
      if (chosen === null) {
        chosen = 60 + Math.floor(Math.random() * (14 * 60));
      }
      const hh = String(Math.floor(chosen / 60)).padStart(2, '0');
      const mm = String(chosen % 60).padStart(2, '0');
      return `${ymd} ${hh}:${mm}:00`;
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return randomPublishTime(startDateYmd);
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
