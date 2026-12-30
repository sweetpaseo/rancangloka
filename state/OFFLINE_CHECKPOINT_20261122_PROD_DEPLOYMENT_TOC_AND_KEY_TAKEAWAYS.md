# OFFLINE CHECKPOINT: PRODUCTION DEPLOYMENT — TOC & KEY TAKEAWAYS UI FIX
Tanggal: 2026-11-22
Lingkungan: Cloudflare Production (`rancangloka.com`)
Otorisasi: OWNER AUTHORIZATION: APPROVED
Status: COMPLETE & VERIFIED 100% PASS

---

## 1. Metadata Rilis & Deployment
* **Target Domain:** `https://rancangloka.com`
* **Cloudflare Worker Name:** `rancangloka`
* **Current Production Version ID:** `20543b3c-b9df-4ffa-a8de-88fe284fe0b1`
* **Staging Version ID:** `242dc20b-87ef-48df-9c32-b3879e1923dd`
* **Rollback Target Baseline Version ID:** `5dcf8618-afe8-4e48-b23e-c76b7bf8322c`
* **Command Eksekusi:** `npx wrangler deploy` (tanpa flag `--env`, target top-level production worker)
* **Kerapatan Aset Baru:** 20 aset WebP diunggah ke production KV/assets.

---

## 2. Ruang Lingkup Perubahan (Approved Scope)
Sesuai instruksi Owner, perubahan dibatasi secara ketat pada Global Article Editorial UI tanpa mutasi database (D1) dan tanpa modifikasi status publikasi:

1. **Single Canonical Table of Contents (TOC):**
   * Menghilangkan duplikasi komponen `<TableOfContents>` statis yang sebelumnya dirender sebelum badan artikel.
   * Mempertahankan satu-satunya TOC kanonikal di dalam naskah yang diinjeksikan secara otomatis oleh `injectTableOfContents` sebelum tag `<h2>` pertama.
   * Menambahkan atribut `id="daftar-isi"`, `not-prose`, dan `aria-label="Navigasi Daftar Isi"` untuk aksesibilitas dan styling yang bersih.
   * Mempertahankan navigasi anchor heading artikel.

2. **Key Takeaways ("Pokok Kajian Utama"):**
   * Mengganti box lama yang menggunakan tag `<h2>` dengan komponen semantik editorial:
     `<aside aria-label="Pokok Kajian Utama" class="my-6 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 border-l-4 border-l-primary p-5 sm:p-6 shadow-xs">`
   * Badge header: `💡 POKOK KAJIAN UTAMA · Ringkasan Editorial`.
   * Butir analitis menggunakan bullet kotak tegas `▪` berwarna primary, bukan lingkaran list generik atau angka berurutan yang menyerupai daftar isi.
   * Zero tag `<h2>` di dalam komponen ini, sehingga tidak pernah lagi terindeks atau mengotori TOC navigasi bab.

3. **Konsistensi Tampilan & Responsivitas:**
   * Diterapkan identik antara halaman publik (`src/pages/[slug].astro`) dan halaman Reader Preview (`src/pages/admin/preview/[slug].astro`).
   * Menjaga layout terpusat `max-w-[860px]` dengan toleransi asimetri margin 0px (margin-inline: auto).
   * Memperbaiki header kontrol admin preview agar `flex-wrap` dan `overflow-x-hidden`, mencegah horizontal scroll pada mobile 375px.

---

## 3. Berkas yang Diubah (Scoped Changes)
* `src/lib/seo.ts`: Penambahan id `daftar-isi`, class `not-prose`, dan label aksesibilitas pada fungsi `injectTableOfContents`.
* `src/pages/[slug].astro`: Penghapusan komponen TOC ganda, implementasi kartu `<aside aria-label="Pokok Kajian Utama">`, dan perbaikan author avatar fallback.
* `src/pages/admin/preview/[slug].astro`: Paritas penuh layout editorial TOC & Key Takeaways dengan halaman publik, serta pembungkusan flex preview header mobile.

---

## 4. Hasil Audit Live Production (Chrome Headless CDP)
Diaudit pada artikel produksi:
- **Artikel #10014:** `https://rancangloka.com/menata-dapur-segitiga-kerja-rumah-mungil`
- **Artikel #10013:** `https://rancangloka.com/perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah`
- **Homepage:** `https://rancangloka.com/` (HTTP 200 OK)
- **Admin Login:** `https://rancangloka.com/admin/login` (HTTP 200 OK)

### Hasil Numerik Centering & DOM Metrics:
| Halaman / Viewport | Margin Kiri | Margin Kanan | Selisih (Diff) | Overflow H-Scroll | Jumlah TOC | Key Takeaways | Gambar Rendered | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **#10014 Desktop 1280** | 210.0 px | 210.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10014 Desktop 1440** | 290.0 px | 290.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10014 Desktop 1728** | 434.0 px | 434.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10014 Mobile 375** | 0.0 px | 0.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10014 Mobile 390** | 0.0 px | 0.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10013 Desktop 1280** | 210.0 px | 210.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10013 Desktop 1440** | 290.0 px | 290.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10013 Desktop 1728** | 434.0 px | 434.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10013 Mobile 375** | 0.0 px | 0.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |
| **#10013 Mobile 390** | 0.0 px | 0.0 px | **0.0 px** | NO (0px) | 1 (#daftar-isi) | 1 (Pokok Kajian) | 9/9 (Cover+Inlines) | **PASS** |

### Bukti Visual Tersimpan (Artifacts):
1. `prod-art10014-nav-fix-desktop-1280.png`
2. `prod-art10014-nav-fix-mobile-375.png`
3. `prod-art10013-nav-fix-desktop-1280.png`
4. `prod-art10013-nav-fix-mobile-375.png`

---

## 5. Status Regresi & Keamanan
* `node scripts/test-preview-auth-security.mjs`: **22/22 tests PASS** (HMAC-SHA256, slug-bound, anti-escalation).
* `node scripts/test-article-render-integrity.js`: **6/6 tests PASS** (heading count, word count preservation >= 90%).
* **Safety Invariant D1:** Tidak ada migrasi, mutasi baris, atau perubahan status artikel di D1 Production.
* **Safety Invariant R2:** Seluruh aset gambar Object-First tetap terikat dan utuh di Cloudflare R2.
