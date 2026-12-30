import fs from 'node:fs';
import crypto from 'node:crypto';

const mdPath = 'scripts/content-bootstrap/trials/article-c-mobile-formatted-candidate.md';
const htmlPath = 'scripts/content-bootstrap/trials/article-c-owner-preview.html';

const md = fs.readFileSync(mdPath, 'utf8');
const html = fs.readFileSync(htmlPath, 'utf8');

const hash = crypto.createHash('sha256').update(md).digest('hex');
console.log('1. Markdown Hash:', hash);
console.log('   Expected:      885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78');
console.log('   Hash Match:   ', hash === '885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78');

// Italic checks
const italicTerms = [
  'overhang',
  'louver',
  'awning',
  'secondary facade',
  'external shading',
  'solar heat gain',
  'WPC',
  'cross-ventilation',
  'retractable'
];

console.log('\n2. Italic <em> verification:');
let allItalicsPassed = true;
for (const term of italicTerms) {
  const hasEm = html.includes(`<em>${term}</em>`);
  const hasLiteral = html.includes(`*${term}*`);
  console.log(`  Term: "${term}" -> <em> present: ${hasEm} | literal * leaked: ${hasLiteral}`);
  if (!hasEm || hasLiteral) allItalicsPassed = false;
}

// Bold checks
const boldTerms = [
  'Karakter kerja:',
  'Keterbatasannya:',
  'Pertimbangan sebelum memilih:',
  'Batas lahan dan sempadan:',
  'Limpasan air hujan:',
  'Fase bangunan:'
];

console.log('\n3. Bold <strong> verification:');
let allBoldsPassed = true;
for (const term of boldTerms) {
  const hasStrong = html.includes(`<strong>${term}</strong>`);
  console.log(`  Term: "${term}" -> <strong> present: ${hasStrong}`);
  if (!hasStrong) allBoldsPassed = false;
}

// Semantic structure checks
console.log('\n4. HTML Structural Tags:');
const h1Count = (html.match(/<h1[^>]*>/g) || []).length;
const h2Count = (html.match(/<h2[^>]*>/g) || []).length;
const figureCount = (html.match(/<figure[^>]*>/g) || []).length;
const pCount = (html.match(/<p[^>]*>/g) || []).length;
const ulCount = (html.match(/<ul[^>]*>/g) || []).length;
const olCount = (html.match(/<ol[^>]*>/g) || []).length;
const liCount = (html.match(/<li[^>]*>/g) || []).length;

console.log(`  h1 count: ${h1Count}`);
console.log(`  h2 count: ${h2Count}`);
console.log(`  figure count: ${figureCount}`);
console.log(`  p count: ${pCount}`);
console.log(`  ul count: ${ulCount}`);
console.log(`  ol count: ${olCount}`);
console.log(`  li count: ${liCount}`);

console.log('\n=======================================');
if (allItalicsPassed && allBoldsPassed && hash === '885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78') {
  console.log('✅ ALL RENDERING CHECKS PASSED PERFECTLY!');
} else {
  console.log('❌ SOME CHECKS FAILED!');
  process.exit(1);
}
console.log('=======================================');
