import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { normalizeAnchorText, resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const article = db.prepare('SELECT id, slug, content_md FROM articles WHERE id = 9999').get();
const manifestRow = db.prepare("SELECT value FROM settings WHERE key = 'visual_manifest:article:9999'").get();
const manifest = JSON.parse(manifestRow.value);

const html = await renderArticleMarkdownSafely(article.content_md);

const headingRegex = /<h([2-6])([^>]*)>([\s\S]*?)<\/h\1>/gi;
let m;
const headings = [];
while ((m = headingRegex.exec(html)) !== null) {
  headings.push({
    raw: m[3],
    norm: normalizeAnchorText(m[3])
  });
}
console.log('Normalized Headings in HTML:');
headings.forEach(h => console.log(`  "${h.norm}" (raw: "${h.raw.trim()}")`));

console.log('\nManifest Visual Items:');
for (const item of manifest.visual_items) {
  const targetNorm = normalizeAnchorText(item.placement.target_heading_text);
  console.log(`Item ${item.visual_id}: targetNorm = "${targetNorm}"`);
  const match = headings.filter(h => h.norm === targetNorm);
  console.log(`  Matches: ${match.length}`);
}

const result = resolveVisualPlacements(html, manifest, { isDev: true, allowUnapprovedInPreview: true });
console.log('\nresolveVisualPlacements result: placedCount =', result.placedCount);
console.log('Warnings:', result.warnings);
