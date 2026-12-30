import fs from 'node:fs';

const token = 'eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoicGVyYmVkYWFuLWtvbXBvci1pbmR1a3NpLWRhbi1rb21wb3ItZ2FzLXVudHVrLWRhcHVyLXJ1bWFoIiwiYXJ0aWNsZV9pZCI6MTUsImlhdCI6MTc5NTM0OTM2NSwiZXhwIjoxNzk1NDM1NzY1LCJzY29wZSI6InJlYWRfb25seSJ9.twlYClsntKbU2GJ-dxh08F0-_w8X_ocwED11KnwzxI4';
const url = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah?preview_token=' + token;

const res = await fetch(url);
const html = await res.text();

console.log('HTTP Status:', res.status);
console.log('HTML Length:', html.length);

const imgs = [...html.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/g)].map(m => ({ tag: m[0], src: m[1] }));
console.log(`Total img tags found: ${imgs.length}`);
imgs.forEach((img, i) => {
  console.log(`[${i + 1}] ${img.src}`);
});

// Check article editorial images specifically
const editorialImgs = imgs.filter(i => i.src.includes('/media/articles/10015/'));
console.log(`\nEditorial article images (${editorialImgs.length}):`);
editorialImgs.forEach((img, i) => {
  console.log(`   ✓ [${i + 1}] ${img.src}`);
});

// Check TOC
console.log('\nTOC matches:');
const hasDaftarIsi = html.includes('id="daftar-isi"');
console.log(`Has id="daftar-isi": ${hasDaftarIsi}`);
const tocs = [...html.matchAll(/id=["'](?:daftar-isi|table-of-contents)["']|aria-label=["']Daftar Isi Artikel["']/g)];
console.log(`TOC matches count: ${tocs.length}`);

// Check pre-closing figure
const preClosingFigure = html.indexOf('inline_4_pre_closing_decision');
const closingHeading = html.indexOf('id="jadi-bagaimana-mengambil-keputusan"');
console.log(`Pre-closing figure index: ${preClosingFigure}`);
console.log(`Closing heading index: ${closingHeading}`);
console.log(`Pre-closing before heading: ${preClosingFigure < closingHeading}`);
