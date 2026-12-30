import fs from 'node:fs';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const SLUG = 'perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah';
const ARTICLE_ID = 15;
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';

const token = await createReaderPreviewToken(SLUG, ARTICLE_ID);
const url = `${STAGING_HOST}/admin/preview/${SLUG}?preview_token=${token}`;
console.log('Fetching URL:', url);

const res = await fetch(url);
const html = await res.text();

console.log('HTTP Status:', res.status);
console.log('HTML Length:', html.length);

// 1. Audit all <figure> tags
const figureMatches = [...html.matchAll(/<figure\b([^>]*)>([\s\S]*?)<\/figure>/gi)];
console.log(`\n=== TOTAL <figure> ELEMENTS: ${figureMatches.length} ===`);
figureMatches.forEach((f, idx) => {
  const attrs = f[1];
  const inner = f[2];
  const slotMatch = attrs.match(/data-media-slot=["']([^"']+)["']/i);
  const idMatch = attrs.match(/id=["']([^"']+)["']/i);
  const srcMatch = inner.match(/<img[^>]+src=["']([^"']+)["']/i);
  const altMatch = inner.match(/<img[^>]+alt=["']([^"']+)["']/i);
  console.log(`[Figure ${idx + 1}] slot: "${slotMatch ? slotMatch[1] : 'NONE'}", id: "${idMatch ? idMatch[1] : 'NONE'}"`);
  console.log(`          src: "${srcMatch ? srcMatch[1] : 'NONE'}"`);
});

// 2. Audit all <img> tags in document
const imgMatches = [...html.matchAll(/<img\b([^>]*)/gi)];
console.log(`\n=== TOTAL <img> TAGS: ${imgMatches.length} ===`);
imgMatches.forEach((img, idx) => {
  const attrs = img[1];
  const src = attrs.match(/src=["']([^"']+)["']/i)?.[1] || 'NONE';
  const alt = attrs.match(/alt=["']([^"']+)["']/i)?.[1] || '';
  const isEditorial = src.includes('/media/articles/10015/');
  console.log(`[Img ${idx + 1}] src: ${src} (editorial: ${isEditorial})`);
});

// 3. Audit all <picture> and <source> tags
const pictureMatches = [...html.matchAll(/<picture\b([^>]*)>([\s\S]*?)<\/picture>/gi)];
console.log(`\n=== TOTAL <picture> ELEMENTS: ${pictureMatches.length} ===`);

const sourceMatches = [...html.matchAll(/<source\b([^>]*)/gi)];
console.log(`=== TOTAL <source> ELEMENTS: ${sourceMatches.length} ===`);
