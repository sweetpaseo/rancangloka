import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { evaluateReaderVoice, applyNadiaDeterministicPolish } from '../../src/lib/editorial/nadia-reader-voice.ts';
import { auditJokoDraftReadability } from '../../src/lib/editorial/joko-prompt-builder.ts';
import { evaluateArticleDoD } from '../../src/lib/editorial/article-definition-of-done.ts';
import { renderArticleMarkdownSafely } from '../../src/lib/article/renderer.ts';

const BATCH2_DIR = 'scripts/content-bootstrap/batch-2-morning-production';

// ============================================================================
// CORRECTED ARTICLE #10013 MANUSCRIPT (SPC vs Vinyl)
// ============================================================================

export const CORRECTED_ARTICLE_10013_MD = `# Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?

Lantai SPC lebih tahan terhadap panas matahari dan perubahan bentuk, sedangkan lantai vinyl LVP menawarkan pijakan yang lebih empuk dan senyap. Kedua material ini sama-sama tahan air, tetapi perbedaan bahan inti di bagian dalamnya menentukan ketahanan lantai saat dipasang di iklim tropis Indonesia.

Tampilan motif kayu kian digemari pemilik rumah karena menghadirkan kehangatan visual tanpa kerepotan merawat parket kayu solid. Di toko material interior, kamu umumnya dihadapkan pada dua pilihan utama: *Stone Plastic Composite* (SPC) dan *Luxury Vinyl Plank* (LVP).

Sekilas, permukaan kedua jenis penutup lantai ini tampak serupa saat dipandang dari atas. Keduanya menggunakan lapisan gambar motif kayu beresolusi tinggi yang dilindungi lapisan bening transparan. 

Namun ketika dipasang di lantai rumah, perilaku kedua material ini sangat berbeda dalam menghadapi kelembapan semen dasar dan sengatan matahari siang.

## Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel

Perbedaan mendasar antara SPC dan LVP terletak pada komposisi bahan lapisan inti di bawah motif kayu.

Lantai LVP menggunakan inti berbahan dasar resin polivinil klorida (PVC) murni yang dicampur bahan pelunak (*plasticizer*). Komposisi ini membuat bilah vinyl terasa lentur, elastis, dan mudah ditekuk dengan tangan.

Sebaliknya, lantai SPC menggunakan inti komposit yang memadukan bubuk batu kapur alami (kalsium karbonat) dengan resin polimer PVC padat. Perpaduan batu kapur ini menciptakan papan inti yang sangat kaku, padat, dan kokoh saat dipegang.

Kepadatan inti batu kapur inilah yang membuat SPC memiliki stabilitas ukuran yang jauh lebih tinggi dibandingkan vinyl fleksibel saat terjadi perubahan suhu ruangan.

## Ketahanan Goresan: Memahami Lapisan Aus dan Standar ASTM F1700

Banyak anggapan keliru bahwa lantai yang lebih tebal otomatis lebih tahan gores. Faktanya, ketahanan aus permukaan lantai ditentukan oleh lapisan pelindung bening (*wear layer*) di bagian paling atas, bukan oleh tebal inti papannya.

Standar spesifikasi material ASTM F1700 (*Standard Specification for Solid Vinyl Floor Tile*) mengelompokkan ubin vinyl bermotif film dekoratif sebagai Class III (*Printed Film Tile*). Standar ini menguji parameter fisik dasar material, seperti ketahanan terhadap lekukan sisa, fleksibilitas, stabilitas dimensi, serta ketahanan terhadap paparan bahan kimia rumah tangga.

Perlu dicatat bahwa ASTM F1700 sendiri tidak membuat pembagian kaku bahwa ketebalan 0,3 milimeter otomatis khusus rumah tinggal dan 0,5 milimeter khusus area komersial. Angka-angka tersebut merupakan konvensi praktis industri penutup lantai dan panduan garansi dari masing-masing produsen.

Di pasaran, lapisan aus 0,3 milimeter (sekitar 12 mil) umumnya dianggap memadai oleh produsen untuk lalu lintas hunian keluarga biasa. Sementara itu, ketebalan 0,5 milimeter (sekitar 20 mil) atau lebih biasanya direkomendasikan jika ruangan dihuni hewan peliharaan aktif atau sering dilalui alas kaki luar ruangan.

Baik pada SPC maupun LVP, pastikan kamu memeriksa lembar data teknis (*technical data sheet*) dari produsen untuk melihat ketebalan lapisan aus ini, bukan hanya mengandalkan ketebalan total bilah.

## Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis

Salah satu tantangan terbesar lantai interior di Indonesia adalah paparan sinar matahari langsung yang menembus bukaan jendela atau pintu kaca geser. Ruangan dengan [kusen aluminium tahan lembap](/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia) berukuran besar sering kali meneruskan radiasi termal yang cukup tinggi ke lantai.

Ketika sinar matahari siang mengenai lantai melalui bukaan kaca, suhu permukaan bilah lantai bisa melonjak tajam akibat efek rumah kaca. Di titik inilah karakteristik termal kedua material mulai terlihat berbeda.

Lantai vinyl LVP yang elastis memiliki sifat pemuaian termal yang relatif lebih tinggi. Saat terkena panas terik secara terus-menerus tanpa tirai peneduh, bilah vinyl berisiko memuai, melengkung di bagian tepi, atau terangkat (*buckling*) dari lantai semen.

Sebaliknya, inti batu kapur pada SPC memiliki koefisien muai termal yang lebih rendah sehingga lebih stabil terhadap panas matahari. Kendati demikian, sebagian besar produsen SPC tetap menetapkan batas rekomendasi suhu permukaan, yang umumnya dibatasi di bawah 50 derajat Celsius pada petunjuk teknis produk.

Selain itu, produsen umumnya mewajibkan penyediaan celah muai (*expansion gap*) di sekeliling perimeter dinding (biasanya berkisar 6 hingga 10 milimeter, tergantung rekomendasi merek dan luas ruangan). Celah muai ini kemudian ditutup rapi dengan plint (*skirting board*) agar papan bebas memuai tanpa saling mengunci.

## Kelembapan Lantai Dasar dan Pengujian ASTM F2170

Lantai dasar rumah di Indonesia sering kali bersentuhan langsung dengan tanah yang memiliki tingkat kelembapan uap air tinggi. Pemilik rumah yang berupaya [mengendalikan kelembapan ruangan](/jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge) perlu memperhatikan kondisi pelat lantai beton ini.

Meskipun bilah SPC dan LVP sama-sama tahan air dan tidak lapuk dimakan rayap, cara pemasangannya menentukan ketahanan terhadap uap lembap dari pelat semen dasar.

Metode uji ASTM F2170 (*Standard Test Method for Determining Relative Humidity in Concrete Floor Slabs Using in situ Probes*) adalah prosedur standar industri untuk mengukur kelembapan relatif (*relative humidity* / RH) di dalam pelat beton menggunakan probe khusus. Standar ini berfungsi sebagai metode pengukuran objektif, bukan penetap batas tunggal untuk semua jenis lantai.

Batas toleransi kelembapan semen ditentukan oleh masing-masing produsen lantai dan produsen lem perekat. Pada petunjuk teknis produk, batas kelembapan untuk sistem lem sering kali dibatasi pada kisaran 75 hingga 85 persen RH, kecuali jika menggunakan primer khusus. Jika uap air tanah melampaui toleransi lem, ada risiko lembaran vinyl berperekat (*glue-down*) terlepas atau menggelembung.

Sementara itu, lantai SPC umumnya dipasang dengan sistem terapung (*floating click-lock*) tanpa lem di atas lapisan busa dan lembaran plastik penahan uap (*polyethylene vapor barrier*). Sistem pasang tanpa lem ini membuat lantai SPC lebih toleran terhadap uap lembap dari lantai dasar, selama kelembapan tersebut bukan berupa rembesan air aktif yang menggenang.

## Kenyamanan Pijakan dan Toleransi Kerataan Lantai Dasar

Meskipun SPC unggul dalam hal kekakuan dan ketahanan panas, LVP tetap memiliki kelebihan tersendiri dalam hal kenyamanan sentuhan telapak kaki.

Karena bahannya lentur, lantai vinyl LVP terasa lebih empuk, hangat, dan senyap saat diinjak tanpa alas kaki. Langkah kaki di atas vinyl tidak menghasilkan bunyi ketukan keras, menjadikannya pilihan nyaman untuk kamar tidur atau ruang kerja yang tenang.

Namun, kekakuan papan SPC menuntut satu syarat penting: lantai plesteran semen di bawahnya harus benar-benar rata.

Buku petunjuk pemasangan dari sebagian besar pabrikan lantai *click-lock* menetapkan batas toleransi kerataan tertentu, yang umumnya berkisar antara 2 hingga 3 milimeter per rentang panjang dua meter. 

Kesalahan umum pemasangan yang paling sering dijumpai adalah memaksakan pemasangan di atas semen bergelombang tanpa perataan kompon (*self-leveling underlayment*). Kondisi ini memicu risiko kegagalan sambungan lidah-alur SPC yang menerima tekanan lentur berlebih dan patah seiring waktu.

## Panduan Memilih Sesuai Kondisi Ruangan di Rumahmu

Agar keputusan renovasimu tepat sasaran dan hemat biaya perawatan, pertimbangkan panduan kondisi ruang berikut:

* **Pilih Lantai SPC jika:** Ruangan berada di lantai dasar atau memiliki bukaan kaca lebar yang terpapar matahari siang. Pilihan ini juga tepat jika kamu menginginkan pemasangan bersih tanpa bau lem menyengat, dengan catatan lantai semen dasarmu sudah dipastikan rata.

* **Pilih Lantai Vinyl LVP jika:** Ruangan berada di lantai atas yang teduh dan kering. Pilihan ini ideal jika kamu memprioritaskan pijakan empuk dan kedap suara, serta bersedia memastikan aplikasi lem dilakukan sesuai toleransi kelembapan semen.

Sebagai contoh skenario, bagi pemilik rumah dua lantai, lantai atas yang kering dan beralas semen rata merupakan lokasi ideal untuk menikmati kenyamanan senyap vinyl LVP. Sebaliknya, untuk area lantai dasar atau ruang keluarga yang dekat bukaan teras, SPC menjadi pilihan yang lebih stabil menghadapi sengatan matahari siang.

Pada akhirnya, keputusan terbaik tetap kembali ke kondisi nyata lantai rumahmu dan bagaimana ruangan tersebut akan kamu gunakan setiap hari. Pilihlah solusi yang paling masuk akal untuk kenyamanan keluargamu, dengan memastikan persiapan lantai semen dasar dan spesifikasi lembar data teknis produsen dipatuhi dengan baik.

<!-- FAQ_START -->
[
  {
    "question": "Apakah lantai SPC benar-benar 100 persen tahan air dan aman dari banjir?",
    "answer": "Secara material, inti komposit batu kapur SPC memang kedap air dan tidak akan melengkung saat terkena air. Namun, air yang menggenang di atasnya tetap dapat merembes melalui celah sambungan ke pelat semen di bawahnya, sehingga pengeringan menyeluruh tetap diperlukan agar tidak memicu bau apek atau jamur."
  },
  {
    "question": "Apakah standar ASTM F1700 mewajibkan ketebalan wear layer tertentu untuk rumah tinggal?",
    "answer": "Tidak. Standar ASTM F1700 mengatur spesifikasi dan metode uji fisik ubin vinyl (termasuk Class III printed film tile), tetapi tidak membagi ketebalan 0,3 mm atau 0,5 mm secara kaku antara rumah tinggal dan komersial. Angka ketebalan tersebut merupakan konvensi industri dan spesifikasi garansi dari masing-masing produsen."
  },
  {
    "question": "Mengapa lantai click-lock SPC membutuhkan lantai semen yang benar-benar rata?",
    "answer": "Karena bilah SPC kaku dan mengandalkan sistem pengunci mekanis lidah-alur. Sebagian besar pabrikan mensyaratkan deviasi kerataan maksimal 2–3 mm per rentang 2 meter agar sambungan pengunci tidak menerima tekanan lentur berlebih yang dapat menyebabkan sambungan patah saat diinjak."
  },
  {
    "question": "Apa fungsi pengujian ASTM F2170 sebelum pemasangan lantai vinyl?",
    "answer": "ASTM F2170 adalah metode uji standar untuk mengukur kelembapan relatif (RH) di bagian dalam pelat beton menggunakan probe in-situ. Hasil uji ini dicocokkan dengan batas toleransi kelembapan pada lembar data teknis lem atau sistem lantai yang ditentukan oleh produsen terkait."
  }
]
<!-- FAQ_END -->
`;

export const CORRECTED_ARTICLE_10013_TAKEAWAYS = [
  'SPC memiliki inti batu kapur padat yang lebih stabil terhadap fluktuasi panas matahari langsung.',
  'Vinyl LVP memiliki inti polimer fleksibel yang terasa lebih empuk dan senyap saat diinjak tanpa alas kaki.',
  'Ketahanan gores ditentukan oleh ketebalan lapisan aus bening (wear layer) sesuai spesifikasi pabrikan, bukan tebal total papan.',
  'Uji ASTM F2170 mengukur kelembapan beton secara objektif untuk memastikan kesesuaian dengan batas toleransi lem atau underlayment produsen.'
];

export const CORRECTED_ARTICLE_10013_DESCRIPTION = 'Perbandingan lantai SPC inti batu kapur vs vinyl LVP fleksibel untuk rumah tropis. Memahami lapisan aus, kelembapan semen dasar, dan panduan memilih.';


// ============================================================================
// CORRECTED ARTICLE #10014 MANUSCRIPT (Kitchen Work Triangle)
// ============================================================================

export const CORRECTED_ARTICLE_10014_MD = `# Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien

Menata dapur mungil bukan berarti memaksakan kitchen set besar, melainkan merancang alur gerak yang ringkas antara tempat simpan bahan, tempat cuci, dan kompor. Dengan menerapkan prinsip segitiga kerja yang tepat, kegiatan memasak sehari-hari terasa lebih ringan dan tidak menguras tenaga.

Banyak pemilik rumah mungil mengeluhkan dapur yang terasa sumpek dan melelahkan saat digunakan menyiapkan makan malam keluarga. Piring kotor sering menumpuk di dekat wajan panas, sementara pintu lemari pendingin kerap membentur punggung orang yang sedang mencuci sayur.

Masalah tersebut umumnya bukan semata-mata karena ukuran ruang yang terbatas, melainkan karena urutan tata letak perangkat dapur yang saling bersilangan.

Untuk mengatasi kerepotan ini, perancang interior mengenal konsep klasik yang disebut *Kitchen Work Triangle* atau segitiga kerja dapur.

## Tiga Titik Pusat Kegiatan dalam Segitiga Kerja

Segitiga kerja membagi dapur ke dalam tiga titik kegiatan utama: area penyimpanan dingin (kulkas), area pembersihan dan persiapan basah (bak cuci piring), serta area pengolahan panas (kompor).

Alur kegiatan memasak selalu mengikuti ritme alami. Kamu mengambil bahan mentah dari kulkas, membawanya ke wastafel untuk dicuci dan dikupas di meja persiapan, lalu memasukkannya ke wajan di atas kompor.

Ketika ketiga titik ini dihubungkan dengan garis imajiner, terbentuklah pola segitiga yang menjadi jalur sirkulasi utama juru masak.

Tujuan utama dari penataan ini adalah memperpendek langkah kaki agar kamu tidak perlu bolak-balik melintasi ruangan sambil membawa panci panas atau bahan makanan basah.

## Panduan Dimensi Segitiga Kerja dan Rujukan Standar NKBA

Asosiasi perancang dapur internasional (*National Kitchen and Bath Association* atau NKBA) menetapkan pedoman perencanaan dapur yang sering dijadikan acuan ergonomi global.

Dalam pedoman perencanaan NKBA (khususnya *Guideline 3: Distance Between Work Centers*), total keliling ketiga sisi segitiga kerja disarankan berada di rentang 12 hingga 26 kaki, atau setara sekitar 3,7 meter hingga 7,9 meter. Selain itu, panjang masing-masing sisi segitiga idealnya tidak kurang dari 4 kaki (sekitar 1,2 meter) dan tidak melebihi 9 kaki (sekitar 2,7 meter).

Angka 1,2 meter berfungsi sebagai batas nyaman agar meja kerja di antara kedua perangkat tidak terlalu sempit. Sementara batas 2,7 meter mencegah jarak antar-titik menjadi terlalu jauh dan melelahkan.

Dalam perkembangan desain dapur modern, NKBA dan para praktisi arsitektur memandang segitiga kerja sebagai panduan dasar yang fleksibel. Pada rumah kompak perkotaan, pendekatan zona kerja fungsional (*work zones*) sering diterapkan untuk menyesuaikan keterbatasan denah.

Di rumah mungil tipe 36 atau 45 di Indonesia, total keliling segitiga ini umumnya menyesuaikan ruang yang ada, sering kali berada di kisaran 3,5 meter hingga 5,0 meter. Rentang ini sangat wajar dan praktis untuk jangkauan satu orang juru masak di lahan terbatas.

## Ergonomi Meja Dapur: Menyesuaikan Tinggi Meja dengan Postur Pengguna

Tinggi meja kerja dapur (*countertop*) sebaiknya dirancang berdasarkan kenyamanan tubuh pengguna utama, bukan semata-mata mengikuti modul furnitur pabrikan.

Prinsip ergonomi yang berlaku umum menyarankan tinggi permukaan meja kerja berada sekitar 10 hingga 15 sentimeter di bawah siku tangan saat kamu berdiri tegak dengan siku ditekuk 90 derajat. Pengukuran individual ini menjadi patokan paling akurat untuk mencegah ketegangan otot bahu dan punggung saat memotong bahan atau mengaduk masakan.

Sebagai gambaran praktis, bagi pengguna dengan postur tubuh sekitar 150 hingga 165 sentimeter, rentang ketinggian meja sekitar 82 hingga 86 sentimeter dari lantai sering terasa lebih pas. Hal ini menjelaskan mengapa modul kabinet impor setinggi 90 sentimeter kerap terasa melelahkan.

Sebaliknya, bagi juru masak yang bertubuh lebih tinggi (170 sentimeter ke atas), ketinggian meja 88 hingga 92 sentimeter justru akan jauh lebih ergonomis untuk mencegah punggung bungkuk saat beraktivitas.

Untuk kedalaman meja kerja dapur, ukuran 60 sentimeter menjadi standar praktis yang umum digunakan. Kedalaman ini memberikan ruang pas untuk menanam kompor gas dua tungku atau bak cuci piring tanpa menyita terlalu banyak koridor ruangan.

## Jarak Aman dan Kenyamanan Antara Kompor dan Bak Cuci Piring

Meletakkan kompor tepat bersebelahan dengan bak cuci piring (*sink*) tanpa bidang meja pemisah adalah tata letak yang kurang nyaman dan berisiko.

Cipratan air dari keran wastafel dapat mengenai wajan yang berisi minyak goreng panas dan memicu letupan api. Selain itu, ketiadaan bidang meja membuat juru masak tidak memiliki tempat untuk menaruh talenan saat menyiapkan bahan masakan.

Dalam praktik perancangan interior dapur, menyediakan meja persiapan selebar minimal 60 sentimeter di antara bak cuci dan kompor merupakan rekomendasi yang sangat dianjurkan. Bidang meja ini berfungsi ganda: sebagai zona pemisah cipratan air sekaligus area kerja untuk memotong sayuran sebelum masuk ke wajan.

Jika ruang dapur mungilmu sangat sempit sehingga jarak 60 sentimeter sulit tercapai penuh, kamu bisa mempertimbangkan solusi adaptif. Misalnya dengan menggunakan talenan penutup bak cuci (*sink cover board*) untuk memperluas area kerja saat kompor menyala, atau memasang panel pelindung cipratan (*splash guard*) di sisi wajan.

Jika dinding dapur berhadapan langsung dengan area luar, rancanglah [aliran ventilasi silang alami](/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman) agar asap tumisan cepat terbuang keluar tanpa mengotori plafon.

## Membedakan Jalur Sirkulasi Lewat dan Area Kerja Memasak

Kelancaran aktivitas di dapur sangat dipengaruhi oleh ketersediaan ruang gerak di depan meja kabinet. Standar perencanaan dapur membedakan dua jenis jalur sirkulasi:

* **Lorong Sirkulasi Umum (*Walkway*):** Merupakan jalur lintasan yang dilewati orang untuk sekadar berjalan melintasi dapur. Pedoman NKBA menyarankan lebar bersih minimal 36 inci atau sekitar 91 sentimeter untuk jalur lewat ini.

* **Lorong Area Kerja Memasak (*Work Aisle*):** Merupakan ruang kerja di antara meja dapur dan kabinet atau dinding di seberangnya, tempat juru masak berdiri, membuka laci, dan membungkuk. Untuk kenyamanan optimal, NKBA merekomendasikan lebar bersih minimal 42 inci (sekitar 106 sentimeter) untuk satu juru masak, dan 48 inci (sekitar 122 sentimeter) jika dapur digunakan lebih dari satu orang secara bersamaan.

Di dapur rumah mungil Indonesia yang lebarnya terbatas (misalnya lebar ruangan hanya 1,8 hingga 2,2 meter), mencapai lorong kerja 106 sentimeter tentu menuntut kompromi tata letak. Lebar lorong bersih 90 sentimeter kerap menjadi kompromi yang dapat diterima untuk dapur satu juru masak, asalkan bukaan pintu kabinet bawah dan laci tidak bertubrukan langsung dengan dinding atau perabot seberang.

Perhatikan pula arah bukaan pintu kulkas agar mengayun ke arah luar segitiga kerja, serta sediakan area meja pendaratan belanjaan (*landing space*) di dekat kulkas. Pemasangan [material kusen tahan lembap](/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia) pada jendela dapur basah juga akan membantu menjaga keawetan ruang dalam jangka panjang.

## Tiga Bentuk Layout Dapur Mungil yang Paling Efisien

Berdasarkan bentuk ruang rumah tinggal kompak di perkotaan, ada tiga pilihan tata letak yang paling masuk akal diterapkan:

* **Layout Dapur Bentuk L (L-Shaped):** Pilihan paling ideal dan fleksibel untuk sudut ruangan mungil. Bak cuci diletakkan di satu dinding, sedangkan kompor dan kulkas berada di dinding tegak lurus lainnya, membentuk segitiga alami yang bebas halangan.

* **Layout Dapur Satu Dinding (Linear / Single-Wall):** Jika lebar ruangan sempit atau memanjang, segitiga kerja dapat diluruskan menjadi alur kerja berurutan: Kulkas -> Meja Persiapan Bahan -> Bak Cuci -> Meja Potong -> Kompor. Alur satu arah ini menjaga proses masak tetap tertib tanpa tabrakan.

* **Layout Dapur Dua Baris (Galley / Paralel):** Memanfaatkan dua dinding yang saling berhadapan di lorong sempit. Kompor dan bak cuci diletakkan di satu sisi, sedangkan kulkas dan lemari bumbu di sisi seberang, dengan menjaga koridor tengah tetap lapang.

## Menentukan Pilihan Terbaik untuk Rumahmu

Dapur yang nyaman tidak diukur dari seberapa mewah marmer atau seberapa luas ruangannya, melainkan dari seberapa lancar kamu bergerak saat menyiapkan hidangan hangat untuk keluarga.

Sebelum mulai memesan kabinet dapur (*kitchen set*), luangkan waktu sejenak untuk berdiri di ruang dapur kosongmu. Ukurlah tinggi sikumu untuk menentukan ketinggian meja yang pas, dan bayangkan alur gerakmu dari kulkas menuju wastafel hingga kompor.

Pilihlah bentuk tata letak yang paling selaras dengan kebiasaan memasak keluargamu dan luas ruang yang tersedia. Dengan penataan jarak yang cermat dan meja kerja yang ergonomis, dapur mungilmu akan menjadi tempat berkegiatan yang menyenangkan setiap hari.

<!-- FAQ_START -->
[
  {
    "question": "Berapa jarak total segitiga kerja dapur yang direkomendasikan oleh pedoman NKBA?",
    "answer": "Pedoman NKBA (Guideline 3) menyarankan total keliling ketiga sisi segitiga kerja berada di antara 12 hingga 26 kaki (sekitar 3,7 hingga 7,9 meter), dengan masing-masing sisi tidak kurang dari 1,2 meter dan tidak lebih dari 2,7 meter. Pada dapur rumah mungil, total keliling sering disesuaikan menjadi 3,5 hingga 5,0 meter."
  },
  {
    "question": "Bagaimana cara menentukan tinggi meja dapur yang paling tepat untuk tubuh saya?",
    "answer": "Ukur jarak sekitar 10 hingga 15 sentimeter di bawah siku tangan saat kamu berdiri tegak dengan siku ditekuk 90 derajat. Angka ini adalah tinggi meja kerja idealmu. Untuk postur 150–165 cm, tinggi meja sering jatuh di kisaran 82–86 cm, sementara untuk postur di atas 170 cm sering memerlukan 88–92 cm."
  },
  {
    "question": "Apa perbedaan antara lorong sirkulasi (walkway) dan lorong kerja memasak (work aisle)?",
    "answer": "Walkway adalah jalur umum untuk sekadar melintas di dapur (disarankan minimal 91 cm oleh NKBA). Sedangkan work aisle adalah ruang tempat juru masak beraktivitas di depan meja kerja dan laci (disarankan minimal 106 cm untuk satu juru masak, dan 122 cm untuk dua juru masak)."
  },
  {
    "question": "Apakah jarak 60 cm antara kompor dan bak cuci piring merupakan aturan wajib?",
    "answer": "Jarak 60 cm adalah rekomendasi perancangan praktis dan fungsional yang sangat dianjurkan untuk kenyamanan memotong bahan dan mencegah percikan air ke minyak panas. Pada dapur yang sangat sempit di mana 60 cm tidak tercapai, solusi adaptif seperti talenan penutup bak cuci atau sekat pelindung dapat digunakan."
  }
]
<!-- FAQ_END -->
`;

export const CORRECTED_ARTICLE_10014_TAKEAWAYS = [
  'Pedoman NKBA menyarankan total keliling segitiga kerja 3,7 hingga 7,9 meter, yang pada rumah mungil disesuaikan menjadi 3,5 hingga 5,0 meter.',
  'Tinggi meja dapur ergonomis bersifat individual, diukur 10–15 cm di bawah siku tangan ditekuk (umumnya 82–86 cm untuk postur sedang).',
  'Meja pemisah minimal 60 cm antara kompor dan bak cuci adalah rekomendasi praktis untuk keamanan percikan dan area memotong.',
  'Standar NKBA membedakan lorong sirkulasi lewat (minimal 91 cm) dengan lorong kerja memasak (ideal 106 cm untuk satu juru masak).'
];

export const CORRECTED_ARTICLE_10014_DESCRIPTION = 'Panduan menata segitiga kerja dapur rumah mungil: jarak ideal NKBA, ergonomi tinggi meja berbasis postur, serta tips layout L dan linear yang efisien.';


// ============================================================================
// MAIN EXECUTION FUNCTION
// ============================================================================

export async function executeTargetedCorrections() {
  console.log('================================================================');
  console.log('🚀 EXECUTING TARGETED EDITORIAL CORRECTIONS (BATCH 2)');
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
  // 1. ARTICLE #10013 CORRECTIONS & AUDIT
  // --------------------------------------------------------------------------
  console.log('>>> [1/2] AUDITING & UPDATING ARTICLE #10013 (Lantai SPC vs Vinyl)...');

  const polish10013 = applyNadiaDeterministicPolish(CORRECTED_ARTICLE_10013_MD);
  const content10013 = polish10013.polishedContent;
  const wordCount10013 = content10013.split(/\s+/).filter(Boolean).length;
  const hash10013 = crypto.createHash('sha256').update(content10013, 'utf-8').digest('hex');
  console.log(`  Word count: ${wordCount10013} words | SHA-256: ${hash10013}`);

  const joko10013 = auditJokoDraftReadability(content10013.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim());
  console.log(`  Joko Readability: ${joko10013.passed ? '✅ PASS' : '❌ FAIL'} (${joko10013.denseParagraphs.length} dense paragraphs)`);

  const nadia10013 = evaluateReaderVoice(content10013.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim(), {
    articleId: 10013,
    topic: 'Lantai SPC vs Vinyl (LVP)',
    contentFamily: 'comparison'
  });
  console.log(`  Nadia Reader Voice: ${nadia10013.decision} (Score: ${nadia10013.overallScore}/100)`);

  const html10013 = await renderArticleMarkdownSafely(content10013);

  const dod10013 = evaluateArticleDoD({
    id: 12,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
    description: CORRECTED_ARTICLE_10013_DESCRIPTION,
    content_md: content10013,
    content_html: html10013,
    featured_image: null,
    image_alt: null,
    category_id: 3,
    author_id: 1,
    status: 'draft',
    manual_hold: 1,
    focus_keyword: 'perbedaan lantai spc dan vinyl',
    key_takeaways: CORRECTED_ARTICLE_10013_TAKEAWAYS,
    approved_photos: {
      cover_approved: false,
      inline_approved_count: 0,
      total_inline_slots: 3
    },
    published_slugs_whitelist: publishedSlugs
  });
  console.log(`  Rina Gate A: ${dod10013.gateA.status} (Score: ${dod10013.gateA.score}%)`);
  dod10013.gateA.checks.forEach(c => console.log(`    [${c.status}] ${c.id}: ${c.message}`));
  console.log(`  Rina Gate B: ${dod10013.gateB.status} (Score: ${dod10013.gateB.score}%) - Expected hold on photos.`);

  // Save corrected markdown to file
  const file10013 = path.join(BATCH2_DIR, 'article-02-lantai-spc-vs-vinyl.md');
  fs.writeFileSync(file10013, content10013, 'utf-8');

  // Update in Staging D1 (in-place update, preserving ID 12)
  console.log('  Persisting corrected draft in Staging D1 (ID 12)...');
  const escapeSql = (str) => String(str || '').replace(/'/g, "''");
  const sqlFile10013 = path.join(BATCH2_DIR, 'update_art12_targeted.sql');
  fs.writeFileSync(sqlFile10013, `
UPDATE articles SET
  title = 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
  description = '${escapeSql(CORRECTED_ARTICLE_10013_DESCRIPTION)}',
  content_md = '${escapeSql(content10013)}',
  content_html = '${escapeSql(html10013)}',
  key_takeaways = '${escapeSql(JSON.stringify(CORRECTED_ARTICLE_10013_TAKEAWAYS))}',
  focus_keyword = 'perbedaan lantai spc dan vinyl',
  featured_image = NULL,
  image_alt = NULL,
  status = 'draft',
  manual_hold = 1,
  manual_hold_reason = 'EDITORIAL_DRAFT_READY; Gate B blocked pending photo package approval',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 12;
  `.trim(), 'utf-8');

  // Retrying wrangler execute with safety fallback
  let retry10013 = 0;
  while (retry10013 < 3) {
    try {
      execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile10013}"`, { encoding: 'utf-8' });
      break;
    } catch (e) {
      retry10013++;
      console.log(`    Retry ${retry10013} updating D1 ID 12...`);
      if (retry10013 >= 3) throw e;
    }
  }
  fs.unlinkSync(sqlFile10013);
  console.log('  ✅ Staging D1 updated for Article #10013.\n');


  // --------------------------------------------------------------------------
  // 2. ARTICLE #10014 CORRECTIONS & AUDIT
  // --------------------------------------------------------------------------
  console.log('>>> [2/2] AUDITING & UPDATING ARTICLE #10014 (Menata Dapur Segitiga Kerja)...');

  const polish10014 = applyNadiaDeterministicPolish(CORRECTED_ARTICLE_10014_MD);
  const content10014 = polish10014.polishedContent;
  const wordCount10014 = content10014.split(/\s+/).filter(Boolean).length;
  const hash10014 = crypto.createHash('sha256').update(content10014, 'utf-8').digest('hex');
  console.log(`  Word count: ${wordCount10014} words | SHA-256: ${hash10014}`);

  const joko10014 = auditJokoDraftReadability(content10014.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim());
  console.log(`  Joko Readability: ${joko10014.passed ? '✅ PASS' : '❌ FAIL'} (${joko10014.denseParagraphs.length} dense paragraphs)`);

  const nadia10014 = evaluateReaderVoice(content10014.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '').trim(), {
    articleId: 10014,
    topic: 'Menata Dapur Segitiga Kerja untuk Rumah Mungil',
    contentFamily: 'explainer'
  });
  console.log(`  Nadia Reader Voice: ${nadia10014.decision} (Score: ${nadia10014.overallScore}/100)`);

  const html10014 = await renderArticleMarkdownSafely(content10014);

  const dod10014 = evaluateArticleDoD({
    id: 13,
    slug: 'menata-dapur-segitiga-kerja-rumah-mungil',
    title: 'Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien',
    description: CORRECTED_ARTICLE_10014_DESCRIPTION,
    content_md: content10014,
    content_html: html10014,
    featured_image: null,
    image_alt: null,
    category_id: 1,
    author_id: 1,
    status: 'draft',
    manual_hold: 1,
    focus_keyword: 'menata dapur segitiga kerja',
    key_takeaways: CORRECTED_ARTICLE_10014_TAKEAWAYS,
    approved_photos: {
      cover_approved: false,
      inline_approved_count: 0,
      total_inline_slots: 3
    },
    published_slugs_whitelist: publishedSlugs
  });
  console.log(`  Rina Gate A: ${dod10014.gateA.status} (Score: ${dod10014.gateA.score}%)`);
  dod10014.gateA.checks.forEach(c => console.log(`    [${c.status}] ${c.id}: ${c.message}`));
  console.log(`  Rina Gate B: ${dod10014.gateB.status} (Score: ${dod10014.gateB.score}%) - Expected hold on photos.`);

  // Save corrected markdown to file
  const file10014 = path.join(BATCH2_DIR, 'article-03-menata-dapur-segitiga-kerja.md');
  fs.writeFileSync(file10014, content10014, 'utf-8');

  // Update in Staging D1 (in-place update, preserving ID 13)
  console.log('  Persisting corrected draft in Staging D1 (ID 13)...');
  const sqlFile10014 = path.join(BATCH2_DIR, 'update_art13_targeted.sql');
  fs.writeFileSync(sqlFile10014, `
UPDATE articles SET
  title = 'Menata Dapur Segitiga Kerja untuk Rumah Mungil: Panduan Efisien',
  description = '${escapeSql(CORRECTED_ARTICLE_10014_DESCRIPTION)}',
  content_md = '${escapeSql(content10014)}',
  content_html = '${escapeSql(html10014)}',
  key_takeaways = '${escapeSql(JSON.stringify(CORRECTED_ARTICLE_10014_TAKEAWAYS))}',
  focus_keyword = 'menata dapur segitiga kerja',
  featured_image = NULL,
  image_alt = NULL,
  status = 'draft',
  manual_hold = 1,
  manual_hold_reason = 'EDITORIAL_DRAFT_READY; Gate B blocked pending photo package approval',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 13;
  `.trim(), 'utf-8');

  // Retrying wrangler execute with safety fallback
  let retry10014 = 0;
  while (retry10014 < 3) {
    try {
      execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile10014}"`, { encoding: 'utf-8' });
      break;
    } catch (e) {
      retry10014++;
      console.log(`    Retry ${retry10014} updating D1 ID 13...`);
      if (retry10014 >= 3) throw e;
    }
  }
  fs.unlinkSync(sqlFile10014);
  console.log('  ✅ Staging D1 updated for Article #10014.\n');

  console.log('================================================================');
  console.log('🎉 TARGETED EDITORIAL CORRECTIONS COMPLETE');
  console.log('================================================================');

  return {
    art10013: {
      wordCount: wordCount10013,
      hash: hash10013,
      joko: joko10013.passed,
      nadia: nadia10013.decision,
      gateA: dod10013.gateA.status,
      gateAScore: dod10013.gateA.score
    },
    art10014: {
      wordCount: wordCount10014,
      hash: hash10014,
      joko: joko10014.passed,
      nadia: nadia10014.decision,
      gateA: dod10014.gateA.status,
      gateAScore: dod10014.gateA.score
    }
  };
}

// Only execute when run directly from CLI
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  executeTargetedCorrections().catch(err => {
    console.error('Fatal execution error:', err);
    process.exit(1);
  });
}
