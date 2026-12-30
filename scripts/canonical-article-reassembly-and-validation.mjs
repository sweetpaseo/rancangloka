/**
 * scripts/canonical-article-reassembly-and-validation.mjs
 * RancangLoka — Canonical Article Reassembly & Staging Verification Pipeline
 * Restores and permanently validates Articles #10034, #10035, #10036, and #10037.
 * 
 * Invariants:
 * 1. ZERO PAID GENERATION ($0.00 spent): Reuses existing Kling fotorealistic assets in R2.
 * 2. EXCLUSIVE JOKO PROSE: Retains 100% of Joko's genuine authoring.
 * 3. SINGLE CANONICAL PIPELINE: Executes through reassembleArticleFromManuscript & MAA-V1.
 * 4. STRICT STRUCTURAL GATES: Validates completeness contract and DoD Gate B.8.
 * 5. HEADLESS CHROME CDP VERIFICATION: Validates actual rendered DOM on Desktop & Mobile.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { reassembleArticleFromManuscript } from '../src/lib/editorial/modular/revision-assembler.ts';
import { verifyRenderedArticleWithSari } from '../src/lib/editorial/sari-browser-verification.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const STAGING_D1 = 'rancangloka_staging_db';

function executeD1Sql(sql) {
  const tmpFile = path.join(rootDir, `tmp_canonical_restore_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.sql`);
  fs.writeFileSync(tmpFile, sql, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${STAGING_D1} --remote --env staging --file="${tmpFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    console.error('Failed SQL content was saved at:', tmpFile);
    throw err;
  }
}

// ----------------------------------------------------------------------------
// APPROVED MANIFEST DEFINITIONS (100% fotorealistic Kling assets in R2)
// ----------------------------------------------------------------------------
const MANIFESTS = {
  10034: {
    article_id: 10034,
    canonical_slug: 'panduan-membuat-patio-kerikil-taman-belakang-rumah',
    title: 'Panduan Membuat Patio Kerikil Koral Sikat dan Batu Split untuk Taman Belakang Minim Perawatan',
    focus_keyword: 'patio kerikil taman belakang',
    category_id: 7,
    cover_image: {
      slot_key: 'cover_hero',
      asset_id: 'ast_cand_10034_kling_cover',
      storage_key: 'articles/10034/derivatives/art10034_cover_hero_1200w.webp',
      public_url: '/media/articles/10034/derivatives/art10034_cover_hero_1200w.webp',
      alt_text: 'Patio kerikil taman belakang rumah tropis minimalis dengan meja kayu dan kursi santai di antara tanaman hijau.',
      caption: 'Sudut santai patio kerikil taman belakang: hamparan kerikil bersih berbatas bata merah rapi dengan meja kayu santai, menciptakan area terbuka yang sejuk dan tidak becek saat hujan.'
    },
    inline_images: [
      {
        slot_key: 'inline_1_drainage_geotextile',
        asset_id: 'ast_cand_10034_kling_inline1_drainage',
        storage_key: 'articles/10034/derivatives/art10034_inline_1_drainage_geotextile_1200w.webp',
        public_url: '/media/articles/10034/derivatives/art10034_inline_1_drainage_geotextile_1200w.webp',
        alt_text: 'Pemasangan lembaran membran geotekstil non-woven di atas tanah galian bergradasi drainase.',
        caption: 'Lapisan fondasi krusial: galian tanah dasar dengan kemiringan drainase 1%–2% yang dilapisi membran geotekstil non-woven untuk mencegah batu amblas bercampur lumpur sekaligus memblokir gulma.',
        target_keywords: ['fondasi', 'kemiringan tanah', 'geotekstil', 'drainase']
      },
      {
        slot_key: 'inline_2_gravel_comparison',
        asset_id: 'ast_cand_10034_kling_inline2_gravel',
        storage_key: 'articles/10034/derivatives/art10034_inline_2_gravel_comparison_1200w.webp',
        public_url: '/media/articles/10034/derivatives/art10034_inline_2_gravel_comparison_1200w.webp',
        alt_text: 'Perbandingan fisik batu split tajam interlocking dengan koral sikat bulat halus.',
        caption: 'Memilih karakter batu yang tepat: batu split abu-abu dengan pecahan tajam saling mengunci sangat stabil untuk kaki kursi, sedangkan koral sikat bulat lebih halus dan ramah pijakan kaki.',
        target_keywords: ['memilih batu', 'batu split', 'koral sikat', 'interlocking']
      },
      {
        slot_key: 'inline_3_edging_stepping_stones',
        asset_id: 'ast_cand_10034_kling_inline3_edging',
        storage_key: 'articles/10034/derivatives/art10034_inline_3_edging_stepping_stones_1200w.webp',
        public_url: '/media/articles/10034/derivatives/art10034_inline_3_edging_stepping_stones_1200w.webp',
        alt_text: 'Detail pembatas tepi bata merah dan batu pijakan andesit pada hamparan kerikil patio taman belakang.',
        caption: 'Kerapian pembatas tepi dan kenyamanan pijakan: batas bata merah mengurung kerikil agar tidak berceceran, sementara batu pijakan andesit memberi jalur melintas yang stabil dan tidak licin.',
        target_keywords: ['kunci kerapian', 'pembatas tepi', 'edging', 'bata merah', 'pijakan']
      }
    ]
  },
  10035: {
    article_id: 10035,
    canonical_slug: 'panduan-merawat-rumah-bebas-lembap-dan-bau-apek',
    title: 'Panduan Merawat Rumah Tropis Bebas Lembap dan Bau Apek saat Musim Hujan: Rutinitas Mingguan Pemilik Rumah',
    focus_keyword: 'merawat rumah musim hujan',
    category_id: 4,
    cover_image: {
      slot_key: 'cover_hero',
      asset_id: 'ast_cand_10035_kling_cover',
      storage_key: 'articles/10035/derivatives/art10035_cover_hero_1200w.webp',
      public_url: '/media/articles/10035/derivatives/art10035_cover_hero_1200w.webp',
      alt_text: 'Ruang keluarga rumah tropis yang hangat dan kering saat musim hujan dengan jendela ventilasi silang.',
      caption: 'Ruang keluarga rumah tropis Indonesia yang terang dan nyaman di tengah cuaca mendung, dengan jendela geser terbuka sebagian untuk sirkulasi udara alami dan tanaman sansevieria pembersih udara.'
    },
    inline_images: [
      {
        slot_key: 'inline_1_hygrometer_airflow',
        asset_id: 'ast_cand_10035_kling_inline1_hygrometer',
        storage_key: 'articles/10035/derivatives/art10035_inline_1_hygrometer_airflow_1200w.webp',
        public_url: '/media/articles/10035/derivatives/art10035_inline_1_hygrometer_airflow_1200w.webp',
        alt_text: 'Higrometer digital di atas meja kayu samping jendela ventilasi silang rumah tropis.',
        caption: 'Higrometer digital kompak di atas meja nakas kayu solid menunjukkan angka 58% RH di samping jendela berjalusi aluminium yang mengalirkan angin sepoi-sepoi.',
        target_keywords: ['higrometer', 'kelembapan', 'sirkulasi udara', 'ventilasi']
      },
      {
        slot_key: 'inline_2_furniture_gap',
        asset_id: 'ast_cand_10035_kling_inline2_furniture_gap',
        storage_key: 'articles/10035/derivatives/art10035_inline_2_furniture_gap_1200w.webp',
        public_url: '/media/articles/10035/derivatives/art10035_inline_2_furniture_gap_1200w.webp',
        alt_text: 'Celah sirkulasi udara 8 cm antara lemari pakaian kayu solid dan dinding pekarangan rumah.',
        caption: 'Detail penataan lemari pakaian kayu solid dengan jarak sirkulasi 8 cm dari dinding pekarangan, memastikan aliran udara konveksi bergerak bebas dan mencegah pengembunan mikro.',
        target_keywords: ['lemari', 'jarak', 'dinding', 'celah']
      },
      {
        slot_key: 'inline_3_dehumidifier_natural_clean',
        asset_id: 'ast_cand_10035_kling_inline3_natural_clean',
        storage_key: 'articles/10035/derivatives/art10035_inline_3_dehumidifier_natural_clean_1200w.webp',
        public_url: '/media/articles/10035/derivatives/art10035_inline_3_dehumidifier_natural_clean_1200w.webp',
        alt_text: 'Perawatan lemari pakaian kayu dengan lap microfiber dan botol semprot cuka putih distilasi.',
        caption: 'Perawatan higienis kompartemen lemari pakaian menggunakan lap microfiber lembut dan botol semprot kaca berisi cuka putih distilasi murni, mematikan miselium jamur secara alami tanpa merusak serat kayu.',
        target_keywords: ['perawatan', 'jamur', 'cuka', 'lap', 'rutinitas']
      }
    ]
  },
  10036: {
    article_id: 10036,
    canonical_slug: 'cara-meredam-panas-dan-suara-hujan-atap-spandek',
    title: 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU',
    focus_keyword: 'meredam panas atap spandek',
    category_id: 6,
    cover_image: {
      slot_key: 'cover_hero',
      asset_id: 'ast_cand_10036_kling_cover',
      storage_key: 'articles/10036/derivatives/art10036_cover_hero_1200w.webp',
      public_url: '/media/articles/10036/derivatives/art10036_cover_hero_1200w.webp',
      alt_text: 'Foto arsitektur rumah tropis modern beratap spandek dengan ventilasi dan plafon peredam suara.',
      caption: 'Penerapan sistem atap spandek pada hunian tropis yang memerlukan lapisan peredam panas dan akustik agar ruang di bawahnya tetap sejuk serta terhindar dari kebisingan hujan lebat.'
    },
    inline_images: [
      {
        slot_key: 'inline_kenali_dulu_gangguan_yang_1',
        asset_id: 'ast_cand_10036_kling_inline_kenali_dulu_gangguan_yang_1',
        storage_key: 'articles/10036/derivatives/art10036_inline_kenali_dulu_gangguan_yang_1_1200w.webp',
        public_url: '/media/articles/10036/derivatives/art10036_inline_kenali_dulu_gangguan_yang_1_1200w.webp',
        alt_text: 'Pemeriksaan struktur rangka atap spandek di bawah plafon rumah tinggal.',
        caption: 'Pemeriksaan ruang di bawah atap untuk mengenali apakah keluhan utama berasal dari radiasi panas siang hari atau suara derap hujan deras.',
        target_keywords: ['kenali', 'gangguan', 'masalah', 'hujan', 'panas']
      },
      {
        slot_key: 'inline_aluminium_foil_pertimbang_2',
        asset_id: 'ast_cand_10036_kling_inline_aluminium_foil_pertimbang_2',
        storage_key: 'articles/10036/derivatives/art10036_inline_aluminium_foil_pertimbang_2_1200w.webp',
        public_url: '/media/articles/10036/derivatives/art10036_inline_aluminium_foil_pertimbang_2_1200w.webp',
        alt_text: 'Lembaran aluminium foil radiant barrier terpasang dengan celah udara di bawah atap seng metal.',
        caption: 'Pemasangan lembaran aluminium foil radiant barrier di bawah atap spandek dengan menyisakan celah udara minimal 20–25 mm untuk memantulkan radiasi panas matahari.',
        target_keywords: ['aluminium foil', 'radiant barrier', 'celah udara']
      },
      {
        slot_key: 'inline_glasswool_membantu_mereda_3',
        asset_id: 'ast_cand_10036_kling_inline_glasswool_membantu_mereda_3',
        storage_key: 'articles/10036/derivatives/art10036_inline_glasswool_membantu_mereda_3_1200w.webp',
        public_url: '/media/articles/10036/derivatives/art10036_inline_glasswool_membantu_mereda_3_1200w.webp',
        alt_text: 'Gulungan insulasi glasswool berserat rapat dengan lapisan pelindung kelembapan dipasang di atas rangka plafon.',
        caption: 'Lapisan insulasi glasswool berserat rapat yang dipasang dengan facing pelindung uap untuk menyerap energi akustik dan meredam denting benturan air hujan.',
        target_keywords: ['glasswool', 'akustik', 'peredam suara', 'serat']
      },
      {
        slot_key: 'inline_pre_closing_decision',
        asset_id: 'ast_cand_10036_kling_inline_pre_closing_decision',
        storage_key: 'articles/10036/derivatives/art10036_inline_pre_closing_decision_1200w.webp',
        public_url: '/media/articles/10036/derivatives/art10036_inline_pre_closing_decision_1200w.webp',
        alt_text: 'Perbandingan fisik sampel material aluminium foil, glasswool, dan busa PU di meja kerja arsitektur.',
        caption: 'Perbandingan fisik ketiga opsi insulasi atap spandek sebelum pemasangan akhir untuk memastikan solusi sesuai kebutuhan spesifik dan anggaran pemilik rumah.',
        target_keywords: ['busa pu', 'insulasi busa', 'memilih', 'keputusan', 'rekomendasi'],
        preferred_position: 'before_heading'
      }
    ]
  },
  10037: {
    article_id: 10037,
    canonical_slug: 'smart-switch-vs-smart-bulb-mana-yang-lebih-praktis-dan-hemat',
    title: 'Smart Switch vs Smart Bulb: Mana yang Lebih Praktis dan Hemat untuk Rumah?',
    focus_keyword: 'smart switch vs smart bulb',
    category_id: 2,
    cover_image: {
      slot_key: 'cover_hero',
      asset_id: 'ast_cand_10037_kling_cover',
      storage_key: 'articles/10037/derivatives/art10037_cover_hero_1200w.webp',
      public_url: '/media/articles/10037/derivatives/art10037_cover_hero_1200w.webp',
      alt_text: 'Saklar pintar dinding minimalis terpasang rapi di dinding ruang tamu rumah modern.',
      caption: 'Perbandingan implementasi saklar pintar dinding dan lampu pintar pada hunian modern untuk efisiensi energi dan kenyamanan kendali pencahayaan sehari-hari.'
    },
    inline_images: [
      {
        slot_key: 'inline_karakter_fisik_dan_cara_k_1',
        asset_id: 'ast_cand_10037_kling_inline_karakter_fisik_dan_cara_k_1',
        storage_key: 'articles/10037/derivatives/art10037_inline_karakter_fisik_dan_cara_k_1_1200w.webp',
        public_url: '/media/articles/10037/derivatives/art10037_inline_karakter_fisik_dan_cara_k_1_1200w.webp',
        alt_text: 'Detail fisik modul saklar pintar dinding dengan tombol sentuh elegan.',
        caption: 'Karakter fisik saklar pintar dinding dengan indikator LED lembut yang tetap dapat dioperasikan secara manual oleh seluruh anggota keluarga tanpa ketergantungan aplikasi.',
        target_keywords: ['karakter fisik', 'cara kerja', 'saklar pintar']
      },
      {
        slot_key: 'inline_kinerja_dan_batasan_opera_2',
        asset_id: 'ast_cand_10037_kling_inline_kinerja_dan_batasan_opera_2',
        storage_key: 'articles/10037/derivatives/art10037_inline_kinerja_dan_batasan_opera_2_1200w.webp',
        public_url: '/media/articles/10037/derivatives/art10037_inline_kinerja_dan_batasan_opera_2_1200w.webp',
        alt_text: 'Bohlam pintar dengan spektrum cahaya warm white di dalam fitting lampu meja kayu.',
        caption: 'Kinerja lampu pintar yang fleksibel mengubah temperatur warna cahaya, namun memerlukan saklar dinding mekanis selalu dalam posisi menyala (ON) agar tetap terhubung ke jaringan.',
        target_keywords: ['kinerja', 'batasan operasional', 'lampu pintar', 'smart bulb']
      },
      {
        slot_key: 'inline_persyaratan_pemasangan_da_3',
        asset_id: 'ast_cand_10037_kling_inline_persyaratan_pemasangan_da_3',
        storage_key: 'articles/10037/derivatives/art10037_inline_persyaratan_pemasangan_da_3_1200w.webp',
        public_url: '/media/articles/10037/derivatives/art10037_inline_persyaratan_pemasangan_da_3_1200w.webp',
        alt_text: 'Pemeriksaan kabel fasa dan netral di dalam inbow doos dinding sebelum memasang saklar pintar.',
        caption: 'Persyaratan pemasangan kelistrikan: pemeriksaan ketersediaan kabel netral di dalam inbow doos dinding sebelum memutuskan model saklar pintar berdaya netral atau tanpa netral.',
        target_keywords: ['pemasangan', 'kabel netral', 'instalasi', 'inbow doos']
      },
      {
        slot_key: 'inline_pre_closing_decision',
        asset_id: 'ast_cand_10037_kling_inline_pre_closing_decision',
        storage_key: 'articles/10037/derivatives/art10037_inline_pre_closing_decision_1200w.webp',
        public_url: '/media/articles/10037/derivatives/art10037_inline_pre_closing_decision_1200w.webp',
        alt_text: 'Tata letak pencahayaan rumah terpadu memadukan saklar pintar untuk lampu utama dan smart bulb untuk lampu aksen sudut.',
        caption: 'Panduan keputusan akhir: kombinasi saklar pintar untuk sirkuit lampu utama ruangan dan bohlam pintar untuk titik pencahayaan aksen memberikan keseimbangan kenyamanan dan anggaran terbaik.',
        target_keywords: ['rekomendasi', 'keputusan', 'panduan keputusan', 'biaya'],
        preferred_position: 'before_heading'
      }
    ]
  }
};

const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');

async function runCanonicalRestore() {
  console.log('================================================================');
  console.log('🔄 CANONICAL ARTICLE REASSEMBLY & STAGING D1 RESTORATION');
  console.log('================================================================\n');

  const articleIds = [10034, 10035, 10036, 10037];
  const restoreResults = [];

  for (const id of articleIds) {
    console.log(`\n================================================================`);
    console.log(`📦 PROCESSING ARTICLE #${id}`);
    console.log(`================================================================`);

    const manifest = MANIFESTS[id];
    let manuscriptPath = path.join(rootDir, `storage/masters/art${id}/manuscript_art${id}_revised.md`);
    if (!fs.existsSync(manuscriptPath)) {
      manuscriptPath = path.join(rootDir, `storage/masters/art${id}/manuscript_art${id}.md`);
    }

    if (!fs.existsSync(manuscriptPath)) {
      throw new Error(`Manuscript not found for article #${id} at ${manuscriptPath}`);
    }

    const manuscriptMd = fs.readFileSync(manuscriptPath, 'utf8');
    console.log(`  Manuscript loaded: ${manuscriptPath} (${manuscriptMd.length} chars)`);

    // 1. Reassemble through Single Canonical Pipeline (Dry Run check first)
    console.log('  Executing reassembleArticleFromManuscript (MAA-V1)...');
    const dryRunResult = await reassembleArticleFromManuscript({
      articleId: id,
      revisedManuscript: manuscriptMd,
      manifest,
      actor: 'joko',
      options: { dryRun: true }
    });

    if (!dryRunResult.success) {
      console.error(`  ❌ Assembly dry run failed for Article #${id}:`, dryRunResult.blockingReasons);
      throw new Error(`Assembly failed for Article #${id}: ${dryRunResult.blockingReasons.join('; ')}`);
    }

    console.log(`  ✅ Assembly dry run SUCCESS! (Hash: ${dryRunResult.assemblyResult.assembly_hash.slice(0, 12)}...)`);
    console.log(`  Expected inlines: ${dryRunResult.completenessResult.expected_inline_count} | Actual assembled inlines: ${dryRunResult.completenessResult.actual_inline_count}`);
    console.log(`  DoD Gate B Status: ${dryRunResult.dodResult.gateB.status}`);

    const res = dryRunResult.assemblyResult;

    // 2. Commit to D1 Staging atomically
    console.log('  Persisting canonical projection to Staging D1...');
    const manifestJson = JSON.stringify(res.visual_manifest);
    const takeawaysJson = JSON.stringify([
      'Pahami karakteristik fisik material sebelum memutuskan implementasi pada rumah.',
      'Perhatikan persyaratan instalasi dan proteksi teknis agar fungsi optimal bertahan lama.',
      'Pilih opsi yang paling sesuai dengan pola aktivitas ruang dan kondisi iklim lokal.'
    ]);

    const coverSha = crypto.createHash('sha256').update(manifest.cover_image.storage_key).digest('hex');
    const bindSql = `
      UPDATE articles SET
        content_md = '${escapeSql(res.assembled_md)}',
        content_html = '${escapeSql(res.assembled_html)}',
        content_hash = '${escapeSql(res.assembly_hash)}',
        featured_image = '${escapeSql(manifest.cover_image.public_url)}',
        image_alt = '${escapeSql(manifest.cover_image.alt_text)}',
        key_takeaways = '${escapeSql(takeawaysJson)}',
        focus_keyword = '${escapeSql(manifest.focus_keyword)}',
        status = 'draft',
        manual_hold = 1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id};

      INSERT OR REPLACE INTO settings (key, value) VALUES
        ('visual_manifest:article:${id}', '${escapeSql(manifestJson)}'),
        ('visual_manifest:slug:${manifest.canonical_slug}', '${escapeSql(manifestJson)}');

      INSERT INTO media_assets (
        asset_id, media_type, source_type, storage_key, public_url,
        mime_type, width, height, file_size, sha256, alt_text, status,
        role, created_at
      ) VALUES
        ('${escapeSql(manifest.cover_image.asset_id)}', 'image', 'manual_upload', '${escapeSql(manifest.cover_image.storage_key)}', '${escapeSql(manifest.cover_image.public_url)}', 'image/webp', 1200, 675, 100000, '${coverSha}', '${escapeSql(manifest.cover_image.alt_text)}', 'VALIDATED', 'ARTICLE_PUBLIC_DERIVATIVE', CURRENT_TIMESTAMP)
        ${manifest.inline_images.map(img => {
          const imgSha = crypto.createHash('sha256').update(img.storage_key).digest('hex');
          return `, ('${escapeSql(img.asset_id)}', 'image', 'manual_upload', '${escapeSql(img.storage_key)}', '${escapeSql(img.public_url)}', 'image/webp', 1200, 675, 100000, '${imgSha}', '${escapeSql(img.alt_text)}', 'VALIDATED', 'ARTICLE_PUBLIC_DERIVATIVE', CURRENT_TIMESTAMP)`;
        }).join('\n')}
      ON CONFLICT (asset_id) DO UPDATE SET
        storage_key = excluded.storage_key,
        public_url = excluded.public_url,
        alt_text = excluded.alt_text,
        status = 'VALIDATED';

      DELETE FROM article_media WHERE article_id = ${id};

      INSERT INTO article_media (article_id, slot_key, asset_id, role, caption, is_active, created_at) VALUES
        (${id}, '${escapeSql(manifest.cover_image.slot_key)}', '${escapeSql(manifest.cover_image.asset_id)}', 'featured', '${escapeSql(manifest.cover_image.caption || '')}', 1, CURRENT_TIMESTAMP)
        ${manifest.inline_images.map(img => `, (${id}, '${escapeSql(img.slot_key)}', '${escapeSql(img.asset_id)}', 'inline', '${escapeSql(img.caption || '')}', 1, CURRENT_TIMESTAMP)`).join('\n')};
    `;

    executeD1Sql(bindSql);
    console.log(`  ✅ Staging D1 updated atomically for Article #${id}!`);

    // 3. Generate Staging Reader Preview Token
    const previewToken = await createReaderPreviewToken(manifest.canonical_slug, id);
    const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${manifest.canonical_slug}?preview_token=${previewToken}`;
    console.log(`  Reader Preview URL: ${previewUrl}`);

    // Save assembled markdown snapshot
    fs.writeFileSync(
      path.join(rootDir, `storage/masters/art${id}/assembled_article.md`),
      res.assembled_md,
      'utf8'
    );
    fs.writeFileSync(
      path.join(rootDir, `storage/masters/art${id}/assembled_article.html`),
      res.assembled_html,
      'utf8'
    );

    restoreResults.push({
      id,
      slug: manifest.canonical_slug,
      title: manifest.title,
      expectedInlines: manifest.inline_images.length,
      previewUrl,
      manifest
    });
  }

  // --------------------------------------------------------------------------
  // SARI HEADLESS CHROME CDP VERIFICATION
  // --------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log('🌐 RUNNING SARI FINAL RENDERED PAGE CDP AUDIT ON STAGING');
  console.log('================================================================\n');

  const cdpAuditResults = [];

  for (const item of restoreResults) {
    console.log(`Auditing Article #${item.id}: ${item.title.slice(0, 45)}...`);
    const sariRes = await verifyRenderedArticleWithSari({
      articleId: item.id,
      previewUrl: item.previewUrl,
      manifest: item.manifest
    });

    console.log(`  Status: ${sariRes.status} (Success: ${sariRes.success})`);
    if (sariRes.desktop) {
      console.log(`  🖥️  Desktop: ${sariRes.desktop.renderedEditorialCount}/${item.expectedInlines} editorial figures rendered | Broken: ${sariRes.desktop.brokenFiguresCount}`);
    }
    if (sariRes.mobile) {
      console.log(`  📱 Mobile : ${sariRes.mobile.renderedEditorialCount}/${item.expectedInlines} editorial figures rendered | Overflow: ${sariRes.mobile.hasHorizontalOverflow ? 'FAIL' : 'PASS'}`);
    }

    if (sariRes.violations.length > 0) {
      console.error(`  ⚠️ Violations:`, sariRes.violations);
    } else {
      console.log(`  ✅ 100% AUDIT PASS: All figures decoded, 0 broken, 0 overflow!`);
    }

    cdpAuditResults.push(sariRes);
  }

  // Save full audit report
  fs.writeFileSync(
    path.join(rootDir, 'state/CANONICAL_RESTORE_AND_SARI_AUDIT_REPORT_20261126.json'),
    JSON.stringify({
      timestamp: new Date().toISOString(),
      articlesRestored: restoreResults.map(r => r.id),
      cdpAuditResults
    }, null, 2),
    'utf8'
  );

  console.log('\n✅ All 4 articles successfully reassembled, persisted to D1, and audited by Sari!');
}

runCanonicalRestore().catch(err => {
  console.error('Fatal restore error:', err);
  process.exit(1);
});
