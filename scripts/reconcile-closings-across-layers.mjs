import { execSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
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

const articleIds = [10030, 10031, 10032, 10033];

for (const id of articleIds) {
  console.log('================================================================');
  console.log(`🔍 AUDITING ARTICLE #${id} ACROSS ALL LAYERS`);
  console.log('================================================================\n');

  // Layer 1: Check components file or pipeline output on disk
  const possiblePaths = [
    path.join(rootDir, `storage/articles/${id}/components.json`),
    path.join(rootDir, `storage/articles/art${id}_components.json`),
    path.join(rootDir, `scripts/dryrun/art${id}-components.json`)
  ];
  let foundDiskComponent = null;
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      foundDiskComponent = JSON.parse(fs.readFileSync(p, 'utf8'));
      console.log(`[Layer 1 - Disk Component]: Found at ${p}`);
      break;
    }
  }

  // Also check if execute script exists and has components/sections
  const execScriptPath = path.join(rootDir, `scripts/execute-article-${id}-pipeline.mjs`);
  if (fs.existsSync(execScriptPath)) {
    console.log(`[Layer 1 - Pipeline Script]: Found ${execScriptPath}`);
  }

  // Layer 2: Staging D1 Database Record
  const rows = runD1Query(`SELECT id, title, slug, content_md, content_html FROM articles WHERE id = ${id};`);
  const row = rows[0];
  if (!row) {
    console.log(`[Layer 2 - Staging D1]: NOT FOUND!`);
    continue;
  }
  console.log(`[Layer 2 - Staging D1 Title]: ${row.title}`);
  console.log(`[Layer 2 - Staging D1 Slug] : ${row.slug}`);

  // Analyze content_md structure
  const mdLines = row.content_md.split('\n');
  const h2Indices = [];
  mdLines.forEach((line, idx) => {
    if (line.startsWith('## ')) {
      h2Indices.push({ idx, heading: line.replace(/^##\s+/, '').trim() });
    }
  });

  console.log(`\n--- H2 SECTIONS IN content_md ---`);
  h2Indices.forEach((h, i) => {
    const nextIdx = i < h2Indices.length - 1 ? h2Indices[i + 1].idx : mdLines.length;
    const sectionBody = mdLines.slice(h.idx + 1, nextIdx).join('\n').trim();
    // Count real paragraphs (excluding figures, comments, lists, tables)
    const rawBlocks = sectionBody.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    const textParagraphs = rawBlocks.filter(b => 
      !b.startsWith('![') && 
      !b.startsWith('<figure') && 
      !b.startsWith('<!--') && 
      !b.startsWith('- ') && 
      !b.startsWith('* ') && 
      !b.startsWith('###') && 
      !b.startsWith('[') && 
      !b.startsWith('{')
    );
    console.log(`Section ${i + 1}: "## ${h.heading}"`);
    console.log(`  Raw blocks: ${rawBlocks.length} | Text paragraphs: ${textParagraphs.length}`);
    if (i >= h2Indices.length - 2) {
      console.log(`  Text Paragraphs:`);
      textParagraphs.forEach((p, pIdx) => {
        console.log(`    [P${pIdx + 1} (${p.split(/\s+/).length}w)]: ${p}`);
      });
    }
  });

  // Layer 3: Inspect content_html structure around closing
  console.log(`\n--- CLOSING IN content_html ---`);
  const html = row.content_html;
  const h2Matches = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gi)];
  console.log(`Total <h2> in HTML: ${h2Matches.length}`);
  h2Matches.forEach((m, idx) => {
    console.log(`  H2 ${idx + 1}: ${m[1]}`);
  });

  if (h2Matches.length > 0) {
    const lastH2Match = h2Matches[h2Matches.length - 1];
    const lastH2Index = lastH2Match.index;
    const afterLastH2 = html.slice(lastH2Index);
    // Find paragraphs after last H2 before footer/accordion
    const pMatches = [...afterLastH2.matchAll(/<p[^>]*>(.*?)<\/p>/gi)];
    console.log(`\nParagraphs after last H2 in content_html (${pMatches.length}):`);
    pMatches.forEach((pm, pIdx) => {
      // Strip HTML tags for clean inspection
      const cleanText = pm[1].replace(/<[^>]+>/g, '').trim();
      if (cleanText) {
        console.log(`  [HTML P${pIdx + 1} (${cleanText.split(/\s+/).length}w)]: ${cleanText}`);
      }
    });
  }
}
