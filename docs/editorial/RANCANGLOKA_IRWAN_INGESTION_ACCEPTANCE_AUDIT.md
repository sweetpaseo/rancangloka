# 🔍 RancangLoka — Irwan Ingestion Acceptance & Runtime Boundary Audit

> **EXECUTION MODE:** STRICT READ-ONLY FORENSIC VERIFICATION  
> **EXECUTOR:** ANTIGRAVITY ONLY  
> **PRODUCTION AUTHORITY:** ZERO  
> **DATE:** 2026-10-24  
> **BRANCH:** `feat/jev-lokamedia-integration`  
> **HEAD COMMIT:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`  
> **TARGET REPORT:** `docs/editorial/RANCANGLOKA_IRWAN_INGESTION_ACCEPTANCE_AUDIT.md`

---

## Executive Summary

An independent, read-only forensic verification was conducted on the newly implemented research acquisition protections in the Hermes RancangLoka editorial engine. The audit evaluated whether the protections documented in `RANCANGLOKA_IRWAN_ACQUISITION_HARDENING_REPORT.md` are genuinely enforced in the operational runtime or merely pass isolated unit tests.

### Overall Audit Verdict: **PARTIAL — CONDITIONAL NO-GO FOR PHASE 2B**

While the pre-retrieval ingestion gate, out-of-domain rejection, and zero-claim extraction invariants operate with robust deterministic precision on individual candidate fetches, the audit uncovered **two critical runtime boundary gaps** and **two medium architectural vulnerabilities**:

1. **CRITICAL (DEF-IRWAN-01) — Research Readiness False-Pass Defect:** `checkResearchReadiness` ignores the essential research questions of the article. It collects `coveredCats` into a counter but never evaluates them as a gating rule. A pack with 5 claims covering only a single peripheral category and zero claims for core causes/diagnostics is falsely marked `READY_FOR_AUTHORING`.
2. **CRITICAL (DEF-IRWAN-02) — Claim Identity Dropped at Joko Handoff:** Although `qualified_claim_id` (`<pack_id>::<claim_id>`) was introduced in the planner's ledger, `editorial-planner.ts` maps outline sections back to naked `e.claim_id`, `joko-prompt-builder.ts` emits naked `[CLM-xxx]` in prompts, and `human-quality.ts` verifies against naked `claim_id`. Full-chain cross-pack collision defense is not enforced at runtime.
3. **MEDIUM (DEF-IRWAN-03) — Query Anchoring Priority Drift:** In `extractEntityPinnedTopicProfile`, the glass keyword regex precedes the condensation regex in the condition ladder. Any condensation topic containing the word "kaca" (e.g., *"Mengatasi Kondensasi Kaca Jendela"*) is misclassified as *laminated/tempered safety glass*, generating fenestration glass queries rather than dew point / thermal break queries. Furthermore, thermal bridge topics are hardcoded to aluminium fenestration, ignoring concrete walls and slabs.
4. **MEDIUM (DEF-IRWAN-04) — Caller Custom Query Bypass:** In `irwan-research-runtime.ts` (lines 404–406), if a caller provides `input.searchQueries`, they are directly pushed to the execution queue, completely bypassing `ResearchDiscoveryQueryPlanner.planQueries`.

---

## 1. PASS / PARTIAL / FAIL by Integration Boundary

| Integration Boundary | Component Under Test | Status | Forensic Observation |
|---|---|---|---|
| **Boundary 1: Topic Profile & Entity Extraction** | `extractEntityPinnedTopicProfile` | **PARTIAL** | Successfully extracts building entity and scholarly anchors for simple topics, but regex ordering allows *"kaca"* to hijack window condensation topics to glass comparisons, and thermal bridge is rigidly hardcoded to aluminium fenestration. |
| **Boundary 2: Discovery Query Anchoring** | `ResearchDiscoveryQueryPlanner` | **PASS** | Planned queries for CrossRef, Wikipedia, and OpenWeb are strictly bounded ($\le 80$ chars) and append domain anchor tokens. Naked generic queries (e.g., *"differential diagnosis"*) are effectively eliminated. |
| **Boundary 3: Caller Search Query Interface** | `irwan-research-runtime.ts` (lines 404–406) | **PARTIAL** | Unanchored generic searches can enter the runtime if `input.searchQueries` is provided by an external caller, bypassing query planner normalization. |
| **Boundary 4: Ingestion Gate Pre-Retrieval** | `evaluateSourceIngestionQuality` | **PASS** | Out-of-domain patterns (medical, clinical, apparel, electronic health records) and automotive mismatches are deterministically rejected with auditable records. |
| **Boundary 5: Zero-Claim Downstream Invariant** | `attemptCandidateRetrieval` & `buildEvidenceState` | **PASS** | If `evaluateSourceIngestionQuality` returns `SOURCE_REJECTED`, candidate retrieval returns `null`, the document is excluded from `retrievedDocs`, and zero passages or claims can ever be generated. |
| **Boundary 6: Crawler / Scraper Filter** | `isCrawlerOrScraperContamination` | **PARTIAL** | Correctly rejects Portuguese OJS headers and empty scraper portals, but over-rejects legitimate institutional HTML documents (e.g. EPA Mold guide) if accessibility text *"Skip to main content"* appears at the beginning of the body. |
| **Boundary 7: Research Readiness Gate** | `checkResearchReadiness` | **FAIL** | Evaluates only source count ($\ge 2$) and total claim count ($\ge 5$). It completely ignores question category coverage, enabling packs with zero evidence on critical article questions to pass as `READY_FOR_AUTHORING`. |
| **Boundary 8: Claim Identity Full-Chain Preservation** | Planner $\to$ Joko $\to$ Grounding $\to$ Reconciliation | **FAIL** | `qualified_claim_id` is retained only in internal ledger entries; downstream prompt formatting and deterministic grounding in `human-quality.ts` revert to naked `claim_id`. |

---

## 2. Source Inventory Reconciliation

Detailed reconciliation of the 4 archived historical packs and synthetic test injections:

| Pack Identifier | Topic | Discovered | Retrieved | Accepted | Rejected | Review Required | Claims In Pack | Claims Extracted from Accepted Sources | Claims Suppressed / Blocked | True Runtime Readiness |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|---|
| **`wave1/art2`** | Laminated vs Tempered Glass | 20 | 4 | **0** | **4** | 0 | 228 | 0 | **228** | **`RESEARCH_RETRY_REQUIRED`** (`is_authoring_eligible: false`) |
| **`wave1/art1`** | Ceramic Floor Popping | 7 | 5 | **1** | **1** | **3** | 73 | 7 | **66** | **`RESEARCH_RETRY_REQUIRED`** (`is_authoring_eligible: false`) |
| **`restore-1/artA`** | Window Condensation | 19 | 7 | **6** | **1** | 0 | 172 | 148 | **24** | **`READY_FOR_AUTHORING`** (`is_authoring_eligible: true`) |
| **`restore-1/artB`** | Thermal Bridge | 37 | 4 | **4** | **0** | 0 | 57 | 57 | **0** | **`READY_FOR_AUTHORING`** (`is_authoring_eligible: true`) |

### Forensic Reconciliation: `restore-1/artA` 7/7 vs Automotive Spark Plug Rejection

In the previous milestone report (`RANCANGLOKA_IRWAN_ACQUISITION_HARDENING_REPORT.md`), Section 6 stated that `restore-1/artA` achieved a 7/7 acceptance, while Section 4 highlighted the rejection of an automotive spark plug grease document (`SRC-TEST-SPARKPLUG`). 

The forensic investigation establishes:
1. **Automotive Source Provenance:** `SRC-TEST-SPARKPLUG` (*"How to use dielectric silicone grease on automotive spark plugs"*) was **never part of the historical `restore-1/artA` evidence pack**. It was a synthetic test candidate injected exclusively in `scripts/test-irwan-research-hardening.js` (Test 4) to prove that an HTTP 200 response with out-of-domain automotive content is rejected.
2. **Actual Historical `restore-1/artA` Content:** The authentic historical pack on disk (`scripts/content-bootstrap/restore-1/artA/evidence-pack.json`) contains 7 fenestration and building science documents:
   - `SRC-OPEN-WIKI-ARCHITECTURAL_GLASS` (Accepted)
   - `SRC-OPEN-WIKI-THERMAL_TRANSMITTANCE` (Accepted)
   - `SRC-OPEN-WIKI-CURTAIN_WALL__ARCHITECTURE_` (Accepted)
   - `SRC-OPEN-WIKI-WINDOW` (Accepted)
   - `SRC-OPEN-WIKI-SILICONE` (Accepted)
   - `SRC-GOV-EPA-MOLD` (**Rejected** as `SCRAPER_METADATA` due to incidental *"Skip to main content"* header)
   - `SRC-INST-LBNL-THERM` (Accepted)
3. **Reconciliation Verdict:** The report's claim of "7/7 accepted" was inaccurate; the actual runtime evaluation yields **6 Accepted, 1 Rejected** due to the over-sensitive crawler filter on the EPA document.

---

## 3. Real-Document Positive & Negative Evaluations

Evaluating the genuine, non-synthetic documents present in the historical evidence packs through `evaluateSourceIngestionQuality`:

### Negative Evaluations (True Rejections)
1. **Medical Dissertation (Skeletal Atrophy):**
   - *Source ID:* `SRC-HTTP-cand_cr_1791277755197_0` (`wave1/art2`)
   - *Title:* *Skeletal atrophy and the problem of the differential diagnosis of conditions causing paralysis*
   - *Result:* `SOURCE_REJECTED` | Domain: `NON_ARCHITECTURAL_OUT_OF_DOMAIN`
   - *Pattern Matched:* `\b(?:paralysis|skeletal atrophy|spondylodiscitis|clinical evaluation)\b`
2. **Clinical Spinal Infection:**
   - *Source ID:* `SRC-HTTP-cand_cr_1791277755197_3` (`wave1/art2`)
   - *Title:* *Infectious spondylodiscitis – a challenging problem of differential diagnosis between pyogenic and tuberculous aetiology*
   - *Result:* `SOURCE_REJECTED` | Domain: `NON_ARCHITECTURAL_OUT_OF_DOMAIN`
3. **Healthcare NLP Software Dissertation:**
   - *Source ID:* `SRC-HTTP-cand_cr_1791277814321_0` (`wave1/art2`)
   - *Title:* *Evaluation and implementation of large language model-based applications for electronic health records*
   - *Result:* `SOURCE_REJECTED` | Domain: `NON_ARCHITECTURAL_OUT_OF_DOMAIN`
4. **Apparel & Tailoring Text:**
   - *Source ID:* `SRC-HTTP-cand_cr_1791277814321_2` (`wave1/art2`)
   - *Title:* *Ajustements* (French garment fitting)
   - *Result:* `SOURCE_REJECTED` | Domain: `NON_ARCHITECTURAL_OUT_OF_DOMAIN`
5. **Material Mismatch (Resilient Vinyl Flooring):**
   - *Source ID:* `SRC-HTTP-cand_cr_1791286512921_0` (`wave1/art1`)
   - *Title:* *Comparison Study of Mold Growth Resistance of Plastic Based Material Flooring (PBM Flooring) and Ceramic Tile Flooring*
   - *Result:* `SOURCE_REJECTED` (Clemson study on resilient vinyl mold warranty, irrelevant to tile debonding/popping).

### Positive Evaluations (True Acceptances)
1. **Architectural Glass & Glazing:**
   - *Source ID:* `SRC-OPEN-WIKI-ARCHITECTURAL_GLASS` (`restore-1/artA`) $\to$ `SOURCE_ACCEPTED` (`FENESTRATION_WINDOW_DOOR`).
2. **Thermal Transmittance Physics:**
   - *Source ID:* `SRC-OPEN-WIKI-THERMAL_TRANSMITTANCE` (`restore-1/artA`) $\to$ `SOURCE_ACCEPTED` (`FENESTRATION_WINDOW_DOOR`).
3. **Institutional Heat-Transfer Modeling:**
   - *Source ID:* `SRC-INST-LBNL-THERM` (`restore-1/artA`, `restore-1/artB`) $\to$ `SOURCE_ACCEPTED` (`FENESTRATION_WINDOW_DOOR`).
4. **Peer-Reviewed Applied Thermal Physics:**
   - *Source ID:* `SRC-SCHOLAR-NATURE-2025` (`restore-1/artB`) $\to$ `SOURCE_ACCEPTED` (`FENESTRATION_WINDOW_DOOR`).
5. **Flooring Surface Science:**
   - *Source ID:* `SRC-OPEN-WIKI-FLOORING` (`wave1/art1`) $\to$ `SOURCE_ACCEPTED` (`FLOORING_SURFACE`).

### Handling of Unclear Interdisciplinary Research
In `wave1/art1` (Ceramic Floor Popping), three sources exhibited marginal domain alignment:
- `SRC-OPEN-WIKI-TILE`: Contains broad ceramic history alongside modern tile installation.
- `SRC-HTTP-cand_cr_1791286512921_1` & `SRC-HTTP-cand_cr_1791286512921_2`: *Code of practice for care and maintenance of floor surfaces*.
All three were classified as `SOURCE_REVIEW_REQUIRED` with rationale `UNCERTAIN_RELEVANCE: Marginal domain signals require human editorial review`. 

Because `reviewRequired.length (3) > acceptedIds.length (1)`, the readiness gate correctly blocked authoring with `HIGH_UNCERTAINITY`, preventing automated ingestion of ambiguous maintenance documents.

---

## 4. Research Readiness False-Pass Verification (Task 6 Defect)

To verify whether research readiness enforces relevant evidence coverage across an article's essential questions, an in-memory fixture was audited:

### In-Memory Test Case Setup:
- **Topic:** *"Mengatasi Kondensasi Kaca Jendela Rumah Tropis"*
- **Accepted Sources:** 2 valid sources (`SRC-001`, `SRC-002`).
- **Claim Inventory:** 5 verified claims (`CLM-001` through `CLM-005`).
- **Category Distribution:** **100% of claims belong to `INTERVENTION_MAPPING`** (e.g., install exhaust fan, replace rubber seal).
- **Essential Missing Questions:** **Zero claims** for `PLAUSIBLE_CAUSES` (dew point, relative humidity, thermal bridge) and **zero claims** for `DIFFERENTIAL_DIAGNOSIS`.

### Observed Runtime Behavior:
```json
{
  "readiness_status": "READY_FOR_AUTHORING",
  "topic": "Mengatasi Kondensasi Kaca Jendela Rumah Tropis",
  "accepted_sources_count": 2,
  "rejected_sources_count": 0,
  "review_required_sources_count": 0,
  "accepted_source_ids": ["SRC-001", "SRC-002"],
  "covered_categories_count": 1,
  "total_claims_count": 5,
  "is_authoring_eligible": true
}
```

### Forensic Defect Analysis:
In `src/lib/editorial/source-ingestion-gate.ts` (lines 397–409):
```typescript
const coveredCats = new Set<string>();
for (const c of params.claimInventory) {
  if (c.semantic_role) coveredCats.add(c.semantic_role);
}

const hasAdequateSources = acceptedIds.length >= 2 || (acceptedIds.length >= 1 && hasInstitutionalAuthority);
const hasAdequateClaims = params.claimInventory.length >= 5;

// coveredCats is recorded into the output, BUT NEVER CHECKED in the decision condition:
if (!hasAdequateSources || !hasAdequateClaims) {
  return { readiness_status: 'RESEARCH_RETRY_REQUIRED', ... };
}

return {
  readiness_status: 'READY_FOR_AUTHORING',
  is_authoring_eligible: true
};
```
**Defect Confirmation:** `checkResearchReadiness` fails to gate on question category coverage. An article can proceed to Joko authoring completely devoid of causal physics or diagnostic foundations, provided it has 5 claims of any kind.

---

## 5. Query Anchoring & Bypass Paths (Task 2 Defect)

### 1. Regex Ordering Drift in Topic Profiler
Tracing query generation across the 4 required topics revealed a priority collision in `extractEntityPinnedTopicProfile`:

```typescript
// Rule 1: Fenestration & Architectural Glass
if (/\b(?:kaca|glass|tempered|laminated)\b/i.test(lower)) { ... }

// Rule 2: Window Condensation & Thermal Breaks
if (/\b(?:kondensasi|embun|dew point|thermal break)\b/i.test(lower)) { ... }
```
When evaluating the topic *"Mengatasi Kondensasi Kaca Jendela Rumah Tropis"*, the word *"kaca"* triggers **Rule 1 first**. Consequently:
- `primary_article_entity` is assigned to `kaca laminated dan kaca tempered` instead of `jendela dan kusen berembun (kondensasi)`.
- Planned queries focus on `laminated tempered architectural glass failure` instead of `window frame condensation thermal break`.

### 2. Concrete vs Aluminium Hardcoding
For the topic *"Thermal Bridge pada Dinding dan Balok Beton Tropis"*, Rule 4 matches `thermal bridge` and unconditionally returns:
- `primary_article_entity: 'thermal bridge kusen aluminium'`
- `material_or_building_system: 'building envelope aluminium fenestration'`
The planner searches for aluminium profiles and window fenestration, ignoring concrete beams and masonry walls.

### 3. Caller Query Bypass Path
In `src/lib/editorial/irwan-research-runtime.ts` (lines 404–406):
```typescript
const queries: string[] = [];
if (input.searchQueries && input.searchQueries.length > 0) {
  queries.push(...input.searchQueries);
} else {
  // Query planner is ONLY invoked when input.searchQueries is absent or empty!
}
```
If an upstream job or test passes raw strings in `input.searchQueries`, all query planner sanitization and entity anchoring are bypassed.

---

## 6. Claim Identity Runtime Status (Task 7 Defect)

The Phase 2A refactor introduced `buildQualifiedClaimId(evidencePackId, claimId)` yielding compound IDs of the format `<pack_id>::<claim_id>`.

Forensic inspection across the execution chain reveals where claim identity survives and where it is dropped:

```mermaid
flowchart LR
    IRW[Irwan: pack_id::claim_id] -->|Retained in Ledger| PLAN[EditorialPlanner: ClaimSelectionLedger]
    PLAN -->|DROPPED to naked claim_id| OUTLINE[Outline sec.claim_ids = e.claim_id]
    PLAN -->|DROPPED to naked claim_id| JOKO_P[Joko Prompt: [- CLM-001]]
    JOKO_P --> JOKO_OUT[Joko Generated Text]
    JOKO_OUT -->|Audit plain claim_id| HQ[human-quality.ts Grounding Gate]
```

1. **Planner Outline Generation (`editorial-planner.ts` line 1193):**
   ```typescript
   outline[idx].claim_ids = taxonomy.selectionLedger.entries
     .filter(e => e.selection_status === 'SELECTED' && e.related_section_ids.includes(secId))
     .map(e => e.claim_id); // Reverts to plain 'CLM-xxx'
   ```
2. **Joko Prompt Formatting (`joko-prompt-builder.ts` lines 369, 528):**
   ```typescript
   const parts = [`- [${item.claim_id}]`]; // Emits plain '[- CLM-001]'
   ```
3. **Grounding & Provenance Audits (`human-quality.ts`):**
   All verification maps (`claimsById.set(c.claim_id, c)`, `passage.supports_claim_ids.includes(claim.claim_id)`) operate exclusively on plain `claim_id`.
4. **Runtime Consequence:** If two evidence packs with identical claim IDs (e.g., `CLM-001`) are processed within the same execution session or referenced in cross-pack evaluations, collision detection fails at the authoring and grounding boundaries.

---

## 7. Defects Ranked by Severity

| Defect ID | Severity | Component | Summary |
|---|---|---|---|
| **DEF-IRWAN-01** | **CRITICAL** | `source-ingestion-gate.ts` | **Research Readiness Question Blindness:** `checkResearchReadiness` ignores essential research question coverage, allowing packs lacking causal or diagnostic evidence to pass to authoring. |
| **DEF-IRWAN-02** | **CRITICAL** | `editorial-planner.ts` & `joko-prompt-builder.ts` | **Qualified Claim ID Dropped at Prompt Boundary:** Compound pack-scoped claim IDs are reverted to plain `claim_id` before reaching Joko prompts and grounding gates. |
| **DEF-IRWAN-03** | **MEDIUM** | `research-discovery-planner.ts` | **Topic Entity Regex Hijack & Hardcoding:** Precedence of *"kaca"* hijacks window condensation topics to glass comparisons; thermal bridge is hardcoded to aluminium fenestration. |
| **DEF-IRWAN-04** | **MEDIUM** | `irwan-research-runtime.ts` | **Caller Custom Query Bypass:** Supplying `input.searchQueries` bypasses `ResearchDiscoveryQueryPlanner.planQueries` entirely. |
| **DEF-IRWAN-05** | **LOW** | `source-ingestion-gate.ts` | **Crawler Header Over-Rejection:** Incidental *"Skip to main content"* headers in legitimate institutional HTML documents (e.g. EPA Mold guide) cause false rejection. |

---

## 8. Recommended Minimal Remediation

To address these defects without destabilizing existing functionality:

1. **Remediate DEF-IRWAN-01 (`checkResearchReadiness`):**
   - Add a required categories check:
     ```typescript
     const REQUIRED_CATEGORIES = ['PLAUSIBLE_CAUSES', 'INTERVENTION_MAPPING'];
     const hasCoreCoverage = REQUIRED_CATEGORIES.every(cat => coveredCats.has(cat));
     if (!hasCoreCoverage) {
       return {
         readiness_status: 'RESEARCH_RETRY_REQUIRED',
         is_authoring_eligible: false,
         block_reason: 'INSUFFICIENT_QUESTION_COVERAGE: Pack lacks verified evidence for core causal or intervention questions.'
       };
     }
     ```
2. **Remediate DEF-IRWAN-02 (`Claim Identity Handoff`):**
   - Ensure `joko-prompt-builder.ts` formats claims with their compound or pack-attributed identifier (e.g., `[<pack_id>::<claim_id>]` or explicit `[pack_id / claim_id]`), and update `human-quality.ts` to index claims by `qualified_claim_id` when present.
3. **Remediate DEF-IRWAN-03 (`Topic Profiler Ordering`):**
   - In `extractEntityPinnedTopicProfile`, evaluate specific problem syndromes (`kondensasi`, `thermal break`, `popping`) **before** generic material nouns (`kaca`, `aluminium`, `beton`).
   - Allow thermal bridge profiling to inspect substrate keywords (`beton`, `dinding`, `dak`).
4. **Remediate DEF-IRWAN-04 (`Query Bypass`):**
   - Sanitize any caller-supplied `input.searchQueries` through `renderProviderSpecificQuery` or enforce that all queries pass through `planQueries`.
5. **Remediate DEF-IRWAN-05 (`Crawler Header Filter`):**
   - In `isCrawlerOrScraperContamination`, ensure that if the document exceeds $1,000$ characters and contains dense technical keywords, an incidental accessibility link in the first $200$ characters is stripped rather than rejecting the entire document.

---

## 9. GO / NO-GO for Phase 2B

### Formal Decision: **NO-GO FOR PHASE 2B (PENDING REMEDIATION)**

**Rationale:**
1. **Zero Downstream Claims Invariant is Sound:** The pre-retrieval ingestion gate successfully stops out-of-domain sources and guarantees zero claims from rejected documents.
2. **Authoring Boundary is Permissive:** Because `checkResearchReadiness` does not enforce question category coverage (DEF-IRWAN-01), flawed research packs can reach Joko and produce articles lacking physical causes.
3. **Claim Grounding Remains Collapsible:** Because `qualified_claim_id` drops at the Joko prompt boundary (DEF-IRWAN-02), true cross-pack claim provenance is not enforced at runtime.

Phase 2B authoring should remain gated until DEF-IRWAN-01 and DEF-IRWAN-02 are remediated in a controlled implementation session.

---

```
AUDIT COMPLETE — ALL WORKSTATION REPOSITORY INTEGRITY PRESERVED — STOPPING FOR OWNER REVIEW
```
