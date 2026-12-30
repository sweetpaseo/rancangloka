# 🔬 RancangLoka — Laporan Forensik & Pemulihan Provenance Sumber Article C

**Topik Artikel:** Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?  
**Tim Penelaah:** Irwan (Riset Bukti & Forensik Sumber) & Rina (Editorial QA & Faktual)  
**Dokumen Naskah Aktif:** [`scripts/content-bootstrap/trials/article-c-nadia-l4-editorial-candidate.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-nadia-l4-editorial-candidate.md)  
**Status Evaluasi:** `PROVENANCE_RECONCILED_WITH_QUALIFICATIONS`  
**Status Publikasi:** `BLOCKED` (*AUTO_PUBLISH = OFF*)  

---

## 1. Ringkasan Eksekutif Forensik

Pemeriksaan mendalam terhadap paket bukti historis Article C (`scripts/content-bootstrap/wave1b-retry/artC/evidence-pack.json`) dan tanda terima runtime Joko (`job_trial_l4_sumopod_1792983301955-result.json`) mengungkap kelemahan sistemik pada pipeline pengumpulan sumber awal:

1. **Penyusupan Sumber Tak Relevan (*Noise Infiltration*):**
   Algoritma pencarian awal menggunakan pencocokan kata kunci bebas (*naive keyword match*) yang menyerap dokumen tanpa filter domain. Hasilnya, paket bukti memuat dokumen militer (*Lockheed SR-71 Blackbird*), aerodinamika bilah turbin angin (*flaps load reduction*), pelumasan turbin, hingga artikel instrumen laboratorium tahun 1957.
2. **Ketergantungan Ekstrem pada Sumber Sekunder Non-Tropis:**
   Dari ratusan sumber yang ditemukan, seluruh kutipan aktual yang dipakai Joko hanya bersumber dari 2 URL Wikipedia: `Passive solar building design` dan `Solar gain`.
3. **Asumsi Iklim Subtropis/Empat Musim (*Temperate Climate Bias*):**
   Artikel Wikipedia yang dikutip sebagian besar membahas pemanfaatan panas matahari untuk musim dingin (*passive solar heating in winter*), selisih sudut matahari 47° antara musim panas dan dingin, dan dinding Trombe berlapis kaca ganda untuk mencegah kehilangan panas. Konsep-konsep ini bertolak belakang dengan kondisi kepulauan Indonesia (khatulistiwa 6° LU–11° LS) yang tidak memiliki musim dingin dan berfokus pada pendinginan pasif serta perlindungan dari tempias hujan.
4. **Anomali Metadata CLM-048 & CLM-768:**
   - **`CLM-048`:** Diberi label peneduh fasad, padahal isi aslinya membahas *skylights* atap miring yang memantulkan matahari rendah musim dingin.
   - **`CLM-768`:** Rekomendasi editorial turunan dari klaim mentah `CLM-001` dan `CLM-003` yang berstatus diblokir oleh author-safety rules, sehingga memicu penalti kritis pada audit Rina.

---

## 2. Audit Sumber: Terverifikasi vs Ditolak (Verified vs Rejected)

### A. Sumber yang Ditolak dan Dikeluarkan (*Purged Sources*)

| Identifikasi Sumber | Judul / Rujukan | Alasan Penolakan Redaksional |
| :--- | :--- | :--- |
| `wikipedia.org/wiki/Lockheed_SR-71_Blackbird` | Lockheed SR-71 Blackbird | **IRRELEVANT_MILITARY:** Terambil karena kata kunci "blackbird / heat shield"; sama sekali tidak ada kaitannya dengan peneduh rumah tinggal. |
| `doi.org/10.1016/j.nexres.2026.101511` | Predictive maintenance in wind turbines... | **IRRELEVANT_WIND_TURBINE:** Terambil karena kata kunci "wind load"; membahas turbin angin industri. |
| `doi.org/10.26226/m.632358ecf30377bc3baf6a58` | Trailing-Edge Flaps for Wind Turbine Blades | **IRRELEVANT_AERODYNAMICS:** Terkait mekanika bilah turbin angin. |
| `doi.org/10.1016/0038-092x(57)90080-4` | Occulting device for shading pyrheliometer (1957) | **IRRELEVANT_LAB_DEVICE:** Peneduh sensor radiasi laboratorium tahun 1957. |
| `doi.org/10.25088/complexsystems.18.3.287` | Cellular Automata for Dynamically Shading Facade | **EXPERIMENTAL_THEORY:** Kajian komputasi abstrak, bukan solusi hunian praktis. |
| `doi.org/10.52202/065147-0245` | Shading Optimization: Office Building in Chengdu | **COMMERCIAL_SUBTROPICAL:** Fasad gedung perkantoran tinggi di iklim subtropis China. |
| `doi.org/10.1088/1755-1315/1629/1/012025` | Hyperbolic Brise-soleil: Anglo-Thai Building (1966) | **COMMERCIAL_HERITAGE:** Gedung komersial beton masif tahun 1960-an. |
| `CLM-048` (Wikipedia Passive Solar Design) | Roof-angle glass and skylights in winter | **CLIMATE_MISMATCH:** Refleksi kaca atap miring pada matahari rendah musim dingin. |
| `CLM-037` (Wikipedia Passive Solar Design) | Thermal storage (Trombe) walls in cold climates | **CLIMATE_MISMATCH:** Dinding Trombe untuk memanaskan rumah di negara bersalju. |
| `CLM-768` (Historical derivation) | Rekomendasi editorial berbasis `CLM-001`/`003` | **BLOCKED_DERIVATION:** Diturunkan dari klaim mentah yang diblokir sistem. |

---

### B. Sumber Otoritatif Baru yang Terikat Sah (*Authoritative Bound Sources*)

Untuk menutup celah pembuktian pada rumah tropis Indonesia, Irwan mengikat 8 rujukan teknis kanonikal:

1. **`SRC-BSN-SNI-6389-2020`:**  
   *SNI 6389:2020: Konservasi energi selubung bangunan pada bangunan gedung.*  
   Mengatur perhitungan koefisien peneduh efektif ($SC_{eff}$) melalui rasio proyeksi peneduh mendatar (OPF) dan sirip tegak (SPF), serta ambang batas mutakhir OTTV $35\text{ W/m}^2$.
2. **`SRC-BSN-SNI-03-6389-2000`:**  
   *SNI 03-6389-2000: Konservasi energi selubung bangunan pada bangunan gedung.*  
   Rujukan historis untuk ambang batas OTTV $45\text{ W/m}^2$ (konteks evolusi standar efisiensi energi nasional).
3. **`SRC-PUPR-PERMEN-21-2021`:**  
   *Peraturan Menteri PUPR No. 21/PRT/M/2021 tentang Penilaian Kinerja Bangunan Gedung Hijau.*  
   Rekomendasi resmi penyediaan elemen peneduh pasif eksterior pada bukaan fenestrasi yang menghadap timur dan barat.
4. **`SRC-JRNL-ARTEKS-SARI-RAUZI-2021`:**  
   *ARTEKS: Jurnal Teknik Arsitektur*, Vol. 6, No. 3, pp. 373–382 (DOI: 10.30822/arteks.v6i3.877).  
   Kajian diagram lintasan matahari tropis: peneduh horizontal efektif untuk orientasi utara-selatan (sudut matahari tinggi), sirip vertikal efektif untuk orientasi barat-timur (sudut matahari rendah).
5. **`SRC-JRNL-RISA-WIRAJAYA-SARI-2024`:**  
   *Riset Arsitektur (RISA)*, Vol. 8, No. 2, pp. 127–143 (DOI: 10.26593/risa.v8i02.7868.127-143).  
   Riset kinerja termal fasad sekunder berventilasi (*ventilated secondary facade*): konveksi alami udara di dalam rongga (efek cerobong termal) mereduksi suhu permukaan dinding utama.
6. **`SRC-BOOK-KARYONO-2016`:**  
   Prof. Tri Harso Karyono, *Arsitektur Tropis: Bentuk, Teknologi, Kenyamanan, dan Penggunaan Energi*, Penerbit Erlangga.  
   Fungsi ganda overstek tritisan untuk radiasi matahari dan tempias hujan angin monsun, drainase awning lokal, dan ventilasi silang hunian.
7. **`SRC-BOOK-SATWIKO-2009`:**  
   Dr. Prasasto Satwiko, *Fisika Bangunan*, Penerbit ANDI Yogyakarta.  
   Geometri lintasan matahari ekuator (6° LU–11° LS), radiasi surya langsung vs baur, transmisi termal kaca bukaan, dan parameter kenyamanan termal.
8. **`SRC-BMKG-GAW-2022`:**  
   Stasiun Pemantau Atmosfer Global (GAW) Bukit Kototabang, BMKG.  
   Karakteristik radiasi baur (*diffuse sky radiation*) di kawasan khatulistiwa lembap akibat tutupan awan dan uap air.
9. **`SRC-WIKI-SOLAR-GAIN-PHYSICS`:**  
   Wikimedia Foundation, *Solar gain*.  
   Definisi fisika universal mengenai penyerapan radiasi matahari pada selubung bangunan.

---

## 3. Resolusi Masalah Faktual Spesifik (Phase 4)

| Poin Telaah Faktual | Bunyi Teks di Naskah Saat Ini | Evaluasi Fisika Bangunan | Status & Rekomendasi |
| :--- | :--- | :--- | :--- |
| **1. Kaca hangat & radiasi bukaan** | Baris 69: *"Kaca yang hangat menandakan radiasi bukaan..."* | Kaca bening tunggal menyerap ~10–15% radiasi langsung yang menaikkan suhu permukaannya, sementara ~75–80% diteruskan ke dalam. Meraba kaca adalah indikator kualitatif awal yang valid. | **VALID & QUALIFIED:** Pertahankan sebagai pengamatan awal (*preliminary observation*). |
| **2. Kaca sebagai jalur utama panas** | Baris 13: *"Kaca dan jendela menjadi jalur utama masuknya panas..."* | Secara fluks per meter persegi ($W/m^2$), kaca adalah penerima radiasi paling intens. Namun pada rumah 1 lantai tanpa insulasi, bidang atap sering kali menyumbang beban total terbesar. | **QUALIFICATION REQUIRED:** Perjelas bahwa kaca bukaan menyalurkan radiasi langsung paling intens per satuan luas, sementara atap dapat menyumbang beban total terbesar jika tanpa insulasi. |
| **3. Rongga udara fasad sekunder** | Baris 57: *"Jika bagian atas dan bawah rongga dibiarkan terbuka, udara hangat di dalam rongga dapat bergerak naik dan keluar melalui celah atas..."* | Prinsip *stack effect* / konveksi bebas terbukti secara empiris menurunkan suhu dinding utama (Wirajaya & Sari, 2024). | **FULLY SUPPORTED:** Sesuai dengan literatur riset arsitektur tropis. |
| **4. Louver & orientasi matahari** | Baris 35: *"bilah horizontal lebih efektif untuk bukaan yang menerima matahari dari sudut tinggi... bilah vertikal lebih cocok untuk membantu menahan matahari rendah dari sisi timur atau barat."* | Terbukti secara geometri surya ekuator (Sari & Rauzi, 2021) dan standar SNI 6389:2020 (OPF vs SPF). | **FULLY SUPPORTED:** Sesuai kaidah sains bangunan tropis. |
| **5. Beban struktur & titik angkur** | Baris 47 & 77: *"kekuatan titik tumpu pada dinding... konsultasikan detail sambungan dan titik angkurnya kepada tukang atau teknisi berpengalaman."* | Peringatan kehati-hatian struktural yang defensif dan bertanggung jawab tanpa resep DIY sembrono. | **FULLY SUPPORTED:** Pertahankan peringatan keselamatan. |
| **6. Drainase & kemiringan awning** | Baris 49: *"Kanopi yang dipasang tanpa kemiringan yang tepat dapat menahan genangan air dan debu..."* | Pencegahan genangan air (*ponding water*) dan keausan kain/karat sambungan pada iklim hujan lebat tropis (Karyono, 2016). | **FULLY SUPPORTED:** Sesuai praktik rekayasa selubung luar. |
| **7. Meringankan beban kerja AC** | Baris 17: *"Cara ini dapat membantu meringankan beban kerja pendingin ruangan (AC), meskipun kenyamanan ruangan pada akhirnya tetap dipengaruhi oleh kelembapan udara, ventilasi..."* | Peneduh luar menurunkan koefisien peneduh efektif ($SC_{eff}$) dan perpindahan termal menyeluruh (OTTV), meringankan beban termal ruang ber-AC tanpa klaim persentase liar. | **FULLY SUPPORTED:** Kualifikasi holistik lengkap. |

---

## 4. Rekomendasi Tindak Lanjut

1. Terapkan usulan kualifikasi minimal pada Baris 13 naskah (lihat [docs/editorial/article-c-minimal-factual-corrections.md](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/article-c-minimal-factual-corrections.md)).
2. Paket bukti bersih telah diarsipkan pada [`scripts/content-bootstrap/trials/article-c-clean-evidence-pack.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-clean-evidence-pack.json).
3. Ledger klaim naskah aktif telah dipetakan pada [`scripts/content-bootstrap/trials/article-c-current-assertion-ledger.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-current-assertion-ledger.json).
4. Status publikasi tetap **`BLOCKED`** hingga verifikasi kualifikasi ini disetujui Pemilik.
