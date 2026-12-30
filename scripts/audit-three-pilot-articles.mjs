import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

// We need auditAllReaderFacingContent
// Since it's in TypeScript, let's load it or replicate the clean block parsing
function countSentences(text) {
  const matches = text.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  return matches ? matches.length : (text.trim().length > 0 ? 1 : 0);
}

function auditContent(markdown, title) {
  const fmMatch = markdown.match(/^---\s*([\s\S]*?)\s*---/);
  const units = [];

  // Key takeaways
  if (fmMatch) {
    const fmText = fmMatch[1];
    const ktMatch = fmText.match(/key_takeaways:\s*\n((?:\s*-\s*["']?[^\n]+["']?\r?\n*)+)/i);
    if (ktMatch) {
      const ktLines = ktMatch[1].split(/\r?\n/).map(l => l.trim()).filter(l => l.startsWith('- '));
      for (const line of ktLines) {
        units.push({ type: 'list_item', text: line.replace(/^-\s*["']?/, '').replace(/["']?$/, '') });
      }
    }
  }

  // FAQ
  const faqMatch = markdown.match(/<!--\s*(?:EDITORIAL_FAQ_START|FAQ_START)\s*-->([\s\S]*?)<!--\s*(?:EDITORIAL_FAQ_END|FAQ_END)\s*-->/i);
  let faqs = [];
  if (faqMatch) {
    try {
      faqs = JSON.parse(faqMatch[1]);
    } catch (_) {}
  }

  // Body
  const clean = markdown
    .replace(/^---[\s\S]*?---\s*/, '')
    .replace(/<!--\s*(?:EDITORIAL_FAQ_START|FAQ_START)\s*-->[\s\S]*?<!--\s*(?:EDITORIAL_FAQ_END|FAQ_END)\s*-->/gi, '')
    .trim();

  const rawBlocks = clean.split(/\r?\n\r?\n/).map(b => b.trim()).filter(Boolean);

  for (let b of rawBlocks) {
    if (b.startsWith('#')) {
      const lines = b.split('\n');
      const nonHeading = lines.filter(l => !l.trim().startsWith('#') && l.trim().length > 0);
      if (nonHeading.length === 0) continue;
      b = nonHeading.join('\n');
    }
    if (b.startsWith('---') || b.startsWith('***') || b.startsWith('___')) continue;
    if (b.startsWith('```') || b.startsWith('<!--')) continue;

    if (b.startsWith('>')) {
      // Blockquote
      const lines = b.split('\n').map(l => l.replace(/^>\s*/, '').trim()).filter(Boolean);
      units.push({ type: 'narrative_paragraph', text: lines.join(' ') });
      continue;
    }

    if (b.startsWith('|')) {
      const rows = b.split('\n').filter(r => r.trim().startsWith('|'));
      for (const r of rows) {
        if (r.includes('---')) continue;
        const cells = r.split('|').map(c => c.trim()).filter(Boolean);
        for (const c of cells) {
          if (c.startsWith('**') && c.endsWith('**') && c.length < 30) continue;
          units.push({ type: 'table_cell', text: c });
        }
      }
      continue;
    }

    if (b.startsWith('- ') || b.startsWith('* ') || b.startsWith('+ ') || /^\d+\.\s/.test(b)) {
      const lines = b.split('\n');
      let curItem = [];
      for (const l of lines) {
        const trimL = l.trim();
        if (trimL.startsWith('- ') || trimL.startsWith('* ') || trimL.startsWith('+ ') || /^\d+\.\s/.test(trimL)) {
          if (curItem.length) units.push({ type: 'list_item', text: curItem.join(' ') });
          curItem = [trimL];
        } else {
          curItem.push(trimL);
        }
      }
      if (curItem.length) units.push({ type: 'list_item', text: curItem.join(' ') });
      continue;
    }

    units.push({ type: 'narrative_paragraph', text: b });
  }

  for (const f of faqs) {
    if (f.answer) units.push({ type: 'faq_answer', text: f.answer });
  }

  let over60 = 0;
  let over45 = 0;
  let ideal = 0;
  let maxWords = 0;
  const violations = [];

  for (const u of units) {
    const words = u.text.replace(/[*_`~#]/g, ' ').split(/\s+/).filter(Boolean).length;
    const sentences = countSentences(u.text);
    if (words > maxWords) maxWords = words;
    if (words > 60) {
      over60++;
      violations.push({ type: u.type, words, sentences, text: u.text });
    } else if (words > 45) {
      over45++;
    } else {
      ideal++;
    }
  }

  console.log(`\n======================================================`);
  console.log(`AUDIT: ${title}`);
  console.log(`Total blocks: ${units.length}`);
  console.log(`- Ideal (<= 45 words): ${ideal}`);
  console.log(`- Acceptable (46 - 60 words): ${over45}`);
  console.log(`- Exceeding (> 60 words): ${over60}`);
  console.log(`- Max words in single block: ${maxWords}`);
  console.log(`- Status: ${over60 === 0 ? 'PASS (100% compliant)' : 'REVISION NEEDED'}`);

  if (violations.length > 0) {
    console.log(`Violations:`);
    for (const v of violations) {
      console.log(`  [${v.words} words, ${v.sentences} snt] (${v.type}): "${v.text.slice(0, 80)}..."`);
    }
  }
  return { passed: over60 === 0, total: units.length, over60, maxWords, violations };
}

// 1. Article 10000 (Denah 5-6m)
const art10000Row = db.prepare('SELECT content_md FROM articles WHERE id = 10000').get();
if (art10000Row?.content_md) {
  auditContent(art10000Row.content_md, 'Article #10000 (Denah 5-6m)');
}

// 2. Article 9999 (Balkon)
const art9999Row = db.prepare('SELECT content_md FROM articles WHERE id = 9999').get();
if (art9999Row?.content_md) {
  auditContent(art9999Row.content_md, 'Article #9999 (Balkon Rumah Kecil)');
}

// 3. Article 9992 (Japandi)
const art9992Row = db.prepare('SELECT content_md FROM articles WHERE id = 9992').get();
if (art9992Row?.content_md) {
  auditContent(art9992Row.content_md, 'Article #9992 (Desain Japandi)');
}
