import assert from 'node:assert/strict';
import { createAdminSessionToken } from '../src/lib/auth.ts';

const slug = 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah';
const url = `http://127.0.0.1:4321/admin/preview/${slug}`;

const token = await createAdminSessionToken();
const res = await fetch(url, {
  headers: {
    'Cookie': `admin_session=${token}`
  }
});

const html = await res.text();

// Search strictly within the prose-magazine body container
const proseStart = html.indexOf('class="prose-magazine');
assert.ok(proseStart !== -1, 'prose-magazine container must exist');
const proseHtml = html.slice(proseStart);

// Check positions of Headings and Inlines within article body
const idxH2 = proseHtml.search(/<h2[^>]*>\s*2\.\s*Memahami Kemungkinan Sumber/i);
const idxInline1 = proseHtml.indexOf('data-media-slot="inline_concept_diagram_1"');
const idxH3RisingDamp = proseHtml.search(/<h3[^>]*>\s*A\.\s*Kelembapan Naik dari Tanah/i);
const idxInline2 = proseHtml.indexOf('data-media-slot="inline_detail_close_up_1"');
const idxH2Table = proseHtml.search(/<h2[^>]*>\s*3\.\s*Matriks Indikator/i);
const idxTable = proseHtml.indexOf('<table');

console.log('--- BODY PROSE ELEMENT POSITION VERIFICATION ---');
console.log('Body H2 (3 Jalur) Index:', idxH2);
console.log('Inline 1 (SVG 3 Jalur) Index:', idxInline1);
console.log('Body H3 (Rising Damp) Index:', idxH3RisingDamp);
console.log('Inline 2 (Macro Rising Damp) Index:', idxInline2);
console.log('Body H2 (Table) Index:', idxH2Table);
console.log('Body Table Index:', idxTable);

if (idxH2 < idxInline1 && idxInline1 < idxH3RisingDamp && idxH3RisingDamp < idxInline2 && idxInline2 < idxH2Table && idxH2Table < idxTable) {
  console.log('PERFECT SEMANTIC SEQUENCE IN BODY: PASS!');
} else {
  console.log('Sequence mismatch in body!');
}

// Mobile responsiveness checks
const hasResponsiveTable = html.includes('overflow-x-auto');
const hasResponsiveImages = html.includes('aspect-16/9') || html.includes('max-w-full');
console.log('Responsive Table wrapper present:', hasResponsiveTable);
console.log('Responsive Figure containers present:', hasResponsiveImages);
