import fs from 'node:fs';

let c = fs.readFileSync('src/pages/admin/preview/[slug].astro', 'utf8');

// Normalize line endings temporarily or replace CRLF
const target = `article = {
      ...article,
      content_md: candidateMd,
      content_html: null,
      is_candidate_preview: true
    };`.replace(/\n/g, '\r\n');

const replacement = `const m = candidateMd.match(/key_takeaways:\\s*\\n((?:\\s*-\\s*["'].*?["']\\s*\\n?)+)/);
    let candidateTakeaways = null;
    if (m) {
      const items = m[1].split('\\n')
        .map(l => l.replace(/^\\s*-\\s*["']/, '').replace(/["']\\s*$/, '').trim())
        .filter(Boolean);
      candidateTakeaways = JSON.stringify(items);
    }
    article = {
      ...article,
      content_md: candidateMd,
      content_html: null,
      key_takeaways: candidateTakeaways || article.key_takeaways,
      is_candidate_preview: true
    };`.replace(/\n/g, '\r\n');

if (c.includes(target)) {
  c = c.replace(target, replacement);
  fs.writeFileSync('src/pages/admin/preview/[slug].astro', c, 'utf8');
  console.log('✅ Synchronized candidate key_takeaways parsing in admin preview.');
} else {
  console.log('Target not found in preview file');
}
