# 🛡️ RancangLoka Offline Checkpoint: Canary #10011 — Inline Visual Semantic Fix & Real Chrome Browser Verification

**Tanggal / Waktu:** 2026-11-19T08:35:00+07:00  
**Baseline Git HEAD:** `b4d11ad` on `feat/jev-lokamedia-integration`  
**Status Sesi:** `RANCANGLOKA_CANARY_10011_INLINE_VISUALS_VERIFIED_SAFE`  
**Target Topik:** **Artikel #10011** (*Ventilasi Dapur Tanpa Jendela: Solusi Cooker Hood Resirkulasi vs Exhaust Fan Dinding*)  
**Staging Target:** Cloudflare D1 Staging **Article ID 10** (Status: `DRAFT`, Persetujuan: `PENDING`)  
**Reader Preview URL:** `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011?mode=reader`  
**Invarian Keselamatan:** `AUTO_PUBLISH = OFF` | `PRODUCTION_AUTHORITY = 0` | `JEV_MODE = shadow` | `Cron = OFF` | `New AI Spend = $0.00` | `Monetary Silence = 100% MUTLAK`

---

## 1. Ringkasan Akar Masalah & Koreksi Teknis

### A. Evaluasi Visual Awal & Masalah Semantik:
1. **Tabel Teks Generik:** Visual storyboard awal menghasilkan kartu tabular daftar teks dengan format generik, bukan diagram visualisasi teknis fisika bangunan.
2. **Klaim Absolut Berlebih:** Klaim awal *"100% uap air & panas terbuang"*, *"Laminar cross-flow"*, serta ambang hasil pasti *>65% RH* dan *<60% RH* menyederhanakan hukum fluida tanpa acuan alat ukur empiris.
3. **Penyederhanaan Komparasi:** Diagram sebelumnya menyiratkan exhaust fan dinding selalu lebih baik daripada cooker hood, tanpa membedakan penangkapan polutan lokal kompor (*source capture*), resirkulasi tertutup (*recirculation*), dan ventilasi umum (*general dilution*).
4. **Residu Pengujian:** Label internal `(LOCAL TEST / NOT EDITORIALLY APPROVED)` dan margin yang sempit memicu clipping visual pada kanvas.

### B. Solusi Rekayasa Visual Arsitektur & Keseimbangan:
1. **Dua Diagram Arsitektur Responsif 16:9 Murni (`kitchen-ventilation-diagrams.ts`):**
   - **Inline 1 (`inline_1_apa_bedanya_cara_kerja__1`):** Potongan dapur komparatif yang memperlihatkan perbedaan fisik antara cooker hood resirkulasi (tangkap lokal di atas kompor, filter grease + karbon aktif, hembusan balik) vs exhaust fan dinding (make-up air celah pintu, aliran hisap ruangan, hembusan pembuangan ke dinding luar). Dilengkapi catatan teknis keberadaan *hood berducting*.
   - **Inline 2 (`inline_2_kapan_masing_masing_sistem__2`):** Kondisi kegagalan akibat ruang terisolasi vakum tanpa udara pengganti (*negative pressure*, penurunan debit, kondensasi kabinet) vs sirkulasi seimbang dengan celah udara pengganti terarah.
2. **Koreksi Klaim Fisika & Nuansa:**
   - *"100% asap/uap terbuang"* $\rightarrow$ *"udara yang terhisap dialirkan ke luar; efektivitas penangkapan bergantung pada posisi dan kapasitas alat"*.
   - *"Laminar cross-flow"* $\rightarrow$ *"Aliran Udara Pengganti Menuju Jalur Pembuangan"*.
   - Angka kepastian RH dihapus; dimodelkan fenomena fisik riil *"Kondensasi & Uap Mengendap"* pada permukaan kabinet dingin.
3. **Penegakan Monetary Silence Mutlak:** Nol angka rupiah, tarif, atau estimasi biaya jasa/alat.
4. **Pembersihan Total:** Seluruh label internal test dihapus dari elemen visual dan figcaption.

---

## 2. Visual Semantic Quality Gate

Diterapkan modul evaluasi `src/lib/editorial/visual-semantic-gate.ts` dengan 5 pilar verifikasi deterministik:
- **Heading Alignment:** Seluruh visual slot terikat ke heading H2 yang valid.
- **Architectural Object Fidelity:** Memuat objek bangunan fisik (dinding, kompor, kap hisap, saluran, vektor udara).
- **Clipping Defense:** Rasio kanvas strictly 16:9 (`viewBox="0 0 1200 675"`) dengan safe margin $\ge 45\text{px}$.
- **Editorial Purity:** Nol label pengujian internal pada output editorial.
- **Monetary Silence:** Nol klaim mata uang/harga.

**Hasil Uji Otomasi (`scripts/test-visual-semantic-quality-gate.mjs`):** **7/7 PASSED (100%)**

---

## 3. Pembaruan Manifest Cloudflare D1 Staging ($0.00 Spend)

- **Invarian Naskah:** Naskah asli GPT-6 Luna (1.267 kata / 9.157 karakter) pada tabel `articles` (ID 10) **100% utuh tanpa modifikasi**.
- **Invarian Persetujuan:** Status persetujuan tetap `PENDING` (zero synthetic approval).
- **Pembaruan D1 Settings:** Nilai `visual_manifest:article:10` dan `visual_manifest:slug:...` dimutakhirkan dengan data URI SVG Base64 diagram arsitektur baru via `scripts/update-staging-visuals-article10.mjs`.
- **Verifikasi Resolusi HTML (`scripts/verify-article10-staging-manifest.mjs`):** 2/2 visual terpasang sempurna di slot target dengan 0 warning.

---

## 4. Pembuktian Nyata Peramban (Real Google Chrome via CDP)

Pengujian dilakukan langsung pada URL remote staging menggunakan peramban Google Chrome headless melalui Chrome DevTools Protocol (`scripts/verify-real-browser-preview-article10.mjs`):

### A. Desktop Viewport (1280x800):
- **Slot 1 (`inline_1_apa_bedanya_cara_kerja__1`):** Ukuran render $742.0 \times 417.4\text{ px}$ (aspect ratio 1.778 — exact 16:9). Posisi Y: $2.823\text{ px}$.
- **Slot 2 (`inline_2_kapan_masing_masing_sistem__2`):** Ukuran render $742.0 \times 417.4\text{ px}$ (aspect ratio 1.778 — exact 16:9). Posisi Y: $4.158\text{ px}$.
- **Zero Text Clipping:** Teks, panah vektor, dan card pembatas terbaca tajam dan utuh.
- **Tangkapan Layar:**
  - `article10-desktop-inline1.png`
  - `article10-desktop-inline2.png`

### B. Mobile Viewport (375x812 - iPhone X/12):
- **Responsivitas:** Kedua diagram menyusut proporsional menjadi $341.0 \times 191.8\text{ px}$ (exact 16:9).
- **Zero Horizontal Overflow:** `scrollWidth` = $375\text{ px}$ pada viewport $375\text{ px}$ (100% pas kontainer).
- **Tangkapan Layar:**
  - `article10-mobile-inline1.png`
  - `article10-mobile-inline2.png`

---

## 5. Ringkasan Status Bukti Akhir

```yaml
TARGET_ARTICLE: Article ID 10 (Canary #10011)
TOPIC: Ventilasi Dapur Tanpa Jendela: Solusi Cooker Hood Resirkulasi vs Exhaust Fan Dinding
STATUS: DRAFT (Editorial Review PENDING)
MANUSCRIPT_PRESERVED: YES (1,267 kata / 9,157 karakter asli GPT-6 Luna dari disk lokal)
INLINE_1_STATUS: 16:9 Architectural Schematic (Verified PASS)
INLINE_2_STATUS: 16:9 Architectural Schematic (Verified PASS)
VISUAL_SEMANTIC_GATE: 100/100 (7/7 tests PASS)
BROWSER_VERIFICATION: Google Chrome Headless CDP (Desktop & Mobile PASS)
SCREENSHOTS_SAVED:
  - article10-desktop-inline1.png
  - article10-desktop-inline2.png
  - article10-mobile-inline1.png
  - article10-mobile-inline2.png
NEW_SPEND: $0.00
GIT_COMMIT: b4d11ad on feat/jev-lokamedia-integration
STAGING_PREVIEW_URL: https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/ventilasi-dapur-tanpa-jendela-solusi-cooker-hood-resirkulasi-vs-exhaust-fan-dinding-canary-10011?mode=reader
```
