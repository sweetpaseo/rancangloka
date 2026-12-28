# OFFLINE CHECKPOINT — 2026-12-27 (PageSpeed 100 & AVIF-First Safe Point)

- **Tanggal:** 2026-12-27 01:50 WIB
- **Branch:** `feat/jev-lokamedia-integration`
- **Production Endpoint:** `https://rancangloka.com/` (`https://rancangloka.chandrajoyko.workers.dev`)
- **Cloudflare Worker Version ID:** `94de30c0-27ea-44c0-a65d-f8985fc853c6`

## Ringkasan Perubahan
1. **Accessibility 98 -> 100:**
   - Memperbaiki urutan heading di `src/pages/index.astro` (mengubah 5 tag `<h3>` pada Hero Feature Mosaic menjadi `<h2>` agar berurutan `h1 -> h2 -> h3`).
   - Menyesuaikan 18 selector `.mosaic* h2` di `src/styles/global.css`.
2. **Performance Mobile 98 -> 100:**
   - Mengubah `decoding="sync"` pada gambar LCP utama (`heroArticles[0]`) di `src/pages/index.astro`.
   - Menambahkan `Cache-Control: public, max-age=31536000, immutable` untuk `/media/articles/*` di `public/_headers`.
   - Mengompresi 376 file WebP derivative di `public/media/articles/` ke `quality: 75` (hemat ~9.188 KB).
3. **AVIF-First + WebP Fallback:**
   - Mengonversi 376 file derivative di `public/media/articles/` ke `.avif` (`quality: 55`, total 10.03 MB vs 12.36 MB WebP).
   - Membungkus gambar hero di `src/pages/index.astro` dengan `<picture>` (`<source type="image/avif">` + fallback `<img src="...webp">`).
   - Verifikasi produksi `https://rancangloka.com/`: `Status: 200 | Content-Type: image/avif | Cache-Control: public, max-age=31536000, immutable`.

## Roadmap — Revisi Prosedur Hermes (Cara 1: Autonomous Pipeline)
- **Tujuan:** Menyederhanakan prosedur produksi artikel otomatis di server Hermes agar efektif, efisien, dan cepat (menggantikan gate berbelit di `hermes-eu-autonomous-runner.mjs` dengan alur simpel berbasis `simple-draft.mjs` + generator gambar AVIF/WebP + riset tren/GSC/Google News).
- **Prinsip Keselamatan:** Tetap berhenti di status **`DRAFT`** sampai Owner menentukan sistem sudah dewasa dan stabil untuk mengaktifkan mode autonomous (`publish` otomatis).
- **Eksekusi Sekarang:** Gunakan **Cara 2** (topik dari Owner -> riset, tulis, cover + inline images AVIF/WebP -> `DRAFT`/publish) sambil menyiapkan transisi ke Cara 1.

## Standar & Rule Final Produksi Artikel RancangLoka (Terverifikasi di Post #29)
1. **Naskah & SEO (`scripts/simple-draft.mjs`):**
   - Judul pertanyaan natural (`?`), panjang **40–65 karakter**.
   - `focus_keyword` wajib di kalimat pertama pembuka dan kalimat terakhir penutup.
   - Paragraf pendek: maksimal **2 kalimat per paragraf** (mobile-friendly).
   - Gaya bahasa conversational, penekanan emosional, *angle* budaya rumah Indonesia, variasi tanda baca hidup (`?`, `!`, `:`, `(...)`, `"..."`), bebas *em-dash* (`—`), *Evidence-First*, dan *Monetary Silence*.
2. **Metadata Wajib di D1 (`articles`):**
   - `category_id` dari 8 kategori resmi (prioritaskan kategori yang paling sedikit).
   - `author_id = 3` (`RancangLoka Editorial Desk`).
   - `description` (100–160 karakter), `key_takeaways` (3–4 poin, 1 poin per baris), dan `content_hash` **wajib non-null**.
3. **Media Visual (AVIF-First + WebP Fallback):**
   - 1 Cover Hero + 2–4 Inline Images (`400w`, `800w`, `1200w` dalam `.avif` q55 + `.webp` q75).
   - Didaftarkan ke `media_assets` (`source_type = 'manual_upload'`, `status = 'VALIDATED'`) dan diikat ke `article_media` (`role = 'featured'`, `is_active = 1`).
   - `#post-cover-url` di `src/pages/admin/posts/[id].astro` menggunakan `type="text"` agar path `/media/...` valid.
4. **Produksi Pertama Selesai:** Post #29 (*"Kenapa Halaman Depan Rumah Becek dan Berlumut Saat Hujan?"*, Kategori 7: Eksterior & Lanskap) resmi `published` & tersinkronisasi di D1.
- **Bahasa Lisan Indonesia Alami & Anti-Translationese (`20d7040`):** Wajib memakai bahasa Indonesia lisan sehari-hari orang Indonesia (bukan bahasa terjemahan Inggris yang kaku seperti *"dalam beberapa kasus"*, *"memastikan bahwa"*, *"membuat kamu merasa"*). Gunakan partikel & kosakata akrab (*sih, nih, deh, lho, kok, bikin, keburu, percuma, mending, asal-asalan, nempel, keteteran*) sambil tetap memakai sapaan *"kamu"* dan *"tidak"*.

## Update Checkpoint — 2026-12-28 08:36 WIB
- **Admin CMS Fixes (`29191a49`):**
  - Menambahkan field `Tanggal Publish` (`#post-published-at`) di atas card Kategori/Penulis pada `src/pages/admin/posts/[id].astro`.
  - Menambahkan tombol `Publish` di sebelah kanan `+ Buat Artikel` pada header atas (`AdminLayout.astro` + `[id].astro`), serta mengubah label tombol menjadi `Simpan Draft` dan `Publish`.
  - Memperbaiki `updateArticle` di `src/lib/db.ts` dan `src/pages/api/admin/posts.ts` agar `published_at` dan `created_at` ikut tersimpan ke D1.
- **Editorial (`7980a94`):** Memperbarui `scripts/simple-draft.mjs` dengan persona periang & optimis, contoh *Salah vs Benar*, dan anti-*translationese*.
- **Produksi Artikel:**
  - Post #30 (`Gaya Hidup & Hunian`, 2026-11-26): *Kenapa Rumah Cluster Terasa Sempit Saat Kumpul Keluarga?*
  - Post #31 (`Sistem & Konstruksi Rumah`, 2026-11-28): *Atap Rumah Bocor Saat Hujan Deras: Tambal atau Ganti?*
  - Post #32 (`Gaya Hidup & Hunian`, 2026-11-30): *Mimpi Atap Rumah Bocor? Cek 5 Titik Asli Ini Saat Bangun!*
  - Post #33 (`Material & Finishing`, 2026-12-02): *Lakban Anti Bocor Atap: Efektif Tahan Hujan atau Sementara?*
  - Post #34 (`Material & Finishing`, 2026-12-03): *Cat Anti Bocor Dinding & Dak: Ampuh Tahan Hujan atau Gagal?* (draft siap publish, `3b9f0f0d-96f2-43e2-ab10-915ab522c75b`).
