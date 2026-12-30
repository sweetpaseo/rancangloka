/**
 * RANCANGLOKA — BIND APPROVED SHOT 2 TO CLOUDFLARE STAGING ARTICLE #10011
 *
 * Updates visual manifest in Cloudflare D1 Staging via settings table:
 * - visual_manifest:article:10
 * - visual_manifest:slug:ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011
 *
 * REPLACES:
 * - Previous inline v2 with approved Shot 2:
 *   storage_key: /media/articles/10011/derivatives/art10011_series_shot2_watermarked.webp
 *
 * INVARIANTS:
 * 1. articles.status remains strictly 'draft' (zero auto-publish, zero publication).
 * 2. Shot 1 and Shot 3 are strictly excluded.
 * 3. Zero SVG diagrams: diagram count is 0.
 * 4. Only truthful, physically visible facts in caption/alt (no invisible internal component claims).
 * 5. editorial_approval remains PENDING (preserving final approval boundary).
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const ARTICLE_ID = 10;
const SLUG = 'ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011';

const COVER_WEBP_URL = '/media/articles/10011/derivatives/art10011_cover_kling_omni_watermarked.webp';
const SHOT2_WEBP_URL = '/media/articles/10011/derivatives/art10011_series_shot2_watermarked.webp';

async function main() {
  console.log('================================================================');
  console.log('📸 RANCANGLOKA — BINDING APPROVED SHOT 2 TO STAGING ARTICLE #10');
  console.log('================================================================\n');

  // 1. Verify current article status in D1 Staging
  console.log('🔍 [1/4] Memeriksa artikel ID 10 di Cloudflare D1 Staging...');
  const qArticle = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --json --command "SELECT id, title, slug, status, content_md, featured_image, image_alt FROM articles WHERE id = ${ARTICLE_ID}"`;
  const resArticle = JSON.parse(execSync(qArticle, { encoding: 'utf8' }));
  const article = resArticle[0]?.results?.[0];

  if (!article) {
    throw new Error(`Artikel ID ${ARTICLE_ID} tidak ditemukan di D1 Staging!`);
  }

  console.log(`   ✓ Ditemukan       : "${article.title}"`);
  console.log(`   ✓ Status saat ini : ${article.status} (Wajib tetap 'draft')`);
  console.log(`   ✓ Featured Image  : ${article.featured_image}`);

  if (article.status !== 'draft') {
    throw new Error(`Invarian keselamatan dilanggar: artikel berstatus ${article.status}, harus 'draft'!`);
  }

  // 2. Build Approved Visual Manifest
  console.log('\n📝 [2/4] Menyusun Visual Manifest dengan Aset yang Disetujui (Cover + Shot 2)...');
  const manifest = {
    manifest_version: '3.1.0_series_approved',
    article_id: String(ARTICLE_ID),
    article_slug: SLUG,
    featured: {
      src: COVER_WEBP_URL,
      alt: 'Dapur kompak modern tropis tanpa jendela dengan cooker hood ramping stainless steel dan kabinet jati muda',
      caption: 'Pencahayaan ambien hangat dan ventilasi mekanis pada dapur kompak tanpa bukaan jendela luar.'
    },
    visual_items: [
      {
        visual_id: 'art10011_series_shot2_kling_omni',
        slot_key: 'inline_1_apa_bedanya_cara_kerja__1',
        media_type: 'editorial_photo',
        priority: 'essential',
        placement: {
          target_heading_text: '1. Apa bedanya cara kerja kedua sistem?',
          position: 'after_heading'
        },
        visual_purpose: 'Menampilkan detail bidikan dekat cooker hood stainless steel di bawah kabinet jati muda dan permukaan kompor induksi kaca datar.',
        caption: 'Profil ramping cooker hood stainless steel yang terpasang rapi di bawah kabinet dapur, tepat di atas permukaan kompor tanam induksi kaca datar.',
        alt_text: 'Bidikan dekat profil ramping cooker hood stainless steel di bawah kabinet gantung jati muda dan kompor tanam induksi kaca datar.',
        storage_key: SHOT2_WEBP_URL,
        review_status: 'APPROVED',
        editorial_approval: 'PENDING'
      }
    ]
  };

  const manifestJsonStr = JSON.stringify(manifest).replace(/'/g, "''");

  // 3. Update D1 Staging via temporary SQL file
  console.log('\n💾 [3/4] Memutakhirkan database D1 Staging...');
  const tempSqlDir = path.resolve('storage/masters/art10011');
  if (!fs.existsSync(tempSqlDir)) {
    fs.mkdirSync(tempSqlDir, { recursive: true });
  }
  const tempSqlPath = path.resolve(tempSqlDir, 'temp_bind_shot2.sql');
  const coverAltEscaped = "Dapur kompak modern tropis tanpa jendela dengan cooker hood ramping stainless steel dan kabinet jati muda".replace(/'/g, "''");

  const sqlStatements = [
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${manifestJsonStr}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${manifestJsonStr}');`,
    `UPDATE articles SET featured_image = '${COVER_WEBP_URL}', image_alt = '${coverAltEscaped}' WHERE id = ${ARTICLE_ID} AND status = 'draft';`
  ].join('\n');

  fs.writeFileSync(tempSqlPath, sqlStatements, 'utf8');

  try {
    const cmdExecute = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file "${tempSqlPath}"`;
    execSync(cmdExecute, { stdio: 'inherit' });
    console.log('   ✓ D1 Staging manifest berhasil diperbarui via SQL file.');
  } finally {
    if (fs.existsSync(tempSqlPath)) {
      fs.unlinkSync(tempSqlPath);
    }
  }

  // 4. Verify resolution & safety invariants
  console.log('\n🔍 [4/4] Memverifikasi resolusi HTML render & invarian keselamatan...');

  const qVerify = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --json --command "SELECT id, title, slug, status, featured_image, image_alt FROM articles WHERE id = ${ARTICLE_ID}"`;
  const resVerify = JSON.parse(execSync(qVerify, { encoding: 'utf8' }));
  const verifiedArticle = resVerify[0]?.results?.[0];

  console.log(`   ✓ Status Artikel : ${verifiedArticle.status} (100% DRAFT)`);
  console.log(`   ✓ Featured Image : ${verifiedArticle.featured_image}`);
  console.log(`   ✓ Image Alt      : ${verifiedArticle.image_alt}`);

  if (verifiedArticle.status !== 'draft') {
    throw new Error('FATAL: Status artikel berubah dari draft!');
  }
  if (!verifiedArticle.featured_image.includes('art10011_cover_kling_omni_watermarked.webp')) {
    throw new Error('FATAL: Featured image bukan cover watermarked WebP!');
  }

  // Verify HTML placement
  const html = await renderArticleMarkdownSafely(article.content_md);
  const resolved = resolveVisualPlacements(html, manifest, { allowUnapprovedInPreview: true });

  console.log(`   ✓ HTML Resolution Valid : ${resolved.isValid ? 'YES' : 'NO'}`);
  console.log(`   ✓ Visual Items Placed   : ${resolved.placedCount} / ${manifest.visual_items.length}`);
  console.log(`   ✓ Shot 2 Placed         : ${resolved.html.includes(SHOT2_WEBP_URL) ? 'YES' : 'NO'}`);
  console.log(`   ✓ Shot 1 Excluded       : ${!resolved.html.includes('art10011_series_shot1') ? 'YES' : 'NO'}`);
  console.log(`   ✓ Shot 3 Excluded       : ${!resolved.html.includes('art10011_series_shot3') ? 'YES' : 'NO'}`);
  console.log(`   ✓ Inline v2 Excluded    : ${!resolved.html.includes('art10011_inline1_v2') ? 'YES' : 'NO'}`);
  console.log(`   ✓ Zero SVG Diagrams     : ${!resolved.html.includes('data:image/svg+xml') ? 'YES' : 'NO'}`);

  if (!resolved.isValid || resolved.placedCount !== 1 || !resolved.html.includes(SHOT2_WEBP_URL)) {
    throw new Error('Resolusi penempatan visual Shot 2 gagal!');
  }

  console.log('\n================================================================');
  console.log('🎉 PENGISIAN MEDIA CMS ARTICLE #10011 DENGAN SHOT 2 SUKSES!');
  console.log('================================================================\n');
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
