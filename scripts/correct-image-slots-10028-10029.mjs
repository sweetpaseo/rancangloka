import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, spawn } from 'node:child_process';
import { assembleModularArticle } from '../src/lib/editorial/modular/assembler.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function correctArticle(articleId) {
  console.log(`\n=======================================================`);
  console.log(`🔧 Correcting Image Slots for Article #${articleId}`);
  console.log(`=======================================================`);

  const masterDir = path.resolve(rootDir, `storage/masters/art${articleId}`);
  const rawJokoPath = path.join(masterDir, 'genuine_joko_raw_output.md');
  const articleMarkdown = fs.readFileSync(rawJokoPath, 'utf8');

  // Parse narrative sections
  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  const parsedSections = [];
  let closingHeading = '';
  let closingParas = [];
  let sectionCounter = 1;

  for (let i = 1; i < rawSections.length; i++) {
    const secBlock = rawSections[i].trim();
    const secLines = secBlock.split('\n');
    const heading = secLines[0].replace(/^##\s+/, '').trim();
    let paras = secLines.slice(1).join('\n')
      .split(/\n\s*\n/)
      .map(p => p.trim())
      .filter(Boolean);

    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) {
      continue;
    }

    if (/^kesimpulan\b|^closing\b/i.test(heading)) {
      closingHeading = heading;
      closingParas = paras;
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');
    parsedSections.push({
      section_id: `sec_${articleId}_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  let components;
  if (articleId === 10028) {
    const evidencePack = JSON.parse(fs.readFileSync(path.join(masterDir, 'evidence_pack.json'), 'utf8'));

    const inlineMediaItems = [
      {
        slot_key: 'inline_1_material_palette',
        section_id: 'sec_10028_02', // Under Formula Warna 60-30-10
        position: 'after_heading',
        asset_id: 'ast_cand_10028_kling_inline1_palette',
        storage_key: 'articles/10028/derivatives/art10028_inline_1_material_palette_1200w.webp',
        public_url: '/media/articles/10028/derivatives/art10028_inline_1_material_palette_1200w.webp',
        alt_text: 'Komposisi material alami desain japandi dengan kayu oak, kain linen krem, dan aksen arang doff.',
        caption: 'Komposisi palet 60-30-10: dominasi dinding krem lembut, kehangatan serat kayu alami dan kain linen, serta aksen hitam arang terukur.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        slot_key: 'inline_2_low_profile_spatial',
        section_id: 'sec_10028_03', // Under Prinsip Ma dan Perabot Rendah
        position: 'after_heading',
        asset_id: 'ast_cand_10028_kling_inline2_spatial',
        storage_key: 'articles/10028/derivatives/art10028_inline_2_low_profile_spatial_1200w.webp',
        public_url: '/media/articles/10028/derivatives/art10028_inline_2_low_profile_spatial_1200w.webp',
        alt_text: 'Ruang tamu minimalis dengan tempat duduk rendah dekat lantai dan koridor sirkulasi lapang.',
        caption: 'Perabot berketinggian rendah memberi ilusi plafon yang lebih tinggi, sementara sirkulasi bebas selebar 80-90 cm menjaga ruangan tetap lega bernapas.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        slot_key: 'inline_3_hidden_storage',
        section_id: 'sec_10028_04', // Under Penyimpanan Tertutup
        position: 'after_heading',
        asset_id: 'ast_cand_10028_kling_inline3_storage',
        storage_key: 'articles/10028/derivatives/art10028_inline_3_hidden_storage_1200w.webp',
        public_url: '/media/articles/10028/derivatives/art10028_inline_3_hidden_storage_1200w.webp',
        alt_text: 'Lemari kabinet tanam dinding minimalis berprofil rata tanpa handle mencolok pada interior japandi.',
        caption: 'Sistem penyimpanan tanam flush tanpa gagang mencolok menyembunyikan barang sehari-hari, menjaga ketenangan visual tetap utuh.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        slot_key: 'inline_4_layered_lighting',
        section_id: 'sec_10028_05', // Under Tata Cahaya dan Adaptasi Tropis
        position: 'after_heading',
        asset_id: 'ast_cand_10028_kling_inline4_lighting',
        storage_key: 'articles/10028/derivatives/art10028_inline_4_layered_lighting_1200w.webp',
        public_url: '/media/articles/10028/derivatives/art10028_inline_4_layered_lighting_1200w.webp',
        alt_text: 'Pencahayaan bertingkat hangat pada ruang keluarga japandi dengan lentera kertas washi dan pendaran lampu tersembunyi.',
        caption: 'Pencahayaan bertingkat warm white (2700K) dari lampu lentera kertas dan pendaran cove ceiling menciptakan atmosfer rumah yang menenangkan setelah seharian beraktivitas.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      }
    ];

    components = {
      identity: {
        article_id: 10028,
        title: 'Panduan Desain Interior Japandi untuk Ruang Minimalis: Harmoni Wabi-Sabi dan Hygge',
        canonical_slug: 'panduan-desain-interior-japandi-ruang-minimalis',
        article_type: 'guide'
      },
      seo: {
        primary_natural_keyword: 'desain interior japandi ruang minimalis',
        supporting_keywords: [
          'konsep japandi minimalis',
          'dekorasi wabi sabi hygge',
          'warna cat japandi',
          'furniture japandi kayu alami',
          'tata ruang rumah sempit'
        ],
        search_intent: 'interior_design_practical_guide',
        description: 'Panduan lengkap menerapkan desain interior japandi untuk ruang minimalis: integrasi wabi-sabi dan hygge, formula warna 60-30-10, furnitur rendah, dan pencahayaan bertingkat.',
        canonical_url: 'https://rancangloka.com/panduan-desain-interior-japandi-ruang-minimalis'
      },
      evidence_pack: evidencePack,
      executive_summary: {
        summary_text: 'Panduan praktis menerapkan desain interior Japandi pada hunian minimalis tropis melalui sintesis Wabi-Sabi dan Hygge, formula warna 60-30-10, pemanfaatan ruang bernapas (Ma), furnitur profil rendah, dan pencahayaan hangat berjenjang.'
      },
      key_takeaways: {
        takeaways: [
          'Japandi menggabungkan kehangatan fungsional Hygge Skandinavia dengan penerimaan ketidaksempurnaan alami Wabi-Sabi Jepang.',
          'Gunakan formula warna proporsional 60-30-10: 60% warna dominan dinding netral hangat, 30% elemen kayu sekunder, dan 10% aksen gelap terukur.',
          'Beri jeda ruang sirkulasi minimum 80–90 cm (prinsip Ma) agar ruangan mungil tidak terasa sesak dan tetap nyaman dilalui.',
          'Pilih perabot berketinggian rendah (low-profile) untuk memberi kesan visual plafon ruangan tampak lebih tinggi.',
          'Gunakan sistem penyimpanan tertutup tanam tanpa gagang mencolok (flush push-to-open) demi menjaga ketenangan visual rumah.',
          'Terapkan pencahayaan bertingkat bersuhu hangat 2700K untuk menciptakan suasana rileks dan ramah di malam hari.'
        ]
      },
      narrative: {
        opening: { paragraphs: openingParas },
        sections: parsedSections,
        closing: {
          heading: closingHeading || 'Kesimpulan: Menata Rumah yang Selaras dengan Kebutuhanmu',
          paragraphs: closingParas.length > 0 ? closingParas : [
            'Saat setiap sudut rumah dirancang dengan jeda dan sentuhan hangat, desain interior japandi ruang minimalis akan menjadi tempat pulang yang paling menenangkan setelah hari yang panjang.'
          ]
        }
      },
      cover_hero: {
        asset_id: 'ast_cand_10028_kling_cover',
        storage_key: 'articles/10028/derivatives/art10028_cover_hero_1200w.webp',
        public_url: '/media/articles/10028/derivatives/art10028_cover_hero_1200w.webp',
        alt_text: 'Interior ruang tamu minimalis bernuansa japandi dengan dinding krem hangat, sofa rendah, perabot kayu oak, dan jendela cahaya alami.',
        caption: 'Harmoni desain Japandi: perpaduan garis bersih fungsional Skandinavia dan material kayu alami Jepang yang menenangkan di ruang keluarga.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      inline_media: { items: inlineMediaItems },
      faq: {
        items: [
          {
            question: 'Apakah konsep Japandi cocok diterapkan pada rumah di iklim tropis lembap Indonesia?',
            answer: 'Sangat cocok. Kuncinya adalah memilih material kayu yang telah melalui proses oven (kiln-dried) dengan lapisan matte polyurethane agar tahan rayap dan jamur, serta memastikan sirkulasi silang tetap lancar.'
          },
          {
            question: 'Bagaimana cara menjaga rumah bergaya Japandi tetap rapi jika memiliki anak kecil?',
            answer: 'Gunakan sistem penyimpanan tertutup di level bawah yang mudah diakses anak untuk mainan mereka, dan pertahankan perabot rendah yang aman dari risiko benturan sudut tajam.'
          },
          {
            question: 'Warna kayu apa yang paling pas untuk perabot bergaya Japandi?',
            answer: 'Kayu bernuansa terang hingga sedang seperti oak, ash, jati belanda finishing natural doff, atau jati muda dengan serat halus.'
          }
        ]
      },
      technical_references: {
        references: [
          {
            standard_name: 'Architectural Human Factors and Ergonomics',
            organization: 'Julius Panero & Martin Zelnik',
            description: 'Standar dimensi sirkulasi bebas minimum interior hunian tinggal.'
          },
          {
            standard_name: 'IES Lighting Handbook',
            organization: 'Illuminating Engineering Society',
            description: 'Panduan temperatur warna (CCT) dan distribusi lux pencahayaan hunian rileks.'
          }
        ]
      },
      metadata: {
        author_id: 1,
        category_id: 1, // Interior & Tata Ruang
        pillar_role: 'STANDALONE',
        reading_time_minutes: 6
      },
      publication_schedule: {
        status: 'draft',
        manual_hold: 1,
        manual_hold_reason: 'STAGING_DRAFT: Ready for Owner Review'
      }
    };
  } else if (articleId === 10029) {
    const evidencePack = JSON.parse(fs.readFileSync(path.join(masterDir, 'evidence_pack.json'), 'utf8'));

    const inlineMediaItems = [
      {
        slot_key: 'inline_1_carcass_assessment',
        section_id: 'sec_10029_01', // Under Jangan terburu-buru bongkar: periksa bodi kabinet
        position: 'after_heading',
        asset_id: 'ast_cand_10029_kling_inline1_carcass',
        storage_key: 'articles/10029/derivatives/art10029_inline_1_carcass_assessment_1200w.webp',
        public_url: '/media/articles/10029/derivatives/art10029_inline_1_carcass_assessment_1200w.webp',
        alt_text: 'Pemeriksaan kondisi struktur bodi kabinet dapur berbahan multiplek menggunakan senter kerja sebelum renovasi.',
        caption: 'Pemeriksaan seksama pada sudut bodi kabinet dan area bawah sink memastikan bahan multiplek masih padat, kering, dan kokoh sebelum diputuskan untuk diperbarui.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        slot_key: 'inline_2_prep_sanding_primer',
        section_id: 'sec_10029_03', // Under Rahasia cat tidak mudah mengelupas: siapkan permukaannya
        position: 'after_heading',
        asset_id: 'ast_cand_10029_kling_inline2_prep',
        storage_key: 'articles/10029/derivatives/art10029_inline_2_prep_sanding_primer_1200w.webp',
        public_url: '/media/articles/10029/derivatives/art10029_inline_2_prep_sanding_primer_1200w.webp',
        alt_text: 'Proses pengamplasan dan aplikasi bonding primer pada daun pintu kabinet dapur di atas meja kerja.',
        caption: 'Kunci cat kabinet anti-mengelupas: pengamplasan bertahap untuk membuka pori dan aplikasi satu lapis bonding primer berkualitas sebelum cat warna utama.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        slot_key: 'inline_3_hardware_softclose',
        section_id: 'sec_10029_04', // Under Upgrade engsel dan rel untuk mengubah rasa pakai
        position: 'after_heading',
        asset_id: 'ast_cand_10029_kling_inline3_hardware',
        storage_key: 'articles/10029/derivatives/art10029_inline_3_hardware_softclose_1200w.webp',
        public_url: '/media/articles/10029/derivatives/art10029_inline_3_hardware_softclose_1200w.webp',
        alt_text: 'Pemasangan engsel sendok hidrolik soft-close stainless steel pada pintu kabinet dapur.',
        caption: 'Penggantian engsel lama dengan engsel hidrolik soft-close 35 mm dan rel laci undermount menghadirkan kenyamanan hening tanpa benturan keras.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        slot_key: 'inline_4_workspace_protection',
        section_id: 'sec_10029_05', // Under Kerjakan dengan rapi: beri kode pintu dan jaga ventilasi
        position: 'after_heading',
        asset_id: 'ast_cand_10029_kling_inline4_execution',
        storage_key: 'articles/10029/derivatives/art10029_inline_4_workspace_protection_1200w.webp',
        public_url: '/media/articles/10029/derivatives/art10029_inline_4_workspace_protection_1200w.webp',
        alt_text: 'Area dapur yang dipersiapkan rapi untuk renovasi kabinet dengan proteksi drop sheet dan penomoran pintu.',
        caption: 'Manajemen eksekusi yang rapi: penomoran pintu kabinet dan perlindungan meja dapur dengan plastik drop sheet menjaga rumah tetap bersih dan teratur.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      }
    ];

    components = {
      identity: {
        article_id: 10029,
        title: 'Cara Renovasi Kabinet Dapur Sendiri Tanpa Bongkar Total: Hemat, Rapi, dan Berkelas',
        canonical_slug: 'cara-renovasi-kabinet-dapur-sendiri-tanpa-bongkar-total',
        article_type: 'guide'
      },
      seo: {
        primary_natural_keyword: 'renovasi kabinet dapur tanpa bongkar',
        supporting_keywords: [
          'refacing kabinet dapur murah',
          'cat kitchen set lama',
          'ganti engsel soft close kabinet',
          'lapis hpl kabinet dapur',
          'perbaiki bodi kitchen set'
        ],
        search_intent: 'diy_and_home_improvement_guide',
        description: 'Panduan lengkap memperbarui kabinet kitchen set sendiri tanpa bongkar total: inspeksi bodi, teknik cat anti-mengelupas, pasang HPL, dan upgrade engsel soft-close.',
        canonical_url: 'https://rancangloka.com/cara-renovasi-kabinet-dapur-sendiri-tanpa-bongkar-total'
      },
      evidence_pack: evidencePack,
      executive_summary: {
        summary_text: 'Panduan praktis memperbarui kabinet dapur tanpa bongkar total melalui inspeksi kelaikan carcass, 3 jalur refacing (cat enamel, laminasi HPL, ganti pintu), upgrade engsel hidrolik soft-close, dan manajemen area kerja.'
      },
      key_takeaways: {
        takeaways: [
          'Sebelum mulai, pastikan bangkai kabinet (carcass) multiplek/blokmin masih kokoh dan tidak lapuk akibat rembesan air di bawah sink.',
          'Ada 3 jalur refacing praktis: pengecatan ulang cat enamel polyurethane, pelapisan lembaran HPL/veneer baru, atau penggantian daun pintu saja.',
          'Kunci cat anti-mengelupas adalah pembersihan minyak (degreasing), pengamplasan bertahap grit 120 lalu 220, dan aplikasi bonding primer adhesi kuat.',
          'Upgrade engsel sendok biasa ke engsel sendok hidrolik soft-close 35 mm dan rel laci undermount untuk kenyamanan hening tanpa benturan keras.',
          'Beri nomor pada setiap daun pintu dan lindungi meja serta lantai dapur dengan plastik drop sheet untuk menjaga kebersihan rumah.',
          'Pastikan ventilasi silang lancar dan gunakan masker respirator saat menggunakan lem kontak kuning atau cat solvent.'
        ]
      },
      narrative: {
        opening: { paragraphs: openingParas },
        sections: parsedSections,
        closing: {
          heading: closingHeading || 'Kesimpulan: Dapur Segar Tanpa Beban Finansial dan Debu Berat',
          paragraphs: closingParas.length > 0 ? closingParas : [
            'Memperbarui tampilan kitchen set lama dengan metode renovasi kabinet dapur tanpa bongkar adalah solusi cerdas mendapatkan dapur impian yang awet dan rapi.'
          ]
        }
      },
      cover_hero: {
        asset_id: 'ast_cand_10029_kling_cover',
        storage_key: 'articles/10029/derivatives/art10029_cover_hero_1200w.webp',
        public_url: '/media/articles/10029/derivatives/art10029_cover_hero_1200w.webp',
        alt_text: 'Interior dapur modern dengan kabinet dapur yang telah dicat ulang warna sage green dan pegangan pintu kuningan satin.',
        caption: 'Transformasi kabinet dapur melalui teknik refacing: pintu bercat sage green doff dan handle kuningan satin menghidupkan suasana dapur tanpa perlu membongkar struktur bodi.',
        width: 1200,
        height: 675,
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      inline_media: { items: inlineMediaItems },
      faq: {
        items: [
          {
            question: 'Apakah kabinet dapur berbahan serbuk kayu (particle board) bisa diperbarui tanpa bongkar?',
            answer: 'Jika particle board belum pernah basah dan kondisinya masih padat, pengecatan atau pelapisan HPL masih memungkinkan. Namun jika sudah terkena air hingga menggelembung atau rapuh, bahan partikel tidak bisa diperbaiki dan sebaiknya diganti multiplek.'
          },
          {
            question: 'Berapa lama waktu yang dibutuhkan untuk menyelesaikan renovasi kabinet dapur sendiri?',
            answer: 'Untuk dapur ukuran standar (panjang 2,5–3 meter), pengerjaan santai di akhir pekan membutuhkan waktu sekitar 2 hingga 3 hari, sebagian besar dihabiskan untuk waktu pengeringan antar-lapisan primer dan cat.'
          },
          {
            question: 'Cat jenis apa yang paling awet dan tahan cipratan minyak untuk kabinet dapur?',
            answer: 'Pilih cat water-based polyurethane enamel khusus kabinet (cabinet enamel). Cat ini membentuk lapisan keras tahan gores, tahan uap air, dan mudah dilap bersih tanpa meninggalkan bau menyengat seperti cat minyak tradisional.'
          },
          {
            question: 'Apakah perlu mengecat bagian dalam bodi kabinet juga?',
            answer: 'Tidak wajib. Fokuskan tenaga dan cat pada bagian eksterior, daun pintu (kedua sisi), dan bingkai muka (face frame). Bagian dalam bodi cukup dibersihkan menyeluruh dan dilapisi shelf liner anti-slip agar tetap bersih dan higienis.'
          }
        ]
      },
      technical_references: {
        references: [
          {
            standard_name: 'AWI / KCMA Standards',
            organization: 'Architectural Woodwork Institute',
            description: 'Standar mutu fabrikasi dan finishing ulang kabinet dapur rumah tinggal.'
          },
          {
            standard_name: 'ANSI/BHMA A156.9',
            organization: 'Builders Hardware Manufacturers Association',
            description: 'Standar pengujian beban operasional engsel sendok tersembunyi dan rel laci.'
          },
          {
            standard_name: 'Pedoman Keselamatan Emisi VOC',
            organization: 'Occupational Health & Indoor Air Quality',
            description: 'Prosedur keselamatan sirkulasi udara dan penggunaan respirator saat aplikasi cat dan lem kontak.'
          }
        ]
      },
      metadata: {
        author_id: 1,
        category_id: 3, // Arsitektur & Renovasi
        pillar_role: 'STANDALONE',
        reading_time_minutes: 7
      },
      publication_schedule: {
        status: 'draft',
        manual_hold: 1,
        manual_hold_reason: 'STAGING_DRAFT: Ready for Owner Review'
      }
    };
  }

  const assembly = await assembleModularArticle({ article_id: articleId, components });
  fs.writeFileSync(path.join(masterDir, 'assembled_article.md'), assembly.assembled_md, 'utf8');
  fs.writeFileSync(path.join(masterDir, 'assembled_article.html'), assembly.assembled_html, 'utf8');

  // Sync to Staging D1
  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');
  const contentHash = assembly.assembly_hash;

  const stagingSql = `
    INSERT OR REPLACE INTO articles (
      id, slug, title, description, content_md, content_html, featured_image, image_alt,
      category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
      content_hash, manual_hold, manual_hold_reason, created_at, updated_at
    ) VALUES (
      ${articleId},
      '${escapeSql(components.identity.canonical_slug)}',
      '${escapeSql(components.identity.title)}',
      '${escapeSql(components.seo.description)}',
      '${escapeSql(assembly.assembled_md)}',
      '${escapeSql(assembly.assembled_html)}',
      '${escapeSql(components.cover_hero.public_url)}',
      '${escapeSql(components.cover_hero.alt_text)}',
      ${components.metadata.category_id},
      ${components.metadata.author_id},
      'draft',
      ${components.metadata.reading_time_minutes},
      '${escapeSql(JSON.stringify(components.key_takeaways.takeaways))}',
      '${escapeSql(components.seo.primary_natural_keyword)}',
      '${escapeSql(contentHash)}',
      1,
      'STAGING_DRAFT: Contextual Slots Aligned & Ready for Owner Review',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );
  `;

  const tempExecFile = path.resolve(rootDir, `scratch/temp_sync_${articleId}.sql`);
  fs.writeFileSync(tempExecFile, stagingSql, 'utf8');
  try {
    const d1Cmd = `npx wrangler d1 execute DB --env staging --remote --file="${tempExecFile}"`;
    execSync(d1Cmd, { cwd: rootDir, encoding: 'utf8' });
    console.log(`  ✅ Synchronized Article #${articleId} to Staging D1 with corrected contextual slots!`);
  } finally {
    if (fs.existsSync(tempExecFile)) fs.unlinkSync(tempExecFile);
  }

  // Generate Reader Preview URL
  const previewToken = await createReaderPreviewToken(components.identity.canonical_slug, articleId);
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${components.identity.canonical_slug}?preview_token=${previewToken}`;
  console.log(`  🌐 Reader Preview URL: ${previewUrl}`);
  return previewUrl;
}

async function run() {
  const url10028 = await correctArticle(10028);
  const url10029 = await correctArticle(10029);

  console.log('\n--- VERIFYING REAL CHROME PREVIEW CDP ---');
  const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const TEMP_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_align_check';
  try { fs.rmSync(TEMP_DIR, { recursive: true, force: true }); } catch (_) {}

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');

    for (const item of [{ id: 10028, url: url10028 }, { id: 10029, url: url10029 }]) {
      console.log(`\nAuditing Article #${item.id}...`);
      await send('Page.navigate', { url: item.url });
      await new Promise(r => setTimeout(r, 3500));

      // Scroll lazy-loaded images into view and await decode
      await send('Runtime.evaluate', {
        expression: `(async () => {
          const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
          for (const img of imgs) {
            img.scrollIntoView({ behavior: 'instant', block: 'center' });
            await new Promise(r => setTimeout(r, 300));
          }
          window.scrollTo(0, 0);
          await Promise.all(imgs.map(async img => {
            if (img.complete && img.naturalWidth > 0) return;
            try { await img.decode(); } catch (_) {}
          }));
        })()`,
        awaitPromise: true
      });

      const evalRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
          const imgStatus = imgs.map(img => ({
            src: img.src,
            alt: img.alt,
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            broken: !img.complete || img.naturalWidth === 0
          }));
          const bodyOverflow = document.body.scrollWidth > window.innerWidth;
          return {
            title: document.title,
            totalImages: imgs.length,
            brokenImages: imgStatus.filter(i => i.broken).length,
            brokenDetails: imgStatus.filter(i => i.broken),
            overflow: bodyOverflow
          };
        })()`,
        returnByValue: true
      });

      console.log(`  Title        : ${evalRes.result.value.title}`);
      console.log(`  Total Images : ${evalRes.result.value.totalImages}`);
      console.log(`  Broken Images: ${evalRes.result.value.brokenImages}`);
      if (evalRes.result.value.brokenImages > 0) {
        console.log('  Broken details:', evalRes.result.value.brokenDetails);
      }
      console.log(`  Overflow     : ${evalRes.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);
    }

    ws.close();
  } finally {
    try { chromeProc.kill('SIGKILL'); } catch (_) {}
    try { fs.rmSync(TEMP_DIR, { recursive: true, force: true }); } catch (_) {}
  }
}

run().catch(err => {
  console.error('ERROR in correct-image-slots:', err);
  process.exit(1);
});
