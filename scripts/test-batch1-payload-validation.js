/**
 * Batch 1 Import-Ready Payload Validation & Normalization Test Suite
 * MISSION: RANCANGLOKA_BATCH1_INGEST_AND_APPROVAL_PREPARATION_1
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Dynamic imports of canonical modules
const { validateArticle } = await import('../src/lib/article/validator.ts');
const { parseArticleMarkdown } = await import('../src/lib/article/parser.ts');
const { normalizeArticle } = await import('../src/lib/article/pipeline.ts');
const { extractEditorialFaqs, stripFaqCommentMarkers } = await import('../src/lib/editorial/faq.ts');

console.log('='.repeat(70));
console.log('RUNNING BATCH 1 IMPORT-READY PAYLOAD VALIDATION & NORMALIZATION');
console.log('='.repeat(70));

const batchDir = path.join(__dirname, 'content-bootstrap', 'batch-1-import-ready');
const files = [
  'article-01-dinding-rembes.md',
  'article-02-menata-balkon.md',
  'article-03-menata-denah.md'
];

// Existing published slugs in D1 to prevent collisions
const existingPublishedSlugs = [
  'desain-dapur-minimalis-modern',
  'panduan-memilih-lantai-kayu-vinyl-spc',
  'mengatasi-atap-bocor-musim-hujan',
  'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis',
  'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia',
  'rekayasa-ventilasi-silang-alami-rumah-tropis-hemat-energi',
  'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge',
  'perbandingan-bata-merah-hebel-batako-dinding-rumah-tropis',
  'memilih-sistem-shading-luar-rumah-tropis'
];

// Mock D1 environment matching production categories and authors
const mockDb = {
  prepare: (query) => {
    const handler = {
      all: async () => {
        if (query.includes('FROM categories')) {
          return {
            results: [
              { id: 1, name: 'Interior & Tata Ruang', slug: 'interior-design' },
              { id: 3, name: 'Arsitektur & Renovasi', slug: 'arsitektur-renovasi' },
              { id: 5, name: 'Material & Finishing', slug: 'material-finishing' },
              { id: 6, name: 'Kenyamanan Rumah', slug: 'kenyamanan-rumah' },
              { id: 7, name: 'Eksterior & Lanskap', slug: 'eksterior-lanskap' },
              { id: 8, name: 'Sistem & Konstruksi Rumah', slug: 'sistem-konstruksi-rumah' }
            ]
          };
        }
        if (query.includes('FROM authors')) {
          return {
            results: [
              { id: 1, name: 'RancangLoka Editorial Desk', slug: 'dewan-redaksi-spasial' },
              { id: 2, name: 'Tim Riset Materialitas', slug: 'tim-riset-materialitas' }
            ]
          };
        }
        return { results: [] };
      },
      first: async () => null,
      bind: () => handler
    };
    return handler;
  }
};

let totalPassed = 0;
let totalFailed = 0;

for (const file of files) {
  const filePath = path.join(batchDir, file);
  console.log(`\nInspecting: ${file}`);
  
  if (!fs.existsSync(filePath)) {
    console.error(`❌ File not found: ${filePath}`);
    totalFailed++;
    continue;
  }

  const rawContent = fs.readFileSync(filePath, 'utf8');

  // Test 1: Parser
  const parsed = parseArticleMarkdown(rawContent);
  if (!parsed.success) {
    console.error(`❌ Markdown Parser failed: ${parsed.error}`);
    totalFailed++;
    continue;
  }
  console.log(`  ✓ Frontmatter successfully parsed (${Object.keys(parsed.frontmatter).length} fields)`);

  // Test 2: Validator
  const validation = validateArticle(rawContent);
  if (!validation.isValid) {
    console.error(`❌ Article Validation failed:`, validation.errors);
    totalFailed++;
    continue;
  }
  console.log(`  ✓ Canonical Article Contract valid (Word count: ${validation.data.wordCount})`);

  // Test 3: Normalization pipeline
  let normalized;
  try {
    normalized = await normalizeArticle(rawContent, mockDb);
    console.log(`  ✓ Normalized successfully:`);
    console.log(`    - Title: "${normalized.title}"`);
    console.log(`    - Slug: /${normalized.slug}`);
    console.log(`    - Category: ${normalized.category_name} (ID: ${normalized.category_id}, Slug: ${normalized.category_slug})`);
    console.log(`    - Author: ${normalized.author_name} (ID: ${normalized.author_id}, Slug: ${normalized.author_slug})`);
    console.log(`    - Reading Time: ${normalized.reading_time_minutes} min`);
    console.log(`    - Takeaways: ${normalized.keyTakeawaysArray.length} items`);
    totalPassed++;
  } catch (err) {
    console.error(`❌ Normalization failed:`, err.message);
    totalFailed++;
    continue;
  }

  // Test 4: Slug collision check
  if (existingPublishedSlugs.includes(normalized.slug)) {
    console.error(`❌ SLUG COLLISION with existing published article: /${normalized.slug}`);
    totalFailed++;
  } else {
    console.log(`  ✓ Slug is completely unique against all existing D1 articles`);
  }

  // Test 5: FAQ extraction
  const faqs = extractEditorialFaqs({ content_md: rawContent });
  console.log(`  ✓ FAQs extracted: ${faqs.length} questions`);
  if (faqs.length < 3 || faqs.length > 5) {
    console.warn(`  ⚠ Warning: FAQ count should ideally be 3-5 (found: ${faqs.length})`);
  } else {
    faqs.forEach((f, idx) => {
      console.log(`    ${idx + 1}. Q: "${f.question.slice(0, 60)}..."`);
    });
  }

  // Test 6: Safe body rendering without FAQ comment leakage
  const cleanedBody = stripFaqCommentMarkers(normalized.content_html);
  if (cleanedBody.includes('<!-- FAQ_START -->') || cleanedBody.includes('<!-- FAQ_END -->')) {
    console.error(`❌ FAQ markers leaked into cleaned HTML!`);
    totalFailed++;
  } else {
    console.log(`  ✓ FAQ comment markers stripped cleanly from HTML body`);
  }
}

console.log('\n' + '='.repeat(70));
console.log(`SUMMARY: ${totalPassed} Passed, ${totalFailed} Failed`);
console.log('='.repeat(70));

if (totalFailed > 0) {
  process.exit(1);
}
