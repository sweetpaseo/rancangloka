import { execSync } from 'node:child_process';
import { extractEditorialFaqs, stripFaqCommentMarkers } from '../../src/lib/editorial/faq.ts';
import { extractTableOfContents } from '../../src/lib/seo.ts';

const out = execSync('npx wrangler d1 execute rancangloka_staging_db --remote --command="SELECT id, slug, title, content_md, content_html, key_takeaways FROM articles WHERE id IN (11, 12);"', { encoding: 'utf-8' });
const jsonStr = out.substring(out.indexOf('['), out.lastIndexOf(']') + 1);
const parsed = JSON.parse(jsonStr)[0].results;

parsed.forEach(art => {
  console.log(`=== ARTICLE ID ${art.id}: ${art.title} ===`);
  const faqs = extractEditorialFaqs(art);
  console.log(`Extracted FAQs count: ${faqs.length}`);
  faqs.forEach((f, i) => console.log(`  FAQ ${i+1}: ${f.question}`));
  
  const toc = extractTableOfContents(art.content_html || '');
  console.log(`Extracted TOC items count: ${toc.length}`);
  toc.forEach(t => console.log(`  TOC H2: ${t.text} (slug: ${t.slug})`));

  let kt = [];
  try { kt = JSON.parse(art.key_takeaways); } catch (e) {}
  console.log(`Key Takeaways count: ${kt.length}`);
  kt.forEach((k, i) => console.log(`  Takeaway ${i+1}: ${k}`));

  const cleanHtml = stripFaqCommentMarkers(art.content_html || '');
  const hasRawFaqInHtml = cleanHtml.includes('FAQ_START') || cleanHtml.includes('"question":');
  console.log(`Clean HTML leaks raw FAQ JSON: ${hasRawFaqInHtml}`);
  console.log('');
});
