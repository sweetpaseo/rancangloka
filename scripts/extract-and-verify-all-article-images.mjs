/**
 * scripts/extract-and-verify-all-article-images.mjs
 * Extract all image URLs from content_html and featured_image in Staging D1,
 * and test HTTP GET/HEAD against the staging worker endpoint.
 */

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const STAGING_ORIGIN = 'https://rancangloka-staging.chandrajoyko.workers.dev';

function runD1Query(sql) {
  const cmd = `npx wrangler d1 execute DB --env staging --remote --json --command="${sql.replace(/"/g, '\\"')}"`;
  const rawOut = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error('No JSON output: ' + rawOut);
  }
  const parsed = JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1));
  return parsed[0]?.results || [];
}

const articles = runD1Query(`SELECT id, title, slug, featured_image, content_html FROM articles WHERE id IN (10030, 10031, 10032, 10033) ORDER BY id ASC;`);

console.log(`Checking images for ${articles.length} articles from Staging D1...\n`);

for (const a of articles) {
  console.log(`================================================================`);
  console.log(`[${a.id}] ${a.title}`);
  console.log(`Featured Image: ${a.featured_image}`);

  const imageUrls = [];
  if (a.featured_image) {
    imageUrls.push({ type: 'featured', url: a.featured_image });
  }

  // Regex extract src and srcset from content_html
  const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match;
  while ((match = imgRegex.exec(a.content_html)) !== null) {
    imageUrls.push({ type: 'inline', url: match[1] });
  }

  // Also extract srcset URLs
  const srcsetRegex = /srcset=["']([^"']+)["']/gi;
  while ((match = srcsetRegex.exec(a.content_html)) !== null) {
    const parts = match[1].split(',').map(s => s.trim().split(/\s+/)[0]);
    for (const p of parts) {
      if (p) imageUrls.push({ type: 'srcset', url: p });
    }
  }

  // Deduplicate
  const uniqueUrls = [];
  const seen = new Set();
  for (const item of imageUrls) {
    if (!seen.has(item.url)) {
      seen.add(item.url);
      uniqueUrls.push(item);
    }
  }

  console.log(`Found ${uniqueUrls.length} unique image URLs in article markup:`);
  for (const item of uniqueUrls) {
    const fullUrl = item.url.startsWith('http') ? item.url : `${STAGING_ORIGIN}${item.url.startsWith('/') ? '' : '/'}${item.url}`;
    try {
      const res = await fetch(fullUrl, { method: 'GET' });
      const buf = await res.arrayBuffer();
      console.log(`   [${item.type}] ${res.status} ${res.statusText} (${buf.byteLength} bytes): ${fullUrl}`);
    } catch (e) {
      console.log(`   [${item.type}] ERR ${e.message}: ${fullUrl}`);
    }
  }
}
