# 🛡️ RancangLoka — Phase 2C.1 Semantic Fallback Safety Hardening Report

> **IDENTITAS LAPORAN TEKNIS & INTEGRITAS SISTEM**
> **Milestone:** `PHASE-2C1-SEMANTIC-FALLBACK-HARDENING`
> **Tanggal & Waktu:** 24 Oktober 2026, 20:05 WIB
> **Status:** **COMPLETE & VERIFIED (36/36 TESTS PASS, 20/20 GOLDEN REGRESSION PASS, 0 REGRESSION)**
> **Branch Git:** `feat/jev-lokamedia-integration`
> **HEAD Komit Basis:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`
> **Otoritas Produksi:** **ZERO (Offline Deterministic Hardening Only)**

---

## 1. Ringkasan Eksekutif & Tujuan Misi

Pada audit Fase 2C (`RANCANGLOKA_PHASE2C_CROSS_TOPIC_GROUNDING_AUDIT.md`), ditemukan 1 kasus *false positive* (`NEG-04`) di mana asersi yang keliru mengklaim bahwa **kaca tempered dibuat dengan menyatukan lembaran kaca menggunakan interlayer PVB** dinyatakan `ENTAILED` terhadap klaim bukti kaca laminasi (`restore-1/artA::CLM-018`).

Misi **Fase 2C.1** bertujuan:
1. **Mereproduksi dan mengisolasi secara forensik cacat NEG-04** pada lapisan `evaluateBilingualPropositionEntailment`, `DeterministicSemanticVerifier`, dan `validateClaimGrounding`.
2. **Memperbaiki kontrak otoritas semantik-ke-leksikal (*Semantic-to-Lexical Fallback Authority Contract*)**: Menegakkan invarian bahwa fallback leksikal berkepercayaan lebih rendah **dilarang keras membalikkan (*override*)** kontradiksi semantik eksplisit, ketidakcocokan entitas (*entity mismatch*), atau konflik sub-tipe material (*unresolved material-subtype conflict*).
3. **Membangun identitas sub-tipe material kanonikal** untuk:
   - Kaca laminasi (*laminated glass*)
   - Kaca *tempered / toughened*
   - Kaca polos / biasa (*annealed float glass*)
   - Unit kaca insulasi ganda (*Insulating Glass Units / IGU*)
   - Serta mendukung rakitan komposit sah seperti *tempered laminated glass* bila didukung secara eksplisit oleh sumber.
4. **Menerapkan penjaga kontradiksi analogi yang lebih luas (*Broader Contradiction Guards*)**:
   - Kusen aluminium vs balok/dak beton struktural
   - Genteng beton vs atap metal seng/spandek
   - Lantai keramik vs lantai vinil/SPC lentur
   - Insulasi termal vs membran *waterproofing* kedap air
   - Kondensasi embun permukaan vs penetrasi kebocoran air hujan
5. **Memverifikasi zero-regression** terhadap:
   - 8 kasus positif Fase 2C
   - 12 kasus negatif Fase 2C (dengan NEG-04 kini tertolak)
   - 20 kasus suite regresi emas Fase 2B
   - Replay uji coba riil 15-klaim Luna (`restore-1/artB`)
   - Typecheck penuh TypeScript (`npx tsc --noEmit`)

---

## 2. Bukti Reproduksi Forensik Kasus NEG-04 (Task 1)

### Parameter Uji Reproduksi:
- **Paket Bukti:** `scripts/content-bootstrap/restore-1/artA/evidence-pack.json`
- **Klaim Target:** `CLM-018`
  - *Statement:* `"Laminated glass holds glass together when shattered via PVB or EVA interlayer"`
- **Asersi Distorsi (Fixture):**
  - *Text:* `"[FIXTURE] Kaca tempered dibuat dengan menyatukan lembaran kaca menggunakan interlayer PVB yang menjaga pecahan tetap melekat."`

### Jejak Eksekusi Awal (Baseline Cacat Fase 2C):
```
[1] evaluateBilingualPropositionEntailment:
    - Input Assertion: "Kaca tempered dibuat dengan menyatukan lembaran kaca..."
    - Input Statement: "Laminated glass holds glass together..."
    - Matched Concepts: ['CONCEPT_MATERIAL_GLASS'] (keduanya monolitik "kaca")
    - Polaritas: Cocok (tidak ada kata ingkar)
    - Angka: Tidak ada angka yang bertentangan
    - Material Generic: Keduanya memiliki kaca
    - Result: UNCERTAIN
    
[2] DeterministicSemanticVerifier.verify() (Titik Mutasi Cacat):
    - Fallback leksikal dieksekusi karena propEval.result === 'UNCERTAIN'
    - Token bersama (sharedTokens): ['kaca', 'kaca', 'interlayer', 'pvb'] (length = 4 >= 2)
    - Overlap Ratio: 4 / 13 = 30.7% (>= 25%)
    - Promosi: UNCERTAIN -> ENTAILED! ❌ (FALSE POSITIVE TERJADI DI SINI)
    
[3] validateClaimGrounding Runtime:
    - Status: DECLARED_GROUNDED
    - isValid: true
    - Kesalahan fatal: Asersi fakta keliru tentang kaca tempered lolos ke artikel terbit.
```

**Titik Terjadinya Cacat:**
Cacat terjadi di baris 436 `claim-grounding.ts`, di mana aturan leksikal `if (overlapRatio >= 0.25 || sharedTokens.length >= 2)` secara membabi buta mempromosikan status `UNCERTAIN` menjadi `ENTAILED` hanya karena kata *kaca*, *interlayer*, dan *pvb* cocok, tanpa memeriksa apakah ada konflik subjek sub-tipe material teknis.

---

## 3. Perbaikan Arsitektur & Kontrak Otoritas Fallback (Task 2 & 3)

### Invarian Otoritas Fallback yang Ditegakkan:
> *"Fallback leksikal berkepercayaan lebih rendah dilarang keras menimpa kontradiksi semantik eksplisit, ketidakcocokan entitas, atau konflik sub-tipe material yang belum terselesaikan."*

### Hierarki Vonis Tiga Tingkat:
1. **`ENTAILED`:** Hubungan proposisi terbukti secara semantik, atau parafrasa bilingual sah yang didukung oleh klaim sumber tanpa distorsi subjek/predikat.
2. **`NOT_ENTAILED`:** Terdapat kontradiksi polaritas, pertukaran sub-tipe material, ketidakcocokan sistem, angka yang bertentangan, atau manipulasi fakta.
3. **`UNCERTAIN`:** Tidak cukup bukti semantik untuk membuktikan klaim; **gagal-tutup (*fail-closed*)** dan dilarang dipromosikan ke `ENTAILED` hanya karena kesamaan token parsial atau subjek tunggal yang ambigu.

### Detail Perubahan Kode Otoritatif:

#### A. Pada `src/lib/editorial/claim-grounding.ts`:
```typescript
// Invariant Phase 2C.1: Lower-confidence lexical fallback must NEVER override
// an explicit semantic contradiction, entity mismatch, or unresolved material-subtype conflict.
if (propEval.hasUnresolvedConflict) {
  return {
    assertion_id: (input as any).assertion_id,
    result: 'UNCERTAIN',
    confidence: 'HIGH',
    reason: `Lexical fallback prohibited due to unresolved semantic conflict: ${propEval.unresolvedConflictReason || propEval.reason}`
  };
}

// Phase 2C.1 Hardening: If proposition evaluation was UNCERTAIN with only a single matched concept,
// do not promote solely based on 2 weak overlapping tokens. Require stronger lexical support.
const overlapRatio = sharedTokens.length / Math.max(1, assertTokens.length);
const matchedCount = propEval.matchedConcepts ? propEval.matchedConcepts.length : 0;

if (matchedCount === 1 && sharedTokens.length < 3 && overlapRatio < 0.40) {
  return {
    assertion_id: (input as any).assertion_id,
    result: 'UNCERTAIN',
    confidence: 'LOW',
    reason: `Single concept match with insufficient lexical overlap to establish entailment (${sharedTokens.join(', ')})`
  };
}

if ((overlapRatio >= 0.25 && sharedTokens.length >= 2) || sharedTokens.length >= 4) {
  return {
    assertion_id: (input as any).assertion_id,
    result: 'ENTAILED',
    confidence: (overlapRatio >= 0.5 || sharedTokens.length >= 3) ? 'HIGH' : 'MEDIUM',
    supporting_claim_ids: input.claimIds,
    reason: `Proposition concepts verified with aligned structural overlap (${sharedTokens.join(', ')})`
  };
}
```

#### B. Pada `src/lib/editorial/bilingual-normalizer.ts`:
1. **Diferensiasi Sub-tipe Kaca:**
   - `GLASS_LAMINATED`: Pola Bahasa Indonesia `kaca laminasi|laminat|kaca berlapis`, Bahasa Inggris `laminated glass|glazing`.
   - `GLASS_TEMPERED`: Pola Bahasa Indonesia `kaca tempered|temper`, Bahasa Inggris `tempered glass|toughened glass`.
   - `GLASS_ANNEALED`: Pola Bahasa Indonesia `kaca annealed|kaca polos|kaca biasa|float glass`, Bahasa Inggris `annealed glass|float glass`.
   - `GLASS_INSULATING`: Pola Bahasa Indonesia `kaca ganda|IGU`, Bahasa Inggris `insulating glass|double glazing`.
2. **Properti Spesifik Sub-tipe:**
   - `PVB_INTERLAYER`: Lapisan *interlayer* PVB/EVA.
   - `FRAGMENT_RETENTION`: Karakteristik menahan pecahan tetap melekat (*holds glass together*).
   - `DICED_FRAGMENTATION`: Pecah menjadi butiran tumpul kecil tanpa serpihan tajam.
   - `HEAT_TREATMENT`: Proses perlakuan panas (*thermal tempering*).
3. **Logika Perakitan Komposit (*Composite Assembly*):**
   - Mendukung kaca komposit seperti *tempered laminated glass* (*kaca tempered laminasi*) saat kedua properti hadir secara sah.
4. **Aturan Penolakan Khusus Kaca:**
   - *Tempered Glass* murni yang diatribusikan memiliki interlayer PVB langsung ditolak deterministik (`PROPERTY_MISMATCH`).
   - *Laminated Glass* murni yang diatribusikan pecah menjadi butiran tumpul langsung ditolak deterministik (`PROPERTY_MISMATCH`).
   - *Annealed Glass* yang dipertukarkan dengan *Tempered* atau *Laminated* langsung ditolak (`MATERIAL_SUBTYPE_MISMATCH`).

---

## 4. Penjaga Kontradiksi Analog Luas (Task 4)

Untuk mencegah terulangnya cacat serupa di domain arsitektur lain, ditambahkan penjaga analog:
1. **Kusen Aluminium vs Balok/Dak Beton (`ASSEMBLY_MISMATCH`):**
   Mencegah klaim pemasangan pemutus termal *thermal break* pada balok beton struktural menggunakan bukti kusen aluminium.
2. **Genteng Beton vs Atap Metal Spandek/Seng (`MATERIAL_MISMATCH`):**
   Mencegah substitusi massa termal dan struktur kaso antara genteng beton berat dan atap lembaran metal ringan.
3. **Lantai Keramik vs Lantai Vinil/SPC Lentur (`MATERIAL_MISMATCH`):**
   Mencegah pertukaran sifat nat kaku adukan semen keramik dengan lantai vinil fleksibel tanpa nat semen.
4. **Insulasi Termal vs Membran Waterproofing (`SYSTEM_MISMATCH`):**
   Mencegah asersi keliru yang mengklaim insulasi termal (seperti glasswool) dapat berfungsi sebagai penahan rembesan air hujan dak beton.
5. **Kondensasi Embun Permukaan vs Kebocoran Air Hujan (`PHENOMENON_MISMATCH`):**
   Mencegah asersi keliru yang mengklaim bahwa fenomena kontak udara dingin di bawah titik embun adalah peristiwa kebocoran air hujan (*rainwater leakage*). Namun tetap mempertahankan klaim diferensial sah yang membahas keduanya secara bersamaan (misal `AST-034`).

---

## 5. Matriks Hasil Pengujian Lengkap (Task 5)

Semua pengujian dijalankan dan divalidasi pada runtime lokal `Node.js v24.16.0`:

### A. Suite Khusus Pengerasan Semantik Fase 2C.1 (`scripts/test-phase2c1-semantic-fallback.js`):
```
=== RESULTS: 36 passed, 0 failed out of 36 tests ===
```
- **Seksi 1: Reproduksi & Perbaikan Kasus NEG-04 (3/3 PASS):**
  - `evaluateBilingualPropositionEntailment` mengembalikan `NOT_ENTAILED` [PASS]
  - `DeterministicSemanticVerifier.verify()` mengembalikan `NOT_ENTAILED` [PASS]
  - `validateClaimGrounding` menolak asersi dan menetapkan `GROUNDING_REVIEW_REQUIRED` [PASS]
- **Seksi 2: Identitas & Properti Sub-tipe Material (5/5 PASS):**
  - SUBTYPE-1 (Kaca Laminasi): `ENTAILED` [PASS]
  - SUBTYPE-2 (Kaca Tempered): `ENTAILED` [PASS]
  - SUBTYPE-3 (Kaca Annealed vs Tempered): `NOT_ENTAILED` [PASS]
  - SUBTYPE-4 (Kaca Ganda IGU): `ENTAILED` [PASS]
  - SUBTYPE-5 (Komposit Tempered Laminasi Sah): `ENTAILED` [PASS]
- **Seksi 3: Penjaga Kontradiksi Analog Luas / Task 4 (5/5 PASS):**
  - TASK4-1 (Kusen Aluminium vs Balok Beton): `NOT_ENTAILED` [PASS]
  - TASK4-2 (Genteng Beton vs Atap Metal): `NOT_ENTAILED` [PASS]
  - TASK4-3 (Lantai Keramik vs Vinil SPC): `NOT_ENTAILED` [PASS]
  - TASK4-4 (Insulasi Termal vs Waterproofing): `NOT_ENTAILED` [PASS]
  - TASK4-5 (Kondensasi Permukaan vs Kebocoran Hujan): `NOT_ENTAILED` [PASS]
- **Seksi 4: Matriks Positif (8) & Negatif (12) Fase 2C (20/20 PASS):**
  - POS-01 s/d POS-08: Seluruh 8 kasus positif sah bernilai `ENTAILED` [PASS]
  - NEG-01 s/d NEG-12: Seluruh 12 kasus kontrol negatif bernilai `NOT_ENTAILED` [PASS]
  - **Kasus NEG-04 (False Positive Fase 2C) kini 100% TERELIMINASI (TN - True Negative)**
- **Seksi 5: Pemeriksaan Zero Regression CLM-045 & CLM-021 (2/2 PASS):**
  - CLM-045 (*Thermal break polyamide barrier*): Tetap `ENTAILED` [PASS]
  - CLM-021 (*Dew point tropical condensation*): Tetap `ENTAILED` [PASS]

---

### B. Suite Regresi Emas Fase 2B (`scripts/test-phase2b-cross-lingual-grounding.js`):
```
================================================================
📊 TEST RESULTS: Total=20, Passed=20, Failed=0
================================================================
```
- GOLDEN-ACTUAL-CLM-045: `ENTAILED` [PASS]
- GOLDEN-ACTUAL-CLM-021: `ENTAILED` [PASS]
- GOLDEN-ACTUAL-AST-034 (*Editorial Inference Diagnostic Framing*): `ENTAILED` [PASS]
- Kontrol Negatif Polaritas, Angka, Material, Perakitan, Kondisi, Homograf, dan Ekuivalensi Palsu: Seluruhnya `NOT_ENTAILED` [PASS]
- Rekonsiliasi Asersi AST-034 dan AST-047: 100% konsisten [PASS]

---

### C. Replay Uji Coba Riil 15-Klaim Luna (`restore-1/artB`):
```
================================================================
📊 REPLAY COMPARISON SUMMARY:
  - Valid Claims Count: 15/15 (100% preserved)
  - Unresolved Assertions: 0 unresolved
  - AST-034: EDITORIAL_INFERENCE (Preserved)
  - AST-047: NON_CLAIM_PROSE (Preserved)
  - Replay Verdict: REVIEW_REQUIRED (Preserved, Invariant auto-publish=OFF)
================================================================
```

---

### D. TypeScript Typecheck:
```bash
npx tsc --noEmit
# Exit code: 0 (Zero errors)
```

---

## 6. Perbandingan Sebelum dan Sesudah (Before vs After)

| Aspek Pengujian / Kasus | Vonis Sebelum (Fase 2C) | Vonis Sesudah (Fase 2C.1) | Status Perbaikan | Mekanisme Penegakan |
|---|:---:|:---:|:---:|---|
| **NEG-04 (Kaca Tempered + PVB vs Laminated Claim)** | `ENTAILED` ❌ *(FP)* | **`NOT_ENTAILED`** ✅ *(TN)* | **TERELIMINASI** | Deteksi `MATERIAL_SUBTYPE_MISMATCH` & Larangan Fallback Leksikal |
| **SUBTYPE-5 (Kaca Tempered Laminasi Komposit)** | `NOT_ENTAILED` ❌ | **`ENTAILED`** ✅ | **DIPERBAIKI** | Pengenalan rakitan komposit sah multi-lapisan |
| **TASK4-1 (Aluminium Frame vs Balok Beton)** | `ENTAILED` ❌ | **`NOT_ENTAILED`** ✅ | **DILINDUNGI** | `ASSEMBLY_MISMATCH` Guard |
| **TASK4-2 (Genteng Beton vs Atap Metal)** | `ENTAILED` ❌ | **`NOT_ENTAILED`** ✅ | **DILINDUNGI** | `MATERIAL_MISMATCH` Sub-tipe Atap |
| **TASK4-3 (Lantai Keramik vs Vinil SPC)** | `ENTAILED` ❌ | **`NOT_ENTAILED`** ✅ | **DILINDUNGI** | `MATERIAL_MISMATCH` Sub-tipe Lantai |
| **TASK4-4 (Insulasi Termal vs Waterproofing)** | `ENTAILED` ❌ | **`NOT_ENTAILED`** ✅ | **DILINDUNGI** | `SYSTEM_MISMATCH` Guard |
| **TASK4-5 (Kondensasi Embun vs Kebocoran Hujan)** | `ENTAILED` ❌ | **`NOT_ENTAILED`** ✅ | **DILINDUNGI** | `PHENOMENON_MISMATCH` Guard |
| **CLM-045 & CLM-021 (Klaim Baku Fase 2B)** | `ENTAILED` ✅ | **`ENTAILED`** ✅ | **ZERO REGRESSION** | Invarian parafrasa semantik sah dipertahankan |
| **AST-034 (Framing Masalah Diagnostik)** | `ENTAILED` ✅ | **`ENTAILED`** ✅ | **ZERO REGRESSION** | Integrasi diferensial multi-masalah dipertahankan |

---

## 7. Kesenjangan Domain yang Masih Ada (Remaining Domain Gaps)

Meskipun cacat utama Fase 2C telah diselesaikan secara tuntas dan deterministik:
1. **Diferensiasi Material Kayu & Logam Ringan:**
   - Belum ada pembedaan mendalam antara *kayu solid (meranti/jati)* vs *engineered wood (MDF/HDF/plywood)*.
   - Belum ada pembedaan antara *baja ringan (galvalum/zincalume truss)* vs *baja profil berat (I-beam/H-beam)* bila klaim membahas struktur atap.
2. **Karakteristik Perekat & Mortar:**
   - Belum ada pembedaan spesifik antara *semen konvensional tebal* vs *thin-bed tile adhesive* pada dinding kamar mandi.
3. **Sifat Batas Fallback Leksikal:**
   - Fallback leksikal saat ini telah dilindungi oleh `hasUnresolvedConflict` dan pengetatan *single-concept threshold* (<40% & <3 shared tokens $\to$ `UNCERTAIN`). Namun, jika suatu teks di masa depan memuat terminologi yang belum memiliki padanan dalam `CANONICAL_CONCEPTS`, sistem akan bergantung pada fallback tersebut atau gagal-tutup sebagai `UNCERTAIN`.

---

## 8. Rekomendasi Keputusan (GO / NO-GO)

Berdasarkan pembuktian empiris, eliminasi tuntas kasus NEG-04, dan zero-regression pada seluruh suite uji:

| Jalur Alur Kerja | Rekomendasi | Status | Alasan & Syarat Batasan |
|---|:---:|:---:|---|
| **Authoring Trial: `restore-1/artA` (Kondensasi Jendela Tropis)** | **GO** | **`RECOMMENDED_FOR_ONE_CONTROLLED_TRIAL`** | 100% bug semantik NEG-04 tereliminasi. Verifier kini deterministik menolak pertukaran kaca tempered vs laminated dan menolak pemalsuan kebocoran hujan. Siap untuk 1x uji coba penulisan terkontrol (*controlled Luna authoring trial*). |
| **Authoring Trial: `restore-1/artB` (Thermal Bridge Aluminium)** | **GO** | **`BASELINE_VERIFIED`** | 15/15 klaim lolos, 0 unresolved spans, baseline Fase 2B stabil dan terbukti bebas regresi. |
| **Authoring Trial: `wave1/art2` (Kaca Laminated vs Tempered)** | **NO-GO** | **`STRICTLY_BLOCKED`** | Status paket adalah `RESEARCH_RETRY_REQUIRED`. Sumber masih terkontaminasi makalah medis CrossRef. Riset ulang Irwan wajib dilakukan terlebih dahulu. |
| **Authoring Trial: `wave1/art1` (Keramik Popping)** | **NO-GO** | **`STRICTLY_BLOCKED`** | Status paket adalah `RESEARCH_RETRY_REQUIRED`. Jumlah sumber tidak memadai (< 2 sumber). |

---

## 9. Penegakan Batasan Keselamatan Produksi

Sesuai instruksi ketat misi:
- ❌ **Tidak ada pemanggilan LLM eksternal** atau SumoPod API.
- ❌ **Tidak ada riset berbayar.**
- ❌ **Tidak ada pembuatan artikel baru.**
- ❌ **Tidak ada mutasi paket bukti historis atau trial sebelumnya.**
- ❌ **Tidak ada penulisan ke database D1 produksi.**
- ❌ **Tidak ada aktivasi scheduler atau publikasi artikel.**
- ❌ **Tidak ada modifikasi pada Artikel 4 atau Artikel 9992.**
- ❌ **Tidak ada Git commit, push, reset, restore, clean, atau stash.**
- 🛑 **STOP FOR OWNER REVIEW.**
