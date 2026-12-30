# 📋 RancangLoka — Paket Pemulihan Editorial Artikel C (Article C Editorial Recovery Packet)

> **DOKUMEN KONTROL SISTEM & AUDIT REDAKSI (INTERNAL HERMES)**  
> **Tanggal Evaluasi:** 26 Oktober 2026  
> **Status Draft Asli:** TERSIMPAN & TIDAK BERUBAH (`scripts/content-bootstrap/trials/job_trial_l4_sumopod_1792983301955-raw.md`)  
> **Receipt Percobaan Asli:** TERSIMPAN (`scripts/content-bootstrap/trials/job_trial_l4_sumopod_1792983301955-result.json`)  
> **Model Primer:** GPT-5.6 Luna via SumoPod (`SUMOPOD_API_KEY`) — *Keputusan Pemilik: Tetap, Tanpa Kompetisi Gemini*  
> **Standar Suara:** L4 Santai Berisi (*Jakarta Editorial / Konsultan Arsitektur Ramah*)  
> **Otoritas Publikasi:** 0 (Penerbitan Otomatis MATI, Nol Eksekusi LLM Berbayar Baru, Menunggu Persetujuan Pemilik)

---

## Ringkasan Eksekutif & Status Sistem

Sesi pengujian Voice L4 untuk Artikel C (*"Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?"*) menghasilkan draf utuh sepanjang **1.504 kata**. Evaluasi deterministik menghasilkan dua temuan utama:
1. **Rina (Human Writing Quality / Technical QA):** Memberikan skor **65/100** dengan keputusan `HUMAN_WRITING_REWRITE` akibat masalah kritis ketelusuran sumber bukti (*`CLAIM_SOURCE_PROVENANCE_MISSING`*, penalti -25) serta ketidaksesuaian entailment klaim.
2. **Nadia (Audience & Language Editor / Voice L4):** Memberikan skor **94/100** dengan keputusan `VOICE_3_L4_REVISION_REQUIRED`. Naskah memiliki ritme paragraf yang sangat baik (rata-rata 43 kata/paragraf), namun tertahan di dimensi *Conversational Naturalness* (skor 68) karena minimnya penanda transisi percakapan alami (hanya 1 penanda), ketiadaan butir checklist diagnostik mandiri, serta pengulangan pola kalimat bersyarat (*"Jika..."*) di bagian rekomendasi.

Semua artefak percobaan asli telah diamankan dan tidak dimutasi. Bug tampilan terminal pada runner (`QA Score: N/A`) telah diperbaiki secara minimal dan diverifikasi melalui test suite. Dokumen ini menyajikan audit menyeluruh dari Irwan (Integritas Riset), Rina (Audit Klaim), dan Nadia (Brief Revisi Suara L4) sebagai dasar revisi terarah.

---

## TASK A — Laporan Integritas Riset Irwan (Research Integrity Audit)

### 1. Perbandingan Inventaris Klaim: 768 Total vs 52 Preflight vs 24 Runtime

| Tahapan | Jumlah Klaim | Distribusi Sumber & Karakteristik |
| :--- | :---: | :--- |
| **Total Claim Inventory (Pack)** | **768** | • **679 klaim:** Studi fasad gedung perkantoran Chengdu, Tiongkok (*Aussino Academic Publishing House*, DOI: 10.52202/065147-0245)<br>• **66 klaim:** Wikipedia *Passive solar building design*<br>• **18 klaim:** Wikipedia *Solar gain*<br>• **4 klaim:** Fasad Cellular Automata (*Wolfram Research*, DOI: 10.25088/complexsystems.18.3.287)<br>• **1 klaim:** Brise-soleil Bangkok 1966–1969 (*IOP Publishing*, DOI: 10.1088/1755-1315/1629/1/012025) |
| **Preflight Author-Safe Claims** | **52** | • **40 klaim:** Wikipedia *Passive solar building design*<br>• **10 klaim:** Fasad gedung kantor Chengdu (parameter umum)<br>• **2 klaim:** Wikipedia *Solar gain*<br>*(716 klaim diblokir oleh Quality Gate karena ketidaksesuaian tipologi gedung komersial, iklim non-tropis, dan parameter simulasi numerik hiper-spesifik)* |
| **Runtime-Selected Claims (Joko)** | **18 (raw) / 25 (draft)** | • **Raw Envelope:** 17 klaim Wikipedia *Passive solar building design*, 1 klaim Wikipedia *Solar gain*<br>• **Draft Envelope (setelah rekonsiliasi):** 25 penggunaan klaim yang seluruhnya bermuara pada **hanya 1 URL Wikipedia** (*Passive solar building design*) |

### 2. Analisis Mengapa Bukti Runtime Menciut ke Hanya Dua URL Wikipedia
1. **Ketidaksesuaian Tipologi & Iklim Ekstrem pada Sumber Akademis:**
   Sebanyak 679 dari 768 klaim (88,4%) diekstraksi dari satu makalah ilmiah tentang optimasi selubung kaca gedung kantor bertingkat di Chengdu, Tiongkok. Makalah ini berfokus pada simulasi energi fasad kaca komersial di iklim subtropis lembap Tiongkok dengan sistem tata udara terpusat (HVAC). Ketika Joko diinstruksikan menulis panduan rumah tinggal tapak di iklim tropis Indonesia, klaim-klaim Chengdu secara alami dihindari karena tidak relevan bagi pemilik rumah.
2. **Sumber Lain Bersifat Teoretis / Sejarah Tunggal:**
   Sumber Wolfram membahas algoritma *Cellular Automata* untuk fasad kinetik parametrik, sedangkan sumber IOP membahas gedung komersial tahun 1960-an di Bangkok. Keduanya tidak menyediakan konsensus praktis hunian tropis.
3. **Akibat Redaksional:**
   Joko hanya memiliki prinsip-prinsip fisika umum dari artikel Wikipedia bahasa Inggris (*Passive solar building design* dan *Solar gain*) sebagai bahan baku yang lolos filter *author-safe*. Akibatnya, naskah 1.504 kata mengenai shading rumah tropis Indonesia bergantung pada rujukan sekunder ensiklopedis yang aslinya ditujukan untuk pemanasan matahari pasif di negara 4 musim (*temperate climate*).

### 3. Anomali CLM-048 (Kemiringan Kaca Atap / Skylight)
- **Teks Klaim:** *"Skylights admit harsh direct overhead sunlight and glare either horizontally (a flat roof) or pitched at the same angle as the roof slope... When the winter sun is low on the horizon, most solar radiation reflects off of roof angled glass... When the summer sun is high in the sky, most solar radiation enters through roof-angled glass..."*
- **Sumber:** Wikipedia *Passive solar building design*, Bagian: *Roof-angle glass and skylights*.
- **Akar Masalah:**
  Deskripsi sumber dalam paket bukti mengkategorikannya sebagai `INTERVENTION_EFFECT: Roof-angle glass and skylights`. Namun, topik naskah Artikel C adalah **sistem peneduh luar pada jendela dan dinding vertikal rumah tropis** (overhang, louver, awning, secondary facade). Sudut pantul kaca skylight miring pada musim dingin/panas negara 4 musim sama sekali tidak memiliki korelasi operasional dengan peneduh jendela di Indonesia. Klaim ini merupakan *noise* ekstraksi yang seharusnya didiskualifikasi sejak awal dari inventaris bukti.

### 4. Peringatan Provenans CLM-768 (Turunan Klaim yang Diblokir)
- **Teks Klaim CLM-768:** *"Keputusan intervensi fisik lebih relevan ketika didasarkan pada diagnosis mekanisme fisik dan evaluasi batas material lapangan."*
- **Kategori:** Rekomendasi tindakan editorial terapan berbasis bukti empiris.
- **Peringatan Rina (QA Penalty -25):**
  `CLM-768` ditandai diturunkan (*derived_from*) dari klaim `CLM-001` dan `CLM-003`. 
  - `CLM-001` diblokir (`allowed_for_authoring = false`) karena memuat klaim pengumpulan panas matahari pasif untuk musim dingin (*"in the form of heat in the winter and reject solar heat in the summer"*).
  - `CLM-003` diblokir (`allowed_for_authoring = false`) karena membahas tungku surya (*solar furnace*) dan pemanas air berenergi rendah (*low-grade energy needs*).
  - **Dampak Kritis:** Karena induk bukti (`CLM-001` dan `CLM-003`) tidak memenuhi syarat authoring untuk rumah tropis, seluruh rekomendasi yang mengklaim bersandar pada nomor klaim ini dinyatakan gagal telusur (*provenance broken*).
- **Rekomendasi Integritas Riset:** Jangan membuat sumber fiktif atau mengganti URL secara diam-diam. Klaim ini murni merupakan inferensi metodologis editorial RancangLoka dan harus dideklarasikan sebagai `EDITORIAL_INTERPRETATION` atau `PRACTICAL_GUIDANCE_POLICY`, bukan dipaksakan bersandar pada klaim Wikipedia yang tidak valid.

---

## TASK B — Audit Klaim & Asersi Rina (Claim & Assertion Review)

### 1. Tinjauan 17 Ketidaksesuaian Entailment (Claim-Usage Entailment Mismatches)

Pemeriksaan deterministik mendeteksi 17 kasus di mana Joko memasangkan kalimat draf dengan klaim dalam inventaris, tetapi verifikator semantik menandainya sebagai `UNCERTAIN` atau `CLAIM_USAGE_ENTAILMENT_MISMATCH`:

| No | Kalimat Asli Naskah | Klaim Terkait & Sumber | Mengapa Entailment Gagal / Tidak Cukup | Tindakan yang Direkomendasikan | Kebutuhan Riset Tambahan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | *"Kepraktisan ini tetap perlu diimbangi pemeriksaan teknis."* | **CLM-005** (*Wikipedia - As a science*): Upaya rekayasa pasif non-sepele dan evaluasi termografi pasca-konstruksi. | **Zero conceptual overlap:** Klaim sumber membahas kompleksitas kalkulasi simulasi termografi insinyur, sedangkan kalimat naskah membicarakan kepraktisan pasang awning/kanopi gantung pada rumah warga. | **Kualifikasikan:** Nyatakan sebagai anjuran kehati-hatian instalasi praktis tukang, lepaskan pemetaan paksa dari CLM-005. | Tidak (prinsip kehati-hatian umum). |
| **2** | *"Overhang cocok untuk perlindungan pasif yang menyatu dengan atap, louver untuk mengatur cahaya sekaligus menjaga aliran udara, awning untuk penanganan yang lebih cepat..."* | **CLM-032** (*Wikipedia - Indirect solar system*): Massa termal di belakang kaca selatan. | Sumber membahas dinding Trombe pemanas pasif musim dingin, bukan komparasi 4 jenis shading tropis. | **Pertahankan kalimat, lepaskan klaim:** Ini adalah kalimat sintesis editorial komparasi. | Tidak (taksonomi arsitektur umum). |
| **3** | *(Idem kalimat No. 2)* | **CLM-050** (*Wikipedia - Roof-angle glass*): Kamera termografi inframerah untuk audit energi kaca skylight. | Sumber membahas kamera termal audit skylight bandara. Tidak ada sangkut pautnya dengan ikhtisar komparasi shading. | **Lepaskan klaim dari kalimat.** | Tidak. |
| **4** | *(Idem kalimat No. 2)* | **CLM-002** (*Wikipedia - Passive energy gain*): Teknologi surya pasif tanpa perangkat mekanis. | Sumber hanya mendefinisikan sistem pasif vs aktif secara garis besar. Token overlap tidak memberi otoritas entailment komparasi. | **Lepaskan klaim dari kalimat.** | Tidak. |
| **5** | *(Idem kalimat No. 2)* | **CLM-014** (*Wikipedia - Radiative heat transfer*): Radiasi matahari dominan melalui atap dan jendela. | Sumber membahas fisika radiasi selubung bangunan, bukan kecocokan tipologi peneduh luar. | **Lepaskan klaim dari kalimat.** | Tidak. |
| **6** | *"Dampaknya dapat membantu menjaga kenyamanan termal dan mengurangi beban panas yang perlu ditangani pendingin udara, meskipun hasil akhirnya tetap dipengaruhi kelembapan..."* | **CLM-035** (*Wikipedia - Trombe walls*): Komposisi dinding beton gelap Trombe dengan celah udara 20–150 mm. | Sumber membicarakan detail dinding Trombe penyerap panas di negara dingin. | **Kualifikasikan kalimat, hapus kaitan CLM-035.** | Sertakan rujukan konservasi energi selubung tropis (SNI 03-6389-2000). |
| **7** | *(Idem kalimat No. 6)* | **CLM-053** (*Wikipedia - Operable shading*): Bahaya kelebihan kaca hadap khatulistiwa pada musim dingin/semi/gugur. | Sumber membahas orientasi kaca surya 4 musim, bukan pengaruh shading terhadap beban pendingin udara di Indonesia. | **Kualifikasikan kalimat, hapus kaitan CLM-053.** | Rujukan beban pendinginan hunian tropis. |
| **8** | *(Idem kalimat No. 6)* | **CLM-002** (*Wikipedia - Passive energy gain*): Pemanfaatan energi matahari tanpa sistem mekanis. | Definisi umum tidak membuktikan klaim penurunan beban pendingin udara secara spesifik. | **Pertahankan sebagai klaim kualitatif tanpa angka.** | Tidak. |
| **9** | *(Idem kalimat No. 6)* | **CLM-011** (*Wikipedia - The solar path*): Selisih 47 derajat ketinggian matahari di meridian langit antara musim panas dan dingin. | Perbedaan deklinasi surya 4 musim di lintang tinggi tidak relevan bagi fluktuasi sudut surya khatulistiwa Indonesia. | **Hapus pemetaan CLM-011.** | Masukkan data sudut lintasan matahari khatulistiwa (deklinasi ±23,5°). |
| **10** | *"Suhu permukaan di sekitar tubuh, kelembapan relatif, dan gerakan udara juga ikut memengaruhi bagaimana panas dirasakan."* | **CLM-053** (*Wikipedia - Operable shading*): Pemanasan berlebih kaca hadap khatulistiwa pada musim dingin. | Mismatch kategori: variabel kenyamanan termal manusia dipetakan ke perangkat peneduh mekanis Trombe. | **Lepaskan kaitan CLM-053.** | Cukup gunakan definisi kenyamanan termal ASHRAE 55 / SNI. |
| **11** | *(Idem kalimat No. 10)* | **CLM-002** (*Wikipedia - Passive energy gain*): Konversi sinar matahari menjadi panas di air, udara, massa termal. | Bukan dasar ilmiah kenyamanan termal fisiologis tubuh manusia. | **Lepaskan kaitan CLM-002.** | Idem. |
| **12** | *(Idem kalimat No. 10)* | **CLM-011** (*Wikipedia - The solar path*): 47 derajat selisih sudut surya musim dingin/panas. | Posisi matahari bukan variabel penentu kenyamanan termal fisiologis lokal tubuh. | **Lepaskan kaitan CLM-011.** | Idem. |
| **13** | *(Idem kalimat No. 10)* | **CLM-023** (*Wikipedia - Design elements*): Kesalahan aplikasi massa termal dan tangga terbuka di iklim sedang. | Konsep distribusi udara panas tangga lantai atas tidak mendukung definisi suhu radiasi rata-rata tubuh. | **Lepaskan kaitan CLM-023.** | Idem. |
| **14** | *(Idem kalimat No. 10)* | **CLM-035** (*Wikipedia - Trombe walls*): Tebal kaca dan rangka aluminium dinding Trombe. | Dinding Trombe tidak menguraikan persepsi kenyamanan termal tubuh manusia. | **Lepaskan kaitan CLM-035.** | Idem. |
| **15** | *(Idem kalimat No. 10)* | **CLM-014** (*Wikipedia - Radiative heat transfer*): Radiasi matahari dominan melalui atap dan jendela. | Radiasi matahari bangunan adalah beban eksternal, bukan persepsi kenyamanan termal subjektif penghuni. | **Lepaskan kaitan CLM-014.** | Idem. |
| **16** | *(Idem kalimat No. 10)* | **CLM-036** (*Wikipedia - Trombe walls*): Tebal dinding bata 250–350 mm dan jeda waktu rambat panas 8–10 jam. | Waktu rambat panas dinding Trombe 4 musim tidak menjelaskan pengaruh kelembapan relatif terhadap kenyamanan tubuh. | **Lepaskan kaitan CLM-036.** | Idem. |
| **17** | *"Material yang terpapar terik, hujan, dan kelembapan perlu diperiksa secara berkala."* | **CLM-005, CLM-033, CLM-035, CLM-051** (*Trombe walls, sloped glazing damage*). | Kalimat praktis perawatan fasad rumah tropis dipetakan ke kerusakan kaca miring akibat badai salju/es di Orlando (*Crowne Plaza*). | **Pertahankan kalimat sebagai panduan perawatan rumah tangga, lepaskan seluruh klaim Trombe/badai salju.** | Panduan durabilitas material tropis (kayu, uPVC, aluminium, baja ringan). |

### 2. Audit Kritis Pemetaan yang Tampak "ENTAILED" (Valid Palsu / Spurious)
Pemeriksaan mendalam terhadap 8 pemetaan yang ditandai `VALID` mengungkap bahwa sebagian besar merupakan **kecocokan token semu (spurious keyword match)** yang dihasilkan rekonsiliasi otomatis:
1. **Usage #3 (Klaim CLM-012):** Dipasangkan ke kalimat *"Jika terdapat kelembapan, rembesan, atau kerusakan sambungan, selesaikan pemeriksaan sumber airnya..."*. `CLM-012` berbicara tentang kenyamanan termal fisiologis (*health factors, ambient air temperature, relative humidity*). Mengaitkan kenyamanan termal manusia dengan instruksi mencari bocor atap adalah salah kaprah logika ilmiah.
2. **Usage #7 (Klaim CLM-012):** Dipasangkan ke perbandingan 4 jenis peneduh luar. Tidak ada kaitan langsung.
3. **Usage #9 (Klaim CLM-033):** Dipasangkan ke kalimat radiasi matahari menembus kaca. `CLM-033` adalah deskripsi sistem Trombe wall musim dingin.
4. **Usage #10 (Klaim CLM-031):** Dipasangkan ke kalimat bahwa shading membuat kaca tidak menerima radiasi langsung. `CLM-031` adalah formula volume massa termal (1 kaki kubik per 5-10 kaki persegi kaca selatan).
5. **Usage #22 (Klaim CLM-012):** Dipasangkan ke kalimat pemeriksaan berkala material luar terhadap cuaca.
- **Kesimpulan Rina:** Dari 8 pemetaan "VALID", **hanya 1 pemetaan yang benar-benar sahih secara ilmiah**, yaitu **Usage #18** (`CLM-012` dipasangkan ke kalimat tentang suhu radiasi, kelembapan relatif, dan pergerakan udara). Sisanya adalah artefak pemaksaan algoritma rekonsiliasi yang harus dibersihkan secara tegas.

### 3. Tinjauan 11 Asersi Deklaratif Tanpa Bukti (Unaccounted Assertions)
Naskah memuat 11 kalimat praktis bernas yang ditulis Joko tanpa mencantumkan ID klaim rujukan (`ARTICLE_ASSERTION_UNACCOUNTED`). Berikut analisis dan penanganannya:

1. *"Kaca mungkin sudah diberi tirai, tetapi permukaannya tetap hangat dan ruang di dekatnya terasa gerah."*  
   → **Status:** Observasi fisik nyata (*Lived Reality*). Tirai dalam menyerap radiasi dan memancarkan kembali panas ke dalam ruang. **Pertahankan**, kategorikan sebagai `EDITORIAL_INTERPRETATION: PHENOMENOLOGICAL_OBSERVATION`.
2. *"Ketika sinar matahari mengenai benda, sebagian energinya diserap, lalu benda tersebut menjadi lebih hangat dan memancarkan kembali panas dalam bentuk radiasi yang lebih panjang."*  
   → **Status:** Hukum fisika radiasi dasar (Hukum Planck / Radiasi Benda Hitam). **Pertahankan**, hubungkan ke prinsip fisika termal umum (`UNIVERSAL_PHYSICS`).
3. *"Karena itu, shading sebaiknya dibaca sebagai bagian dari sistem bangunan bersama ventilasi, atap, dinding, dan bukaan."*  
   → **Status:** Prinsip desain pasif terpadu. **Pertahankan**, tetapkan sebagai `PRACTICAL_GUIDANCE_POLICY`.
4. *"Karena itu, jangan menentukan ukuran hanya dari keinginan membuat bayangan selebar mungkin; periksa juga lintasan tempias, posisi jendela, dan ruang yang tersedia."*  
   → **Status:** Batasan lapangan arsitektural. **Pertahankan**, tetapkan sebagai `PRACTICAL_GUIDANCE_POLICY`.
5. *"Untuk rumah yang mengandalkan ventilasi silang, kisi-kisi sebaiknya tidak ditempatkan sebagai dinding tertutup tanpa memeriksa jalur masuk dan keluarnya udara."*  
   → **Status:** Panduan aerodinamika hunian tropis. **Pertahankan**, tetapkan sebagai `PRACTICAL_GUIDANCE_POLICY`.
6. *"Kepraktisan ini tetap perlu diimbangi pemeriksaan teknis."*  
   → **Status:** Kalimat pengingat netral. **Pertahankan**, deklarasikan sebagai frasa transisi (`NON_CLAIM_PROSE`).
7. *"Titik tumpu, arah buangan air, dan hubungan dengan dinding harus dipikirkan sebelum pemasangan."*  
   → **Status:** Integritas struktur kanopi/awning gantung. **Pertahankan**, tetapkan sebagai `PRACTICAL_GUIDANCE_POLICY`.
8. *"Ia lebih tepat dibaca sebagai tambahan yang dapat membantu satu bukaan tertentu, terutama jika masalahnya terlokalisasi dan perubahan besar pada bangunan belum diperlukan."*  
   → **Status:** Evaluasi proporsionalitas solusi. **Pertahankan**, tetapkan sebagai `EDITORIAL_INTERPRETATION`.
9. *"Periksa juga berat material, cara menahan angin, detail sambungan, kemungkinan tempias, serta kemudahan mengganti bagian yang rusak."*  
   → **Status:** Checklist kelayakan material secondary skin. **Pertahankan**, jadikan butir checklist mandiri terstruktur.
10. *"Pastikan bayangannya benar-benar jatuh pada kaca dan tidak menimbulkan masalah baru pada aliran air hujan atau batas lahan."*  
    → **Status:** Masalah batas lahan urban (*Garis Sempadan Bangunan/GSB*) dan air tetangga. **Pertahankan**, nilai budaya/hukum lokal yang sangat kuat.
11. *"Pilihlah berdasarkan arah matahari, gejala fisik yang benar-benar terlihat, jalur ventilasi, serta kemampuan Anda merawatnya dalam jangka panjang."*  
    → **Status:** Kalimat serah-terima agensi keputusan (*Warm Advisory Decision Handoff*). **Pertahankan mutlak**, tetapkan sebagai penutup kanonikal RancangLoka.

---

## TASK C — Brief Revisi Suara L4 Nadia (Audience & Language Editor)

### 1. Diagnosis Naskah Asli vs Golden Sample Artikel B
Naskah asli Artikel C sudah bebas dari jargon mentah dan tidak memiliki pelanggaran slang (*lo/gue*), namun naskah ini masih tertahan pada gaya **L3 (Esai Formal / Artikel Informatif Standar)**, belum mencapai **L4 (Santai Berisi / Suara Konsultan Ramah)** seperti pada Artikel B.

**Kelemahan Spesifik Naskah Asli:**
1. **Transisi Kaku & Akademis:**
   Transisi paragraf didominasi kata penghubung formal: *"Karena itu"*, *"Di samping itu"*, *"Dampaknya"*, *"Pada dasarnya"*. Hanya ada 1 transisi percakapan wajar di seluruh naskah 1.504 kata.
2. **Pola Kalimat Bersyarat yang Monoton & Berulang:**
   Di bagian rekomendasi (Bagian 7), Joko mengulang struktur kalimat bersyarat secara mekanis:
   - *"Jika jendela..."*
   - *"Jika masalah utama..."*
   - *"Jika rumah..."*
   - *"Jika satu dinding..."*
   - *"Jika gejalanya..."*
   - *"Jika dinding..."*
   - *"Jika terdapat..."*
   Pola ini membuat pembaca lelah dan membaca naskah seperti buku manual instalasi pabrik, bukan diajak berdiskusi oleh konsultan rumah.
3. **Ketiadaan Checklist Diagnostik Mandiri:**
   Artikel B memiliki Bagian 2 (*"Perbandingan Gejala dan Pemeriksaan Awal"*) dengan 4 butir checklist terstruktur yang sangat mempermudah pemilik rumah. Artikel C sama sekali tidak memiliki format checklist (`checklistItemsCount: 0`).
4. **Peluang Konteks Hunian Tropis Nyata yang Terlewatkan:**
   Naskah belum cukup mengeksplorasi friksi hidup nyata: panas radiasi sore hari di kamar tidur barat yang membuat dinding tetap hangat hingga jam 10 malam, tempias hujan angin saat musim barat yang masuk dari sela kisi-kisi, atau kanopi kain yang robek dan berlumut setelah 2 musim hujan di Indonesia.

### 2. Aturan Revisi Suara L4 (Anti-Crude Counter Rules)
> **PERINGATAN NADIA:** Jangan menaikkan skor transisi dengan cara menyisipkan *"Nah"*, *"Tapi"*, atau *"Yuk"* secara serampangan di awal setiap paragraf! Transisi santai L4 harus lahir dari **alur pikir alami orang yang sedang mengobrol**, bukan hasil manipulasi kata kunci.

- **Prinsip Tutur Konsultan:** Gunakan sudut pandang orang kedua yang bersahabat (*"Anda"* atau ajakan langsung tanpa kata ganti kaku).
- **Sensory & Lived Reality First:** Buka persoalan dengan sensasi yang dialami fisik penghuni (kamar gerah, dinding menyengat, pantulan silau di layar TV atau laptop).
- **Variasi Pola Rekomendasi:** Ganti formula *"Jika X, maka Y"* dengan studi kasus situasi rumah (misal: *"Untuk bukaan kamar tidur yang menghadap barat persis..."*, *"Beda ceritanya kalau bukaan Anda berada di lantai dua yang berbatasan langsung dengan talang tetangga..."*).
- **Checklist Diagnostik Aksi:** Wajib menyertakan 4–5 butir checklist diagnostik mandiri berformat bullet points di Bagian 2 untuk memandu pengamatan sebelum membeli material.

### 3. Matriks Transformasi Sebelum & Sesudah (Before vs After)

#### Kasus 1: Mengubah Pola Kalimat Bersyarat Monoton Menjadi Skenario Nyata Rumah
- **Sebelum (Naskah Asli):**
  > *"Jika satu dinding lebar menerima panas sore dan tampak menjadi sumber panas yang menetap, secondary facade dapat dipertimbangkan. Namun, jika masalahnya hanya silau pada jam tertentu di jendela ruang kerja, louver vertikal yang dapat digerakkan sudah cukup membantu tanpa harus membangun dinding ganda di seluruh sisi rumah."*
- **Sesudah (Gaya L4 Santai Berisi):**
  > *"Coba perhatikan dinding kamar tidur Anda di lantai dua saat jam delapan malam. Kalau plesteran dinding bagian dalam masih terasa hangat saat ditempel telapak tangan—padahal matahari sudah lama terbenam—bisa jadi dinding bata Anda bekerja seperti spons yang menyerap terik sore dan baru membuangnya ke dalam kamar saat malam tiba. Untuk kasus dinding barat yang terpapar seharian seperti ini, secondary facade dari kisi-kisi conwood atau roster berjarak bisa menjadi perisai yang sangat efektif. Sebaliknya, kalau keluhan Anda cuma silau di meja kerja saat jam dua siang, memasang louver vertikal yang bisa diatur sudutnya di depan jendela tentu jauh lebih masuk akal daripada merombak seluruh fasad rumah."*

#### Kasus 2: Menjelaskan Fisika Radiasi Kaca Tanpa Istilah Ensiklopedia Kaku
- **Sebelum (Naskah Asli):**
  > *"Inilah yang disebut solar gain, yaitu bertambahnya energi panas pada ruang atau benda karena menyerap radiasi matahari. Kaca bening meneruskan sebagian besar radiasi gelombang pendek dari matahari. Ketika radiasi ini masuk dan mengenai lantai, perabot, atau dinding dalam, energi tersebut diserap dan diubah menjadi panas."*
- **Sesudah (Gaya L4 Santai Berisi):**
  > *"Pernah merasa heran kenapa kamar tidur yang jendelanya sudah dipasangi gorden blackout tebal tetap saja terasa seperti sauna di siang hari? Masalahnya, gorden di dalam kamar itu ibarat menangkap maling setelah dia masuk ke ruang tamu. Kaca jendela biasa sangat mudah meloloskan radiasi matahari. Begitu sinar itu menembus kaca dan menimpa kasur, lantai, atau lemari, energinya terserap dan berubah jadi panas yang terperangkap di dalam ruangan—gejala fisik yang biasa disebut solar gain. Tirai kain Anda ikut panas, dan udara kamar tetap gerah. Kuncinya sederhana: tahan sinar itu di luar sebelum sempat menyentuh bidang kaca."*

#### Kasus 3: Memberikan Batasan Pemasangan Praktis (Air Hujan & Hubungan Tetangga)
- **Sebelum (Naskah Asli):**
  > *"Pastikan bayangannya benar-benar jatuh pada kaca dan tidak menimbulkan masalah baru pada aliran air hujan atau batas lahan. Periksa juga berat material, cara menahan angin, detail sambungan, kemungkinan tempias, serta kemudahan mengganti bagian yang rusak."*
- **Sesudah (Gaya L4 Santai Berisi):**
  > *"Sebelum tukang mulai mengebor dinding luar, ada dua hal sepele yang sering memicu drama: tempias air hujan dan batas tanah tetangga. Kanopi atau secondary facade yang bayangannya sempurna di musim kemarau bisa berubah jadi sumber masalah saat musim hujan lebat jika limpasan airnya justru menetes ke pekarangan sebelah atau tampiasnya membasahi dinding tetangga. Pastikan juga rangka peneduh di lantai atas punya angkur yang kuat menahan terpaan angin kencang, dan yang tidak kalah penting: Anda masih bisa menjangkaunya dengan tangga untuk sekadar membersihkan debu atau sarang burung."*

#### Kasus 4: Serah-Terima Keputusan Akhir yang Hangat & Memberdayakan
- **Sebelum (Naskah Asli):**
  > *"Pilihlah berdasarkan arah matahari, gejala fisik yang benar-benar terlihat, jalur ventilasi, serta kemampuan Anda merawatnya dalam jangka panjang. Pilihan terbaik bukan sistem yang paling rumit atau paling mahal, melainkan sistem yang bekerja tepat pada masalah bangunan Anda dan tetap aman digunakan dari tahun ke tahun."*
- **Sesudah (Gaya L4 Santai Berisi):**
  > *"Pada akhirnya, tidak ada satu jenis peneduh yang otomatis jadi penyelamat untuk semua rumah. Rumah tumbuh di perumahan padat tentu punya kendala batas lahan yang berbeda dibanding rumah sudut yang leluasa diterpa angin. Pilihlah peneduh luar berdasarkan arah datangnya matahari di rumah Anda sendiri, gejala fisik yang Anda rasakan sehari-hari, dan kesiapan Anda merawatnya secara berkala. Pilihan yang bijak bukan yang paling rumit atau paling mewah, melainkan yang menyelesaikan sumber panas tanpa menimbulkan repot baru di kemudian hari."*

---

## TASK D — Ringkasan Perbaikan Tampilan Runner Terminal

### Root Cause
Pada berkas `scripts/run-voice-l4-sumopod-trial.js`, baris 369 mengakses properti:
```javascript
const qaScoreDisplay = typeof qa.totalScore === 'number' ? `${qa.totalScore}/100` : 'N/A';
```
Namun objek `qaResult` yang dikembalikan fungsi `evaluateHumanWritingQuality` menggunakan penamaan properti standar snake_case:
- `total_score` (bukan `totalScore`)
- `status` atau `decision` (berisi `'HUMAN_WRITING_REWRITE'`)

Akibatnya, evaluasi menghasilkan `qa.totalScore === undefined`, sehingga terminal mencetak `QA Score: N/A` dan `QA Status: N/A` meskipun berkas hasil `job_trial_l4_sumopod_1792983301955-result.json` menyimpan nilai sebenarnya (`total_score: 65` dan `decision: 'HUMAN_WRITING_REWRITE'`).

### Perbaikan yang Diterapkan
Kode pada `scripts/run-voice-l4-sumopod-trial.js` telah diperbarui dengan aman:
```javascript
    if (result.qaResult) {
      const qa = result.qaResult;
      const rawScore = typeof qa.total_score === 'number' ? qa.total_score : (typeof qa.totalScore === 'number' ? qa.totalScore : null);
      const qaScoreDisplay = rawScore !== null ? `${rawScore}/100` : 'N/A';
      const qaStatusDisplay = qa.status || qa.decision || 'N/A';
      console.log('\n🔬 RINA HUMAN WRITING QUALITY:');
      console.log(`  QA Score:           ${qaScoreDisplay}`);
      console.log(`  QA Status:          ${qaStatusDisplay}`);
    }
```
Verifikasi regresi melalui `scripts/test-blocked-draft-persistence.js` membuktikan 10/10 pengujian PASS tanpa efek samping.

---

## Rencana Tindakan Terprioritas (Prioritized Revision Plan)

Berikut langkah kerja berurutan yang dirancang untuk dieksekusi setelah mendapatkan persetujuan pemilik:

```mermaid
flowchart TD
    A[Persetujuan Pemilik terhadap Paket Pemulihan] --> B[Langkah 1: Perapian Paket Bukti Irwan]
    B --> C[Langkah 2: Pembersihan Pemetaan Klaim Rina]
    C --> D[Langkah 3: Pembuatan Checklist Diagnostik Nadia]
    D --> E[Langkah 4: Eksekusi Revisi Naskah L4 via SumoPod]
    E --> F[Langkah 5: Verifikasi Ulang Nadia L4 & Rina QA]
    F --> G[Laporan Hasil Akhir & Pembekuan Naskah C]
```

### Langkah 1: Perapian Paket Bukti Irwan (Research Pack Sanitization)
- **Hapus Noise Non-Tropis:** Singkirkan klaim simulasi fasad kaca perkantoran Chengdu (679 klaim) dan klaim skylight miring salju Orlando (`CLM-048`, `CLM-051`).
- **Lepaskan Ketergantungan Palsu CLM-768:** Deklarasikan prinsip intervensi berbasis diagnosis fisik sebagai panduan kebijakan redaksional internal RancangLoka (`EDITORIAL_INTERPRETATION`), bukan klaim yang memaksakan turunan dari klaim tungku surya Wikipedia yang diblokir (`CLM-001`, `CLM-003`).
- **Suntikkan Rujukan Arsitektur Tropis Autentik:** Tambahkan rujukan standar selubung bangunan tropis Indonesia (SNI 03-6389-2000 Konservasi Energi Selubung Bangunan pada Bangunan Gedung, manual arsitektur tropis ITB/PUPR mengenai sudut jatuh peneduh khatulistiwa).

### Langkah 2: Pembersihan Pemetaan Klaim Rina (Claim Grounding Alignment)
- **Hapus 17 Mismatch:** Bersihkan pemetaan paksa pada klaim Trombe wall (`CLM-032`, `CLM-033`, `CLM-035`, `CLM-036`) dan pemanas air surya.
- **Batasi Pemetaan CLM-012:** Pertahankan `CLM-012` murni untuk kalimat mengenai variabel kenyamanan termal (suhu radiasi, kelembapan, aliran udara), lepaskan dari kalimat kebocoran atap dan perawatan cat.
- **Akui 11 Asersi Bernas:** Masukkan 11 asersi praktis pemilik rumah ke dalam skema *Supported Practical Guidance Policy* yang sah agar tidak memicu galat *`ARTICLE_ASSERTION_UNACCOUNTED`*.

### Langkah 3: Penyiapan Format Diagnostik & Brief Suara Nadia (Voice L4 Alignment)
- Susun 4 butir checklist terstruktur pada Bagian 2 naskah (*"Perbandingan Gejala dan Pemeriksaan Awal"*), meniru pola sukses Golden Sample Artikel B.
- Bongkar struktur pengulangan *"Jika..."* di Bagian 7 menjadi studi kasus berorientasi pemilik rumah (panas dinding barat, tempias hujan, sirkulasi silang, batas lahan tetangga).

### Langkah 4 & 5: Eksekusi Revisi Terkendali & Pengujian Kualitas
- Jalankan eksekusi revisi terarah pada modul Joko menggunakan SumoPod GPT-5.6 Luna dengan panduan suara L4 yang telah diperbarui.
- Pastikan skor Nadia mencapai `>= 85` pada dimensi *Conversational Naturalness*, skor Rina mencapai `>= 85` tanpa penalti provenans, dan seluruh invarian keselamatan RancangLoka tetap utuh.

---

## Invarian Keselamatan yang Terpenuhi
- [x] Naskah draf asli Artikel C (`job_trial_l4_sumopod_1792983301955-raw.md`) dipertahankan 100% tanpa perubahan.
- [x] Receipt JSON percobaan asli dipertahankan tanpa perubahan.
- [x] Tidak ada eksekusi panggilan LLM berbayar baru pada sesi pemulihan ini.
- [x] Tidak ada naskah pengganti yang di-generate sebelum persetujuan pemilik.
- [x] Tidak ada komit Git, push, atau deployment produksi yang dilakukan.
- [x] Perbaikan tampilan runner terminal telah selesai dan teruji.

---
**STATUS: STOP FOR OWNER REVIEW — MENUNGGU ARAHAN PEMILIK**
