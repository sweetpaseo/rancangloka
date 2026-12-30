import fs from 'node:fs';
import path from 'node:path';

const candidatePaths = [
  path.resolve('scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md'),
  path.resolve('rancangloka-astro/scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md')
];
const mdPath = candidatePaths.find(p => fs.existsSync(p));
if (!mdPath) {
  console.error('File article-01-dinding-rembes.md tidak ditemukan!');
  process.exit(1);
}
const md = fs.readFileSync(mdPath, 'utf8');

// Parse FAQ
const faqMatch = md.match(/<!--\s*(?:EDITORIAL_FAQ_START|FAQ_START)\s*-->([\s\S]*?)<!--\s*(?:EDITORIAL_FAQ_END|FAQ_END)\s*-->/i);
let faqs = [];
if (faqMatch) {
  try {
    faqs = JSON.parse(faqMatch[1]);
  } catch (e) {}
}

let allUnits = [];

// Extract Key Takeaways from frontmatter
const fmMatch = md.match(/^---\s*([\s\S]*?)\s*---/);
if (fmMatch) {
  const fmText = fmMatch[1];
  const ktMatch = fmText.match(/key_takeaways:\s*\n((?:\s*-\s*[^\n]+\r?\n*)+)/i);
  if (ktMatch) {
    const ktLines = ktMatch[1].split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('- '));
    for (const line of ktLines) {
      allUnits.push({ type: 'list_item', text: line.replace(/^-\s*/, '') });
    }
  }
}

// Clean markdown
const clean = md.replace(/^---[\s\S]*?---\s*/, '')
  .replace(/<!--\s*(?:EDITORIAL_FAQ_START|FAQ_START)\s*-->[\s\S]*?<!--\s*(?:EDITORIAL_FAQ_END|FAQ_END)\s*-->/gi, '')
  .trim();

const blocks = clean.split(/\r?\n\r?\n/).map(b => b.trim()).filter(Boolean);

for (let b of blocks) {
  if (b.startsWith('#')) {
    const lines = b.split('\n');
    const nonHeadingLines = lines.filter((l) => !l.trim().startsWith('#') && l.trim().length > 0);
    if (nonHeadingLines.length === 0) continue;
    b = nonHeadingLines.join('\n');
  }
  if (b.startsWith('---') || b.startsWith('***')) continue;
  if (b.startsWith('|')) {
    // Table rows
    const rows = b.split('\n').filter(r => r.trim().startsWith('|'));
    for (const r of rows) {
      if (r.includes('---')) continue;
      const cells = r.split('|').map(c => c.trim()).filter(Boolean);
      for (const c of cells) {
        if (c.startsWith('**') && c.endsWith('**')) continue; // header cell
        allUnits.push({ type: 'table_cell', text: c });
      }
    }
    continue;
  }
  if (b.startsWith('- ') || b.startsWith('* ') || /^\d+\.\s/.test(b)) {
    // List block - split into individual items
    const lines = b.split('\n');
    let curItem = [];
    for (const l of lines) {
      const trimL = l.trim();
      if (trimL.startsWith('- ') || trimL.startsWith('* ') || /^\d+\.\s/.test(trimL)) {
        if (curItem.length) allUnits.push({ type: 'list_item', text: curItem.join(' ') });
        curItem = [trimL];
      } else {
        curItem.push(trimL);
      }
    }
    if (curItem.length) allUnits.push({ type: 'list_item', text: curItem.join(' ') });
    continue;
  }
  // Narrative paragraph
  allUnits.push({ type: 'narrative_paragraph', text: b });
}

// Add FAQs
for (const f of faqs) {
  allUnits.push({ type: 'faq_answer', text: f.answer });
}

console.log('=== AUDIT KOMPREHENSIF SELURUH TEKS PEMBACA (PARAGRAF, LIST, TABEL, FAQ) ===');
console.log('Total unit pembacaan komprehensif:', allUnits.length);

let byType = {};
let over60 = 0;
let over45 = 0;
let ideal = 0;

allUnits.forEach((u, i) => {
  byType[u.type] = (byType[u.type] || 0) + 1;
  const words = u.text.split(/\s+/).filter(Boolean).length;
  if (words > 60) {
    over60++;
    console.log(`[OVER 60: ${words} kata] (${u.type}): "${u.text.slice(0, 120)}..."`);
  } else if (words > 45) {
    over45++;
  } else {
    ideal++;
  }
});

console.log('\nRincian per jenis teks:');
for (const [t, count] of Object.entries(byType)) {
  console.log(`  - ${t}: ${count} unit`);
}

console.log(`\nIdeal (<= 45 kata): ${ideal}`);
console.log(`Wajar (46 - 60 kata): ${over45}`);
console.log(`Melebihi batas (> 60 kata): ${over60}`);

if (over60 === 0) {
  console.log('\n>>> HASIL AUDIT: 100% LULUS BATAS KENIKMATAN BACA MANUSIA (0 VIOLATIONS) <<<');
} else {
  console.log(`\n>>> HASIL AUDIT: DITEMUKAN ${over60} UNIT MELEBIHI 60 KATA <<<`);
}
