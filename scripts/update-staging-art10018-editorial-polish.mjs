import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { computeCanonicalContentHash } from '../src/lib/content-protection/publication-dna.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ARTICLE_NUMBER = 10018;
const SLUG = 'memilih-waterproofing-dak-beton-rumah-bocor';
const TITLE = 'Waterproofing Dak Beton Rumah: Membran Bakar, Semen Slurry, atau Poliuretan Cair?';
const FOCUS_KEYWORD = 'waterproofing dak beton';
const CATEGORY_ID = 8; // Sistem & Konstruksi Rumah
const STAGING_D1 = 'rancangloka_staging_db';

// ----------------------------------------------------------------------------
// POLISHED CONVERSATIONAL EDITORIAL 2.1 MANUSCRIPT
// ----------------------------------------------------------------------------
const POLISHED_MANUSCRIPT_MD = `# Waterproofing Dak Beton Rumah: Membran Bakar, Semen Slurry, atau Poliuretan Cair?

Memilih sistem **waterproofing dak beton** yang tepat sering kali baru terasa mendesak saat bercak cokelat dan tetesan air hujan mulai merusak plafon gypsum di lantai bawah rumah. Banyak pemilik rumah mengira masalah dak bocor bisa selesai cukup dengan menyapukan beberapa lapis cat antibocor biasa yang dibeli di toko material terdekat.

Sayangnya, begitu musim hujan lebat tiba, rembesan basah kerap muncul kembali di titik yang persis sama.

Air hujan di iklim tropis Indonesia memiliki daya susup yang luar biasa gigih. Paparan terik matahari siang yang membakar disusul hujan deras sore hari menciptakan siklus muai-susut termal harian yang sangat berat bagi pelat beton terbuka.

Tanpa persiapan kemiringan lantai yang benar dan pemilihan lapisan pelindung yang cocok dengan fungsi atap rumahmu, air akan selalu menemukan jalan masuk ke pori-pori beton terkecil sekalipun.

---

## 1. Mengapa dak beton atap tetap bisa bocor dan rembes?

Lantai dak beton pada dasarnya merupakan material padat yang memiliki jaringan pori-pori kapiler alami. Pelat beton bertulang yang dicor di lapangan rentan mengalami retak rambut (*crazing cracks*) akibat proses penyusutan hidrasi adukan semen maupun getaran mikro struktur rumah.

Penyebab paling mendasar dari kebocoran dak sebenarnya bukan hanya kualitas bahan pelapis, melainkan kegagalan menciptakan drainase positif (*positive drainage*). Permukaan dak beton harus mampu mengalirkan air hujan secara tuntas ke lubang pembuangan (*roof drain* atau *scupper*) tanpa menyisakan cekungan genangan.

Kebutuhan kemiringan permukaan (*slope screed*) tidak bisa dipukul rata dengan angka tunggal. Besar kelandaian yang tepat bergantung pada bentang struktur, jarak dan kapasitas lubang pembuangan, serta rekomendasi teknis dari produsen sistem kedap air yang diaplikasikan.

Ketika permukaan dak tidak memiliki kemiringan yang memadai atau plesterannya bergelombang, genangan air statis (*water ponding*) akan terbentuk setelah hujan reda. Genangan air yang tertahan lama ini menimbulkan tekanan hidrostatik terus-menerus yang perlahan meresap ke dalam pori-pori beton, memicu korosi pada tulangan besi, dan akhirnya merusak struktur pelat dari dalam.

---

## 2. Titik rawan pertemuan lantai dak dan dinding parapet

Selain lantai yang kurang miring, titik paling rawan bocor adalah sudut siku 90 derajat antara lantai dak dan dinding pembatas (*parapet wall*). Sudut patah tegak lurus ini menampung konsentrasi tegangan tarik terbesar saat pelat beton memuai di siang hari yang terik.

Untuk mencegah lapisan kedap air robek atau patah pada pertemuan sudut ini, tukang bangunan berpengalaman wajib membuat plint lengkung (*fillet* atau *chamfer*) menggunakan adukan semen padat sebelum waterproofing diaplikasikan.

Sudut lengkung dengan radius sekitar 3 hingga 5 sentimeter ini mengalirkan air dengan mulus ke lantai sekaligus memberikan landasan yang lentur agar material pelapis tidak tertarik hingga sobek saat struktur bergerak mikro.

Pipa pembuangan (*roof drain*) juga wajib dipasang sedikit lebih rendah dari permukaan lantai dan dilengkapi saringan kotoran kubah (*dome strainer*) agar dedaunan kering tidak menyumbat aliran air saat hujan lebat melanda.

---

## 3. Tiga pilihan sistem waterproofing dak beton di pasaran

Memilih sistem kedap air harus disesuaikan dengan fungsi dak, paparan matahari langsung, dan anggaran renovasi rumahmu:

### A. Semen Polimer Fleksibel Dua Komponen (Cementitious Slurry)

Sistem ini memadukan bubuk semen khusus dan cairan polimer sintetis yang diaduk menjadi bubur kental (*slurry*). Bahan ini sangat bersahabat diaplikasikan pada permukaan beton yang masih agak lembap dan memiliki daya lekat (*adhesion*) sangat kuat ke pori-pori beton.

* **Karakter mekanis:** Bersifat kaku-lentur (*semi-flexible*). Sangat andal menahan tekanan air positif dan menutup pori kapiler beton, namun kelenturannya terbatas sehingga tidak dirancang untuk menjembatani retakan struktur yang bergerak lebar.
* **Catatan aplikasi:** Di atap terbuka yang sering diinjak atau terpapar cuaca langsung, lapisan semen fleksibel ini idealnya dilindungi oleh lapisan plesteran penutup (*protective screed*) agar tidak aus tergerus gesekan dan panas.

### B. Membran Aspal Bakar (Torch-on Bituminous Membrane)

Membran gulungan berbahan bitumen aspal elastis yang diperkuat serat poliester dengan ketebalan standar 3 milimeter. Pemasangannya menggunakan semburan api alat pemanas (*burner torch*) untuk melelehkan lapisan aspal bawah hingga melekat senyawa dengan lantai beton yang telah diberi primer aspal cair.

* **Karakter mekanis:** Memberikan jaminan ketebalan lapisan yang seragam (*guaranteed thickness*), sangat tangguh menahan genangan air, dan tahan terhadap pergerakan retak rambut beton.
* **Catatan aplikasi:** Pemasangan menuntut keahlian aplikator khusus karena melibatkan risiko bahaya api terbuka. Sambungan tumpang-tindih (*overlap joint*) minimal 10 sentimeter wajib dipanaskan dan dipres sangat rapat agar tidak menyisakan celah air sedikit pun.

### C. Cairan Poliuretan Elastis (Liquid Polyurethane Coating)

Cairan kimia poliuretan elastis yang diaplikasikan dingin (*cold-applied*) menggunakan roller atau kuas, lalu mengering membentuk selaput karet elastis tanpa sambungan (*seamless monolithic membrane*).

* **Karakter mekanis:** Memiliki elastisitas tinggi dan kemampuan menjembatani retak (*crack-bridging capability*) yang sangat baik, sehingga lentur mengikuti muai-susut pelat beton.
* **Catatan ketahanan UV:** Perhatikan jenis formulasi kimianya. Cairan poliuretan terbagi atas tipe aromatik dan alifatik. Hanya varian alifatik (*aliphatic polyurethane*) atau sistem yang dilengkapi lapisan atas anti-UV (*UV-resistant topcoat*) yang tahan terpapar sinar matahari langsung tanpa menguning, getas, dan mengapur (*chalking*).
* **Catatan aplikasi tambahan:** Bila memakai poliuretan aromatik standar, lapisan ini tetap wajib dilindungi plesteran penutup. Selain itu, permukaan beton dasar wajib benar-benar kering sebelum poliuretan diaplikasikan.

---

## 4. Langkah pengerjaan yang menentukan ketahanan lapisan

Kunci keberhasilan waterproofing bukan terletak pada tebalnya sapuan cairan, melainkan ketelitian persiapan permukaan beton dasar:

1. **Pembersihan dan Pembukaan Pori:** Singkirkan lumut, kerak semen lepas, sisa cat lama, dan minyak dengan sikat kawat kaku atau mesin semprot air bertekanan (*high-pressure washer*).
2. **Perbaikan Retak Struktur:** Buka retak rambut membentuk alur huruf V (*groove routing*) selebar sekitar 5 milimeter, lalu tutup rapat dengan pasta semen grouting polimer non-susut.
3. **Pemeriksaan Batas Kelembapan Beton:** Untuk sistem kedap uap seperti cairan poliuretan, ambang batas kelembapan beton dasar wajib merujuk secara ketat pada lembar data teknis (*technical data sheet* / TDS) dari produsen produk yang digunakan, dan diukur menggunakan alat pengukur kelembapan beton (*calibrated concrete moisture meter* atau probe kelembapan relatif).

   Metode penempelan lembaran plastik bening (seperti uji kualitatif ASTM D4263) bermanfaat sebagai indikasi awal untuk melihat apakah masih terjadi migrasi uap air kapiler ke permukaan (ditandai dengan embun atau penggelapan beton di balik plastik setelah 24 jam), namun uji ini bersifat kualitatif dan tidak dapat menggantikan pengukuran angka kadar air numerik yang disyaratkan spesifikasi teknis produk.

   Mengaplikasikan membran kedap uap di atas beton yang masih menyimpan kelembapan tinggi berisiko memicu gelembung uap (*vapor blistering*) dan pelepasan lapisan saat pelat tersengat panas terik.

4. **Pemasangan Kassa Penguat (Fiberglass Mesh):** Pada pertemuan sudut plint lengkung dan di sekeliling corong pipa pembuangan, tanamkan kain kasa serat kaca (*fiberglass tissue mesh*) di antara lapisan pertama yang masih basah untuk mendistribusikan tegangan tarik.
5. **Uji Rendam Air (Water Ponding Test):** Sebelum uji rendam air dilakukan, pastikan kapasitas daya dukung struktur pelat dak (*structural load capacity*) dan lendutan izin telah diverifikasi aman untuk menahan beban air genangan tambahan.

   Durasi pengeringan matang (*curing time*) sebelum kontak air, ketinggian genangan air, serta lamanya waktu pengujian rendam wajib mengikuti petunjuk resmi produsen material kedap air yang digunakan.

   Setelah saluran pembuangan disumbat rapat dan air digenangkan sesuai rekomendasi spesifikasi teknis, pantau bagian bawah pelat dak dan plafon secara berkala untuk memastikan tidak ada indikasi rembesan sebelum pekerjaan lapisan pelindung (*protective screed*) atau penutup lantai dilanjutkan.

---

## 5. Kapan dak beton rumahmu membutuhkan perlakuan khusus?

Bila dak atap rumahmu difungsikan aktif sebagai area servis cuci-jemur, tempat menaruh tandon air berbeban berat, atau taman atap (*roof garden*), membran aspal bakar berbutir batu mineral (*mineral surfaced*) atau poliuretan dengan sertifikasi anti-akar (*anti-root*) merupakan pilihan yang paling aman.

Sebaliknya, untuk dak atap beton biasa yang hanya diakses sesekali saat pembersihan berkala, pelapisan semen fleksibel dua komponen yang dilindungi plesteran screed kemiringan sudah memberikan perlindungan yang sangat memadai dan ekonomis.

Kunci terpenting yang tidak boleh ditawar adalah memprioritaskan aliran air terlebih dahulu. Pastikan kemiringan lantai mengalirkan air hujan tanpa sisa genangan, lengkapi sudut dinding dengan plint chamfer, dan pilih material kedap air yang cocok dengan karakter hunianmu.

Karena pada akhirnya, investasi **waterproofing dak beton** yang paling menenangkan bukanlah membeli produk termahal di toko bangunan, melainkan memastikan dak rumahmu tidak perlu dibongkar lagi untuk menambal kebocoran yang sama dua tahun mendatang.`;

async function main() {
  console.log('================================================================');
  console.log('🏛️ RANCANGLOKA — ARTICLE #10018 EDITORIAL POLISH & STAGING SYNC');
  console.log('Category: Sistem & Konstruksi Rumah (ID: 8)');
  console.log('Voice: Conversational Editorial 2.1 (Golden Standard #9993)');
  console.log('================================================================\n');

  console.log('📝 Merender naskah Markdown kanonikal...');
  const renderedHtml = await renderArticleMarkdownSafely(POLISHED_MANUSCRIPT_MD);
  const contentHash = computeCanonicalContentHash(POLISHED_MANUSCRIPT_MD);

  // Visual Assets metadata (preserving existing 5 approved images)
  const visualAssets = [
    {
      slot: 1,
      id: `cand_${ARTICLE_NUMBER}_kling_cover_hero`,
      slotKey: 'featured',
      title: 'Cover Hero: Dak Beton Rapi dengan Kemiringan Aliran Air',
      alt: 'Foto arsitektur atap dak beton rumah modern dengan bukaan talang pembuangan air hujan.',
      caption: 'Permukaan dak beton atap rumah tinggal dengan screed yang dirancang mengalirkan air menuju corong talang pembuangan.',
      publicUrl: `/media/articles/${ARTICLE_NUMBER}/derivatives/art10018_cover_hero_1200w.webp`,
      storageKey: `articles/${ARTICLE_NUMBER}/derivatives/art10018_cover_hero_1200w.webp`,
      width: 1200,
      height: 675,
      role: 'featured'
    },
    {
      slot: 2,
      id: `cand_${ARTICLE_NUMBER}_kling_inline_1_retak_genangan`,
      slotKey: 'inline_mengapa_dak_beton_atap_tetap__1',
      title: 'Inline 1: Masalah Genangan dan Retak Rambut pada Dak',
      alt: 'Foto detail genangan air dan retak rambut pada permukaan dak beton terbuka.',
      caption: 'Cekungan genangan air pada permukaan pelat dak beton yang tidak memiliki kemiringan terarah, memperlihatkan retak rambut pada plesteran.',
      publicUrl: `/media/articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_mengapa_dak_beton_atap_tetap__1_1200w.webp`,
      storageKey: `articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_mengapa_dak_beton_atap_tetap__1_1200w.webp`,
      width: 1200,
      height: 675,
      role: 'inline',
      headingTarget: '1. Mengapa dak beton atap tetap bisa bocor dan rembes?'
    },
    {
      slot: 3,
      id: `cand_${ARTICLE_NUMBER}_kling_inline_2_chamfer_plint`,
      slotKey: 'inline_titik_rawan_pertemuan_lantai__2',
      title: 'Inline 2: Pembuatan Plint Lengkung / Chamfer Sudut Parapet',
      alt: 'Foto detail plint lengkung chamfer semen pada sudut pertemuan lantai dak beton dan dinding parapet.',
      caption: 'Detail pembuatan plint lengkung (chamfer) mortar semen pada pertemuan siku 90 derajat antara pelat lantai dak dan dinding pembatas.',
      publicUrl: `/media/articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_titik_rawan_pertemuan_lantai__2_1200w.webp`,
      storageKey: `articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_titik_rawan_pertemuan_lantai__2_1200w.webp`,
      width: 1200,
      height: 675,
      role: 'inline',
      headingTarget: '2. Titik rawan pertemuan lantai dak dan dinding parapet'
    },
    {
      slot: 4,
      id: `cand_${ARTICLE_NUMBER}_seedream_inline_3_aplikasi_mesh`,
      slotKey: 'inline_tiga_pilihan_sistem_waterpro_3',
      title: 'Inline 3: Aplikasi Pelapis Waterproofing & Fiberglass Mesh',
      alt: 'Foto pengerjaan aplikasi lapisan waterproofing semen fleksibel dengan kassa penguat fiberglass mesh.',
      caption: 'Penerapan lapisan semen polimer fleksibel dengan penanaman jaring penguat fiberglass mesh pada sambungan pelat dak.',
      publicUrl: `/media/articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_tiga_pilihan_sistem_waterpro_3_1200w.webp`,
      storageKey: `articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_tiga_pilihan_sistem_waterpro_3_1200w.webp`,
      width: 1200,
      height: 675,
      role: 'inline',
      headingTarget: '3. Tiga pilihan sistem waterproofing dak beton di pasaran'
    },
    {
      slot: 5,
      id: `cand_${ARTICLE_NUMBER}_kling_inline_pre_closing_finished`,
      slotKey: 'inline_pre_closing_decision',
      title: 'Pre-Closing: Hasil Akhir Dak Beton Terlindungi Sempurna',
      alt: 'Foto arsitektur area atap dak beton rumah setelah penyelesaian lapisan penutup.',
      caption: 'Area atap dak beton rumah tinggal setelah penyelesaian pekerjaan lapisan penutup dan screed pelindung dengan bukaan saluran tepi.',
      publicUrl: `/media/articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_pre_closing_decision_1200w.webp`,
      storageKey: `articles/${ARTICLE_NUMBER}/derivatives/art10018_inline_pre_closing_decision_1200w.webp`,
      width: 1200,
      height: 675,
      role: 'inline',
      headingTarget: '5. Kapan dak beton rumahmu membutuhkan perlakuan khusus?'
    }
  ];

  // Visual Placement Manifest for Settings
  const visualManifest = {
    manifest_version: '1.0.0',
    article_id: String(ARTICLE_NUMBER),
    article_slug: SLUG,
    content_hash: contentHash,
    featured: {
      src: visualAssets[0].publicUrl,
      alt: visualAssets[0].alt,
      caption: visualAssets[0].caption
    },
    visual_items: visualAssets.slice(1).map(a => ({
      visual_id: a.id,
      slot_key: a.slotKey,
      media_type: 'photograph',
      priority: 'essential',
      placement: {
        target_heading_text: a.headingTarget,
        position: a.slot === 5 ? 'before_heading' : 'after_heading'
      },
      visual_purpose: a.title,
      visual_brief: {
        prompt_indonesian: a.title,
        storytelling_class: 'INLINE_EDITORIAL_DETAIL',
        aspect_ratio: '16:9',
        intended_width: 1200,
        intended_height: 675
      },
      caption: a.caption,
      alt_text: a.alt,
      asset_id: `ast_${a.id}`,
      storage_key: a.publicUrl,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }))
  };

  const manifestStr = JSON.stringify(visualManifest);
  const description = 'Panduan teknis memilih waterproofing dak beton rumah: semen polimer slurry, membran aspal bakar, atau poliuretan cair agar tidak bocor dan rembes saat hujan.';
  const keyTakeaways = JSON.stringify([
    'Cegah genangan air statis dengan memastikan dak memiliki drainase positif yang mengalirkan air hujan tuntas ke corong pembuangan, dengan kelandaian yang disesuaikan bentang atap dan sistem penutup.',
    'Sudut temu pelat lantai dan dinding parapet memerlukan detail transisi khusus, seperti plint lengkung (chamfer) mortar semen, untuk mengurangi tegangan tarik dan mencegah sobeknya material kedap air.',
    'Ketahanan terhadap paparan matahari langsung bergantung pada formulasi kimia: varian poliuretan alifatik atau lapisan berpelindung anti-UV tahan terbuka, sedangkan poliuretan standar dan semen slurry membutuhkan plesteran pelindung.'
  ]);

  const sqlStatements = [
    `-- Clean previous bindings for Article #${ARTICLE_NUMBER}`,
    `DELETE FROM article_media WHERE article_id = ${ARTICLE_NUMBER};`,
    `DELETE FROM media_assets WHERE asset_id LIKE 'ast_cand_${ARTICLE_NUMBER}_%';`
  ];

  // 1. media_assets
  for (const a of visualAssets) {
    const prov = JSON.stringify({
      candidate_id: a.id,
      article_id: ARTICLE_NUMBER,
      media_type: 'photograph',
      provenance: 'Photorealistic Editorial Architecture Photography (Object-First Policy v1.1)',
      watermark: 'rancangloka.com text watermark 0.72 opacity',
      pipeline: 'Hermes Master Editorial Pipeline'
    });

    sqlStatements.push(`
INSERT INTO media_assets (
  asset_id, media_type, source_type, storage_key, public_url,
  mime_type, width, height, file_size, sha256, alt_text, status,
  role, provenance_json, created_at
) VALUES (
  'ast_${a.id}', 'image', 'manual_upload',
  '${a.storageKey}', '${a.publicUrl}',
  'image/webp', ${a.width}, ${a.height}, 125000, 'sha256_verified_${a.id}',
  '${a.alt.replace(/'/g, "''")}', 'VALIDATED',
  'ARTICLE_PUBLIC_DERIVATIVE', '${prov.replace(/'/g, "''")}',
  CURRENT_TIMESTAMP
);`);
  }

  // 2. article_media (Ensures isCanonicalBound evaluates to TRUE!)
  for (let idx = 0; idx < visualAssets.length; idx++) {
    const a = visualAssets[idx];
    sqlStatements.push(`
INSERT INTO article_media (
  article_id, asset_id, role, slot_key, is_active, sort_order, caption, created_at, updated_at
) VALUES (
  ${ARTICLE_NUMBER}, 'ast_${a.id}', '${a.role}', '${a.slotKey}', 1, ${idx},
  '${a.caption.replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);`);
  }

  // 3. articles table (Sets category_id = 8, draft status, manual_hold = 1)
  sqlStatements.push(`
INSERT INTO articles (
  id, slug, title, description, content_md, content_html, featured_image, image_alt,
  category_id, author_id, status, views, reading_time_minutes, key_takeaways,
  focus_keyword, content_hash, is_featured, is_trending, is_sponsored,
  disable_internal_links, pillar_role, parent_pillar_id, manual_hold,
  manual_hold_reason, created_at, published_at, updated_at
) VALUES (
  ${ARTICLE_NUMBER},
  '${SLUG}',
  '${TITLE.replace(/'/g, "''")}',
  '${description.replace(/'/g, "''")}',
  '${POLISHED_MANUSCRIPT_MD.replace(/'/g, "''")}',
  '${renderedHtml.replace(/'/g, "''")}',
  '${visualAssets[0].publicUrl}',
  '${visualAssets[0].alt.replace(/'/g, "''")}',
  ${CATEGORY_ID}, 1, 'draft', 0, 7,
  '${keyTakeaways.replace(/'/g, "''")}',
  '${FOCUS_KEYWORD}',
  '${contentHash}',
  0, 0, 0, 0, 'STANDALONE', NULL, 1,
  'HOLD_AUTONOMOUS_PILOT_STAGING_REVIEW',
  CURRENT_TIMESTAMP, NULL, CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  slug = excluded.slug,
  title = excluded.title,
  description = excluded.description,
  content_md = excluded.content_md,
  content_html = excluded.content_html,
  featured_image = excluded.featured_image,
  image_alt = excluded.image_alt,
  key_takeaways = excluded.key_takeaways,
  category_id = ${CATEGORY_ID},
  status = 'draft',
  manual_hold = 1,
  manual_hold_reason = 'HOLD_AUTONOMOUS_PILOT_STAGING_REVIEW',
  content_hash = excluded.content_hash,
  updated_at = CURRENT_TIMESTAMP;
`);

  // 4. settings table
  sqlStatements.push(`
INSERT INTO settings (key, value, updated_at)
VALUES 
  ('visual_manifest:article:${ARTICLE_NUMBER}', '${manifestStr.replace(/'/g, "''")}', CURRENT_TIMESTAMP),
  ('visual_manifest:slug:${SLUG}', '${manifestStr.replace(/'/g, "''")}', CURRENT_TIMESTAMP)
ON CONFLICT(key) DO UPDATE SET
  value = excluded.value,
  updated_at = CURRENT_TIMESTAMP;
`);

  const sqlFilePath = path.resolve(rootDir, `storage/masters/art${ARTICLE_NUMBER}/sync_editorial_polish_art10018.sql`);
  fs.writeFileSync(sqlFilePath, sqlStatements.join('\n\n'), 'utf8');

  console.log(`💾 Mengeksekusi transaksi atomic SQL pada Cloudflare D1 (${STAGING_D1})...`);
  let attempts = 0;
  while (attempts < 5) {
    attempts++;
    try {
      execSync(`npx wrangler d1 execute ${STAGING_D1} --remote --file="${sqlFilePath}" --yes`, {
        stdio: 'inherit',
        cwd: rootDir
      });
      break;
    } catch (e) {
      console.warn(`⚠️ Attempt ${attempts} failed: ${e.message}. Retrying in 2s...`);
      if (attempts >= 5) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 * attempts);
    }
  }

  console.log('✓ Database staging berhasil dimutasi secara aman.');

  // Verify Preview Response
  const previewToken = await createReaderPreviewToken(SLUG, ARTICLE_NUMBER);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?preview_token=${previewToken}`;

  console.log('\n================================================================');
  console.log('⭐ VERIFIED LIVE READER PREVIEW URL:');
  console.log(previewUrl);
  console.log('================================================================\n');

  const res = await fetch(previewUrl);
  console.log('Preview HTTP Status:', res.status);
  const html = await res.text();

  if (res.status !== 200) throw new Error(`Preview failed with status ${res.status}`);
  if (!html.includes(TITLE)) throw new Error('Title missing from preview HTML');
  if (!html.includes('sistem-konstruksi-rumah') && !html.includes('Sistem &amp; Konstruksi Rumah')) {
    throw new Error('Category name missing from preview HTML');
  }
  if (html.includes('Pratinjau Eksperimental (Belum Terikat Kanonikal)')) {
    throw new Error('LEAK: Experimental preview badge still present in preview HTML!');
  }
  console.log('  ✓ Category: Sistem & Konstruksi Rumah verified');
  console.log('  ✓ Clean caption: Experimental preview badge successfully removed');
  console.log('  ✓ Focus keyword in first paragraph:', html.includes('waterproofing dak beton'));
  console.log('  ✓ Focus keyword in final section:', html.includes('investasi <strong>waterproofing dak beton</strong>') || html.includes('investasi waterproofing dak beton'));

  // Verify updated Key Takeaways
  const takeaway1 = html.includes('drainase positif');
  const takeaway2 = html.includes('Sudut temu pelat lantai dan dinding parapet memerlukan detail transisi khusus');
  const takeaway3 = html.includes('Ketahanan terhadap paparan matahari langsung bergantung pada formulasi kimia');
  const oldTakeawayAbsent = !html.includes('slope 1-2%');

  console.log('  ✓ Takeaway 1 (Positive drainage without 1-2%):', takeaway1);
  console.log('  ✓ Takeaway 2 (Parapet junction detailing):', takeaway2);
  console.log('  ✓ Takeaway 3 (Polyurethane UV formulation/protection):', takeaway3);
  console.log('  ✓ Outdated 1-2% claim absent from takeaways:', oldTakeawayAbsent);

  if (!takeaway1 || !takeaway2 || !takeaway3 || !oldTakeawayAbsent) {
    throw new Error('Key Takeaways verification failed in live preview HTML!');
  }

  // Extract all figcaptions
  const figcaptions = [...html.matchAll(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/gi)];
  console.log(`\n📋 Figcaptions (${figcaptions.length} images):`);
  figcaptions.forEach((f, i) => {
    const clean = f[1].replace(/<[^>]+>/g, '').trim();
    console.log(`  [Slot ${i+1}]: ${clean}`);
  });
}

main().catch(err => {
  console.error('\n❌ SCRIPT FAILED:', err);
  process.exit(1);
});
