# Offline Checkpoint — 2026-12-30 (GSC & SEO Hygiene Safe Point)

- **Timestamp:** 2026-12-30T10:04:00+07:00
- **Production Worker:** `https://rancangloka.chandrajoyko.workers.dev` (Version ID: **`2965c14f-32ae-4665-9c54-d7e59596bfed`**)
- **Production Database (`rancangloka_db`):** **267 artikel total** (`75` `published` ID 4–81; `192` `scheduled` ID 82–274 dengan jadwal tayang terakhir **`2027-07-10T10:15:00+07:00`**).

## Completed Milestones Since Last Safe Point (08:12 WIB)
1. **Audit & Perbaikan Lengkap Google Search Console (`Excluded by noindex`, `5xx`, `Duplicate`, `Alternate Canonical`):**
   - **Sektor `noindex` & Kebocoran `/search`:**
     - Mengganti 5 chip *Topik hangat* (`/search?q=...`) dan 4 kartu ruangan (`/category/ruang`, `/category/taman-outdoor`) di `src/pages/index.astro` menjadi link langsung ke artikel/kategori kanonikal D1.
     - Mengubah trigger modal search di `src/components/Header.astro` menjadi `<button type="button" data-search-trigger>` dan membersihkan alias `/category/inspirasi`, `/category/material` di Header.
     - Memperbaiki seluruh 7 link kategori di `src/components/Footer.astro` ke slug D1 resmi serta menambahkan `rel="nofollow"` pada `/search`.
     - Menambahkan `rel="nofollow"` pada 10 chip/kartu `/search?q=...` di `src/pages/search.astro` (kontrak `noindex, follow` + canonical `/search` tetap terjaga).
     - Membatasi `/typography-preview` agar mengembalikan `404` + `X-Robots-Tag: noindex, nofollow` di produksi dan menambahkan `Disallow: /typography-preview` ke `public/robots.txt`.
   - **Pembersihan Link ke Artikel Karantina `#6`:**
     - Menambahkan filter `isQuarantined(row.target_slug)` di `getActivePlaneALinks` (`src/lib/internal-link/service.ts`).
     - Menonaktifkan `article_internal_links` menuju `target_article_id = 6` (`status = 'STALE'`) serta membersihkan link ke `#6` di `content_md`/`content_html` artikel `#7`, `#8`, dan `#13` di D1 remote (`0` sisa).
   - **Author Profile Route (`5xx`/`404` Fix):**
     - Menambahkan `au.slug as author_slug` di `src/lib/db.ts` dan menormalkan fallback slug di `src/pages/[slug].astro`, serta menambahkan `noindex={true}` pada template 404 (`[slug].astro`, `404.astro`).
     - Membuat `src/pages/author/[slug].astro` (`200 OK` self-canonical + `ProfilePage` JSON-LD untuk `dewan-redaksi-spasial`, `dimas-prasetyo`, `clarissa-amanda`) dan `301` redirect dari `/author/rancangloka-editorial-desk` (dan alias `redaksi`, `tim-redaksi`, `dimas-prasetyo,-iai`).
   - **Canonical `explore`, `solusi`, dan `sitemap`:**
     - `src/pages/explore.astro`: `canonicalUrl` bersih ke `/explore`, chip filter mengarah langsung ke `/category/<slug>`, dan `301` redirect untuk `/explore?category=<valid>`.
     - `src/pages/solusi.astro`, `ProblemDiscovery.astro`, `TrendingTopics.astro`: redirect `301` untuk `/solusi?q=...` lama ke `/solusi`, membersihkan link `/search?q=ventilasi` & `/category/ruang`, serta memberi `rel="nofollow"` pada tombol `?problem=`.
     - `src/pages/sitemap.astro`: menambahkan `rel="nofollow"` pada tautan `.xml` dan `/rss.xml`.
   - **Optimasi Crawl Path & Penambahan Indeks Artikel Internal:**
     - `src/pages/category/[category].astro`: memindahkan 301 alias sebelum query DB dan memfilter kategori langsung di SQL (`getAllArticles(..., { category })`, limit `200`).
     - `src/pages/explore.astro`: menaikkan `PAGE_SIZE` ke `100` dengan pagination `/explore?page=N` + canonical per halaman, sehingga seluruh `74` artikel aktif (termasuk 4 artikel *Discovered - currently not indexed*) kini tampil di `/explore`.
     - `src/pages/index.astro`: memperluas *homepage crawl path* menjadi `36` artikel (`12` kartu + `24` tautan ringkas di seksi *Panduan & Referensi Hunian Lainnya*).
     - `src/pages/[slug].astro`: menambahkan blok *Baru Terbit di RancangLoka* (`4` artikel terbaru) di bawah setiap artikel agar Googlebot mudah menemukan rilis baru.
   - **Perombakan Homepage Ala Portal Berita Modern & Menyembunyikan Fitur Belum Selesai (`solusi` & `komparasi`):**
     - `src/styles/global.css` & `src/pages/index.astro`: merombak tampilan beranda menjadi format portal berita modern yang lembut, hangat, dan nyaman (`#FCFBF8` canvas, grid 12-kolom Headline Utama + panel *Terbaru Hari Ini*, *Pilihan Editor*, feed *Kabar & Panduan Terkini* + sidebar *Banyak Dibaca* & *Fokus Ruangan*, 3 *Rubrik Kategori Tematik*, serta *Indeks Arsip*), perbaikan responsif mobile (`min-w-0`, `flex-wrap`), serta `.story-img` `16:9` konsisten.
     - Menyembunyikan seluruh tautan/blok **Problem Solver (`/solusi`)** dan **Komparasi Material (`/komparasi`)** dari `Header.astro`, `Footer.astro`, `index.astro`, `[slug].astro`, `explore.astro`, `category/[category].astro`, `search.astro`, dan `sitemap.astro`, serta menyetel `X-Robots-Tag: noindex, nofollow` + `robotsDirective="noindex, nofollow"` pada `solusi.astro` dan `komparasi.astro`.
     - `src/layouts/BaseLayout.astro`: menunda muat eksternal `gtag/js` GA4 hingga selesai muat / interaksi awal agar TBT turun ke 0 ms tanpa memengaruhi tracking pengunjung.
2. **Verifikasi Testing & Produksi:**
   - Lulus seluruh 5 suite (`70` checks): `test-content-quarantine.js` (19/19), `test-seo-date-pipeline.js` (14/14), `test-article-render-integrity.js` (6/6), `test-article-persistence.js` (7/7), `test-d1-read-hotfix.js` (24/24).
   - Deploy ke Cloudflare Workers (`2965c14f-32ae-4665-9c54-d7e59596bfed`), terverifikasi visual desktop & mobile + **Lighthouse 13.9.1 Mobile: Performance `100`, Accessibility `100`, Best Practices `100`, SEO `100`** (Desktop: `100 / 100 / 96–100 / 100`).

## Posisi Antrean & Resume Safe Point (Carry-Forward)
- **Google Search Console:** Siap klik **Validate Fix** di GSC untuk `5xx`, `Duplicate`, `Alternate canonical`, dan `404` (`/search?q=plafon`), serta *Request Indexing* pada 5 item `Discovered - currently not indexed`.
- **CSV (`arsitekhijau-sitemap-todo.csv`):**
  - Baris **1–73** selesai ditangani (skip baris 54 & 57).
  - **Baris 74 (`#275`):** Draf naskah tervalidasi (`1.713` kata, `10` H2) siap di scratch `art275.json`; menunggu kuota gambar Nano Banana reset (~12:35 WIB) atau gambar via ChatGPT Web + panduan `docs/GRAVY_POST_PIPELINE_CODEX_OPENCODE.md`.
  - **Baris 75 (`tips-mengurangi-polusi-rumah` → `#276`):** Sudah dicek D1 + SERP, 3 opsi judul siap dikonfirmasi Owner (sisa baris 75–219 / `145` URL).
- **Keselamatan Produksi:** `AUTO_PUBLISH = OFF`, `JEV_MODE = shadow`.
