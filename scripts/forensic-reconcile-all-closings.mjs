import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function runD1Query(sql) {
  const cmd = `npx wrangler d1 execute DB --env staging --remote --json --command="${sql.replace(/"/g, '\\"')}"`;
  const rawOut = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  return JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0]?.results || [];
}

const articleIds = [10030, 10031, 10032, 10033];

for (const id of articleIds) {
  const rows = runD1Query(`SELECT id, title, slug, content_md FROM articles WHERE id = ${id};`);
  const row = rows[0];
  const lines = row.content_md.split('\n');
  const h2Lines = [];
  lines.forEach((l, i) => {
    if (l.startsWith('## ')) h2Lines.push({ lineIndex: i, text: l.replace(/^##\s+/, '').trim() });
  });

  const lastH2 = h2Lines[h2Lines.length - 1];
  const closingLines = lines.slice(lastH2.lineIndex + 1);
  // Find where FAQ starts
  const faqIdx = closingLines.findIndex(l => l.includes('<!-- EDITORIAL_FAQ_START -->'));
  const narrativeLines = faqIdx !== -1 ? closingLines.slice(0, faqIdx) : closingLines;

  // Split into paragraphs by blank lines
  const rawParas = narrativeLines.join('\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const textParas = rawParas.filter(p => !p.startsWith('![') && !p.startsWith('<figure') && !p.startsWith('###'));

  console.log('================================================================');
  console.log(`ARTICLE #${id}: ${row.title}`);
  console.log(`Heading: "## ${lastH2.text}"`);
  console.log(`Paragraph count: ${textParas.length}`);
  textParas.forEach((p, idx) => {
    console.log(`\n[Paragraph ${idx + 1} (${p.split(/\s+/).length} words)]:`);
    console.log(p);
  });
}
