# RancangLoka — Editorial Go-Live Readiness & Content Production Master Plan

**Dokumen:** `RANCANGLOKA_EDITORIAL_GOLIVE_READINESS_20261029.md`  
**Misi:** `RANCANGLOKA_P0_CLOSEOUT_EDITORIAL_GOLIVE_PREP_1`  
**Tanggal:** 2026-10-29 (WIB)  
**Status Misi:** **PASS** (P0 Slug: Resolved/Transcription Error; P0 Color: 100% Match #73641E)  
**Editorial Readiness:** **READY WITH CONDITIONS** (Infrastruktur dan pipeline siap; penerbitan draf baru wajib melalui gerbang persetujuan manual manusia)  

---

## 1. Current Git and Deployment State

* **Active Git Branch:** `feat/jev-lokamedia-integration`
* **Verified Git HEAD:** `7e2923e` (`7e2923e9afb5ce86968ce1d51a66ffae8790382d`)
* **Cloudflare Production Worker:** `rancangloka` (`https://rancangloka.com`)
* **Active Production Worker Version:** `de250e22-0de3-4ef1-a7c5-53ec20102c9d` (100% traffic allocation)
* **Rollback Standby Version:** `4a242be8-367f-4e8b-8708-33abc6f6994f`
* **Database Otoritatif:** Cloudflare D1 `rancangloka_db` (`3a86e9ad-410f-4440-884e-2eb813ec4cf7`)
* **Working Tree:** Bersih pada file terlacak kode produksi; seluruh file kerja pengguna (*untracked worktree files*) tetap terjaga 100%.
* **Invarian Keselamatan:**
  * `AUTO_PUBLISH = OFF` (Seluruh draf AI berhenti di status `draft`)
  * `JEV_MODE = shadow` (Zero authority, non-blocking telemetry)
  * `PRODUCTION_AUTHORITY = 0` (Zero automated publishing to edge)

---

## 2. P0 Investigation 1: Article 4 vs Article C Slug Audit

### Latar Belakang & Investigasi
Pada laporan QA sebelumnya, tabel Section G sempat mencantumkan Article 4 dan Article C dengan slug yang sama (`perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`). Audit mendalam secara *read-only* langsung terhadap Cloudflare D1 `rancangloka_db` telah dilakukan untuk memastikan kebenaran data di tingkat database.

### Hasil Kueri Otoritatif Database D1:
```sql
SELECT id, slug, title, status, published_at, content_hash FROM articles WHERE id IN (4, 9);
```

| ID | Canonical Slug | Judul Artikel | Status | Published Timestamp | Content Hash |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **4** | `perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis` | Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis? | `published` | `2026-10-27 17:51:28` | `849251221a986701da4cf681e3f8ff2d08b04833115c7f6a661f59699808e257` |
| **9** | `memilih-sistem-shading-luar-rumah-tropis` | Memilih Peneduh Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade? | `published` | `2026-10-15 03:32:49` | `885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78` |

### Rekaman Tanda Terima Publikasi (Publication Receipts):
* **Article 4 (ID 4):**
  * Receipt ID: `rcpt_art4_bcf2c1552341`
  * Canonical URL: `https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`
  * Outcome: `SUCCESS`
  * Approval ID: `14` (`approved_by: owner_chief_editor`, `2026-10-27 17:51:28`)
* **Article C (ID 9):**
  * Receipt ID: `rcpt_artC_8341d2fda3bc`
  * Canonical URL: `https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis`
  * Outcome: `SUCCESS`
  * Approval ID: `12` & `13` (`approved_by: chief_editor`, `2026-10-15 03:32:41`)

### Verifikasi HTTP Live Edge:
* `https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis` ➔ **HTTP 200 OK** (252.287 bytes)
* `https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis` ➔ **HTTP 200 OK** (224.298 bytes)

### Kesimpulan Audit Slug:
**STATUS: RESOLVED (TRANSCRIPTION ERROR).**  
Tidak pernah ada tabrakan slug (*zero collision*) pada database D1 maupun routing Cloudflare Workers. Kedua artikel memiliki ID, slug, judul, naskah, approval, tanda terima penerbitan, dan URL publik yang terpisah secara independen dan berfungsi sempurna. Tabel pada dokumen laporan sebelumnya telah dikoreksi.

---

## 3. P0 Investigation 2: Scroll-To-Top Color Verification

### Latar Belakang & Investigasi
Ditemukan ambiguitas dalam laporan sebelumnya di mana tombol Scroll-to-Top dilaporkan berwarna `#caa95e`, sementara referensi visual yang disetujui untuk tombol Problem Solver adalah sekitar `#73641E`.

### Hasil Audit Kode & CSS Produksi Live:
1. **Definisi Token CSS Global (`src/styles/global.css` baris 14–15):**
   ```css
   :root {
     --primary: #73641E;
     --deep: #584A18;
     --lemon: #F5D95B;
     --lemon-soft: #FFF9E4;
     ...
   }
   ```
2. **Implementasi Komponen Problem Solver (`src/styles/global.css` baris 876–894):**
   ```css
   .btn {
     color: white;
     background: var(--primary); /* #73641E */
     ...
   }
   .btn:hover {
     background: var(--deep); /* #584A18 */
     color: white;
   }
   ```
3. **Implementasi Komponen ScrollToTop (`src/components/ScrollToTop.astro` baris 17):**
   ```html
   <button class="... bg-[var(--primary)] text-white shadow-md hover:bg-[var(--deep)] hover:shadow-lg focus-visible:ring-[var(--primary)] ...">
   ```
4. **Inspeksi Langsung CSS Live Edge (`https://rancangloka.com`):**
   * Nilai `--primary` yang ter-render di browser live: `#73641E`
   * Nilai `--deep` yang ter-render di browser live: `#584A18`

### Evaluasi Kontras Aksesibilitas WCAG AA:
* Warna Teks/Ikon: `#FFFFFF` (Putih)
* Warna Latar (`--primary`): `#73641E` (Rich Olive Moss)
* Rasio Kontras Terhitung: **5.91 : 1** (Melampaui standar WCAG AA 4.5:1 untuk teks normal dan 3.0:1 untuk elemen UI grafis)
* Rasio Kontras State Hover (`--deep` `#584A18`): **8.68 : 1** (Melampaui standar WCAG AAA 7.0:1)

### Kesimpulan Audit Warna:
**STATUS: MATCH (100% IDENTIK).**  
Tombol Scroll-To-Top dan tombol Problem Solver `.btn` menggunakan token desain yang sama persis (`var(--primary)` = `#73641E`, hover `var(--deep)` = `#584A18`). Angka `#caa95e` pada dokumen sebelumnya merupakan asumsi keliru dari penulis dokumen, bukan perbedaan kode produksi. Tidak ada perubahan CSS yang diperlukan di produksi.

---

## 4. Actual Editorial Publication Inventory

### A. Artikel Terbit Otoritatif di Cloudflare D1 (6 Artikel)

| ID | Judul | Slug | Kategori | Tanggal Terbit | Media Sampul | Provenans & Tanda Terima |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| **4** | Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis? | `/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis` | Arsitektur & Renovasi (3) | 2026-10-27 17:51:28 | `ef702415...webp` (Teras & Fasad) | Approval ID 14 / `rcpt_art4_bcf2c1552341` |
| **5** | Kusen Aluminium vs uPVC untuk Rumah Tropis di Indonesia | `/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia` | Material & Finishing (5) | 2026-09-28 06:10:39 | `631baf7a...webp` (Bukaan Kaca Teras) | Approval ID 9 / `rcpt_bbae85b48e1b2f8d` |
| **6** | Rekayasa Ventilasi Silang Alami untuk Rumah Tropis yang Lebih Nyaman | `/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman` | Sistem & Konstruksi (8) | 2026-09-13 23:05:51 | `rekayasa-ventilasi...-8422.webp` | Approved / Receipted |
| **7** | Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge? | `/jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge` | Kenyamanan Rumah (6) | 2026-10-07 01:24:49 | `b5cd5019...webp` (Kondensasi Kaca) | Approved / Receipted |
| **8** | Thermal Bridge Kusen Aluminium: Mengapa Permukaan Kusen Terasa Sangat Panas atau Dingin? | `/thermal-bridge-kusen-aluminium-penyebab-panas-dingin-solusi` | Material & Finishing (5) | 2026-10-07 01:28:26 | `8ecd77ff...webp` (Detail Sambungan) | Approved / Receipted |
| **9** | Memilih Peneduh Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade? | `/memilih-sistem-shading-luar-rumah-tropis` | Arsitektur & Renovasi (3) | 2026-10-15 03:32:49 | `4ee03637...webp` (Overhang & Louver) | Approval ID 12, 13 / `rcpt_artC_8341d2fda3bc` |

### B. Artikel Draf Internal di D1 (Non-Publik / Guarded 404) (3 Artikel)
* **ID 1:** `rancangloka-internal-ingest-smoke-test-2026-09-04` (Smoke test internal)
* **ID 2:** `rancangloka-internal-sender-smoke-2b3c...` (Smoke test internal)
* **ID 3:** `rancangloka-sender-runtime-smoke-test-2b3d-2...` (Smoke test internal)

### C. Antrean Draf Offline Batch 1 (Lokal, Menunggu Intake & Persetujuan) (3 Artikel)
1. **Draf 1 (Balkon):** `7 Ide Menata Balkon Rumah Kecil agar Nyaman`
   * Lokasi: `scripts/content-bootstrap/trials/balkon-article-y.md`
   * Status: Naskah lolos kalibrasi pemilik (Warm Advisory Tone, anti-slop, flow dewasa). Menunggu penyiapan paket aset media & metadata.
2. **Draf 2 (Dinding Lembap / Moisture Wall):** `Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah`
   * Lokasi: `scripts/content-bootstrap/batch-1/job-02-moisture-wall/`
   * Status: Telah diaudit & direparasi fakta teknis (SNI 2847, BRE Digest 245, 6-tahap diagnostik). QA Score 89.5 PASS.
3. **Draf 3 (Tata Denah / Interior Spatial):** `Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi dan Bukaan agar Ruang Tengah Tidak Pengap`
   * Lokasi: `scripts/content-bootstrap/batch-1/job-03-interior-spatial/`
   * Status: Telah diaudit & direparasi fakta teknis (SNI 03-6572 Pasal 4.3.2 ventilasi 5%). QA Score 90.5 PASS.

---

## 5. Editorial Go-Live Readiness Assessment (12 Capabilities)

| No | Kapabilitas Redaksi | Status Kesiapan | Komponen / Pengujian Pendukung | Catatan Operasional |
| :---: | :--- | :---: | :--- | :--- |
| **1** | Riset Kata Kunci Khas Indonesia | **READY** | SEON + Irwan Research Layer, Brave Search integration | Berfokus pada masalah riil rumah Indonesia, anti-volume fiktif |
| **2** | Penemuan Sumber & Bukti Faktual | **READY** | `source-ingestion-gate.ts`, `open-access-resolver.ts` | Mengutamakan SNI, PUPR, dan standar teknis terverifikasi |
| **3** | Ulasan Kualitas Redaksi Manusiawi | **READY** | Rina Truth & Quality Gate, Chief Editor boundary | Penilaian komprehensif tanpa ketergantungan model mentah |
| **4** | Suara Editorial Alami Indonesia | **READY** | Nadia Reader Voice Gate, Warm Advisory Tone | Gaya konsultan ramah, tanpa jargon membingungkan (*anti-slop*) |
| **5** | Alur Kerja Produksi Gambar Artikel | **READY** | LokaMedia Extension, Gemini/ChatGPT Bridge | Format WebP, rasio 16:9, resolusi tinggi (>= 600x338) |
| **6** | Dukungan Prompt Manual Copy-Paste | **READY** | LokaMedia Side-Panel Universal Fallback | Memungkinkan operator memasukkan prompt & hasil manual |
| **7** | Unggah Media & Integritas Provenans | **READY** | `media/service.ts`, `media/seo-naming.ts`, R2 | Penamaan SEO deskriptif, hash SHA-256, alt text wajib |
| **8** | FAQ Kontekstual Opsional | **READY** | `EditorialFAQ.astro`, `<details>/<summary>` murni | Zero-JS, 0 DOM render jika artikel tidak memiliki FAQ |
| **9** | Mesin Tautan Internal Dinamis | **READY** | Related Articles Engine di `src/lib/db.ts` | Relevansi semantik tinggi, supresi topik berulang |
| **10** | Metadata SEO & Sitemap Lengkap | **READY** | Google News Sitemap, RSS XML, HTML Sitemap | Validasi URL kanonikal, WCAG AA contrast, Schema.org |
| **11** | Antarmuka Persetujuan Publikasi | **READY** | Panel Admin `/admin/posts`, preview terproteksi | Otoritas mutasi strictly gatekeeper manusia |
| **12** | Tanda Terima & Kontrol Rollback | **READY** | `publication_execution_receipts`, Wrangler rollback | Penerbitan atomik, receipt idempoten, rollback instan |

---

## 6. Content-Production Blockers & Mitigasi

1. **Bloker 1: Ingestion Pipeline Batch D1 Belum Dijadwalkan ke Produksi**
   * *Status:* By Design (Keselamatan).
   * *Mitigasi:* Draf offline (Job 02, Job 03, dan Balkon) disiapkan dalam bentuk file siap-ingest dan diunggah melalui alur bertahap dengan otorisasi pemilik satu per satu.
2. **Bloker 2: Persyaratan Aset Gambar Sampul Otentik**
   * *Status:* Setiap artikel terbit wajib memiliki gambar sampul resolusi tinggi (>= 600x338), teks alt deskriptif bahasa Indonesia, dan metadata provenans.
   * *Mitigasi:* Menggunakan alur kerja kurasi LokaMedia atau aset foto/render arsitektur berlisensi yang tersimpan di R2.

---

## 7. Rencana Produksi Konten 4 Minggu (Target: 3 Artikel / Minggu)

### Ringkasan Strategi Editorial:
* **Fokus:** Masalah hunian tropis Indonesia nyata (panas sore matahari barat, tempias hujan, kelembapan, ventilasi, material bangunan, renovasi bertahap rumah tumbuh).
* **Tone of Voice:** *Warm Advisory Tone* — Konsultan arsitektur yang ramah, solutif, berbasis data teknis, dan mengembalikan agensi keputusan kepada pemilik rumah.
* **Format:** Komparasi berbobot, panduan langkah diagnostik, dan tips spasial denah.

---

### MINGGU 1: Pembukaan Batch 1 (Fondasi Solusi, Ruang, dan Balkon)

#### Artikel 1 (Solusi Diagnostik)
* **Judul Kerja:** *Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah*
* **Kategori:** Kenyamanan Rumah / Problem Solver
* **Niat Pencarian (Intent):** Mencari penyebab cat dinding bawah mengelupas dan bercak basah saat hujan deras.
* **Target Pembaca:** Pemilik rumah yang bingung membedakan bocor dari atap vs rembes kapiler tanah (*rising damp*).
* **Sudut Redaksi (Angle):** Alur eliminasi 6 langkah diagnostik. Jangan buru-buru cat ulang sebelum sumber air teratasi.
* **Kebutuhan Bukti:** Prinsip kapiler BRE Digest 245, campuran spesi plesteran trasram 1:2 vs 1:4.
* **Rencana Gambar:** Foto detail dinding plesteran terkelupas di dekat plin lantai vs dinding atas dekat talang jurai.
* **Internal Linking:** Tautkan ke Artikel 7 (Jendela Berkondensasi) dan Artikel 4 (Atap Metal vs Genteng).

#### Artikel 2 (Spasial & Desain)
* **Judul Kerja:** *7 Ide Menata Balkon Rumah Kecil agar Nyaman dan Teduh*
* **Kategori:** Arsitektur & Renovasi
* **Niat Pencarian (Intent):** Memanfaatkan area balkon 1,5x2 meter agar tidak menjadi tempat jemuran mati atau panas menyengat.
* **Target Pembaca:** Pemilik rumah 2 lantai tipe 36/60 atau 45/90 yang ingin area duduk santai sore.
* **Sudut Redaksi (Angle):** Pengendalian tempias hujan, pemilihan tanaman pot tahan panas, dan perabot tahan air.
* **Kebutuhan Bukti:** Beban mati pot tanaman beton vs fiber, kemiringan lantai balkon min 1–2% menuju floor drain.
* **Rencana Gambar:** Balkon sempit teduh dengan tanaman peneduh pot ramping dan kursi lipat kayu jati belanda ber-coating eksterior.
* **Internal Linking:** Tautkan ke Artikel 9 (Peneduh Luar / Shading) dan Artikel 6 (Ventilasi Silang).

#### Artikel 3 (Tata Denah & Sirkulasi)
* **Judul Kerja:** *Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi dan Bukaan agar Ruang Tengah Tidak Pengap*
* **Kategori:** Interior & Tata Ruang
* **Niat Pencarian (Intent):** Menata rumah tipe memanjang agar ruang tengah/keluarga tidak gelap dan pengap.
* **Target Pembaca:** Pemilik rumah cluster kavling standar 6x10m atau 6x12m.
* **Sudut Redaksi (Angle):** Membuka jalur angin dari fasad depan ke void belakang, rasio bukaan efektif SNI.
* **Kebutuhan Bukti:** SNI 03-6572 Pasal 4.3.2 (ventilasi minimal 5% luas lantai ruang hunian), bahaya merobohkan dinding struktural.
* **Rencana Gambar:** Denah aksometrik 3D rumah 6 meter memperlihatkan aliran udara biru melewati ruang tamu menuju void taman belakang.
* **Internal Linking:** Tautkan ke Artikel 6 (Ventilasi Silang) dan Artikel 5 (Kusen Aluminium vs uPVC).

---

### MINGGU 2: Material & Utilitas Dapur-Plafon

#### Artikel 4 (Komparasi Material)
* **Judul Kerja:** *Plafon PVC vs Gypsum untuk Area Lembap Rumah Tropis: Analisis Jamur, Lendut, dan Biaya Perawatan*
* **Kategori:** Material & Finishing
* **Niat Pencarian (Intent):** Memilih material plafon untuk kamar mandi, dapur basah, dan teras luar.
* **Target Pembaca:** Pemilik rumah yang plafon gypsum lamanya hancur berjamur akibat tempias atau bocor talang.
* **Sudut Redaksi (Angle):** Tidak ada material superior mutlak: Gypsum menang estetika sambungan rata (seamless), PVC menang 100% tahan air dan rayap.
* **Kebutuhan Bukti:** Ketebalan lembar PVC min 8mm, spesifikasi gypsum tipe Moisture Resistant (MR/hijau).
* **Rencana Gambar:** Komparasi split: tekstur plafon gypsum flat rapi di ruang tamu vs plafon PVC serat kayu di area teras semi-outdoor.
* **Internal Linking:** Tautkan ke Artikel 5 (Kusen uPVC) dan Artikel 1 (Dinding Rembes).

#### Artikel 5 (Utilitas & Problem Solving)
* **Judul Kerja:** *Exhaust Fan Dapur Tropis: Menghitung Kapasitas CFM, Titik Pasang, dan Jebakan Jalur Buang*
* **Kategori:** Kenyamanan Rumah
* **Niat Pencarian (Intent):** Asap dan bau masakan tumis/goreng tidak mau hilang meski cooker hood menyala.
* **Target Pembaca:** Pemilik rumah cluster tertutup yang posisi dapurnya berada di dalam rumah tanpa jendela luar.
* **Sudut Redaksi (Angle):** Membedakan exhaust dinding vs ceiling duct fan; jangan membuang uap minyak ke ruang di atas plafon.
* **Kebutuhan Bukti:** Formula pertukaran udara (Air Changes per Hour/ACH 15-20x untuk dapur), diameter pipa buang min 4-6 inci.
* **Rencana Gambar:** Diagram potongan dinding dapur memperlihatkan jalur ducting pipa exhaust miring keluar dengan penutup kisi anti-hujan (hood cap).
* **Internal Linking:** Tautkan ke Artikel 6 (Ventilasi Silang) dan Artikel 7 (Jendela Berkondensasi).

#### Artikel 6 (Konstruksi Dinding)
* **Judul Kerja:** *Bata Ringan vs Bata Merah: Ketahanan Rembes, Kecepatan Pasang, dan Insulasi Panas Dinding Barat*
* **Kategori:** Sistem & Konstruksi Rumah
* **Niat Pencarian (Intent):** Memilih jenis bata untuk renovasi dinding samping yang terpapar panas sore langsung.
* **Target Pembaca:** Pemilik rumah yang sedang merencanakan pembangunan dinding kamar atau renovasi ruang samping.
* **Sudut Redaksi (Angle):** Bata ringan unggul insulasi termal tapi sensitif air rembes jika plesteran cacat; bata merah unggul densitas dan keandalan tukang lokal.
* **Kebutuhan Bukti:** Konduktivitas termal bata ringan (k ~ 0.14 W/mK) vs bata merah (k ~ 0.60 W/mK), syarat semen instan tipis (thin-bed).
* **Rencana Gambar:** Dinding bata ekspos setengah terplester memperlihatkan ikatan hebel dengan spesi tipis vs bata merah konvensional.
* **Internal Linking:** Tautkan ke Artikel 8 (Thermal Bridge) dan Artikel 1 (Dinding Rembes).

---

### MINGGU 3: Kenyamanan Termal & Drainase Pekarangan

#### Artikel 7 (Eksterior & Lanskap)
* **Judul Kerja:** *Taman Depan Rumah Sempit Tanpa Merusak Drainase: Paving Pori, Lubang Biopori, dan Pilihan Tanaman*
* **Kategori:** Eksterior & Lanskap
* **Niat Pencarian (Intent):** Menghijaukan halaman depan ukuran 2x3m tanpa membuat air hujan menggenang ke carport.
* **Target Pembaca:** Penghuni perumahan yang halamannya sudah disemen habis lalu ingin dikembalikan sebagian menjadi area serapan.
* **Sudut Redaksi (Angle):** Konsep pekarangan ramah air (*sponge yard*); hindari pohon berakar tunggang perusak pondasi.
* **Kebutuhan Bukti:** Kapasitas serapan lubang biopori diameter 10cm kedalaman 100cm, koefisien limpasan air (C value) paving rumput vs beton.
* **Rencana Gambar:** Halaman depan rumah mungil dengan kombinasi stepping stone granit kasar, rumput gajah mini, dan biopori di sudut tanaman semak.
* **Internal Linking:** Tautkan ke Artikel 2 (Balkon) dan Artikel 9 (Peneduh Luar).

#### Artikel 8 (Insulasi Atap & Panas)
* **Judul Kerja:** *Peredam Panas Atap: Alumunium Foil Single vs Double Layer vs Glasswool untuk Rumah Tropis*
* **Kategori:** Material & Finishing
* **Niat Pencarian (Intent):** Menurunkan suhu kamar tidur lantai 2 di bawah atap genteng beton atau spandek.
* **Target Pembaca:** Pemilik rumah yang kamar atasnya terasa seperti oven sejak siang hingga larut malam.
* **Sudut Redaksi (Angle):** Alumunium foil memantulkan radiasi (radiant barrier), insulasi serat (glasswool/rockwool) menahan konduksi; kombinasi keduanya paling efektif.
* **Kebutuhan Bukti:** Nilai R (thermal resistance), bahaya rongga udara mati (*air gap*) tanpa ventilasi kisi nok atap.
* **Rencana Gambar:** Diagram potongan struktur reng atap, lapisan insulasi aluminium foil ber-bubble wrap di atas kaso kasau.
* **Internal Linking:** Tautkan ke Artikel 4 (Atap Metal vs Genteng) dan Artikel 8 (Thermal Bridge).

#### Artikel 9 (Sanitasi & Ventilasi)
* **Judul Kerja:** *Kamar Mandi Lembap Tanpa Jendela Luar: Desain Ventilasi Mekanikal, Roster Pipa, dan Skylight*
* **Kategori:** Kenyamanan Rumah
* **Niat Pencarian (Intent):** Mengatasi bau apek, lumut nat keramik, dan cermin berembun di kamar mandi tengah rumah.
* **Target Pembaca:** Pemilik rumah compact di mana posisi kamar mandi terjepit di antara dua kamar tidur.
* **Sudut Redaksi (Angle):** Menggabungkan penerangan alami skylight pipa dengan exhaust fan saklar otomatis ganda.
* **Kebutuhan Bukti:** Pertukaran udara minimal 8-10 ACH, posisi exhaust fan terjauh dari pintu masuk untuk menciptakan sweep effect.
* **Rencana Gambar:** Kamar mandi minimalis dengan cahaya alami lembut dari skylight kaca frosted di langit-langit dan dinding nat terawat bersih.
* **Internal Linking:** Tautkan ke Artikel 7 (Jendela Berkondensasi) dan Artikel 5 (Exhaust Fan Dapur).

---

### MINGGU 4: Interior Lantai, Cuaca & Rumah Tumbuh

#### Artikel 10 (Lantai & Keramik)
* **Judul Kerja:** *Lantai Granit Tile vs Keramik Homogeneous: Ketahanan Noda, Licin Basah, dan Pemuaian Popping*
* **Kategori:** Material & Finishing
* **Niat Pencarian (Intent):** Memilih penutup lantai ruang keluarga dan teras yang awet, tidak cepat kusam, dan aman untuk balita.
* **Target Pembaca:** Pemilik rumah yang berencana mengganti lantai keramik lama 30x30 atau membangun rumah baru.
* **Sudut Redaksi (Angle):** Beda glazed porcelain tile vs unglazed homogeneous; lebar celah nat minimal 2mm untuk menghindari popping saat cuaca panas ekstrem.
* **Kebutuhan Bukti:** Standar daya serap air (water absorption rate < 0.5% untuk porselen), koefisien gesek (dynamic coefficient of friction / DCOF > 0.42 untuk area basah).
* **Rencana Gambar:** Detail sambungan nat lantai granit tile ukuran 60x60 motif travertine doff yang dipasang presisi.
* **Internal Linking:** Tautkan ke Artikel 5 (Kusen Aluminium/uPVC) dan Artikel 1 (Dinding Rembes).

#### Artikel 11 (Selubung Fasad & Hujan)
* **Judul Kerja:** *Mencegah Tempias Hujan di Teras dan Bukaan Depan: Rasio Overhang, Sudut Kemiringan, dan Louver Penahan Angin*
* **Kategori:** Arsitektur & Renovasi
* **Niat Pencarian (Intent):** Air hujan kerap membasahi pintu masuk dan dinding teras depan saat hujan berangin kencang.
* **Target Pembaca:** Pemilik rumah dengan teras sempit atau kanopi minimalis yang airnya selalu muncrat ke dalam.
* **Sudut Redaksi (Angle):** Mengatur rasio proyeksi tritisan atap min 1–1.2 meter; penambahan kisi kayu/aluminium vertikal pemecah angin.
* **Kebutuhan Bukti:** Arah angin dominan monsun barat di Indonesia, sudut jatuh hujan rata-rata 30-45 derajat saat badai tropis.
* **Rencana Gambar:** Fasad rumah tropis dengan kanopi teras kanilever bertingkat dan kisi louver kayu ulin pelindung teras depan.
* **Internal Linking:** Tautkan ke Artikel 9 (Peneduh Luar / Shading) dan Artikel 4 (Atap Metal).

#### Artikel 12 (Struktur & Renovasi)
* **Judul Kerja:** *Merencanakan Rumah Tumbuh Dua Lantai: Pondasi Cakar Ayam, Titik Kolom, dan Penyiapan Dak Beton*
* **Kategori:** Sistem & Konstruksi Rumah
* **Niat Pencarian (Intent):** Membangun rumah 1 lantai sekarang, tapi siap ditingkat 2 lantai dalam 3–5 tahun ke depan tanpa membongkar total.
* **Target Pembaca:** Pasangan muda dengan anggaran terbatas yang merencanakan penambahan ruang bertahap.
* **Sudut Redaksi (Angle):** Investasi struktur awal (pondasi footplate dan stek kolom) yang tidak boleh dipotong hemat; pelapisan waterproofing dak sementara.
* **Kebutuhan Bukti:** SNI 2847 (persyaratan beton struktural untuk bangunan gedung), mutu beton K-250 / fc' 20 MPa untuk balok kolom.
* **Rencana Gambar:** Foto konstruksi pembesian kolom beton yang disiapkan dengan stek besi menjulur di atas dak talang yang rapi.
* **Internal Linking:** Tautkan ke Artikel 6 (Bata Ringan vs Bata Merah) dan Artikel 1 (Dinding Rembes).

---

## 8. Prioritas Produksi & Matriks Penugasan Staf

```
                                  [ALUR KERJA EDITORIAL KANONIKAL]
                                  
  SEON + Irwan          Joko                Nadia               Rina               Sari / Pemilik
 ┌────────────┐     ┌───────────┐       ┌───────────┐       ┌───────────┐        ┌────────────────┐
 │ Evidence & │ ──► │ Draft     │ ────► │ Reader    │ ────► │ Truth QA  │ ─────► │ Human Approval │
 │ Research   │     │ Authoring │       │ Voice QA  │       │ & Fact QA │        │ Gate (D1 Live) │
 └────────────┘     └───────────┘       └───────────┘       └───────────┘        └────────────────┘
                           ▲                  ▲                   ▲                       │
                           │                  │                   │                       ▼
                      Budi (Visual)      Budi (Alt/SEO)      Dimas (Edge)             PUBLISHED
```

1. **Prioritas 1 (P0): Paket Publikasi Batch 1 (3 Artikel Pertama)**
   * Draf naskah sudah siap di `scripts/content-bootstrap/`:
     * Balkon: `balkon-article-y.md`
     * Dinding Rembes: `job-02-moisture-wall/`
     * Tata Denah: `job-03-interior-spatial/`
   * Langkah: Finalisasi alt text deskriptif, kurasi aset gambar, registrasi ingest, ulasan Sari/Chief Editor.
2. **Prioritas 2 (P1): Eksekusi Minggu 2 (Plafon PVC, Exhaust Fan Dapur, Bata Ringan)**
   * Langkah: Kompilasi Evidence Pack oleh Irwan ➔ Penulisan draf oleh Joko ➔ Evaluasi Nadia ➔ Gerbang Rina.
3. **Prioritas 3 (P2): Eksekusi Minggu 3 & 4 (Drainase, Atap Insulasi, Kamar Mandi, Lantai, Fasad, Rumah Tumbuh)**

---

## 9. Recommended Next Executable Mission

**Misi Selanjutnya yang Direkomendasikan:**  
`RANCANGLOKA_BATCH1_INGEST_AND_APPROVAL_PREPARATION_1`

**Tujuan Misi:**  
Mempersiapkan berkas publikasi final untuk 3 artikel pertama (Balkon, Dinding Rembes, dan Tata Denah) ke format ingest database lokal, memverifikasi keterikatan gambar dan alt text deskriptif, dan menyajikannya ke panel admin dalam status `draft` siap persetujuan manual manusia tanpa mutasi produksi langsung.
