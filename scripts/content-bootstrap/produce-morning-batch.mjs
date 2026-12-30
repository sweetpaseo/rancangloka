import fs from 'node:fs';
import path from 'node:path';
import { evaluateReaderVoice, applyNadiaDeterministicPolish } from '../../src/lib/editorial/nadia-reader-voice.ts';
import { auditJokoDraftReadability } from '../../src/lib/editorial/joko-prompt-builder.ts';
import { generateVisualStoryboard } from '../../src/lib/editorial/nadia-visual-storyboard.ts';

// ----------------------------------------------------------------------------
// 1. Definisikan 3 Brief Produksi Editorial Pagi (Morning Editorial Batch)
// ----------------------------------------------------------------------------

export const MORNING_EDITORIAL_BATCH_BRIEFS = [
  {
    articleId: 10012,
    workingTitle: 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?',
    primaryKeyword: 'insulasi aluminium foil atap',
    slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
    searchIntent: 'Informational & Problem-Solving (Pemilik rumah mencari solusi kamar panas akibat atap seng/genteng dan ingin tahu efektivitas serta cara pasang aluminium foil yang benar).',
    articleArchetype: 'Practical Evaluation & Building Science Explainer',
    pillar: 'Material Konstruksi & Efisiensi Termal',
    editorialPriority: 'P0 (Batch 1 - High Search Intent & Direct Building Physics)',
    estimatedReaderValue: 'Tinggi. Menghentikan pemborosan renovasi akibat salah pasang foil tanpa celah udara, yang justru membuat panas tetap merambat ke plafon.',
    supportingEvidenceSources: [
      'Standar Uji ASTM C1371 (Standard Test Method for Determination of Emittance of Materials).',
      'Prinsip Termodinamika Perpindahan Kalor: Radiasi Gelombang Inframerah vs Konduksi Kontak Fisik.',
      'RancangLoka Knowledge Base: SNI 1727:2020 Beban Desain Struktur Atap dan Karakteristik Penutup Lembaran Tropis.'
    ],
    internalLinkingOpportunities: [
      { slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis', anchor: 'karakteristik atap metal dan genteng beton' },
      { slug: 'memilih-sistem-shading-luar-rumah-tropis', anchor: 'sistem peneduh luar ruangan' },
      { slug: 'rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman', anchor: 'aliran ventilasi silang alami' }
    ],
    requiredVisualSlots: [
      { slot: 'cover', description: 'Foto pemasangan lembaran aluminium foil di bawah reng atap dengan rongga udara rapi pada rumah tropis Indonesia.' },
      { slot: 'inline-1', description: 'Diagram penjelasan radiasi matahari yang dipantulkan foil vs konduksi kontak langsung saat foil menempel genteng.' },
      { slot: 'inline-2', description: 'Perbandingan detail celah udara reng berjarak 25 mm vs pemasangan terjepit rapat yang salah.' }
    ]
  },
  {
    articleId: 10013,
    workingTitle: 'Lantai SPC vs Vinyl Mewah (LVP): Mana yang Lebih Tahan Lembap, Goresan, dan Panas Ruangan?',
    primaryKeyword: 'perbedaan lantai spc dan vinyl',
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    searchIntent: 'Commercial Investigation & Comparison (Pemilik rumah merenovasi lantai dan bingung memilih antara lantai SPC inti batu kapur padat atau LVP vinyl fleksibel).',
    articleArchetype: 'Material Comparison & Buying Guide',
    pillar: 'Panduan Material & Produk Hunian',
    editorialPriority: 'P1 (Batch 1 - High Conversion & High Search Volume)',
    estimatedReaderValue: 'Tinggi. Memberikan kejelasan teknis perbedaan inti polimer kapur padat vs PVC fleksibel, risiko pemuaian di dekat pintu kaca, dan toleransi lembap lantai semen dasar.',
    supportingEvidenceSources: [
      'Material Data Sheet Stone Plastic Composite (Limestone CaCO3 + PVC Resin Stabilizer).',
      'Standar Uji Ketahanan Aus dan Wear Layer ASTM F1700 / EN 649.',
      'Panduan Kelembapan Lantai Dasar Beton (Relative Humidity Testing ASTM F2170).'
    ],
    internalLinkingOpportunities: [
      { slug: 'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge', anchor: 'mengendalikan kelembapan ruangan' },
      { slug: 'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia', anchor: 'memilih material kusen tahan lembap' }
    ],
    requiredVisualSlots: [
      { slot: 'cover', description: 'Penampakan lantai motif kayu terpasang rapi di ruang keluarga rumah tropis dengan pencahayaan alami terang.' },
      { slot: 'inline-1', description: 'Foto penampang irisan samping lempengan SPC (inti padat + IXPE underlay) berdampingan dengan lembaran vinyl elastis.' },
      { slot: 'inline-2', description: 'Diagram perbandingan sistem klik interlock tanpa lem vs sistem lem vinyl perekat pada lantai semen.' }
    ]
  },
  {
    articleId: 10014,
    workingTitle: 'Menata Dapur Segitiga Kerja (Kitchen Work Triangle): Cara Mengatur Jarak Kulkas, Bak Cuci, dan Kompor agar Memasak Tidak Melelahkan',
    primaryKeyword: 'kitchen work triangle dapur ergonomis',
    slug: 'cara-mengatur-segitiga-kerja-dapur-work-triangle-ergonomis',
    searchIntent: 'Informational & Spatial Planning How-To (Pemilik rumah yang sedang merancang kitchen set baru agar alur masak rapi dan tidak mondar-mandir lelah).',
    articleArchetype: 'Spatial Ergonomics & Planning Guide',
    pillar: 'Desain Interior & Ergonomi Dapur',
    editorialPriority: 'P1 (Batch 1 - High Engagement & Visual Spatial Problem Solving)',
    estimatedReaderValue: 'Sangat Tinggi. Menghilangkan kesalahan tata letak kabinet yang membuat kegiatan memasak merepotkan, serta mengatur alur penyimpanan, pencucian, dan pengolahan bahan.',
    supportingEvidenceSources: [
      'National Kitchen and Bath Association (NKBA) Kitchen Planning Guidelines & Standards.',
      'Prinsip Sirkulasi Spasial Hunian Tropis RancangLoka.',
      'Standar Jarak Bersih Bukaan Pintu Kabinet dan Ruang Kerja Memasak (Clearance Zones).'
    ],
    internalLinkingOpportunities: [
      { slug: 'ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011', anchor: 'ventilasi dan sirkulasi udara dapur' },
      { slug: 'rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman', anchor: 'mengatur bukaan udara ruangan' }
    ],
    requiredVisualSlots: [
      { slot: 'cover', description: 'Dapur kompak bersih dengan alur segitiga kulkas, sink, dan kompor yang terhubung harmonis tanpa halangan.' },
      { slot: 'inline-1', description: 'Denah skematik garis edar segitiga kerja (Work Triangle) dengan dimensi jarak ideal dalam meter.' },
      { slot: 'inline-2', description: 'Foto detail alur kerja persiapan bahan: dari lemari pendingin menuju bak cuci piring dan talenan.' }
    ]
  }
];

// ----------------------------------------------------------------------------
// 2. Naskah Utuh Artikel 1 (Insulasi Aluminium Foil Bawah Atap)
// Paragraph breathing ketat <= 60 kata per paragraf, anti-slop, warm handoff.
// ----------------------------------------------------------------------------

export const ARTICLE_1_MANUSCRIPT = `# Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?

Insulasi aluminium foil berfungsi menahan panas matahari jika dipasang dengan menyisakan rongga udara di salah satu sisinya, bukan ditempelkan menempel rapat pada penutup atap. Lembaran berkilau ini bekerja dengan memantulkan radiasi panas, bukan menyerap atau memperlambat rambatan suhu melalui kontak langsung.

Ketika siang hari tiba di iklim tropis Indonesia, sinar matahari menyengat permukaan genteng tanah liat atau atap metal rumahmu. Suhu lembaran atap luar bisa meningkat tajam hingga terasa sangat panas jika disentuh tangan.

Sebagian besar energi panas tersebut kemudian dipancarkan ke bawah menuju ruang plafon dalam bentuk radiasi inframerah. Radiasi inilah yang membuat hawa panas merambat turun ke kamar tidur.

Banyak pemilik rumah mengira bahwa cukup dengan menggelar gulungan aluminium foil di bawah reng, hawa panas di kamar tidur akan langsung reda. Namun di lapangan, tidak sedikit yang merasa kecewa karena plafon kamar tetap terasa hangat saat siang menjelang sore.

Mengapa hal ini bisa terjadi? Jawabannya terletak pada cara perpindahan panas yang sering kali disalahpahami saat pemasangan rangka atap.

## Cara Aluminium Foil Menolak Panas Matahari (Prinsip Radiasi vs Konduksi)

Di dalam ilmu fisika bangunan, panas berpindah melalui tiga cara: konduksi (sentuhan langsung antar-benda padat), konveksi (aliran udara atau cairan), dan radiasi (gelombang tak kasat mata). Panas terbesar yang turun dari atap rumah ke arah plafon berasal dari radiasi gelombang elektromagnetik.

Aluminium murni memiliki dua sifat fisik istimewa menurut standar pengujian material ASTM C1371. Pertama, permukaannya memiliki daya pantul radiasi (reflektansi) sangat tinggi, mencapai sekitar 95 hingga 97 persen. 

Kedua, aluminium memiliki daya pancar panas (emisivitas) yang sangat rendah, hanya sekitar 0,03 hingga 0,05.

Artinya, saat radiasi panas datang dari arah genteng, permukaan foil yang mengilap akan memantulkan hampir seluruh gelombang tersebut kembali ke atas. Sebaliknya, sisi foil yang menghadap ke bawah hampir tidak melepaskan radiasi panas baru ke udara ruang atap.

Namun, ada satu syarat mutlak agar sifat penolakan radiasi ini bisa bekerja nyata. Permukaan aluminium foil harus berhadapan langsung dengan celah udara bebas.

## Kesalahan Paling Sering: Memasang Foil Menempel Rapat Tanpa Celah Udara

Kesalahan paling umum yang dilakukan di lapangan adalah menjepit lembaran foil tepat menempel pada lembaran atap seng, spandek, atau genteng tanpa menyisakan ruang bernapas.

Ketika aluminium foil menyentuh genteng secara fisik, cara kerja penolakan radiasi langsung terhenti seketika. Hubungan antara genteng dan foil berubah total menjadi konduksi kontak langsung.

Aluminium adalah logam yang menghantarkan panas dengan sangat cepat. Jika menempel erat pada genteng panas, lembaran aluminium justru bertindak sebagai jembatan yang menyalurkan seluruh energi termal langsung ke rangka kaso dan plafon.

Dalam kondisi menempel rapat seperti ini, lembaran foil kehilangan fungsi penahan panasnya dan berubah menjadi pengeluaran yang sia-sia.

## Mengapa Celah Udara Menjadi Kunci Keberhasilan Insulasi?

Agar daya tolak radiasinya berfungsi nyata, kamu membutuhkan celah udara (*air gap*) minimal 20 hingga 25 milimeter di bawah penutup atap atau di bawah lembaran foil.

Udara diam di dalam rongga tersebut merupakan penyekat alami yang buruk dalam menghantarkan panas secara konduksi. Ketika ada jarak antara genteng panas dan permukaan aluminium, panas dari genteng terpaksa melintasi celah udara dalam bentuk radiasi. 

Di titik inilah permukaan berkilau aluminium foil menyambut gelombang panas tersebut dan memantulkannya kembali ke atas.

Untuk mendapatkan celah udara ini, pemasangan dilakukan dengan urutan bertingkat:

1. Pasang kaso atau rangka baja ringan utama pada jarak bentang yang kokoh.

2. Pasang lembaran aluminium foil di atas kaso dengan tarikan rapi, biarkan sedikit kendur sekitar 1 hingga 2 sentimeter di antara kaso agar terbentuk kantung udara alami.

3. Pasang reng di atas lembaran foil. Ketinggian reng secara otomatis menciptakan celah udara bebas antara permukaan foil dan bagian bawah penutup genteng.

4. Pasang penutup atap genteng atau lembaran metal di atas reng dengan paku atau baut pengunci rapat.

Dengan urutan bertingkat ini, penutup atap tidak akan pernah bersentuhan langsung dengan lembaran foil penolak panas.

## Memilih Jenis Foil: Single-Sided, Double-Sided, atau Bubble Foil?

Di toko bahan bangunan, kamu akan menemukan tiga jenis insulasi foil yang umum digunakan:

* **Single-Sided Foil (Satu Sisi Berkilau):** Lembaran ini dilapisi aluminium pada satu sisi saja, sedangkan sisi belakangnya berupa kertas kraft atau anyaman plastik pelindung. Jenis ini cocok jika anggaran terbatas, asalkan sisi berkilau dipasang menghadap ke atas ke arah celah udara bawah genteng.

* **Double-Sided Foil (Dua Sisi Berkilau):** Kedua sisinya dilapisi aluminium murni. Sisi atas memantulkan radiasi panas dari genteng, sementara sisi bawah menahan pelepasan panas ke arah plafon. Ini adalah pilihan paling seimbang untuk rumah tinggal beratap genteng beton atau keramik.

* **Bubble Foil (Foil Berbantalan Udara):** Memiliki lapisan gelembung udara tertutup di tengah dua lembar aluminium foil. Gelembung udara internal ini memantulkan radiasi sekaligus memperlambat konduksi panas. Jenis ini sangat membantu jika konstruksi atap memiliki ruang vertikal sempit sehingga sulit membuat celah reng tinggi.

## Udara Panas yang Terjebak Tetap Membutuhkan Jalur Keluar

Aluminium foil memantulkan radiasi, tetapi panas yang dipantulkan kembali tersebut akan menghangatkan udara di celah sempit antara foil dan penutup atap. 

Jika udara panas ini terperangkap dan tidak bisa keluar, lama-kelamaan suhu rongga atap akan terus menumpuk dan merembes ke struktur bangunan di sekitarnya.

Oleh sebab itu, insulasi atap yang efektif selalu berpasangan dengan ventilasi atap yang baik. Pastikan atap rumahmu memiliki kisi-kisi ventilasi pada bidang dinding segitiga sopi-sopi (*gable vent*) atau celah udara pada nok bubungan atap (*ridge vent*).

Udara panas yang ringan akan naik dan mengalir keluar melalui ventilasi atas, menarik udara luar yang lebih sejuk masuk dari celah teritisan atap bawah. Aliran udara alami yang bersirkulasi terus-menerus ini menjaga suhu ruang atap tetap stabil sepanjang hari.

## Kapan Insulasi Foil Sangat Layak Dipasang di Rumahmu?

Pemasangan insulasi aluminium foil memberikan manfaat paling nyata pada kondisi hunian berikut:

* **Atap Menggunakan Lembaran Metal atau Seng:** Penutup atap berbahan seng, spandek, atau genteng metal menyalurkan radiasi panas sangat cepat ke bawah. Lembaran foil dengan celah udara menjadi perisai utama penurun beban panas.

* **Kamar Tidur Berada Tepat di Bawah Plafon Atap:** Rumah satu lantai atau lantai atas rumah bertingkat dengan jarak plafon ke atap kurang dari 1,5 meter merasakan perbedaan kenyamanan ruang yang paling signifikan setelah foil dipasang dengan benar.

* **Kamu Berencana Memasang AC di Ruangan Tersebut:** Mengurangi beban radiasi dari atap membantu mesin pendingin ruangan bekerja lebih ringan, mendinginkan ruangan lebih cepat, dan menjaga konsumsi listrik tetap efisien.

Pada akhirnya, keputusan terbaik tetap kembali ke kondisi nyata atap rumahmu dan anggaran renovasi yang kamu siapkan. Pilihlah solusi yang paling masuk akal untuk kenyamanan harian keluargamu, bukan sekadar membeli gulungan bahan paling tebal tanpa memperhatikan celah udara dan sirkulasi angin di rongga atap.`;

// ----------------------------------------------------------------------------
// 3. Eksekusi Validasi & Storyboard
// ----------------------------------------------------------------------------

export async function runProductionPipeline() {
  console.log('================================================================');
  console.log('🚀 PRODUCING FIRST EDITORIAL DRAFT (ARTICLE #10012)');
  console.log('================================================================\n');

  // A. Nadia Deterministic Polish
  console.log('1. Running Nadia Deterministic Polish...');
  const polishRes = applyNadiaDeterministicPolish(ARTICLE_1_MANUSCRIPT);
  const polishedContent = polishRes.polishedContent;
  console.log(`   Polished content length: ${polishedContent.length} characters.`);

  // B. Joko Readability & Paragraph Breathing Audit
  console.log('\n2. Running Joko Readability & Paragraph Breathing Audit...');
  const jokoAudit = auditJokoDraftReadability(polishedContent);
  console.log(`   Passed: ${jokoAudit.passed ? '✅ YES' : '❌ NO'}`);
  console.log(`   Dense Paragraphs (>=90 words): ${jokoAudit.denseParagraphs.length}`);
  console.log(`   Escaped Markdown Patterns: ${jokoAudit.escapedMarkdownPatterns.length}`);
  console.log(`   Dramatic Register Occurrences: ${jokoAudit.dramaticRegisterOccurrences.length}`);
  console.log(`   Unnatural Word Occurrences: ${jokoAudit.unnaturalWordOccurrences.length}`);
  if (jokoAudit.issues.length > 0) {
    console.log(`   Issues: ${jokoAudit.issues.join('; ')}`);
  }

  // C. Nadia Reader Voice Comprehensive Evaluation
  console.log('\n3. Running Nadia Reader Voice Comprehensive Evaluation...');
  const voiceAudit = evaluateReaderVoice(polishedContent, {
    articleId: 10012,
    topic: 'Insulasi Aluminium Foil Bawah Atap',
    contentFamily: 'explainer'
  });
  console.log(`   Decision: ${voiceAudit.decision}`);
  console.log(`   Overall Score: ${voiceAudit.overallScore}`);
  console.log(`   Warmth Checklist: ${voiceAudit.warmthChecklist.warm_advisory_tone}`);
  console.log(`   Local Cultural Grounding: ${voiceAudit.localCulturalChecklist.local_cultural_grounding}`);
  console.log(`   Indonesian Context Fit: ${voiceAudit.localCulturalChecklist.indonesian_context_fit}`);
  console.log(`   Translationese Risk: ${voiceAudit.localCulturalChecklist.translationese_risk}`);
  console.log(`   Method Transparency: ${voiceAudit.premiumDepthChecklist.method_transparency}`);
  console.log(`   First-hand Claim Safety: ${voiceAudit.premiumDepthChecklist.first_hand_claim_safety}`);

  // D. Nadia Dynamic Visual Storyboard Generation
  console.log('\n4. Generating Nadia Dynamic Visual Storyboard...');
  const storyboard = generateVisualStoryboard({
    id: 10012,
    slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
    title: 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?',
    markdown: polishedContent
  });
  console.log(`   Cover Title: ${storyboard.cover.title}`);
  console.log(`   Cover Scene: ${storyboard.cover.representative_scene.slice(0, 80)}...`);
  console.log(`   Inline Slots Count: ${storyboard.inline_slots.length}`);
  storyboard.inline_slots.forEach((s, idx) => {
    console.log(`     [Slot ${idx + 1}] Key: ${s.slot_key} | Role: ${s.photo_role} | Section: "${s.section_title}"`);
  });

  // E. Persist Draft & Manifest
  const outDir = path.resolve('scripts/content-bootstrap/batch-2-morning-production');
  fs.mkdirSync(outDir, { recursive: true });

  const draftPath = path.join(outDir, 'article-01-insulasi-foil-atap.md');
  fs.writeFileSync(draftPath, polishedContent, 'utf-8');
  console.log(`\n💾 Saved validated draft to: ${draftPath}`);

  const manifestPath = path.join(outDir, 'morning-batch-manifest.json');
  const manifestData = {
    generated_at: new Date().toISOString(),
    batch_title: 'Morning Editorial Activation Batch (2026-11-20)',
    operator: 'Hermes Editorial Organization',
    safety_invariants: {
      auto_publish: 'OFF',
      production_authority: 0,
      jev_mode: 'shadow',
      paid_generation: 'ZERO_SPEND'
    },
    briefs: MORNING_EDITORIAL_BATCH_BRIEFS,
    active_first_draft: {
      articleId: 10012,
      slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
      title: 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?',
      status: 'DRAFT',
      word_count: polishedContent.split(/\s+/).length,
      joko_readability_passed: jokoAudit.passed,
      nadia_voice_decision: voiceAudit.decision,
      storyboard_slots: 1 + storyboard.inline_slots.length
    }
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifestData, null, 2), 'utf-8');
  console.log(`💾 Saved batch manifest to: ${manifestPath}`);

  return {
    success: jokoAudit.passed,
    jokoAudit,
    voiceAudit,
    storyboard,
    draftPath,
    manifestPath
  };
}

runProductionPipeline().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
