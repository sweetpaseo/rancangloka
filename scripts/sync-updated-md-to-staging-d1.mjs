import fs from 'node:fs';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const syncArticle = async (id, filePath) => {
  const contentMd = fs.readFileSync(filePath, 'utf8');
  const contentHash = crypto.createHash('sha256').update(contentMd).digest('hex');
  const contentHtml = await renderArticleMarkdownSafely(contentMd);

  console.log(`Syncing Article ID ${id} (${filePath}):`);
  console.log(`- New Content Length: ${contentMd.length}`);
  console.log(`- New HTML Length   : ${contentHtml.length}`);
  console.log(`- New Content Hash  : ${contentHash}`);

  // Escape single quotes for SQL string literal
  const escapedMd = contentMd.replace(/'/g, "''");
  const escapedHtml = contentHtml.replace(/'/g, "''");

  const sql = `UPDATE articles SET content_md = '${escapedMd}', content_html = '${escapedHtml}', content_hash = '${contentHash}', updated_at = datetime('now') WHERE id = ${id};`;
  fs.writeFileSync(`scripts/tmp-update-${id}.sql`, sql);

  const cmd = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file=scripts/tmp-update-${id}.sql`;
  const out = execSync(cmd, { shell: 'cmd.exe', encoding: 'utf-8' });
  console.log(`- Staging D1 Update Output:`, out.includes('Executed') ? 'SUCCESS' : out);

  fs.unlinkSync(`scripts/tmp-update-${id}.sql`);
};

async function main() {
  try {
    await syncArticle(11, 'scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md');
    await syncArticle(13, 'scripts/content-bootstrap/batch-2-morning-production/article-03-menata-dapur-segitiga-kerja.md');
    console.log('✅ Both articles (MD + HTML) synced to Staging D1 successfully!');
  } catch (e) {
    console.error('❌ Failed syncing to Staging D1:', e);
    process.exit(1);
  }
}

main();
