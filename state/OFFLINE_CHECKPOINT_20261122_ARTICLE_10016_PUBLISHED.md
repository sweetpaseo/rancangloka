# OFFLINE CHECKPOINT: ARTICLE #10016 OFFICIAL PRODUCTION PUBLICATION

- **Tanggal & Waktu:** 2026-11-22T21:58:00+07:00
- **Milestone:** `OWNER_PUBLICATION_ACC_ARTICLE_10016`
- **Active Git Branch:** `feat/jev-lokamedia-integration`
- **Artikel:** #10016 (*Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?*)
- **Slug Kanonikal:** `perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered`
- **Canonical Production URL:** `https://rancangloka.com/perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered`
- **Production D1 ID:** `16` (`rancangloka_db`)
- **Status Publikasi:** `published` | `manual_hold = 0` (Dilepas hanya untuk artikel #10016) | `AUTO_PUBLISH = OFF` (Tetap aktif terjaga)
- **Pelaksana:** Sari — Publication Operations (Berdasarkan *Owner Publication ACC*)

## Silsilah Penerbitan (Publication Lineage)
- **Publication Plan ID:** `plan_art10016_5396bd683a6b`
- **Execution ID:** `pexec_art10016_2323df460ef3`
- **Receipt ID:** `rcpt_art10016_f9b7f5aac86c` (`outcome = SUCCESS`)
- **Audit Action:** `MANUAL_HOLD_CLEARED` (`Reason: Owner Publication ACC granted for Article #10016`)

## Promosi Aset Media ke Cloudflare R2 Production (`rancangloka-media`)
- 15 file WebP responsif (1200w, 800w, 400w) ber-watermark teks `rancangloka.com` diunggah ke path `articles/10016/derivatives/`.
- 5 file master PNG cadangan diunggah ke path aman `masters/articles/10016/`.
- Seluruh 5 endpoint media live di produksi mengembalikan `HTTP 200 OK` (`image/webp`):
  1. `art10016_cover_hero_1200w.webp` (152,016 bytes)
  2. `art10016_inline_1_memahami_masalah_pokok__1_1200w.webp` (111,126 bytes)
  3. `art10016_inline_2_pertimbangan_teknis_dan_2_1200w.webp` (107,336 bytes)
  4. `art10016_inline_3_langkah_penanganan_prak_3_1200w.webp` (113,618 bytes)
  5. `art10016_inline_pre_closing_decision_1200w.webp` (166,814 bytes)

## Audit Peramban Nyata Google Chrome (Headless CDP) di Production Edge
Diuji secara langsung pada 5 profil viewport: Desktop (1280px, 1440px, 1728px) dan Mobile (375px, 390px):
1. **HTTP Status:** 200 OK di `https://rancangloka.com/perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered` (Panjang HTML: 228,789 bytes).
2. **Canonical & SEO:** Title, description, canonical link, open graph metadata 100% valid.
3. **Jumlah Gambar Editorial:** Tepat 5 visual editorial (1 Cover Hero + 4 Inlines), 0 gambar rusak/broken.
4. **Pencegahan Duplikasi:** 0 duplikasi berturut-turut pada seluruh viewport.
5. **Penempatan Visual Pra-Penutup:** Visual ke-5 (`inline_pre_closing_decision`) terbukti terpasang presisi tepat sebelum heading penutup (`## 4. Keputusan yang tepat untuk rumahmu`).
6. **TOC Invariant:** Tepat 1 elemen `#daftar-isi`.
7. **Centering & No Overflow:** `marginDiff = 0px` (toleransi <= 1px: PASS), nol horizontal scroll/overflow.
8. **Bukti Tangkapan Layar:**
   - Desktop Full-page: `prod-art10016-published-desktop.png`
   - Mobile Full-page: `prod-art10016-published-mobile.png`
   - Desktop 1280px: `prod-art10016-published-desktop-1280.png`
   - Mobile 375px: `prod-art10016-published-mobile-375.png`

## Anggaran & Kuota
- 0 Kling Units digunakan selama proses publikasi ($0.00).
- Kuota Kling dipertahankan dari generasi staging (40 units).
