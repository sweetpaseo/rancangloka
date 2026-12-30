import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { renderArticleMarkdownSafely } from '../../src/lib/article/renderer.ts';

async function ingestToStaging() {
  const filePath = 'scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md';
  const contentMd = fs.readFileSync(filePath, 'utf-8');
  const contentHtml = await renderArticleMarkdownSafely(contentMd);

  const title = 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?';
  const slug = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';
  const description = 'Insulasi aluminium foil efektif meredam panas jika dipasang dengan celah udara minimal 20-25 mm. Pelajari cara kerja radiasi vs konduksi dan kesalahan umum pemasangannya.';
  const featuredImage = '/media/editorial/rancangloka-editorial-desk.svg';
  const imageAlt = 'Ilustrasi panduan insulasi aluminium foil bawah atap rumah RancangLoka';
  const categoryId = 3; // Material Konstruksi
  const authorId = 1; // Dewan Redaksi
  const focusKeyword = 'insulasi aluminium foil atap';
  const readingTime = 5;
  const keyTakeaways = JSON.stringify([
    'Aluminium foil memantulkan radiasi panas matahari 95-97%, bukan menyerap panas.',
    'Wajib ada celah udara (air gap) minimal 20-25 mm antara foil dan penutup atap.',
    'Menempelkan foil langsung ke genteng memicu konduksi kontak langsung yang membatalkan fungsi insulasi.',
    'Rongga atap harus memiliki ventilasi (sopi-sopi/nok) agar panas yang dipantulkan bisa mengalir keluar.'
  ]);

  // SQL Statement with parameterized or escaped strings
  // Write to temporary SQL file for safe execution
  const sqlFile = 'scripts/content-bootstrap/batch-2-morning-production/insert_article_11.sql';
  const escapeSql = (str) => String(str).replace(/'/g, "''");

  const sqlContent = `
UPDATE articles SET
  title = '${escapeSql(title)}',
  description = '${escapeSql(description)}',
  content_md = '${escapeSql(contentMd)}',
  content_html = '${escapeSql(contentHtml)}',
  key_takeaways = '${escapeSql(keyTakeaways)}',
  focus_keyword = '${escapeSql(focusKeyword)}',
  reading_time_minutes = ${readingTime},
  updated_at = CURRENT_TIMESTAMP
WHERE id = 11;
  `.trim();

  fs.writeFileSync(sqlFile, sqlContent, 'utf-8');
  console.log(`Generated staging SQL file: ${sqlFile} (${sqlContent.length} bytes)`);

  console.log('Executing insertion into Cloudflare Staging D1 (rancangloka_staging_db)...');
  const output = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`, {
    encoding: 'utf-8'
  });
  console.log(output);

  // Clean up SQL file
  fs.unlinkSync(sqlFile);
  console.log('Cleaned up temporary SQL file.');

  // Verify in staging
  console.log('Verifying inserted record in Staging D1...');
  const verifyOutput = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --command="SELECT id, slug, status, manual_hold, manual_hold_reason, reading_time_minutes FROM articles WHERE id = 11;"`, {
    encoding: 'utf-8'
  });
  console.log(verifyOutput);
}

ingestToStaging().catch(err => {
  console.error('Failed to ingest to staging:', err);
  process.exit(1);
});
