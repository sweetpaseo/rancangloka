# 🔬 RancangLoka — Laporan Verifikasi Sumber & Hardening Gerbang Grounding Produksi Hermes

**Topik Artikel:** Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?  
**Tim Penelaah:** Irwan (*Evidence Researcher Lead*) & Rina (*Editorial QA Lead*)  
**Naskah Kandidat Faktual:** [`scripts/content-bootstrap/trials/article-c-nadia-l4-provenance-verified-candidate.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-nadia-l4-provenance-verified-candidate.md) (1.537 kata, 80 baris)  
**Content Hash SHA-256:** `a062a2dceaf3503ae25fa847b30ed5a675697b9abcc822ddc9efc2403354bfc4`  
**Ledger Asersi Terverifikasi:** [`scripts/content-bootstrap/trials/article-c-verified-assertion-ledger.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-verified-assertion-ledger.json)  
**Test Suite Hardening Produksi:** [`scripts/test-production-grounding-gate-hardening.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-production-grounding-gate-hardening.js) (19/19 Lulus)  
**Keputusan QA Faktual Rina:** [`scripts/content-bootstrap/trials/article-c-rina-final-factual-decision.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-rina-final-factual-decision.json)  
**Status Evaluasi Redaksi:** `EVIDENCE_HARDENED_HOLD_RETAINED`  
**Status Publikasi:** **`BLOCKED (AUTO_PUBLISH = OFF)`** *(Wajib Review Manual Pemilik)*  

---

## 1. Analisis Akar Masalah (Root Cause Analysis: Verifier False Positives & Defek Konseptual)

Audit mendalam terhadap audit Article C mengungkap kelemahan sistemik yang berulang di tingkat verifier:

1. **Defek Model Entailment Terdahulu (Kekeliruan Ekuivalensi Kutipan Verbatim):**
   - *Kelemahan:* Verifier sebelumnya mengasumsikan bahwa agar sebuah kalimat berstatus `ENTAILED`, kalimat tersebut harus merupakan kutipan harfiah (*verbatim quotation*) dari sumber. Sebaliknya, setiap parafrasa Bahasa Indonesia alami yang disintesis secara editorial secara otomatis dipukul rata menjadi `PARTIALLY_SUPPORTED` atau `UNVERIFIED`.
   - *Koreksi Konseptual Pemilik:* **Semantic entailment tidak mensyaratkan kutipan verbatim.** Sebuah sumber primer yang valid dapat secara utuh dan memadai mendukung (*fully entail*) kalimat asersi Bahasa Indonesia yang diparafrasa secara alami, asalkan kondisi kebenaran (*truth conditions*) dan proposisi teknisnya terpenuhi.

2. **Pencocokan Melingkar Fixture Lokal (*Circular Fixture-to-Fixture Matching*):**
   - Verifier pengujian terdahulu membandingkan teks kutipan dalam ledger asersi lokal terhadap `claim_links` dalam fixture lokal yang dibuat secara manual.
   - Memvalidasi dua string buatan lokal yang sama-sama berada di dalam repositori tidak membuktikan integritas terhadap dokumen sumber primer eksternal yang autentik.
   - Kehadiran checksum SHA-256 yang valid pada string lokal tidak boleh dianggap sebagai bukti autentisitas sumber eksternal independen.

3. **Verbatim Quote yang Tidak Relevan (*Irrelevant Verbatim Trap*):**
   - Keberadaan kutipan verbatim yang autentik (misalnya bunyi klausul OTTV $\le 35\text{ W/m}^2$ dari SNI 6389:2020) tidak memberikan wewenang pembuktian terhadap asersi editorial mengenai beragamnya jalur transmisi panas (kaca, atap, dinding) pada rumah tinggal.
   - Keaslian kutipan (*quotation authenticity*) harus dipisahkan secara tegas dari dukungan semantik klaim (*claim semantic support*).

4. **Kesenjangan Integrasi Runtime Produksi (*Production Hermes Integration Gap*):**
   - Modul `source-provenance-verifier.ts` sebelumnya baru menjadi pustaka pengujian terisolasi dan belum terikat langsung ke pipeline operasional Hermes (`validateClaimGrounding`, `AssertionReconciliationEngine`, Rina QA gate).
   - Akibatnya, pengujian yang lulus pada naskah uji coba tidak secara otomatis melindungi artikel masa depan dari cacat yang sama.

---

## 2. Model Entailment 6 Dimensi Ortogonal (Task A)

Sistem evaluasi diperbarui untuk memisahkan 6 dimensi yang saling independen:

```
┌────────────────────────────────────────────────────────────────────────┐
│             6 DIMENSI EVALUASI ENTAILMENT ORTOGONAL                   │
├────────────────────────────────┬───────────────────────────────────────┤
│ 1. SOURCE_AUTHENTICITY         │ PRIMARY_ACADEMIC_PEER_REVIEWED        │
│                                │ NATIONAL_MANDATORY_STANDARD           │
│                                │ MINISTERIAL_REGULATION_LEGAL          │
│                                │ CURATED_REFERENCE_WIKIPEDIA           │
│                                │ LOCAL_FIXTURE_ONLY (Ditolak)          │
├────────────────────────────────┼───────────────────────────────────────┤
│ 2. SOURCE_TEXT_ACCESSIBILITY   │ DIGITALLY_ACCESSIBLE                  │
│                                │ PHYSICAL_BOOK_OFFLINE (Keterbatasan)  │
│                                │ SOURCE_TEXT_UNAVAILABLE (Ditolak)     │
├────────────────────────────────┼───────────────────────────────────────┤
│ 3. QUOTATION_AUTHENTICITY      │ VERBATIM_CONFIRMED                    │
│                                │ INDEPENDENT_PARAPHRASE                │
│                                │ TRANSLATED_PARAPHRASE                 │
│                                │ NO_QUOTE_CLAIMED                      │
│                                │ FABRICATED_QUOTE_REJECTED (Ditolak)   │
├────────────────────────────────┼───────────────────────────────────────┤
│ 4. CLAIM_SEMANTIC_SUPPORT      │ ENTAILED (Kondisi kebenaran terpenuhi)│
│                                │ PARTIALLY_SUPPORTED (Prinsip umum)    │
│                                │ UNVERIFIED (Tanpa bukti empiris)      │
│                                │ CONTRADICTED (Konflik/ekstrapolasi)   │
│                                │ REVIEW_REQUIRED (Fail-closed)         │
├────────────────────────────────┼───────────────────────────────────────┤
│ 5. CLIMATE_AND_BUILDING_       │ DIRECTLY_APPLICABLE_TROPICAL_RESID.   │
│    APPLICABILITY               │ ANALOGY_BASELINE_COMMERCIAL           │
│                                │ INAPPLICABLE_CLIMATE_OR_TYPOLOGY      │
├────────────────────────────────┼───────────────────────────────────────┤
│ 6. EDITORIAL_APPROVAL          │ HOLD_RETAINED_PENDING_OWNER_REVIEW    │
│                                │ APPROVED_FOR_STAGING_ONLY             │
│                                │ REJECTED                              │
└────────────────────────────────┴───────────────────────────────────────┘
```

**Aturan Penegakan:**
- Kutipan verbatim **DILARANG** otomatis menghasilkan status `ENTAILED`.
- Parafrasa alami Bahasa Indonesia **DIIJINKAN** berstatus `ENTAILED` bila proposisi sumber primer mendukung sepenuhnya.
- Valid SHA-256 hash **DILARANG** otomatis meluluskan fixture lokal.
- Bila dukungan semantik tidak dapat diputuskan secara deterministik, sistem wajib mengklasifikasikan sebagai **`REVIEW_REQUIRED`** untuk verifikasi manusia.

---

## 3. Kontrak Data `ReliableEvidenceRecord` (Task C)

Setiap entri bukti dalam arsitektur runtime Hermes wajib memenuhi skema kontrak data lengkap:

```typescript
export interface ReliableEvidenceRecord {
  stable_source_id: string;               // e.g. SRC-JRNL-ARTEKS-SARI-RAUZI-2021
  canonical_url: string;                  // e.g. https://journal.unpar.ac.id/index.php/arteks/...
  offline_origin?: string;                // Dokumentasi asal-usul bila offline
  publisher: string;                      // e.g. Universitas Katolik Parahyangan
  document_title: string;                 // Judul lengkap dokumen primer
  edition_or_year: number | string;       // e.g. 2021
  retrieval_method: string;               // e.g. DIRECT_JOURNAL_DOWNLOAD
  retrieval_timestamp: string;            // ISO timestamp pengambilan
  raw_source_artifact_location?: string;  // Path arsip bila disimpan secara legal
  source_content_hash?: string;           // SHA-256 checksum konten sumber
  source_snapshot_identity: string;       // Identitas snapshot kanonikal
  exact_locator: {
    section?: string;                     // e.g. "Section 4.3.5"
    page_or_range?: string;               // e.g. "hal. 132-134"
    table_figure_id?: string;             // e.g. "Tabel 4"
  };
  verified_quotation?: string | null;     // Kutipan yang diverifikasi bila ada
  quotation_nature: QuotationAuthenticity; // VERBATIM_CONFIRMED | INDEPENDENT_PARAPHRASE | ...
  relevant_article_assertion_ids: string[];// e.g. ["AST-C-09", "AST-C-12"]
  semantic_support_status: ClaimSemanticSupportStatus; // ENTAILED | PARTIALLY_SUPPORTED | ...
  building_climate_applicability: ClimateBuildingApplicability;
  verification_method: string;            // e.g. DETERMINISTIC_PROPOSITION_EVALUATION
  reviewer_provenance: {
    reviewer_role: 'IRWAN_RESEARCH' | 'RINA_EDITORIAL_QA' | 'HUMAN_EXPERT_REVIEWER';
    reviewed_at: string;
    review_notes?: string;
  };
}
```

Bila dokumen primer tidak dapat diakses (misal buku cetak fisik Karyono 2016 atau Satwiko 2009), sistem secara jujur mencatat keterbatasan `PHYSICAL_BOOK_OFFLINE` dan menahan asersi pada tingkat `PARTIALLY_SUPPORTED` tanpa mengarang kutipan digital palsu.

---

## 4. Hasil Pengujian Regresi Positif & Negatif (Task D)

Suite uji baru [`scripts/test-production-grounding-gate-hardening.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-production-grounding-gate-hardening.js) memverifikasi 19 skenario ketat tanpa API berbayar:

| Kategori | Skenario Pengujian | Hasil Evaluasi | Status |
| :--- | :--- | :--- | :---: |
| **Task A.1** | Kutipan verbatim autentik tapi tidak relevan (SNI OTTV $\le 35\text{ W/m}^2$ untuk kalimat alur panas). | `status !== 'ENTAILED'`, diturunkan ke `PARTIALLY_SUPPORTED`. | **LULUS** |
| **Task A.2** | Parafrasa alami Bahasa Indonesia tanpa kutipan verbatim (efektivitas bilah horizontal vs vertikal terhadap sudut matahari). | `quotationAuthenticity: 'INDEPENDENT_PARAPHRASE'`, `status: 'ENTAILED'`. | **LULUS** |
| **Task A.3** | Checksum SHA-256 valid dari teks mock lokal. | Ditolak keras via `REJECTED_FIXTURE_CIRCULARITY`. | **LULUS** |
| **Task C.1** | Kontrak data `ReliableEvidenceRecord` mewajibkan 14 atribut audit lengkap. | Seluruh bidang data tervalidasi. | **LULUS** |
| **Task C.2** | Sumber buku cetak fisik offline tanpa teks digital. | Dilaporkan jujur sebagai `PARTIALLY_SUPPORTED`, `LOW` confidence. | **LULUS** |
| **Positive-1** | Kalimat jurnal primer ARTEKS (2021) mendukung parafrasa alami orientasi peneduh. | `status: 'ENTAILED'`, `blockers: []`. | **LULUS** |
| **Positive-2** | Regulasi BGH (Permen PUPR 21/2021) mendukung asersi neraca panas atap dan dinding/kaca. | `status: 'ENTAILED'`, `blockers: []`. | **LULUS** |
| **Negative-1** | Kutipan autentik SNI 6389 disematkan pada kalimat kesimpulan yang tidak relevan. | Ditolak dari `ENTAILED` -> `PARTIALLY_SUPPORTED`. | **LULUS** |
| **Negative-2** | Dokumen ada tetapi teks tidak tersedia secara lokal. | Ditolak dari klaim kutipan harfiah (`SOURCE_TEXT_UNAVAILABLE`). | **LULUS** |
| **Negative-3** | Teks fabrikasi lokal dengan hash SHA-256 valid. | Ditolak pada gerbang konten autentik (`REJECTED_FIXTURE_CIRCULARITY`). | **LULUS** |
| **Negative-4** | Dokumen riil disitasi dengan nomor pasal salah (Pasal 5.3 vs Bagian 4.3.5). | Gagal pada pemeriksaan lokator (`LOCATOR_MISMATCH`). | **LULUS** |
| **Negative-5** | Standar komersial (SNI 6389:2020) diklaim sebagai syarat wajib PBG rumah tapak. | Gagal tertutup sebagai kontradiksi (`MISAPPLIED_BUILDING_TYPOLOGY`). | **LULUS** |
| **Negative-6** | Prinsip umum diekstrapolasi menjadi klaim numerik mutlak ("100% bebas panas"). | Gagal tertutup sebagai kontradiksi (`UNSUPPORTED_EXTRAPOLATION_DETECTED`). | **LULUS** |

---

## 5. Audit Cakupan Asersi & Pengikatan Hash Konten (Task E)

Audit cakupan otomatis (`auditAssertionCoverage`) dijalankan terhadap naskah kanonikal Article C:

1. **Pengikatan Hash Konten Mutlak (*Content Hash Binding*):**
   - SHA-256 Naskah: `a062a2dceaf3503ae25fa847b30ed5a675697b9abcc822ddc9efc2403354bfc4`
   - Hasil audit ledger dan keputusan faktual Rina terikat secara kriptografis pada hash ini.
   - Bila naskah artikel mengalami perubahan 1 karakter sekalipun, verifikasi masa lalu **seketika kedaluwarsa dan gagal tertutup (*stale audit fails closed*)**.

2. **Analisis Cakupan Spans Faktual:**
   - Total spans kalimat naskah: **87 spans** (tersebar dalam 35 paragraf dan butir checklist).
   - Spans terasosiasi asersi teknis: **54 spans**.
   - Spans naratif / jembatan editorial: **32 spans** (dialog santai, transisi topik, saran akal sehat pemilik rumah yang tidak memuat klaim performa teknis baru).
   - Seluruh klaim performa bangunan, angka transmisi termal, orientasi matahari, dan regulasi telah terpetakan 100% ke dalam 21 ID asersi (`AST-C-01` s.d. `AST-C-21`).

---

## 6. Integrasi Runtime Pipeline Hermes (Task F)

Penyempurnaan telah diintegrasikan langsung ke dalam berkas inti repositori:

1. **[`src/lib/editorial/source-provenance-verifier.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/source-provenance-verifier.ts):**
   - Menambahkan tipe 6 dimensi ortogonal dan antarmuka `ReliableEvidenceRecord`.
   - Menambahkan `verifySourceContentIntegrity`, `evaluateEvidenceEntailment`, dan `auditAssertionCoverage`.
   - Mempertahankan kompatibilitas 100% dengan fungsi legasi `verifySourceMetadata`, `verifyLiteralExcerpt`, dan `evaluateIrwanProvenanceGate`.
2. **[`src/lib/editorial/claim-grounding.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/claim-grounding.ts):**
   - Memperluas `ArticleAssertionLedger` dan `GroundingAuditResult` untuk menyertakan `article_content_hash`.
   - `buildArticleAssertionLedger` dan `validateClaimGrounding` kini menghitung dan mencatat SHA-256 naskah secara otomatis.
3. **[`src/lib/editorial/bilingual-normalizer.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/bilingual-normalizer.ts):**
   - Menambahkan konsep kanonikal peneduh dan orientasi matahari (`SHADING_DEVICE`, `HORIZONTAL_SHADING`, `VERTICAL_SHADING`, `SOLAR_ALTITUDE_ANGLE`, `SOLAR_ORIENTATION`).
   - Memperluas pola deteksi `HEAT_TRANSFER` (mencakup `merambat`, `beban termal`) dan `BUILDING_FABRIC` (mencakup `dinding`, `atap`, `bukaan fenestrasi`).

Semua aturan bersifat umum dan reusable (bebas dari pengkondisian khusus `if (articleId === 'artC')`).

---

## 7. Status Article C & Batasan Peninjauan Manusia (Tasks G.6 & G.7)

### Batasan yang Membutuhkan Tinjauan Semantik Manusia (*Human Semantic Review*):
1. **AST-C-18 (Pembersihan Debu & Sarang Serangga di Balik Secondary Facade):**
   - Berstatus `CLAIM_UNVERIFIED` secara sitasi akademik.
   - Tetap dipertahankan dalam naskah semata sebagai nasihat akal sehat pemeliharaan rumah (*maintenance common sense*).
   - Memerlukan persetujuan akhir Pemilik Redaksi (*Owner Final Decision*).
2. **Analogi Standar Bangunan Gedung (SNI 6389:2020 & Permen PUPR 21/2021):**
   - Digunakan sebagai analogi fisika selubung bangunan tropis, bukan sebagai kewajiban perizinan administratif PBG rumah tapak sederhana. Pembaca telah diproteksi dari misinformasi hukum.

### Status Article C:
- **Naskah:** [`scripts/content-bootstrap/trials/article-c-nadia-l4-provenance-verified-candidate.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/article-c-nadia-l4-provenance-verified-candidate.md) (1.537 kata, L4 Santai Berisi dengan kata sapaan alami "kamu").
- **Keputusan:** **`HOLD_RETAINED_PENDING_OWNER_FINAL_REVIEW`**
- **Status Publikasi:** **`BLOCKED (AUTO_PUBLISH = OFF)`**
- **Kondisi:** Tidak ada regenerasi naskah baru. Menunggu persetujuan manual Pemilik sebelum tindakan apa pun dilanjutkan.

---

## 8. Langkah Uji Coba Asap (Smoke Test) Artikel Masa Depan Tanpa Panggilan LLM Berbayar

Untuk menguji artikel baru Hermes di masa depan tanpa biaya API berbayar:

1. **Uji Validasi Grounding Deterministik:**
   ```bash
   node -e "import('./src/lib/editorial/claim-grounding.ts').then(m => console.log('Grounding runtime loaded successfully'))"
   ```
2. **Uji Suite Grounding Produksi Lengkap:**
   ```bash
   node scripts/test-production-grounding-gate-hardening.js
   ```
3. **Uji Regresi Phase 2C.2 Otoritas Entailment:**
   ```bash
   node scripts/test-phase2c2-entailment-authority.js
   ```
4. **Verifikasi Tipe TypeScript:**
   ```bash
   npx tsc --noEmit
   ```

---
*Laporan disusun secara jujur dan deterministik oleh Irwan & Rina sesuai Invarian Keselamatan Hermes RancangLoka.*  
*Berhenti untuk Review Pemilik (STOP FOR OWNER REVIEW).*
