# 🛡️ RancangLoka — Hermes Irwan Runtime Boundary Remediation Report

**Dokumen Otoritatif Audit & Remediasi Gerbang Redaksional Irwan**  
**Milestone:** `IRWAN-RUNTIME-BOUNDARY-REMEDIATION`  
**Tanggal Evaluasi:** 2026-10-24  
**Pelaksana:** Antigravity (Hermes Editorial Engineering Desk)  
**Status Otoritas Produksi:** ZERO PRODUCTION MUTATION / SHADOW ONLY  
**Branch Git:** `feat/jev-lokamedia-integration`  
**HEAD Commit:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`

---

## 1. Ringkasan Eksekutif & Hasil Akhir

Sesuai mandat penugasan, Antigravity telah menyelesaikan seluruh pekerjaan perbaikan atas 5 temuan kerentanan (*defects*) yang diidentifikasi dalam dokumen [RANCANGLOKA_IRWAN_INGESTION_ACCEPTANCE_AUDIT.md](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/RANCANGLOKA_IRWAN_INGESTION_ACCEPTANCE_AUDIT.md).

Perbaikan dieksekusi secara ketat tanpa melonggarkan invarian keselamatan redaksi (*fail-closed*), tanpa mengubah (*mutate*) paket bukti historis di disk, tanpa penulisan ke database D1 produksi, tanpa sentuhan pada Artikel Terlindungi 4 & 9992, dan dengan 0 mutasi git (*zero commit, zero push, zero reset*).

Seluruh 12 skenario pengujian regresi realistis (Phase 7) dan replay kontrol 4 paket bukti terarsip (Phase 8) berhasil dijalankan dengan hasil **100% PASS**:

```
================================================================
📊 REPLAY SUMMARY MATRIX (HISTORICAL EVIDENCE PACKS):
┌─────────┬──────────────────┬───────────────────────────────┬──────────────┬─────────────────┬─────────────────┬─────────────┬───────────────────────────┬─────────────────────┬────────────────────────┬─────────────────────────┬────────────────────┬──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ (index) │ packId           │ name                          │ totalSources │ acceptedSources │ rejectedSources │ totalClaims │ readinessStatus           │ isAuthoringEligible │ coveredCategoriesCount │ uncoveredEssentialCount │ hasDuplicateClaims │ blockReason                                                                                                                      │
├─────────┼──────────────────┼───────────────────────────────┼──────────────┼─────────────────┼─────────────────┼─────────────┼───────────────────────────┼─────────────────────┼────────────────────────┼─────────────────────────┼────────────────────┼──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 0       │ 'wave1/art2'     │ 'Laminated vs Tempered Glass' │ 4            │ 0               │ 4               │ 228         │ 'RESEARCH_RETRY_REQUIRED' │ false               │ 0                      │ 0                       │ false              │ 'ZERO_ACCEPTED_SOURCES: Seluruh dokumen sumber yang ditemukan ditolak karena tidak relevan atau terkontaminasi.'                 │
│ 1       │ 'wave1/art1'     │ 'Ceramic Floor Popping'       │ 5            │ 1               │ 1               │ 73          │ 'RESEARCH_RETRY_REQUIRED' │ false               │ 4                      │ 0                       │ false              │ 'INSUFFICIENT_EVIDENCE_COVERAGE: Ditemukan 1 sumber valid dan 73 klaim, belum memenuhi batas minimum (>= 2 sumber, >= 5 klaim).' │
│ 2       │ 'restore-1/artA' │ 'Window Condensation'         │ 7            │ 7               │ 0               │ 172         │ 'READY_FOR_AUTHORING'     │ true                │ 6                      │ 0                       │ false              │ 'NONE'                                                                                                                           │
│ 3       │ 'restore-1/artB' │ 'Thermal Bridge Aluminium'    │ 4            │ 4               │ 0               │ 57          │ 'READY_FOR_AUTHORING'     │ true                │ 6                      │ 0                       │ false              │ 'NONE'                                                                                                                           │
└─────────┴──────────────────┴───────────────────────────────┴──────────────┴─────────────────┴─────────────────┴─────────────┴───────────────────────────┴─────────────────────┴────────────────────────┴─────────────────────────┴────────────────────┴──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
================================================================
```

---

## 2. Rincian Perbaikan Defect (P0 – P1)

### P0: DEF-IRWAN-01 — Research Readiness False Pass
* **Akar Masalah:** `checkResearchReadiness` sebelumnya hanya menghitung kuantitas numerik global (`sources >= 2`, `claims >= 5`). Sebuah paket bukti dengan 5 klaim sejarah purba/dekorasi tanpa substansi penyebab fisik atau solusi teknis dapat lolos ke status `READY_FOR_AUTHORING`.
* **Solusi Terpasang:**
  1. Membangun struktur keterlacakan eksplisit: `research_question_id` $\to$ `category` $\to$ `accepted_source_ids` $\to$ `supported_claim_ids` $\to$ `coverage_decision`.
  2. Menetapkan kategori pertanyaan esensial berdasarkan editorial family:
     - `PROBLEM_SOLVER`: Wajib mencakup `PLAUSIBLE_CAUSES` (atau `ROOT_CAUSES`) dan `INTERVENTION_MAPPING` (atau `SOLUTIONS`).
     - `MATERIAL_COMPARISON`: Wajib mencakup properti kedua material komparasi, trade-off, dan batasan aplikasi/instalasi.
     - `BUILDING_GUIDE`: Wajib mencakup prosedur/logika konstruksi, batasan material, dan risiko kegagalan.
     - `INSPIRATION_DECOR`: Wajib mencakup kelayakan spasial dan panduan praktis pembaca.
  3. Memvalidasi bahwa klaim yang dihitung wajib memiliki silsilah (*provenance*) dari sumber yang telah disetujui (`SOURCE_ACCEPTED`). Klaim dari sumber yang ditolak/metadata-only tidak dihitung.
  4. Jika kategori esensial tidak terpenuhi, gerbang memblokir deterministik dengan status `RESEARCH_RETRY_REQUIRED` (`is_authoring_eligible: false`).

### P0: DEF-IRWAN-02 — Cross-Pack Identity Enforcement Gap
* **Akar Masalah:** Identitas klaim masih rentan tabrakan (*collision*) jika dua paket bukti menggunakan ID klaim telanjang yang sama (misal `CLM-001`), dan runtime penjaminan mutu (`validateClaimGrounding`, `AssertionReconciliationEngine`, `auditEvidencePackProvenance`) belum menolak referensi klaim silang (*cross-pack references*).
* **Solusi Terpasang:**
  1. Menetapkan identitas otoritatif kanonikal berlingkup paket: `evidence_pack_id + "::" + claim_id`.
  2. Di [editorial-planner.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts):
     - `EditorialBrief` mewajibkan `evidence_pack_id`.
     - Setiap entri outline memuat `qualified_claim_ids`.
     - `auditFactualClaimsTaxonomy` mendeteksi ID klaim duplikat dalam paket yang sama dan menandainya dengan `DUPLICATE_CLAIM_IDENTITY`.
  3. Di [joko-prompt-builder.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/joko-prompt-builder.ts):
     - Menetapkan `evidence_pack_id` dalam metadata `JokoCompiledPrompt`. Joko disajikan ID pendek untuk kenyamanan penulisan, tetapi amplop validator memegang identitas berkualifikasi.
  4. Di [claim-grounding.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/claim-grounding.ts):
     - Menerima `activePackId`.
     - Jika deklarasi klaim penulis memuat prefiks paket lain (`foreign_pack::CLM-001`), runtime melempar kegagalan `CROSS_PACK_IDENTITY_MISMATCH` dan menolak meresolusi klaim tersebut ke `CLM-001` lokal.
     - Mendeteksi ID duplikat dalam paket bukti dengan `DUPLICATE_CLAIM_IDS_IN_PACK`.
     - Mempertahankan backward compatibility untuk paket legacy ber-ID tunggal tanpa merusak grounding.
  5. Di [assertion-reconciliation.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/assertion-reconciliation.ts):
     - Merekam `evidence_pack_id` pada hasil rekonsiliasi.
     - Memverifikasi deklarasi klaim Joko terhadap `activePackId`, menolak referensi silang asing.
  6. Di [human-quality.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/article/human-quality.ts):
     - Menegakkan deteksi ID klaim duplikat dalam `auditEvidencePackProvenance`.

### P1: DEF-IRWAN-03 — Topic Profiling Drift
* **Akar Masalah:** `extractEntityPinnedTopicProfile` mengecek regex kaca terlebih dahulu sebelum kondensasi, sehingga topik kondensasi jendela dialihkan (*hijacked*) ke query komparasi kaca tempered/laminated. Selain itu, thermal bridge balok/dak beton tidak membedakan substrat struktur beton dari kusen aluminium.
* **Solusi Terpasang:**
  1. Memindahkan evaluasi fenestration condensation ke prioritas teratas dengan regex afiks bahasa Indonesia: `/(?:ber)?kondensasi|embun|dew point/i`. Memastikan query yang dihasilkan berlabuh pada `window condensation moisture dew point psychrometric`, bukan kaca tempered/laminated.
  2. Pada topik thermal bridge, menambahkan inspeksi substrat bangunan:
     - Jika memuat `beton|dak|balok|dinding|slab|concrete|masonry`, profil diarahkan ke `reinforced concrete structure` dan `building envelope thermal bridge`, menolak inferensi kusen aluminium.
     - Jika memuat `kusen|aluminium|window|fenestration`, profil diarahkan ke `fenestration window door` dan `thermal break aluminium`.
  3. Memvalidasi bahwa perbandingan kaca tempered vs laminated tetap mempertahankan domain `safety glazing impact resistance`.

### P1: DEF-IRWAN-04 — Caller Query Bypass
* **Akar Masalah:** Di `irwan-research-runtime.ts`, jika caller menyediakan `input.searchQueries`, kueri tersebut langsung didorong ke antrean pencarian tanpa normalisasi, penjangkaran (*anchoring*), atau penolakan kueri out-of-domain.
* **Solusi Terpasang:**
  1. Menambahkan fungsi gerbang `normalizeAndAnchorCallerQuery(rawQuery, topic, profile)` di `research-discovery-planner.ts`:
     - Menolak kueri kosong atau terlalu pendek (< 3 karakter).
     - Menolak kueri out-of-domain (medis, klinis, pakaian, politik, judi/slot/gacor, crypto, pornografi).
     - Membersihkan istilah bibliografis generik (pdf, journal, doi, download).
     - Menjangkarkan kueri generik yang belum berlabuh dengan menyematkan `controlled_scholarly_anchor`.
  2. Di [irwan-research-runtime.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/irwan-research-runtime.ts):
     - Menjalankan seluruh `input.searchQueries` melalui `normalizeAndAnchorCallerQuery`.
     - Mencatat audit event `CALLER_QUERY_REJECTED`, `CALLER_QUERY_ANCHORED`, atau `CALLER_QUERY_ACCEPTED`.
     - Mengeksekusi hanya kueri yang lolos kurasi (ACCEPTED / ANCHORED).
     - Jika seluruh kueri caller ditolak karena tidak relevan, runtime jatuh balik (*fallback*) secara aman ke rencana kueri terencana (`pass1QueryPlan`).

### P1: DEF-IRWAN-05 — Legitimate HTML Over-Rejection
* **Akar Masalah:** Filter scraper crawler menandai string navigasi aksesibilitas seperti `"Skip to main content"` sebagai metadata crawler secara agresif. Akibatnya, panduan teknis resmi pemerintah (seperti EPA Mold Guide 18 KB) ditolak mentah-mentah meskipun memuat 95% materi fisika bangunan dan sains kelembapan.
* **Solusi Terpasang:**
  1. Di `evaluateSourceIngestionQuality`:
     - Memeriksa apakah dokumen memiliki substansi teknis nyata: panjang teks $\ge 400$ karakter DAN terbukti memuat materi fisika bangunan (`LEGITIMATE_PHYSICS_AND_MATERIALS_PATTERNS`) atau bersumber dari domain resmi pemerintah/edukasi (`.gov`, `.edu`, `epa.gov`, `lbnl`, `nist`).
     - Jika dokumen adalah naskah teknis substantif yang sah, keberadaan header navigasi aksesibilitas dianggap insidental dan dokumen diterima (`SOURCE_ACCEPTED`).
     - Halaman crawler murni (seperti portal login OJS berbahasa Portugis tanpa sains bangunan) tetap ditolak secara deterministik sebagai `SCRAPER_METADATA`.
  2. Memperbaiki pencarian topik kondensasi agar mencakup imbuhan bahasa Indonesia (`berkondensasi`).

---

## 3. Berkas-Berkas yang Diubah & Hash SHA-256

Semua modifikasi berada dalam lingkungan lokal terkontrol dan telah diverifikasi:

| Berkas | Ukuran (Bytes) | Hash SHA-256 |
|---|---|---|
| `src/lib/editorial/source-ingestion-gate.ts` | 33,963 | `a919e9b9010db3b704b0f6dbd0666fc1fbff34c553f99712cca3d99347b7a089` |
| `src/lib/editorial/research-discovery-planner.ts` | 39,268 | `6b25c9e7440b24eeb3d3808b08271ea50d8a1a0e6012d1e00cad4c9081224e6e` |
| `src/lib/editorial/irwan-research-runtime.ts` | 132,042 | `0f560a2f0147461c12275f31fe6acb1a5c1c4da8410ee3c12f2fb5cf331ce73d` |
| `src/lib/editorial/editorial-planner.ts` | 61,048 | `d5b89c559a6d4751380b100074ddcaa5397ed7f16aab50aa9d9f626067829065` |
| `src/lib/editorial/joko-prompt-builder.ts` | 38,991 | `66898f436db3993debc2c15a1ef2918b1d4da05c4f0615a795984f18550ccbac` |
| `src/lib/editorial/claim-grounding.ts` | 52,654 | `b4ea249602030cc01b28770acaee285c34a624ef5ee1e3bd87133e5ace126c93` |
| `src/lib/editorial/assertion-reconciliation.ts` | 49,271 | `c11303323890c19c46a2e8668114c2f467a438fb52e4407438a7ec8c2a06f2d2` |
| `src/lib/article/human-quality.ts` | 189,012 | `23d0c1b0744aa0527534a1d53e4d121849fea6f6ccae6c7384cf639e72662508` |
| `scripts/test-irwan-runtime-boundary-remediation.js` | 24,936 | `335788ec2cbc43aa439397ee9dc5817005822d78e5777895d29a905db9c721ea` |
| `scripts/test-irwan-research-hardening.js` | 23,885 | `884ea601430f67c9de36daf1cef19fcab1e310602c8ca510c3cecfd9b8fe8574` |

---

## 4. Bukti Eksekusi Pengujian Runtime End-to-End

### Pengujian Utama: `scripts/test-irwan-runtime-boundary-remediation.js`
* **Hasil:** 12/12 Skenario Regresi Lolos + 4/4 Replay Historis Lolos.
* **Waktu Eksekusi:** < 2 detik.
* **Rangkuman Skenario:**
  1. `Scenario 1`: 5 klaim terverifikasi tanpa cakupan pertanyaan esensial $\to$ **BLOCK** (`RESEARCH_RETRY_REQUIRED`).
  2. `Scenario 2`: Cakupan pertanyaan esensial terpenuhi dengan $\ge 2$ sumber dan $\ge 5$ klaim $\to$ **PASS** (`READY_FOR_AUTHORING`).
  3. `Scenario 3`: Ragam editorial family (`PROBLEM_SOLVER`, `MATERIAL_COMPARISON`, `INSPIRATION_DECOR`) menggunakan kriteria kategori berbeda $\to$ **PASS**.
  4. `Scenario 4`: Klaim dengan teks kategori valid tetapi bersumber dari dokumen yang ditolak tidak dihitung $\to$ **BLOCK**.
  5. `Scenario 5`: Dua paket dengan `CLM-001` yang sama menghasilkan qualified ID unik $\to$ **PASS**.
  6. `Scenario 6`: Deklarasi klaim merujuk paket asing gagal di runtime grounding $\to$ **FAIL CLOSED** (`CROSS_PACK_IDENTITY_MISMATCH`).
  7. `Scenario 7`: Paket tunggal legacy tetap kompatibel mundur $\to$ **PASS**.
  8. `Scenario 8`: Topik kondensasi jendela memetakan ke kueri kelembapan dan titik embun $\to$ **PASS**.
  9. `Scenario 9`: Topik thermal bridge balok/dak beton memetakan ke selubung beton $\to$ **PASS**.
  10. `Scenario 10`: Kueri caller out-of-domain (spam/judi/medis) ditolak, kueri generik dijangkarkan $\to$ **PASS**.
  11. `Scenario 11`: Naskah teknis EPA dengan header aksesibilitas diterima $\to$ **PASS** (`SOURCE_ACCEPTED`).
  12. `Scenario 12`: Sumber yang ditolak menghasilkan 0 klaim downstream $\to$ **PASS**.

### Pengujian Pendukung (Zero Regressions)
* `node scripts/test-irwan-research-hardening.js` $\to$ **8/8 PASSED**
* `node scripts/test-editorial-evidence-grounding-hardening.js` $\to$ **11/11 PASSED**
* `node scripts/test-editorial-human-quality.js` $\to$ **22/22 PASSED**
* `node scripts/test-evidence-quality-gate.js` $\to$ **15/15 PASSED**
* `node scripts/test-research-discovery-capability.js` $\to$ **21/21 PASSED**
* `node scripts/test-evidence-quality-runtime-integration.js` $\to$ **10/10 PASSED**
* `node scripts/test-research-acquisition-orchestration.js` $\to$ **12/12 PASSED**
* `npx tsc --noEmit` $\to$ **Exit Code 0 (Clean TypeScript Compilation)**

---

## 5. Matriks Cakupan Pertanyaan Riset Berdasarkan Editorial Family

| Editorial Family | Kategori Pertanyaan Riset Wajib | Sifat Kategori | Alasan Editorial |
|---|---|---|---|
| **PROBLEM_SOLVER** | `PLAUSIBLE_CAUSES` (atau `ROOT_CAUSES`) | **ESENSIAL** | Pembaca butuh memahami mekanisme fisik/struktural terjadinya masalah sebelum renovasi. |
| **PROBLEM_SOLVER** | `INTERVENTION_MAPPING` (atau `SOLUTIONS`) | **ESENSIAL** | Menjamin artikel memberikan solusi teknis nyata yang sepadan dengan akar masalah. |
| **PROBLEM_SOLVER** | `DIFFERENTIAL_DIAGNOSIS` | Kontekstual | Membedakan gejala mirip (misal rembesan kapiler vs bocor pipa) jika relevan. |
| **PROBLEM_SOLVER** | `LIMITATIONS_AND_FALSE_FIXES` | Rekomendasi | Menghindari solusi semu (misal cat waterproofing interior menahan air bertekanan). |
| **MATERIAL_COMPARISON** | `MATERIAL_PROPERTIES` & `COMPARABLE_PROPERTIES` | **ESENSIAL** | Membandingkan karakteristik fisik kedua opsi secara berimbang (misal bobot, konduksi, akustik). |
| **MATERIAL_COMPARISON** | `TRADE_OFFS` & `INSTALLATION_CONSTRAINTS` | **ESENSIAL** | Menjelaskan konsekuensi pemasangan (misal kemiringan sudut vs persen kemiringan). |
| **BUILDING_GUIDE** | `PRACTICAL_PROCEDURES` & `LOGIC` | **ESENSIAL** | Urutan kerja teknis yang benar di lapangan. |
| **BUILDING_GUIDE** | `FAILURE_RISKS` & `CONSTRAINTS` | **ESENSIAL** | Menghindari kesalahan pemasangan fatal yang merusak struktur. |
| **INSPIRATION_DECOR** | `SPATIAL_FEASIBILITY` & `DESIGN_APPLICABILITY` | **ESENSIAL** | Memastikan ide penataan masuk akal dan fungsional di rumah nyata (bukan foto katalog). |
| **INSPIRATION_DECOR** | `PRACTICAL_READER_GUIDANCE` | **ESENSIAL** | Batasan perawatan menghadapi iklim tropis, debu, dan kelembapan. |

---

## 6. Sisa Kendala (*Remaining Blockers*) & Rekomendasi Pemilik

### Status Paket Historis
1. **`wave1/art2` (Kaca Laminated vs Tempered):**
   - Berstatus **`RESEARCH_RETRY_REQUIRED` (BLOCKED)**.
   - Status ini adalah **perilaku yang benar dan aman secara redaksi** karena 4 dokumen terarsip sebelumnya merupakan literatur medis, EHR, dan sejarah seni Prancis. Paket ini memerlukan penarikan riset ulang (*fresh research pass*) dengan kueri berlabuh kaca fenestration sebelum dapat ditulis oleh Joko.
2. **`wave1/art1` (Lantai Keramik Popping):**
   - Berstatus **`RESEARCH_RETRY_REQUIRED` (BLOCKED)**.
   - Status ini juga **benar dan aman secara redaksi** karena studi Clemson vinyl/PBM flooring berhasil ditolak, menyisakan 1 dokumen terverifikasi (di bawah ambang batas minimum $\ge 2$ sumber). Paket ini memerlukan 1 sumber fisik tambahan mengenai pergerakan nat/dilatasi sebelum siap ditulis.
3. **`restore-1/artA` (Kondensasi Jendela) & `restore-1/artB` (Thermal Bridge):**
   - Keduanya **`READY_FOR_AUTHORING` (PASSED)**.
   - Memiliki $\ge 4$ sumber otentik terverifikasi dari sains bangunan (LBNL, EPA, Nature, Wikipedia) dan mencakup 100% pertanyaan esensial.

### Rekomendasi GO / NO-GO Pemilik Sistem
* **Rekomendasi Arsitektur:** **GO (PASSED FOR LOCAL EDITORIAL PIPELINE)**.
* Seluruh 5 kerentanan batas runtime Irwan telah terselesaikan secara kokoh dan terverifikasi secara deterministik.
* Pembatasan keamanan produksi tetap aktif penuh:
  - `AUTO_PUBLISH = OFF`
  - `JEV_MODE = shadow`
  - Zero Production D1 Writes
  - Zero Unattended Publication
* Tahapan selanjutnya dapat melanjutkan ke penerbitan artikel draf lokal terkontrol untuk diverifikasi Chief Editor manusia.

---

*Laporan disiapkan oleh Antigravity untuk peninjauan Pemilik Sistem Redaksi RancangLoka.*  
**STOP FOR OWNER REVIEW.**
