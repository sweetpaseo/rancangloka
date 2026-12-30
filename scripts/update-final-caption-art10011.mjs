/**
 * RANCANGLOKA — FINAL CAPTION CORRECTION #10011
 *
 * Updates visual manifest in Cloudflare D1 Staging for Article ID 10:
 * - INLINE SHOT 2:
 *   Alt text: "Detail bagian bawah cooker hood stainless steel dengan filter jaring di bawah kabinet kayu dan backsplash keramik krem."
 *   Caption: "Detail filter jaring cooker hood stainless steel yang terpasang di bawah kabinet kayu."
 * - COVER:
 *   Caption: "Area dapur kompak dengan pencahayaan ambien hangat, cooker hood ramping, dan kabinet kayu tanpa jendela luar."
 *   (Strictly avoids unprovable ventilation efficacy or airflow exhaust claims)
 *
 * INVARIANTS:
 * 1. articles.status remains strictly 'draft' (zero auto-publish, zero publication).
 * 2. Zero manuscript changes (content_md, content_html, title untouched).
 * 3. Zero paid AI calls.
 * 4. Production strictly untouched.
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

// Verified Factual Captions & Alt Texts
const COVER_ALT = 'Dapur kompak modern tropis tanpa jendela dengan cooker hood ramping stainless steel dan kabinet jati muda';
const COVER_CAPTION = 'Area dapur kompak dengan pencahayaan ambien hangat, cooker hood ramping, dan kabinet kayu tanpa jendela luar.';

const SHOT2_ALT = 'Detail bagian bawah cooker hood stainless steel dengan filter jaring di bawah kabinet kayu dan backsplash keramik krem.';
const SHOT2_CAPTION = 'Detail filter jaring cooker hood stainless steel yang terpasang di bawah kabinet kayu.';

async function main() {
  console.log('================================================================');
  console.log('📝 RANCANGLOKA — FINAL CAPTION CORRECTION FOR STAGING ARTICLE #10');
  console.log('================================================================\n');

  // 1. Verify current article status in D1 Staging
  console.log('🔍 [1/4] Memeriksa status artikel ID 10 di Cloudflare D1 Staging...');
  const qArticle = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --json --command "SELECT id, title, slug, status, content_md, featured_image, image_alt FROM articles WHERE id = ${ARTICLE_ID}"`;
  const resArticle = JSON.parse(execSync(qArticle, { encoding: 'utf8' }));
  const article = resArticle[0]?.results?.[0];

  if (!article) {
    throw new Error(`Artikel ID ${ARTICLE_ID} tidak ditemukan di D1 Staging!`);
  }

  console.log(`   ✓ Ditemukan       : "${article.title}"`);
  console.log(`   ✓ Status saat ini : ${article.status} (Wajib tetap 'draft')`);

  if (article.status !== 'draft') {
    throw new Error(`Invarian keselamatan dilanggar: artikel berstatus ${article.status}, harus 'draft'!`);
  }

  // 2. Build Updated Visual Manifest
  console.log('\n📝 [2/4] Menyusun Visual Manifest dengan Caption & Alt Text Terkoreksi...');
  const manifest = {
    manifest_version: '3.1.1_final_caption_correction',
    article_id: String(ARTICLE_ID),
    article_slug: SLUG,
    featured: {
      src: COVER_WEBP_URL,
      alt: COVER_ALT,
      caption: COVER_CAPTION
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
        visual_purpose: 'Menampilkan detail filter jaring cooker hood stainless steel di bawah kabinet kayu.',
        caption: SHOT2_CAPTION,
        alt_text: SHOT2_ALT,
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
  const tempSqlPath = path.resolve(tempSqlDir, 'temp_update_captions.sql');
  const coverAltEscaped = COVER_ALT.replace(/'/g, "''");

  const sqlStatements = [
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${manifestJsonStr}');`,
    `INSERT OR REPLACE INTO settings (key, value) VALUES ('visual_manifest:slug:${SLUG}', '${manifestJsonStr}');`,
    `UPDATE articles SET featured_image = '${COVER_WEBP_URL}', image_alt = '${coverAltEscaped}' WHERE id = ${ARTICLE_ID} AND status = 'draft';`
  ].join('\n');

  fs.writeFileSync(tempSqlPath, sqlStatements, 'utf8');

  try {
    const cmdExecute = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file "${tempSqlPath}"`;
    execSync(cmdExecute, { stdio: 'inherit' });
    console.log('   ✓ D1 Staging manifest berhasil diperbarui.');
  } finally {
    if (fs.existsSync(tempSqlPath)) {
      fs.unlinkSync(tempSqlPath);
    }
  }

  // 4. Update Provenance Records
  const provPath = path.resolve('public/experimental-media/kling-omni-series-provenance.json');
  if (fs.existsSync(provPath)) {
    const prov = JSON.parse(fs.readFileSync(provPath, 'utf8'));
    if (prov.cover_anchor) {
      prov.cover_anchor.caption = COVER_CAPTION;
      prov.cover_anchor.alt_text = COVER_ALT;
    }
    const shot2 = prov.frames?.find((f) => f.shot_number === 2);
    if (shot2) {
      shot2.alt_text = SHOT2_ALT;
      shot2.caption = SHOT2_CAPTION;
    }
    fs.writeFileSync(provPath, JSON.stringify(prov, null, 2), 'utf8');
    console.log('   ✓ Provenance record lokal diperbarui.');
  }

  // 5. Verify Invariants & Reader Preview Resolution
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

  const html = await renderArticleMarkdownSafely(article.content_md);
  const resolved = resolveVisualPlacements(html, manifest, { allowUnapprovedInPreview: true });

  console.log(`   ✓ HTML Resolution Valid : ${resolved.isValid ? 'YES' : 'NO'}`);
  console.log(`   ✓ Shot 2 Placed         : ${resolved.html.includes(SHOT2_WEBP_URL) ? 'YES' : 'NO'}`);
  console.log(`   ✓ New Shot 2 Alt Placed : ${resolved.html.includes(SHOT2_ALT) ? 'YES' : 'NO'}`);
  console.log(`   ✓ New Shot 2 Cap Placed : ${resolved.html.includes(SHOT2_CAPTION) ? 'YES' : 'NO'}`);

  if (!resolved.isValid || !resolved.html.includes(SHOT2_ALT) || !resolved.html.includes(SHOT2_CAPTION)) {
    throw new Error('Resolusi penempatan visual gagal memuat caption/alt baru!');
  }

  console.log('\n================================================================');
  console.log('🎉 METADATA CAPTION & ALT TEXT BERHASIL DIPERBARUI LENGKAP!');
  console.log('================================================================\n');
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
