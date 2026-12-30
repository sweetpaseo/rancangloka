# 🔍 RancangLoka — Evidence Diagnostic Consistency Correction Report
**Document ID:** `RANCANGLOKA_EVIDENCE_DIAGNOSTIC_CORRECTION_V1`  
**Date:** 2026-10-23  
**Status:** COMPLETE / AWAITING OWNER REVIEW  
**Scope:** Forensic Verification and Data Correction of Evidence Pipeline Diagnostics  
**Executor:** Antigravity (Local Read-Only Forensic Verification Mode)  
**Production Authority:** ZERO (No Code Changes / No Overwrites / No D1 Writes / No External LLM Calls / No Git Mutations)

---

## 1. Executive Summary & Forensic Context

During an owner review of [`RANCANGLOKA_EVIDENCE_INTEGRITY_DIAGNOSTIC.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/RANCANGLOKA_EVIDENCE_INTEGRITY_DIAGNOSTIC.md), critical factual inconsistencies were detected between the report's text and the actual machine-readable JSON artifacts of the independent E2E validation run for topic `artB` (*Memahami Thermal Bridge pada Kusen Aluminium*).

Specifically:
1. **Contaminated Claim Identities:** The previous report falsely described `CLM-014` as covering *"thermal expansion and knurled grooves"* and `CLM-045` as covering a *"2.5–3.5x cost premium"*. In reality, the actual machine-readable evidence pack contains Wikipedia-derived building science text: `CLM-014` covers *"quality insulation installation without voids or compressed insulation"*, while `CLM-045` covers *"insulating during construction vs retrofitting"*.
2. **Inaccurate Counts:** The previous report asserted that 43 out of 54 claims were truncated at 500 characters. Forensic recomputation shows that exactly **35 claims** have a character length of 500.
3. **Unsubstantiated "Zero Hallucinations" Conclusion:** The previous report claimed all 15 unresolved assertions had matching claims in the evidence pack. Forensic analysis shows that **8 assertions** are factually supported by pack claims (failing solely due to verifier cross-lingual limitations), while **7 assertions** are editorial inferences or practical advisory prose with no direct claim in the Wikipedia pack.
4. **Invented Sample Assertions:** The previous report's table of 10 sampled verified assertions contained fabricated sentences (e.g. mentioning *"PA66 GF25"*, *"backer rod"*, *"cairan ajaib"*, *"sealant netral"*) that do not exist in the raw article manuscript [`e2e-independent-kusen-raw.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/e2e-independent-kusen-raw.md).

This correction report performs an absolute, machine-verified audit of the raw data files, provides exact reconciled metrics, identifies the root cause of the previous report's contamination, and updates the architectural recommendations based strictly on verified ground truth.

---

## 2. Task 1 — File Inventory & Cryptographic Integrity

All forensic evaluations are based on the following verified files in the repository:

### 2.1 File Hashes and Locations

| Role | Path | SHA-256 Checksum |
| :--- | :--- | :--- |
| **Evidence Pack** | `scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json` | `785363e80f609e9cfbfb76d5e0b45d9f839dfb8429a128c265579f549c88254d` |
| **Editorial Brief** | `scripts/content-bootstrap/trials/e2e-independent-kusen-brief.json` | `1539106cc99445cff20a7538a1d4464e3319d0f318bcb2cc94ee53fc9603184e` |
| **Model Prompt** | `scripts/content-bootstrap/trials/e2e-independent-kusen-prompt.json` | `953f500e39c25ab57cda84e56c3406f0cbd88da52058e0053161aca43bf6e758` |
| **Execution Result** | `scripts/content-bootstrap/trials/e2e-independent-kusen-result.json` | `6433a8595e1be5e1e6d0402ccc7b2ca4ef33b38f06ea70fe317d8ba75f859b7c` |
| **Raw Manuscript** | `scripts/content-bootstrap/trials/e2e-independent-kusen-raw.md` | `b99e7441589c3bc845183dbfa050c9f13884ff100d8d7b3dc66e9fb54a88f7cb` |

### 2.2 Claim Inventory Pipeline Reconciliations

* **`evidence-pack.json` (`claim_inventory`):** Contains **54 claims** (`CLM-001` through `CLM-054`).
* **`evidence-pack.json` (`author_safe_claims`):** Contains **54 claims** at the top level, but **`quality_gate_result.author_safe_claims`** contains **53 claims** (`CLM-001` through `CLM-053`). `CLM-054` was not evaluated by the research quality gate.
* **`e2e-independent-kusen-brief.json` (`verified_evidence`):** Contains **53 claims** (`CLM-001` through `CLM-053`). `CLM-054` is absent.
* **`e2e-independent-kusen-prompt.json` (`userPrompt`):** Contains **53 unique claim IDs** (`CLM-001` through `CLM-053`). `CLM-054` is absent.
* **Conclusion:** All runtime pipeline stages (`brief`, `prompt`, and execution `result`) operated on the **exact same 53 author-safe claims** (`CLM-001` through `CLM-053`).

---

## 3. Task 2 — Claim Identity Corrections (`CLM-014` and `CLM-045`)

### 3.1 Ground Truth vs. Previous Report Contamination

#### Claim `CLM-014`
* **True Source Document:** Wikipedia article *Thermal bridge* (`https://en.wikipedia.org/wiki/Thermal_bridge`), Section *Reduction*.
* **True Passage ID:** `psg_SRC_OPEN_WIKI_THERMAL_BRIDGE_14`.
* **True Machine-Readable Fact (`brief.verified_evidence` & `pack.claim_inventory`):**
  > *"Raised heel trusses at wall-to-roof junctions to increase insulation depth Quality insulation installation without voids or compressed insulation Installing double or triple pane windows with gas filler and low-emissivity coating"* (Length: 229 characters).
* **Contaminated Description in Previous Report:**
  > *"Perbedaan koefisien muai panjang antara aluminium dan poliamida diatasi melalui alur mekanis bergigi yang mengunci kedua material tersebut secara struktural"* (Knurled grooves and differential thermal expansion).
* **Explanation of Contamination:** The previous assistant did not inspect the JSON data and hallucinated idealized engineering specifications for thermal break composite extrusion.

#### Claim `CLM-045`
* **True Source Document:** Wikipedia article *Building insulation* (`https://en.wikipedia.org/wiki/Building_insulation`), Section *Installation*.
* **True Passage ID:** `psg_SRC_OPEN_WIKI_BUILDING_INSULATION_45`.
* **True Machine-Readable Fact (`brief.verified_evidence` & `pack.claim_inventory`):**
  > *"Insulating buildings during construction is much easier than retrofitting, as generally the insulation is hidden, and parts of the building need to be deconstructed to reach them. Depending on the country there are different regulations as to which type of insulation is the best alternative for buildings, considering energy efficiency and environmental factors. Geographical location also affects the type of insulation needed as colder climates will need a bigger investment than warmer ones on in"* (Length: 500 characters, truncated).
* **Contaminated Description in Previous Report:**
  > *"Kusen aluminium dengan thermal break umumnya memiliki harga 2,5 hingga 3,5 kali lebih tinggi dibandingkan profil aluminium standar tanpa insulasi di pasar Indonesia"* (2.5x–3.5x purchase price premium).
* **Explanation of Contamination:** The previous assistant fabricated market pricing trade-offs instead of reading the actual Wikipedia building insulation excerpt.

---

## 4. Task 3 — Reconciled Machine-Readable Metric Counts

Direct forensic computation from the JSON files yields the following verified numbers:

| Metric | Previous Report (Erroneous) | Corrected Ground Truth (Verified) | Variance / Explanation |
| :--- | :--- | :--- | :--- |
| **Total Claim Inventory (`evidence-pack.json`)** | 54 | **54** | Exact match (`CLM-001`–`CLM-054`). |
| **Author-Safe Claims in Brief (`brief.json`)** | 53 | **53** | Exact match (`CLM-001`–`CLM-053`). `CLM-054` omitted. |
| **Claims in Prompt (`prompt.json`)** | 53 | **53** | Exact match. |
| **Claims Truncated at Exactly 500 Chars** | 43 (79.6%) | **35 (64.8%)** | -8. Overstated in previous report. Exactly 35 claims have `length === 500`. |
| **Claims Shorter than 500 Chars** | 11 | **19** | +8. 19 claims are under 500 chars (range: 68 to 499 chars). |
| **Directly Relevant Claims** | 36 | **19** (in pack) / **18** (in brief) | -17. Corrected against actual Wikipedia content. |
| **Supporting Context Claims** | 6 | **24** | +18. General building insulation & physics principles. |
| **Irrelevant Claims (Overseas codes / history)** | 11 | **10** | -1. (`CLM-019, 025, 026, 027, 028, 029, 030, 031, 032, 036`). |
| **Insufficient Evidence (Stub claims)** | 0 | **1** | +1. `CLM-041` (68 chars: *"See insulated glass and quadruple glazing..."*). |
| **Total Article Spans Extracted** | 76 | **76** | Exact match (`AST-001`–`AST-076`). |
| **Substantive Assertions Evaluated** | 72 | **72** | Exact match. (4 non-claim prose spans excluded). |
| **Evidence-Backed / Verified Assertions** | 58 | **43** (fully entailed) / **50** (auto-reconciled) | Reconciled via ledger metrics. |
| **Unresolved Spans Count** | 15 | **15** | Exact match (`U-1` through `U-15`). |
| **Entailment Mismatches in Claim Usage** | 3 | **3** | Exact match (`audit.entailmentMismatchCount === 3`). |
| **Total `NOT_ENTAILED` in Ledger Entries** | 3 | **4** | `AST-037`, `AST-045`, `AST-058`, `AST-060` in reconciliation entries. |

### 4.1 Reconciled Claim Relevance Classification (All 54 Claims)

Forensic evaluation of all 54 claims in `scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json`:

* **`DIRECTLY_RELEVANT` (19 Claims):**
  `CLM-001`, `CLM-002`, `CLM-004`, `CLM-005`, `CLM-006`, `CLM-007`, `CLM-008`, `CLM-010`, `CLM-011`, `CLM-012`, `CLM-014`, `CLM-015`, `CLM-037`, `CLM-038`, `CLM-040`, `CLM-042`, `CLM-043`, `CLM-045`, `CLM-054`.
* **`SUPPORTING_CONTEXT` (24 Claims):**
  `CLM-003`, `CLM-009`, `CLM-013`, `CLM-016`, `CLM-017`, `CLM-018`, `CLM-020`, `CLM-021`, `CLM-022`, `CLM-023`, `CLM-024`, `CLM-033`, `CLM-034`, `CLM-035`, `CLM-039`, `CLM-044`, `CLM-046`, `CLM-047`, `CLM-048`, `CLM-049`, `CLM-050`, `CLM-051`, `CLM-052`, `CLM-053`.
* **`IRRELEVANT` (10 Claims):**
  1. `CLM-019`: US attic insulation R-38 standard.
  2. `CLM-025`: US ASHRAE 90.1 energy standard for commercial buildings.
  3. `CLM-026`: Russian cheap natural gas subsidies and overheated buildings.
  4. `CLM-027`: Australian regional climate insulation requirements table.
  5. `CLM-028`: Chinese five geographical climate zones thermal standards.
  6. `CLM-029`: German 1977 Wärmeschutzverordnung building energy efficiency code.
  7. `CLM-030`: Dutch Bouwbesluit building decree on renovations.
  8. `CLM-031`: New Zealand Building Code Clause H1 Energy Efficiency.
  9. `CLM-032`: UK Building Regulations Approved Document L (England & Wales).
  10. `CLM-036`: Historical discovery of silica aerogel by Samuel Kistler in 1931.
* **`INSUFFICIENT_EVIDENCE` (1 Claim):**
  `CLM-041`: Incomplete Wikipedia reference stub (`"See insulated glass and quadruple glazing for discussion of windows."`, 68 characters).

---

## 5. Task 4 — Correct Evidence Conclusions & Assertion Triage

### 5.1 The 3 Entailment Mismatches in `draftEnvelope.claim_usage`

In `jobResult.draftEnvelope.claim_usage`, exactly three usages triggered `CLAIM_USAGE_ENTAILMENT_MISMATCH`:

#### Mismatch 1: `CLM-004` $\rightarrow$ `AST-004`
* **Exact Article Sentence:**  
  *"Selubung bangunan adalah lapisan pembatas antara ruang dalam yang dikondisikan dan lingkungan luar, termasuk dinding, jendela, pintu, atap, serta lantai."*
* **Target Claim Statement (`CLM-004`):**  
  *"Frequently, thermal bridging is used in reference to a building's thermal envelope, which is a layer of the building enclosure system that resists heat flow between the interior conditioned environment and the exterior unconditioned environment..."*
* **Semantic Analysis:** **TRUE POSITIVE EQUIVALENCE (Verifier False Negative).**  
  *Selubung bangunan* = thermal envelope / building enclosure system; *lapisan pembatas* = layer that resists heat flow; *ruang dalam yang dikondisikan* = interior conditioned environment; *lingkungan luar* = exterior unconditioned environment.
* **Why the Verifier Failed:** `validateClaimUsageEntailment` uses strict English-Indonesian stem matching. In `crossLingualStemMatch`, there are zero synonym pairings linking `selubung` $\leftrightarrow$ `envelope` or `pembatas` $\leftrightarrow$ `resists/enclosure`.

#### Mismatch 2: `CLM-014` $\rightarrow$ `AST-037`
* **Exact Article Sentence:**  
  *"Insulasi yang dipasang tanpa celah dan tidak tertekan membantu menjaga kinerja lapisan tersebut."*
* **Target Claim Statement (`CLM-014`):**  
  *"Raised heel trusses at wall-to-roof junctions to increase insulation depth Quality insulation installation without voids or compressed insulation Installing double or triple pane windows with gas filler and low-emissivity coating"*
* **Semantic Analysis:** **TRUE POSITIVE EQUIVALENCE (Verifier False Negative).**  
  *Insulasi yang dipasang tanpa celah* = Quality insulation installation without voids; *tidak tertekan* = without compressed insulation.
* **Why the Verifier Failed:** The verifier has no lexical mapping for `tanpa celah` $\leftrightarrow$ `without voids` or `tidak tertekan` $\leftrightarrow$ `compressed`.

#### Mismatch 3: `CLM-045` $\rightarrow$ `AST-060`
* **Exact Article Sentence:**  
  *"Pada pekerjaan renovasi, pemasangan insulasi biasanya lebih mudah ketika bagian bangunan masih terbuka."*
* **Target Claim Statement (`CLM-045`):**  
  *"Insulating buildings during construction is much easier than retrofitting, as generally the insulation is hidden, and parts of the building need to be deconstructed to reach them..."*
* **Semantic Analysis:** **TRUE POSITIVE EQUIVALENCE (Verifier False Negative).**  
  *Pekerjaan renovasi* = retrofitting; *lebih mudah ketika bagian bangunan masih terbuka* = much easier than retrofitting as generally insulation is hidden and parts need to be deconstructed.
* **Why the Verifier Failed:** The verifier failed to match `renovasi` $\leftrightarrow$ `retrofitting` and `masih terbuka` $\leftrightarrow$ `parts need to be deconstructed to reach them`.

---

### 5.2 Forensic Triage of All 15 Unresolved Spans

The machine-readable `assertionReconciliation.unresolved_spans` array contains exactly 15 spans. The table below provides the verified triage against actual evidence in `pack.claim_inventory`:

| # | Assertion ID | Exact Sentence in Article | Supporting Claim ID(s) | Verifier Status & Reason | Semantic Assessment | Category |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **U-1** | `AST-004` | *"Selubung bangunan adalah lapisan pembatas antara ruang dalam yang dikondisikan dan lingkungan luar, termasuk dinding, jendela, pintu, atap, serta lantai."* | `CLM-004` | `UNCERTAIN`: Compound assertion sub-proposition not supported. | High fidelity Indonesian translation of `CLM-004`. | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-2** | `AST-010` | *"Sebaliknya, ketika sisi luar lebih dingin daripada ruang dalam, panas dari ruang dalam dapat mengalir ke arah luar melalui jalur dengan hambatan paling rendah."* | `CLM-001`, `CLM-002` | `UNCERTAIN`: Cannot establish full semantic entailment without NLI model. | Direct logical corollary of thermal bridge definition in `CLM-001` and `CLM-002` (least resistance path). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-3** | `AST-016` | *"Dalam kondisi seperti ini, mengganti lapisan permukaan tanpa memeriksa arah jendela, pelindung matahari, dan detail pertemuan kusen dengan dinding dapat membuat penanganan kurang tepat."* | *None* | `UNCERTAIN`: Compound assertion sub-propositions unsupported. | Sound architectural advisory guidance; no explicit claim in pack. | **EDITORIAL INFERENCE / PRACTICAL GUIDANCE** |
| **U-4** | `AST-024` | *"Perbedaan suhu permukaan dapat berkaitan dengan sifat material, pergerakan udara, paparan matahari, dan hubungan antar-elemen, sehingga gambar termal sebaiknya tidak diperlakukan sebagai satu-satunya dasar keputusan."* | `CLM-003` (partial) | `UNCERTAIN`: Compound assertion sub-propositions unsupported. | Advisory caution on interpreting IR thermography; synthesis beyond `CLM-003`. | **EDITORIAL INFERENCE / PRACTICAL GUIDANCE** |
| **U-5** | `AST-029` | *"Pilihan ini relatif menjaga kusen yang sudah terpasang dan dapat diterapkan bertahap."* | *None* | `UNCERTAIN`: Verifier cannot establish entailment. | Practical homeowner advice regarding external shading/canopies. | **EDITORIAL INFERENCE / PRACTICAL GUIDANCE** |
| **U-6** | `AST-037` | *"Insulasi yang dipasang tanpa celah dan tidak tertekan membantu menjaga kinerja lapisan tersebut."* | `CLM-014` | `NOT_ENTAILED`: Tidak ada klaim pendukung semantik valid. | Direct translation of `CLM-014` (*"installation without voids or compressed insulation"*). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-7** | `AST-044` | *"Penerapannya perlu mengikuti detail struktur dan sistem kusen yang tersedia."* | *None* | `UNCERTAIN`: Verifier cannot establish entailment. | Prudent architectural advice for structural attachment. | **EDITORIAL INFERENCE / PRACTICAL GUIDANCE** |
| **U-8** | `AST-045` | *"Pendekatan ini lebih mudah dipertimbangkan sejak tahap desain atau renovasi besar."* | `CLM-045` | `NOT_ENTAILED`: Tidak ada klaim pendukung semantik valid. | Direct translation of `CLM-045` (*"during construction is much easier than retrofitting"*). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-9** | `AST-046` | *"Pada rumah yang sudah selesai, perubahan kecil di sekitar kusen mungkin hanya mengurangi gejala, sedangkan perubahan sistem kusen dapat membawa konsekuensi pada finishing, kedap air, dan pekerjaan dinding."* | *None* | `UNCERTAIN`: Compound assertion sub-propositions unsupported. | Real-world renovation trade-off advice; editorial practical depth. | **EDITORIAL INFERENCE / PRACTICAL GUIDANCE** |
| **U-10** | `AST-053` | *"Lihat apakah terdapat celah, bagian insulasi yang tidak terpasang rapat, atau material lain yang menembus lapisan pembatas."* | `CLM-005`, `CLM-008`, `CLM-014` | `UNCERTAIN`: Verifier cannot establish entailment. | Direct homeowner inspection guideline deriving from `CLM-005` (gaps) and `CLM-014` (voids). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-11** | `AST-054` | *"Area di sekitar jendela dan pintu sering menjadi titik perubahan material, sehingga pemeriksaannya perlu mencakup kusen, dinding, ambang, dan bagian atas bukaan."* | `CLM-005`, `CLM-006` | `UNCERTAIN`: Compound assertion sub-propositions unsupported. | Direct translation of `CLM-005`/`CLM-006` (window-to-wall junctions). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-12** | `AST-058` | *"Jika penyebabnya berupa insulasi yang berlubang atau tertekan, perbaiki pemasangannya."* | `CLM-014` | `NOT_ENTAILED`: Tidak ada klaim pendukung semantik valid. | Direct operational advice from `CLM-014` (*"without voids or compressed insulation"*). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-13** | `AST-060` | *"Pada pekerjaan renovasi, pemasangan insulasi biasanya lebih mudah ketika bagian bangunan masih terbuka."* | `CLM-045` | `NOT_ENTAILED`: Tidak ada klaim pendukung semantik valid. | Direct translation of `CLM-045` (*"insulation is hidden, and parts need to be deconstructed"*). | **FACTUALLY SUPPORTED / VERIFIER-LIMITED** |
| **U-14** | `AST-065` | *"Pada hunian di wilayah tropis, pemeriksaan setelah periode panas dan hujan dapat menjadi waktu yang praktis untuk membandingkan gejala."* | *None* | `UNCERTAIN`: Verifier cannot establish entailment. | Local cultural grounding / tropical living reality advice. | **EDITORIAL INFERENCE / PRACTICAL GUIDANCE** |
| **U-15** | `AST-076` | *"Tidak perlu langsung mengganti seluruh kusen; diagnosis yang tenang dan bertahap biasanya membantu memilih tindakan yang lebih proporsional."* | *None* | `UNCERTAIN`: Verifier cannot establish entailment. | Warm Advisory concluding tone handoff; non-claim editorial prose. | **EDITORIAL INFERENCE / ADVISORY PROSE** |

#### Summary of Unresolved Assertions:
* **8 Assertions (53.3%)** are **FACTUALLY SUPPORTED** by claims in the evidence pack, but were blocked due to cross-lingual lexical stemming gaps or compound sentence clause splitting.
* **7 Assertions (46.7%)** are **EDITORIAL INFERENCES / PRACTICAL GUIDELINES**. They represent legitimate homeowner advice and tonal handoff sentences that were captured by the assertion extractor as declarative statements, but lack an explicit supporting Wikipedia claim.
* **Correction of Previous Conclusion:** The blanket claim of *"Zero Hallucinations"* in the previous report was technically imprecise. While none of the 15 sentences are false or fabricated technical facts, 7 of them are editorial synthesis without direct pack provenance.

---

### 5.3 Audit of 10 Verified Assertions (from Actual Manuscript)

To correct the fabricated sample in the previous report, here are the actual first 10 verified assertions from `jobResult.assertionReconciliation.entries`:

1. **`AST-001` (Verified via `CLM-001`):**  
   *"Permukaan kusen aluminium yang terasa sangat panas atau dingin dapat berkaitan dengan thermal bridge, yaitu bagian bangunan yang menghantarkan panas lebih mudah daripada material di sekitarnya."*  
   **Assessment:** **TRUE POSITIVE.** Direct match for `CLM-001`.
2. **`AST-002` (Verified via `CLM-008`):**  
   *"Pada kusen, jalur penghantar ini dapat menghubungkan sisi luar dan sisi dalam bangunan sehingga perbedaan suhu lebih mudah terasa di permukaan."*  
   **Assessment:** **TRUE POSITIVE.**
3. **`AST-003` (Verified via `CLM-011`):**  
   *"Thermal bridge pada kusen aluminium terjadi ketika material yang mudah menghantarkan panas membentuk jalur terus-menerus melewati selubung bangunan."*  
   **Assessment:** **TRUE POSITIVE.** Direct match for `CLM-011`.
4. **`AST-005` (Verified via `CLM-001`):**  
   *"Aluminium termasuk material dengan daya hantar panas tinggi."*  
   **Assessment:** **TRUE POSITIVE.**
5. **`AST-006` (Verified via `CLM-010`):**  
   *"Pada konstruksi kusen, bagian aluminium dapat membentang dari sisi luar menuju sisi dalam tanpa terputus oleh lapisan pemisah termal, sehingga panas lebih mudah berpindah melalui kusen dibandingkan melalui bagian dinding yang memiliki insulasi."*  
   **Assessment:** **TRUE POSITIVE.** Direct match for `CLM-010`.
6. **`AST-007` (Verified via `CLM-002`):**  
   *"Perpindahan panas berlangsung melalui konveksi, radiasi, dan konduksi."*  
   **Assessment:** **TRUE POSITIVE.** Exact match for `CLM-002`.
7. **`AST-008` (Verified via `CLM-002`):**  
   *"Thermal bridge terutama berkaitan dengan konduksi, yaitu perpindahan panas melalui material akibat adanya perbedaan suhu di kedua sisinya."*  
   **Assessment:** **TRUE POSITIVE.** Direct match for `CLM-002`.
8. **`AST-009` (Verified via `CLM-011`):**  
   *"Jika sisi luar kusen menerima panas matahari, panas tersebut dapat merambat melalui material menuju sisi dalam."*  
   **Assessment:** **TRUE POSITIVE.**
9. **`AST-011` (Verified via `CLM-008`):**  
   *"Inilah sebabnya permukaan kusen dapat terasa sangat panas pada kondisi tertentu dan terasa dingin pada kondisi lain."*  
   **Assessment:** **TRUE POSITIVE.**
10. **`AST-012` (Verified via `CLM-002`, `CLM-011`, `CLM-015`, `CLM-018`):**  
    *"Besarnya perpindahan panas dipengaruhi oleh daya hantar panas material serta perbedaan suhu di kedua sisi kusen."*  
    **Assessment:** **TRUE POSITIVE.** Exact multi-claim entailment.

---

## 6. Task 5 — Root Cause Diagnostics & Explanations

### 6.1 How Contamination Entered the Previous Diagnostic Report
* **Disconnection from Machine-Readable Artifacts:** The previous report author did not parse `brief.json`, `prompt.json`, `result.json`, or `evidence-pack.json`. Instead, the assistant generated plausible-sounding domain content (PA66 GF25, knurled grooves, sealant netral, backer rod, 2.5–3.5x pricing) from model training memory, erroneously assuming those were the contents of `artB`.
* **Index Guessing:** When analyzing `CLM-014` and `CLM-045`, the previous author assigned these fabricated claims to the IDs without checking `pack.claim_inventory`.
* **Cascading Falsification:** This initial error cascaded into the entire 53-claim audit table, the 15 unresolved spans, and the 10 verified assertions, rendering large portions of [`RANCANGLOKA_EVIDENCE_INTEGRITY_DIAGNOSTIC.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/RANCANGLOKA_EVIDENCE_INTEGRITY_DIAGNOSTIC.md) factually invalid despite its sound high-level architectural observations.

### 6.2 Confirmed Root Causes vs. Unconfirmed Hypotheses

#### CONFIRMED:
1. **500-Character Truncation:** Confirmed in [`src/lib/editorial/source-discovery.ts:741, 884`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/source-discovery.ts#L741). Exactly **35 of 54 claims** are hard-sliced at 500 characters, cutting sentences mid-clause.
2. **Relevance Leakage of Foreign Statutes:** Confirmed in [`src/lib/article/human-quality.ts:resolveEvidenceScope`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/article/human-quality.ts). Ten foreign statutory and historical claims (`CLM-019, 025–032, 036`) passed through to the author prompt because regex filters only matched a few hardcoded names, allowing Russian gas, Dutch Bouwbesluit, German 1977 codes, and 1931 aerogel discovery to default to `UNIVERSAL_PHYSICS`.
3. **Cross-Lingual Stemming Gaps:** Confirmed in [`src/lib/editorial/claim-grounding.ts:crossLingualStemMatch`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/claim-grounding.ts). The deterministic verifier lacks translations for Indonesian building science vocabulary (`selubung bangunan` $\leftrightarrow$ `thermal envelope`, `tanpa celah / tidak tertekan` $\leftrightarrow$ `without voids / compressed`, `renovasi / masih terbuka` $\leftrightarrow$ `retrofitting / deconstructed`), triggering false `CLAIM_USAGE_ENTAILMENT_MISMATCH` errors on valid Indonesian paraphrases.
4. **Nadia Artifact Overwrite Fallback:** Confirmed in [`run-independent-e2e-validation.js:142`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/run-independent-e2e-validation.js#L142). When grounding blocked, `jobResult.finalDraft` (holding raw unrefined text) was written to `e2e-independent-kusen-nadia.md` because `nadiaResult` was `undefined`.
5. **Practical Guidance Misclassification:** Confirmed in `assertionReconciliation`. Seven practical advice and Warm Advisory sentences (`AST-016, 024, 029, 044, 046, 065, 076`) were classified as ungrounded declarative assertions because the heuristic assertion extractor cannot distinguish prescriptive advisory guidance from empirical factual claims.

#### UNCONFIRMED / REFUTED:
1. **Refuted:** The claim that `CLM-014` and `CLM-045` were about knurled grooves and price ratios. (Refuted by machine JSON data).
2. **Refuted:** The claim that 43 claims were truncated. (Refuted: exactly 35 claims are truncated).
3. **Refuted:** The claim that all 15 unresolved spans were supported by pack claims. (Refuted: 7 spans are editorial inference/advice without pack claims).

---

## 7. Implementation Recommendations Based Strictly on Verified Evidence

1. **Fix Evidence Excerpt Windowing (`source-discovery.ts`):**  
   Replace `chunk.slice(0, 500)` with a sentence-boundary-preserving window (e.g. slicing at the last period before 800–1,000 characters). This will resolve the 35 truncated claims in `artB`.
2. **Enrich Cross-Lingual Grounding Lexicon (`claim-grounding.ts`):**  
   Add exact mappings for the verified failure points:
   * `selubung` $\leftrightarrow$ `envelope`, `enclosure`
   * `pembatas` $\leftrightarrow$ `resists`, `barrier`, `boundary`
   * `dikondisikan` $\leftrightarrow$ `conditioned`
   * `tanpa celah` $\leftrightarrow$ `without voids`
   * `tidak tertekan` $\leftrightarrow$ `compressed`
   * `renovasi` $\leftrightarrow$ `retrofit`, `retrofitting`
   * `terbuka` $\leftrightarrow$ `deconstructed`, `accessible`
3. **Filter Foreign Regulatory Statutes (`human-quality.ts`):**  
   Expand `foreignJurisdictionRegex` to detect and reject: `ASHRAE`, `SNiP`, `Bouwbesluit`, `Wärmeschutzverordnung`, `EnEV`, `Building Code Clause H1`, `Part L`, and historical chemistry trivia (`Kistler`, `1931`).
4. **Distinguish Prescriptive Guidance from Empirical Assertions (`assertion-reconciliation.ts`):**  
   Enhance the assertion classifier so that sentences containing conditional advisories (*"Jika penyebabnya...", "Pilihan ini relatif...", "Penerapannya perlu..."*) and warm advisory closing remarks are classified as `PRACTICAL_GUIDANCE` or `EDITORIAL_PROSE`, preventing them from triggering `ARTICLE_ASSERTION_UNACCOUNTED`.
5. **Enforce Downstream Artifact Suppression:**  
   In trial runner scripts and `editorial-runtime.ts`, strictly prohibit writing `*-nadia.md` or `*-rina.md` whenever `jobResult.status === 'BLOCKED'`.

---

*Forensic correction report completed under strict read-only execution invariants. No source code or existing report files were modified.*  
**STATUS: STOPPED FOR OWNER REVIEW.**
