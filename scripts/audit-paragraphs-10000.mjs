import fs from 'node:fs';
import { parseArticleMarkdown } from '../src/lib/article/parser.ts';

const candidatePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
const raw = fs.readFileSync(candidatePath, 'utf8');
const parsed = parseArticleMarkdown(raw);
const body = parsed.markdownBody;

// Split into blocks by double newline
const rawBlocks = body.split(/\r?\n\r?\n/).map(b => b.trim()).filter(Boolean);

console.log('Total raw blocks:', rawBlocks.length);

export function isExcludedBlock(block) {
  if (block.startsWith('#')) return true; // heading
  if (block.startsWith('|')) return true; // table
  if (block.startsWith('>')) return true; // quote
  if (block.startsWith('---') || block.startsWith('***')) return true; // hr
  if (block.startsWith('```')) return true; // code
  if (block.startsWith('- ') || block.startsWith('* ') || /^\d+\.\s/.test(block)) return true; // list
  if (block.startsWith('<!--')) return true; // comments
  return false;
}

export function countSentencesInParagraph(text) {
  const protectedText = text
    .replace(/(\d+)\.(\d+)/g, '$1_DEC_$2')
    .replace(/\bSNI\s+6572-2:2024\b/gi, 'SNI_6572_2_2024')
    .replace(/\bNo\.\s*/gi, 'No_DOT_')
    .replace(/\bdsb\.\s*/gi, 'dsb_DOT_')
    .replace(/\bdll\.\s*/gi, 'dll_DOT_')
    .replace(/\bPasal\s+(\d+)\.(\d+)/gi, 'Pasal_$1_DEC_$2');

  const sentences = protectedText
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“\(\[])/)
    .map(s => s.trim())
    .filter(Boolean);

  return sentences.length;
}

const narrativeParagraphs = [];
rawBlocks.forEach((b, idx) => {
  if (!isExcludedBlock(b)) {
    const words = b.replace(/[*_`~#]/g, ' ').split(/\s+/).filter(Boolean).length;
    const sentences = countSentencesInParagraph(b);
    narrativeParagraphs.push({
      idx,
      text: b,
      words,
      sentences
    });
  }
});

console.log('Total narrative paragraphs:', narrativeParagraphs.length);

const over60Words = narrativeParagraphs.filter(p => p.words > 60);
const over3Sentences = narrativeParagraphs.filter(p => p.sentences > 3);
const violating = narrativeParagraphs.filter(p => p.words > 60 || p.sentences > 3);

console.log('Paragraphs > 60 words:', over60Words.length);
console.log('Paragraphs > 3 sentences:', over3Sentences.length);
console.log('Total violating paragraphs:', violating.length);

violating.forEach((p, i) => {
  console.log(`\n--- Violating Paragraph ${i + 1} (Words: ${p.words}, Sentences: ${p.sentences}) ---`);
  console.log(p.text);
});
