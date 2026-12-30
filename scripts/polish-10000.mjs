import fs from 'node:fs';

const raw = fs.readFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/current-d1-10000.md', 'utf8');

// Replace the 11 long blocks with refined Conversational Editorial 2.1 versions
let updated = raw;

// 1. Opening
const target1 = `Pada **denah rumah lebar 5–6 meter**, ruang tengah yang pengap biasanya perlu ditangani dengan menyediakan jalur udara masuk dan keluar yang jelas, bukan sekadar menambah kipas angin atau memperbesar satu jendela depan. *Inner court*, ventilasi vertikal di area tangga, atau sekat yang tetap bisa dilewati udara dapat membantu mengalirkan hawa sejuk—pilihan terbaiknya sangat bergantung pada bentuk kaveling dan kondisi struktur rumahmu.`;
const repl1 = `Pada **denah rumah lebar 5–6 meter**, ruang tengah yang pengap perlu ditangani dengan jalur udara masuk dan keluar yang jelas, bukan sekadar memperbesar jendela depan. Pilihan solusinya beragam—mulai dari *inner court*, ventilasi tangga, hingga sekat bernapas—sesuai bentuk kaveling dan struktur rumahmu.`;
updated = updated.replace(target1, repl1);

// 2. Fisika bangunan
const target2 = `Secara fisika bangunan, udara hanya akan bergerak melintasi ruangan jika terdapat perbedaan tekanan (*pressure differential*). Angin luar dapat mendorong udara segar masuk dari satu sisi bangunan (*inlet*) dan menariknya keluar dari sisi seberang (*outlet*). Selain dorongan angin horizontal, perbedaan suhu juga memicu pergerakan udara alami: udara hangat yang memuai akan bergerak naik ke atas, lalu udara yang lebih sejuk akan mengalir masuk mengisi ruang di bawahnya. Prinsip dinamika udara ini telah diulas mendalam dalam sains arsitektur tropis oleh Szokolay (2014) serta Givoni (1998), dan kami bahas penerapannya dalam [rekayasa ventilasi silang alami rumah tropis](/rekayasa-ventilasi-silang-alami-rumah-tropis-hemat-energi).`;
const repl2 = `Secara fisika bangunan, udara hanya bergerak melintasi ruangan jika ada perbedaan tekanan (*pressure differential*). Angin luar mendorong udara segar masuk lewat lubang masuk (*inlet*), lalu menariknya keluar lewat lubang seberang (*outlet*).

Selain tiupan angin, perbedaan suhu juga menggerakkan udara alami: udara hangat memuai dan naik ke atas, lalu digantikan hawa sejuk dari bawah. Prinsip sains bangunan tropis ini kami ulas dalam [rekayasa ventilasi silang alami rumah tropis](/rekayasa-ventilasi-silang-alami-rumah-tropis-hemat-energi).`;
updated = updated.replace(target2, repl2);

// 3. Kendala rumah deret
const target3 = `Kendala utama rumah deret (*row house*) selebar 5–6 meter adalah ketiadaan jalur pembuangan di bagian belakang. Pintu dan jendela depan memang bisa memasukkan udara, tetapi tanpa adanya lubang keluar di sisi belakang atau bagian atas plafon, angin dari depan hanya akan membal kembali ke teras. Kondisi ini makin parah jika dapur tertutup rapat tanpa pembuangan keluar, pintu kamar selalu tertutup, atau jendela samping terhimpit rapat tembok tetangga.`;
const repl3 = `Kendala utama rumah deret (*row house*) selebar 5–6 meter adalah ketiadaan jalur pembuangan di belakang. Pintu dan jendela depan bisa memasukkan udara, tetapi angin membal keluar jika tidak ada bukaan keluar di sisi seberang.

Hawa pengap makin parah jika dapur tertutup rapat tanpa pembuangan luar, pintu kamar selalu tertutup, atau dinding samping terhimpit tetangga. Akibatnya, udara segar tidak pernah sempat menyegarkan ruang tengah rumahmu.`;
updated = updated.replace(target3, repl3);

// 4. Standar SNI
const target4 = `Sebagai tolok ukur teknis di Indonesia, *SNI 03-6572-2001* tentang tata cara perancangan sistem ventilasi dan pengkondisian udara pada bangunan gedung menetapkan bahwa luas bukaan ventilasi alami bersih minimum adalah **5% dari luas lantai ruangan yang dihuni**. Namun, angka ini adalah batas awal: efektivitas sirkulasi tetap ditentukan oleh arah hembusan angin, ketiadaan sekat penghalang, dan adanya jalur keluar udara yang saling terhubung.`;
const repl4 = `Standar *SNI 03-6572-2001* menetapkan luas bukaan ventilasi alami bersih minimal **5% dari luas lantai ruangan yang dihuni**. Namun, angka ini sekadar patokan awal: efektivitas udara tetap ditentukan oleh arah angin, ketiadaan sekat penghalang, dan tersedianya jalur pembuangan keluar.`;
updated = updated.replace(target4, repl4);

// 5. Void tangga list items
const target5 = `Agar efek cerobong bekerja optimal di rumah tropis, perhatikan tiga kunci penataan ini:
1. **Kisi Ventilasi Atas (*Clerestory*):** Pasang kisi jalusi permanen anti-tempias atau jendela bovenlicht yang bisa dibuka pada dinding sopi-sopi di atas bordes tangga lantai dua.
2. **Hindari Kaca Skylight Mati Tanpa Kisi Udara:** Memasang atap kaca bening di atas tangga memang membuat tangga terang, tetapi kaca mati yang tertutup rapat tanpa ventilasi samping justru memicu efek rumah kaca lokal. Panas matahari siang akan terperangkap di bordes atas dan membuat lantai dua terasa memanggang.
3. **Pahami Karakter Aliran di Iklim Tropis:** Perbedaan suhu antara udara dalam dan luar rumah di iklim kita relatif landai pada siang hari. Oleh sebab itu, aliran udara dari efek cerobong berlangsung tenang dan bertahap, bukan embusan kencang. Fungsinya adalah membuang akumulasi panas plafon secara pasif, bukan menggantikan fungsi pendingin instan.`;
const repl5 = `Agar efek cerobong bekerja optimal di rumah tropis, perhatikan tiga kunci penataan ini:

1. **Kisi ventilasi atas (*clerestory*):** Pasang jalusi anti-tempias atau jendela bovenlicht pada dinding sopi-sopi di atas bordes tangga lantai dua.
2. **Hindari kaca skylight mati tanpa ventilasi:** Kaca mati tertutup rapat justru memicu efek rumah kaca lokal. Panas matahari siang akan terperangkap di bordes atas dan membuat lantai dua terasa memanggang.
3. **Pahami karakter aliran tropis:** Aliran udara cerobong di iklim kita berlangsung tenang dan bertahap, bukan embusan kencang. Fungsinya adalah melepas akumulasi panas plafon secara pasif.`;
updated = updated.replace(target5, repl5);

// 6. Sekat bernapas
const target6 = `Jika privasi visual antar-ruang tetap dibutuhkan, gunakan partisi yang "bisa bernapas":
* **Dinding Roster Berlubang:** Roster tanah liat atau semen menyaring pandangan mata dari pintu masuk, tetapi lubang geometrisnya tetap membiarkan aliran angin meluncur bebas.
* **Bilah Kisi Kayu atau Besi Hollow:** Menghadirkan aksen arsitektural vertikal yang hangat dan modern tanpa menghalangi pergerakan udara horizontal.
* **Rak Buku Dua Sisi Tanpa Dinding Belakang:** Berfungsi ganda sebagai tempat pajangan sekaligus pembatas ruang fungsional yang tembus cahaya dan tembus angin.`;
const repl6 = `Jika privasi visual antar-ruang tetap kamu butuhkan, gunakan partisi yang tetap bisa mengalirkan udara:

* **Dinding roster berlubang:** Roster semen menyaring pandangan dari pintu masuk, tetapi lubang geometrisnya membiarkan angin meluncur bebas.
* **Bilah kisi kayu atau besi:** Menghadirkan aksen ruang yang hangat tanpa menghalangi pergerakan udara mendatar.
* **Rak buku dua sisi tanpa penutup:** Berfungsi ganda sebagai pajangan sekaligus pembatas ruang yang tembus pandang dan tembus angin.`;
updated = updated.replace(target6, repl6);

// 7. Peringatan struktur
const target7 = `> **PERINGATAN KESELAMATAN STRUKTUR:**  
> Pada banyak rumah tinggal di Indonesia, dinding bata merah atau batako tidak hanya berfungsi sebagai pembatas privasi, melainkan turut mengikat kolom praktis, menopang balok latai, atau menjadi tumpuan ringbalk rangka atap.  
> 
> Jangan sekali-kali membobok dinding penopang beban (*load-bearing wall*) atau melubangi pelat dak beton lantai atas tanpa pemeriksaan teknis dan rancangan balok penguat (*lintel beam*) pengganti. Memotong tulangan baja atau membongkar tumpuan struktur sembarangan dapat menyebabkan lendutan plafon, retak struktural pada dinding lantai atas, hingga keruntuhan rangka atap. Konsultasikan selalu dengan arsitek atau ahli struktur sebelum melakukan pembongkaran.`;
const repl7 = `> **Peringatan Keselamatan Struktur:** Pada banyak rumah tinggal di Indonesia, dinding bata tidak hanya menyekat ruang, tetapi turut mengikat kolom praktis atau menjadi tumpuan ringbalk atap.
> 
> Jangan membobok dinding pemikul beban atau melubangi dak beton tanpa rancangan balok penguat (*lintel beam*). Konsultasikan selalu dengan ahli struktur sebelum melakukan pembongkaran demi mencegah retak struktural atau lendutan plafon.`;
updated = updated.replace(target7, repl7);

// 8. Bangun baru
const target8 = `Rencanakan pekarangan terbuka di bagian belakang atau taman kecil di tengah sejak awal sketsa denah, dengan tetap mematuhi Koefisien Dasar Bangunan (KDB) setempat. Posisikan ruang keluarga berdampingan dengan area makan dan bukaan taman dalam. Jika rumah bertingkat, padukan posisi tangga dengan bukaan jendela atas sejak fase desain awal agar kamu tidak perlu membobok dak di kemudian hari. Tinjau pula kurasi [komparasi](/komparasi) kami untuk memilih material bukaan yang efisien.`;
const repl8 = `Rencanakan pekarangan belakang atau taman tengah sejak awal sketsa denah, dengan tetap mematuhi Koefisien Dasar Bangunan (KDB). Posisikan ruang keluarga berdampingan dengan area makan dan bukaan taman dalam.

Jika rumah bertingkat, padukan posisi tangga dengan bukaan atas sejak desain awal agar kamu tidak perlu membobok dak di kemudian hari. Simak pula kurasi [komparasi](/komparasi) kami untuk memilih material bukaan.`;
updated = updated.replace(target8, repl8);

// 9. Renovasi 2 lantai
const target9 = `Coba amati area plafon di atas bordes tangga. Jika bagian atas masih tertutup dak atau gipsum rapat, konsultasikan dengan tukang ahli untuk membuat jendela *clerestory* samping pada dinding sopi-sopi yang menonjol di atas atap. Jika di tangga sudah ada *skylight* kaca mati yang bikin gerah, ganti atau lengkapi bingkainya dengan kisi-kisi ventilasi samping agar panas matahari tidak terkurung di lantai dua.`;
const repl9 = `Amati plafon di atas bordes tangga. Jika tertutup dak rapat, konsultasikan pembuatan jendela *clerestory* samping pada dinding sopi-sopi atas atap. Jika sudah ada *skylight* kaca mati, lengkapi bingkainya dengan kisi ventilasi samping agar panas tidak terkurung.`;
updated = updated.replace(target9, repl9);

// 10. References clean list
const target10 = `Pembahasan tata sirkulasi udara dan bukaan arsitektur dalam artikel ini mengacu pada standar teknis dan sains fisika bangunan:
* **Ketentuan Luas Bukaan Alami:** Persyaratan luas bukaan ventilasi alami minimal 5% dari luas lantai ruangan yang dihuni mengacu pada *SNI 03-6572-2001: Tata cara perancangan sistem ventilasi dan pengkondisian udara pada bangunan gedung* (Pasal 4.3.2).
* **Fisika Sirkulasi Efek Cerobong (*Stack Effect*):** Mekanisme gaya apung termal (*thermal buoyancy*) dan pelepasan udara hangat vertikal merujuk pada buku sains arsitektur Szokolay, S. V. (2014), *Introduction to Architectural Science: The Basis of Sustainable Design* (Routledge).
* **Prinsip Dinamika Tekanan Udara Tropis:** Pemahaman perbedaan tekanan (*pressure differential*), orientasi bukaan inlet-outlet, dan kenyamanan termal mengacu pada Givoni, B. (1998), *Climate Considerations in Building and Urban Design* (John Wiley & Sons).`;
const repl10 = `Pembahasan tata sirkulasi udara dan bukaan arsitektur dalam artikel ini mengacu pada standar teknis dan sains fisika bangunan:

* **Ketentuan Luas Bukaan Alami:** Persyaratan luas bukaan ventilasi alami minimal 5% dari luas lantai ruangan mengacu pada *SNI 03-6572-2001* (Pasal 4.3.2).
* **Fisika Efek Cerobong (*Stack Effect*):** Prinsip pelepasan udara hangat vertikal merujuk pada buku sains arsitektur Szokolay, S. V. (2014), *Introduction to Architectural Science*.
* **Prinsip Dinamika Tekanan Tropis:** Pemahaman perbedaan tekanan bukaan inlet-outlet dan kenyamanan termal mengacu pada Givoni, B. (1998), *Climate Considerations in Building and Urban Design*.`;
updated = updated.replace(target10, repl10);

// 11. Remove duplicate plain text FAQ section after <!-- FAQ_END -->
const faqDupeTarget = `## Pertanyaan umum seputar sirkulasi denah rumah sempit

**Mengapa ruang tengah rumah lebar 5–6 meter tetap terasa pengap meski jendela depan dibuka lebar?**  
Udara hanya mengalir bila ada perbedaan tekanan antara lubang masuk (*inlet*) dan lubang keluar (*outlet*). Jika bagian belakang rumah tertutup rapat tanpa bukaan keluar, udara dari depan hanya akan berputar di ruang tamu dan membal keluar, meninggalkan ruang tengah tanpa aliran udara segar.

**Berapa ukuran minimal taman dalam (inner court) yang efektif untuk rumah sempit?**  
Taman dalam berukuran 1,5 × 2 meter sudah cukup efektif berfungsi sebagai corong cahaya alami dan pembuangan udara bagi ruang keluarga serta dapur pada kaveling sempit memanjang.

**Apakah atap kaca skylight di atas tangga selalu membuat rumah lebih sejuk?**  
Tidak selalu. Kaca *skylight* mati yang tertutup rapat tanpa celah ventilasi samping justru memicu efek rumah kaca lokal yang memerangkap panas di lantai atas. Rangka *skylight* wajib dilengkapi kisi udara samping anti-tempias agar panas plafon bisa terbuang.

**Bagaimana memastikan dinding aman dibongkar untuk konsep open-plan?**  
Periksa apakah dinding tersebut menopang balok lantai dua atau tumpuan kuda-kuda rangka atap. Pembongkaran dinding wajib dikonsultasikan dengan ahli struktur untuk memastikan apakah dibutuhkan balok penguat atau tiang pengganti.

---`;

updated = updated.replace(faqDupeTarget, '---');

fs.writeFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-v2-1.md', updated, 'utf8');
console.log('Saved candidate-art10000-v2-1.md, length:', updated.length);
