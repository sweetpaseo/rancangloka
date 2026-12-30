# 📐 RancangLoka — Master Article Archetype Matrix

**Versi:** 1.0 (Audit Baseline Git 657f2c6)  
**Status:** Canonical Engineering Specification  
**Tujuan:** Mendefinisikan matriks konfigurasi untuk 6 arketipe artikel editorial RancangLoka agar dapat dieksekusi oleh **SATU ENGINE TUNGGAL** tanpa hardcoding judul, topik, atau skrip ad-hoc per artikel.

---

## 1. Filosofi Engine Tunggal (Single Configurable Engine)

RancangLoka tidak boleh membangun 6 sub-engine terpisah untuk 6 jenis artikel. Sebaliknya, pipeline inti (Irwan $\rightarrow$ Joko $\rightarrow$ Nadia $\rightarrow$ Rina $\rightarrow$ Sari) adalah **state machine tunggal yang menerima `ArticleArchetypeConfig`**.

```mermaid
graph TD
    A["Topic & Intent Input"] --> B["Archetype Resolver (Zod Schema)"]
    B --> C["Core Editorial Engine (Single Pipeline)"]
    C -->|Inject Evidence Protocol| D["Irwan Research Runtime"]
    C -->|Inject Structural Outline| E["Joko Prompt Builder"]
    C -->|Inject Visual Strategy| F["Nadia Visual Storyboard"]
    C -->|Inject Validation Rubric| G["Rina Fact & Voice Gate"]
    D & E & F & G --> H["Canonical Article Draft + Watermarked Media"]
```

---

## 2. Matriks 6 Arketipe Artikel Kanonikal

| Parameter | 1. Problem / Solution | 2. Product / Material Comparison | 3. How-to / Tutorial | 4. Design Inspiration | 5. Technical Explainer | 6. Buying Guide |
|---|---|---|---|---|---|---|
| **Contoh Artikel Nyata** | #9993 (*Dinding Rembes*), *Plafon Kamar Mandi Berjamur* | #10011 (*Hood vs Exhaust*), *Genteng Metal vs Beton* | *Cara Membersihkan Filter Karbon*, *Mengecat Ulang Dinding Berjamur* | #9992 (*Menata Balkon Sempit*), *Dapur Terbuka Semi-Outdoor* | #10000 (*Denah Rumah 5–6m*), *Fisika Ventilasi Silang Alami* | *Panduan Memilih Tandon Air*, *Memilih Pompa Pendorong Rumah 2 Lantai* |
| **Tujuan Pembaca** | Mendiagnosis akar masalah fisik dan memperbaikinya secara tuntas tanpa tertipu gejala kosmetik. | Menimbang trade-off fisik, biaya sistem, dan kesesuaian dua atau lebih opsi untuk kebutuhan rumahnya. | Menjalankan prosedur langkah-demi-langkah perbaikan/perawatan mandiri secara aman dan benar. | Memperoleh ide penataan ruang yang fungsional, lapang, dan estetis tanpa renovasi bongkar total. | Memahami logika arsitektur, sirkulasi ruang, atau perhitungan struktur di balik kenyamanan rumah. | Memilih spesifikasi produk dan kapasitas peralatan yang tepat tanpa over-spec atau salah beli. |
| **Struktur Editorial Wajib** | 1. Identifikasi Gejala & Kesalahan Diagnosa Kosmetik<br>2. Anatomi Fisik Akar Masalah<br>3. Alat & Cara Pembuktian di Lapangan<br>4. Langkah Perbaikan Terstruktur<br>5. Pencegahan Jangka Panjang | 1. Definisi & Mekanisme Kerja Masing-Masing Sistem<br>2. Skenario Efektivitas Lapangan<br>3. Konsekuensi Pemasangan & Persyaratan Ruang<br>4. Titik Lemah & Perawatan Berkala Tropis<br>5. Panduan Keputusan Sesuai Kondisi Rumah<br>6. Penutup Bersahaja (Warm Handoff) | 1. Kesiapan Alat, Bahan & K3 Keselamatan<br>2. Langkah Persiapan Permukaan / Pra-Pengerjaan<br>3. Urutan Eksekusi Utama (Step-by-Step)<br>4. Titik Kritis Kesalahan yang Sering Terjadi<br>5. Pengujian Keberhasilan & Waktu Tunggu/Kering | 1. Tantangan Ruang Sempit / Batasan Fisik<br>2. Strategi Zonasi & Sirkulasi Bergerak<br>3. Palet Material & Karakter Tekstur Alami<br>4. Pencahayaan & Hubungan dengan Bukaan Luar<br>5. Kompromi Perawatan Nyata di Iklim Tropis | 1. Gejala / Masalah Ruang yang Sering Dihadapi<br>2. Hukum Fisika Bangunan / Prinsip Geometri Ruang<br>3. Analisis Beban / Sirkulasi Udara & Cahaya<br>4. Rekomendasi Dimensi & Standar Ruang (SNI)<br>5. Implementasi pada Lahan Nyata | 1. Kriteria Penentu Kapasitas (Bukan Merek)<br>2. Jenis Material / Tipe Teknologi di Pasaran<br>3. Jebakan Spek & Klaim Brosur vs Kenyataan<br>4. Kebutuhan Instalasi Tambahan (Pipa/Daya)<br>5. Matriks Rekomendasi Sesuai Jumlah Penghuni |
| **Persyaratan Bukti (Irwan)** | Data fisika kelembapan (WME %, kapiler tanah), standar semen/waterproofing, reaksi karbonasi. | Data berat mati (kg/m²), SNI beban angin/beban atap, efektivitas penyerapan (m³/jam), kebisingan (dB). | Waktu pengeringan (curing), rasio pencampuran, toleransi ketebalan lapisan, urutan pengamplasan. | Ergonomi sirkulasi (lebar lorong min 80cm), bukaan cahaya alami, ketahanan UV material luar. | Standar SNI 03-6572-2001 / SNI 6572-2:2024 (ventilasi), rasio bukaan (min 10-20% luas lantai), balok lintel. | Rumus kebutuhan debit air/daya listrik, kapasitas efektif tangki per jiwa (liter/hari), tekanan kerja (bar). |
| **Strategi Visual (Nadia)** | **Macro & Diagnostic Photo:**<br>- Cover: Tampilan masalah nyata di ruangan.<br>- Inline 1: Detail kerusakan (cat melepuh/retak).<br>- Inline 2: Pembuktian alat ukur (moisture meter).<br>- Inline 3: Aplikasi perbaikan nyata. | **Comparative Context & Detail Photo:**<br>- Cover: Ruang dapur/atap terpasang rapi.<br>- Inline 1: Detail komponen sistem A (filter/lembaran).<br>- Inline 2: Detail komponen sistem B (baling-baling/genteng).<br>- Inline 3: Clearance / elevasi pemasangan. | **Step-by-Step Sequential Photo:**<br>- Cover: Hasil akhir perawatan/pekerjaan.<br>- Inline 1: Kondisi kotor / alat kerja siap pakai.<br>- Inline 2: Aksi pembersihan / aplikasi bahan.<br>- Inline 3: Detail pemasangan kembali yang benar. | **Spatial Atmosphere & Material Photo:**<br>- Cover: Sudut pandang luas ruangan terang.<br>- Inline 1: Detail tekstur material alami/tanaman.<br>- Inline 2: Bukaan sirkulasi / cahaya siang.<br>- Inline 3: Lived-in furniture kompak fungsional. | **Architectural Perspective & Detail Photo:**<br>- Cover: Ruang tengah lapang dengan void.<br>- Inline 1: Hubungan bukaan luar ke inner court.<br>- Inline 2: Detail balok lintel / tumpuan struktur.<br>- Inline 3: Sirkulasi ruang tanpa sekat gelap. | **Hardware Component & Spec Detail Photo:**<br>- Cover: Unit terpasang pada ruang servis/utilitas.<br>- Inline 1: Detail sambungan pipa / fitting inlet.<br>- Inline 2: Label spesifikasi / filter mekanis.<br>- Inline 3: Lokasi penempatan aman terhadap cuaca. |
| **Pemberlakuan House Identity Lock** | **MUTLAK (100% Identik):** Seluruh foto wajib berada di satu ruangan rumah yang sama. Masalah dan perbaikan tidak boleh berpindah rumah. | **SEBAGIAN (Context Only):** Cover dan foto instalasi harus di satu rumah; foto detail material/komponen lepas TIDAK BOLEH dipaksa ke rumah yang sama jika barang berbeda. | **MUTLAK (100% Identik):** Tahapan tutorial harus memperlihatkan objek dan ruangan kerja yang konsisten dari awal hingga selesai. | **LONGGAR (Gaya Arsitektur):** Mengunci karakter arsitektur (tropis modern), tetapi elemen dekoratif tidak boleh terlalu kaku menolak variasi tanaman/perabot. | **MUTLAK (100% Identik):** Denah dan geometri ruang harus konsisten; tidak boleh mencampur denah rumah 5m dengan denah rumah 10m. | **TIDAK BERLAKU (Multi-Produk):** Dilarang mengunci rumah tunggal! Setiap produk dapat berada di instalasi tipikal yang berbeda tanpa saling bertentangan. |
| **Ekspektasi Pengecualian Visual** | Foto mikroskopis jamur atau pembacaan layar alat ukur tidak memerlukan latar belakang furnitur rumah lengkap. | Perbandingan 3 material (misal: kusen aluminium vs upvc vs kayu) TIDAK BISA dipaksa terpasang di satu jendela yang sama. | Alat tangan (sikat, kape, obeng) berfokus pada benda kerja, mengaburkan background ruangan. | Variasi pencahayaan pagi vs sore diperbolehkan untuk menunjukkan adaptasi termal/cahaya. | Void vertikal memerlukan sudut low-angle / high-angle ekstrem yang berbeda dari eye-level standar. | Tangki air di dak beton luar berbeda lokasi dengan pompa pendorong di ruang servis bawah. |
| **Kriteria Keberhasilan QA (Rina)** | Ada angka toleransi kelembapan terukur; ada vonis pemisahan gejala vs penyebab; 0 klaim harga tanpa riset. | Pembahasan berimbang (tidak ada pemenang mutlak); biaya sistem dianalisis; 0 klaim "terbaik di dunia". | K3 disebutkan di awal; tahapan tidak ada yang terbalik; waktu tunggu kering jelas sebelum lapisan berikutnya. | Rumus estetika (misal 60-30-10) dilabeli opsional/heuristik (bukan dogma); sirkulasi nyata diutamakan. | Angka SNI dikontekstualisasikan (bukan hafalan angka mentah); proporsi bentang struktur masuk akal. | Panduan perhitungan kapasitas disertakan; jebakan watt/daya listrik diungkap; 0 endorsement merek sponsor. |

---

## 3. Aturan Desain Sistem: Anti-Hardcoding Invariant

1. **Dilarang Mengecek Kata Kunci Topik pada Level Core Engine:**  
   Engine dilarang memuat `if (topic.includes('atap'))` atau `if (slug.includes('ventilasi-dapur'))`. Semua parameter harus berupa konfigurasi tipe arketipe (`archetype.editorial_structure`, `archetype.visual_policy`).
2. **Kamus Negatif Spasial Bersifat Kontekstual:**  
   Dilarang menyuntikkan token negatif `'different kitchen cabinetry'` pada artikel yang bukan bertopik dapur. Token negatif harus diturunkan secara dinamis dari `room_type` yang ditentukan dalam brief.
3. **Pemisahan Validasi Visual Teknis dan Semantik:**  
   Metrik statistik gambar (ukuran file, aspek rasio) adalah gerbang teknis awal. Evaluasi kualitas semantik (apakah kompor induksi memiliki knop? apakah sudut kamera benar-benar 45°?) harus dilakukan oleh evaluator visi mandiri, bukan asumsi teks prompt.
