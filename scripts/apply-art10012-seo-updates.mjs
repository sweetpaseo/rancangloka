import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';

const rootDir = process.cwd();
const ARTICLE_ID = 11;
const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';

const NEW_TITLE = 'Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia?';
const NEW_DESCRIPTION = 'Insulasi aluminium foil atap efektif meredam radiasi panas jika dipasang dengan celah udara. Pahami cara kerja, jenis foil, dan tips pasang agar tidak sia-sia.';

async function main() {
  console.log('================================================================');
  console.log('🚀 APPLYING FINAL SEO OPTIMIZATION: ARTICLE #10012');
  console.log('================================================================\n');

  // 1. Read Markdown content
  const mdPath = path.resolve(rootDir, 'scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md');
  const contentMd = fs.readFileSync(mdPath, 'utf8');

  // Verify H1 line
  const lines = contentMd.split('\n');
  console.log(`[1/5] Verifikasi H1 Markdown: "${lines[0]}"`);
  if (lines[0] !== `# ${NEW_TITLE}`) {
    throw new Error(`H1 mismatch! Diharapkan "# ${NEW_TITLE}", diperoleh "${lines[0]}"`);
  }

  // 2. Character counts
  const titleLen = NEW_TITLE.length;
  const htmlTitle = `${NEW_TITLE} | RancangLoka`;
  const htmlTitleLen = htmlTitle.length;
  const descLen = NEW_DESCRIPTION.length;

  console.log(`   ✓ Panjang Judul Baru         : ${titleLen} karakter`);
  console.log(`   ✓ Panjang HTML Title          : ${htmlTitleLen} karakter ("${htmlTitle}")`);
  console.log(`   ✓ Panjang Meta Deskripsi Baru : ${descLen} karakter`);

  // 3. Compute Canonical Content Hash
  const contentHash = crypto.createHash('sha256').update(contentMd).digest('hex');
  console.log(`   ✓ Canonical Content Hash      : ${contentHash}`);

  // 4. Render Safe HTML
  const contentHtml = await renderArticleMarkdownSafely(contentMd);
  console.log(`   ✓ Render Safe HTML Length     : ${contentHtml.length} bytes`);

  // 5. Update Staging D1 Database
  console.log('\n[2/5] Memperbarui tabel articles di Cloudflare Staging D1...');
  const titleSql = NEW_TITLE.replace(/'/g, "''");
  const descSql = NEW_DESCRIPTION.replace(/'/g, "''");
  const mdSql = contentMd.replace(/'/g, "''");
  const htmlSql = contentHtml.replace(/'/g, "''");

  const tempSqlFile = path.resolve(rootDir, 'storage/masters/art10012/update_art10012_seo.sql');
  const sql = `
    UPDATE articles SET
      title = '${titleSql}',
      description = '${descSql}',
      content_md = '${mdSql}',
      content_html = '${htmlSql}',
      content_hash = '${contentHash}',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${ARTICLE_ID} AND status = 'draft';
  `;
  fs.writeFileSync(tempSqlFile, sql, 'utf8');

  const execOut = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${tempSqlFile}"`, { encoding: 'utf8' });
  console.log('   ✓ D1 Execution output:', execOut.trim().split('\n').slice(-3).join('\n'));

  // 6. Evaluate Article DoD
  console.log('\n[3/5] Mengevaluasi Canonical Article DoD (Gate A & Gate B)...');
  const dodInput = {
    id: ARTICLE_ID,
    slug: SLUG,
    title: NEW_TITLE,
    description: NEW_DESCRIPTION,
    focus_keyword: 'insulasi aluminium foil atap',
    category_id: 3,
    author_id: 3,
    key_takeaways: JSON.stringify([
      'Aluminium foil bekerja memantulkan radiasi panas, bukan menghambat konduksi seperti insulasi massal tebal.',
      'Celah udara (air space) yang memadai di depan permukaan reflektif adalah syarat mutlak agar fungsi pemantulan radiasi aktif.',
      'Rongga atap tetap membutuhkan ventilasi silang (seperti sopi-sopi) agar panas tidak terakumulasi dan menembus plafon.'
    ]),
    content_md: contentMd,
    featured_image: '/media/articles/10012/derivatives/art10012_cover_kling_watermarked.webp',
    image_alt: 'Ilustrasi editorial pemasangan lembaran insulasi aluminium foil (radiant barrier) di atas kaso baja ringan dan dikunci oleh reng pada rangka atap miring rumah tropis.',
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 2
    },
    owner_approval: {
      is_approved: false, // Textual editorial approval strictly pending
      reapproval_required: false
    },
    status: 'draft',
    manual_hold: 1
  };

  const dodResult = evaluateArticleDoD(dodInput);
  console.log(`   ✓ Gate A (Editorial Quality Score) : ${dodResult.gateA.score}% (${dodResult.gateA.passed ? 'PASSED' : 'BLOCKED'})`);
  dodResult.gateA.checks.forEach(c => console.log(`      - [${c.status}] ${c.id}: ${c.message}`));
  console.log(`   ✓ Gate B (Media Readiness Status)  : ${dodResult.gateB.passed ? 'PASSED' : 'BLOCKED'} (Score: ${dodResult.gateB.score}%)`);
  dodResult.gateB.checks.forEach(c => console.log(`      - [${c.status}] ${c.id}: ${c.message}`));
  console.log(`   ✓ Owner Authorization              : ${dodResult.ownerAuthorization.isAuthorized ? 'AUTHORIZED' : 'HELD (manual_hold = 1)'}`);
  console.log(`   ✓ Publication Readiness            : ${dodResult.isPublicationReady ? 'READY' : 'STRICTLY BLOCKED (SAFETY INVARIANT)'}`);
  console.log(`   ✓ Next Action Required             : ${dodResult.nextAction}`);

  fs.writeFileSync(
    path.resolve(rootDir, 'storage/masters/art10012/dod_evaluation_result_seo.json'),
    JSON.stringify(dodResult, null, 2),
    'utf8'
  );

  console.log('\n🎉 PEMBARUAN SEO & REEVALUASI DoD SELESAI!');
}

main().catch(err => {
  console.error('\n❌ ERROR DALAM PEMBARUAN SEO:', err);
  process.exit(1);
});
