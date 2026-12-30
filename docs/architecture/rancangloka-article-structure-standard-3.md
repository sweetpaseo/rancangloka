# 🏛️ RancangLoka — Article Structure Standard 3.0 (RASS 3.0)
*Authoritative Engineering & Editorial Specification*
*Milestone: RANCANGLOKA_GOLDEN_ARTICLE_3_0*

---

## 1. Visi & Filosofi Struktur 3.0
RASS 3.0 mentransformasi naskah artikel dari dokumen teks monolitik menjadi **arsitektur modular berbasis komponen** (*Modular Article Architecture V1*). Setiap artikel tersusun dari 14 komponen kanonikal dengan kepemilikan agen yang terisolasi, ID sub-bab yang stabil (*stable section identities*), dan perakitan deterministik tanpa intervensi LLM saat *assembly*.

Prinsip Utama:
> *"AI memproduksi konten bermutu tinggi, Second Brain menyuplai standar dan memori redaksi, sementara kode deterministik melindungi, memvalidasi, dan merakit produk akhir."*

---

## 2. Universal Component Registry (14 Komponen Kanonikal)

| No | Tipe Komponen | Pemilik (*Actor*) | Deskripsi & Kontrak Struktural | Sifat Konten |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `identity` | SEON | Judul artikel (40–65 karakter), slug kanonikal unik, dan arketipe. | Non-bearing |
| **02** | `seo` | SEON | Focus keyword alami, supporting keywords, search intent, dan meta description (120–160 karakter). | Non-bearing |
| **03** | `evidence_pack` | Irwan | Sumber bukti terverifikasi (TDS, manual pabrikan, SNI/ASTM) dan ikatan klaim faktual. | Content-bearing |
| **04** | `executive_summary` | Joko | Ringkasan cepat 2–3 kalimat untuk pembaca cepat (*fast-scanning readers*). | Content-bearing |
| **05** | `key_takeaways` | Joko | 3 butir aksi inti yang memandu keputusan pembaca sebelum masuk naskah. | Content-bearing |
| **06** | `narrative` | Joko | Sub-bab beridentitas stabil (`sec_{id}_{idx}`) dengan paragraf pendek $\le 60$ kata (*one idea per block*). | Content-bearing |
| **07** | `cover_hero` | Budi | Visual sampul 16:9 beresolusi tinggi ($\ge 1200\text{px}$) dengan teks alt deskriptif. | Content-bearing |
| **08** | `inline_media` | Budi | Tepat 4 visual inline yang terikat ke `section_id` stabil (bebas risiko pergeseran teks). | Content-bearing |
| **09** | `faq` | Joko | 3–6 tanya-jawab bernilai guna tinggi bagi pemilik rumah, terhubung ke sumber bukti. | Content-bearing |
| **10** | `internal_links` | SEON | Tautan silang semantik kontekstual antar-artikel dalam klaster pengetahuan. | Content-bearing |
| **11** | `technical_references` | Irwan | Daftar standar resmi (SNI, ASTM, ISO) yang menjadi acuan legalitas material. | Content-bearing |
| **12** | `metadata` | Sari | Atribusi penulis asli, kategori, peran pilar/klaster, dan estimasi waktu baca. | Non-bearing |
| **13** | `publication_schedule`| Sari | Status publikasi (`draft`), saklar pengaman `manual_hold = 1`, dan stempel waktu. | Non-bearing |
| **14** | `qa_receipts` | Rina | Tanda terima kriptografis evaluasi semantik Nadia, DoD Rina, Visual Budi, dan Jev. | Non-bearing |

---

## 3. Profil Cetak Biru Adaptif (*Adaptive Blueprint Engine*)

RASS 3.0 menyediakan 7 profil cetak biru yang menyesuaikan kebutuhan komponen dengan niat pencarian (*search intent*):

### A. `material_comparison` (Profil Artikel #10019)
- **Niat Pencarian:** *Commercial Investigation*
- **Komponen Wajib:** Seluruh 13 komponen inti + FAQ + Tabel Komparasi.
- **Invarian Khusus:**
  - Wajib memiliki tabel perbandingan material (*side-by-side comparison table*).
  - Tepat 4–6 butir FAQ terverifikasi.
  - Tepat 4 gambar inline penjelas terikat sub-bab.

### B. `technical_guide`
- **Niat Pencarian:** *Informational Deep-Dive*
- **Invarian Khusus:** Wajib melampirkan referensi standar teknis (SNI/ASTM), minimal 4 sub-bab detail, dan panduan toleransi teknis lapangan.

### C. `problem_solution` (Profil Golden Article #9993)
- **Niat Pencarian:** *Problem Troubleshooting*
- **Invarian Khusus:** Alur diagnosis akar persoalan mendahului solusi, tanpa tabel komparasi wajib, maksimal 55 kata per paragraf.

### D. `cost_guide`
- **Niat Pencarian:** *Commercial Investigation & Budgeting*
- **Invarian Khusus:** Wajib tabel rincian modul material, kepatuhan mutlak *Monetary Silence* (larangan estimasi harga tanpa data empiris).

### E. `product_review`
- **Niat Pencarian:** *Product Evaluation*
- **Invarian Khusus:** Pelarangan kata *verdict* biner (*terbaik, juara, sempurna*), pengujian batas kelemahan material.

### F. `tutorial`
- **Niat Pencarian:** *Actionable Step-by-Step*
- **Invarian Khusus:** Langkah perakitan berurutan, alat pelindung diri (APD), dan ceklist pra-pemasangan.

### G. `general_editorial`
- **Niat Pencarian:** *Architectural & Living Essay*
- **Invarian Khusus:** Narasi arsitektur kontekstual tropis dengan kedalaman tata ruang.

---

## 4. Perlindungan Tata Letak & Media Stabil
1. **Stable Section IDs (`sec_{articleId}_{idx}`):**
   Gambar inline tidak lagi bergantung pada pencocokan teks judul yang rapuh (*heading phrase matching*). Revisi redaksional pada teks judul tidak akan pernah memutuskan kaitan gambar.
2. **Synchronized Visual Manifest:**
   Visual manifest disusun secara otomatis oleh assembler deterministik dengan ikatan `assembly_hash` yang identik dengan naskah, mengeliminasi galat `STALE_CONTENT_HASH`.
