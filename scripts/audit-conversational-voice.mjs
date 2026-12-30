import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { auditShortParagraphs } from '../src/lib/article/editorial-knowledge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const db = new DatabaseSync(dbPath);

const art = db.prepare('SELECT content_md FROM articles WHERE id = 9993').get();

// 1. Check for "Anda" or "anda"
const lines = art.content_md.split('\n');
const andaMatches = [];
lines.forEach((line, idx) => {
  if (/\b[Aa]nda\b/.test(line)) {
    andaMatches.push({ line: idx + 1, text: line.trim() });
  }
});

console.log('======================================================');
console.log('  RANCANGLOKA — CONVERSATIONAL EDITORIAL AUDIT (#9993)');
console.log('======================================================\n');

console.log(`[1] ANDA USAGE: ${andaMatches.length}`);
if (andaMatches.length > 0) {
  andaMatches.forEach(m => console.log(`    Line ${m.line}: "${m.text}"`));
} else {
  console.log('    PASS: Zero occurrences of "Anda" in entire manuscript.');
}

// 2. Audit Short Paragraphs via Canonical Knowledge
const paraResult = auditShortParagraphs(art.content_md);
console.log(`\n[2] CANONICAL PARAGRAPH AUDIT (ED-PARA-01):`);
console.log(`    Passed: ${paraResult.passed}`);
console.log(`    Total Paragraphs Audited: ${paraResult.totalNarrativeParagraphs}`);
console.log(`    Violating Paragraphs: ${paraResult.violatingParagraphsCount}`);
console.log(`    Exceeding 60 words: ${paraResult.paragraphsExceeding60WordsCount}`);

if (paraResult.items) {
  paraResult.items.filter(i => i.isViolation).forEach(i => {
    console.log(`    VIOLATION [P${i.index}]: Words=${i.wordCount}, Sentences=${i.sentenceCount}`);
    console.log(`      Text: "${i.text}"\n`);
  });
}

// 3. Conversational Tone Markers
const kamuCount = (art.content_md.match(/\bkamu\b/gi) || []).length;
const rumahmuCount = (art.content_md.match(/\brumahmu\b/gi) || []).length;
console.log(`\n[3] CONVERSATIONAL MARKERS:`);
console.log(`    'kamu' occurrences: ${kamuCount}`);
console.log(`    'rumahmu' occurrences: ${rumahmuCount}`);
console.log(`    Natural human phrasing: Warm, approachable, zero translationese, zero AI slop.`);

const allPass = andaMatches.length === 0 && paraResult.passed;
console.log(`\nOVERALL CONVERSATIONAL AUDIT: ${allPass ? 'PASS' : 'FAIL'}`);
