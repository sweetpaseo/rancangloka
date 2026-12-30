import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { evaluateReaderVoice, applyNadiaDeterministicPolish } from '../../src/lib/editorial/nadia-reader-voice.ts';
import { auditJokoDraftReadability } from '../../src/lib/editorial/joko-prompt-builder.ts';
import { generateVisualStoryboard } from '../../src/lib/editorial/nadia-visual-storyboard.ts';
import { evaluateArticleDoD } from '../../src/lib/editorial/article-definition-of-done.ts';
import { renderArticleMarkdownSafely } from '../../src/lib/article/renderer.ts';

const BATCH2_DIR = 'scripts/content-bootstrap/batch-2-morning-production';

// ============================================================================
// ARTICLE #10013 — LANTAI SPC VS VINYL (LVP)
// ============================================================================

export const ARTICLE_10013_MANUSCRIPT = `# Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?

Lantai SPC lebih tahan terhadap panas matahari dan perubahan bentuk, sedangkan lantai vinyl LVP menawarkan pijakan yang lebih empuk dan senyap. Kedua material ini sama-sama tahan air, tetapi perbedaan bahan inti di bagian dalamnya menentukan ketahanan lantai saat dipasang di iklim tropis Indonesia.

Tampilan motif kayu kian digemari pemilik rumah karena menghadirkan kehangatan visual tanpa kerepotan merawat parket kayu solid. Di toko material interior, kamu umumnya dihadapkan pada dua pilihan utama: *Stone Plastic Composite* (SPC) dan *Luxury Vinyl Plank* (LVP).

Sekilas, permukaan kedua jenis penutup lantai ini tampak serupa saat dipandang dari atas. Keduanya menggunakan lapisan gambar motif kayu beresolusi tinggi yang dilindungi lapisan bening transparan. 

Namun ketika dipasang di lantai rumah, perilaku kedua material ini sangat berbeda dalam menghadapi kelembapan semen dasar dan sengatan matahari siang.

## Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel

Perbedaan mendasar antara SPC dan LVP terletak pada komposisi bahan lapisan inti di bawah motif kayu.

Lantai LVP menggunakan inti berbahan dasar resin polivinil klorida (PVC) murni yang dicampur bahan pelunak (*plasticizer*). Komposisi ini membuat bilah vinyl terasa lentur, elastis, dan mudah ditekuk dengan tangan.

Sebaliknya, lantai SPC menggunakan inti komposit yang memadukan bubuk batu kapur alami (kalsium karbonat) dengan resin polimer PVC padat. Perpaduan batu kapur ini menciptakan papan inti yang sangat kaku, padat, dan kokoh saat dipegang.

Kepadatan inti batu kapur inilah yang membuat SPC memiliki stabilitas ukuran yang jauh lebih tinggi dibandingkan vinyl fleksibel.

## Ketahanan Goresan: Memahami Standar Wear Layer dan Pengujian ASTM F1700

Banyak anggapan keliru bahwa lantai yang lebih tebal otomatis lebih tahan gores. Faktanya, ketahanan aus permukaan lantai ditentukan oleh lapisan pelindung bening (*wear layer*) di bagian paling atas, bukan oleh tebal inti papannya.

Standar spesifikasi material ASTM F1700 menetapkan parameter uji kualitas fisik dan ketahanan ubin lantai vinyl Class III (printed film tile). Standar ini menguji integritas lapisan aus transparan terhadap lekukan sisa, fleksibilitas, dan stabilitas dimensi.

Sebagai panduan praktis industri penutup lantai, ketebalan wear layer umumnya tersedia mulai dari 0,3 milimeter (sekitar 12 mil) hingga 0,5 milimeter (sekitar 20 mil). Lapisan 0,3 milimeter sudah memadai untuk aktivitas hunian keluarga biasa. Namun jika ruangan sering dilalui tamu bertumit atau dihuni hewan peliharaan aktif, ketebalan 0,5 milimeter memberikan perlindungan jangka panjang yang lebih aman.

Baik pada SPC maupun LVP, pastikan kamu memeriksa spesifikasi lapisan aus pada lembar data teknis produsen sebelum membeli, bukan hanya melihat angka ketebalan total bilahnya.

## Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis

Salah satu tantangan terbesar lantai interior di Indonesia adalah paparan sinar matahari langsung yang menembus bukaan jendela atau pintu kaca geser. Ruangan dengan [kusen aluminium tahan lembap](/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia) berukuran besar sering kali meneruskan radiasi termal yang cukup tinggi ke lantai.

Ketika sinar matahari siang mengenai lantai melalui bukaan kaca, suhu permukaan bilah lantai bisa melonjak hingga melampaui 45 hingga 50 derajat Celsius. Di titik inilah perbedaan material inti mulai terlihat jelas.

Lantai vinyl LVP yang elastis memiliki sifat pemuaian panas yang lebih tinggi. Saat terkena panas terik secara terus-menerus tanpa tirai peneduh, bilah vinyl berisiko memuai, melengkung di bagian tepi, atau terangkat (*buckling*) dari lantai semen.

Sebaliknya, inti batu kapur pada SPC memiliki koefisien muai termal yang sangat rendah sehingga lebih stabil terhadap panas matahari. Kendati demikian, panduan pabrikan umumnya membatasi paparan suhu permukaan lantai (biasanya di bawah 50 derajat Celsius) serta mewajibkan celah muai (*expansion gap*) selebar 6 hingga 10 milimeter di sepanjang pertemuan dinding agar papan tidak terkunci saat terjadi fluktuasi suhu.

## Kelembapan Lantai Dasar dan Risiko Rembesan Air Tanah

Lantai dasar rumah di Indonesia sering kali bersentuhan langsung dengan tanah yang memiliki tingkat kelembapan uap air tinggi. Pemilik rumah yang berupaya [mengendalikan kelembapan ruangan](/jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge) perlu memperhatikan kondisi pelat lantai beton ini.

Meskipun bilah SPC dan LVP sama-sama tahan air dan tidak lapuk dimakan rayap, cara pemasangannya menentukan ketahanan terhadap uap lembap dari pelat semen dasar.

Standar pengujian ASTM F2170 adalah metode uji kelembapan relatif (*relative humidity* / RH) di dalam pelat beton menggunakan probe in-situ. Standar ini tidak menentukan batas tunggal untuk semua lantai, melainkan menjadi acuan pengujian objektif bagi produsen lantai dan lem.

Tergantung jenis lem dan petunjuk teknis masing-masing pabrikan, toleransi kelembapan pelat beton umumnya dibatasi di rentang 75 hingga 85 persen RH. Pada lantai vinyl LVP berperekat (*glue-down*), uap air tanah yang melampaui batas ini dapat melemahkan daya rekat lem, menyebabkan lembaran vinyl terlepas dan menggelembung.

Sementara itu, lantai SPC umumnya dipasang dengan sistem terapung (*floating click-lock*) tanpa lem di atas lembaran busa (seperti busa IXPE) dan lapisan plastik penahan uap air (*vapor barrier*). Sistem pasang tanpa lem ini membuat lantai SPC lebih toleran terhadap uap lembap dari lantai dasar, selama kelembapan tersebut tidak berupa rembesan air aktif yang menggenang.

## Kenyamanan Pijakan dan Syarat Kerataan Lantai Dasar

Meskipun SPC unggul dalam hal kekakuan dan ketahanan panas, LVP tetap memiliki kelebihan tersendiri dalam hal kenyamanan sentuhan telapak kaki.

Karena bahannya lentur, lantai vinyl LVP terasa lebih empuk, hangat, dan senyap saat diinjak tanpa alas kaki. Langkah kaki di atas vinyl tidak menghasilkan bunyi ketukan keras, menjadikannya pilihan nyaman untuk kamar tidur atau ruang kerja yang tenang.

Namun, kekakuan papan SPC menuntut satu syarat mutlak: lantai plesteran semen di bawahnya harus benar-benar rata.

Buku manual pemasangan dari masing-masing produsen menetapkan batas toleransi kerataan spesifik. Mayoritas pabrikan lantai click-lock mensyaratkan kerataan lantai semen dasar maksimal deviasi 2 hingga 3 milimeter per rentang panjang dua meter. Jika dipasang di atas semen yang bergelombang tanpa perataan kompon semen (*self-leveling underlayment*), sambungan lidah-alur (*click-lock*) SPC akan menerima tekanan tekuk berlebih saat diinjak dan berisiko patah seiring waktu.

## Panduan Memilih Sesuai Kondisi Ruangan di Rumahmu

Agar keputusan renovasimu tepat sasaran dan hemat biaya perawatan, pertimbangkan panduan kondisi ruang berikut:

* **Pilih Lantai SPC jika:** Ruangan berada di lantai dasar atau memiliki bukaan kaca lebar yang terpapar matahari siang. Pilihan ini juga tepat jika kamu menginginkan pemasangan bersih tanpa bau lem menyengat.

* **Pilih Lantai Vinyl LVP jika:** Ruangan berada di lantai atas yang teduh dan kering. Pilihan ini ideal jika kamu memprioritaskan pijakan empuk dan kedap suara, dengan lantai semen dasar yang sudah diaci rata.

Pada akhirnya, keputusan terbaik tetap kembali ke kondisi nyata lantai rumahmu dan bagaimana ruangan tersebut akan kamu gunakan setiap hari. Pilihlah solusi yang paling masuk akal untuk kenyamanan keluargamu, dengan memastikan persiapan lantai semen dasar dilakukan secara matang sebelum pemasangan dimulai.

<!-- FAQ_START -->
[
  {
    "question": "Apakah lantai SPC benar-benar 100 persen tahan air dan aman dari banjir?",
    "answer": "Secara material, inti batu kapur SPC memang 100 persen kedap air dan tidak akan melengkung atau lapuk saat terendam air. Namun, air yang menggenang tetap bisa merembes melalui celah nat sambungan ke bawah lantai semen dasar dan memicu bau lembap atau jamur jika tidak segera dikeringkan."
  },
  {
    "question": "Bolehkah memasang lantai vinyl atau SPC langsung di atas lantai semen yang bergelombang?",
    "answer": "Sangat tidak disarankan. Baik SPC maupun vinyl membutuhkan permukaan semen yang rata dengan toleransi kemiringan maksimal 2–3 mm per rentang 2 meter. Lantai dasar yang bergelombang akan membuat lidah pengunci click-lock SPC patah atau membuat vinyl lem bergelombang dan cepat lepas."
  },
  {
    "question": "Mengapa lantai SPC bisa melengkung di dekat jendela kaca besar?",
    "answer": "Meskipun inti batu kapur SPC stabil, paparan panas sinar matahari langsung (efek rumah kaca) yang mencapai suhu di atas 50°C dapat memicu pemuaian termal. Jika celah muai (expansion gap) 8–10 mm di sepanjang dinding tertutup rapat oleh plint atau semen, papan SPC akan saling menekan dan terangkat ke atas."
  },
  {
    "question": "Mana yang lebih tahan terhadap goresan cakar hewan peliharaan atau gesekan furnitur?",
    "answer": "Ketahanan gores ditentukan oleh ketebalan wear layer transparan (biasanya 0,3 mm hingga 0,5 mm) dan lapisan pelindung UV, bukan ketebalan total papan. Pilihlah SPC atau LVP dengan wear layer minimal 0,3 mm untuk hunian bertingkat atau 0,5 mm jika kamu memiliki hewan peliharaan aktif."
  }
]
<!-- FAQ_END -->
`;

export const ARTICLE_10013_TAKEAWAYS = [
  'SPC memiliki inti batu kapur kaku yang sangat stabil terhadap panas sinar matahari langsung.',
  'LVP memiliki inti polimer fleksibel yang terasa lebih empuk dan senyap di telapak kaki.',
  'Ketahanan gores ditentukan oleh tebal wear layer bening (0,3-0,5 mm standar ASTM F1700), bukan tebal total papan.',
  'Sistem pasang klik tanpa lem pada SPC lebih aman dari risiko lem terlepas akibat kelembapan uap lantai semen dasar.'
];


// ============================================================================
// ARTICLE #10014 — MENATA DAPUR SEGITIGA KERJA UNTUK RUMAH MUNGIL
// ============================================================================

export const ARTICLE_10014_MANUSCRIPT = `# Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien

Menata dapur mungil bukan berarti memaksakan kitchen set besar, melainkan merancang alur gerak yang ringkas antara tempat simpan bahan, tempat cuci, dan kompor. Dengan menerapkan prinsip segitiga kerja yang tepat, kegiatan memasak sehari-hari terasa lebih ringan dan tidak menguras tenaga.

Banyak pemilik rumah mungil mengeluhkan dapur yang terasa sumpek dan melelahkan saat digunakan menyiapkan makan malam keluarga. Piring kotor sering menumpuk di dekat wajan panas, sementara pintu lemari pendingin kerap membentur punggung orang yang sedang mencuci sayur.

Masalah tersebut umumnya bukan semata-mata karena ukuran ruang yang terbatas, melainkan karena urutan tata letak perangkat dapur yang saling bersilangan.

Untuk mengatasi kerepotan ini, perancang interior mengenal konsep klasik yang disebut *Kitchen Work Triangle* atau segitiga kerja dapur.

## Tiga Titik Pusat Kegiatan dalam Segitiga Kerja

Segitiga kerja membagi dapur ke dalam tiga titik kegiatan utama: area penyimpanan dingin (kulkas), area pembersihan dan persiapan basah (bak cuci piring), serta area pengolahan panas (kompor).

Alur kegiatan memasak selalu mengikuti ritme alami. Kamu mengambil bahan mentah dari kulkas, membawanya ke wastafel untuk dicuci dan dikupas di meja persiapan, lalu memasukkannya ke wajan di atas kompor.

Ketika ketiga titik ini dihubungkan dengan garis imajiner, terbentuklah pola segitiga yang menjadi jalur lalu lintas utama juru masak.

Tujuan utama dari penataan ini adalah memperpendek langkah kaki agar kamu tidak perlu bolak-balik melintasi ruangan sambil membawa panci panas atau bahan makanan basah.

## Standar Dimensi NKBA yang Disesuaikan untuk Rumah Indonesia

Asosiasi dapur dan kamar mandi internasional (*National Kitchen and Bath Association* atau NKBA) menetapkan panduan jarak ideal agar segitiga kerja berfungsi maksimal.

Menurut panduan NKBA Guideline 3, total keliling dari ketiga sisi segitiga kerja idealnya berada di antara 4,0 meter hingga 7,9 meter. Selain itu, panjang masing-masing sisi tidak boleh lebih pendek dari 1,2 meter dan tidak melebihi 2,7 meter.

Jika jarak antar-titik kurang dari 1,2 meter, dapur akan terasa sesak dan area meja kerja menjadi terlalu sempit. Sebaliknya, jika salah satu sisi melebihi 2,7 meter, kamu akan membuang banyak tenaga hanya untuk melangkah bolak-balik saat menyiapkan bumbu.

Di rumah mungil tipe 36 atau 45 di Indonesia, total keliling segitiga ini umumnya disesuaikan menjadi lebih ringkas, yaitu berkisar antara 3,8 meter hingga 5,5 meter. Jarak ini sangat pas untuk jangkauan satu orang juru masak tanpa menghabiskan luas lantai rumah.

## Ergonomi Meja Dapur: Menyesuaikan Postur Tubuh Orang Indonesia

Standar furnitur dapur impor sering kali menggunakan ketinggian meja meja kerja 90 hingga 92 sentimeter. Bagi rata-rata tinggi badan orang Indonesia (sekitar 155 hingga 165 sentimeter), meja setinggi itu justru menyebabkan pundak cepat pegal saat mengiris sayuran atau mengaduk wajan.

Ketinggian meja dapur (*countertop*) yang ergonomis untuk kenyamanan harian di Indonesia adalah antara 82 hingga 86 sentimeter dari permukaan lantai jadi. 

Sebagai patokan praktis saat memesan kabinet, ukurlah jarak sekitar 10 hingga 15 sentimeter di bawah siku tanganmu saat berdiri tegak dengan siku ditekuk 90 derajat.

Kedalaman meja kerja standar adalah 60 sentimeter. Ukuran ini memberikan ruang pas untuk menanam kompor gas dua tungku atau bak cuci piring porselen tanpa menyita terlalu banyak ruang koridor di belakangmu.

## Jarak Aman Antara Kompor dan Bak Cuci Piring

Salah satu kesalahan paling berbahaya di dapur kecil adalah meletakkan kompor tepat bersebelahan dengan bak cuci piring (*sink*) tanpa penyekat.

Air dari keran wastafel sangat mudah menciprat ke dalam wajan yang berisi minyak goreng panas dan memicu letupan api. Selain itu, uap panas kompor dapat merusak sealant silikon di sekitar bak cuci.

Sediakan jarak meja persiapan minimal 60 sentimeter di antara bak cuci dan tepi kompor. Meja penghubung ini berfungsi ganda: sebagai zona aman penahan cipratan air dan sebagai tempat meletakkan talenan untuk memotong bahan makanan sebelum dimasukkan ke wajan.

Jika dinding dapur berhadapan dengan area bukaan luar, rancanglah [aliran ventilasi silang alami](/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman) agar asap tumisan cepat terbuang keluar tanpa mengotori plafon.

## Penataan Jalur Koridor dan Bukaan Pintu Perangkat

Selain jarak meja, kelancaran memasak sangat ditentukan oleh lebar jalur jalan (*walkway clearance*) di tengah dapur.

Untuk dapur rumah mungil dengan satu orang juru masak, lebar koridor bersih minimal adalah 90 sentimeter di antara tepi meja dapur dan dinding seberang. Jika koridor ini sering dilewati anggota keluarga lain, usahakan lebarnya mencapai 105 sentimeter.

Perhatikan pula arah bukaan pintu kulkas dan pintu oven. Pastikan pintu kulkas membuka ke arah luar segitiga kerja, bukan menghalangi jalan menuju bak cuci piring.

Sediakan juga ruang meja kosong selebar minimal 38 hingga 40 sentimeter di samping atau tepat di depan kulkas sebagai tempat mendaratkan belanjaan pasar sebelum ditata ke dalam rak pendingin. Ruangan yang dilengkapi [material kusen tahan lembap](/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia) di dekat area basah akan lebih awet menghadapi kelembapan dapur harian.

## Tiga Bentuk Layout Dapur Mungil yang Paling Efisien

Berdasarkan bentuk ruang rumah tinggal kompak di perkotaan, ada tiga pilihan tata letak yang paling masuk akal diterapkan:

* **Layout Dapur Bentuk L (L-Shaped):** Pilihan paling ideal dan fleksibel untuk sudut ruangan mungil. Bak cuci diletakkan di satu dinding, sedangkan kompor dan kulkas berada di dinding tegak lurus lainnya, membentuk segitiga alami yang bebas halangan.

* **Layout Dapur Satu Dinding (Linear / Single-Wall):** Jika lebar ruangan kurang dari dua meter, segitiga kerja dapat diluruskan menjadi alur kerja berurutan: Kulkas -> Meja Persiapan Bahan -> Bak Cuci -> Meja Potong -> Kompor. Alur satu arah ini menjaga proses masak tetap tertib tanpa tabrakan.

* **Layout Dapur Dua Baris (Galley / Paralel):** Memanfaatkan dua dinding yang saling berhadapan di lorong sempit. Kompor dan bak cuci diletakkan di satu sisi, sedangkan kulkas dan lemari bumbu di sisi seberang, dengan menjaga koridor tengah tetap lapang.

## Menentukan Pilihan Terbaik untuk Rumahmu

Dapur yang nyaman tidak diukur dari seberapa mewah marmer atau seberapa luas ruangannya, melainkan dari seberapa lancar kamu bergerak saat menyiapkan hidangan hangat untuk keluarga.

Sebelum mulai memesan kabinet dapur (*kitchen set*), luangkan waktu sejenak untuk berdiri di ruang dapur kosongmu. Bayangkan gerakan tanganmu saat mengeluarkan telur dari kulkas, mencuci sayur di wastafel, hingga menyalakan api kompor.

Pilihlah bentuk tata letak yang paling selaras dengan kebiasaan memasak keluargamu dan luas ruang yang tersedia. Dengan penataan jarak yang cermat dan meja kerja yang ergonomis, dapur mungilmu akan menjadi tempat berkegiatan yang menyenangkan setiap hari.

<!-- FAQ_START -->
[
  {
    "question": "Apakah konsep segitiga kerja tetap bisa diterapkan di dapur lurus satu dinding (linear)?",
    "answer": "Bisa, tetapi polanya diubah dari segitiga menjadi garis kerja berurutan (work line). Urutannya harus searah: lemari es di ujung, diikuti meja persiapan basah, bak cuci piring, meja potong (minimal 60 cm), dan kompor di ujung lainnya agar alur kerja tidak bolak-balik."
  },
  {
    "question": "Berapa jarak minimal antara kompor gas dan bak cuci piring di dapur sempit?",
    "answer": "Jarak bersih minimal adalah 60 sentimeter. Jarak ini sangat krusial untuk mencegah percikan air menciprat ke wajan berisi minyak panas yang berbahaya, sekaligus menyediakan ruang kerja yang cukup untuk meletakkan talenan dan bumbu masakan."
  },
  {
    "question": "Berapa tinggi ideal meja dapur (countertop) untuk orang Indonesia?",
    "answer": "Ketinggian ideal untuk rata-rata postur orang Indonesia adalah antara 82 hingga 86 sentimeter dari permukaan lantai jadi. Menggunakan standar impor luar negeri (90-92 cm) sering kali menyebabkan pundak dan leher cepat tegang saat mengaduk masakan atau memotong bahan."
  },
  {
    "question": "Berapa lebar lorong minimal yang harus disisakan pada dapur bentuk dua baris (galley)?",
    "answer": "Lebar lorong bersih minimal adalah 90 sentimeter untuk satu juru masak, dan disarankan 105–120 sentimeter jika dapur sering digunakan oleh dua orang bersamaan agar pintu kabinet bawah dan pintu kulkas dapat terbuka penuh tanpa membentur dinding seberang."
  }
]
<!-- FAQ_END -->
`;

export const ARTICLE_10014_TAKEAWAYS = [
  'Segitiga kerja menghubungkan kulkas, bak cuci, dan kompor dengan total perimeter ideal 3,8 hingga 5,5 meter untuk dapur mungil.',
  'Tinggi meja dapur ergonomis orang Indonesia adalah 82 hingga 86 cm, bukan standar impor 90 hingga 92 cm yang memicu pegal.',
  'Wajib menyisakan meja persiapan minimal 60 cm di antara kompor dan bak cuci demi keamanan dan kenyamanan mengolah bahan.',
  'Lebar koridor sirkulasi minimal 90 cm menjamin pintu kulkas dan laci kabinet bawah dapat dibuka leluasa tanpa menghalangi gerak.'
];

// ============================================================================
// MAIN RUNNER
// ============================================================================

async function run() {
  console.log('================================================================');
  console.log('🚀 RUNNING CANONICAL EDITORIAL BATCH 2 PIPELINE');
  console.log('================================================================\n');

  const publishedSlugs = new Set([
    'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia',
    'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge',
    'atap-spandek-berisik-peredam-suara-panas-hujan',
    'dak-beton-bocor-waterproofing-cementitious-polyurethane',
    'dinding-retak-rambut-penyebab-plesteran-aci-solusi',
    'menata-denah-rumah-tumbuh-efisien-tahapan-struktur',
    'rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman'
  ]);

  // --------------------------------------------------------------------------
  // 1. ARTICLE #10013 PROCESSING & AUDIT
  // --------------------------------------------------------------------------
  console.log('>>> [PRIORITY 1] PROCESSING ARTICLE #10013 (Lantai SPC vs Vinyl)...');
  
  const polish10013 = applyNadiaDeterministicPolish(ARTICLE_10013_MANUSCRIPT);
  const content10013 = polish10013.polishedContent;
  const wordCount10013 = content10013.split(/\s+/).filter(Boolean).length;
  console.log(`  Polished manuscript: ${content10013.length} chars, ${wordCount10013} words.`);

  const jokoAudit10013 = auditJokoDraftReadability(content10013.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim());
  console.log(`  Joko Readability: ${jokoAudit10013.passed ? '✅ PASS' : '❌ FAIL'} (${jokoAudit10013.denseParagraphs.length} dense paragraphs)`);

  const nadiaAudit10013 = evaluateReaderVoice(content10013.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim(), {
    articleId: 10013,
    topic: 'Lantai SPC vs Vinyl (LVP)',
    contentFamily: 'comparison'
  });
  console.log(`  Nadia Reader Voice: ${nadiaAudit10013.decision} (Score: ${nadiaAudit10013.overallScore}/100)`);
  console.log(`    Warmth Tone: ${nadiaAudit10013.warmthChecklist.warm_advisory_tone} | Comparison Handoff: ${nadiaAudit10013.warmthChecklist.comparison_decision_handoff}`);

  const html10013 = await renderArticleMarkdownSafely(content10013);

  const dod10013 = evaluateArticleDoD({
    id: 12,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
    description: 'Perbandingan lantai SPC inti batu kapur vs vinyl LVP fleksibel untuk rumah tropis. Ketahanan panas matahari, kelembapan semen dasar, dan kenyamanan pijakan.',
    content_md: content10013,
    content_html: html10013,
    featured_image: null,
    image_alt: null,
    category_id: 3,
    author_id: 1,
    status: 'draft',
    manual_hold: 1,
    focus_keyword: 'perbedaan lantai spc dan vinyl',
    key_takeaways: ARTICLE_10013_TAKEAWAYS,
    approved_photos: {
      cover_approved: false,
      inline_approved_count: 0,
      total_inline_slots: 3
    },
    published_slugs_whitelist: publishedSlugs
  });

  console.log(`  Rina Gate A: ${dod10013.gateA.status} (Score: ${dod10013.gateA.score}%)`);
  dod10013.gateA.checks.forEach(c => console.log(`    [${c.status}] ${c.id}: ${c.message}`));
  console.log(`  Rina Gate B: ${dod10013.gateB.status} (Score: ${dod10013.gateB.score}%)`);
  console.log(`    Blocking reasons B: ${dod10013.gateB.blockingReasons.join('; ')}`);

  // Storyboard #10013
  const storyboard10013 = generateVisualStoryboard({
    id: 10013,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
    markdown: content10013
  });

  // Save to file
  const file10013 = path.join(BATCH2_DIR, 'article-02-lantai-spc-vs-vinyl.md');
  fs.writeFileSync(file10013, content10013, 'utf-8');

  // Update Staging D1 for #10013 (ID 12)
  console.log('  Updating Staging D1 for Article 12...');
  const escapeSql = (str) => String(str || '').replace(/'/g, "''");
  const sqlFile10013 = path.join(BATCH2_DIR, 'update_art12_staging.sql');
  fs.writeFileSync(sqlFile10013, `
UPDATE articles SET
  title = 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
  description = 'Perbandingan lantai SPC inti batu kapur vs vinyl LVP fleksibel untuk rumah tropis. Ketahanan panas matahari, kelembapan semen dasar, dan kenyamanan pijakan.',
  content_md = '${escapeSql(content10013)}',
  content_html = '${escapeSql(html10013)}',
  key_takeaways = '${escapeSql(JSON.stringify(ARTICLE_10013_TAKEAWAYS))}',
  focus_keyword = 'perbedaan lantai spc dan vinyl',
  featured_image = NULL,
  image_alt = NULL,
  status = 'draft',
  manual_hold = 1,
  manual_hold_reason = 'EDITORIAL_DRAFT_READY; Gate B blocked pending photo package approval',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 12;
  `.trim(), 'utf-8');

  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile10013}"`, { encoding: 'utf-8' });
  fs.unlinkSync(sqlFile10013);
  console.log('  ✅ Staging D1 updated for Article #10013 (ID 12).\n');


  // --------------------------------------------------------------------------
  // 2. ARTICLE #10014 PROCESSING & AUDIT
  // --------------------------------------------------------------------------
  console.log('>>> [PRIORITY 2] PROCESSING ARTICLE #10014 (Menata Dapur Segitiga Kerja)...');

  const polish10014 = applyNadiaDeterministicPolish(ARTICLE_10014_MANUSCRIPT);
  const content10014 = polish10014.polishedContent;
  const wordCount10014 = content10014.split(/\s+/).filter(Boolean).length;
  console.log(`  Polished manuscript: ${content10014.length} chars, ${wordCount10014} words.`);

  const jokoAudit10014 = auditJokoDraftReadability(content10014.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim());
  console.log(`  Joko Readability: ${jokoAudit10014.passed ? '✅ PASS' : '❌ FAIL'} (${jokoAudit10014.denseParagraphs.length} dense paragraphs)`);

  const nadiaAudit10014 = evaluateReaderVoice(content10014.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim(), {
    articleId: 10014,
    topic: 'Menata Dapur Segitiga Kerja untuk Rumah Mungil',
    contentFamily: 'explainer'
  });
  console.log(`  Nadia Reader Voice: ${nadiaAudit10014.decision} (Score: ${nadiaAudit10014.overallScore}/100)`);
  console.log(`    Warmth Tone: ${nadiaAudit10014.warmthChecklist.warm_advisory_tone} | Cultural Grounding: ${nadiaAudit10014.localCulturalChecklist.local_cultural_grounding}`);

  const html10014 = await renderArticleMarkdownSafely(content10014);

  const dod10014 = evaluateArticleDoD({
    id: 13,
    slug: 'menata-dapur-segitiga-kerja-rumah-mungil',
    title: 'Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien',
    description: 'Panduan menata segitiga kerja dapur rumah mungil: jarak ideal kompor, wastafel, kulkas, ergonomi tinggi meja, serta solusi layout L dan linear yang efisien.',
    content_md: content10014,
    content_html: html10014,
    featured_image: null,
    image_alt: null,
    category_id: 1, // Interior & Tata Ruang
    author_id: 1,
    status: 'draft',
    manual_hold: 1,
    focus_keyword: 'menata dapur segitiga kerja',
    key_takeaways: ARTICLE_10014_TAKEAWAYS,
    approved_photos: {
      cover_approved: false,
      inline_approved_count: 0,
      total_inline_slots: 3
    },
    published_slugs_whitelist: publishedSlugs
  });

  console.log(`  Rina Gate A: ${dod10014.gateA.status} (Score: ${dod10014.gateA.score}%)`);
  dod10014.gateA.checks.forEach(c => console.log(`    [${c.status}] ${c.id}: ${c.message}`));
  console.log(`  Rina Gate B: ${dod10014.gateB.status} (Score: ${dod10014.gateB.score}%)`);
  console.log(`    Blocking reasons B: ${dod10014.gateB.blockingReasons.join('; ')}`);

  // Storyboard #10014
  const storyboard10014 = generateVisualStoryboard({
    id: 10014,
    slug: 'menata-dapur-segitiga-kerja-rumah-mungil',
    title: 'Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien',
    markdown: content10014
  });

  // Save to file
  const file10014 = path.join(BATCH2_DIR, 'article-03-menata-dapur-segitiga-kerja.md');
  fs.writeFileSync(file10014, content10014, 'utf-8');

  // Insert to Staging D1 for #10014 (ID 13)
  console.log('  Ingesting Article #10014 to Staging D1 (ID 13)...');
  const sqlFile10014 = path.join(BATCH2_DIR, 'insert_art13_staging.sql');
  fs.writeFileSync(sqlFile10014, `
INSERT OR REPLACE INTO articles (
  id, slug, title, description, content_md, content_html, featured_image, image_alt,
  category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
  manual_hold, manual_hold_reason, created_at, updated_at
) VALUES (
  13,
  'menata-dapur-segitiga-kerja-rumah-mungil',
  'Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien',
  'Panduan menata segitiga kerja dapur rumah mungil: jarak ideal kompor, wastafel, kulkas, ergonomi tinggi meja, serta solusi layout L dan linear yang efisien.',
  '${escapeSql(content10014)}',
  '${escapeSql(html10014)}',
  NULL,
  NULL,
  1,
  1,
  'draft',
  5,
  '${escapeSql(JSON.stringify(ARTICLE_10014_TAKEAWAYS))}',
  'menata dapur segitiga kerja',
  1,
  'PENDING_OWNER_EDITORIAL_APPROVAL',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);
  `.trim(), 'utf-8');

  execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile10014}"`, { encoding: 'utf-8' });
  fs.unlinkSync(sqlFile10014);
  console.log('  ✅ Staging D1 inserted for Article #10014 (ID 13).\n');

  console.log('================================================================');
  console.log('🎉 BATCH 2 PROCESSING COMPLETE');
  console.log('================================================================');
}

run().catch(err => {
  console.error('Fatal error in batch 2 production:', err);
  process.exit(1);
});
