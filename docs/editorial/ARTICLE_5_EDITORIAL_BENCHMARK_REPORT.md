# 📊 Laporan Benchmark Editorial: Article ID 5 vs Article ID 4
**Tanggal Evaluasi:** 2026-10-17  
**Evaluator:** Rina (Editorial QA Primary), Nadia (Audience & Language Editor), Irwan (Evidence Researcher Lead)  
**Taraf Acuan:** RancangLoka Editorial Standard v2 (Weighted 100-Point Scorecard & Rejection Gates)  
**Status Evaluasi:** Read-Only Benchmark (Tanpa Modifikasi Naskah Produksi)

---

## 1. Ringkasan Eksekutif Benchmark

| Dimensi Evaluasi | Bobot | Article 4 (Rehabilitated) | Article 5 (Live Production) | Selisih / Analisis |
| :--- | :---: | :---: | :---: | :--- |
| **1. Ketepatan Teknis (*Technical Accuracy*)** | 25% | **22.0** / 25.0 | **20.0** / 25.0 | Article 4 unggul karena menggunakan data produk spesifik pabrikan (Lysaght Trimdek/Klip-Lok, Monier Elabana) dan rujukan harfiah SNI 1727:2020 C3.1-1. Article 5 sangat akurat secara prinsip fisika bangunan, namun masih bersandar pada standar umum (ASTM/ISO) tanpa spesifikasi merek profil lapangan Indonesia. |
| **2. Kemanfaatan bagi Pembaca (*Reader Usefulness*)** | 25% | **23.0** / 25.0 | **20.0** / 25.0 | Article 4 membuka dengan masalah riil pemilik rumah (renovasi rumah komuter, atap melorot, perdebatan dua tukang), 3 skenario keputusan personal, dan 6 pertanyaan inspeksi mandor. Article 5 memiliki tabel komparasi 10 dimensi yang sangat baik, namun skenario aplikasinya lebih konseptual. |
| **3. Bahasa Indonesia Alami (*Natural Indonesian Writing*)** | 20% | **18.0** / 20.0 | **16.5** / 20.0 | Article 4 menerapkan standar *Warm Advisory + Jakarta Editorial* penuh (kalimat bernapas pendek, konsultan ramah, tanpa kaku). Article 5 ditulis rapi dan tertib, namun masih bernuansa agak akademis-formal (*"Langkah pertama dalam menilai...", "Kendati demikian..."*). |
| **4. Integritas Bukti (*Evidence Integrity*)** | 15% | **13.0** / 15.0 | **13.0** / 15.0 | Keduanya kuat dan disiplin menerapkan *Monetary Silence* (nol estimasi harga tanpa verifikasi) serta nol sitasi fiktif. Article 4 memiliki audit claim ledger yang lebih granular. |
| **5. SEO & Arsitektur Informasi** | 10% | **8.5** / 10.0 | **8.5** / 10.0 | Keduanya memiliki struktur H1–H2–H3 logis, slug kanonikal deskriptif, dan integrasi tautan internal `/komparasi` dan `/solusi`. |
| **6. Spesifikasi Visual & Tautan Internal** | 5% | **4.5** / 5.0 | **3.5** / 5.0 | Article 4 dilengkapi briefing visual potongan melintang atap (`visual-brief-roof-assembly.json`). Article 5 belum memiliki artefak briefing visual eksplisit terpisah. |
| **TOTAL SKOR NUMERIK** | **100%** | **89.0 / 100.0** | **81.5 / 100.0** | Article 4: **LULUS (>= 85.0)**<br>Article 5: **DI BAWAH AMBANG (81.5)** |

---

## 2. Pemeriksaan Gerbang Penolakan (*Rejection Gates Audit*)

Standar Editorial v2 menetapkan bahwa **kegagalan gerbang kritis membatalkan skor numerik**:

| Rejection Gate | Article 4 (Rehab) | Article 5 (Live Production) | Keterangan Temuan Article 5 |
| :--- | :---: | :---: | :--- |
| **1. Klaim Kritis Tanpa Bukti** | CLEAR (False) | CLEAR (False) | Seluruh prinsip fisika termal & akustik valid. |
| **2. Sumber / Sitasi Fiktif** | CLEAR (False) | CLEAR (False) | Standar ASTM, ISO, EN, dan SNI yang dikutip terverifikasi nyata. |
| **3. Petunjuk Struktural Menyesatkan** | CLEAR (False) | CLEAR (False) | Peringatan lendutan bentang lebar dan tulangan baja uPVC akurat. |
| **4. Klaim Uji Sendiri Fiktif** | CLEAR (False) | CLEAR (False) | Tidak ada klaim uji lab fiktif. |
| **5. Subjudul Terlarang (*Prohibited Verdict Heading*)** | **CLEAR (False)** | ⚠️ **TRIGGERED (True)** | **Article 5 memuat heading `## Verdict RancangLoka`.** Hal ini melanggar aturan kanonikal `EDITORIAL-VERDICT-GUARD-1` yang disahkan pada milestone pasca-terbit Article 5. |
| **STATUS GERBANG PENOLAKAN** | **ALL CLEAR (PASS)** | **GATE FAILURE (HOLD REVISION)** | Pelanggaran subjudul "Verdict" menahan status Article 5 dari sertifikasi V2 murni. |

---

## 3. Rincian Temuan Kualitatif Article 5

### Kelebihan Kuat Article 5:
1. **Pemisahan Sifat Material vs Kinerja Sistem Rakitan:** Sangat baik dalam menjelaskan bahwa kedap suara dan kedap air jendela ditentukan oleh kaca, gasket kompresi, dan lubang drainase (*weep holes*), bukan sekadar material profil.
2. **Matriks Komparasi 10 Dimensi:** Matriks evaluasinya objektif, mendalam, dan tidak memaksakan skor sepihak.
3. **Disiplin Bebas Slop:** Bersih dari frasa klise AI (*"Dalam era modern...", "Menyelami dunia..."*).

### Area Kalibrasi yang Direkomendasikan untuk Masa Depan (Bila Mendapat Otorisasi Edit):
1. **Penggantian Heading `## Verdict RancangLoka`:** Mengubahnya menjadi serah-terima keputusan hangat khas RancangLoka, misalnya:  
   `## Skenario Keputusan Nyata: Menyesuaikan Material dengan Karakter Ruang`  
   *(Sesuai aturan `COMPARISON_WARM_DECISION_HANDOFF`).*
2. **Penyisipan Rujukan Produk Lapangan Indonesia:** Menambahkan profil spesifik yang umum ditemui pemilik rumah Indonesia (misalnya seri aluminium arsitektural YKK AP / Inalex / Alexindo, serta sistem uPVC berprofil multi-chamber teruji seperti Conch / Fesia) agar pembaca dapat langsung mengenali produk di toko.
3. **Penyegaran Nada Suara (Warm Advisory):** Melembutkan kalimat pembuka dan transisi paragraf agar lebih terasa seperti konsultasi santai dengan arsitek senior di beranda rumah, daripada diktat teknis laboratorium.

---

## 4. Kesimpulan & Status Kebijakan
* **Article 5 Tetap Live di Produksi:** Sesuai instruksi *Strict Safety*, tidak ada penulisan ulang (*rewrite*) atau mutasi D1 yang dilakukan terhadap Article 5 pada sesi ini.
* **Benchmark Baseline Terkunci:** Skor baseline 81.5/100 dan catatan `Verdict Heading` didokumentasikan sebagai hutang perbaikan editorial (*editorial debt*) yang akan dieksekusi terjadwal pada siklus micro-edit berikutnya.
