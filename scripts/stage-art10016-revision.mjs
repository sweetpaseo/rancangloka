/**
 * Stages the revised candidate of Article #10016 in Staging D1.
 * Strict Invariant: DO NOT TOUCH PRODUCTION! Production remains untouched.
 * Sets status = 'draft', manual_hold = 1 in rancangloka_staging_db.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const revisedMd = fs.readFileSync(path.resolve(rootDir, 'storage/masters/art10016/manuscript_art10016_revised.md'), 'utf8');
const renderedHtml = await renderArticleMarkdownSafely(revisedMd);

const title = 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?';
const slug = 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered';
const description = 'Bingung memilih kanopi alderon vs polikarbonat vs kaca tempered? Pahami perbedaan peredaman suara, bobot struktur, dan transmisi cahaya untuk teras rumahmu.';
const focusKeyword = 'kanopi alderon vs polikarbonat vs kaca tempered';
const keyTakeaways = JSON.stringify([
  'Alderon UPVC berongga ganda efektif meredam getaran suara hujan dan panas matahari, namun bersifat opak sehingga memblokir cahaya alami ke ruang dalam.',
  'Polikarbonat solid berbobot ringan dan meloloskan cahaya melimpah, namun wajib memiliki lapisan ko-ekstrusi anti-UV agar tidak cepat getas dan buram.',
  'Kaca tempered laminated menawarkan kejernihan kristal mewah dan aman dari risiko berhamburan, tetapi berbobot mati berat (25–30 kg/m²) dan menuntut sealant netral anti-delaminasi.',
  'Kemiringan kanopi Alderon bergelombang disarankan minimal 10 derajat oleh pabrikan untuk mencegah aliran balik air saat hujan lebat disertai angin.'
]);

function escapeSql(str) {
  if (!str) return '';
  return str.replace(/'/g, "''");
}

console.log('===============================================================');
console.log('  RANCANGLOKA — STAGING CANDIDATE REVISION: ARTICLE #10016');
console.log('  Target: Cloudflare D1 Staging (rancangloka_staging_db)');
console.log('  Invariant: PRODUCTION REMAINS STRICTLY UNTOUCHED');
console.log('===============================================================\n');

// Update Staging D1 using content_md and content_html
const updateSql = `UPDATE articles SET
  title = '${escapeSql(title)}',
  description = '${escapeSql(description)}',
  content_md = '${escapeSql(revisedMd)}',
  content_html = '${escapeSql(renderedHtml)}',
  focus_keyword = '${escapeSql(focusKeyword)}',
  key_takeaways = '${escapeSql(keyTakeaways)}',
  status = 'draft',
  manual_hold = 1,
  updated_at = CURRENT_TIMESTAMP
WHERE id = 16 OR slug = '${escapeSql(slug)}';`;

const tempSqlFile = path.resolve(rootDir, `scratch/stage_revision_${Date.now()}.sql`);
fs.mkdirSync(path.dirname(tempSqlFile), { recursive: true });
fs.writeFileSync(tempSqlFile, updateSql, 'utf8');

function execWithRetry(cmd, cwd, maxAttempts = 3, delayMs = 2000) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return execSync(cmd, { cwd, encoding: 'utf8' });
    } catch (e) {
      lastError = e;
      if (attempt < maxAttempts) {
        console.log(`   [Retry ${attempt}/${maxAttempts}] Cloudflare connection glitch, retrying in ${delayMs}ms...`);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delayMs);
      }
    }
  }
  throw lastError;
}

try {
  console.log('1. Mengunggah draf revisi ke Staging D1 (rancangloka_staging_db)...');
  execWithRetry(`npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file="${tempSqlFile}"`, rootDir, 4, 3000);
  console.log('   ✓ Draf revisi tersimpan di Staging D1 (ID: 16, status: draft, manual_hold: 1).');

  // Generate Reader Preview Token for staging review
  console.log('2. Menghasilkan Reader Preview URL bertanda tangan untuk review Owner...');
  const previewToken = await createReaderPreviewToken(slug, 16);
  const stagingHost = 'https://rancangloka-staging.chandrajoyko.workers.dev';
  const readerPreviewUrl = `${stagingHost}/admin/preview/${slug}?preview_token=${previewToken}`;

  console.log(`   ✓ Staging Reader Preview URL: ${readerPreviewUrl}\n`);
  console.log('===============================================================');
  console.log('🎉 KANDIDAT REVISI STAGING #10016 BERHASIL DISIAPKAN!');
  console.log('===============================================================\n');
} finally {
  if (fs.existsSync(tempSqlFile)) {
    try { fs.unlinkSync(tempSqlFile); } catch {}
  }
}
