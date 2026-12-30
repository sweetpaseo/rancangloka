# 🔬 RancangLoka — Generalization Gap Analysis & Regression Audit

**Baseline Commit:** `657f2c6` (`feat/jev-lokamedia-integration`)  
**Tujuan Audit:** Mengevaluasi secara empiris apakah pipeline Hermes saat ini dapat memproses berbagai jenis artikel (*article archetypes*) secara konsisten tanpa perubahan kode sumber (*source code edits*).  
**Metodologi:** Analisis regresi historis terhadap 5 artikel nyata yang mewakili arketipe berbeda menggunakan data, fixture, dan kode aktif.

---

## 1. Kesimpulan Eksekutif: Apakah Sistem Saat Ini Mampu Melakukan Generalisasi?

> **JAWABAN AUDIT: TIDAK (CURRENT SYSTEM CANNOT GENERALIZE WITHOUT CODE MODIFICATIONS).**

Pipeline Hermes saat ini tampak "otonom" hanya ketika mengeksekusi topik yang telah di-*hardcode* sebelumnya di dalam basis kode (khususnya Artikel #10011 tentang Ventilasi Dapur dan Artikel Genteng Atap). Ketika dihadapkan pada arketipe lain:
1. **Classifier Topik Bertabrakan:** Deteksi arketipe berbasis kata kunci mentah (*crude keyword substring*) salah mengklasifikasikan artikel penataan denah arsitektur (#10000) menjadi dekorasi interior kamar tidur Japandi.
2. **Storyboard Terkunci pada Dapur:** Generator storyboard visual (`nadia-visual-storyboard.ts`) dan pengunci rumah (`house-identity.ts`) menyuntikkan spesifikasi kabinet dapur, kompor induksi, dan uap kompor ke semua artikel, bahkan untuk artikel dinding rembes atau balkon luar.
3. **Outline Kaku:** Pipeline perbandingan mengasumsikan perbandingan biner 2 opsi atap genteng, gagal menangani perbandingan 3 material atau perbandingan sistem mekanis non-atap tanpa patch manual.

---

## 2. Analisis Regresi Historis 5 Artikel Perwakilan Arketipe

```mermaid
flowchart TD
    subgraph ARTICLES["5 Artikel Representatif Arketipe"]
        A1["#9993: Dinding Rembes<br>(Problem/Solution)"]
        A2["#10011: Ventilasi Dapur<br>(Material Comparison)"]
        A3["#10000: Menata Denah 5-6m<br>(Technical Explainer)"]
        A4["#9992: Menata Balkon Sempit<br>(Design Inspiration)"]
        A5["Kusen: Aluminium vs UPVC vs Kayu<br>(Buying Guide / 3-Way)"]
    end

    subgraph ENGINE["Eksekusi Pipeline Saat Ini (Baseline 657f2c6)"]
        E1["detectEditorialArticleFamily()"]
        E2["compileReaderFocusedOutline()"]
        E3["generateNadiaVisualStoryboard()"]
        E4["HouseIdentityProfile Engine"]
    end

    subgraph OUTCOMES["Hasil Eksekusi Tanpa Modifikasi Kode"]
        O1["Defek C: Token Dapur Bocor ke Dinding Rembes"]
        O2["Lolos HANYA karena Hardcoding Penuh"]
        O3["Defek C: Salah Klasifikasi Jadi Japandi Decor"]
        O4["Defek B+C: Halusinasi Model & Skala Teraso"]
        O5["Defek A+C: Gagal Multi-Way & House Lock Tabrakan"]
    end

    A1 --> E1 --> O1
    A2 --> E1 --> O2
    A3 --> E1 --> O3
    A4 --> E1 --> O4
    A5 --> E1 --> O5
```

---

### Uji Kasus 1: Artikel #9993 — *Dinding Rembes dan Cat Menggelembung*
* **Arketipe:** **Problem / Solution** (Diagnosis kelembapan tanah vs talang bocor vs plesteran).
* **Hasil Eksekusi Tanpa Ubah Kode:** **GAGAL / RUSAK.**
* **Temuan Kegagalan:**
  1. *Klasifikasi:* Kata `'rembes'` pada judul memicu klasifikasi `PROBLEM_SOLVER` di `editorial-planner.ts:252`.
  2. *Struktur Outline:* Alih-alih menghasilkan 5 langkah diagnosis fisik (gejala $\rightarrow$ sumber masalah $\rightarrow$ alat ukur WME $\rightarrow$ solusi $\rightarrow$ pencegahan), engine mengembalikan fallback umum 4 heading: `Memahami Masalah Pokok di Lapangan`, `Pertimbangan Teknis dan Pilihan Solusi`, `Langkah Penanganan Praktis dan Perawatan`, `Keputusan yang Tepat untuk Rumahmu` (`editorial-planner.ts:1143-1176`). Ini menurunkan ketajaman diagnosis teknis RancangLoka menjadi naskah generik.
  3. *Visual Leakage (Fatal):* Modul `house-identity.ts:196-200` menyuntikkan token negatif mutlak: `'different kitchen cabinetry'`, `'inconsistent kitchen layout'`, dan `'different countertop material'`. Akibatnya, prompt visual Budi untuk dinding rembes dipenuhi instruksi tentang kabinet dapur dan meja kompor!
* **Klasifikasi Kegagalan:** **C. True Engine Defect** (Hardcoded kitchen negative tokens & generic fallback outline).

---

### Uji Kasus 2: Artikel #10011 — *Ventilasi Dapur Tanpa Jendela: Solusi Cooker Hood Resirkulasi vs Exhaust Fan Dinding*
* **Arketipe:** **Product / Material Comparison** (Sistem mekanis).
* **Hasil Eksekusi Tanpa Ubah Kode:** **BERHASIL (SEMPURNA).**
* **Temuan Analisis:**
  1. Pipeline berhasil memproses artikel ini **HANYA KARENA BASIS KODE DI-HARDCODE KHUSUS UNTUKNYA**:
     - `nadia-visual-storyboard.ts:158`: `const isKitchenVentilation = slug.includes('ventilasi-dapur') || ...`
     - `nadia-visual-storyboard.ts:272-367`: Menulis manual 3 slot inline khusus kompor induksi, uap wajan, dan filter cooker hood.
     - `house-identity.ts:121-166`: Fungsi khusus `getKitchenVentilationHouseProfile()`.
     - `house-identity.ts:54-70`: Skema `CoverObservedSceneLock` secara eksplisit memiliki atribut `cooktop_type` dan `hood_type`.
  2. Ini adalah bukti tak terbantahkan dari **Overfitting Arsitektural**: pipeline hanya "bekerja" jika developer menyisipkan percabangan `if (isThisSpecificArticle)` ke dalam engine.
* **Klasifikasi Kegagalan:** **C. True Engine Defect** (Ilusi otomasi via hardcoded branching).

---

### Uji Kasus 3: Artikel #10000 — *Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi, Bukaan, dan Ruang Tengah Tidak Pengap*
* **Arketipe:** **Technical Explainer / Spatial Planning** (Tata ruang & sirkulasi denah memanjang).
* **Hasil Eksekusi Tanpa Ubah Kode:** **GAGAL / SALAH ARAH.**
* **Temuan Kegagalan:**
  1. *Tabrakan Klasifikasi:* Di `editorial-planner.ts:266`, terdapat aturan:
     `if (combined.includes('menata')) return 'INSPIRATION_DECOR';`.
     Karena judul memuat kata `"Menata"`, artikel perencanaan denah arsitektur ini **secara keliru dipaksa menjadi artikel dekorasi interior**!
  2. *Outline yang Rusak:* Akibatnya, `editorial-planner.ts:1016-1080` mengembalikan outline untuk penataan ruang tamu Japandi/Skandinavia:
     - Heading 2: *"Paduan Warna yang Menenangkan Mata"* (membahas rumus warna 60-30-10!).
     - Heading 3: *"Memilih Furnitur Kompak dan Tekstur Alami"* (membahas kain linen dan rotan!).
     Naskah kehilangan total substansi teknis tentang balok lintel, ventilasi silang, dan perletakan void tangga.
  3. *Patch Tambalan di Storyboard:* Developer menyadari bug ini sebelumnya, namun alih-alih memperbaiki classifier, developer menambahkan patch khusus di `nadia-visual-storyboard.ts:217`: `const isDenahTownhouse = slug.includes('denah');` untuk menyelamatkan cover-nya saja.
* **Klasifikasi Kegagalan:** **C. True Engine Defect** (Crude keyword collision forcing decor rules on architecture).

---

### Uji Kasus 4: Artikel #9992 / Batch-1 Job 04 — *Menata Balkon Sempit Rumah Tinggal*
* **Arketipe:** **Design Inspiration / Small Space Optimization**.
* **Hasil Eksekusi Tanpa Ubah Kode:** **GAGAL SEBAGIAN (VISUAL).**
* **Temuan Kegagalan:**
  1. *Klasifikasi:* Terklasifikasi sebagai `INSPIRATION_DECOR` via keyword `'balkon'`.
  2. *Visual Mismatch:* Karena `house-identity.ts` secara default menggunakan palet interior indoor (`room_topology: 'Interior hunian kontemporer Indonesia'`), prompt yang dihasilkan Budi tidak memiliki batasan arsitektur balkon luar (void vertikal, railing besi, tampias air hujan).
  3. *Halusinasi Model AI:* Model diffusion Kling/Seedream menghasilkan area terbuka menyerupai *rooftop patio* atau teras lantai dasar yang luas (ditolak pada evaluasi Owner commit `b12ab99`). Tidak ada pembatasan fisik ketinggian lantai pada konfigurasi profil rumah.
* **Klasifikasi Kegagalan:** **B. Content/Model Limitation** (Diffusion sulit memahami skala balkon gantung) + **C. True Engine Defect** (House Identity mengasumsikan ruang indoor).

---

### Uji Kasus 5: Artikel Kusen — *Kusen Aluminium vs UPVC vs Kayu: Panduan Memilih Sesuai Karakter Bukaan*
* **Arketipe:** **Buying Guide / Multi-Material Comparison** (3-Way Comparison).
* **Hasil Eksekusi Tanpa Ubah Kode:** **GAGAL TOTAL (ENGINE BREAKDOWN).**
* **Temuan Kegagalan:**
  1. *Asumsi Biner:* `editorial-planner.ts:964-1013` menyusun outline komparasi yang mengasumsikan **tepat dua opsi**:
     - "Membandingkan sifat fisik kedua opsi..."
     - "Kapan memilih opsi pertama vs opsi kedua..."
     Struktur ini hancur dan membingungkan LLM ketika membandingkan 3 material sekaligus (Aluminium vs UPVC vs Kayu).
  2. *Kontradiksi House Identity Lock:* Kebijakan Photo-First mewajibkan seluruh foto inline berada di "satu rumah yang sama" (`SINGLE_HOUSE_ANCHOR`). Pada artikel komparasi 3 material kusen jendela, sistem menuntut gambar kusen aluminium, UPVC, dan kayu berada di ruangan yang sama pada jendela yang sama tanpa berubah-ubah. Ini menciptakan kontradiksi logika yang mustahil dipenuhi generator gambar.
* **Klasifikasi Kegagalan:** **A. Configuration Limitation** (Struktur komparasi kaku biner) + **C. True Engine Defect** (House Identity Lock v1.2 melarang variasi material jendela antar-shot).

---

## 3. Bukti Komit dan File untuk Setiap Defek Engine Terkonfirmasi

| Defek Terkonfirmasi | Lokasi File & Baris Kode | Komit Bukti | Dampak Nyata pada Produksi |
|---|---|---|---|
| **Hardcoding Topik Atap pada Planner** | `src/lib/editorial/editorial-planner.ts:896-960` | Commit `322a93c` | Memaksa outline atap genteng pada komparasi material non-atap; sempat membocorkan domain atap ke Canary #10011. |
| **Crude Keyword Collision ("menata")** | `src/lib/editorial/editorial-planner.ts:266-276` | Commit `ab1290b` | Artikel denah arsitektur 5–6 meter (#10000) terpaksa menjadi artikel dekorasi interior cat 60-30-10. |
| **Hardcoded Kitchen Appliance di House Lock** | `src/lib/editorial/house-identity.ts:54-76, 121-166, 196-200` | Commit `94c10d7`, `c8c2d80` | Menyuntikkan larangan `'different kitchen cabinetry'` dan `'countertop'` ke semua topik (bahkan untuk dinding rembes atau fasad). |
| **Bespoke Storyboard Hardcoding (#10011)** | `src/lib/editorial/nadia-visual-storyboard.ts:158-367` | Commit `352fd4e`, `d42222c` | Storyboard hanya memiliki logika detail untuk `isKitchenVentilation`; artikel lain dilempar ke generic fallback minim presisi. |
| **Asumsi Komparasi Biner (Hanya 2 Opsi)** | `src/lib/editorial/editorial-planner.ts:999-1004` | Commit `322a93c` | Komparasi 3 material (Aluminium vs UPVC vs Kayu) tidak dapat ditampung oleh engine tanpa outline pecah. |
| **House Lock Kontradiksi Komparasi Material** | `src/lib/editorial/house-identity.ts:8-12` | Commit `43c4b42` | Aturan `SINGLE_HOUSE_ANCHOR` melarang kusen jendela berganti material antar-shot, menggagalkan komparasi visual 3 bahan. |
