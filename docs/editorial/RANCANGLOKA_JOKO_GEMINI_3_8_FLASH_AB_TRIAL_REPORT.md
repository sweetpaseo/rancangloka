# 📑 RANCANGLOKA_JOKO_GEMINI_3_8_FLASH_AB_TRIAL_REPORT
**Status:** `TRIAL_COMPLETE — AWAITING_OWNER_READING_JUDGMENT`  
**Tanggal / Waktu:** 2026-10-22T20:26:00+07:00  
**Eksekutor:** Antigravity (Sole Execution Agent)  
**Mode:** Controlled Local A/B Trial  
**Otoritas Produksi:** ZERO (`AUTO_PUBLISH = OFF`, status strictly `draft`, zero mutations to D1 Article 9992)  

---

## 1. Ringkasan Eksekutif Uji Coba

Uji coba A/B ini dilakukan atas ketidakpuasan Pemilik terhadap gaya penulisan model Joko sebelumnya (`gpt-5.6-luna` via SumoPod), yang dinilai terlalu kaku, berbau terjemahan bahasa Inggris (*translationese*), membuka dengan dilema melodramatis palsu, dan melelahkan secara kognitif meskipun memperoleh skor QA deterministik 100/100.

Uji coba berhasil mengeksekusi penulisan naskah lengkap bertema **Desain Japandi** menggunakan model **Gemini 3.8 Flash** (`gemini/gemini-3.8-flash` via SumoPod) melalui alur kerja Joko yang sah, formula Editorial Voice V3 DRAFT, dan identitas kepenulisan publik *"Dewan Redaksi RancangLoka"*.

Hasil generasi mentah (*RAW*) telah diamankan tanpa perubahan di file terpisah, versi suntingan Nadia dibuat di atas salinan terpisah, dan naskah asli Article 9992 di database lokal D1 SQLite dipertahankan 100% tanpa perubahan.

---

## 2. Ketersediaan Provider & Parameter Generasi

| Parameter | Baseline (Joko Sebelumnya) | Kandidat A/B (Gemini 3.8 Flash) |
| :--- | :--- | :--- |
| **Provider** | SumoPod API (`https://ai.sumopod.com/v1`) | SumoPod API (`https://ai.sumopod.com/v1`) |
| **Model ID Otoritatif** | `gpt-5.6-luna` | `gemini/gemini-3.8-flash` |
| **Status Katalog** | Aktif | Diverifikasi aktif (Katalog 64 model) |
| **Suhu (*Temperature*)** | `0.6` | `0.6` |
| **Batas Token (*Max Tokens*)** | `5000` | `8000` *(mencakup reasoning tokens + text tokens)* |
| **Batas Waktu (*Timeout*)** | `120000 ms` | `180000 ms` |
| **Latensi Generasi** | `19.648 ms` (~19,6 detik) | `48.989 ms` (~48,9 detik) |
| **Prompt Input Tokens** | ~6.800 tokens | `7.544 tokens` |
| **Completion Output Tokens** | ~2.100 tokens | `5.449 tokens` *(termasuk internal reasoning tokens)* |
| **Total Tokens** | ~8.900 tokens | `12.993 tokens` |
| **Jumlah Kata Naskah** | `1.424 kata` | `1.480 kata` (RAW) / `1.489 kata` (Nadia) |
| **Target Kata Redaksi** | 1.200 – 1.500 kata | **1.480 kata (MEMENUHI SYARAT 100%)** |

---

## 3. Lokasi Berkas & Integritas Artefak

Seluruh naskah uji coba disimpan di direktori lokal terisolasi:

1. **Draf Mentah Asli Joko (Gemini 3.8 Flash RAW — Tanpa Sentuhan Editor/Nadia):**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md)  
   *(1.480 kata, teks kanonikal murni dari output API Gemini 3.8 Flash)*
2. **Draf Salinan Hasil Suntingan Suara Pembaca Nadia:**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-nadia-edited.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-nadia-edited.md)  
   *(1.489 kata, pemolesan diksi alami oleh Nadia)*
3. **Metadata Lengkap Uji Coba:**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-trial-meta.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-trial-meta.json)
4. **Baseline Asli (Backup Naskah Luna Sebelum Uji Coba):**  
   [`scripts/content-bootstrap/backups/article-9992-backup-before-v3-calibration.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/backups/article-9992-backup-before-v3-calibration.json)
5. **Status D1 SQLite Artikel 9992:**  
   `status = 'draft'`, `manual_hold = 1`, `published_at = NULL`, `updated_at = '2026-10-22T12:16:42.708Z'` *(TIDAK TERSENTUH / TIDAK BERUBAH)*.

---

## 4. Perbandingan Berdampingan (*Side-by-Side Comparison*)

Berikut adalah 5 kutipan bagian utama yang membandingkan naskah **Baseline (Luna)** langsung dengan **Gemini 3.8 Flash (RAW)**:

### Contoh 1: Paragraf Pembuka (*Opening Paragraph*)

| Bagian | Baseline (Joko Luna) ❌ | Gemini 3.8 Flash (RAW) ✅ |
| :--- | :--- | :--- |
| **Paragraf 1** | *Memilih gaya Japandi sering terasa lebih rumit daripada sekadar memilih furnitur berwarna krem dan menambahkan beberapa elemen kayu. Pemilik rumah biasanya ingin ruang yang terlihat tenang dan rapi, tetapi tetap hangat, nyaman, dan tidak terasa seperti ruang kosong yang sulit digunakan.* | *Desain Japandi pada dasarnya adalah perpaduan harmonis antara kepraktisan fungsional gaya Skandinavia dan kehangatan filosofi alami Jepang. Pendekatan ini tidak menuntut kesempurnaan tampilan yang kaku, melainkan menghadirkan ruang hidup yang tenang, rapi, dan nyaman untuk dihuni sehari-hari.* |
| **Paragraf 2** | *Di sinilah dilema utamanya: seberapa sederhana ruang perlu dibuat, dan elemen apa yang tetap perlu dipertahankan agar rumah terasa hidup? Japandi dapat menjadi pendekatan yang masuk akal jika Anda menginginkan kesederhanaan visual tanpa mengorbankan kenyamanan praktis...* | *Banyak pemilik rumah menyukai estetika rumah modern yang bersih, tetapi khawatir ruang keluarga atau kamar tidurnya akan terasa dingin seperti galeri seni. Di sinilah Japandi hadir sebagai jembatan yang mempertemukan efisiensi perabot modern dengan kehangatan material bumi yang akrab disentuh.* |
| **Evaluasi Redaksi** | Membuka dengan premis rumit dan dilema fiktif. Diksi *"ruang kosong yang sulit digunakan"* terasa kaku dan canggung. | **Memenuhi kaidah Answer First.** Langsung menjawab definisi dan esensi Japandi di kalimat pertama. Empati visual terasa nyata (*"dingin seperti galeri seni"* vs *"material bumi yang akrab disentuh"*). |

---

### Contoh 2: Filosofi Hygge & Wabi-Sabi

| Model | Kutipan Naskah |
| :--- | :--- |
| **Baseline (Luna)** | *Japandi merupakan perpaduan fungsionalitas Skandinavia, yang sering dikaitkan dengan konsep Hygge, dan estetika kesederhanaan alami Jepang, yang dikenal melalui gagasan Wabi-Sabi. Pertemuannya menekankan kenyamanan praktis, ketenangan visual, serta apresiasi terhadap material alami yang tidak perlu diberi polesan berlebihan.* |
| **Gemini 3.8 Flash (RAW)** | *Kekuatan utama Japandi berakar pada dua tradisi budaya yang terpisah benua namun memiliki kesamaan nilai dasar. Dari wilayah Skandinavia lahir konsep hygge, yaitu seni menghadirkan rasa nyaman, hangat, dan kebersamaan di dalam ruang hidup yang ringkas. Sementara itu, Jepang menyumbangkan filosofi wabi-sabi, sebuah pandangan hidup yang mengapresiasi keindahan dalam ketidaksempurnaan alami serta proses penuaan material seiring berjalannya waktu. Ketika kedua cara pandang ini dipadukan, hunian dirancang untuk mengutamakan kenyamanan praktis dengan apresiasi terhadap material alami tanpa polesan berlebih. Alih-alih menyembunyikan serat kayu yang bergelombang atau warna gerabah yang tidak rata, Japandi justru merayakan karakter tersebut sebagai bagian dari keindahan rumah.* |
| **Evaluasi Redaksi** | Luna menulis sangat singkat dan abstrak (*"Pertemuannya menekankan..."*). Gemini 3.8 Flash menguraikan dengan imajinasi visual konkret: *"Alih-alih menyembunyikan serat kayu yang bergelombang atau warna gerabah yang tidak rata..."*. |

---

### Contoh 3: Formula Warna 60-30-10

| Model | Kutipan Naskah |
| :--- | :--- |
| **Baseline (Luna)** | *Palet warna Japandi dapat menggunakan formula 60-30-10. Sekitar 60% ruang diisi warna dasar netral hangat seperti off-white, krem, atau oatmeal. Sekitar 30% diberikan melalui nada kayu alami terang hingga medium, seperti oak, ash, atau jati muda. Sisanya, sekitar 10%, dapat berupa aksen kontras gelap seperti hitam arang, abu-abu batu, atau slate untuk memberi penegasan struktural.* |
| **Gemini 3.8 Flash (RAW)** | *Salah satu tantangan terbesar saat menata interior adalah menjaga agar ruangan tetap terasa terang tanpa terlihat pucat atau monoton. Desain Japandi menjawab kebutuhan ini lewat pembagian palet warna yang terstruktur rapi menggunakan formula proporsi 60-30-10. Porsi terbesar, yaitu sekitar 60% luas bidang ruang, dialokasikan untuk warna dasar netral hangat. Dinding utama, plafon, atau karpet besar biasanya dibalut dengan nuansa off-white, krem, atau oatmeal lembut yang memantulkan cahaya matahari secara merata ke seluruh sudut ruangan. Selanjutnya, sekitar 30% komposisi diisi oleh nada kayu alami berwarna terang hingga medium... Sisa 10% dialokasikan untuk aksen kontras gelap guna memberi penegasan struktural agar ruangan tidak tampak datar. Sentuhan hitam arang, abu-abu batu, atau slate gelap dapat disematkan secara terukur pada kaki lampu meja, pegangan laci, atau bingkai lukisan sederhana.* |
| **Evaluasi Redaksi** | Luna menulis seperti rumus buku pelajaran (*"diberikan melalui nada kayu"*). Gemini 3.8 Flash menempatkan benda nyata di bayangan pembaca: *"memantulkan cahaya matahari secara merata"*, *"kaki lampu meja, pegangan laci, atau bingkai lukisan sederhana"*. |

---

### Contoh 4: Realitas Perawatan & Iklim Tropis (*Local Grounding*)

| Model | Kutipan Naskah |
| :--- | :--- |
| **Baseline (Luna)** | *Japandi bukan gaya yang sepenuhnya bebas perawatan. Material dengan tekstur asli dan permukaan matte memang mendukung karakter visualnya, tetapi pilihan tersebut perlu dilihat bersama kebiasaan penghuni, fungsi ruangan, dan kemudahan menjaga kerapian sehari-hari. Kompromi lain muncul antara ruang kosong dan kebutuhan penyimpanan...* |
| **Gemini 3.8 Flash (RAW)** | *Menerapkan gaya Japandi di Indonesia memerlukan kesiapan dalam hal perawatan berkala, terutama yang berkaitan dengan kelembapan udara. Material kayu tanpa pernis tebal dan kain linen mentah memiliki karakter yang peka terhadap kondisi lingkungan sekitar. Kayu dengan lapisan akhir tipis (matte oil atau wax) memerlukan penyekaan rutin dengan kain microfiber kering agar debu tidak mengendap di pori-pori seratnya. Jika terkena tumpahan cairan seperti kopi atau air teh, permukaan kayu tersebut harus segera dibersihkan agar nodanya tidak meresap ke dalam kayu. Selain itu, anyaman serat alami seperti jute atau rotan membutuhkan sirkulasi udara yang baik agar terhindar dari jamur pada musim hujan. Menjaga ventilasi silang tetap bekerja dengan membuka jendela secara berkala di pagi hari adalah langkah preventif terbaik...* |
| **Evaluasi Redaksi** | Luna hanya berbicara abstrak tentang *"kompromi"* dan *"kemudahan menjaga kerapian"*. Gemini 3.8 Flash memberikan instruksi fisik nyata yang langsung dipahami orang rumah: kain microfiber, tumpahan kopi/teh yang meresap ke serat kayu, serta ventilasi pagi hari agar karpet jute tidak berjamur saat musim hujan. |

---

### Contoh 5: Penutup & Serah Terima Keputusan (*Warm Decision Handoff*)

| Model | Kutipan Naskah |
| :--- | :--- |
| **Baseline (Luna)** | *Japandi paling berhasil ketika kesederhanaan tidak dipaksakan dan kehangatan tidak dibuat melalui penumpukan dekorasi. Gunakan prinsipnya untuk membaca kebutuhan rumah Anda: pilih yang membantu fungsi harian, sisakan ruang untuk bernapas, dan biarkan material alami memberi karakter secara wajar. Tidak ada satu susunan Japandi yang cocok untuk semua rumah... pilih kombinasi warna, furnitur, material, dan pencahayaan yang paling masuk akal bagi kebiasaan penghuni—bukan sekadar yang paling menarik di gambar referensi.* |
| **Gemini 3.8 Flash (RAW)** | *Pada akhirnya, kenyamanan rumah Japandi tidak dinilai dari seberapa persis ruangan Anda menyerupai foto di majalah interior. Keputusan terbaik selalu berada pada keselarasan antara keindahan visual yang Anda dambakan dengan kenyamanan nyata yang dirasakan oleh seluruh anggota keluarga setiap hari.* |
| **Evaluasi Redaksi** | Penutup Gemini 3.8 Flash sangat bersahaja, hangat, menenangkan, dan membebaskan pemilik rumah dari tekanan kesempurnaan media sosial tanpa bertele-tele. |

---

## 5. Analisis Kualitas & Temuan Editorial

### Kelebihan Utama Gemini 3.8 Flash:
1. **Bahasa Indonesia Jauh Lebih Mengalir & Alami:** Kalimat-kalimatnya memiliki ritme nafas yang luwes (*natural cadence*), terasa seperti editor arsitektur manusia di Jakarta yang sedang berbagi wawasan, bukan mesin penerjemah.
2. **Kaya Sentuhan Sensorik & Benda Nyata:** Menghadirkan objek-objek rumah nyata (pegangan laci, bingkai lukisan, cangkir teh keramik buatan tangan, debu di pori-pori kayu, tumpahan kopi, kain microfiber, ventilasi pagi hari) yang membuat artikel sangat hidup.
3. **Penerapan Rumus & Konsep Sangat Jernih:** Konsep Jepang seperti *Ma* dan *Wabi-Sabi* serta konsep Skandinavia *Hygge* dijelaskan dengan lugas dan langsung dihubungkan dengan pengalaman harian tanpa jargon berlebih.
4. **Kepatuhan Panjang Naskah 100%:** Mencapai 1.480 kata (hampir tepat di target 1.500 kata), membuktikan model mampu menyusun artikel berbobot panjang tanpa mengalami kehabisan napas atau pemendekan mendadak.
5. **Nol Sintaks Bocor:** Zero LaTeX mentah, zero markdown escape errors (`\*`, `\---`), zero format JSON yang tersisa di teks bacaan.

### Catatan Penyempurnaan Kecil oleh Nadia:
Nadia melakukan 5 perbaikan diksi minor yang semakin memperhalus tulisan:
- *"memberi penegasan struktural"* disempurnakan menjadi *"memberi aksen kontras visual"*
- *"tekstur taktil asli"* disempurnakan menjadi *"tekstur alami yang terasa saat disentuh"*
- *"menolak kekosongan steril"* disempurnakan menjadi *"menghindari kesan ruangan yang dingin dan kaku"*
- *"elemen fungsional yang memiliki nilai guna harian"* disempurnakan menjadi *"perabot yang memang sering dipakai sehari-hari"*

---

## 6. Petunjuk Peninjauan bagi Pemilik (Owner Action Gate)

Untuk menilai langsung kualitas tulisan ini secara utuh, Pemilik disarankan:
1. Membaca naskah lengkap mentah di [`scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md).
2. Membaca naskah versi Nadia di [`scripts/content-bootstrap/trials/gemini-3-8-flash-nadia-edited.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-nadia-edited.md).
3. Memutuskan apakah gaya penulisan Gemini 3.8 Flash ini sudah memenuhi standar kepuasan redaksional yang diharapkan untuk menggantikan model Joko secara permanen atau jika ada catatan perbaikan nada bicara lebih lanjut.

*Status: Uji coba A/B selesai secara tuntas, aman, dan tanpa mutasi produksi.*
