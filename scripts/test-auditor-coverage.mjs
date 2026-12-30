import fs from 'node:fs';
import path from 'node:path';

const candidatePaths = [
  path.resolve('scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md'),
  path.resolve('rancangloka-astro/scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md')
];
const mdPath = candidatePaths.find(p => fs.existsSync(p));
const md = fs.readFileSync(mdPath, 'utf8');

// 1. Key Takeaways
let ktItems = [];
const ktMatch = md.match(/key_takeaways:\s*\n((?:\s*-\s*["'].*?["']\s*\n?)+)/);
if (ktMatch) {
  ktItems = ktMatch[1].split('\n')
    .map(l => l.replace(/^\s*-\s*["']/, '').replace(/["']\s*$/, '').trim())
    .filter(Boolean);
}

// 2. Body List Items
const body = md.replace(/^---[\s\S]*?---\s*/, '')
  .replace(/<!--\s*(?:EDITORIAL_FAQ_START|FAQ_START)\s*-->[\s\S]*?<!--\s*(?:EDITORIAL_FAQ_END|FAQ_END)\s*-->/gi, '')
  .trim();

const lines = body.split('\n');
let bodyListItems = [];
let curList = [];

for (const l of lines) {
  const trim = l.trim();
  if (trim.startsWith('- ') || trim.startsWith('* ') || /^\d+\.\s/.test(trim)) {
    if (curList.length) bodyListItems.push(curList.join(' '));
    curList = [trim];
  } else if (curList.length && trim !== '' && !trim.startsWith('#') && !trim.startsWith('|') && trim !== '---') {
    curList.push(trim);
  } else {
    if (curList.length) bodyListItems.push(curList.join(' '));
    curList = [];
  }
}
if (curList.length) bodyListItems.push(curList.join(' '));

console.log('Key Takeaways count:', ktItems.length);
console.log('Body list items count:', bodyListItems.length);
console.log('Total list items:', ktItems.length + bodyListItems.length);

import('../src/lib/article/editorial-knowledge.js').then(mod => {
  const res = mod.auditAllReaderFacingContent(md);
  console.log('\n--- auditAllReaderFacingContent result ---');
  console.log('Passed:', res.passed);
  console.log('Total blocks:', res.totalBlocks);
  console.log('List items count:', res.listItemsCount);
  console.log('Narrative paragraphs count:', res.narrativeParagraphsCount);
  console.log('Table cells count:', res.tableCellsCount);
  console.log('FAQ answers count:', res.faqAnswersCount);
  console.log('Longest block words:', res.longestBlockWords);
  console.log('Exceeding words count (>60):', res.exceedingWordsCount);
}).catch(err => {
  console.log('Note: direct import of TS file needs tsx:', err.message);
});
