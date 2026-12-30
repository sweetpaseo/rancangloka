# RANCANGLOKA — ARTICLE 4 PRODUCTION RELEASE PLAN
**Milestone:** `ARTICLE_4_RELEASE_PACKAGE_FROZEN_AWAITING_LIVE_AUTHORIZATION`  
**Target Article:** ID 4 (`perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`)  
**Package Status:** `FROZEN_AWAITING_OWNER_LIVE_AUTHORIZATION`  
**Lead Roles:** Sari (Publication Ops) + Budi (Media Ops) + Antigravity (Executor)  
**Safety Invariants:** `AUTO_PUBLISH = OFF`, `JEV_MODE = shadow`, `PRODUCTION_AUTHORITY = 0`  
**Live Publication Status:** `NOT_AUTHORIZED` (Fail-Closed, Awaiting Separate Owner Permission)

---

## 1. Owner Decision & Approval Scope
* **Editorial Content:** `LOCKED_AND_APPROVED` (Candidate V3, SHA-256: `849251221a986701da4cf681e3f8ff2d08b04833115c7f6a661f59699808e257`)
* **Inline Visuals (2 Items):** `LOCKED_AND_APPROVED`
  - Inline 1 (`inline_material_comparison_1`): `ast_2e821e348c9d8e1299606216` (`2e821e348c9d8e12996062169ed4f69cc0a6ab07ec142c0884c2a609bbbb42a9.webp`, 1200×675 WebP, 123.900 bytes)
  - Inline 2 (`inline_concept_diagram_1`): `ast_4ba662b1a2f24cea20cefb6c` (`4ba662b1a2f24cea20cefb6c0abd867f5e3e461cd5716aa8134685e9202047f7.webp`, 1200×675 WebP, 86.608 bytes)
* **Dedicated Featured Cover (1 Item):** `LOCKED_AND_APPROVED` (`ast_ef702415bb6c84ebc26d9647`, `ef702415bb6c84ebc26d9647a282385d241e161f45074287d46db6648bc1af79.webp`, 1200×675 WebP, 232.596 bytes)
* **Explicit Owner Decision Statement:**
  > *"Saya sudah melihat cover baru Article 4 dan menyetujuinya, termasuk alt text dan caption. Kunci persetujuan cover asset ast_ef702415bb6c84ebc26d9647. Siapkan langkah final publikasi, tetapi jangan melakukan perubahan live sampai saya memberikan izin publikasi secara terpisah."*
* **Security Gate Decision:** `OWNER_RISK_ACCEPTED` (Explicit owner policy decision; credential rotation not requested and not treated as a publication blocker based solely on previously discussed exposure; zero credentials printed or asserted rotated).
* **Live Publication Gate:** `NOT_AUTHORIZED` (Zero remote D1 writes, zero R2 uploads, zero deployment, zero cache purges during this session).

---

## 2. Release Type: First-Time Publication of Existing Draft
Article 4 on remote Cloudflare D1 exists as a pre-existing draft (`id = 4`, `status = 'draft'`, `content_hash = 'f3efc732ccb613ae2ae47e185c2b9df4202f2ac5dfe58bcb1d4658df7bebf337'`).
This is **FIRST-TIME PUBLICATION OF AN EXISTING DRAFT**, not a revision of an already published article.
It must follow the official draft-publication workflow (including `manual_hold` checks, readiness verification, and OCC guard against `f3efc732...`), NOT the Article C published revision workflow.

---

## 3. Planned Future Operations (Future Plan Only)
The following 11 operations are planned for ONE controlled production execution in a future session after explicit owner authorization:

1. **Re-read remote D1 Article ID 4:** Re-confirm `status = 'draft'` and `content_hash = 'f3efc732ccb613ae2ae47e185c2b9df4202f2ac5dfe58bcb1d4658df7bebf337'`.
2. **Verify final approvals and immutable hashes:** Re-verify manuscript SHA-256 (`84925122...`) and the three WebP binary SHA-256 hashes.
3. **Save complete remote D1 pre-publication backup:** Persist raw pre-publication state to `scripts/content-bootstrap/backups/`.
4. **Upload three approved media assets to Cloudflare R2:** Upload cover and 2 inlines to bucket `rancangloka-media`, verifying keys, MIME type (`image/webp`), checksums, and HTTP 200 public URLs.
5. **Render final HTML:** Use canonical `renderArticleMarkdownSafely()` and existing visual placement resolver `resolveVisualPlacements()`.
6. **Confirm content_html & featured_image separation:** Verify `content_html` contains both approved inline images while `featured_image` points strictly to the distinct approved cover (`ast_ef702415bb6c84ebc26d9647`).
7. **Execute official draft-publication workflow:** Enforce `manual_hold = 0` checks, approval/readiness rules, and atomic OCC guard against the original draft hash (`f3efc732...`).
8. **Record publication records:** Insert publication approval, media relations (`article_media`), execution receipt (`rcpt_art4_...`), and publication timestamps through official publication services.
9. **Perform targeted cache invalidation only:** Purge canonical slug, homepage, category, sitemaps, and RSS feed (no global cache purge).
10. **Verify live endpoints:** Verify canonical article URL (HTTP 200), homepage listing, category listing, media URLs, and sitemap/RSS inclusion.
11. **Maintain guarded recovery/rollback:** Keep snapshot-based rollback ready, strictly preserving audit history in `article_state_transitions`.

---

## A. Preflight Verification
1. **Manuscript Content Hash:**  
   Wajib memverifikasi bahwa `scripts/content-bootstrap/article-4-rehab/article-4-editorial-candidate-v3.md` memiliki SHA-256 persis:
   `849251221a986701da4cf681e3f8ff2d08b04833115c7f6a661f59699808e257`.
2. **Visual Assets Hashes:**  
   - Featured Cover: `ef702415bb6c84ebc26d9647a282385d241e161f45074287d46db6648bc1af79`
   - Inline 1: `2e821e348c9d8e12996062169ed4f69cc0a6ab07ec142c0884c2a609bbbb42a9`
   - Inline 2: `4ba662b1a2f24cea20cefb6c0abd867f5e3e461cd5716aa8134685e9202047f7`
3. **Owner Approval Records:**  
   Memverifikasi `scripts/content-bootstrap/article-4-rehab/editorial-approval-record.json` mencatat izin editorial, izin inline, dan pemilihan cover khusus.
4. **Remote Article D1 State:**  
   Query `SELECT id, status, content_hash FROM articles WHERE id = 4` membuktikan:
   - `id = 4`
   - `status = 'draft'`
   - `content_hash = 'f3efc732ccb613ae2ae47e185c2b9df4202f2ac5dfe58bcb1d4658df7bebf337'`

---

## B. Backup & Rollback
1. **Snapshot Pre-Execution:**  
   Snapshot lengkap remote D1 tersimpan di `scripts/content-bootstrap/article-4-rehab/article-4-original-snapshot.md`.
2. **Rollback Guard:**  
   Jika publikasi gagal atau terjadi anomali render, skrip rollback otomatis mengembalikan baris Article 4 ke status `draft` dengan hash `f3efc732...` dan konten snapshot aslinya tanpa menghapus audit trail historis.

---

## C. Media Staging & Verification
1. **Aset Visual Terverifikasi (3 WebP):**  
   Tiga file WebP 1200×675 yang diunggah ke R2 bucket `rancangloka-media` hanya saat izin publikasi live diberikan:
   - `media/images/ef702415bb6c84ebc26d9647a282385d241e161f45074287d46db6648bc1af79.webp` (Featured Cover)
   - `media/images/2e821e348c9d8e12996062169ed4f69cc0a6ab07ec142c0884c2a609bbbb42a9.webp` (Inline 1)
   - `media/images/4ba662b1a2f24cea20cefb6c0abd867f5e3e461cd5716aa8134685e9202047f7.webp` (Inline 2)
2. **Registrasi Database D1:**  
   Memasukkan entri ke `media_assets` dengan status `VALIDATED` dan relasi di `article_media` (1 baris `role = 'featured'`, 2 baris `role = 'inline'`).

---

## D. Rendering Integrity
1. **Fungsi Kanonikal:**  
   Menggunakan `renderArticleMarkdownSafely()` dari `src/lib/article/renderer.ts`.
2. **Penyisipan Slot Media:**  
   - Featured Cover: Disematkan di hero posisi atas tepat setelah H1 / intro summary.
   - Slot 1: Setelah paragraf *"Perbedaan bentuk fisik ini—kepingan modular yang bertumpuk versus lembaran panjang menerus"*
   - Slot 2: Setelah heading *"2. Kinerja Termal: Sifat Bahan vs Kenyamanan Nyata di Rumah"*
3. **Pembersihan:**  
   Bebas dari markdown mentah (`##`, `|---`), tabel SNI 1727:2020 (0,12–0,14 kN/m²) ter-render rapi, zero duplicate H1.

---

## E. Atomic Publication & OCC Transaction
Eksekusi publikasi hanya boleh dijalankan dengan transaksi atomik D1 yang dijaga klausa OCC:
```sql
UPDATE articles
SET title = 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    description = 'Panduan praktis memilih atap metal atau genteng beton untuk rumah tropis: perbandingan bentuk fisik, beban struktur SNI 1727, kinerja termal, kemiringan atap, dan kenyamanan istirahat saat hujan lebat.',
    content_md = '<APPROVED_V3_MARKDOWN>',
    content_html = '<CANONICAL_RENDERED_HTML>',
    featured_image = '/media/images/ef702415bb6c84ebc26d9647a282385d241e161f45074287d46db6648bc1af79.webp',
    image_alt = 'Fasad hunian tropis kontemporer dua lantai memperlihatkan kombinasi atap genteng beton modular abu-abu arang pada sayap utama dan atap metal berusuk trapesium pada sayap samping',
    category_id = 3,
    author_id = 3,
    reading_time_minutes = 6,
    key_takeaways = '["Mencegat radiasi matahari dan aliran panas...", "Genteng beton memberikan redaman suara...", "Kenyamanan rumah ditentukan oleh keseluruhan sistem..."]',
    focus_keyword = 'atap metal vs genteng beton rumah tropis',
    content_hash = '849251221a986701da4cf681e3f8ff2d08b04833115c7f6a661f59699808e257',
    status = 'published',
    published_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
WHERE id = 4
  AND status = 'draft'
  AND content_hash = 'f3efc732ccb613ae2ae47e185c2b9df4202f2ac5dfe58bcb1d4658df7bebf337'
  AND COALESCE(manual_hold, 0) = 0;
```
Sekuens tanda terima `publication_execution_receipts` diterbitkan bersamaan (`outcome = 'SUCCESS'`).

---

## F. Targeted Cache Invalidation & Verifikasi Publik
1. **URL Spesifik yang Dipurge (Bukan Global Purge):**
   - `https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`
   - `https://rancangloka.com/` (Home recent posts)
   - `https://rancangloka.com/arsitektur-renovasi` (Kategori)
   - `/sitemap.xml`, `/sitemap-news.xml`, `/rss.xml`
2. **Verifikasi Pasca-Publikasi:**
   - `curl -I https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis` ➔ `HTTP 200 OK`
   - `curl -I https://rancangloka.com/media/images/ef702415...webp` ➔ `HTTP 200 OK`
   - `curl -I https://rancangloka.com/media/images/2e821e34...webp` ➔ `HTTP 200 OK`
   - `curl -I https://rancangloka.com/media/images/4ba662b1...webp` ➔ `HTTP 200 OK`

---

## G. Rollback Preconditions & Invariants
- Jika setelah eksekusi terdeteksi broken layout atau status 500, rollback dijalankan dengan mengembalikan naskah snapshot asli.
- Rollback tidak boleh menghapus histori audit di `article_state_transitions` atau tanda terima kegagalan di `publication_execution_receipts`.
