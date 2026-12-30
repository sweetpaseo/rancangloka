# Offline Checkpoint — 2026-12-30 (Safe Point)

- **Timestamp:** 2026-12-30T08:12:29+07:00
- **Production Database (`rancangloka_db`):** **267 artikel total** (`75` `published` ID 4–81; `192` `scheduled` ID 82–274 dengan jadwal tayang terakhir **`2027-07-10T10:15:00+07:00`**).
- **R2 Bucket:** `rancangloka-media` (aset `.avif` `1280x720`, watermark transparan `rancangloka.com`, URL relatif `/media/articles/<slug>/*.avif`).

## Completed Milestones Since Last Safe Point (2026-12-29)
1. **Batch Produksi `#257`–`#274` (`18` Artikel Terverifikasi D1 + R2):**
   - `#257` (`cara-memilih-ukuran-tanah-lahan-rumah-ideal`, cat `3`, `2027-06-23`)
   - `#258` (`tips-memilih-desain-rumah-sesuai-kebutuhan`, cat `3`, `2027-06-24`)
   - `#259` (`beli-rumah-jadi-atau-bangun-sendiri-untung-rugi`, cat `3`, `2027-06-25`)
   - `#260` (`pentingnya-tim-konstruksi-paham-k3-rumah-aman`, cat `8`, `2027-06-26`)
   - `#261` (`cara-menata-taman-belakang-rumah-minimalis-adem`, cat `9`, `2027-06-27`)
   - `#262` (`desain-interior-rumah-klasik-modern-lega-anti-sumpek`, cat `1`, `2027-06-28`)
   - `#263` (`desain-dinding-batu-alam-anti-lumut-rumah-tropis`, cat `5`, `2027-06-29`)
   - `#264` (`desain-interior-rumah-kayu-modern-hangat-adem`, cat `1`, `2027-06-30`)
   - `#265` (`cara-membuat-rumah-estetik-tanpa-renovasi-besar`, cat `1`, `2027-07-01`)
   - `#266` (`rumah-modern-prinsip-arsitektur-lokal-sejuk-alami`, cat `3`, `2027-07-02`)
   - `#267` (`tips-memilih-rumah-bebas-banjir-struktur-legalitas-aman`, cat `3`, `2027-07-03`)
   - `#268` (`cek-standar-struktur-baja-ringan-atap-rumah-aman`, cat `8`, `2027-07-04`)
   - `#269` (`pilih-jendela-rumah-minimalis-casement-geser-jungkit`, cat `3`, `2027-07-05`)
   - `#270` (`kamus-istilah-arsitek-konstruksi-rumah-pemula`, cat `3`, `2027-07-06`, gabungan baris 68+69 CSV)
   - `#271` (`peran-konsultan-arsitek-di-proyek-bangun-rumah`, cat `3`, `2027-07-07`)
   - `#272` (`rahasia-kamar-tidur-minimalis-modern-bebas-sumpek`, cat `1`, `2027-07-08`)
   - `#273` (`trik-menata-ruang-belajar-anak-nyaman-fokus-di-rumah`, cat `1`, `2027-07-09`)
   - `#274` (`desain-rumah-ala-timur-tengah-maroko-ramah-tropis`, cat `3`, `2027-07-10`)
2. **Audit & Pembersihan Heading `"Penutup:"`:**
   - Menghapus awalan `"Penutup:"` pada 15 artikel (`#257`–`#271`, baik `content_md` maupun `content_html`) agar sub-judul penutup mengalir alami.
   - Menambahkan validator keras `/^#{1,6}\s+Penutup\s*[:\-]/im` ke skrip `publish-gravy.mjs`.
3. **Verifikasi Sistem Auto-Publish Terjadwal:**
   - Mengonfirmasi `promoteDueScheduledArticles(db)` di `src/lib/db.ts` berjalan normal (`#80` terbit otomatis `2026-12-28 11:53:55 UTC`, `#81` tayang sesuai jadwal `2026-12-29 14:56:00 UTC` / `21:56 WIB`).
4. **Migrasi Provider Gambar & Panduan Agen Eksternal:**
   - Karena saldo `fal.ai` habis (`403 Exhausted balance`), produksi gambar beralih ke subagent `image-generator` (Nano Banana) untuk `#272`–`#274`.
   - Menyusun panduan lengkap **Gravy Post Pipeline untuk Codex, ChatGPT, dan OpenCode** di [GRAVY_POST_PIPELINE_CODEX_OPENCODE.md](../docs/GRAVY_POST_PIPELINE_CODEX_OPENCODE.md).

## Posisi Antrean & Resume Safe Point
- **CSV (`arsitekhijau-sitemap-todo.csv`):**
  - Baris **1–73** selesai ditangani (termasuk skip pada baris 54 & 57 sejak checkpoint lalu).
  - **Baris 74 (`cara-memilih-tanaman-halaman-rumah` → `#275`):**
    - Judul disetujui (Opsi 1): `Awas Rusak Pondasi! Cara Memilih Tanaman Halaman Rumah Aman` (`category_id: 9`, jadwal target: `2027-07-11T10:15:00+07:00`).
    - **Draf Naskah Siap:** Disimpan & tervalidasi (`1.713` kata, `10` H2, `0` defect) di artifact scratch `art275.json`.
    - **Status Gambar:** `BLOCKED` sementara karena kuota Nano Banana habis (`HTTP 429 RESOURCE_EXHAUSTED`, perkiraan reset ~4 jam 36 menit sejak ~07:58 WIB / sekitar **12:35 WIB**). Owner memilih menunggu kuota reset (atau dapat memproses via gambar eksternal / ChatGPT Web + skrip di panduan).
  - **Baris 75 (`tips-mengurangi-polusi-rumah` → `#276`):**
    - Cek duplikat D1 & riset gap SERP selesai; 3 opsi judul siap dipilih (menunggu konfirmasi Owner).
  - **Sisa antrean belum diproses:** Baris **75–219** (`145` URL tersisa).
- **Keselamatan Produksi:** `AUTO_PUBLISH = OFF`, `JEV_MODE = shadow`, seluruh artikel baru berhenti di `scheduled` (`author_id = 3`).
