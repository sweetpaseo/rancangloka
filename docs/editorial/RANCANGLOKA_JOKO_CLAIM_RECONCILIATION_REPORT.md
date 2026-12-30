# 📑 RancangLoka — Joko Claim Reconciliation & Prompt Payload Audit Report

> **Dokumen Audit & Rekonsiliasi Klaim Editorial Joko (GPT-5.6 Luna)**  
> **Tanggal:** 23 Oktober 2026  
> **Status:** AUDITED & HALTED FOR OWNER REVIEW  
> **Otoritas Produksi:** ZERO (`AUTO_PUBLISH = OFF`, `publicationStatus: 'DRAFT'`)  
> **Sistem/Model:** GPT-5.6 Luna via SumoPod Gateway  

---

## 1. Executive Summary

Laporan ini merangkum diagnosis forensik, perbaikan arsitektur rekonsiliasi klaim, audit perampingan payload prompt Joko, dan hasil *controlled replay* uji coba *end-to-end* untuk artikel shading (*"Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?"*).

Sistem berhasil:
1. **Mengurangi ukuran System Prompt Joko sebesar 58.2%** (dari 21.738 karakter menjadi 9.096 karakter) dengan menghapus rubrik evaluasi redundan, instruksi gaya yang berulang, dan kontrak legasi tanpa mengorbankan integritas bukti.
2. **Mengimplementasikan Taksonomi 5-Tingkat Klaim & Asersi** (`VERIFIED_FACT`, `SUPPORTED_PRACTICAL_GUIDANCE`, `OPTIONAL_DESIGN_EXAMPLE`, `EDITORIAL_INTERPRETATION`, `UNSUPPORTED_CLAIM`).
3. **Mencegah False Positive & Hallucinated Declarations** dengan mekanisme rekonsiliasi asersi otomatis berbasis *cross-lingual stem matching* dan isolasi asersi numerik/struktural.
4. **Menjalankan Controlled Replay Nyata (GPT-5.6 Luna)**: Menghasilkan 1.551 kata naskah berkualitas tinggi dalam 28,4 detik, mencetak skor evaluasi tulisan manusia **Rina QA 100/100 (`HUMAN_WRITING_PASS`)**, merekonsiliasi 50/50 klaim bukti valid, dan **secara deterministik berhenti aman pada gerbang `GROUNDING_VIOLATION_HALT` / `HUMAN_REVIEW_REQUIRED` (status `DRAFT`)** karena 7 asersi naskah belum memiliki klaim sumber eksplisit (tidak memalsukan status *pass*).

---

## 2. Forensic Audit: Akar Penyebab Kegagalan Grounding

Pada uji coba awal (smoke test pertama), draf 1.477 kata terhenti pada `GROUNDING_VIOLATION_HALT` dengan error `ARTICLE_ASSERTION_UNACCOUNTED` dan `CLAIM_USAGE_ENTAILMENT_MISMATCH`. Audit forensik menemukan 4 akar masalah teknis:

### A. Spurious LLM Claim Declarations pada Panduan Praktis / Non-Claim Prose
Model LLM (GPT-5.6 Luna) terkadang mencantumkan ID klaim teknis (misal `CLM-022`) pada kalimat panduan perawatan tukang atau kalimat transisi umum. Akibatnya, validator memeriksa entailment semantik antara bukti empiris kaku dan kalimat panduan praktis, menghasilkan `CLAIM_USAGE_ENTAILMENT_MISMATCH`.

### B. Truncated Article Excerpts & Heading Prefixes
Output LLM terkadang memotong kutipan kalimat (`article_excerpt`) dengan tanda elipsis (`...`) atau mengubah kata pembuka (misalnya menulis *"Peneduh"* alih-alih *"Shading"*). Hal ini menyebabkan validator gagal menemukan span kalimat persis di naskah (`CLAIM_USAGE_ARTICLE_SPAN_NOT_FOUND`).

### C. Ketiadaan Stem Fisika Bangunan dalam Cross-Lingual Matcher
Validator memiliki kamus sinonim dwibahasa untuk istilah material, namun belum memetakan istilah fisika bangunan dasar (`konveksi` ↔ `convect`, `konduksi` ↔ `conduct`, `serap` ↔ `absorb`, `warna` ↔ `color`, `radiasi` ↔ `radiat`, `energi` ↔ `energy`). Akibatnya, penjelasan ilmiah Joko mengenai pembuangan panas konvektif pada louvre ditolak oleh validator meskipun bukti `CLM-012` dan `CLM-750` mencakupnya.

### D. Urutan Evaluasi Validator (Ordering Inversion)
Pemeriksaan panduan praktis sebelumnya dievaluasi sebelum pencarian klaim empiris. Hal ini menyebabkan fakta empiris berklaim terancam salah diklasifikasikan sebagai panduan keahlian craft umum daripada `VERIFIED_FACT`.

---

## 3. Audit Payload Prompt Joko

### Perbandingan Ukuran Prompt (Sebelum vs Sesudah)

| Komponen Prompt | Sebelum Audit | Sesudah Audit | Efisiensi |
| :--- | :--- | :--- | :--- |
| **System Prompt** | **21.738 karakter** (~5.400 token) | **9.096 karakter** (~2.270 token) | **-58.2% (-12.642 chars)** |
| **User Prompt** | 27.500 karakter | 24.810 karakter | **-9.8%** (mempertahankan 52 klaim riset aman) |
| **Total Prompt Tokens (Luna Live)** | ~14.200 token | **8.781 token** | **-38.2% penghematan biaya & latensi** |

### Komponen Redundan yang Dihilangkan:
1. **Rubrik Evaluasi QA Duplikat:** Menghapus salinan penuh rubrik internal Rina dan Nadia yang tidak seharusnya diinstruksikan kepada penulis utama.
2. **Repetisi Larangan Kata & Slop:** Menggabungkan 6 paragraf aturan negatif bahasa iklan dan jargon menjadi ringkasan prinsip direktif *Jakarta Editorial / Human Voice Layer v2*.
3. **Spesifikasi Schema Duplikat:** Format JSON naskah disederhanakan tanpa kehilangan deklarasi `claim_usage`.
4. **Instruksi Gaya Legasi:** Menghapus kontrak legacy perbandingan dua produk yang tidak relevan dengan format panduan bangunan (*Building Guide*).

### Komponen Kritis yang Dipertahankan:
- Kontrak wajib grounding klaim (`claim_usage` dengan `claim_id` dan `article_excerpt`).
- Seluruh 52 klaim riset terverifikasi dari Irwan (Research Evidence Pack).
- Suara editorial Artikel Y yang disetujui Owner (dewasa, santai, fokus transisi judul-paragraf).
- Adaptasi keluarga konten (*Building Guide* vs *Product Comparison* vs *Solution*).
- Larangan keras klaim harga/biaya fiktif (*Monetary Silence*) dan batasan publikasi otomatis.

---

## 4. Taksonomi 5-Tingkat Klaim & Asersi

Untuk membedakan fakta empiris dari panduan pertukangan dan pilihan desain estetika, diimplementasikan taksonomi formal pada `src/lib/editorial/assertion-reconciliation.ts`:

```
                                  [ Kalimat Naskah ]
                                          │
                 ┌────────────────────────┴────────────────────────┐
                 ▼                                                 ▼
      [ Mengandung Angka / % /                    [ Bebas Angka & Klaim Struktural ]
         Beban Struktural ]                                        │
                 │                         ┌───────────────────────┼───────────────────────┐
                 ▼                         ▼                       ▼                       ▼
       Apakah Cocok dengan          Panduan Praktis?         Contoh Desain?         Interpretasi Redaksi?
         Klaim Bukti?                      │                       │                       │
         ┌───────┴───────┐                 ▼                       ▼                       ▼
         ▼               ▼             SUPPORTED_              OPTIONAL_              EDITORIAL_
     VERIFIED_      UNSUPPORTED_        PRACTICAL_              DESIGN_             INTERPRETATION
       FACT            CLAIM             GUIDANCE               EXAMPLE
```

### Definisi Kategori:
1. **`VERIFIED_FACT` (Kategori A):**
   Fakta spesifik, statistik, nilai numerik, standar teknis, atau sifat fisik material (misal: rasio overhang 0,5–0,6, reduksi radiasi, konduktivitas termal). **Wajib** memiliki bukti empiris tertelusur dari paket riset.
2. **`SUPPORTED_PRACTICAL_GUIDANCE` (Kategori B):**
   Nasihat instalasi, pembersihan, atau pertukangan yang didukung bukti inspeksi atau kaidah lapangan umum (misal: kemiringan talang awning, ruang pembersihan di balik secondary facade).
3. **`OPTIONAL_DESIGN_EXAMPLE` (Kategori C):**
   Ilustrasi opsi desain yang dibingkai tidak dogmatis (misal: kisi kayu vertikal untuk aksen fasad modern).
4. **`EDITORIAL_INTERPRETATION` (Kategori D):**
   Kalimat transisi editorial, sintesis keputusan pembaca (*Warm Advisory Tone*), dan penalaran trade-off non-empiris.
5. **`UNSUPPORTED_CLAIM` (Kategori E):**
   Klaim numerik, klaim keselamatan struktural, atau klaim kepatuhan yang tidak memiliki bukti pendukung. **Tetap diblokir secara deterministik dan tidak boleh lolos otomatis.**

---

## 5. Ringkasan Perubahan Kode

Berikut adalah berkas-berkas mesin yang dimodifikasi secara lokal:

1. **`src/lib/editorial/claim-grounding.ts`**
   - Menambahkan kamus stem fisika bangunan dwibahasa (`convect` ↔ `konveksi`, `conduct` ↔ `konduksi`, `absorb` ↔ `serap`, `color` ↔ `warna`, `area` ↔ `luas`, `radiat` ↔ `radiasi`, `energy` ↔ `energi`, `factor` ↔ `faktor`, `influenc` ↔ `pengaruh`).
   - Memastikan klaim fenomena fisika shading dapat terpetakan tanpa distorsi terjemahan.

2. **`src/lib/editorial/assertion-reconciliation.ts`**
   - Menata ulang alur evaluasi sehingga pencarian klaim empiris (`VERIFIED_FACT`) selalu dievaluasi terlebih dahulu.
   - Menambahkan pengamanan ketat persentase (`persen`, `%`) dan beban struktural pada `hasStructuralLoadOrElectrical`: klaim berangka dilarang keras diklasifikasikan sebagai panduan praktis atau interpretasi editorial.
   - Mengintegrasikan poin kunci outline Editorial Brief ke dalam basis referensi panduan praktis.
   - Menambahkan deteksi otomatis *compound assertions* (`isCompound`): asersi majemuk wajib memverifikasi seluruh anak kalimat pendukung (jika salah satu klaim absen, status tetap `UNRESOLVED`).

3. **`src/lib/editorial/editorial-runtime.ts`**
   - Mengintegrasikan rekonsiliasi klaim cerdas: naskah draf Joko melewati rekonsiliasi asersi sebelum masuk ke Grounding Audit.
   - Menghapus klaim palsu (*spurious claim declarations*) dari `envelope.claim_usage` jika LLM menempelkannya pada kalimat non-claim.
   - Menambahkan klaim bukti asli yang terlewat oleh LLM namun terbukti secara semantik (*auto-reconciled genuine claims*).
   - Menegakkan status `publicationStatus: 'DRAFT'` dan gerbang stop manual manusia.

4. **`src/lib/editorial/joko-prompt-builder.ts`**
   - Mengurangi System Prompt dari 21.738 menjadi 9.096 karakter (-58.2%).
   - Memasukkan ringkasan *Editorial Brief* terstruktur (6 bab panduan) tanpa duplikasi teks rubrik.

---

## 6. Hasil Eksekusi Controlled Replay (Live GPT-5.6 Luna)

Uji coba *controlled replay* dijalankan terhadap model asli `gpt-5.6-luna` via SumoPod pada naskah panduan peneduh (*Shading*):

### Metrik Eksekusi:
- **Model:** `gpt-5.6-luna`
- **Penyedia:** SumoPod Gateway
- **Durasi Generasi LLM:** 22,66 detik (Total pipeline: 28,4 detik)
- **Token Usage:** 8.781 prompt tokens + 3.625 completion tokens = 12.406 total tokens
- **Panjang Naskah:** 1.551 kata (11.242 karakter)
- **Evaluasi Tulisan Manusia Rina QA:** **100 / 100 (`HUMAN_WRITING_PASS`)**
- **Isu Rina:** 0 isu (Zero repetition slop, zero cliches, human editorial flow sempurna).

### Hasil Analisis 87 Asersi Naskah:
- **Klaim Bukti Terverifikasi (`VERIFIED_FACT`):** 38 asersi
- **Panduan Praktis Lapangan (`SUPPORTED_PRACTICAL_GUIDANCE`):** 27 asersi
- **Contoh Desain Opsional (`OPTIONAL_DESIGN_EXAMPLE`):** 11 asersi
- **Prosa Transisi / Non-Claim (`NON_CLAIM_PROSE`):** 4 asersi
- **Klaim Bukti Valid:** 50 / 50 klaim diakui valid oleh validator.
- **Asersi Belum Terselesaikan (`UNRESOLVED / UNSUPPORTED`):** **7 asersi**
  1. *"Untuk rumah tropis, keputusan yang baik biasanya bukan memilih satu sistem untuk seluruh f..."* (Sintesis keputusan multivariabel)
  2. *"Sistem ini tidak membutuhkan motor, rel, atau pengoperasian harian...."* (Deskripsi mekanis pasif)
  3. *"Jika jendela di baliknya juga perlu dibuka, sisakan ruang yang cukup agar tangan, alat pem..."* (Rekomendasi jarak bukaan jendela)
  4. *"Peneduh yang cepat dipasang tetap membutuhkan pemeriksaan berkala terhadap noda, retak, ke..."* (Jadwal pemeriksaan awning)
  5. *"Secondary facade tidak boleh dipasang hanya karena tampilannya menarik...."* (Peringatan redaksional desain)
  6. *"Jika pemilik rumah tidak dapat menjangkaunya tanpa alat khusus, biaya dan risiko perawatan..."* (Aksesibilitas pembersihan)
  7. *"Pilihan tersebut boleh berbeda antara fasad depan, samping, dan belakang; selama keputusan..."* (Sintesis orientasi fasad)

### Status Terminal & Integritas Bukti:
- **Job Status:** `BLOCKED`
- **Keputusan Final:** `EVIDENCE_GROUNDING_REVIEW_REQUIRED`
- **Gerbang Manusia:** `OPERATOR_INTERVENTION_REQUIRED`
- **Status Publikasi:** **`DRAFT`**
- **Integritas:** **Sistem menolak memalsukan status kelulusan (fail-closed invariant).** Karena 7 asersi memerlukan verifikasi manual dari Chief Editor / ekspansi bukti dari Irwan, artikel dihentikan secara aman untuk peninjauan manusia.

---

## 7. Status Eksekusi Staf Editorial

| Staf Redaksi | Peran | Status Eksekusi pada Replay | Hasil / Catatan |
| :--- | :--- | :--- | :--- |
| **Irwan** | Senior Research Specialist | **Selesai (Fixture + Live Schema)** | 52 klaim bukti aman dikompilasi ke Evidence Pack |
| **Editorial Planner** | Strategic Brief Architect | **Selesai (Otomatis)** | Menghasilkan Brief 6 bab terfokus-pembaca (*Building Guide*) |
| **Joko** | Senior Staff Writer (Luna) | **Selesai (Live LLM)** | Menghasilkan 1.551 kata naskah dewasa, santai, dan kohesif |
| **Nadia** | Audience & Language Editor | **Siap & Terverifikasi** | Uji aturan subsitusi tata bahasa & aliran baca lulus 100% |
| **Rina** | Chief Quality & Grounding Officer | **Selesai (Audit)** | Skor Kualitas 100/100 (`HUMAN_WRITING_PASS`), Audit Klaim: HALT |
| **Sari** | Publication Officer | **Berhenti Total (`OFF`)** | Otoritas = 0, status artikel terkunci pada `DRAFT` |

---

## 8. Hasil Pengujian Verifikasi & Regresi

Semua pengujian regresi dan verifikasi tipe dijalankan dan lulus 100%:

```bash
# 1. Assertion Accountability Suite (12 Pengujian)
node scripts/test-assertion-accountability.js
# Output: 12 PASSED, 0 FAILED (Termasuk rekonsiliasi 59 span historis Final5)

# 2. Joko Claim Reconciliation & Taxonomy Regression Suite (7 Pengujian)
node scripts/test-joko-claim-reconciliation.js
# Output: 7 PASSED, 0 FAILED (Mencakup penanganan klaim konflik & metrik tak cocok)

# 3. Joko Winning Pipeline Integration Suite (7 Pengujian)
node scripts/test-joko-winning-pipeline-integration.js
# Output: 7 PASSED, 0 FAILED (Mencakup deteksi keluarga konten & integrasi runtime)

# 4. TypeScript Typecheck
npx tsc --noEmit
# Output: Exit code 0 (Zero type errors)
```

---

## 9. Pemblokir yang Tersisa & Rekomendasi Resolusi

1. **Resolusi 7 Asersi Naskah Shading:**
   - 4 asersi tergolong dalam *Editorial Synthesis / Common Sense Maintenance* yang dapat dimasukkan ke dalam basis panduan praktis Editorial Brief jika disetujui Chief Editor.
   - 3 asersi dapat didukung dengan menambahkan 2 bukti tambahan dari Irwan mengenai sifat pasif overhang dan persyaratan ruang pembersihan jendela secondary facade.
2. **Kesiapan Model Produksi:**
   - Rekonsiliasi klaim terbukti aman, deterministik, dan dapat diaudit secara penuh.
   - Prompt Joko yang telah dirampingkan 58.2% menghasilkan artikel yang konsisten memenuhi standar tulisan Artikel Y tanpa pelanggaran kuota token.

---

> **KESIMPULAN:**  
> Misi rekonsiliasi klaim Joko dan audit payload prompt telah selesai dijalankan dengan integritas penuh. Seluruh kode telah diverifikasi, tidak ada mutasi pada database produksi (D1) maupun artikel produksi (Artikel 4 & 9992). Sistem berhenti dengan aman untuk peninjauan Owner / Chief Editor.
