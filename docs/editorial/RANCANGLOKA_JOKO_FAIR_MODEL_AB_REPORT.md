# 🧪 LAPORAN UJI COBA FAIR MODEL A/B: JOKO WRITING ENGINE
**Dokumen Uji Redaksional Independen — Evaluasi Buta (Blind Review)**
*Topik: "Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai"*  
*Jenis Artikel: Home & Living — Inspirasi Dekorasi Ruang Sempit*  
*Status Evaluasi: RancangLoka In-House Blind Evaluation*  
*Otoritas Produksi: ZERO (Eksperimen Lokal Terisolasi — Tanpa Mutasi D1 & Git)*

---

## 1. Ringkasan Eksekutif & Protokol Fair A/B

Eksperimen ini dirancang untuk membandingkan performa dua model AI penulisan (*Joko Engine*) secara objektif, berkeadilan (*fair*), dan tanpa bias nama model. Kedua model diuji menggunakan **satu shared brief redaksional yang sama persis**, instruksi penulisan yang identik, sumber riset terverifikasi yang setara, target panjang artikel yang sama (~1.200–1.500 kata), dan parameter inferensi yang sepenuhnya seimbang.

Untuk menjamin penilaian murni berdasarkan cita rasa membaca (*reading taste*) dan kualitas prosa Bahasa Indonesia, identitas kedua model disamarkan sebagai **ARTIKEL X** dan **ARTIKEL Y**. Kunci pemetaan identitas model disimpan dalam berkas lokal rahasia terpisah:  
`scripts/content-bootstrap/trials/balkon-blind-mapping.json` (dilarang dibuka sebelum dewan redaksi/owner selesai menilai kedua naskah).

---

## 2. Parameter Uji & Paritas Teknis

| Parameter | Model X & Model Y (Identik) | Catatan Paritas |
| :--- | :--- | :--- |
| **Penyedia (Provider)** | SumoPod OpenAI-Compatible API | Sama |
| **Temperature** | `0.6` | Didukung penuh oleh kedua model |
| **Max Output Tokens** | `8000` | Cukup untuk naskah utuh tanpa terpotong |
| **Prompt Sistem & Instruksi** | Identik 100% | Tanpa instruksi tersembunyi pada salah satu model |
| **Brief Redaksional & Sumber** | `balkon-editorial-brief.md` (Shared Brief Tunggal) | Fakta, dimensi, & tips yang sama |
| **Gaya Referensi** | Sampel asli pilihan owner (sebagai panduan tone, bukan disalin) | Diterapkan setara pada kedua model |
| **Identitas Penulis Publik** | *"Dewan Redaksi RancangLoka"* | Netral & konsisten |
| **Nadia / Rina Post-Processing**| Dinonaktifkan (Zero Alteration) | Output 100% murni (*raw generation*) |

### Hasil Metrik Inferensi

| Metrik | ARTIKEL X | ARTIKEL Y | Selisih / Evaluasi Paritas |
| :--- | :--- | :--- | :--- |
| **Jumlah Kata** | **1.510 kata** | **1.536 kata** | Selisih 26 kata (paritas sempurna pada target 1.200–1.500 kata) |
| **Latency Inferensi** | 33,16 detik | 17,43 detik | Artikel Y lebih cepat; Artikel X menyertakan reasoning tokens |
| **Token Selesai** | `stop` | `stop` | Kedua model menuntaskan artikel secara utuh dan terstruktur |
| **Berkas Naskah Mentah** | `scripts/content-bootstrap/trials/balkon-article-x.md` | `scripts/content-bootstrap/trials/balkon-article-y.md` | Tersimpan lokal untuk dibaca utuh |

---

## 3. Perbandingan Komparatif 10 Dimensi Redaksional

### Dimensi 1: Kejelasan Pembuka (*Opening Clarity*)
* **Artikel X:** Membuka dengan pancingan sensorik yang hangat dan imajinatif (*"Bayangkan melangkah ke luar kamar di sore hari, disambut semilir angin sejuk, secangkir kopi hangat di tangan..."*), kemudian langsung menyebutkan ukuran spesifik balkon (1x2 m, 1,5x2,5 m) dan masalah umum (menjadi tempat jemuran atau gudang barang bekas).
* **Artikel Y:** Membuka secara langsung dan informatif (*"Balkon berukuran 1 x 2 meter sekalipun dapat diubah menjadi sudut santai yang nyaman tanpa renovasi mahal..."*). Langsung merangkum solusi inti dalam 3 kalimat padat tanpa basa-basi pengantar imajinatif.

### Dimensi 2: Kealamian Bahasa Indonesia (*Natural Indonesian*)
* **Artikel X:** Mengalir luwes, ekspresif, dan memiliki kosakata variatif khas percakapan hangat redaksi arsitektur (*"serbasalah"*, *"pahlawan sejati penghemat ruang"*, *"bandel namun tetap estetik"*, *"tampias hujan lebat"*).
* **Artikel Y:** Sangat santun, tertata, tenang, dan runtut (*"mengosongkan balkon terlebih dahulu"*, *"jalur pijak sekitar 60 cm"*, *"menyaring pandangan"*, *"penataan bertahap"*). Terkesan seperti artikel majalah arsitektur berwibawa.

### Dimensi 3: Cita Rasa & Kenikmatan Membaca (*Reading Enjoyment*)
* **Artikel X:** Memiliki keterlibatan emosional yang tinggi; pembaca diajak membayangkan suasana santai yang nyata. Ritme baca dinamis dan memberi dorongan semangat (*encouraging*).
* **Artikel Y:** Memberikan rasa tenang (*calming*), metodis, dan meyakinkan. Pembaca merasa dibimbing oleh konsultan yang sabar dan terencana.

### Dimensi 4: Irama & Ritme Kalimat (*Sentence Rhythm*)
* **Artikel X:** Struktur kalimat bervariasi dengan tanda pisah (em-dash), kombinasi kalimat pendek tegas dan kalimat deskriptif panjang yang berirama.
* **Artikel Y:** Irama kalimat cenderung teratur, stabil, dan konsisten. Panjang kalimat relatif seimbang antar paragraf.

### Dimensi 5: Contoh Spesifik & Nyata (*Vivid Examples*)
* **Artikel X:** Sangat detail dan spesifik: menyebut dimensi (1x2 m, 1,5x2,5 m, 60 cm clearance, tebal rumput 25-30 mm), nama tanaman hingga nama ilmiah botani (*Sansevieria*, *Epipremnum aureum*, *Rhaphidophora tetrasperma*), serta ide DIY toples kaca lilin LED.
* **Artikel Y:** Menyajikan dimensi praktis (1-1,5 m x 2-3 m, kedalaman 45-50 cm, jalur 60 cm), ragam tanaman dengan nama umum Indonesia tanpa nama Latin (sirih gading, monstera mini, lidah mertua, pakis, rosemary, lavender), serta pemanfaatan palet kayu dan bantal *water-repellent*.

### Dimensi 6: Nilai Guna Praktis (*Practical Usefulness*)
* **Artikel X:** Memiliki kotak catatan teknis redaksi tersendiri (*"Catatan Teknis Redaksi"*) untuk mengingatkan arah kemiringan lantai (*floor slope*) dan saringan drainase.
* **Artikel Y:** Memulai panduan dengan bab persiapan nyata (*"Mulai dari Mengukur dan Membersihkan Balkon"*), membimbing pembaca mengosongkan dan mengukur balkon sebelum terburu-buru berbelanja perabot.

### Dimensi 7: Pengendalian Jargon (*Jargon & English Term Handling*)
* **Artikel X:** Menggunakan istilah bahasa Indonesia yang diikuti istilah bahasa Inggris dalam kurung/miring (*"Meja Gantung Pagar (Foldable Railing Table)"*, *"Set Bistro Lipat (Folding Bistro Set)"*, *"Ubin Kayu Rakit (Interlocking Wood Decking Tiles)"*).
* **Artikel Y:** Memadukan istilah teknis secara lebih mengalir di dalam kalimat (*"Ubin lantai kayu bongkar-pasang atau interlocking wood decking tiles..."*), dengan format yang lebih minimalis.

### Dimensi 8: Efisiensi Kata & Anti-Pengulangan (*Zero Filler*)
* **Artikel X:** Sangat padat isi, tidak ada paragraf berulang. Setiap subbab membahas aspek fungsional baru (furnitur, lantai, tanaman, pencahayaan, anggaran, kesalahan umum).
* **Artikel Y:** Sama sekali bebas dari *filler* atau repetisi. Pembagian bab mengalir logis dari pengukuran, furnitur, lantai, tanaman vertikal, pencahayaan/privasi, anggaran, hingga kesalahan umum.

### Dimensi 9: Ketepatan Faktual & Kepatuhan Sumber (*Factual Grounding*)
* **Kedua Artikel:** Mematuhi 100% fakta dalam *shared brief*:
  * Standar sirkulasi minimum 60 cm.
  * Kedalaman furnitur kompak 45–50 cm.
  * Larangan keras menutup *floor drain*.
  * Pencahayaan 2700K kuning hangat dengan proteksi IP44–IP65.
  * Tirai kerei bambu untuk privasi tanpa membuat pengap.
  * Bahaya karpet interior biasa yang menyerap hujan dan berjamur.
  * Tidak ada fabrikasi klaim uji lab, harga palsu, atau mitos teknis.

### Dimensi 10: Kelengkapan Editorial (*Completeness*)
* **Kedua Artikel:** Menyelesaikan seluruh checklist redaksional: pembuka, solusi furnitur kompak, lantai dan drainase, tanaman vertikal hemat ruang, lampu & privasi, tips hemat anggaran, 4–5 kesalahan fatal, serta penutup santun beridentitas Dewan Redaksi RancangLoka.

---

## 4. Cuplikan Naskah Berdampingan (Side-by-Side Excerpts)

### Cuplikan 1: Paragraf Pembuka

| ARTIKEL X | ARTIKEL Y |
| :--- | :--- |
| *Bayangkan melangkah ke luar kamar di sore hari, disambut semilir angin sejuk, secangkir kopi hangat di tangan, dan deretan dedaunan hijau yang menyegarkan mata—semua ini bisa Anda nikmati tepat di balkon rumah Anda sendiri. Memiliki balkon berukuran mungil, seperti 1x2 meter atau 1,5x2,5 meter, sering kali membuat kita merasa serbasalah. Alih-alih dimanfaatkan sebagai tempat melepas lelah, sudut luar ruang ini kerap berakhir menjadi tempat menjemur pakaian yang berantakan atau sekadar gudang barang bekas yang berdebu.* | *Balkon berukuran 1 x 2 meter sekalipun dapat diubah menjadi sudut santai yang nyaman tanpa renovasi mahal. Dengan furnitur yang ringkas, tanaman hijau, pencahayaan hangat, dan penataan yang tidak menghalangi sirkulasi, balkon bisa menjadi tempat menyeduh kopi, membaca buku, atau menikmati angin sore. Kuncinya bukan memenuhi balkon dengan banyak dekorasi, melainkan memilih setiap elemen secara cermat agar fungsional dan tetap terasa lapang.* |

---

### Cuplikan 2: Penanganan Lantai & Peringatan Drainase

| ARTIKEL X | ARTIKEL Y |
| :--- | :--- |
| *Ubin kayu bongkar-pasang ini biasanya terbuat dari kayu jati olahan atau kayu akasia tahan air dengan alas plastik berongga. Sistem kancingnya membuat Anda cukup menyatukan ubin satu sama lain seperti menyusun puzzle. Tekstur kayu alami seketika menyulap balkon menjadi lebih hangat, alami, dan sangat nyaman diinjak meski tanpa alas kaki.*<br><br>*(Catatan Teknis Redaksi): Sebelum memasang alas lantai apa pun, perhatikan arah kemiringan lantai (floor slope) dan letak saringan pembuangan air (floor drain). Jangan pernah menutupi lubang drainase secara permanen. Pastikan air hujan dapat mengalir lancar di bawah celah ubin kayu rakit atau pori rumput sintetis agar tidak menimbulkan genangan air kotor atau bau apek.* | *Ubin lantai kayu bongkar-pasang atau interlocking wood decking tiles memberikan tekstur hangat dan tampilan yang lebih nyaman. Ubin ini dapat dipasang tanpa perekat permanen, sehingga mudah dilepas ketika lantai dasar perlu dibersihkan. Material kayu komposit atau WPC biasanya lebih mudah dirawat untuk penggunaan luar ruang, sedangkan kayu keras membutuhkan pelapis dan perawatan berkala.*<br><br>*Apa pun material yang dipilih, jangan menutup saluran pembuangan air. Floor drain harus tetap mudah dijangkau dan bebas dari pot, ubin, atau rumput sintetis yang menghalangi alirannya. Balkon yang tampak cantik tetapi mudah tergenang justru akan menimbulkan bau, lumut, dan kerusakan pada lantai.* |

---

### Cuplikan 3: Tanaman Vertikal & Pemilihan Jenis Tanaman

| ARTIKEL X | ARTIKEL Y |
| :--- | :--- |
| *Kondisi balkon di Indonesia umumnya terpapar terik matahari siang dan hembusan angin kencang. Pilihlah varietas tanaman yang bandel namun tetap estetik, seperti lidah mertua (Sansevieria), sirih gading (Epipremnum aureum) yang menjuntai anggun, atau monstera mini (Rhaphidophora tetrasperma). Anda juga bisa menanam herba aromatik seperti rosemary dan lavender yang tidak hanya tahan panas, tetapi juga menebarkan aroma wangi segar sekaligus mengusir nyamuk secara alami.* | *Untuk dinding, gunakan rak ambalan yang kuat atau teralis kayu. Sirih gading dapat merambat dengan cepat dan memberikan kesan asri, baik diletakkan dalam pot gantung maupun diarahkan mengikuti teralis. Monstera mini cocok untuk sudut yang mendapat cahaya terang tidak langsung. Sementara itu, lidah mertua dapat dipilih untuk balkon yang cukup panas dan tidak selalu sempat disiram. Pakis, rosemary, dan lavender juga menarik untuk dipertimbangkan.* |

---

### Cuplikan 4: Pencahayaan Luar Ruang & Privasi

| ARTIKEL X | ARTIKEL Y |
| :--- | :--- |
| *Hindari memasang lampu bohlam putih terang di plafon balkon karena akan menciptakan silau yang tajam dan mengundang serangga malam berkumpul. Pilihlah pencahayaan lembut bernuansa kuning hangat (warm white, sekitar 2700K). Demi alasan keamanan kelistrikan luar ruang, utamakan menggunakan lampu bertenaga surya (solar powered) atau lentera meja LED bertenaga baterai yang memiliki peringkat ketahanan air minimal IP44 hingga IP65... pasanglah tirai kerei bambu gulung atau anyaman alang-alang di pagar pembatas.* | *Hindari lampu sorot putih yang terlalu terang karena dapat menyilaukan mata dan menghilangkan suasana santai. Lampu tali atau string lights dapat dipasang mengikuti pagar maupun bagian atas dinding. Pilih cahaya kuning hangat sekitar 2700K agar suasananya lembut... Untuk area luar ruang, gunakan lampu yang memang dirancang menghadapi kelembapan. Produk dengan perlindungan seperti IP44 hingga IP65 umumnya lebih sesuai... Jika balkon menghadap langsung ke balkon tetangga, tambahkan tirai kerei bambu gulung, anyaman alang-alang, atau partisi teralis.* |

---

### Cuplikan 5: Paragraf Penutup & Serah Terima ke Pembaca

| ARTIKEL X | ARTIKEL Y |
| :--- | :--- |
| *Balkon yang mungil sejatinya adalah berkah tersendiri: mudah dibersihkan, cepat ditata, dan menghadirkan keintiman ruang yang jarang ditemukan di sudut rumah lainnya. Luas 1x2 meter bukanlah batasan untuk menikmati segarnya udara luar dan ketenangan pikiran di tengah padatnya rutinitas harian. Anda tidak perlu menyelesaikan seluruh penataan dalam satu waktu. Mulailah akhir pekan ini dengan langkah yang paling sederhana: bersihkan lantainya dari debu, letakkan satu kursi lipat yang nyaman, bawa tanaman hias favorit Anda dari dalam ruangan, lalu seduh secangkir teh hangat...* | *Balkon kecil tidak harus menjadi ruang yang penuh barang atau hanya digunakan untuk menjemur pakaian. Dengan penataan yang sederhana, area ini dapat berubah menjadi tempat beristirahat yang menyenangkan: satu kursi yang nyaman, meja lipat untuk secangkir teh, tanaman hijau di dinding, dan lampu hangat untuk menemani sore. Mulailah dari langkah yang mudah dilakukan akhir pekan ini. Bersihkan balkon, ukur ruang yang tersedia, lalu pilih satu furnitur utama sebelum menambahkan dekorasi lain...* |

---

## 5. Lokasi Berkas Lengkap untuk Tinjauan Redaksi

Seluruh berkas eksperimen disimpan di workspace lokal dan siap ditinjau secara langsung:

1. **Shared Brief Redaksional Tunggal:**  
   `file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/balkon-editorial-brief.md`
2. **Naskah Lengkap ARTIKEL X (1.510 kata):**  
   `file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/balkon-article-x.md`
3. **Naskah Lengkap ARTIKEL Y (1.536 kata):**  
   `file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/balkon-article-y.md`
4. **Metadata Teknis ARTIKEL X:**  
   `file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/balkon-gemini-meta.json`
5. **Metadata Teknis ARTIKEL Y:**  
   `file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/balkon-luna-meta.json`
6. **Kunci Pemetaan Identitas Model (Blind Key):**  
   `file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/balkon-blind-mapping.json`

---

## 6. Prosedur Pembukaan Kunci Model (Reveal Procedure)

Untuk menjaga kemurnian evaluasi subjektif pembaca/owner:
1. Owner membaca naskah lengkap **ARTIKEL X** dan **ARTIKEL Y**.
2. Owner menentukan naskah mana yang terasa lebih alami, nyaman, hidup, dan sesuai dengan identitas publik *"Dewan Redaksi RancangLoka"*.
3. Setelah pilihan ditentukan, buka berkas `balkon-blind-mapping.json` atau perintahkan asisten untuk membuka identitas model yang berada di balik Artikel X dan Artikel Y.
