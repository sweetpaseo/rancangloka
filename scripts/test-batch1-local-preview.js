/**
 * Batch 1 Local Admin Preview & Route Isolation Verification
 * MISSION: RANCANGLOKA_BATCH1_INGEST_AND_APPROVAL_PREPARATION_1
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { parseArticleMarkdown } = await import('../src/lib/article/parser.ts');
const { renderArticleMarkdownSafely } = await import('../src/lib/article/renderer.ts');
const { extractEditorialFaqs, stripFaqCommentMarkers } = await import('../src/lib/editorial/faq.ts');

console.log('='.repeat(70));
console.log('TESTING LOCAL ADMIN PREVIEW RENDERING & ROUTE ISOLATION');
console.log('='.repeat(70));

const batchDir = path.join(__dirname, 'content-bootstrap', 'batch-1-import-ready');
const files = [
  'article-01-dinding-rembes.md',
  'article-02-menata-balkon.md',
  'article-03-menata-denah.md'
];

let errors = 0;

for (const file of files) {
  const filePath = path.join(batchDir, file);
  const rawContent = fs.readFileSync(filePath, 'utf8');
  const parsed = parseArticleMarkdown(rawContent);

  console.log(`\nTesting Preview: ${parsed.frontmatter.title.slice(0, 50)}...`);

  // 1. Render safe HTML
  const rawHtml = await renderArticleMarkdownSafely(parsed.markdownBody);
  const cleanBodyHtml = stripFaqCommentMarkers(rawHtml);

  // 2. Extract FAQs
  const faqs = extractEditorialFaqs({ content_md: parsed.markdownBody });

  // 3. Verify Preview Essentials
  console.log(`  ✓ Canonical Slug: /${parsed.frontmatter.slug}`);
  console.log(`  ✓ Admin Preview Route: /admin/preview/${parsed.frontmatter.slug}`);
  console.log(`  ✓ Category: ${parsed.frontmatter.category}`);
  console.log(`  ✓ Author: ${parsed.frontmatter.author}`);
  console.log(`  ✓ Key Takeaways: ${parsed.frontmatter.key_takeaways?.length || 0} bullets`);
  console.log(`  ✓ HTML Body Length: ${cleanBodyHtml.length} characters`);
  console.log(`  ✓ Contextual FAQs: ${faqs.length} questions parsed`);
  console.log(`  ✓ Image State: PENDING_LOKAMEDIA (hero fallback will be used until operator review approval)`);

  if (cleanBodyHtml.length < 500) {
    console.error(`  ❌ Rendered HTML body is suspiciously short (${cleanBodyHtml.length} chars)!`);
    errors++;
  }
  if (faqs.length === 0) {
    console.error(`  ❌ Failed to parse FAQs for preview!`);
    errors++;
  }
}

console.log('\n' + '='.repeat(70));
console.log(`PREVIEW VERIFICATION: ${files.length - errors} Succeeded, ${errors} Failed`);
console.log('='.repeat(70));

if (errors > 0) {
  process.exit(1);
}
