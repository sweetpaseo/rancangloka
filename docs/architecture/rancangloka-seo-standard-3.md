# 🔍 RancangLoka — SEO Standard 3.0
*Official Google Search Central Compliance Engine & Canonical Reference*
*Milestone: RANCANGLOKA_GOOGLE_SEO_CONSOLIDATION_20261125*
*Authority: Owner Executive Decision (2026-11-25) & Google Search Central Documentation*

---

## 1. Prinsip Utama SEO 3.0
RancangLoka SEO Standard 3.0 dirancang dengan filosofi **Editorial-First & User-Centric Search Optimization** yang selaras sepenuhnya dengan panduan resmi Google Search Central dan Google Search Essentials:

1. **Orisinalitas & Information Gain (People-First Content):** Konten disusun untuk menjawab kebutuhan nyata pemilik rumah secara utuh, dengan analisis teknis orisinal yang melampaui ringkasan dangkal SERP.
2. **Title Links Deskriptif & Padat:** Judul halaman (`<title>`) disusun deskriptif, padat, dan mencerminkan subjek halaman secara alami tanpa keyword stuffing. Rentang 40–65 karakter dianjurkan agar tampil utuh di cuplikan SERP desktop dan seluler (bersifat panduan advisori, bukan penolakan kaku).
3. **Meta Deskripsi Informatif:** Memberikan ringkasan akurat yang membantu pencari memahami nilai halaman. Rentang 80–160 karakter dianjurkan sebagai acuan cuplikan snippet.
4. **Structured Data Completeness:** Menghasilkan markup Schema.org valid untuk Article dan BreadcrumbList secara deterministik.
   > [!NOTE]
   > Google resmi menghentikan hasil kaya FAQ (*FAQ rich results*) pada 7 Mei 2026 dan menghapus dokumentasinya pada 15 Juni 2026. Komponen FAQ RancangLoka dipertahankan secara utuh sebagai akordeon pembaca manusia (`EditorialFAQ.astro`), bukan prasyarat rich snippet mesin pencari.
5. **Google Discover Readiness:** Gambar sampul rasio 16:9 beresolusi minimal 1200px lebar dengan deklarasi robots `max-image-preview:large`.
6. **Zero-JS Semantic SSR:** Seluruh konten artikel, tabel, dan FAQ dirender murni via HTML semantik di edge tanpa ketergantungan JavaScript di sisi peramban pembaca.
7. **Pemisahan Preferensi Editorial:** Penempatan focus keyword di kalimat pembuka dan penutup adalah preferensi editorial Owner yang dianjurkan secara luwes, bukan aturan algoritma Google atau kegagalan SEO.

---

## 2. Parameter Audit SEO Kanonikal

| Indikator | Ambang Batas Ideal | Kategori Ketentuan | Status & Tindakan |
| :--- | :--- | :--- | :--- |
| **Panjang Judul** | 30 – 75 Karakter (Ideal SERP: 40–65) | Rekomendasi Google (Advisori) | Judul deskriptif dan padat; di luar rentang diberi saran optimasi tanpa memblokir rilis. |
| **Panjang Meta Deskripsi**| 80 – 180 Karakter (Ideal SERP: 120–160) | Rekomendasi Google (Advisori) | Deskripsi akurat dan bernilai; di luar rentang diberi saran optimasi cuplikan snippet. |
| **Focus Keyword Placement**| Kalimat Pembuka & Penutup | Preferensi Editorial Redaksi | Dianjurkan hadir alami tanpa merusak ritme percakapan pembaca. |
| **Google Discover Image** | Lebar $\ge 1200\text{px}$, 16:9 | Persyaratan Kelayakan Google | Wajib $\ge 1200\text{px}$ untuk kelayakan fitur Google Discover. |
| **Schema Validation** | Article + Breadcrumbs | Persyaratan Structured Data Google | Article & Breadcrumbs JSON-LD valid untuk pengenalan entitas. |
| **Editorial FAQ** | Minimal 3 butir akordeon | Komponen Kualitas Pembaca | Komponen pembaca manusia (bukan syarat rich snippet Google). |

---

## 3. Struktur Schema.org Otomatis

### A. Article Schema
Menyediakan metadata lengkap penerbit (*publisher*), penulis bereputasi (*author with jobTitle*), tanggal rilis dan pembaruan (*datePublished*, *dateModified*), serta URL gambar sampul beresolusi tinggi.

### B. BreadcrumbList Schema
Menyajikan jalur navigasi hierarkis 3 tingkat: Beranda $\to$ Kategori $\to$ Judul Artikel, mempermudah mesin pencari memahami struktur arsitektur informasi situs.

### C. Komponen FAQ Editorial
Akordeon pembaca interaktif murni SSR via `<details>/<summary>` yang memberikan jawaban ringkas atas pertanyaan praktis seputar materi artikel tanpa membebani browser dengan JavaScript. Data terstruktur FAQPage bersifat opsional murni.
