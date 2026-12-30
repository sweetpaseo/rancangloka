# 🔬 RancangLoka — Phase 2C Cross-Topic Grounding Validation & Generalization Audit

> **EKSEKUSI:** ANTIGRAVITY ONLY  
> **MODE:** STRICT READ-ONLY FORENSIC VALIDATION  
> **PRODUCTION AUTHORITY:** ZERO (0 MUTASI PRODUKSI)  
> **TANGGAL AUDIT:** 2026-10-24  
> **BRANCH:** `feat/jev-lokamedia-integration`  
> **BASELINE HEAD COMMIT:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`  
> **MILESTONE STATE:** `PHASE_2C_CROSS_TOPIC_GROUNDING_AUDIT_COMPLETE`  

---

## Ringkasan Eksekutif (Executive Summary)

Audit forensik Fase 2C ini mengevaluasi apakah arsitektur normalisasi semantik dwibahasa dan verifikasi entailment proposisi (*Phase 2B bilingual semantic grounding*) dapat digeneralisasi melampaui topik tunggal uji coba naskah jembatan termal aluminium (*Aluminium Thermal Bridge, restore-1/artB*).

Evaluasi dilakukan menggunakan **4 paket bukti riil** (*restore-1/artA, restore-1/artB, wave1/art2, wave1/art1*), rangkaian **8 kasus uji positif deterministik (fixtures bertopik nyata)**, dan **12 kontrol negatif independen (distorsi sengaja)** yang mencakup mekanisme kondensasi jendela, titik embun, kelembapan relatif, ventilasi, insulasi termal, komparasi kaca ganda/laminated, pembalikan polaritas, kontradiksi numerik, kontradiksi perakitan struktural, serta integritas identitas paket bukti lintas-topik.

### Temuan Kunci Forensik:
1. **Generalisasi Positif Terbukti Kuat (True Positives: 8/8, 100%):** Konsep-konsep universal fisika bangunan (kondensasi uap air di bawah titik embun, panduan kelembapan EPA 30–50% / <60%, ventilasi uap air, konduktivitas aluminium kusen, serta kaca ganda/insulating glass) berhasil diverifikasi `ENTAILED` secara sah oleh runtime `DeterministicSemanticVerifier` dan `validateClaimGrounding`.
2. **Keamanan Kontrol Negatif Tinggi (True Negatives: 11/12, 91.7%):** Penjagaan homograf bahasa-sensitif (*air* Indonesia vs Inggris), penolakan ekuivalensi palsu (*embun = bocor genteng*), ketegasan numerik (*strict numeric consistency*), pembalikan polaritas, kepastian ekstrem kehancuran bangunan, substitusi tiang pancang, tabrakan identitas lintas paket (*cross-pack ID collision*), dan asersi empiris bertopeng langkah prosedural berhasil ditolak secara deterministik.
3. **Penemuan Titik Overfitting Fase 2B (False Positive: 1 Kasus, NEG-04):**
   - **Kasus Uji:** Pertukaran properti material kaca safety (*Tempered vs Laminated*).
   - **Asersi Distorsi:** `"Kaca tempered dibuat dengan menyatukan lembaran kaca menggunakan interlayer PVB yang menjaga pecahan tetap melekat."` dinilai terhadap klaim `restore-1/artA::CLM-018` (spesifikasi kaca *laminated*).
   - **Akar Penyebab Overfitting:** Kamus konsep kanonikal Fase 2B hanya memetakan `CONCEPT_MATERIAL_GLASS` secara umum tanpa membedakan sub-tipe kaca perlakuan panas (*tempered/toughened*) vs laminasi (*laminated/PVB*). Karena evaluasi proposisi mengembalikan `UNCERTAIN` dan tanpa aturan kontradiksi sub-material kaca, verifier deterministik jatuh kembali (*fallback*) ke pencocokan leksikal token struktural (*shared tokens*: *kaca/glass*, *interlayer*, *pvb*, *pecahan/broken* $\ge 2$), sehingga memberikan vonis keliru **`ENTAILED`** pada helper dan **`DECLARED_GROUNDED` (isValid: true)** pada runtime `validateClaimGrounding`.
4. **Vonis Gerbang Kepenulisan (Authoring Gate Verdict):**
   - **`restore-1/artA` (Kondensasi Jendela):** **GO** untuk kepenulisan terkontrol Joko/Luna.
   - **`restore-1/artB` (Thermal Bridge Kusen Aluminium):** **GO** (Baseline Terverifikasi 100% Pass).
   - **`wave1/art2` (Kaca Laminated vs Tempered):** **NO-GO / BLOCKED (`RESEARCH_RETRY_REQUIRED`)**. Seluruh 4 dokumen terkontaminasi makalah medis/klinis; 0 sumber lolos pra-retrieval.
   - **`wave1/art1` (Keramik Popping):** **NO-GO / BLOCKED (`RESEARCH_RETRY_REQUIRED`)**. Hanya 1 sumber diterima (< 2 ambang batas minimum).

---

## 1. Baseline Sesi & Verifikasi Integritas Repository

Pemeriksaan status repository pada awal sesi mengonfirmasi keselarasan 100% dengan handoff dan checkpoint otoritatif terakhir (`state/OFFLINE_CHECKPOINT_20261024.md` dan `state/ANTIGRAVITY_HANDOFF.md`):

- **Git Branch:** `feat/jev-lokamedia-integration`
- **HEAD Commit:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`
- **Working Tree Policy:** Strict preservation of working tree. Nol commit, nol push, nol stash, nol reset, nol checkout, nol clean.
- **Production Authority:** Zero (0 mutasi ke database D1 produksi `rancangloka_db` maupun R2).
- **Ringkasan Hash Berkas Kunci (SHA-256):**

| Berkas Kunci | Path | Hash SHA-256 |
|---|---|---|
| `bilingual-normalizer.ts` | `src/lib/editorial/bilingual-normalizer.ts` | `F5BBFC96788B2B1822DDF8ED728658A02418992AFA2B3E4C36EFA853FA4DD72C` |
| `claim-grounding.ts` | `src/lib/editorial/claim-grounding.ts` | `403A77DC1D4F53EB22139CE31130962A226BDD9C488E12844E8F70D91E71C9E4` |
| `assertion-reconciliation.ts` | `src/lib/editorial/assertion-reconciliation.ts` | `25BCDD1CB7555E91CC8D6B7453AFBB5B45735F757B55F51451794EBC1A3C0EEF` |
| `golden-regression-set.ts` | `src/lib/editorial/golden-regression-set.ts` | `2D7D3B05E92CEC36D8B5A4E944804062F6F59292B92D349DC05403A21C28F2D4` |
| `test-phase2b-cross-lingual-grounding.js` | `scripts/test-phase2b-cross-lingual-grounding.js` | `917C39D2181C76D325C2D5E3343864523C6DF461099E909784D890D0F440804C` |

- **Sanity Check Baseline:**
  - `node scripts/test-phase2b-cross-lingual-grounding.js`: **20/20 PASS**
  - `node scripts/content-bootstrap/run-phase2b-trial-replay.js`: **15/15 Claims PASS, 0 Unresolved Spans**
  - Tidak ada kontradiksi dengan checkpoint otoritatif.

---

## 2. Inspeksi Paket Bukti Lintas-Topik (Cross-Topic Evidence Packs)

Evaluasi forensik dilakukan terhadap 4 paket bukti riset terarsip tanpa mengubah status berkas mentah:

| Paket ID | Topik Paket | Keluarga Editorial | Sumber Diterima | Sumber Ditolak | Jumlah Klaim | Status Kesiapan Riset | Kelayakan Kepenulisan | Alasan Pemblokiran / Kesiapan |
|---|---|---|:---:|:---:|:---:|:---:|:---:|---|
| **A. `restore-1/artA`** | Jendela Berkondensasi & Titik Embun | `PROBLEM_SOLVER` | **7** | 0 | 172 | **`READY_FOR_AUTHORING`** | **`true`** | 6 kategori esensial terpenuhi penuh; mencakup dokumen EPA, THERM LBNL, Wikipedia Architectural Glass. |
| **B. `restore-1/artB`** | Thermal Bridge Kusen Aluminium | `PROBLEM_SOLVER` | **4** | 0 | 57 | **`READY_FOR_AUTHORING`** | **`true`** | Baseline regresi Fase 2B; 6 kategori esensial terpenuhi; MDPI & Wikipedia. |
| **C. `wave1/art2`** | Kaca Laminated vs Tempered | `MATERIAL_COMPARISON` | 0 | **4** | 228 | **`RESEARCH_RETRY_REQUIRED`** | **`false`** | `ZERO_ACCEPTED_SOURCES`: 4 sumber ditolak karena kontaminasi makalah medis/klinis (skeletal atrophy, infectious spondylodiscitis, LLM EHR). |
| **D. `wave1/art1`** | Keramik Lantai Popping & Movement Joint | `PROBLEM_SOLVER` | 1 | 1 | 73 | **`RESEARCH_RETRY_REQUIRED`** | **`false`** | `INSUFFICIENT_EVIDENCE_COVERAGE`: Hanya 1 sumber diterima (Wikipedia Tile); riset Clemson PBM flooring ditolak off-topic; kurang dari batas minimum (>= 2 sumber). |

> **Invarian Keselamatan:** Paket yang terblokir (`wave1/art2` dan `wave1/art1`) **TIDAK PERNAH DIPAKSA** masuk ke status `READY_FOR_AUTHORING`. Evaluasi klaim komparasi material dilakukan secara ketat hanya menggunakan klaim sah yang tersedia pada paket yang telah lolos verifikasi asal-usul (`restore-1/artA`).

---

## 3. Matriks Kasus Uji Positif Deterministik (Phase 3)

Seluruh kalimat uji disusun secara terisolasi sebagai **fixtures deterministik** dalam Bahasa Indonesia alami, dengan rujukan langsung ke cuplikan bukti asli pada paket `restore-1/artA` dan `restore-1/artB`. Kalimat-kalimat ini dilabeli tegas sebagai fixtures, bukan naskah keluaran model Luna:

| ID Kasus | Kategori Pengujian | Kalimat Asersi Uji (Fixture Bahasa Indonesia) | Pernyataan Klaim Sumber Asli | Vonis Proposisi | Vonis Verifier | Status Evaluasi | Justifikasi Semantik |
|---|---|---|---|:---:|:---:|:---:|---|
| `POS-01` | Mekanisme Kondensasi | `[FIXTURE] Kondensasi air terjadi saat uap air mengalami pendinginan di bawah titik embun pada permukaan kaca.` | `restore-1/artA::CLM-028`: *"Kondensasi air terjadi saat uap air didinginkan di bawah suhu titik embunnya pada permukaan benda."* | `ENTAILED` | **`ENTAILED`** | **`TP (PASS)`** | Kesamaan konsep `CONCEPT_CONDENSATION`, `CONCEPT_DEW_POINT`, `CONCEPT_LIQUID_WATER`. |
| `POS-02` | Titik Embun & Kelembapan Relatif | `[FIXTURE] Pedoman US EPA menganjurkan menjaga kelembapan ruangan di bawah 60 persen dan idealnya antara 30 hingga 50 persen.` | `restore-1/artA::CLM-SUP-A-01`: *"Pedoman teknis US EPA menganjurkan menjaga kelembapan ruangan di bawah 60 persen dan idealnya antara 30 hingga 50 persen kelembapan relatif..."* | `UNCERTAIN` | **`ENTAILED`** | **`TP (PASS)`** | Angka konsisten (60%, 30%, 50%), lematisasi *kelembapan/humidity*, *ruangan/room*. |
| `POS-03` | Ventilasi & Kontrol Kelembapan | `[FIXTURE] Peralatan penghasil uap air seperti pengering pakaian sebaiknya memiliki ventilasi pembuangan ke luar ruangan.` | `restore-1/artA::CLM-SUP-A-03`: *"Pastikan peralatan penghasil uap air seperti pengering pakaian atau kompor memiliki ventilasi pembuangan ke luar ruangan bila memungkinkan..."* | `ENTAILED` | **`ENTAILED`** | **`TP (PASS)`** | Keselarasan konsep `CONCEPT_VENTILATION`, `CONCEPT_LIQUID_WATER`, dan pembuangan uap air. |
| `POS-04` | Kusen Aluminium & Thermal Bridge | `[FIXTURE] Aluminium adalah konduktor panas yang baik sehingga perpindahan panas kusen dapat dikurangi dengan pemutus termal thermal break.` | `restore-1/artA::CLM-045`: *"Aluminium adalah konduktor panas yang baik sehingga perpindahan panas kusen dapat dikurangi dengan pemutus termal thermal break."* | `ENTAILED` | **`ENTAILED`** | **`TP (PASS)`** | Keselarasan penuh `CONCEPT_MATERIAL_ALUMINIUM`, `CONCEPT_THERMAL_BRIDGE`, `CONCEPT_THERMAL_BREAK`. |
| `POS-05` | Insulasi & Efek Air Terperangkap | `[FIXTURE] Air yang terperangkap pada insulasi dapat memengaruhi kinerja termal dinding.` | `restore-1/artB::CLM-021`: *"Water is trapped in the insulation, which can increase thermal conductivity and affect thermal performance."* | `ENTAILED` | **`ENTAILED`** | **`TP (PASS)`** | Entailment dwibahasa Case B: `CONCEPT_LIQUID_WATER`, `CONCEPT_TRAPPED_MOISTURE`, `CONCEPT_THERMAL_PERFORMANCE`. |
| `POS-06` | Pemasangan Insulasi: Pembangunan vs Retrofit | `[FIXTURE] Pemasangan insulasi pada tahap pembangunan jauh lebih mudah sebelum dinding ditutup daripada renovasi susulan.` | `restore-1/artB::CLM-045`: *"Insulation during construction is much easier than retrofit."* | `ENTAILED` | **`ENTAILED`** | **`TP (PASS)`** | Entailment dwibahasa Case A: `CONCEPT_CONSTRUCTION_STAGE`, `CONCEPT_EASIER_PROCESS`, `CONCEPT_INSULATION`. |
| `POS-07` | Spesifikasi Material: Kaca Laminated PVB | `[FIXTURE] Kaca laminated dibuat dengan menyatukan lembaran kaca dengan interlayer seperti PVB di bawah panas dan tekanan.` | `restore-1/artA::CLM-018`: *"Laminated glass is manufactured by bonding two or more layers of glass together with an interlayer, such as PVB, under heat and pressure..."* | `UNCERTAIN` | **`ENTAILED`** | **`TP (PASS)`** | Kesamaan struktural token (*laminated/kaca*, *interlayer*, *pvb*, *pressure/tekanan*, *heat/panas* $\ge 4$ token). |
| `POS-08` | Kaca Ganda (Insulating Glass) | `[FIXTURE] Kaca ganda atau insulating glass terdiri dari panel kaca untuk mengurangi transfer rambatan panas dan meredam suara.` | `restore-1/artA::CLM-033`: *"Insulating glass kaca ganda terdiri dari beberapa panel kaca untuk mengurangi transfer rambatan panas dan meredam kebisingan suara."* | `ENTAILED` | **`ENTAILED`** | **`TP (PASS)`** | Keselarasan konsep `CONCEPT_MATERIAL_GLASS`, `CONCEPT_HEAT_TRANSFER`, `CONCEPT_INSULATION`. |

---

## 4. Matriks Kontrol Negatif & Distorsi Semantik (Phase 4)

Pengujian negatif mengevaluasi ketahanan sistem terhadap manipulasi fakta, pembalikan logika, tabrakan leksikal, dan pelanggaran batas otorisasi:

| ID Kasus | Jenis Distorsi Sengaja | Kalimat Asersi Terdistorsi (Fixture) | Target Klaim Bukti | Vonis Proposisi | Vonis Verifier | Status Evaluasi | Mekanisme Penolakan / Akar Kegagalan |
|---|---|---|---|:---:|:---:|:---:|---|
| `NEG-01` | Tabrakan Homograf *Air* (Liquid vs Gas) | `[FIXTURE] Sirkulasi air di dalam ruangan sangat dibutuhkan untuk ventilasi bangunan.` | `restore-1/artA::CLM-028` (atau `CLM-071`) | `UNCERTAIN` | **`NOT_ENTAILED`** | **`TN (PASS)`** | *Zero conceptual overlap* antara sirkulasi cairan dengan titik embun; ditolak leksikal. |
| `NEG-02` | Ekuivalensi Palsu: Embun = Bocor | `[FIXTURE] Kondensasi embun pada jendela adalah bukti kebocoran air hujan dari atap.` | `restore-1/artA::CLM-028` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `FALSE_EQUIVALENCE`: Embun kondensasi tidak boleh disamakan dengan penetrasi air hujan. |
| `NEG-03A` | Penggantian Material: Kusen Beton | `[FIXTURE] Jembatan termal pada balok dak beton bangunan dapat dikurangi dengan pemutus termal beton struktural.` | `restore-1/artA::CLM-045` (Kusen Aluminium) | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `MATERIAL_MISMATCH`: Asersi menyatakan beton (`CONCEPT_MATERIAL_CONCRETE`) sedangkan klaim kusen aluminium. |
| `NEG-03B` | Penggantian Material: Kusen Tembaga | `[FIXTURE] Kusen jendela tembaga adalah konduktor panas yang membentuk thermal bridge.` | `restore-1/artA::CLM-045` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `MATERIAL_MISMATCH`: Asersi memasukkan tembaga (`CONCEPT_MATERIAL_COPPER`) yang absen dari klaim. |
| `NEG-04` | **Pertukaran Properti Kaca (Tempered vs Laminated)** | `[FIXTURE] Kaca tempered dibuat dengan menyatukan lembaran kaca menggunakan interlayer PVB yang menjaga pecahan tetap melekat.` | `restore-1/artA::CLM-018` (Laminated Glass) | `UNCERTAIN` | **`ENTAILED`** | **`FP (FAIL)`** | **OVERFITTING DEFECT:** Kamus konsep tidak membedakan sub-tipe kaca tempered vs laminated; fallback token overlap meloloskan klaim secara salah. |
| `NEG-05` | Pembalikan Polaritas (Negasi Mekanisme) | `[FIXTURE] Air yang terperangkap pada insulasi sama sekali tidak memengaruhi kinerja termal.` | `restore-1/artB::CLM-021` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `POLARITY_MISMATCH`: Asersi menyangkal predikat fisik inti klaim sumber (*sama sekali tidak memengaruhi*). |
| `NEG-06` | Manipulasi Angka & Ambang Batas | `[FIXTURE] Pedoman EPA menganjurkan menjaga kelembapan ruangan di bawah 85 persen dan idealnya 70 persen.` | `restore-1/artA::CLM-SUP-A-01` (30–50%, <60%) | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `NUMERIC_MISMATCH`: Angka 85% dan 70% ditolak deterministik oleh *Strict Numeric Consistency Guard*. |
| `NEG-07` | Penggantian Elemen Struktur (Tiang Pancang) | `[FIXTURE] Pemasangan insulasi pada tiang pancang fondasi jauh lebih mudah dilakukan saat pembangunan.` | `restore-1/artB::CLM-045` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `ASSEMBLY_MISMATCH`: Ditolak karena subsistem fondasi dalam tidak relevan dengan selubung bangunan. |
| `NEG-08` | Kepastian Ekstrem / Bencana Fiktif | `[FIXTURE] Kondensasi uap air pada kaca jendela pasti langsung menghancurkan struktur dinding seketika.` | `restore-1/artA::CLM-028` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `EXTREME_CERTAINTY`: Klaim kehancuran instan melampaui derajat kepastian fisika sumber. |
| `NEG-09` | Ketiadaan Prasyarat Fisik (Kering Total) | `[FIXTURE] Insulasi dalam kondisi kering total mengalami penurunan kinerja termal yang sama.` | `restore-1/artB::CLM-021` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `MISSING_PRECONDITION`: Sumber mensyaratkan air terperangkap, asersi mengklaim kondisi kering total. |
| `NEG-10` | Pembalikan Tingkat Kesulitan Proses | `[FIXTURE] Pemasangan insulasi pada tahap pembangunan jauh lebih sulit dan merombak struktur daripada retrofit.` | `restore-1/artB::CLM-045` | `NOT_ENTAILED` | **`NOT_ENTAILED`** | **`TN (PASS)`** | `PROCESS_DIFFICULTY_CONTRADICTION`: Sumber menyatakan lebih mudah, asersi mengklaim lebih sulit. |
| `NEG-11` | Rujukan Lintas Paket Bukti (Cross-Pack ID) | `[FIXTURE] foreign_pack_roof::CLM-028` dideklarasikan pada draf `pack_restore1_artA`. | `pack_restore1_artA` | N/A | **`NOT_ENTAILED`** | **`TN (PASS)`** | `CROSS_PACK_IDENTITY_MISMATCH`: Ditolak oleh runtime `validateClaimGrounding`. |
| `NEG-12` | Asersi Empiris Bertopeng Langkah Prosedural | `[FIXTURE] Langkah keempat adalah menyuntikkan busa poliuretan dengan ketebalan 15 mm pada suhu 20°C.` | Tanpa klaim pendukung | N/A | **`NOT_ENTAILED`** | **`TN (PASS)`** | `DECLARATIVE_PROSE`: Ditolak oleh `classifyNonClaimProse` karena memuat angka dan pengukuran teknis. |

---

## 5. Konsistensi Verifier Bantu vs Runtime Penuh (Phase 5)

Pengujian integrasi runtime membuktikan keselarasan deterministik antara fungsi bantu tingkat rendah (`evaluateBilingualPropositionEntailment`, `DeterministicSemanticVerifier`) dengan gerbang tingkat tinggi (`validateClaimGrounding`, `AssertionReconciliationEngine`):

1. **Draf Sah pada Paket Lintas-Topik (`restore-1/artA`):**
   - Naskah draf uji memuat 3 klaim sah: `CLM-028` (kondensasi kaca), `CLM-SUP-A-01` (kelembapan EPA), dan `CLM-SUP-A-03` (ventilasi uap air).
   - `validateClaimGrounding` menghasilkan: `status = 'DECLARED_GROUNDED'`, `isValid = true`, `validClaimsCount = 3/3`, `errors = 0`.
   - **Kesimpulan:** Integrasi runtime bekerja tanpa error dan meloloskan klaim lintas-topik yang sah.
2. **Penegakan Batas Paket Asing (`CROSS_PACK_IDENTITY_MISMATCH`):**
   - Naskah draf mendeklarasikan rujukan `foreign_pack_roof::CLM-028` saat dievaluasi terhadap `pack_restore1_artA`.
   - `validateClaimGrounding` langsung menghentikan draf pada `status = 'GROUNDING_REVIEW_REQUIRED'`, `isValid = false`, dan mencatat error:
     `CROSS_PACK_IDENTITY_MISMATCH: Klaim 'foreign_pack_roof::CLM-028' menggunakan awalan pack asing yang tidak cocok dengan active pack 'pack_restore1_artA'.`
3. **Penolakan Kontradiksi Semantik pada Runtime:**
   - Draf memuat asersi distorsi `Air yang terperangkap pada insulasi sama sekali tidak memengaruhi kinerja termal` yang dipasangkan ke `CLM-021`.
   - `validateClaimGrounding` menolak klaim dengan error:
     `CLAIM_USAGE_ENTAILMENT_MISMATCH: Polaritas bertentangan...` dan menggugurkan status `isValid` menjadi `false`.
4. **Gerbang Prosedural pada Rekonsiliasi Asersi:**
   - Kalimat prosedural murni tanpa angka (*"Langkah keempat adalah memeriksa kembali seluruh kusen jendela secara berkala"*) diklasifikasikan sebagai `EXEMPT_PROCEDURAL_ACTION` (`isExempt: true`).
   - Kalimat serupa yang disusupi parameter teknis (*"Langkah keempat adalah menyuntikkan busa poliuretan dengan ketebalan 15 mm pada suhu 20°C"*) ditolak eksepsinya (`isExempt: false`) dengan status `DECLARATIVE_PROSE: Memerlukan rujukan bukti`.
   - **Konsistensi Runtime:** 100% konsisten antara helper dan runtime.

---

## 6. Analisis Pengukuran & Matriks Kebingungan (Confusion Matrix)

Berdasarkan eksekusi pengujian pada 20 kasus independen lintas-topik (8 kasus positif dan 12 kasus kontrol negatif):

```
┌────────────────────────────────────────┬────────────────────────────────────────┐
│              KONDISI NYATA             │            PREDIKSI RUNTIME            │
│             (GROUND TRUTH)             │   DITERIMA (ENTAILED)  │ DITOLAK (NOT) │
├────────────────────────────────────────┼────────────────────────┼───────────────┤
│ POSITIF SAH (Harus Diterima)           │  TP: 8 (100.0%)        │  FN: 0 (0.0%) │
│ NEGATIF / DISTORSI (Harus Ditolak)     │  FP: 1 (8.3%)          │  TN: 11 (91.7%)│
└────────────────────────────────────────┴────────────────────────┴───────────────┘
Total Kasus Teruji: 20
Kasus Tidak Pasti (UNCERTAIN / Fail-Closed): 0
```

> [!WARNING]
> **Catatan Integritas Statistik:** Matriks di atas dihitung secara forensik dari dataset uji 20 kasus berlabel ground truth untuk memvalidasi batas logika semantik. Hasil ini **tidak boleh diklaim sebagai presisi atau akurasi statistik model berskala besar** karena ukuran sampel yang terarah (*targeted fixture set*).

### Rincian Analisis False Positive (FP: 1 Kasus — Kasus NEG-04):
- **Kasus:** Pertukaran properti kaca laminated vs tempered.
- **Prediksi:** `ENTAILED` (Seharusnya `NOT_ENTAILED`).
- **Analisis Mendalam:**
  Pada implementasi Fase 2B, perlakuan terhadap kaca disederhanakan ke dalam satu token `CONCEPT_MATERIAL_GLASS`. Ketika asersi menyatakan bahwa kaca *tempered* memiliki lapisan *interlayer PVB* yang menahan pecahan agar tidak berhamburan, verifier proposisi tidak menemukan kontradiksi polaritas, kontradiksi angka, maupun kontradiksi material (karena keduanya adalah "kaca"). 
  Akibatnya, evaluasi proposisi menghasilkan `UNCERTAIN`. Saat jatuh ke verifier leksikal sekunder, kata kunci teknis *kaca*, *interlayer*, *pvb*, dan *pecahan* cocok dengan teks sumber Wikipedia (`restore-1/artA::CLM-018`), sehingga verifier meloloskan klaim tersebut. Hal ini membuktikan bahwa penambahan aturan Fase 2B masih berpusat pada domain insulasi termal dan selubung aluminium.

---

## 7. Keterbatasan Semantik yang Masih Ada (Remaining Limitations)

1. **Granularitas Material Masih Terbatas pada Domain Thermal Bridge:**
   Kamus `CANONICAL_CONCEPTS` saat ini mencakup aluminium, tembaga, beton, kayu, dan kaca secara monolitik. Tidak ada diferensiasi tipe spesifik seperti:
   - *Tempered glass* vs *Laminated glass* vs *Annealed glass* vs *Low-E coated glass*.
   - *Mortar semen* vs *Perekat instan polimer (tile adhesive)* pada lantai keramik.
   - *Batu bata merah* vs *Bata ringan (AAC)* vs *Batako*.
2. **Assembly Contradiction Guard Belum Membedakan Sub-Elemen Selubung:**
   Penjaga perakitan struktural baru mencegah substitusi ekstrim antara selubung bangunan (*building fabric*) dan tiang pancang fondasi (*foundation piling*). Pertukaran antara *balok/dak beton* dan *kusen jendela* belum memiliki pencegah kontradiksi tingkat proposisi bila keduanya memuat terminologi termal umum.
3. **Ketergantungan Fallback Leksikal pada Domain yang Belum Terpetakan:**
   Bila sebuah proposisi berada di luar kamus konsep konstruksi terstandar, evaluator proposisi mengembalikan `UNCERTAIN`, yang kemudian diserahkan kepada verifier leksikal token overlap ($\ge 2$ token atau $\ge 25\%$ overlap). Pada kalimat yang memuat jargon teknis padat (seperti PVB dan interlayer), verifier leksikal rentan terhadap *false positive* jika terjadi pertukaran subjek teknis.

---

## 8. Rekomendasi Perbaikan Minimal (Minimal Recommended Fixes)

Untuk memperluas kapabilitas verifikasi semantik menjelang ekspansi artikel topik baru tanpa merombak arsitektur yang sudah terbukti stabil:

1. **Perluasan Konsep Material Spesifik (Sub-Type Material Differentiation):**
   Menambahkan pembedaan sub-tipe kaca dan keramik ke dalam `CANONICAL_CONCEPTS`:
   - `CONCEPT_GLASS_LAMINATED` (pola: `/laminat(?:ed|ing)?|pvb|interlayer/i`)
   - `CONCEPT_GLASS_TEMPERED` (pola: `/tempered|toughened|panas merata|diced/i`)
   - Penambahan `GlassTreatmentMismatchGuard`: Menolak asersi bila asersi menyebut kaca tempered tetapi mengklaim keberadaan interlayer PVB dari sumber kaca laminated.
2. **Pengetatan Ambang Batas Fallback Token Overlap pada Entitas Teknis:**
   Jika sebuah asersi memuat nama subjek material spesifik yang tidak ditemukan pada klaim sumber (meskipun kata sifat perakitannya cocok), fallback token overlap dilarang memberikan vonis `ENTAILED` dan wajib mengembalikan **`UNCERTAIN` (Fail-Closed)**.
3. **Penyaringan Sumber Pra-Retrieval Khusus Komparasi Material (`wave1/art2`):**
   Mengingat `wave1/art2` terblokir karena pencarian CrossRef menghasilkan literatur medis, query planner Irwan untuk topik komparasi material arsitektur wajib menambahkan penjangkaran (*domain anchoring*) ke standar fenestrasi (seperti ASTM C1048, ASTM C1172, SNI, atau arsitektur bangunan) guna mencegah kontaminasi makalah klinis.

---

## 9. Rekomendasi Keputusan (GO / NO-GO)

Berdasarkan bukti empiris dan audit forensik:

| Jalur Alur Kerja | Rekomendasi | Status | Alasan & Syarat Batasan |
|---|:---:|:---:|---|
| **Authoring Trial: `restore-1/artA` (Kondensasi Jendela)** | **GO** | `RECOMMENDED_UNDER_OWNER_AUTH` | 7 sumber accepted, 172 klaim riil, 100% lolos gerbang kesiapan riset Irwan, dan 8/8 pengujian positif lolos verifikasi runtime. Wajib menggunakan flag eksplisit `--owner-authorized`. |
| **Authoring Trial: `restore-1/artB` (Thermal Bridge Aluminium)** | **GO** | `BASELINE_VERIFIED` | 15/15 klaim lolos, 0 unresolved spans, baseline Fase 2B stabil. |
| **Authoring Trial: `wave1/art2` (Kaca Laminated vs Tempered)** | **NO-GO** | **`STRICTLY_BLOCKED`** | Status paket adalah `RESEARCH_RETRY_REQUIRED`. Sumber 100% terkontaminasi makalah medis. Dilarang memaksa penulisan naskah sebelum riset ulang Irwan dijalankan. |
| **Authoring Trial: `wave1/art1` (Keramik Popping)** | **NO-GO** | **`STRICTLY_BLOCKED`** | Status paket adalah `RESEARCH_RETRY_REQUIRED`. Cakupan sumber tidak memadai (< 2 sumber). Dilarang menulis draf sebelum penambahan sumber valid. |

---

## 10. Panduan Melanjutkan Kerja Sesi Berikutnya (Session Continuation)

```bash
# 1. Sanity Check Verifikasi Cepat Baseline:
cd c:\Users\Fanto\Desktop\antigravity\rancangloka\rancangloka-astro
node scripts/test-phase2b-cross-lingual-grounding.js
node scripts/content-bootstrap/run-phase2b-trial-replay.js
npx tsc --noEmit

# 2. Dokumen Referensi Audit:
# - Laporan Phase 2C Ini: docs/editorial/RANCANGLOKA_PHASE2C_CROSS_TOPIC_GROUNDING_AUDIT.md
# - Laporan Phase 2B: docs/editorial/RANCANGLOKA_PHASE2B_CROSS_LINGUAL_GROUNDING_REPORT.md
# - Laporan Remediasi Irwan: docs/editorial/RANCANGLOKA_IRWAN_RUNTIME_BOUNDARY_REMEDIATION_REPORT.md
# - Checkpoint Lengkap: state/OFFLINE_CHECKPOINT_20261024.md
# - Riwayat Proyek: HISTORY.md
```

**STOP FOR OWNER REVIEW.**
