import fs from 'node:fs';

const art11 = JSON.parse(fs.readFileSync('scripts/tmp-art11.json', 'utf8'));
const art13 = JSON.parse(fs.readFileSync('scripts/tmp-art13.json', 'utf8'));

function analyzeArticle(art) {
  console.log(`=== ARTICLE #${art.id}: ${art.title} ===`);
  console.log(`Focus Keyword: "${art.focus_keyword}"`);
  
  // Split into paragraphs (ignoring frontmatter / headings / FAQ / HTML comments)
  const lines = art.content_md.split('\n');
  const contentLines = [];
  let inFaq = false;
  
  for (const line of lines) {
    if (line.includes('<!-- FAQ_START -->')) {
      inFaq = true;
      continue;
    }
    if (line.includes('<!-- FAQ_END -->')) {
      inFaq = false;
      continue;
    }
    if (inFaq) continue;
    if (line.startsWith('#')) continue;
    if (line.startsWith('![')) continue;
    if (line.trim().length === 0) continue;
    contentLines.push(line.trim());
  }

  const firstPara = contentLines[0] || '';
  const lastPara = contentLines[contentLines.length - 1] || '';

  console.log('\n--- FIRST PARAGRAPH ---');
  console.log(firstPara);
  
  console.log('\n--- LAST PARAGRAPH ---');
  console.log(lastPara);

  const kw = art.focus_keyword.toLowerCase();
  console.log('\nKW in First Para?', firstPara.toLowerCase().includes(kw));
  console.log('KW in Last Para?', lastPara.toLowerCase().includes(kw));
}

analyzeArticle(art11);
analyzeArticle(art13);
