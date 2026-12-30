import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_fix_10033_${Date.now()}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    return execSync(`npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

async function main() {
  const rawOut = execSync('npx wrangler d1 execute DB --env staging --remote --json --command="SELECT content_md FROM articles WHERE id = 10033;"', { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  const md = JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0].results[0].content_md;

  const jsonBlockMatch = md.match(/\{[\s\S]*?"article_markdown"\s*:\s*"([\s\S]*?)"[\s\S]*?\}/);
  if (jsonBlockMatch) {
    const rawInner = jsonBlockMatch[1];
    const unescaped = rawInner.replace(/\\n/g, '\n').replace(/\\"/g, '"');
    const fixedMd = md.replace(/\{[\s\S]*?"article_markdown"[\s\S]*?\}/, unescaped);
    const fixedHtml = await renderArticleMarkdownSafely(fixedMd);

    const updateSql = `UPDATE articles 
SET content_md = '${fixedMd.replace(/'/g, "''")}',
    content_html = '${fixedHtml.replace(/'/g, "''")}',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 10033;`;

    runD1SqlFile('DB --env staging', updateSql);
    console.log('✓ Successfully cleaned JSON wrapper from Article #10033 and updated Staging D1!');
    console.log('\nCleaned Paragraphs:');
    console.log(unescaped);
  } else {
    console.log('No JSON wrapper found.');
  }
}

main().catch(console.error);
