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
  if (jsonStart === -1 || jsonEnd === -1) throw new Error('No JSON output: ' + rawOut);
  return JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0]?.results || [];
}

const focusKeywords = {
  10030: 'smart lock pintu utama',
  10031: 'layering pencahayaan ruang tamu',
  10032: 'color drenching ruang tamu',
  10033: 'tips memilih sofa ruang keluarga'
};

const articleIds = [10030, 10031, 10032, 10033];

for (const id of articleIds) {
  const rows = runD1Query(`SELECT id, title, slug, content_md FROM articles WHERE id = ${id};`);
  const row = rows[0];
  if (!row) {
    console.log(`Article ${id} not found in Staging D1`);
    continue;
  }
  console.log('================================================================');
  console.log(`ARTICLE #${row.id}: ${row.title}`);
  console.log(`Slug: ${row.slug}`);
  console.log(`Focus Keyword: "${focusKeywords[id]}"`);

  // Extract all H2 headings and the closing section from content_md
  const lines = row.content_md.split('\n');
  const h2s = [];
  let currentH2 = '';
  const sections = {};
  for (const line of lines) {
    if (line.startsWith('## ')) {
      currentH2 = line.replace(/^##\s+/, '').trim();
      h2s.push(currentH2);
      sections[currentH2] = [];
    } else if (currentH2 && line.trim() && !line.trim().startsWith('![')) {
      sections[currentH2].push(line.trim());
    }
  }

  console.log('\nAll H2 Headings:');
  h2s.forEach((h, idx) => console.log(`  ${idx + 1}. ${h}`));

  const lastH2 = h2s[h2s.length - 1];
  console.log(`\nLast H2 (Closing Heading): "${lastH2}"`);
  const paragraphs = sections[lastH2] || [];
  console.log(`Paragraph count in closing: ${paragraphs.length}`);
  
  // Check generic conclusion labels
  const isGeneric = /kesimpulan/i.test(lastH2) || /rekomendasi/i.test(lastH2);
  console.log(`Uses Generic Label ("Kesimpulan"/"Rekomendasi"): ${isGeneric ? '⚠️ YES (VIOLATION)' : '✅ NO (NATURAL)'}`);

  paragraphs.forEach((p, idx) => {
    console.log(`\n--- Paragraph ${idx + 1} (${p.split(/\s+/).length} words) ---`);
    console.log(p);
  });

  if (paragraphs.length > 0) {
    const lastP = paragraphs[paragraphs.length - 1];
    const sentences = lastP.split(/[.?!](?:\s+|$)/).map(s => s.trim()).filter(Boolean);
    const lastSentence = sentences[sentences.length - 1] || '';
    const kw = focusKeywords[id].toLowerCase();
    const kwTokens = kw.split(/\s+/);
    const kwInLast = lastSentence.toLowerCase().includes(kw) || kwTokens.every(tok => lastSentence.toLowerCase().includes(tok));
    console.log(`\nFinal sentence: "${lastSentence}"`);
    console.log(`Focus Keyword in final sentence: ${kwInLast ? '✅ YES' : '⚠️ NO'}`);
  }
}
