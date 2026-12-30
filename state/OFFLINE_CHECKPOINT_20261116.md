# 🛡️ RancangLoka Offline Checkpoint: Persiapan Rilis Artikel #10000 & Decoupled Approval CMS UX (2026-11-16)

**Tanggal / Waktu:** 2026-11-16T08:16:51+07:00 (01:16:51 UTC)  
**Hub Kanonik:** `E:\antigravity\rancangloka\rancangloka-astro`  
**Baseline Git Branch:** `feat/jev-lokamedia-integration`  
**Status Sesi:** `RANCANGLOKA_ARTICLE_10000_RELEASE_PREP_SAFE_CHECKPOINT`  
**Status Operasional:** **TITIK AMAN OFFLINE TERCAPAI (DRY-RUN TERVERIFIKASI & ZERO REMOTE MUTATIONS)**  
**Invarian Keselamatan:** `AUTO_PUBLISH = OFF` | `PRODUCTION_AUTHORITY = 0` | `JEV_MODE = shadow` | `Zero Remote D1 Mutations` | `Zero Remote R2 Uploads` | `Zero Deployments`  

---

## 1. Peta Arsitektur & State Sistem Terkini

* **Target Artikel Pilot:** Artikel ID `10000`
  * **Slug:** `menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap`
  * **Content Hash Kanonikal:** `511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380` (12.878 karakter Markdown).
  * **Status Persetujuan Lokal:** 4 dari 4 terpenuhi (`Naskah Teks`, `Gambar Cover Hero`, `Visual Komparasi S1`, `Visual Detail Potongan S2`).
  * **Status Kesiapan Publikasi:** `✓ Siap Publikasi` (`overall_status: READY_TO_SCHEDULE`, `blockers: []`).
* **Aplikasi Web:** Astro SSR (`v7.3.3`) + Cloudflare Workers Adapter (`@astrojs/cloudflare`) pada `http://127.0.0.1:4321`.
* **Database Staging Lokal:** Miniflare D1 SQLite (`.wrangler/state/v3/d1/miniflare-D1DatabaseObject/...`).

---

## 2. Rangkuman Pencapaian & Solusi Teknis (2026-11-14 s/d 2026-11-16)

### A. P0 Integritas Persetujuan Owner & Dekopel Persetujuan Media
1. **Audit & Koreksi Rekaman Ilegal:**
   - Rekaman persetujuan uji coba sintetis pada Artikel #10000 telah diaudit dan dipulihkan.
   - Dipisahkan secara tegas 4 konsep state:
     - *Editorial QA PASS* (Pemeriksaan mesin/Rina/Nadia).
     - *Human Editorial APPROVED* (Tanda tangan manusia pada naskah).
     - *Media Upload/Save* (Penyimpanan aset fisik dan binding slot).
     - *Human Media APPROVED* (Persetujuan per-slot oleh manusia).
2. **Invarian Dekopel Persetujuan Per-Slot:**
   - Persetujuan naskah dan persetujuan media disimpan secara terpisah dalam ledger append-only `article_editorial_approvals` menggunakan kolom `slot_id` dan `approved_asset_id`.
   - Tindakan memilih gambar kandidat (`Gunakan Gambar Kandidat Ini`) **TIDAK** otomatis menyetujui media; persetujuan media merupakan tindakan terpisah.
3. **Interaktivitas Modal & Upload UX:**
   - Seluruh modal interaktif di [src/pages/admin/preview/[slug].astro](file:///e:/antigravity/rancangloka/rancangloka-astro/src/pages/admin/preview/[slug].astro) berfungsi penuh: Modal Minta Revisi Naskah, Modal Minta Revisi Gambar, Modal Ganti Gambar, dan Modal Bandingkan Gambar.
   - Tab "Unggah Berkas Baru" mendukung *drag-and-drop*, pemilihan berkas native, input teks alt wajib (aksesibilitas & SEO), dan preview gambar sebelum upload.
4. **Navigasi Review & Checklist Ringkasan Dinamis:**
   - Memperbaiki tombol "Tinjau Persetujuan Berikutnya" agar menavigasi ke draf riil berikutnya yang membutuhkan peninjauan, atau menampilkan konfirmasi jelas jika antrean kosong.
   - Menambahkan panel ringkasan "Status Persetujuan Artikel" di bagian atas halaman review dengan penghitung progres dinamis (contoh: "4 dari 4 selesai") dan tombol direct scroll/fokus ("Tinjau Naskah", "Tinjau Cover", "Tinjau S1", "Tinjau S2").
   - Memperbaiki akar masalah `FEATURED_MEDIA_MISSING` palsu saat seluruh 4 syarat telah disetujui.

### B. Persiapan Rilis Produksi (Opsi B - Langkah 1 & 2)
1. **Script Staging Produksi Idempoten (`scripts/production-staging-art10000.mjs`):**
   - Mode default: `DRY-RUN` (tanpa mutasi jaringan ke D1/R2).
   - Validasi ketat kecocokan `content_hash` naskah dan file fisik aset (`public/media/cover-1794746007781.webp`, `public/experimental-media/candidate-10000-s1-denah-konseptual-inner-court-svg.svg`, `public/experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg`) beserta SHA-256 checksum-nya.
   - Menghasilkan file SQL siap pakai:
     - [staging_article_10000.sql](file:///e:/antigravity/rancangloka/rancangloka-astro/state/staging/staging_article_10000.sql) (status awal: `draft`, mendaftarkan aset di `media_assets` dan binding di `article_media`).
     - [rollback_article_10000.sql](file:///e:/antigravity/rancangloka/rancangloka-astro/state/staging/rollback_article_10000.sql).
   - Menyiapkan perintah CLI `wrangler r2 object put` untuk pengunggahan aset ke bucket produksi `rancangloka-media`.
2. **Tombol "Publikasikan Sekarang" di Halaman Review:**
   - Ditambahkan pada box Kesiapan Publikasi di [src/pages/admin/preview/[slug].astro](file:///e:/antigravity/rancangloka/rancangloka-astro/src/pages/admin/preview/[slug].astro).
   - Hanya muncul aktif ketika `isPublicationReady === true && article.status === 'draft'`.
   - Dilengkapi modal konfirmasi eksplisit dengan ringkasan judul, slug, cuplikan hash naskah, dan proteksi anti *double-click*.
3. **Backend `publish_now` Hardening & Dual-Path Authorization:**
   - Diperbarui di [src/pages/api/admin/publication/publish/control.ts](file:///e:/antigravity/rancangloka/rancangloka-astro/src/pages/api/admin/publication/publish/control.ts) untuk menerima `article_id`.
   - Memvalidasi ulang secara instan (*live preflight evaluation*, `skipCache: true`) terhadap integritas content hash naskah, kelengkapan persetujuan seluruh slot media wajib, dan status readiness.
   - [src/lib/publication/authorization-resolver.ts](file:///e:/antigravity/rancangloka/rancangloka-astro/src/lib/publication/authorization-resolver.ts) diselaraskan untuk mendukung otorisasi *decoupled* (persetujuan naskah independen + persetujuan media featured independen) di samping record monolitik warisan.
   - Menerbitkan tanda terima audit abadi (*immutable execution receipt*) di tabel `publication_execution_receipts` via Publication Engine kanonikal.
4. **Audit Metadata Penulis (Byline):**
   - Ditemukan dua kandidat di D1 produksi: `author_id: 1` (`Dimas Prasetyo, IAI`) dan `author_id: 3` (`RancangLoka Editorial Desk`).
   - Sesuai kebijakan anti-klaim kredensial profesional tanpa verifikasi, default diarahkan ke `author_id: 3` pending keputusan owner.

---

## 3. Hasil Validasi & Pengujian

* **Test Suite Baru `test-publish-now-ux.mjs`:** **23 PASSED, 0 FAILED**
  - Kasus 1: UI menyembunyikan tombol publikasi jika artikel sudah berstatus `published`.
  - Kasus 2: UI menyembunyikan tombol publikasi jika readiness belum `READY_TO_SCHEDULE`.
  - Kasus 3: Backend menolak `publish_now` jika `content_hash` mismatch.
  - Kasus 4: Backend menolak `publish_now` jika persetujuan naskah hilang/stale.
  - Kasus 5: Backend menolak `publish_now` jika ada slot media wajib belum disetujui.
  - Kasus 6: Backend menolak `publish_now` pada plan otomatis (`auto_policy`) tanpa approval manusia.
  - Kasus 7: Backend menolak `publish_now` jika *Emergency Kill Switch* menyala.
  - Kasus 8: Backend sukses mengeksekusi `publish_now` saat semua syarat terpenuhi dan menerbitkan *receipt ID*.
* **Staging Dry-Run Execution:** **PASS** (`PRODUCTION_MUTATIONS: ZERO`).
* **Test Suite Regresi:**
  - `test-article-media-revision-ux.js`: **8/8 PASSED**.
  - `test-soak-safety.js`: **54/54 PASSED**.
  - `test-publication-planner.js`: **67/67 PASSED**.
  - `test-publication-publisher.js`: **48/48 PASSED**.
* **TypeScript Compilation (`npx tsc --noEmit`):** **0 errors** (lulus bersih).

---

## 5. Fal.ai Visual Editorial Pipeline V1 & V2.2 Calibration Closeout (2026-11-16 Sore)

### A. Kalibrasi Visual Artikel #10000 Resmi Terkunci
* **Status Keputusan Owner Terkunci di `state/calibration_decisions.json`:**
  1. `v2-cover-seedream-pro`: **`LAYAK`** (Seedream 5.0 Pro Cover V2 — $0.0675 | Dimensi: 1312x672 | SHA256: `6c5cf137...` | Skor: 96/100).
  2. `v2-inline-seedream-pro`: **`LAYAK`** (Seedream 5.0 Pro Inline V2 — $0.0675 | Dimensi: 1312x672 | SHA256: `186716a5...` | Skor: 97/100).
  3. `v2-cover-seedream-lite`: **`TOLAK`** (Alasan: Meja makan diletakkan di kerikil outdoor void terbuka, melanggar syarat wajib naskah).
  4. `v2-inline-seedream-lite`: **`TOLAK`** (Alasan: Dinding pembatas rendah dengan horizon terbuka lebar menyerupai rooftop patio, bukan void vertikal townhouse).
* **Penetapan Model Kanonikal:** **Seedream 5.0 Pro** resmi ditetapkan sebagai model default produksi gambar editorial RancangLoka. Seedream 5.0 Lite menjadi alternatif ekonomis terbatas jika kompleksitas spasial sederhana.
* **Perbaikan Keamanan & Otorisasi API ([calibration-decision.ts](file:///e:/antigravity/rancangloka/rancangloka-astro/src/pages/api/internal/v1/calibration-decision.ts)):**
  - Permissive CORS wildcard (`*`) dihapus total; origin policy membatasi ketat ke loopback lokal (`http://localhost:*`, `http://127.0.0.1:*`).
  - Proteksi fail-closed di production (`403 ENDPOINT_DISABLED_IN_PRODUCTION`).
  - Autentikasi server-side wajib dengan cookie `admin_session` atau token terverifikasi.
  - Metode `GET` memverifikasi sesi dan mengembalikan status riil (`authenticated: true/false`), mengeliminasi status hijau palsu.
  - Tombol simpan terhubung langsung dengan CMS login (`/admin/login`) dan tersimpan permanen di `state/calibration_decisions.json`.
  - Persistensi bertahan melintasi refresh dan restart server dev (`npm run dev`).
* **Handoff Media Artikel #10000:**
  - Dua berkas Seedream Pro V2 siap dipromosikan melalui panel CMS: `candidates/art10000_v2_cover_seedream-pro.jpg` dan `candidates/art10000_v2_inline_seedream-pro.jpg`.
  - URL Review CMS Produksi: `http://localhost:4321/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap`.

---

## 6. Next Article Production Pilot: Artikel #9993 (Dinding Rembes)

* **Target Pilot:** Artikel ID `9993` (*Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah*)
  - Content Hash: `46d9bc4264b3300bda0cf30276cb12da865f404a342aa0f1182aee3b7a8f5cf2`.
  - Topik: Patologi bangunan & perbaikan kelembapan dinding tropis (100% independen dari tema courtyard).
* **Hasil Generasi Visual Seedream 5.0 Pro Nyata:**
  1. **Cover Hero (`art9993_cover_seedream-pro.jpg`):**
     - Ukuran: 174.6 KB | Dimensi: 1312x672 | SHA256: `1d4cfafa13...` | Biaya: $0.0675.
     - Konten: Ruang keluarga rumah Indonesia berpenghuni terawat dengan dinding samping memperlihatkan pelepuhan cat (*blistering*) halus realistis akibat kelembapan.
     - AI Quality Gate: **`RECOMMENDED_FOR_OWNER`** (Skor Fotorealisme: 95/100, Seluruh Syarat Wajib PASS).
  2. **Inline Detail Rising Damp (`art9993_inline_seedream-pro.jpg`):**
     - Ukuran: 287.0 KB | Dimensi: 1312x672 | SHA256: `b2314a2eb...` | Biaya: $0.0675.
     - Konten: Makro arsitektural zona bawah dinding di atas plin keramik, menampilkan garis pasang surut horizontal kapilaritas air tanah (30–50 cm dari lantai) dengan kristalisasi garam putih (*efflorescence*).
     - Penempatan Anchor: Bagian `## 2. Membedakan Tiga Karakteristik Kerusakan Dinding` (Subseksi *C. Kapilaritas Air Tanah*).
     - AI Quality Gate: **`RECOMMENDED_FOR_OWNER`** (Skor Fotorealisme: 96/100, Seluruh Syarat Wajib PASS).
* **Supervisi Keuangan & Pagu Saldo (JEV):**
  - Tambahan Biaya Pilot Artikel #9993: **US$0.1350** (2 &times; $0.0675, pagu aman US$0.30).
  - Total Pengeluaran fal.ai Hari Ini: **US$1.1385** (dari pagu pilot US$2.00).
  - Sisa Saldo Akun Owner: ~**US$8.8615**.
* **Halaman Review Lengkap untuk Owner:**
  - URL Halaman Review: [http://localhost:4321/experimental-media/article-9993-editorial-review.html](http://localhost:4321/experimental-media/article-9993-editorial-review.html).

---

## 7. Status Pengujian & Kesiapan Offline

* **Rangkaian Uji Terverifikasi (100% Lulus):**
  - `scripts/test-calibration-security-and-persistence.mjs`: **8/8 PASSED**.
  - `scripts/test-owner-calibration-save-fix.mjs`: **7/7 PASSED**.
  - `scripts/test-visual-quality-gate-correction.mjs`: **7/7 PASSED**.
  - `scripts/test-generalized-vision-gate.mjs`: **5/5 PASSED**.
  - `scripts/test-hermes-visual-editorial-pipeline.mjs`: **18/18 PASSED**.
  - Typecheck Proyek: `npx tsc --noEmit` &rarr; **0 errors**.
* **Invarian Keselamatan Produksi:**
  - `AUTO_PUBLISH = OFF`.
  - Zero synthetic owner approval.
  - Zero unauthorized D1/R2 remote mutation.
  - Dev server Astro berjalan di background (`task-7328`, host `127.0.0.1:4321`).
* **Kondisi Sistem:** **AMAN UNTUK OFFLINE (OFFLINE-READY)**.

---

## 8. Milestone Editorial Gold Standard V1 (Article #9993)

* **Target Pilot:** Artikel ID `9993` (*Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah*)
  - Slug: `dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah`
  - Canonical Hash: `c924dd1166cac901a50bd16f7c0126e39cb8d3b7c1a9d61458c6a0cc2736041c`
* **Editorial Quality Rehab (Joko, Irwan, Rina):**
  - **Conversational Editorial Voice:** Bahasa Indonesia santai tapi profesional, akrab dan langsung ke pokok persoalan. Menggunakan sapaan wajar "kamu" dan "rumahmu" dengan **tepat 0 penggunaan kata "Anda"**.
  - **Aturan Paragraf Kanonikal (ED-PARA-01):** 100% compliant; seluruh 10 paragraf naratif di bawah 60 kata (ideal 25–45 kata) dan maksimal 3 kalimat per paragraf dengan variasi ritme alami.
  - Duplikasi 6-box kartu dan list nomor dihilangkan; alur diagnosis diperjelas menjadi 6 langkah tenang & metodis.
  - Duplikasi tag H1 dihilangkan di level markdown, parser (`parser.ts`), dan renderer core (`renderer.ts`).
  - Akurasi fisika kelembapan 3 zona: Zona Atas (talang & flashing atap), Zona Tengah (tempias dinding luar), Zona Bawah (rising damp & trasram di atas sloof).
  - Standar batas kadar air substrat (<12–14% moisture meter skala plesteran/WME, pH <8–9 dengan proses karbonasi) dan ekspektasi pemeliharaan realistis.
* **Nadia Visual Storyboard & Budi Generation:**
  - **Cover Hero V2 (`art9993_cover_v2_seedream-pro.jpg`):**
    - Model: Seedream 5.0 Pro | Biaya: $0.0675 | Dimensi: 1312x672 | SHA256: `cb7de8b1...`
    - Subjek: Bidang dinding interior rumah tinggal Indonesia dengan pelepuhan cat (*blistering*) dan rembesan yang jelas terlihat sebagai fokus cerita visual utama, tersorot cahaya pagi alami jendela krepyak kayu samping, lantai keramik lokal krem.
    - AI Vision Gate: `RECOMMENDED_FOR_OWNER` (Skor: 97/100, Seluruh Syarat Wajib PASS).
  - **Inline 1 (`candidate-9993-s1-jalur-rembesan-svg.svg`):**
    - Diagram arsitektural vektor bersih potongan dinding 3 arah perambatan kelembapan.
    - Terikat presisi pada Heading `## 2. Memahami Kemungkinan Sumber Kelembapan Dinding`.
  - **Inline 2 (`art9993_inline_seedream-pro.jpg`):**
    - Foto makro close-up arsitektural zona bawah dinding di atas plin keramik, menampilkan garis batas air kapiler horizontal (*tide mark*) 30–50 cm dan kristal garam putih efloresensi.
    - Terikat semantik presisi pada Subseksi 2.A `### A. Kelembapan Naik dari Tanah (*Rising Damp* / Kapilaritas)`.
* **Renderer & Reader Layout Sanitization:**
  - `renderArticleMarkdownSafely` secara deterministik melucuti seluruh H1 duplikat dari body markdown.
  - `src/pages/admin/preview/[slug].astro` membersihkan seluruh badge review internal dari header artikel dan figcaption hero.
  - Tepat 1 tag semantic H1 pada seluruh halaman pratinjau.
* **Supervisi Keuangan (JEV):**
  - Biaya tambahan generasi Cover V2: **US$0.0675** (di bawah pagu US$0.10).
  - Total pengeluaran pilot untuk Artikel #9993: **US$0.2025** (di bawah pagu US$0.30).
* **URL Pratinjau Kanonikal Owner:**
  - `http://localhost:4321/admin/preview/dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah`

---

## 4. Instruksi Handoff & Langkah Aman Berikutnya

1. **Invarian Produksi Tetap Terkunci:**
   - Dilarang menjalankan mutasi ke Cloudflare D1 Production (`rancangloka_db`) atau R2 Production (`rancangloka-media`) sebelum ada instruksi tertulis eksplisit dari owner.
   - `AUTO_PUBLISH = OFF` dan `PRODUCTION_AUTHORITY = 0`.
2. **Langkah Kerja Berikutnya (Setelah Otorisasi Owner):**
   - Menentukan Byline Penulis (`RancangLoka Editorial Desk` [Direkomendasikan] atau `Dimas Prasetyo`).
   - Mengunggah 3 aset media ke Cloudflare R2 Production via script/wrangler.
   - Mengaplikasikan `state/staging/staging_article_10000.sql` ke Cloudflare D1 Production dengan status awal `draft`.
   - Menguji alur peninjauan dan penerbitan langsung di antarmuka produksi rancangloka.com.
