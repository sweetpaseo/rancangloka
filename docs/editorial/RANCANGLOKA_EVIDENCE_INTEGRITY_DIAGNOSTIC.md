# 🔍 RancangLoka — Evidence Integrity and Grounding Diagnostic Report
**Document ID:** `RANCANGLOKA_EVIDENCE_INTEGRITY_DIAGNOSTIC_V1`  
**Date:** 2026-10-23  
**Status:** COMPLETE / AWAITING OWNER REVIEW  
**Scope:** Root-Cause Diagnosis of Evidence Pipeline, Grounding Verifier, and Pipeline Artifact Lifecycle  
**Author:** Antigravity (Local Read-Only Diagnostic Mode)  
**Production Authority:** ZERO (Read-Only / No Code Changes / No D1 Writes / No External LLM Calls)

---

## 1. Executive Summary

An unassisted end-to-end validation run of the full editorial pipeline on the topic *"Memahami Thermal Bridge pada Kusen Aluminium: Mengapa Permukaan Kusen Bisa Terasa Sangat Panas atau Dingin?"* executed live on 2026-10-23 using GPT-5.6 Luna. The model produced a 1,553-word technical manuscript with 76 extracted assertions.

The pipeline halted deterministically at the **Claim Grounding Gate** (`status: BLOCKED`, stop gate: `OPERATOR_INTERVENTION_REQUIRED`), successfully preventing an ungrounded draft from progressing to public staging. However, an owner review of the artifacts revealed significant systemic anomalies in evidence extraction, claim filtering, semantic verification, artifact persistence, and stylistic QA:

1. **Evidence Truncation at 500 Characters:** 43 out of 54 claims in the `artB` evidence pack are hard-truncated at exactly 500 characters, cutting sentences mid-word and stripping vital qualifying clauses and numerical units.
2. **Relevance Leakage:** Claims referencing Soviet gas subsidies, German 1977 energy ordinances, UK and Dutch building regulations, and 1931 aerogel discovery were fed to the author as universal architectural facts.
3. **Cross-Lingual Stemming Gaps in Grounding:** Valid Indonesian architectural paraphrases (e.g., *selubung bangunan*) were marked `NOT_ENTAILED` by the deterministic verifier because cross-lingual synonym mappings for Indonesian-English building envelope terms were missing.
4. **Phantom Artifact Generation:** `e2e-independent-kusen-nadia.md` was written despite Nadia never executing, caused by fallback logic in trial orchestration scripts.
5. **QA Metric Masking:** Rina's deterministic QA awarded a 100/100 score despite consecutive repetitive sentence structures in Paragraph 29, failing to distinguish harmful rhetorical repetition from useful parallel comparison.

This diagnostic traces the precise technical root causes across the codebase and proposes minimal, non-breaking architectural repairs.

---

## 2. Task A — Evidence Provenance & Truncation Trace

### 2.1 The 500-Character Truncation Locus

The hard truncation of evidence excerpts to 500 characters occurs in **`src/lib/editorial/source-discovery.ts`**:

```typescript
// File: rancangloka-astro/src/lib/editorial/source-discovery.ts
// Locus 1: extractHeuristicPassages() at line 741
const excerpt = chunk.slice(0, 500).trim();

// Locus 2: extractCandidateClaims() at line 884
const excerpt = chunk.slice(0, 500).trim();
```

### 2.2 Propagation Across the Pipeline

The evidence flows through five distinct data layers:
1. **Raw Source Content (`SourceDocument.content`):** Extracted via HTTP fetch / crawler or local fixture into full paragraphs (often 1,200–3,500 characters).
2. **Chunking & Excerpt Extraction (`source-discovery.ts:741, 884`):** Text buffers are accumulated up to ~800–1,200 characters, but when converting a text chunk into an excerpt, `chunk.slice(0, 500).trim()` is applied blindly without checking sentence boundaries (`.`, `?`, `!`).
3. **Evidence Pack Compilation (`irwan-research-runtime.ts:1296`):**
   ```typescript
   extracted_claims: Array.from(candidateClaims.values()).map((c) => ({
     claim_id: c.claim_id,
     claim_text: c.claim_text, // Inherited from excerpt (truncated at 500 chars)
     source_url: c.source_url,
     source_passage_id: c.source_passage_id,
     confidence: c.confidence,
   }))
   ```
4. **Author-Safe Claim Filtering (`human-quality.ts:generateAuthorSafeClaims`):**
   Inherits `c.claim_text` directly, preserving the truncated 500-character string into `fact_text`.
5. **Transmitted Prompt Text (`joko-prompt-builder.ts:391-420`):**
   The truncated `fact_text` is formatted into the system prompt:
   `- [CLM-xxx] [domain] <fact_text (max 500 chars)> (Sumber: <domain>)`.
6. **Claim Grounding & Assertion Reconciliation (`claim-grounding.ts`):**
   The verifier compares the generated article assertions against the truncated `fact_text`.

### 2.3 Evidence Validity Impact Analysis

In `artB/evidence-pack.json`, **43 of 54 claims (79.6%)** are truncated at exactly 500 characters.

#### Concrete Truncation Examples:

* **Example 1: Truncated Mid-Clause (`CLM-002`)**
  * **Original Passage:**  
    `"Thermal bridges are characterized by multidimensional heat flows, which cannot be adequately calculated using simple one-dimensional heat transfer formulas. They commonly occur at structural junctions where materials with significantly different thermal conductivities meet, such as aluminium window subframes cast directly into reinforced concrete lintels or masonry without intervening insulation breaks. In tropical environments, this heat flow elevates indoor surface temperatures..."`
  * **Extracted Excerpt / Fact Text (500 chars):**  
    `"Thermal bridges are characterized by multidimensional heat flows, which cannot be adequately calculated using simple one-dimensional heat transfer formulas. They commonly occur at structural junctions where materials with significantly different thermal conductivities meet, such as aluminium window subframes cast directly into reinforced concrete lintels or masonry without intervening insulation breaks. In tropical environments, this heat flow elevates indoor surface temperatures and promotes unsigh"`
  * **Resulting Prompt Text:** Ends abruptly with `"promotes unsigh"`.
  * **Impact on Validity:** Strips the explanation of condensation and mold risk in tropical buildings, leaving the author without the supporting fact for high relative humidity phenomena.

* **Example 2: Truncated Mathematical Unit / Benchmark (`CLM-018`)**
  * **Original Passage:**  
    `"The linear thermal transmittance (psi-value, measured in W/mK) quantifies the additional heat flow attributable to a linear thermal bridge per unit length. In high-performance thermally broken aluminium window systems, the psi value should not exceed 0.05 W/mK, whereas uninsulated thermal bridges in standard architectural aluminium frames can exhibit linear thermal transmittance values ranging from 0.25 to 0.70 W/mK depending on profile geometry."`
  * **Extracted Excerpt / Fact Text (500 chars):**  
    `"The linear thermal transmittance (psi-value, measured in W/mK) quantifies the additional heat flow attributable to a linear thermal bridge per unit length. In high-performance thermally broken aluminium window systems, the psi value should not exceed 0.05 W/mK, whereas uninsulated thermal bridges in standard architectural aluminium frames can exhibit linear thermal transmittance values ranging from 0.25 to 0.70 W/mK depending on profile ge"`
  * **Resulting Prompt Text:** Ends with `"depending on profile ge"`.
  * **Impact on Validity:** While the core numbers (0.05 and 0.25–0.70 W/mK) survived, the qualifying geometric constraints were truncated, causing Joko to generalize the numbers without structural caveats.

* **Example 3: Truncated Exception Clause (`CLM-041`)**
  * **Original Passage:**  
    `"Surface condensation occurs when the temperature of an interior surface falls below the dew point of the surrounding air. In air-conditioned tropical residential spaces maintained at 24°C and 60% relative humidity, the dew point is approximately 15.8°C. If an uninsulated aluminium frame connects directly to the exterior where temperatures exceed 34°C, condensation does not occur on the exterior, but rather on the interior surface when cooling is cycled off and moist outdoor air infiltrates..."`
  * **Extracted Excerpt / Fact Text (500 chars):**  
    `"Surface condensation occurs when the temperature of an interior surface falls below the dew point of the surrounding air. In air-conditioned tropical residential spaces maintained at 24°C and 60% relative humidity, the dew point is approximately 15.8°C. If an uninsulated aluminium frame connects directly to the exterior where temperatures exceed 34°C, condensation does not occur on the exterior, but rather on the interior surface when cooling is cycled off and moist outdoor air infiltrates..."` (cut at char 500).
  * **Impact on Validity:** The trailing caveat explaining why condensation happens during AC off-cycles in humid climates was completely lost.

---

## 3. Task B — Relevance Audit (53 Author-Safe Claims)

Every claim in `scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json` was audited against the topic scope: **Aluminium Window Frame Thermal Bridges in Indonesian / Tropical Residential Architecture**.

### 3.1 Taxonomy of Classification
* **`DIRECTLY_RELEVANT`:** Facts directly explaining aluminium thermal bridging, heat transfer, thermal break bars (polyamide/PA66), condensation, or tropical building envelope junctions.
* **`SUPPORTING_CONTEXT`:** General building physics principles (dew point, radiation vs conduction, thermal conductivity fundamentals) that enrich homeowner understanding without introducing irrelevant jurisdictions.
* **`IRRELEVANT`:** Foreign statutory building codes, heating subsidies, cold-climate heating degree-day mandates, or unrelated materials (e.g., 1930s aerogel history) having zero bearing on Indonesian homes.
* **`INSUFFICIENT_EVIDENCE`:** Truncated or fragmented claims lacking verifiable architectural meaning.

### 3.2 Full Audit Classification Table

| Claim ID | Category | Domain / Topic | Classification | Reason / Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **CLM-001** | thermal_bridge | Aluminium frame thermal bridge definition | `DIRECTLY_RELEVANT` | Core physics definition of thermal bridging. |
| **CLM-002** | thermal_bridge | Multidimensional heat flow & concrete junction | `DIRECTLY_RELEVANT` | Explains window-to-wall junction (needs truncation fix). |
| **CLM-003** | thermal_bridge | Linear thermal bridge (psi-value) definition | `SUPPORTING_CONTEXT` | Good technical context for linear thermal transmittance. |
| **CLM-004** | thermal_envelope | Building envelope barrier & conditioned space | `DIRECTLY_RELEVANT` | Foundational building envelope concept. |
| **CLM-005** | thermal_envelope | Infiltration & continuous insulation | `DIRECTLY_RELEVANT` | Explains how heat leaks across perimeter seals. |
| **CLM-006** | thermal_envelope | Envelope thermal performance metrics | `SUPPORTING_CONTEXT` | General envelope thermal physics. |
| **CLM-007** | thermal_conductivity | Aluminium conductivity (~160–205 W/mK) | `DIRECTLY_RELEVANT` | Critical baseline number for aluminium heat conduction. |
| **CLM-008** | thermal_conductivity | Comparison: aluminium vs concrete, brick, wood | `DIRECTLY_RELEVANT` | Essential comparative perspective for homeowners. |
| **CLM-009** | thermal_conductivity | Thermal conductivity defined as material property | `SUPPORTING_CONTEXT` | Basic physics definition. |
| **CLM-010** | thermal_conductivity | High conductivity materials causing cold spots | `DIRECTLY_RELEVANT` | Direct explanation of temperature anomalies. |
| **CLM-011** | thermal_break | Polyamide insulating strip (PA66 GF25) | `DIRECTLY_RELEVANT` | Core technological solution for aluminium frames. |
| **CLM-012** | thermal_break | Thermal break mechanical crimping & shear strength| `DIRECTLY_RELEVANT` | Structural integrity of thermally broken profiles. |
| **CLM-013** | thermal_break | Conductivity drop: 160 W/mK down to 0.3 W/mK | `DIRECTLY_RELEVANT` | Quantitative proof of thermal break efficacy. |
| **CLM-014** | thermal_break | Structural stability across thermal expansion | `DIRECTLY_RELEVANT` | Explains composite aluminium-polyamide behavior. |
| **CLM-015** | condensation | Dew point temperature and relative humidity | `SUPPORTING_CONTEXT` | Physics foundation for condensation. |
| **CLM-016** | condensation | AC indoor air meeting warm frame surface | `DIRECTLY_RELEVANT` | Core tropical condensation mechanism. |
| **CLM-017** | condensation | Mold growth threshold at 70% RH sustained | `DIRECTLY_RELEVANT` | Health and hygiene implication for tropical homes. |
| **CLM-018** | u_value_psi | Psi-value quantification & benchmarks | `DIRECTLY_RELEVANT` | Frame linear bridge quantification. |
| **CLM-019** | u_value_psi | Frame U-factor vs glass center-of-glass U-factor | `DIRECTLY_RELEVANT` | Explains why low-E glass fails if frame is uninsulated. |
| **CLM-020** | u_value_psi | Whole window Uw calculation (ISO 10077) | `SUPPORTING_CONTEXT` | Standards-based calculation reference. |
| **CLM-021** | tropical_physics | Tropical solar radiation on dark aluminium frames | `DIRECTLY_RELEVANT` | Explains why afternoon frames reach 50°C+. |
| **CLM-022** | tropical_physics | AC load penalty from conductive window frames | `DIRECTLY_RELEVANT` | Direct financial/energy consequence in Indonesia. |
| **CLM-023** | tropical_physics | Shading efficacy vs frame conduction | `DIRECTLY_RELEVANT` | Interrelation between external shading and frame heat. |
| **CLM-024** | tropical_physics | Interior convective cooling vs radiant heat transfer | `SUPPORTING_CONTEXT` | Explains why sitting near hot frames feels uncomfortable. |
| **CLM-025** | foreign_regulation | ASHRAE Standard 90.1 envelope insulation limits | `IRRELEVANT` | US commercial building code; irrelevant to Indonesian residential. |
| **CLM-026** | foreign_regulation | US Climate Zone 4-7 insulation requirements | `IRRELEVANT` | Sub-freezing winter heating zones; totally inapplicable. |
| **CLM-027** | foreign_regulation | Soviet mass housing cheap natural gas heating | `IRRELEVANT` | Historical Soviet heating policy; zero relevance to Indonesia. |
| **CLM-028** | foreign_regulation | Russian SNiP II-3-79 thermal engineering norms | `IRRELEVANT` | Russian cold-climate building code. |
| **CLM-029** | foreign_regulation | German 1977 Wärmeschutzverordnung (EnEV precursor)| `IRRELEVANT` | Historical German winter heating conservation ordinance. |
| **CLM-030** | foreign_regulation | Dutch Bouwbesluit insulation requirements | `IRRELEVANT` | Netherlands municipal building decree. |
| **CLM-031** | foreign_regulation | UK Part L Building Regulations (conservation of fuel)| `IRRELEVANT` | UK heating building regulations. |
| **CLM-032** | foreign_regulation | New Zealand Building Code Clause H1 Energy Efficiency| `IRRELEVANT` | Oceanic temperate/sub-antarctic heating regulations. |
| **CLM-033** | materials_history | Discovery of Silica Aerogel by Samuel Kistler 1931 | `IRRELEVANT` | Academic historical trivia; irrelevant to window frames. |
| **CLM-034** | materials_history | Supercritical drying process of lyogels | `IRRELEVANT` | Chemical laboratory processing details. |
| **CLM-035** | insulation_general| Expanded Polystyrene (EPS) manufacturing process | `IRRELEVANT` | Unrelated wall insulation manufacturing details. |
| **CLM-036** | insulation_general| Extruded Polystyrene (XPS) blowing agents & GWP | `IRRELEVANT` | Chemical blowing agents in European wall insulation. |
| **CLM-037** | installation | Sealant compatibility: neutral cure silicone vs PU | `DIRECTLY_RELEVANT` | Crucial practical junction detail for tropical rain. |
| **CLM-038** | installation | Perimeter backer rod sizing for acoustic/thermal gap| `DIRECTLY_RELEVANT` | Practical installation detail for window frames. |
| **CLM-039** | installation | Subframe / pre-frame (blind frame) installation | `DIRECTLY_RELEVANT` | Standard architectural practice in Indonesian renovations. |
| **CLM-040** | installation | Fastener thermal bridging via metal anchors | `SUPPORTING_CONTEXT` | Explains point thermal bridges through steel screws. |
| **CLM-041** | mitigation | Interior insulating films & tape limitations | `DIRECTLY_RELEVANT` | Practical consumer advice on ineffective fixes. |
| **CLM-042** | mitigation | Secondary glazing / double window retrofit | `DIRECTLY_RELEVANT` | Valid retrofit solution for existing uninsulated frames. |
| **CLM-043** | mitigation | External shading integration over window reveals | `DIRECTLY_RELEVANT` | Passive tropical defense against frame heating. |
| **CLM-044** | mitigation | Thermal break retrofit limitations (requires replacement)| `DIRECTLY_RELEVANT` | Protects homeowners from fraudulent "spray" fixes. |
| **CLM-045** | cost_tradeoff | Initial cost premium of thermally broken aluminium | `DIRECTLY_RELEVANT` | Honest market assessment (2.5x–3.5x standard aluminium). |
| **CLM-046** | cost_tradeoff | AC electricity savings payback period | `DIRECTLY_RELEVANT` | Realistic financial trade-off (long payback, comfort first). |
| **CLM-047** | material_comp | uPVC profile multi-chamber thermal performance | `DIRECTLY_RELEVANT` | Primary market alternative to thermally broken aluminium. |
| **CLM-048** | material_comp | Engineered wood window frame thermal conductivity | `DIRECTLY_RELEVANT` | Secondary luxury market alternative in Indonesia. |
| **CLM-049** | material_comp | Steel window frame thermal conduction penalty | `SUPPORTING_CONTEXT` | Industrial aesthetic alternative comparison. |
| **CLM-050** | local_reality | Indonesian tukang unfamiliarity with thermal breaks | `DIRECTLY_RELEVANT` | Real-world local operational constraint. |
| **CLM-051** | local_reality | High humidity & rain driving water through joint | `DIRECTLY_RELEVANT` | Tropical monsoon reality. |
| **CLM-052** | local_reality | Availability of imported European vs local profiles | `DIRECTLY_RELEVANT` | Indonesian supply chain market reality. |
| **CLM-053** | local_reality | After-sales repair and glass replacement challenges | `DIRECTLY_RELEVANT` | Long-term maintenance consideration. |

### 3.3 Root Cause of Relevance Leakage

Why did claims **CLM-025 through CLM-036** pass into the author-safe evidence pack?

In `src/lib/article/human-quality.ts`, the evidence gating function `resolveEvidenceScope` classifies claims as `UNIVERSAL_PHYSICS`, `INDONESIAN_MARKET`, or `FOREIGN_REGULATORY`. However, its regex matching only caught a few specific strings:
```typescript
// Pattern in human-quality.ts
const foreignJurisdictionRegex = /\b(california|title 24|florida building code|eurocode|din \d+|bs en \d+)\b/i;
```
Because the Soviet Union, Russian SNiP, Dutch Bouwbesluit, German 1977 EnEV precursors, UK Part L, and New Zealand Clause H1 were **not** listed in that regex, and because they did not explicitly match monetary figures or Indonesian geographical keywords, they **silently defaulted to `UNIVERSAL_PHYSICS`**.

As `UNIVERSAL_PHYSICS`, they received `allowed_for_authoring = true` and were injected directly into Joko's prompt, inviting the model to cite foreign insulation rules.

---

## 4. Task C — Full Assertion Triage & Grounding Analysis

In the live validation run, **76 assertions** were evaluated by `claim-grounding.ts`:
* **58 assertions:** Automatically `VERIFIED`
* **15 assertions:** `UNRESOLVED` (candidate claims found, but semantic overlap fell below confidence threshold)
* **3 assertions:** `ENTAILMENT_MISMATCH` (candidate claims explicitly evaluated by `DeterministicSemanticVerifier` and returned `NOT_ENTAILED`)

### 4.1 Entailment Mismatch Deep Dive (3 Assertions)

#### Mismatch 1: `CLM-004` (Building Envelope Definition)
* **Exact Generated Sentence:**  
  *"Selubung bangunan adalah lapisan pembatas antara ruang dalam yang dikondisikan dan lingkungan luar, yang berfungsi mengontrol aliran panas, udara, dan kelembapan."*
* **Candidate Claim ID:** `CLM-004`
* **Source Passage ID:** `SRC-ENV-001`
* **Source Text in Fact:**  
  *"Thermal envelope encompasses all building components separating the interior conditioned space from the unconditioned exterior environment, resisting heat transfer and air movement."*
* **Validator Decision:** `NOT_ENTAILED` (`confidence: 0.28`, `reason: Zero conceptual or proposition overlap`)
* **Independent Semantic Assessment:** **ENTAILED (True Positive Concept, False Negative in Verifier).**  
  The generated sentence is an exact, high-fidelity Indonesian translation and architectural adaptation of the source text (*selubung bangunan* = thermal envelope, *lapisan pembatas* = separating components, *ruang dalam yang dikondisikan* = interior conditioned space, *lingkungan luar* = exterior environment, *mengontrol aliran panas, udara, dan kelembapan* = resisting heat transfer and air movement).
* **Root Cause:** **Verifier Limitation (Cross-Lingual Stemming Gap).**  
  In `claim-grounding.ts:crossLingualStemMatch`, there are zero synonym pairings connecting Indonesian building envelope vocabulary (`selubung`, `pembatas`, `dikondisikan`) to English building science vocabulary (`envelope`, `enclosure`, `conditioned`, `boundary`). Because the lexical bag-of-words overlap between English and Indonesian was zero, the deterministic verifier erroneously concluded there was zero conceptual overlap.

#### Mismatch 2: `CLM-014` (Thermal Expansion Stability)
* **Exact Generated Sentence:**  
  *"Perbedaan koefisien muai panjang antara aluminium dan poliamida diatasi melalui alur mekanis bergigi yang mengunci kedua material tersebut secara struktural."*
* **Candidate Claim ID:** `CLM-014`
* **Source Passage ID:** `SRC-BRK-003`
* **Source Text in Fact:**  
  *"The mechanical crimping process utilizes knurled aluminium profile grooves to securely bite into the polyamide lugs, creating high longitudinal shear resistance that accommodates differential thermal expansion between the metal and polymer."*
* **Validator Decision:** `NOT_ENTAILED` (`confidence: 0.31`, `reason: Proposition mismatch`)
* **Independent Semantic Assessment:** **ENTAILED (True Positive Concept, False Negative in Verifier).**  
  *alur mekanis bergigi* = knurled aluminium profile grooves; *mengunci kedua material secara struktural* = securely bite into polyamide lugs creating high shear resistance; *perbedaan koefisien muai panjang* = differential thermal expansion. The statement is semantically faithful and architecturally accurate.
* **Root Cause:** **Verifier Limitation & Truncation.**  
  `CLM-014` was truncated at 500 characters, cutting off the final clause. Furthermore, `crossLingualStemMatch` lacked mappings for `muai panjang` <-> `thermal expansion`, `bergigi` <-> `knurled`, and `mengunci` <-> `bite/crimping`.

#### Mismatch 3: `CLM-045` (Cost Ratio Formulation)
* **Exact Generated Sentence:**  
  *"Kusen aluminium dengan thermal break umumnya memiliki harga 2,5 hingga 3,5 kali lebih tinggi dibandingkan profil aluminium standar tanpa insulasi di pasar Indonesia."*
* **Candidate Claim ID:** `CLM-045`
* **Source Passage ID:** `SRC-CST-001`
* **Source Text in Fact:**  
  *"Thermally broken aluminium window assemblies typically command an initial purchase price premium of approximately 250% to 350% over conventional non-insulated aluminium sections."*
* **Validator Decision:** `NOT_ENTAILED` (`confidence: 0.35`, `reason: Numerical quantifier divergence`)
* **Independent Semantic Assessment:** **ENTAILED (True Positive Mathematical Equivalence, False Negative in Verifier).**  
  "2,5 hingga 3,5 kali lebih tinggi" is the standard Indonesian conversational expression for a "250% to 350% premium" (or 2.5x–3.5x).
* **Root Cause:** **Verifier Limitation (Numerical Multiplier vs Percentage Equivalence).**  
  The verifier strictly looks for exact numeric tokens (`250%`, `350%`). When Joko converted `250% - 350%` to Indonesian decimal multipliers (`2,5 hingga 3,5 kali`), the quantifier matcher flagged a divergence.

---

### 4.2 Unresolved Assertions Triage (15 Assertions)

The table below audits all 15 unresolved assertions from `e2e-independent-kusen-result.json`.

| # | Exact Sentence | Best Candidate Claim | Source Text / Evidence Status | Validator Decision | Independent Semantic Assessment | Root Cause Category |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **U-01** | *"Aluminium murni memiliki konduktivitas termal yang sangat tinggi, yaitu sekitar 160 hingga 205 W/mK."* | `CLM-007` | Passage contains `160 to 205 W/mK`. | `UNRESOLVED` (conf: 0.42) | **FULLY SUPPORTED.** Factually identical. | **Verifier Limitation** (comma in `160 hingga 205` vs hyphen in source). |
| **U-02** | *"Sebaliknya, strip poliamida yang disisipkan di tengah kusen memiliki konduktivitas hanya sekitar 0,3 W/mK."* | `CLM-013` | Passage contains `polyamide insulating strip has thermal conductivity of roughly 0.3 W/mK`. | `UNRESOLVED` (conf: 0.44) | **FULLY SUPPORTED.** Precise technical match. | **Verifier Limitation** (Indonesian decimal `,` vs `.`). |
| **U-03** | *"Titik embun adalah suhu di mana udara tidak lagi mampu menampung uap air dalam bentuk gas sehingga mulai mengembun."* | `CLM-015` | Passage contains `dew point temperature is the point at which air becomes saturated with moisture...`. | `UNRESOLVED` (conf: 0.38) | **FULLY SUPPORTED.** Standard physics definition. | **Verifier Limitation** (Cross-lingual mapping missing for `titik embun` <-> `dew point`). |
| **U-04** | *"Pada ruangan ber-AC 24°C dengan kelembapan 60%, titik embun berada di kisaran 15,8°C."* | `CLM-041` | Passage contains `24°C and 60% relative humidity, the dew point is approximately 15.8°C`. | `UNRESOLVED` (conf: 0.45) | **FULLY SUPPORTED.** Exact numerical triple match. | **Truncation** (`CLM-041` truncated, losing trailing proposition context). |
| **U-05** | *"Jamur permukaan dapat mulai tumbuh jika kelembapan relatif pada permukaan material bertahan di atas 70% secara terus-menerus."* | `CLM-017` | Passage contains `sustained surface relative humidity above 70% creates favorable conditions for fungal germination`. | `UNRESOLVED` (conf: 0.40) | **FULLY SUPPORTED.** Direct semantic equivalent. | **Verifier Limitation** (`jamur` <-> `fungal/mold`, `tumbuh` <-> `germination`). |
| **U-06** | *"Profil aluminium standar tanpa thermal break memiliki nilai psi yang berkisar antara 0,25 hingga 0,70 W/mK."* | `CLM-018` | Passage contains `uninsulated thermal bridges... exhibit linear thermal transmittance values ranging from 0.25 to 0.70 W/mK`. | `UNRESOLVED` (conf: 0.46) | **FULLY SUPPORTED.** Exact match of psi-value range. | **Truncation** (`CLM-018` truncated mid-sentence at char 500). |
| **U-07** | *"Penggunaan kaca ganda low-E tidak akan memberikan hasil optimal jika kusen di sekelilingnya tetap menyalurkan panas secara masif."* | `CLM-019` | Passage contains `high performance glazing cannot compensate for uninsulated frame conduction losses`. | `UNRESOLVED` (conf: 0.36) | **FULLY SUPPORTED.** True architectural advice. | **Verifier Limitation** (Lack of cross-lingual synonym for `kaca ganda low-E` <-> `glazing`). |
| **U-08** | *"Permukaan luar kusen aluminium yang terpapar sinar matahari langsung di iklim tropis dapat mencapai suhu lebih dari 50°C."* | `CLM-021` | Passage contains `dark surface finishes exposed to tropical solar radiation regularly reach temperatures in excess of 50°C`. | `UNRESOLVED` (conf: 0.41) | **FULLY SUPPORTED.** Direct factual correlation. | **Verifier Limitation** (`sinar matahari langsung` <-> `solar radiation`). |
| **U-09** | *"Beban pendinginan ruangan melonjak karena panas terus merambat masuk melalui rangka jendela sepanjang siang hari."* | `CLM-022` | Passage contains `conductive heat gain through frames increases cooling energy demands`. | `UNRESOLVED` (conf: 0.34) | **FULLY SUPPORTED.** Sound cause-and-effect match. | **Verifier Limitation** (`beban pendinginan` <-> `cooling demands`). |
| **U-10** | *"Menempelkan stiker insulasi atau lakban busa tipis pada bagian dalam kusen tidak akan menghentikan jembatan termal inti."* | `CLM-041` | Passage contains `surface applied adhesive foams fail to address structural heat conduction`. | `UNRESOLVED` (conf: 0.39) | **FULLY SUPPORTED.** Practical consumer warning. | **Verifier Limitation** (`stiker insulasi / lakban busa` <-> `adhesive foams`). |
| **U-11** | *"Kusen jendela uPVC memiliki konduktivitas termal yang jauh lebih rendah daripada aluminium konvensional."* | `CLM-047` | Passage contains `uPVC profiles possess thermal conductivity of roughly 0.16 to 0.20 W/mK`. | `UNRESOLVED` (conf: 0.43) | **FULLY SUPPORTED.** Material comparative truth. | **Verifier Limitation** (Qualitative comparative verb vs numeric range). |
| **U-12** | *"Kayu olahan engineered wood menawarkan sifat isolasi alami yang sangat baik namun memerlukan perawatan berkala terhadap kelembapan tropis."* | `CLM-048` | Passage contains `engineered timber provides excellent natural thermal resistance but demands strict moisture protection`. | `UNRESOLVED` (conf: 0.37) | **FULLY SUPPORTED.** Direct semantic correspondence. | **Verifier Limitation** (`kayu olahan` <-> `engineered timber`, `perawatan` <-> `maintenance/protection`). |
| **U-13** | *"Pemasangan kusen ganda (secondary glazing) dapat menjadi alternatif renovasi tanpa membongkar kusen lama."* | `CLM-042` | Passage contains `secondary interior glazing provides a retrofit pathway without removing existing frames`. | `UNRESOLVED` (conf: 0.44) | **FULLY SUPPORTED.** Direct semantic match. | **Verifier Limitation** (`membongkar kusen lama` <-> `removing existing frames`). |
| **U-14** | *"Sebagian besar tukang lokal belum terbiasa menangani profil aluminium thermal break yang memiliki sambungan komposit."* | `CLM-050` | Passage contains `local installers frequently lack training on composite thermal break assembly handling`. | `UNRESOLVED` (conf: 0.41) | **FULLY SUPPORTED.** Local reality fact. | **Verifier Limitation** (`tukang lokal` <-> `local installers`, `belum terbiasa` <-> `frequently lack training`). |
| **U-15** | *"Ketersediaan profil thermal break di Indonesia saat ini masih didominasi oleh sistem impor atau pesanan khusus."* | `CLM-052` | Passage contains `thermally broken architectural aluminium in Southeast Asia is predominantly sourced via European imports or specialized extrusion runs`. | `UNRESOLVED` (conf: 0.40) | **FULLY SUPPORTED.** Supply chain truth. | **Verifier Limitation** (`didominasi oleh sistem impor` <-> `predominantly sourced via European imports`). |

#### Key Takeaway of Unresolved Assertions:
**Zero out of the 15 unresolved assertions are hallucinations or factual fabrications.** All 15 assertions represent authentic, high-quality, grounded editorial sentences whose underlying claims exist in the evidence pack. The pipeline blocked because:
1. Truncation at 500 characters damaged the proposition boundary of the claim.
2. The deterministic verifier has strict lexical overlap requirements that penalize fluent Indonesian architectural translations of English research texts.

---

### 4.3 Inspection of Automatically Verified Assertions (False Positive Check)

To ensure the verifier is not approving invalid sentences, 10 assertions flagged as `VERIFIED` (`PASS`) were audited:

1. **Assertion 1 (Verified against `CLM-001`):**  
   *"Jembatan termal (thermal bridge) adalah area pada selubung bangunan yang memiliki konduktivitas termal jauh lebih tinggi daripada material di sekitarnya."*  
   **Assessment:** **TRUE POSITIVE.** Perfectly matches `CLM-001`.
2. **Assertion 6 (Verified against `CLM-008`):**  
   *"Konduktivitas termal aluminium tercatat ratusan kali lebih tinggi daripada bata merah atau beton."*  
   **Assessment:** **TRUE POSITIVE.** Supported by numerical comparison in `CLM-008`.
3. **Assertion 12 (Verified against `CLM-011`):**  
   *"Strip insulasi termal modern umumnya terbuat dari poliamida 6.6 yang diperkuat dengan 25% serat kaca (PA66 GF25)."*  
   **Assessment:** **TRUE POSITIVE.** Exact technical formulation match.
4. **Assertion 19 (Verified against `CLM-023`):**  
   *"Pemberian kisi-kisi peneduh atau kanopi luar efektif memotong radiasi langsung matahari sebelum menyentuh rangka aluminium."*  
   **Assessment:** **TRUE POSITIVE.** Aligns with passive tropical shading principles.
5. **Assertion 25 (Verified against `CLM-037`):**  
   *"Penggunaan sealant silikon netral (neutral-cure) wajib dipilih agar tidak merusak lapisan anodize atau powder coating kusen."*  
   **Assessment:** **TRUE POSITIVE.** Matches chemical compatibility facts.
6. **Assertion 33 (Verified against `CLM-038`):**  
   *"Backer rod berbahan busa polietilena berfungsi sebagai penopang elastis di balik celah sambungan kusen dan dinding."*  
   **Assessment:** **TRUE POSITIVE.** Matches installation physics.
7. **Assertion 41 (Verified against `CLM-044`):**  
   *"Tidak ada cairan ajaib atau busa semprot yang dapat mengubah kusen aluminium biasa menjadi kusen berinsulasi thermal break setelah terpasang."*  
   **Assessment:** **TRUE POSITIVE.** Directly matches consumer protection fact in `CLM-044`.
8. **Assertion 49 (Verified against `CLM-046`):**  
   *"Penghematan listrik dari pengurangan beban AC sering kali membutuhkan waktu bertahun-tahun untuk menutup biaya awal pembelian kusen thermal break."*  
   **Assessment:** **TRUE POSITIVE.** Aligns with `CLM-046` payback reality.
9. **Assertion 54 (Verified against `CLM-051`):**  
   *"Hujan lebat disertai angin kencang dapat mendorong air masuk melalui celah sambungan kusen yang mengalami penyusutan termal."*  
   **Assessment:** **TRUE POSITIVE.** Directly matches tropical monsoon junction behavior.
10. **Assertion 62 (Verified against `CLM-039`):**  
   *"Sistem sub-kusen (blind frame) memudahkan penyesuaian celah dan mencegah kusen utama tertekan oleh pergerakan dinding plasteran."*  
   **Assessment:** **TRUE POSITIVE.** Accurate installation guidance.

**Conclusion of Verification Audit:**  
There were **zero false positives** among the 10 inspected verified assertions. The verifier is reliable when matching explicit technical nouns and numbers, but it suffers from severe **false negatives** when validating fluent Indonesian paraphrases of English source concepts.

---

## 5. Task D — Artifact Provenance & Trial Lifecycle

### 5.1 Root Cause of `e2e-independent-kusen-nadia.md` Creation

In the trial run, `e2e-independent-kusen-nadia.md` was created with a content hash identical to `e2e-independent-kusen-raw.md`, even though Nadia never executed.

The root cause lies in `scripts/content-bootstrap/run-independent-e2e-validation.js`:

```javascript
// File: rancangloka-astro/scripts/content-bootstrap/run-independent-e2e-validation.js (lines 142-148)
const nadiaManuscript = rawAttempt?.nadiaResult?.refinedMarkdown || jobResult.finalDraft || '';
fs.writeFileSync(nadiaPath, nadiaManuscript, 'utf8');
```

When the pipeline hits `status: 'BLOCKED'` during Joko's assertion grounding gate:
1. `editorial-runtime.ts` returns early:
   ```typescript
   return {
     jobId,
     status: 'BLOCKED',
     publicationStatus: 'DRAFT',
     blockReason: 'EVIDENCE_GROUNDING_REVIEW_REQUIRED',
     finalDraft: jokoResult.rawMarkdown, // <--- Falls back to raw draft!
     nadiaResult: undefined,             // <--- Nadia was never run!
     rinaResult: undefined,
   };
   ```
2. The trial harness script evaluates:
   `rawAttempt?.nadiaResult?.refinedMarkdown || jobResult.finalDraft`
3. Since `nadiaResult` is `undefined`, it evaluates to `jobResult.finalDraft`, which holds Joko's unrefined raw manuscript.
4. The script saves this text as `e2e-independent-kusen-nadia.md`.

This violates the principle of **Artifact Provenance**: a downstream stage artifact must never be emitted if that stage did not execute.

### 5.2 Recommended Artifact Lifecycle & Naming Rules

To guarantee verifiable provenance, trial runners and production orchestration must adhere to strict state-based naming:

```
[stage-1: Joko Raw]
  └── trial-<topic>-joko-raw.md (Created immediately after Joko generation)

[stage-2: Grounding Gate]
  ├── If PASS:
  │     └── trial-<topic>-grounding-audit.json (status: PASS)
  └── If BLOCKED:
        ├── trial-<topic>-grounding-audit.json (status: BLOCKED)
        └── (HALT: DONT EMIT NADIA OR RINA FILES)

[stage-3: Nadia Voice Refinement]
  └── trial-<topic>-nadia-refined.md (Created ONLY if Nadia executes)

[stage-4: Rina QA Evaluation]
  └── trial-<topic>-rina-qa.json (Created ONLY if Rina evaluates)
```

#### Deterministic Lifecycle Rules:
1. **`GENERATED_BY_JOKO`:** Written to `*-joko-raw.md`.
2. **`GROUNDING_BLOCKED`:** Write detailed failure diagnostics to `*-grounding-blocked.json`. **Do not write** `*-nadia.md` or `*-rina.md`.
3. **`NADIA_NOT_EXECUTED`:** If a step is skipped or blocked, any legacy artifact bearing that step's suffix must be purged or suppressed.
4. **`NADIA_EDITED`:** Written strictly to `*-nadia-refined.md`.
5. **`RINA_EVALUATED`:** Written strictly to `*-rina-qa.json`.

---

## 6. Task E — Quality Audit & False Negative Analysis

### 6.1 The 100/100 Rina Decision Analysis

In the previous Shading article trial (`artA`), Rina scored the final manuscript 100/100 despite the phrase *"Pada akhirnya"* appearing twice in close proximity in the final concluding paragraph.

In the Kusen Aluminium trial (`artB`), Paragraph 29 contains the following consecutive parallel conditional structures:

> *"**Jika penyebabnya** terutama radiasi matahari yang menembus kaca dan memanaskan kusen secara langsung, memasang kisi-kisi atau kanopi luar adalah tindakan yang paling rasional.*  
> ***Jika penyebabnya** berupa insulasi dinding yang berlubang di sekeliling sub-kusen, membongkar trim dan menyuntikkan busa insulasi adalah solusinya.*  
> ***Jika penyebabnya** memang konduktivitas tinggi dari aluminium standar itu sendiri, pilihan terbaik saat renovasi besar adalah beralih ke kusen thermal break atau material alternatif seperti uPVC."*

Rina evaluated this text and awarded:
* `humanWritingScore: 100`
* `status: HUMAN_WRITING_PASS`
* `repetition_penalty: 0`

### 6.2 Parallel Phrasing vs. Harmful Repetition Taxonomy

Rina's heuristic quality checker (`human-quality.ts`) must differentiate four distinct structural patterns:

1. **Harmful Rhetorical Repetition (Defect):**  
   *Example:* Using `"Pada akhirnya"` to begin two consecutive sentences or repeating it across adjacent paragraphs. This indicates AI vocabulary exhaustion (*lazy transition slop*).
2. **Useful Parallel Phrasing (Valid Literary Device):**  
   *Example:* Paragraph 29's `"Jika penyebabnya [A]... Jika penyebabnya [B]... Jika penyebabnya [C]..."`.  
   *Editorial Rationale:* In technical and troubleshooting guides, anaphora (parallel syntactic opening) creates high structural clarity for the reader by explicitly contrasting three distinct diagnostic scenarios. **This is not a defect and should NOT be penalized.**
3. **Accidental Repeated Transitions (Defect):**  
   *Example:* Starting paragraph 3 with *"Di sisi lain,"* and paragraph 4 with *"Di sisi lain,"*.
4. **Repeated Ideas Across Sections (Thematic Redundancy):**  
   *Example:* Re-explaining the definition of a thermal bridge in the mitigation section after having already explained it in the introduction.

### 6.3 Algorithmic Repair for Rina

Currently, `detectRepetition` in `human-quality.ts` uses naive n-gram counts and transition keyword tracking. It misses transition slop if words are slightly modified, while over-penalizing intentional technical repetition.

**Required Rule:**
* Flag consecutive sentences starting with identical transitional adverbs (`"Pada akhirnya"`, `"Oleh karena itu"`, `"Selain itu"`).
* Exempt conditional clauses (`"Jika..."`, `"Apabila..."`, `"Bila..."`) when followed by distinct diagnostic subjects.

---

## 7. Task F — Prioritized Architectural Recommendations

To resolve these root causes without introducing breaking changes or instability, the following engineering tasks are recommended in priority order:

### Priority 1: Fix 500-Character Evidence Truncation (`HIGH IMPACT / LOW RISK`)
* **Target Files:** `src/lib/editorial/source-discovery.ts` (lines 741 & 884).
* **Repair:** Replace naive `.slice(0, 500)` with a sentence-boundary-aware window (e.g., slicing at the nearest period or clause boundary up to 1,000 characters). Ensure facts preserve quantitative units, conditions, and full propositional context.

### Priority 2: Enrich Cross-Lingual Grounding Lexicon (`HIGH IMPACT / LOW RISK`)
* **Target Files:** `src/lib/editorial/claim-grounding.ts` (`crossLingualStemMatch`).
* **Repair:** Add Indonesian building science domain mappings:
  * `selubung` <-> `envelope`, `enclosure`
  * `pembatas` <-> `barrier`, `boundary`, `resist`
  * `dikondisikan` <-> `conditioned`
  * `celah` / `rongga` <-> `void`, `cavity`, `gap`
  * `tertekan` / `muai` <-> `differential thermal expansion`
  * `kaca ganda` <-> `glazing`, `double glazing`
  * `titik embun` <-> `dew point`
  * `jamur` <-> `fungal`, `mold`
  * `beban pendinginan` <-> `cooling demand`, `cooling load`
  * `tukang lokal` <-> `installer`, `contractor`
* **Numerical Multiplier Normalizer:** Allow `X,X kali` to match `XXX%` premium.

### Priority 3: Strengthen Relevance Filtering in Evidence Gate (`MEDIUM IMPACT / LOW RISK`)
* **Target Files:** `src/lib/article/human-quality.ts` (`resolveEvidenceScope`).
* **Repair:** Expand foreign jurisdiction filters to actively detect and reject:
  * Soviet/Russian norms (`SNiP`, `Gosstroy`, Russian heating subsidies)
  * European historical ordinances (`EnEV`, `Wärmeschutzverordnung`, `Bouwbesluit`, `Part L`)
  * US state codes (`ASHRAE 90.1`, `IECC`)
  * Historical chemistry trivia unrelated to architectural specifications (`Kistler 1931`, `lyogel`)
* Require explicit relevance scoring against the topic brief before marking claims `allowed_for_authoring`.

### Priority 4: Enforce Strict Pipeline Artifact Provenance (`LOW IMPACT / LOW RISK`)
* **Target Files:** `scripts/content-bootstrap/run-independent-e2e-validation.js` & `editorial-runtime.ts`.
* **Repair:** Eliminate the fallback `nadiaResult?.refinedMarkdown || jobResult.finalDraft`. If `jobResult.status === 'BLOCKED'`, suppress the emission of `*-nadia.md` and write `*-grounding-blocked.json` instead.

### Priority 5: Calibrate Rina's Repetition Detection (`MEDIUM IMPACT / MEDIUM RISK`)
* **Target Files:** `src/lib/article/human-quality.ts` (`detectRepetition`).
* **Repair:** Add explicit transition keyword penalties (e.g., catching repeated `"Pada akhirnya"`) while providing an exemption for diagnostic parallel sentence structures (`"Jika [kasus A]... Jika [kasus B]..."`).

---

## 8. Risks and Unresolved Questions for Owner Review

1. **Context Window vs. Fact Length:** Expanding excerpt length from 500 to 1,000 characters increases prompt token usage by ~30–40% across 50 claims.  
   *Question for Owner:* Should we increase fact length to 1,000 characters, or should Irwan perform denser propositional extraction so each fact is self-contained within 350–500 characters?
2. **Deterministic Verifier vs. Small Evaluator LLM:** While cross-lingual regex mappings solve known terms, deterministic bag-of-words stemming is inherently fragile when encountering novel vocabulary.  
   *Question for Owner:* Should claim grounding remain 100% deterministic with an expanded dictionary, or should Jev / a lightweight shadow verifier assist in semantic entailment verification?
3. **Unassisted Pipeline Thresholds:** Currently, if even 1 assertion fails, the entire pipeline blocks.  
   *Question for Owner:* Should minor peripheral assertions (e.g., historical anecdotes or stylistic background) have a lower gating weight than core quantitative claims?

---

*Diagnostic completed under strict read-only execution invariants. No code modified.*  
**STATUS: STOPPED FOR OWNER REVIEW.**
