import { evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';
import { evaluateReaderVoice, executeNadiaReaderVoiceEdit } from '../../src/lib/editorial/nadia-reader-voice.ts';
import { marked } from 'marked';
import crypto from 'node:crypto';

export const JAPANDI_V3_REWRITTEN_MARKDOWN = `# Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang

Japandi adalah gaya desain rumah yang menggabungkan kesederhanaan khas Jepang dengan kenyamanan gaya Skandinavia. Ciri utamanya adalah ruangan yang rapi, warna-warna lembut, furnitur simpel, dan penggunaan bahan alami seperti kayu.

Ketika melangkah masuk ke dalam rumah bergaya Japandi, Anda akan langsung merasakan suasana yang tenang dan menyambut. Lantai kayu yang hangat di telapak kaki, sofa empuk berbalut kain linen netral, serta meja kopi rendah tanpa tumpukan barang yang mengganggu mata. Ruangan tidak terasa dingin seperti galeri pameran seni, tetapi juga tidak sesak oleh barang-barang yang tidak perlu.

Gaya ini menjadi pilihan populer bagi banyak pemilik rumah karena menawarkan keseimbangan yang pas: tampil bersih dan teratur tanpa mengorbankan rasa nyaman saat ditinggali setiap hari bersama keluarga.

## Akar Filosofis: Pertemuan Tradisi Jepang dan Skandinavia

Meskipun terpisah ribuan kilometer di peta dunia, kebudayaan Jepang dan Skandinavia memiliki pandangan yang sangat mirip dalam memandang rumah tinggal. Keduanya percaya bahwa hunian terbaik adalah tempat yang menenangkan pikiran dan merayakan keindahan alami apa adanya.

Dari Jepang, gaya ini meminjam filosofi *wabi-sabi*, yaitu apresiasi terhadap keindahan alami yang bersahaja dan tidak dibuat-buat. Di dalam rumah, wabi-sabi terlihat dari serat kayu jati yang dibiarkan terlihat teksturnya, keramik gerabah dengan permukaan doff, atau anyaman bambu yang menampilkan keaslian bahan.

Sementara dari kawasan Skandinavia, hadir konsep *hygge*, yaitu kehangatan dan rasa nyaman yang tercipta saat menikmati waktu di rumah. Sentuhan ini hadir lewat bantal kursi yang empuk, selimut rajut yang hangat saat bersantai di malam hari, serta perabot fungsional yang memang dirancang untuk memudahkan aktivitas harian.

Perpaduan kedua tradisi ini saling melengkapi dengan rapi. Kesederhanaan Jepang mencegah ruangan menjadi terlalu penuh dengan pajangan, sementara kehangatan Skandinavia memastikan ruangan tetap terasa ramah dan tidak terkesan kaku.

## Menata Palet Warna: Rumus 60-30-10 yang Menenangkan

Salah satu daya tarik utama dari interior Japandi adalah palet warnanya yang lembut dan tidak melelahkan mata. Untuk menciptakan komposisi warna yang seimbang, Anda dapat menggunakan panduan pembagian visual 60-30-10.

Sekitar 60 persen bidang ruangan diisi oleh warna dasar netral yang hangat. Pilihan yang paling aman adalah warna *off-white*, krem, pasir hangat, atau abu-abu muda hangat pada dinding dan plafon. Warna-warna ini memantulkan cahaya matahari secara lembut dan membuat ruangan terasa lebih lapang.

Sekitar 30 persen berikutnya dihadirkan melalui warna kayu alami cerah hingga medium. Anda dapat menerapkannya pada lantai parket, meja makan, rangka sofa, rak buku, atau daun pintu. Kayu seperti oak, ash, atau jati muda memberi kehangatan alami yang mengimbangi warna dasar dinding yang tenang.

Sisanya, sekitar 10 persen, dialokasikan untuk aksen kontras gelap. Anda bisa menggunakan warna hitam arang, abu-abu batu tua, atau hijau zaitun tua pada bingkai foto ramping, kaki meja besi doff, lampu gantung, atau vas keramik kecil. Aksen kontras ini berfungsi memberi ketegasan visual agar ruangan tidak tampak pucat atau monoton.

Panduan pembagian warna ini bukan hitungan kaku yang mengharuskan Anda mengukur luas dinding secara presisi. Gunakan rumus ini sebagai kompas sederhana untuk menjaga agar warna ruangan tetap harmonis, hangat, dan tidak membosankan.

## Memilih Furnitur: Profil Rendah dan Fungsionalitas Sehari-hari

Furnitur dalam rumah Japandi umumnya memiliki profil rendah (*low-profile*), seperti tempat tidur panggung (*platform bed*), meja kopi berkaki pendek, atau sofa santai dengan bantalan tebal yang dekat ke lantai.

Pemilihan furnitur rendah memiliki pengaruh nyata terhadap proporsi ruangan. Pada rumah atau apartemen dengan tinggi plafon standar antara 2,7 hingga 3 meter, furnitur rendah menyisakan ruang vertikal yang lebih banyak. Hasilnya, pandangan mata terasa lebih plong dan plafon rumah tampak jauh lebih tinggi.

Selain profil rendah, bentuk perabot Japandi mengutamakan garis-garis lurus yang bersih atau lengkungan halus tanpa ornamen ukiran yang rumit. Setiap perabot yang masuk ke dalam ruangan harus memiliki fungsi nyata yang jelas, bukan sekadar pajangan yang mempersempit ruang gerak.

Sebelum membeli furnitur rendah, perhatikan juga kebiasaan dan kenyamanan anggota keluarga Anda. Jika di rumah ada orang tua lanjut usia yang kesulitan untuk duduk atau bangkit dari perabot yang terlalu dekat ke lantai, Anda tetap bisa memilih furnitur berketinggian standar dengan desain ramping dan kaki kayu terbuka agar sirkulasi udara tetap terasa lancar.

## Sentuhan Material: Menghadirkan Kehangatan Lewat Tekstur

Karena palet warnanya cenderung netral dan lembut, kunci utama agar ruangan Japandi tidak terasa datar terletak pada kekayaan tekstur material alaminya.

Kayu menjadi material dasar yang paling dominan. Pilihlah kayu solid atau olahan bermutu tinggi dengan lapisan akhir doff (*matte finish*) atau minyak alami (*oil finish*). Hindari pernis tebal berkilap tinggi (*high gloss*) yang membuat permukaan kayu tampak licin dan seperti plastik.

Untuk permukaan kain, pilihlah bahan berserat alami seperti linen tebal, katun kanvas, atau wol lembut pada sarung bantal, tirai, dan pelapis sofa. Tekstur kain yang agak kasar ini memberikan rasa nyaman saat bersentuhan langsung dengan kulit dan menyerap cahaya matahari dengan baik.

Anda juga bisa menambahkan aksen pelengkap dari material anyaman seperti rotan (*rattan*), tali rami (*jute*), atau bambu pada keranjang penyimpanan dan kap lampu. Lengkapi sudut meja dengan vas keramik gerabah (*stoneware*) berpori halus. Variasi tekstur alami inilah yang membuat ruangan tetap kaya rasa tanpa harus menabrakkan banyak warna mencolok.

## Pencahayaan: Terang Alami di Siang Hari, Hangat Menenangkan di Malam Hari

Pencahayaan memegang peran yang sangat penting dalam membangun atmosfer hunian Japandi. Pendekatannya dibagi menjadi dua skenario waktu: siang dan malam hari.

Pada siang hari, maksimalkan masuknya cahaya matahari alami ke dalam rumah. Gunakan tirai tipis tembus pandang (*sheer curtain*) berwarna putih atau krem lembut. Tirai jenis ini membantu menyaring teriknya sinar matahari langsung menjadi pendaran cahaya yang lembut dan merata ke seluruh sudut ruangan.

Pada malam hari, hindari penggunaan satu lampu putih terang benderang di tengah plafon yang membuat mata cepat lelah. Gantilah dengan beberapa titik pencahayaan berlapis (*layered lighting*) menggunakan bohlam berwarna hangat (*warm white*) dengan suhu warna antara 2700K hingga 3000K.

Sebarkan titik cahaya hangat ini melalui lampu meja di samping tempat tidur, lampu lantai berkap kain di sudut ruang keluarga, atau lampu gantung berkap kertas washi modern di atas meja makan. Cahaya hangat yang temaram ini membantu tubuh melepaskan lelah dan memberi sinyal alami bahwa waktu istirahat telah tiba.

## Kompromi dan Realitas Perawatan di Rumah Sehari-hari

Menerapkan gaya Japandi di rumah tinggal nyata tentu memiliki kompromi dan tantangan perawatan yang perlu Anda ketahui sejak awal.

Material kayu alami dengan finishing doff atau minyak membutuhkan perhatian khusus terhadap tumpahan cairan. Jika terkena tumpahan teh, kopi, atau air es dari gelas yang berembun, segeralah menyekanya dengan kain kering agar tidak meninggalkan noda melingkar permanen pada serat kayu.

Tantangan kedua berkaitan dengan penataan barang harian. Rumah yang dihuni keluarga setiap hari tentu memiliki barang-barang kebutuhan rutin, seperti mainan anak, dokumen kantor, remote televisi, dan kabel pengisi daya. Jika barang-barang ini dibiarkan berserakan di atas meja kopi, ketenangan visual Japandi akan cepat hilang.

Solusi praktisnya adalah merencanakan ruang penyimpanan tertutup (*closed storage*). Gunakan lemari atau kabinet dengan pintu rata (*flush door*) tanpa pegangan mencolok. Dengan menyimpan barang-barang kecil di dalam laci tertutup, permukaan meja dan lantai dapat tetap bersih dan rapi tanpa mengharuskan Anda membuang barang-barang yang masih berguna.

## Panduan Menata Berdasarkan Kondisi Rumah Anda

Setiap rumah memiliki luasan dan kondisi yang berbeda. Berikut beberapa skenario penerapan Japandi yang dapat disesuaikan dengan kebutuhan Anda:

**Jika Anda memiliki ruang keluarga atau apartemen berukuran mungil**, mulailah dari pemilihan furnitur berkaki ramping dan profil rendah. Hindari sofa besar yang tebal (*chunky sofa*) dan sekat permanen yang masif. Sisakan jalur lalu-lalang selebar minimal 80 sentimeter agar ruangan terasa lega saat beraktivitas.

**Jika ruangan terasa terlalu pucat atau dingin setelah menggunakan warna krem dan kayu**, tambahkan aksen kontras gelap pada elemen kecil seperti kaki lampu meja, bingkai cermin dinding, atau bantal kursi berwarna arang. Anda juga bisa meletakkan tanaman hijau berdaun bersih di dalam pot tanah liat untuk menghidupkan suasana.

**Jika Anda ingin menciptakan kamar tidur yang lebih menenangkan**, gunakan kasur dengan dipan platform kayu rendah, seprai berbahan katun linen berwarna abu-abu pasir, dan sepasang lampu tidur berpendar hangat di kanan-kiri tempat tidur. Jauhkan perangkat elektronik besar dari area pandang utama saat Anda berbaring.

## Langkah Praktis Memulai Tanpa Perlu Renovasi Total

Menerapkan nuansa Japandi tidak harus dilakukan dengan membongkar seluruh rumah atau membeli semua perabot baru sekaligus. Sebagai langkah berikutnya, pertimbangkan untuk memulai penataan secara bertahap lewat panduan praktis berikut:

* **Rapikan permukaan utama (*decluttering*):** Kosongkan meja makan dan meja kopi dari tumpukan barang yang jarang digunakan. Simpan barang-barang tersebut ke dalam keranjang anyaman atau laci tertutup agar permukaan tetap lapang.

* **Ganti tirai tebal:** Lepaskan tirai gorden tebal yang gelap, lalu pasang tirai tipis berwarna terang agar cahaya alami dapat leluasa masuk ke dalam rumah.

* **Hadirkan elemen kayu bertahap:** Anda bisa mulai dari benda-benda kecil, seperti nampan saji dari kayu jati, bingkai foto kayu, atau mangkuk kayu di atas meja tamu.

* **Ubah suhu warna lampu:** Ganti bohlam lampu putih kebiruan (*cool daylight*) di ruang santai dan kamar tidur dengan bohlam *warm white* berdaya hemat energi untuk suasana malam yang rileks.

## Catatan Akhir Redaksi

Gaya Japandi pada hakikatnya bukan sekadar mengikuti tren estetika di media sosial atau menyulap ruangan agar tampak seperti foto katalog yang kaku. Esensi terbesarnya adalah menciptakan rumah yang membuat penghuninya merasa tenang, nyaman, dan betah beristirahat setelah lelah beraktivitas di luar.

Tidak ada aturan mutlak yang mewajibkan rumah Anda menjadi 100 persen minimalis. Pilihlah elemen Japandi yang paling masuk akal bagi kebiasaan harian keluarga, luaskan area kosong agar ruangan leluasa bernapas, dan biarkan material alami menghadirkan kehangatan yang bersahaja di rumah Anda.
`;

async function testJapandiCalibration() {
  console.log('--- EVALUASI KALIBRASI ARTIKEL 9992 (JAPANDI V3) ---');

  const words = JAPANDI_V3_REWRITTEN_MARKDOWN.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  console.log(`Jumlah kata naskah: ${wordCount} kata`);

  // 1. Uji First Paragraph
  const firstP = JAPANDI_V3_REWRITTEN_MARKDOWN.split('\n\n')[1].trim();
  const expectedFirstP = 'Japandi adalah gaya desain rumah yang menggabungkan kesederhanaan khas Jepang dengan kenyamanan gaya Skandinavia. Ciri utamanya adalah ruangan yang rapi, warna-warna lembut, furnitur simpel, dan penggunaan bahan alami seperti kayu.';
  console.log('Paragraf 1 Cocok Persis:', firstP === expectedFirstP);

  // 2. Evaluasi Nadia Reader Voice
  console.log('\n[1/3] Menjalankan Nadia Reader Voice Evaluation...');
  const nadiaEval = evaluateReaderVoice(JAPANDI_V3_REWRITTEN_MARKDOWN, {
    title: 'Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang',
    contentFamily: 'explainer'
  });
  console.log('Keputusan Nadia:', nadiaEval.decision);
  console.log('Skor Nadia:', nadiaEval.overallScore);
  console.log('Blocking Issues:', nadiaEval.blockingIssues.length);
  console.log('Revision Requests:', nadiaEval.revisionRequests.length);

  // 3. Evaluasi Nadia Language Editing Pass (Runtime)
  console.log('\n[2/3] Menjalankan Nadia Runtime Edit Pass...');
  const nadiaEditResult = await executeNadiaReaderVoiceEdit({
    draftMarkdown: JAPANDI_V3_REWRITTEN_MARKDOWN,
    topic: 'Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang',
    intent: 'explainer'
  });
  console.log('Otoritas Lolos:', nadiaEditResult.authorityCheck.isAllowed);
  console.log('Perubahan Diterapkan:', nadiaEditResult.changesApplied);

  // 4. Evaluasi Rina QA
  console.log('\n[3/3] Menjalankan Rina Deterministic QA...');
  const rinaResult = evaluateHumanWritingQuality(nadiaEditResult.refinedMarkdown, {
    articleId: '9992',
    taskId: 'v3_japandi_calibration',
    isGlobalScope: true
  });
  console.log('Skor Rina:', rinaResult.total_score);
  console.log('Keputusan Rina:', rinaResult.decision);
  console.log('Isu Rina:', rinaResult.issues);
  console.log('Area Kuat:', rinaResult.strong_areas);

  return {
    wordCount,
    nadiaEval,
    nadiaEditResult,
    rinaResult
  };
}

testJapandiCalibration().catch(console.error);
