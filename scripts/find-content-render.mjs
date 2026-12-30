import fs from 'node:fs';

const content = fs.readFileSync('src/pages/admin/preview/[slug].astro', 'utf8');
const lines = content.split('\n');

lines.forEach((l, i) => {
  if (l.includes('article.content_html') || l.includes('article.content_md') || l.includes('renderedContent') || l.includes('contentHtml')) {
    console.log(`${i + 1}: ${l}`);
  }
});
