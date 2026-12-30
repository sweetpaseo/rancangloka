# OFFLINE CHECKPOINT: PRODUCTION DEPLOYMENT — ARTICLE CENTERING & PREVIEW SECURITY
**Tanggal:** 2026-11-22T11:55:00+07:00  
**Milestone:** `RANCANGLOKA_PROD_ARTICLE_CENTERING_AND_PREVIEW_SECURITY_COMPLETE`  
**Target Environment:** Cloudflare Production (`https://rancangloka.com`)  
**Active Production Worker Version ID:** `5dcf8618-afe8-4e48-b23e-c76b7bf8322c`  
**Previous Production Worker Version ID (Rollback Baseline):** `6574b6dd-2561-48fe-9225-b591b540a1f8`  
**Staging Worker Version ID:** `fff21d2c-0ed0-4350-a995-f5dfd87318f5`  
**Git Branch:** `feat/jev-lokamedia-integration` (HEAD: `3b9655c`)  

---

## 1. Ringkasan Eksekutif

Deployment terbatas ke lingkungan Cloudflare Production telah berhasil dilaksanakan sesuai instruksi Owner untuk merilis dua perbaikan kritis yang telah lolos uji (PASS) di staging:
1. **Perbaikan Horizontal Centering Artikel:** Mengatasi masalah layout artikel yang bergeser ke kiri pada desktop akibat ruang sidebar kosong yang tidak digunakan. Menegakkan layout terpusat yang simetris di semua viewport (1280px, 1440px, 1728px desktop dan 375px, 390px mobile).
2. **Pengerasan Keamanan Reader Preview:** Mengganti mekanisme preview berbasis cookie admin dengan token kriptografis berlingkup read-only dan bounded-slug. Mencegah eskalasi hak akses admin, mencabut sesi lawas yang bocor, dan menetapkan header anti-bocor.

Seluruh pengujian produksi (47 assertions) berhasil lolos tanpa ada kegagalan sama sekali (0 FAILED).

---

## 2. Rincian Perubahan yang Dideploy ke Produksi

### A. Article Layout Centering
- **`src/styles/global.css`:**
  Memindahkan utility `.editorial-container` ke dalam blok `@layer components` Tailwind. Ini memastikan aturan CSS utilitas (`max-w-[860px]`, `px-4`, dll.) memiliki prioritas spesifisitas yang benar tanpa tertimpa.
- **`src/pages/[slug].astro`:**
  Menghilangkan grid dua kolom `grid-cols-[minmax(0,740px)_250px]` yang menyisakan margin kosong 250px di sebelah kanan. Menggantinya dengan container tunggal terpusat:
  ```astro
  <article class="editorial-container max-w-[860px] mx-auto py-8" style="--max: 860px;">
  ```
- **`src/pages/admin/preview/[slug].astro`:**
  Menyelaraskan container pratinjau agar memiliki struktur layout dan centering yang identik dengan halaman publik.

### B. Reader Preview Security Hardening
- **`src/lib/auth.ts`:**
  - Menambahkan konstanta `REVOKED_SESSION_IDS` berisi session ID `92811851a5719635ba01d1ff33a884da025b5cd33522a243`.
  - Menambahkan interface `ReaderPreviewPayload` dengan discriminator `type: 'reader_preview'`, `scope: 'read_only'`, dan properti `slug`.
  - Mengimplementasikan `createReaderPreviewToken(slug, articleId, env, customTtl)` dan `verifyReaderPreviewToken(token, expectedSlug, env)`.
  - Memperbarui `verifyAdminSession()` untuk menolak payload bertipe `reader_preview` (`preview_token_cannot_be_admin_session`) dan sesi yang tercatat di daftar hitam (`revoked_session`).
- **`src/middleware.ts`:**
  - Menghapus elevasi otomatis dari parameter query `?token=...` ke cookie `admin_session`.
  - Menambahkan route guard berlingkup khusus untuk `/admin/preview/:slug` menggunakan token bertanda tangan valid.
  - Memastikan token preview tidak dapat menembus rute administratif lainnya (`/admin/*`) atau endpoint mutasi (`/api/admin/*`).
  - Mempertahankan header `Referrer-Policy: no-referrer` agar tidak tertimpa header gateway default.
- **`src/pages/admin/preview/[slug].astro`:**
  - Mengotentikasi permintaan via preview token tanpa menyetel cookie admin.
  - Mengunci tampilan ke `isReaderMode = true` saat dibuka dengan token preview.
  - Menyembunyikan tombol CMS (`Edit di CMS`, `Inbox Persetujuan`, `Tinjau Persetujuan Berikutnya`) dan panel Pemimpin Redaksi.
  - Menyertakan header privasi: `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store`.
- **`src/pages/[slug].astro`:**
  - Menghapus auto-set cookie `admin_session`.
  - Mengizinkan pratinjau draf pada rute publik hanya jika `preview_token` valid dan cocok dengan slug artikel.
  - Permintaan publik tanpa otentikasi tetap mengembalikan HTTP 404 murni.

### C. Konfigurasi Wrangler Production
- **`wrangler.toml`:**
  Memperbarui `compatibility_date = "2024-11-01"` pada konfigurasi tingkat atas agar selaras dengan lingkungan staging (`2024-11-01`), mengaktifkan dukungan penuh untuk un-prefixed Node builtins (`async_hooks`, `stream`, `util`) di Cloudflare Workers runtime.

---

## 3. Hasil Audit Produksi Nyata (Live Edge QA)

Pengujian otomatis dijalankan langsung terhadap domain produksi `https://rancangloka.com` menggunakan Google Chrome Headless CDP:

### A. Validasi Konten & Aset Visual Artikel #10013:
- **Status HTTP:** 200 OK (Cache bypass verified).
- **In-Browser Body Length:** 10.045 karakter (lengkap, tidak ada pemotongan).
- **Aset Gambar WebP Terdekode Sempurna:**
  1. Cover: `art10013_cover_spacejoy_watermarked.webp` (2720x1536) — **complete: true**
  2. Inline 1: `art10013_inline1_spc_vs_lvp_macro_watermarked.webp` (1376x768) — **complete: true** (*Macro physical still-life SPC vs LVP*)
  3. Inline 2: `art10013_inline2_laminate_installation_watermarked.webp` (2720x1813) — **complete: true**
  4. Inline 3: `art10013_inline3_sunlit_interior_watermarked.webp` (2720x1536) — **complete: true**

### B. Pengukuran Numerik Horizontal Centering:
| Viewport | Element | Width | Left Margin | Right Margin | Margin Diff | Horizontal Overflow | Centered? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Desktop 1280x800** | `<article>` | 860px | 210px | 210px | **0px** | `hasHScroll: false` | **YES** |
| | `#article-body` | 744px | 268px | 268px | **0px** | `hasHScroll: false` | **YES** |
| **Desktop 1440x900** | `<article>` | 860px | 290px | 290px | **0px** | `hasHScroll: false` | **YES** |
| | `#article-body` | 744px | 348px | 348px | **0px** | `hasHScroll: false` | **YES** |
| **Desktop 1728x1080** | `<article>` | 860px | 434px | 434px | **0px** | `hasHScroll: false` | **YES** |
| | `#article-body` | 744px | 492px | 492px | **0px** | `hasHScroll: false` | **YES** |
| **Mobile 375x812** | `<article>` | 375px | 0px | 0px | **0px** | `hasHScroll: false` | **YES** |
| | `#article-body` | 343px | 16px | 16px | **0px** | `hasHScroll: false` | **YES** |
| **Mobile 390x844** | `<article>` | 390px | 0px | 0px | **0px** | `hasHScroll: false` | **YES** |
| | `#article-body` | 358px | 16px | 16px | **0px** | `hasHScroll: false` | **YES** |

### C. Keamanan & Akses Terkendali:
- **Admin Login:** `https://rancangloka.com/admin/login` -> HTTP 200 OK, form login normal dan berfungsi.
- **Preview Token ke Admin API:** HTTP 401 UNAUTHORIZED (ditolak).
- **Preview Token ke Dashboard Admin:** HTTP 302 Redirect ke `/admin/login` (ditolak).
- **Sesi Dicabut (`sid: 9281...`):** HTTP 302 Redirect ke `/admin/login` (ditolak).
- **Artikel Terbit Lainnya:**
  - `https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis` -> HTTP 200 OK.
  - `https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis` -> HTTP 200 OK.
  - `https://rancangloka.com/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia` -> HTTP 200 OK.
  - Beranda (`https://rancangloka.com/`) -> HTTP 200 OK.

---

## 4. Bukti Tangkapan Layar Produksi (Artifacts)

Tangkapan layar otentik diambil dari peramban Chrome nyata di lingkungan produksi:
1. Desktop 1280px: [art10013-prod-verified-desktop-1280.png](file:///C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/art10013-prod-verified-desktop-1280.png)
2. Desktop 1440px: [art10013-prod-verified-desktop-1440.png](file:///C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/art10013-prod-verified-desktop-1440.png)
3. Desktop 1728px: [art10013-prod-verified-desktop-1728.png](file:///C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/art10013-prod-verified-desktop-1728.png)
4. Mobile 375px: [art10013-prod-verified-mobile-375.png](file:///C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/art10013-prod-verified-mobile-375.png)
5. Mobile 390px: [art10013-prod-verified-mobile-390.png](file:///C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36/art10013-prod-verified-mobile-390.png)

---

## 5. Rencana Rollback (Failsafe Contingency)

Jika sewaktu-waktu ditemukan anomali tak terduga, rollback dapat dieksekusi secara instan (zero-downtime) kembali ke baseline versi sebelumnya menggunakan Cloudflare CLI:

```bash
npx wrangler rollback 6574b6dd-2561-48fe-9225-b591b540a1f8
```
*(Versi `6574b6dd-2561-48fe-9225-b591b540a1f8` terbukti stabil dan tersimpan utuh di Cloudflare deployment registry).*
