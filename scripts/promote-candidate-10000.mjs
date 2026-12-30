import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseArticleMarkdown } from '../src/lib/article/parser.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { generateContentHash, calculateReadingTime } from '../src/lib/seo.ts';

const EXPECTED_OLD_HASH = '906814941b4ee2218b14d30331cf655f090f2ca3385a754e83f2065e146a6371';
const EXPECTED_NEW_HASH = '773106bc42223d9f69edca73f52e44483aa60405338a3907f9d4fd5c4e201099';

const dbPath = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite';
const db = new DatabaseSync(dbPath);

// 1. Verify old hash
const currentArticle = db.prepare('SELECT * FROM articles WHERE id = 10000').get();
if (!currentArticle) {
  console.error('ERROR: Article 10000 not found in D1');
  process.exit(1);
}
console.log('Current Article 10000 in D1:', currentArticle.id, currentArticle.slug, currentArticle.content_hash);
if (currentArticle.content_hash !== EXPECTED_OLD_HASH) {
  console.error('ERROR: Hash mismatch! Expected', EXPECTED_OLD_HASH, 'got', currentArticle.content_hash);
  process.exit(1);
}
console.log('✓ Old hash matches exactly:', currentArticle.content_hash);

// 2. Safe backup
const backupDir = path.resolve('state/backups');
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
const backupPath = path.join(backupDir, 'article_10000_backup_' + Date.now() + '.json');
fs.writeFileSync(backupPath, JSON.stringify(currentArticle, null, 2), 'utf8');
console.log('✓ Backed up old record to:', backupPath);

// 3. Parse candidate file
const candidatePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
const raw = fs.readFileSync(candidatePath, 'utf8');
const parsed = parseArticleMarkdown(raw);
const newHash = await generateContentHash(parsed.markdownBody);
console.log('Candidate new hash:', newHash);
if (newHash !== EXPECTED_NEW_HASH) {
  console.error('ERROR: Candidate hash mismatch! Expected', EXPECTED_NEW_HASH, 'got', newHash);
  process.exit(1);
}
console.log('✓ Candidate hash matches expected final hash');

// 4. Render HTML and prepare metadata
const contentHtml = await renderArticleMarkdownSafely(parsed.markdownBody);
const readingTime = calculateReadingTime(parsed.markdownBody);

let takeawaysArr = [];
if (Array.isArray(parsed.frontmatter?.key_takeaways)) {
  takeawaysArr = parsed.frontmatter.key_takeaways;
} else if (typeof parsed.frontmatter?.key_takeaways === 'string') {
  try {
    takeawaysArr = JSON.parse(parsed.frontmatter.key_takeaways);
  } catch {
    takeawaysArr = [parsed.frontmatter.key_takeaways];
  }
}
const keyTakeawaysJson = JSON.stringify(takeawaysArr);

// 5. Update local D1
const updateStmt = db.prepare(`
  UPDATE articles SET
    title = ?,
    description = ?,
    content_md = ?,
    content_html = ?,
    content_hash = ?,
    key_takeaways = ?,
    reading_time_minutes = ?,
    focus_keyword = ?,
    status = 'draft',
    updated_at = CURRENT_TIMESTAMP
  WHERE id = 10000
`);

updateStmt.run(
  parsed.frontmatter?.title || currentArticle.title,
  parsed.frontmatter?.description || currentArticle.description,
  parsed.markdownBody,
  contentHtml,
  newHash,
  keyTakeawaysJson,
  readingTime,
  parsed.frontmatter?.focus_keyword || currentArticle.focus_keyword
);
console.log('✓ Promoted candidate to Article 10000 in local D1');

// 6. Post-verification of D1 record
const updatedArticle = db.prepare('SELECT id, slug, title, status, content_hash, reading_time_minutes, updated_at FROM articles WHERE id = 10000').get();
console.log('Updated Article in D1:', updatedArticle);

// 7. Verify approvals history is intact
const approvals = db.prepare('SELECT * FROM article_editorial_approvals WHERE article_id = 10000 ORDER BY id DESC').all();
console.log('Approvals count in D1 for 10000:', approvals.length);
