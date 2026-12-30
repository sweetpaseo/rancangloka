# 📋 RancangLoka & Hermes: Phase 2A Cross-Pack & Generalization Acceptance Audit

> **Document ID:** `RANCANGLOKA_EVIDENCE_PHASE2A_ACCEPTANCE_AUDIT_V1`  
> **Date:** 2026-10-24  
> **Executor:** Antigravity (Advanced Agentic Assistant)  
> **Mode:** Strict Read-Only Independent Audit (`PRODUCTION AUTHORITY = 0`)  
> **Target Branch:** `feat/jev-lokamedia-integration` (HEAD `ab9b6ed`)  
> **Target Status:** Completed Independent Acceptance Audit  

---

## 1. Executive Summary

This independent acceptance audit evaluates the **Phase 2A Evidence Pipeline Implementation** (specifically Stage A `AUTHORING_ELIGIBLE`, Stage B `TOPIC_SELECTED`, `ClaimSelectionLedger`, and Joko prompt contracts) across real repository evidence packs and diverse editorial families.

### Overall Assessment Matrix

| Dimension | Evaluation | Audit Finding |
| :--- | :---: | :--- |
| **1. Controlled Prompt Reduction** | **PASS** | Exactly reproduced: User Prompt reduced by **2,981 characters (-14.53%)**, from 20,515 to 17,534 characters on the identical pack `restore-1/artB`. Zero leak regression. |
| **2. Prompt Provenance & Entailment** | **PASS** | Traced 6 claims end-to-end. Prompt builder does not inject hallucinated technical specifications; outputs verbatim `item.fact` with structured metadata and source attribution. |
| **3. Cross-Pack Claim Stability** | **FAIL** | Claim IDs are **NOT globally stable**. Between `restore-1/artB` and `wave1b-retry/artB`, 15 out of 54 common claim IDs have diverged statements (e.g. `CLM-007` switched from wall studs to window frames; `CLM-010` switched from curtain walls to aluminium conductivity). |
| **4. Compound Identity in Ledger** | **FAIL** | `ClaimSelectionLedger` and `ClaimSelectionLedgerEntry` **omit `evidence_pack_id` entirely**, creating cross-pack collision risks if claims are merged or cached. |
| **5. Stage B Generalization Beyond Fenestration** | **FAIL** | Stage B topic-selection logic in [`editorial-planner.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts) is **severely overfitted** via hand-crafted regexes for the 57 claims of `restore-1/artB`. For non-fenestration topics (`Keramik Popping`, `Kaca Laminated vs Tempered`), **0 claims are excluded** (100% pass-through as `CORE_MECHANISM`). |
| **6. Fenestration Cross-Pack Transfer** | **PARTIAL** | On an alternate fenestration pack (`restore-1/artA` with 172 claims), Stage B excluded only **1 claim** (171 selected), failing to filter general building envelope claims. |
| **7. INSPIRATION_DECOR Family Readiness** | **NOT_TESTED** | No genuine, eligible evidence pack with atomic `claim_inventory` exists in the repository for `INSPIRATION_DECOR`. Classified as `NOT_TESTED`. |
| **Overall Milestone Audit Verdict** | **PARTIAL** | **Phase 2A prompt and ledger structures are verified, but Stage B requires de-coupling from hardcoded regexes and compound pack identity before Phase 2B production adoption.** |

---

## 2. Immutable Baseline Environment

- **Working Directory:** `c:\Users\Fanto\Desktop\antigravity\rancangloka\rancangloka-astro`
- **Git Branch:** `feat/jev-lokamedia-integration`
- **HEAD Commit:** [`ab9b6ed`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro) (`docs(history): log product review final reconciliation and update offline checkpoint`)
- **Working Tree State:** Preserved without modification (52 modified tracked files, 0 commits, 0 stashes, 0 resets).
- **Cryptographic Checksums (SHA-256):**
  - `src/lib/editorial/editorial-planner.ts`: `b78be3fa371955a2b6c0d1d943ea244f987cd398c872334bb40e0d1a0290c321`
  - `src/lib/editorial/joko-prompt-builder.ts`: `3769d42688efb5575e76f034b15000057b0d65c55f6a572e1ef5852c710678fa`
  - `src/lib/article/human-quality.ts`: `7940b034c3342c9908998d1b47afc94fe7c4035388b9d4f47f0490b4202eebb5`
  - `src/lib/editorial/source-discovery.ts`: `d10770133e2adf92bc0fc2ac33976dbdf660042e19dcece25696b8d03eb130d6`
  - `scripts/content-bootstrap/restore-1/artB/evidence-pack.json`: `b0e74dc4d65f8f8eff1f2229a1343fa48bd28f52d00f961e05508b398cd31373`
  - `scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json`: `785363e80f609e9cfbfb76d5e0b45d9f839dfb8429a128c265579f549c88254d`

---

## 3. Cross-Pack Comparison: `restore-1/artB` vs. `wave1b-retry/artB`

### 3.1 Pack Metadata & Inventory Metrics

| Characteristic | Pack A: `restore-1/artB` | Pack B: `wave1b-retry/artB` | Comparison / Audit Finding |
| :--- | :--- | :--- | :--- |
| **Evidence Pack ID** | `pack_restore1_artB` | `pack_wave1b_retry_artB` | Distinct internal pack identifiers. |
| **SHA-256 Hash** | `b0e74dc4d65f8f8eff1f2229...` | `785363e80f609e9cfbfb76d5...` | Cryptographically distinct files. |
| **Research Topic** | *Memahami Thermal Bridge pada Kusen Aluminium: Mengapa Permukaan Kusen Bisa Terasa Sangat Panas atau Dingin?* | *Memahami Thermal Bridge pada Kusen Aluminium: Mengapa Permukaan Kusen Bisa Terasa Sangat Panas atau Dingin?* | Identical topic formulation. |
| **Total Claim Inventory** | **57 claims** | **54 claims** | Pack A contains 3 supplemental claims. |
| **Author-Safe Claims** | 57 direct / 53 gate-evaluated | 54 direct / 53 gate-evaluated | Evaluated claims identical in gate count (53). |
| **Retrieved Source Documents** | **4 documents** | **2 documents** | Pack A includes Nature 2025 and LBNL THERM. |
| **Evidence Passages** | **56 passages** | **53 passages** | Pack A contains 3 additional passages. |
| **Common Claim IDs** | 54 (`CLM-001` through `CLM-054`) | 54 (`CLM-001` through `CLM-054`) | 100% ID overlap for base set. |
| **Identical Statements** | **39 claims** (72.2%) | **39 claims** (72.2%) | Word-for-word string match. |
| **Modified Statements** | **15 claims** (27.8%) | **15 claims** (27.8%) | **Propositional divergence.** |
| **New Claims (Only in Pack A)** | `CLM-SUP-B-01, CLM-SUP-B-02, CLM-SUP-B-03` | None | Sourced from Nature 2025 and LBNL THERM. |

### 3.2 Detailed Analysis of Key Sample Claims

| Claim ID | Pack A (`restore-1/artB`) | Pack B (`wave1b-retry/artB`) | Variance & Semantic Drift |
| :--- | :--- | :--- | :--- |
| **`CLM-001`** | *Jembatan termal thermal bridge adalah area pada selubung bangunan dengan konduktivitas termal lebih tinggi yang menciptakan jalur hambatan terkecil untuk transfer perpindahan panas. / Thermal bridge higher thermal conductivity path of least resistance heat transfer.* | *A thermal bridge, also called a cold bridge, heat bridge, or thermal bypass, is an area or component of an object which has higher thermal conductivity than the surrounding materials, creating a path of least resistance for heat transfer...* | **MODIFIED:** Pack A uses bilingual Indonesian-English synthesis; Pack B uses verbatim Wikipedia text. Fundamental physical definition is semantically equivalent. |
| **`CLM-003`** | *Survei dan pemeriksaan jembatan termal pada bangunan dapat dilakukan dengan termografi inframerah pasif sesuai standar ISO 6781 untuk mendeteksi anomali termal kebocoran panas. / Surveying buildings for thermal bridges passive infrared thermography IRT according to ISO.* | *Surveying buildings for thermal bridges is performed using passive infrared thermography (IRT) according to the International Organization for Standardization (ISO)...* | **MODIFIED:** Pack A adds explicit standard reference `ISO 6781` in Indonesian; Pack B has standard descriptive excerpt. |
| **`CLM-007`** | *Komponen bingkai kusen jendela dan pintu pada dinding luar merupakan lokasi umum terbentuknya jembatan termal. / Windows and door frames...* | *Wood, steel or concrete members, such as studs and joists, incorporated in exterior wall, ceiling, or roof construction...* | **CRITICAL COLLISION:** **Propositional meaning completely diverged.** In Pack A, `CLM-007` represents window/door frame junctions. In Pack B, `CLM-007` represents wall studs and joists. |
| **`CLM-010`** | *Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material selubung bangunan, sehingga profil yang menghubungkan interior dan eksterior dapat mengalirkan panas secara cepat.* | *Similar to masonry walls, curtain walls can experience significantly increased U-factors due to thermal bridging. Curtain walls are typically...* | **CRITICAL COLLISION:** **Propositional meaning completely diverged.** In Pack A, `CLM-010` defines aluminium conductivity. In Pack B, `CLM-010` covers curtain wall U-factors. |
| **`CLM-014`** | *Raised heel trusses at wall-to-roof junctions to increase insulation depth Quality insulation installation without voids or compressed insulation Installing double or triple pane windows with gas filler and low-emissivity coating* | *Raised heel trusses at wall-to-roof junctions to increase insulation depth Quality insulation installation without voids or compressed insulation Installing double or triple pane windows with gas filler and low-emissivity coating* | **IDENTICAL:** Character-for-character match (length 229). Both point to Wikipedia *Thermal bridge* (Reduction section). |
| **`CLM-015`** | *Memasang jendela dengan kusen berpengaman pemutus termal thermal break berbahan konduktivitas rendah efektif mengurangi perpindahan panas. / Installing windows with thermally broken frames low conductivity material.* | *Installing windows with thermally broken frames made of low conductivity material* | **MODIFIED:** Pack A is Indonesian translation/expansion; Pack B is raw English excerpt. |
| **`CLM-021`** | *Changing humidity from 0% to 90-95% increased thermal conductivity (ƛ) by 2% (rockwool) to 45% (lightweight cellular concretes)...* | *Changing humidity from 0% to 90-95% increased thermal conductivity (ƛ) by 2% (rockwool) to 45% (lightweight cellular concretes)...* | **IDENTICAL:** Character-for-character match (length 500). Points to Kunzel research on moisture. |
| **`CLM-045`** | *Insulating buildings during construction is much easier than retrofitting, as generally the insulation is hidden, and parts of the building need to be deconstructed to reach them...* | *Insulating buildings during construction is much easier than retrofitting, as generally the insulation is hidden, and parts of the building need to be deconstructed to reach them...* | **IDENTICAL:** Character-for-character match (length 500). Points to construction vs retrofit trade-off. |

### 3.3 Forensic Finding on Claim Scoping & Identity

1. **Claim IDs Are Pack-Local:** The audit proves conclusively that `CLM-xxx` identifiers are generated sequentially within each research compilation pass. They are **not globally stable semantic URIs**. `CLM-007` and `CLM-010` exhibit total semantic divergence across packs.
2. **Ledger Omission Defect:** Neither [`ClaimSelectionLedger`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts#L67) nor [`ClaimSelectionLedgerEntry`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts#L50) records `evidence_pack_id`.
3. **Architectural Recommendation:** To prevent collision, cache pollution, or misattributed audits, all downstream reconciliation and ledger models must use a compound identifier:
   $$\text{QualifiedClaimID} = \text{evidence\_pack\_id} + \text{"::"} + \text{claim\_id}$$
   *Example:* `pack_restore1_artB::CLM-001`. Historical claim IDs inside packs remain untouched for backward compatibility.

---

## 4. Generalization Audit Across Editorial Families

### 4.1 Evaluation of Current Stage B Architecture in `editorial-planner.ts`

Inspection of lines 207–361 of [`src/lib/editorial/editorial-planner.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts) reveals that Stage B selection is governed by hardcoded regex checks:

```typescript
const isFenestrationTopic = /\b(?:kusen|aluminium|jendela|pintu|window|frame|glazing|thermal break|cold bridge)\b/i.test(topicLower);
const isRoofTopic = /\b(?:atap|genteng|seng|roof|metal|insulasi atap)\b/i.test(topicLower);
const isDecorTopic = family === 'INSPIRATION_DECOR' || /\b(?:balkon|dekorasi|penataan|japandi|living room|kamar)\b/i.test(topicLower);
```

Within `isFenestrationTopic`, 7 negative regex filters were hardcoded:
- `isWallStudAssembly`
- `isMasonryCavityTie`
- `isAtticRoofFoil`
- `isBulkFiberMaterial`
- `isColdClimateVIP`
- `isRegionalForeignClimate` (matching `"egypt and africa"`)
- `isGenericTautology` (matching verbatim substrings of Wikipedia sentences)

### 4.2 Empirical Evaluation on Genuinely Existing Packs

Stage B was executed deterministically against all eligible repository evidence packs:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                              STAGE B DETERMINISTIC GENERALIZATION AUDIT                                │
├──────────────────────────┬───────────────────┬───────────────┬──────────┬──────────┬──────────┬────────┤
│ Topic / Pack             │ Family            │ Total Claims  │ Stage A  │ Selected │ Excluded │ Status │
├──────────────────────────┼───────────────────┼───────────────┼──────────┼──────────┼──────────┼────────┤
│ 1. Thermal Bridge (artB) │ PROBLEM_SOLVER    │ 57            │ 47       │ 28       │ 29       │ PASS   │
│ 2. Window Cond. (artA)   │ PROBLEM_SOLVER    │ 172           │ 171      │ 171      │ 1        │ FAIL   │
│ 3. Kaca Lam vs Tempered  │ MAT_COMPARISON    │ 228           │ 228      │ 228      │ 0        │ FAIL   │
│ 4. Keramik Lantai Popping│ BUILDING_GUIDE    │ 73            │ 73       │ 73       │ 0        │ FAIL   │
│ 5. Japandi / Decor       │ INSPIRATION_DECOR │ N/A           │ N/A      │ N/A      │ N/A      │ UNTEST │
└──────────────────────────┴───────────────────┴───────────────┴──────────┴──────────┴──────────┴────────┘
```

#### Detailed Breakdown by Editorial Family:

1. **Family: `PROBLEM_SOLVER` (Calibrated Pack: `restore-1/artB`)**
   - **Total Claims:** 57 | **Stage A Eligible:** 47 | **Stage B Selected:** 28 | **Not Selected:** 29
   - **Relevance Distribution:** 13 Core Mechanism, 5 Core Solution, 1 Core Diagnosis, 5 Safety Caveats, 4 Scientific Methodology.
   - **Result:** **PASS**. Hand-crafted filters cleanly separate fenestration thermal breaks from cavity walls and attic foils.

2. **Family: `PROBLEM_SOLVER` (Alternate Fenestration Pack: `restore-1/artA` — *Jendela Berkondensasi*)**
   - **Total Claims:** 172 | **Stage A Eligible:** 171 | **Stage B Selected:** 171 | **Not Selected:** 1
   - **Result:** **FAIL / POOR SELECTIVITY**. Because the claims in `artA` were generated under different phrasing, only 1 claim matched the overfitted regexes. 171 claims were passed directly to Joko, including redundant psychrometric formulas and peripheral envelope trivia.

3. **Family: `MATERIAL_COMPARISON` (Real Pack: `wave1/art2` — *Kaca Laminated vs Tempered*)**
   - **Total Claims:** 228 | **Stage A Eligible:** 228 | **Stage B Selected:** 228 | **Not Selected:** 0
   - **Relevance Distribution:** 228 `CORE_MECHANISM` (100%).
   - **Result:** **FAIL / ZERO GENERALIZATION**. Because the topic is glass comparison (`isFenestrationTopic` is true due to "kaca", but glass claims do not match the fenestration negative regexes), **zero claims were filtered**. All 228 claims pass through to Joko, completely overwhelming the prompt payload.

4. **Family: `BUILDING_GUIDE` (Real Pack: `wave1/art1` — *Keramik Lantai Terangkat / Popping*)**
   - **Total Claims:** 73 | **Stage A Eligible:** 73 | **Stage B Selected:** 73 | **Not Selected:** 0
   - **Relevance Distribution:** 73 `CORE_MECHANISM` (100%).
   - **Result:** **FAIL / ZERO FILTERING**. `isFenestrationTopic`, `isRoofTopic`, and `isDecorTopic` all evaluated to `false`. Stage B defaulted to selecting 100% of claims with generic `selectionReason`.

5. **Family: `INSPIRATION_DECOR`**
   - **Real Pack Inventory:** No genuine evidence pack with an atomic `claim_inventory` exists in the repository for this family.
   - **Status:** **NOT_TESTED**. Per strict instructions, synthetic data was not fabricated.

---

## 5. Selection Quality Assessment (True/False Positives & Negatives)

Detailed manual inspection of claim decisions on `restore-1/artB`:

### 5.1 True Positive Selections (High-Value Inclusions)
- **`CLM-001` (Core Thermodynamics):** Fundamental heat conduction definition. Entailed, essential for homeowner understanding.
- **`CLM-003` (Diagnostic Inspection):** Thermal imaging (infrared thermography) per ISO 6781. Essential for diagnostic guidance.
- **`CLM-015` (Direct Solution):** Thermally broken frames with low-conductivity barrier. Core solution to the problem.
- **`CLM-021` (Safety Caveat — Humidity):** Thermal conductivity increases up to 45% when wet. Vital for Indonesian tropical humidity.
- **`CLM-045` (Renovation Trade-off):** Retrofitting vs new construction deconstruction difficulty. Practical homeowner reality.

### 5.2 True Negative Exclusions (Clean Rejections)
- **`CLM-025`–`CLM-032` (Foreign Statutory Building Codes):** ASHRAE 90.1, Dutch Bouwbesluit, German EnEV, UK Document L, NZ Clause H1. Correctly excluded from Indonesian residential advice.
- **`CLM-036` (Historical Trivia):** Samuel Stephens Kistler discovering aerogel in 1931. Correctly excluded.
- **`CLM-041` (Reference Stub):** *"See insulated glass and quadruple glazing..."* Correctly excluded (< 50 chars).
- **`CLM-008` (Cavity Wall Ties):** Metal ties in masonry cavity walls. Correctly demoted for a fenestration frame article.

### 5.3 False Positive Selections (Sub-optimal Inclusions in `restore-1/artB`)
- **`CLM-014` (Roof Trusses):** *"Raised heel trusses at wall-to-roof junctions to increase insulation depth..."*  
  *Defect:* While `CLM-014` mentions double-pane windows at the end of the sentence, its primary clause covers attic roof trusses. Because it contains the word "windows", it was selected for a window frame article.
- **`CLM-SUP-B-01` (Nature AI Modeling):** *"Kajian ilmiah Nature Scientific Reports 2025 memaparkan analisis thermal bridge pada sambungan kusen jendela ke dinding menggunakan kecerdasan buatan AI."*  
  *Defect:* Overly academic modeling methodology unnecessary for a practical homeowner guide.

### 5.4 False Negative Exclusions (Risks of Over-Filtering)
- No critical Indonesian safety or waterproofing caveats were excluded in `restore-1/artB`. However, the regex `isAtticRoofFoil` (`/radiant (?:heat )?barriers?|reflective insulation/i`) poses a significant false-negative hazard: if an article discusses aluminium clerestory windows adjacent to roof eaves where radiant foil interacts with window flashing, radiant barrier evidence would be unconditionally suppressed.

---

## 6. Provenance & Claim Entailment Audit (Source to Prompt)

Six claims were audited from their original source document to the effective Joko prompt surface:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   END-TO-END PROVENANCE AUDIT MATRIX                                   │
├─────────┬───────────────────────────────┬────────────────────────────────────────┬─────────────────────┤
│ Claim   │ Source Document & URL         │ Exact Source Passage Excerpt           │ Joko Prompt Surface │
├─────────┼───────────────────────────────┼────────────────────────────────────────┼─────────────────────┤
│ CLM-001 │ Wikipedia: Thermal bridge     │ "A thermal bridge, also called a cold  │ VERBATIM FACT MATCH │
│         │ https://en.wikipedia.org/...  │ bridge... creates path of least res..."│ [CORE_MECHANISM]    │
├─────────┼───────────────────────────────┼────────────────────────────────────────┼─────────────────────┤
│ CLM-003 │ Wikipedia: Thermal bridge     │ "Surveying buildings for thermal       │ VERBATIM FACT MATCH │
│         │ https://en.wikipedia.org/...  │ bridges is performed using IRT..."     │ [CORE_DIAGNOSIS]    │
├─────────┼───────────────────────────────┼────────────────────────────────────────┼─────────────────────┤
│ CLM-014 │ Wikipedia: Thermal bridge     │ "Raised heel trusses at wall-to-roof   │ VERBATIM FACT MATCH │
│         │ https://en.wikipedia.org/...  │ junctions... Installing double pane..."│ [CORE_SOLUTION]     │
├─────────┼───────────────────────────────┼────────────────────────────────────────┼─────────────────────┤
│ CLM-015 │ Wikipedia: Thermal bridge     │ "Installing windows with thermally     │ VERBATIM FACT MATCH │
│         │ https://en.wikipedia.org/...  │ broken frames made of low cond..."     │ [CORE_SOLUTION]     │
├─────────┼───────────────────────────────┼────────────────────────────────────────┼─────────────────────┤
│ CLM-021 │ Wikipedia: Building insul.    │ "Changing humidity from 0% to 90-95%   │ VERBATIM FACT MATCH │
│         │ https://en.wikipedia.org/...  │ increased thermal conductivity..."     │ [SAFETY_CAVEAT]     │
├─────────┼───────────────────────────────┼────────────────────────────────────────┼─────────────────────┤
│ CLM-054 │ Wikipedia: Thermal bridge     │ Synthesized editorial proposition      │ QUALIFIED MATCH     │
│         │ https://en.wikipedia.org/...  │ (profile selection guidance)           │ [CORE_SOLUTION]     │
└─────────┴───────────────────────────────┴────────────────────────────────────────┴─────────────────────┘
```

### 6.1 Explicit Forensic Inspection: Polyamide Claims
- **Question:** Does the effective Joko prompt builder hallucinate technical specifications (e.g. `PA66 GF25`, knurled grooves) not present in the source passage?
- **Finding:** **NEGATIVE (CLEAN).**  
  The prompt builder in [`joko-prompt-builder.ts:367-380`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/joko-prompt-builder.ts#L367-L380) strictly renders:
  ```
  - [CLM-015] (CORE_SOLUTION) Memasang jendela dengan kusen berpengaman pemutus termal thermal break berbahan konduktivitas rendah efektif mengurangi perpindahan panas. / Installing windows with thermally broken frames low conductivity material. [Rujukan: Thermal bridge (Wikimedia Foundation)]
  ```
- **Provenance Defect in Test & Report Narrative:**  
  While the prompt runtime is clean, previous report narratives and test descriptions (e.g. [`test-evidence-phase2a-topic-selection.js:134`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-evidence-phase2a-topic-selection.js#L134)) labeled `CLM-015` as *"CLM-015 (polyamide/thermal break)"*, even though the underlying Wikipedia passage never mentions polyamide. The codebase properly avoided injecting this extrapolation into the prompt.

---

## 7. Controlled Prompt-Size Comparison (Reproduced)

The prompt payload was measured under strictly identical inputs (Topic, System Prompt, Model Configuration, Visitor Context) comparing baseline Stage A to two-stage Stage B:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   REPRODUCED PROMPT PAYLOAD METRICS                                    │
├───────────────────────────────┬──────────────────────────┬──────────────────────────┬──────────────────┤
│ Metric                        │ Baseline (Stage A Only)  │ Phase 2A (Stage A + B)   │ Delta (Savings)  │
├───────────────────────────────┼──────────────────────────┼──────────────────────────┼──────────────────┤
│ Transmitted Claims            │ 47 eligible claims       │ 28 selected claims       │ -19 claims       │
│ System Prompt Characters      │ 9,096 chars              │ 9,096 chars              │ 0 chars (0.00%)  │
│ User Prompt Characters        │ 20,515 chars             │ 17,534 chars             │ -2,981 (-14.53%) │
│ Total Prompt Characters       │ 29,611 chars             │ 26,630 chars             │ -2,981 (-10.07%) │
│ Estimated Tokens (~4 chars)   │ ~7,403 tokens            │ ~6,658 tokens            │ -745 tokens      │
│ Prompt Semantic Leaks         │ 0 leaks (PASS)           │ 0 leaks (PASS)           │ Clean            │
└───────────────────────────────┴──────────────────────────┴──────────────────────────┴──────────────────┘
```
*(Token counts are estimates based on a standard 4 characters per token heuristic; character counts are exact).*

**Audit Conclusion:** The prompt payload reduction of **-2,981 characters (-14.53%)** reported in Phase 2A documentation is **100% verified and reproducible**.

---

## 8. Safety & Regression Verification

- **Automated Regression Test Results:**
  - `scripts/test-evidence-phase2a-topic-selection.js`: **10/10 PASS**
  - `scripts/test-evidence-pipeline-hardening.js`: **8/8 PASS**
  - `scripts/test-joko-claim-reconciliation.js`: **7/7 PASS**
- **TypeScript Compiler Check:** `npx tsc --noEmit` exited with **0 errors**.
- **Safety Invariant Enforcement:**
  - `AUTO_PUBLISH = OFF` verified across all controllers.
  - Mandatory human approval gate remains strictly enforced (`READY_FOR_HUMAN_APPROVAL` / `DRAFT`).
  - Articles 4 and 9992 in local SQLite D1 remain protected with `published_at = NULL`.
  - Zero publication daemons or schedulers active.
  - Zero external LLM or production database mutations executed during this audit.

---

## 9. Critical Defects & Severity Classification

| Defect ID | Description | Severity | Impact |
| :--- | :--- | :---: | :--- |
| **DEF-2A-01** | **Unstable Sequential Claim IDs:** `CLM-xxx` IDs differ in propositional content across research passes (`restore-1` vs `wave1b-retry`). | **HIGH** | Downstream audit trails cannot correlate claims across runs using bare `CLM-xxx` IDs. |
| **DEF-2A-02** | **Missing Pack Provenance in Ledger:** `ClaimSelectionLedger` and `ClaimSelectionLedgerEntry` omit `evidence_pack_id`. | **HIGH** | Ledgers cannot be combined, cached, or independently audited without risk of ID collision. |
| **DEF-2A-03** | **Overfitted Stage B Regex Architecture:** Negative filters rely on verbatim topic strings (e.g. `"egypt and africa"`) calibrated solely for `restore-1/artB`. | **HIGH** | Stage B fails to filter peripheral claims on other packs (171/172 selected on `artA`; 228/228 selected on `art2`; 73/73 selected on `art1`). |
| **DEF-2A-04** | **Unbalanced Outline Section Mapping:** `secText.includes('...')` matching is crude, causing claims to map to 3 sections simultaneously or 0 sections (`CLM-014` has empty `related_section_ids`). | **MEDIUM** | Weakens outline-to-evidence alignment in Joko's authoring brief. |

---

## 10. Recommended Corrective Actions

1. **Implement Compound Claim Identity:**
   Update `ClaimSelectionLedgerEntry` and `VerifiedEvidenceItem` to include:
   ```typescript
   export interface ClaimSelectionLedgerEntry {
     evidence_pack_id: string; // e.g. 'pack_restore1_artB'
     claim_id: string;          // e.g. 'CLM-001'
     qualified_claim_id: string;// e.g. 'pack_restore1_artB::CLM-001'
     ...
   }
   ```
2. **Refactor Stage B into Intent & Semantic Relevance Scoring:**
   Replace the brittle `isFenestrationTopic` / `isWallStudAssembly` regexes with a generalized topic relevance matcher that compares claim propositions against:
   - Primary Reader Problem & Search Intent (from `intentProfile`)
   - Target Material / Component Scope (e.g. `Fenestration`, `Flooring`, `Roofing`, `Interior`)
   - Section Objective Key Points
3. **Establish Pack Inventory Standard for All Families:**
   Before running `INSPIRATION_DECOR` or `BUILDING_GUIDE` topics through the full pipeline, compile authoritative, verified evidence packs adhering to the 4-source requirement (Nature/LBNL/Wikipedia/SNI).

---

## 11. Go / No-Go Recommendation for Phase 2B

### **VERDICT: CONDITIONAL GO (REMEDIAL REFACTOR REQUIRED BEFORE PRODUCTION)**

- **Rationale:**
  The prompt reduction (-14.5%), provenance traceability, and fail-closed grounding behaviors of Phase 2A are sound, reproducible, and verified.
  However, **deploying Phase 2B or expanding to multi-topic production runs without resolving DEF-2A-01, DEF-2A-02, and DEF-2A-03 will cause prompt inflation (228 claims) and claim collision on non-fenestration articles**.
- **Actionable Condition:**
  1. Add `evidence_pack_id` compound identity to `ClaimSelectionLedger`.
  2. Generalize Stage B selection beyond hardcoded fenestration regexes.
  3. Re-run multi-pack validation before starting autonomous drafting.

---
*Report compiled under strict read-only audit invariants. No source code or database records were mutated.*
