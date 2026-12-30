# 🛡️ Offline Checkpoint: Permanent Pre-Closing Visual Placement Rule v1.1
**Date:** 2026-11-22 18:40 WIB  
**Milestone:** `RANCANGLOKA_PERMANENT_PRE_CLOSING_VISUAL_RULE_ESTABLISHED`  
**Git Branch:** `feat/jev-lokamedia-integration`  
**Scope:** Global Article Editorial Policy (Visual Placement & Distribution Standard)  

---

## 1. Executive Summary
Berdasarkan arahan resmi Owner (Chief Editor), aturan penempatan visual permanen telah diberlakukan ke seluruh sistem redaksi dan pipeline RancangLoka:
Setiap artikel editorial wajib memiliki **1 gambar tambahan Object-First khusus yang ditempatkan tepat sebelum subbab penutup / closing section (`before_heading`)**, guna memastikan distribusi visual penuh dan merata dari pembuka hingga bagian bawah artikel.

### Target Distribusi Visual Baku (Artikel Baru):
- **1 Cover Hero** (16:9 / 1.99:1)
- **3 Inline Supporting Visuals** (16:9)
- **1 Final Pre-Closing Visual** (16:9, ditempatkan sebelum subbab penutup/keputusan)
- **Total Baku:** **5 Visual (1 Cover + 4 Inlines)** per artikel.

---

## 2. Rincian Komponen & Pipeline yang Diperbarui

1. **`src/lib/editorial/object-first-visual-policy.ts`**:
   - Menambahkan konstanta `CANONICAL_EDITORIAL_VISUAL_TARGETS` (`COVER_HERO: 1`, `INLINE_SUPPORTING_MINIMUM: 3`, `PRE_CLOSING_MINIMUM: 1`, `TOTAL_INLINE_MINIMUM: 4`, `TOTAL_ARTICLE_MINIMUM: 5`).
   - Menyediakan fungsi pembantu `detectClosingSectionHeading` untuk mendeteksi heading subbab penutup secara deterministik.
2. **`src/lib/editorial/nadia-visual-storyboard.ts`**:
   - Menambahkan tipe peran foto `pre_closing_decision` pada `InlinePhotoRole`.
   - Mengalokasikan slot `inline_pre_closing_decision` secara otomatis dengan posisi `placement_position: 'before_heading'`.
   - Menetapkan kontrak niat visual yang relevan dengan keputusan akhir, rangkuman pilihan, dan rekomendasi praktis.
3. **`src/lib/editorial/budi-prompt-engine.ts`**:
   - Mendukung peracikan prompt khusus untuk slot `pre_closing_decision` yang berfokus pada hasil akhir lived-in rumah tropis.
4. **`src/lib/editorial/budi-media-pipeline.ts`**:
   - Mengikat posisi anchor visual ke `before_heading` saat memproses slot `pre_closing_decision`.
5. **`src/lib/editorial/master-editorial-orchestrator.ts`**:
   - Memutakhirkan konfigurasi default slot pipeline otonom dari 3 menjadi 4 slot (1 cover + 2 inline supporting + 1 pre-closing decision).
6. **`src/lib/editorial/article-definition-of-done.ts`**:
   - Menambahkan checklist `B.7_PRE_CLOSING_VISUAL` pada evaluasi Gerbang B DoD.
7. **Dokumentasi & Policy Vault:**
   - `docs/editorial/OBJECT_FIRST_VISUAL_POLICY_V1.md` (Dokumen kebijakan resmi v1.1).
   - `docs/editorial/CANONICAL_ARTICLE_DEFINITION_OF_DONE.md` (Kriteria B.2 & B.2b).
   - `docs/HOME.md` (Map of Content & Safety Invariant).
   - `AGENTS.md` & `HISTORY.md` (Catatan invarian durabel dan milestone riwayat).

---

## 3. Audit Katalog Artikel Eksisting (Candidate Enhancement List)

Sesuai aturan keselamatan publikasi, **artikel live di produksi tidak diubah tanpa persetujuan Owner**. Berikut adalah inventaris status visual artikel eksisting di Cloudflare D1 Production & Staging:

| ID | Judul Artikel | Visual Saat Ini | Status Pre-Closing Visual | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- |
| **#14** | Insulasi Aluminium Foil Atap: Efektif atau Sia-Sia? | 1 Cover + 2 Inlines | **Belum Ada** (Area penutup belum memiliki visual) | Kandidat Enhancement #1 |
| **#13** | Menata Dapur Segitiga Kerja untuk Rumah Mungil | 1 Cover + 3 Inlines | **Belum Ada** (Area penutup belum memiliki visual) | Kandidat Enhancement #2 |
| **#11** | Lantai SPC vs Vinyl (LVP) untuk Rumah Tropis | 1 Cover + 3 Inlines | **Belum Ada** (Area penutup belum memiliki visual) | Kandidat Enhancement #3 |
| **#4** | Atap Metal vs Genteng Beton untuk Rumah Tropis | 1 Cover + 2 Inlines | **Belum Ada** (Area penutup belum memiliki visual) | Kandidat Enhancement #4 |
| **#5** | Kusen Aluminium vs uPVC untuk Rumah Tropis | 1 Cover + 0 Inline | **Belum Ada** (Hanya memiliki cover) | Kandidat Enhancement #5 |
| **#6** | Rekayasa Ventilasi Silang Alami Rumah Tropis | 1 Cover + 0 Inline | **Belum Ada** (Hanya memiliki cover) | Kandidat Enhancement #6 |
| **#7** | Jendela Berkondensasi: Kelembapan & Suhu Kaca | 1 Cover + 0 Inline | **Belum Ada** (Hanya memiliki cover) | Kandidat Enhancement #7 |
| **#8** | Thermal Bridge Kusen Aluminium | 1 Cover + 0 Inline | **Belum Ada** (Hanya memiliki cover) | Kandidat Enhancement #8 |
| **#9** | Memilih Peneduh Luar untuk Rumah Tropis | 1 Cover + 4 Inlines | **Parsial** (Visual terbagi per opsi peneduh, belum ada visual khusus pre-closing decision) | Kandidat Enhancement #9 |
| **#10** | Menata Denah Rumah Lebar 5–6 Meter (Draft) | 1 Cover + 2 Inlines | **Belum Ada** (Area penutup belum memiliki visual) | Kandidat Enhancement #10 |
| **#15** | Kompor Induksi vs Kompor Gas (Staging Draft) | 1 Cover + 2 Inlines | **Belum Ada** (Area penutup belum memiliki visual) | Kandidat Enhancement #11 |

Seluruh artikel di atas tetap aman, utuh, dan tidak mengalami mutasi database/aset live di produksi.
