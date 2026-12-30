# RancangLoka — Irwan Research Acquisition Hardening & Ingestion Gate Report
**Milestone:** `IRWAN-ACQUISITION-HARDENING`  
**Execution Context:** Controlled Local Development (Antigravity Only)  
**Production Authority:** ZERO  
**Date:** 2026-10-24  
**Git Branch:** `feat/jev-lokamedia-integration`  
**Base HEAD:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`

---

## 1. Executive Summary

This engineering remediation directly eliminates upstream research acquisition failures that previously allowed out-of-domain documents—specifically biomedical dissertations, clinical spine infections, healthcare IT software repositories, French bibliographic art listings, and Portuguese web crawler navigation—to enter RancangLoka architectural evidence packs.

### Key Remediation Invariants Enforced:
1. **Entity-Pinned Research Query Planning:** Every query variant dispatched to external scholarly or open discovery engines (CrossRef, Wikipedia, Open-Web) is strictly anchored to the article's primary architectural entity (e.g. `laminated glass`, `tempered glass`, `ceramic tile`, `polyamide thermal break`). Abstract unanchored phrases (e.g. `"differential diagnosis"`, `"evaluation and implementation"`) are strictly forbidden.
2. **Deterministic Source Ingestion Quality Gate (`evaluateSourceIngestionQuality`):** Before any candidate document enters passage extraction or claim synthesis, it undergoes deterministic domain and authenticity evaluation. Documents are assigned auditable decisions: `SOURCE_ACCEPTED`, `SOURCE_REJECTED`, or `SOURCE_REVIEW_REQUIRED`.
3. **HTTP 200 != Relevance:** The gate actively inspects substantive text, rejecting off-topic academic papers and automotive application mismatches (e.g. dielectric spark plug grease) regardless of HTTP 200 status.
4. **Scraper Navigation Rejection:** Multilingual crawler boilerplate (Portuguese OJS headers like `"Saltar para conteúdo principal"`, English/Indonesian navigation) is rejected pre-extraction.
5. **Quality Before Claim Extraction:** If a source is `SOURCE_REJECTED`, zero passages and zero claims are extracted from it. Contaminated documents are completely barred from entering downstream Stage A and Stage B.
6. **Pack-Level Research Readiness Gate (`checkResearchReadiness`):** Packs with zero or insufficient authentic sources (such as historical `wave1/art2`) are marked `RESEARCH_RETRY_REQUIRED` (`NOT_READY`) and halt execution (`status: 'BLOCKED'`), preventing downstream authoring (Joko) from ever executing on contaminated or empty evidence.

---

## 2. Affected Files & Cryptographic Hashes

| File | SHA-256 Digest | Status | Description |
|---|---|---|---|
| `src/lib/editorial/source-ingestion-gate.ts` | `39247259f80c82da464f8c08e5de7fb87756693d51db67d4a01d07f86e8d15bc` | Untracked (New) | Implements source quality decision contract, negative domain pattern bank, crawler navigation filter, and research readiness checker |
| `src/lib/editorial/research-discovery-planner.ts` | `32a8b1cd8a90316931b89af11bc15bc0ba30c1696fb0770ad273d2343d86d84e` | Modified | Added entity-pinned topic profile extraction and anchored provider query rendering (anti-drift) |
| `src/lib/editorial/source-discovery.ts` | `704ca4153482aad8970421477f090aae27c6f308a6e330ad6e9ef4901345b127` | Modified | Re-exported gate contracts, updated pre-rejection checks, added `source_decision` to `RetrievedDocument`, and sanitized passage chunking |
| `src/lib/editorial/irwan-research-runtime.ts` | `71ab168f33c50b9d0b29ccee804d0be7ddfc120050d09e9baad0bcb67ac36a22` | Modified | Wired `sourceDecisionsList`, pre-extraction evaluation across Branches 1, 2, 3 (OA/HTTP), gated `buildEvidenceState`, and added research readiness pre-writing gate |
| `scripts/test-irwan-research-hardening.js` | `884ea601430f67c9de36daf1cef19fcab1e310602c8ca510c3cecfd9b8fe8574` | Untracked (New) | 8-phase dedicated regression test suite covering query drift, contamination rejection, interdisciplinary preservation, and historical pack verification |

---

## 3. Query Planning: Before vs. After

### Root Cause of Query Drift
Previously, `ResearchDiscoveryQueryPlanner` generated abstract scholarly queries by stripping conversational prefixes without ensuring the subject noun phrase was anchored to the primary building entity. When researching comparative glass failure modes, the query builder dispatched:
- Naked CrossRef query: `"differential diagnosis"` $\rightarrow$ Returned biomedical spine paralysis and tuberculous spondylitis papers.
- Naked CrossRef query: `"evaluation and implementation"` $\rightarrow$ Returned hospital electronic health record LLM papers.

### Remediation (`EntityPinnedTopicProfile`)
The planner now separates:
1. `primary_article_entity` (e.g. `"kaca laminasi vs tempered"`, `"keramik lantai"`)
2. `material_or_building_system` (e.g. `"laminated architectural safety glass"`, `"ceramic tile movement joints"`)
3. `reader_problem` (e.g. `"pola pecahan dan bahaya cedera"`, `"popping terangkat meledak"`)
4. `research_question`
5. `evidence_requirement`
6. `geographic_applicability`

### Query Comparison Table

| Article Topic | Discovery Target | Old Query (Unanchored Drift) | New Hardened Query (Entity-Pinned) | Result |
|---|---|---|---|---|
| Laminated vs Tempered Glass | CrossRef | `"differential diagnosis"` | `"laminated glass vs tempered glass failure impact resistance"` | Medical drift permanently blocked |
| Laminated vs Tempered Glass | CrossRef | `"evaluation and implementation"` | `"laminated architectural glass post breakage pvb structural behavior"` | EHR hospital software drift permanently blocked |
| Laminated vs Tempered Glass | Wikipedia (EN) | `"Glass"` | `"Laminated glass"`, `"Toughened glass"` | Compact, exact technical concept retrieval |
| Ceramic Floor Popping | CrossRef | `"failure causes analysis"` | `"ceramic tile floor popping tenting expansion joint causes"` | Anchored to tile screed mechanics |
| Window Condensation | CrossRef | `"thermal bridge mitigation"` | `"window condensation dew point thermal break aluminium"` | Anchored to residential fenestration |

---

## 4. Source Rejection & Evaluation Examples

Every decision is recorded in an auditable `SourceQualityDecision` object containing: `decision`, `article_topic`, `research_question`, `source_id`, `canonical_url`, `document_title`, `evidence_excerpt`, `relevance_rationale`, `applicable_domain`, `confidence_basis`, `rejection_or_escalation_reason`, and `evaluated_at`.

### Concrete Forensic Rejections

#### 1. Medical Dissertation (Skeletal Atrophy)
- **Source ID:** `SRC-HTTP-cand_cr_1791277755197_0`
- **Title:** *Skeletal atrophy and the problem of the differential diagnosis of conditions causing paralysis*
- **Publisher:** Coimbra University Press
- **Decision:** `SOURCE_REJECTED`
- **Applicable Domain:** `NON_ARCHITECTURAL_OUT_OF_DOMAIN`
- **Relevance Rationale:** `OUT_OF_DOMAIN_STRICT_REJECTION: Dokumen terbukti berada di luar domain sains bangunan (medis, klinis, pengukuran busana, politik, atau software).`
- **Confidence Basis:** `Pattern match: \b(?:differential diagnosis|spinal|paralysis|spondylitis|skeletal atrophy)\b`

#### 2. Clinical Spine Infection
- **Source ID:** `SRC-HTTP-cand_cr_1791277755197_3`
- **Title:** *Infectious spondylodiscitis – a challenging problem of differential diagnosis between pyogenic and tuberculous aetiology*
- **Publisher:** Morressier
- **Decision:** `SOURCE_REJECTED`
- **Applicable Domain:** `NON_ARCHITECTURAL_OUT_OF_DOMAIN`
- **Rejection Reason:** `OUT_OF_DOMAIN_REJECTION: Matched pattern \b(?:spondylodiscitis|pyogenic|tuberculous)\b`

#### 3. Hospital Electronic Health Records Software
- **Source ID:** `SRC-HTTP-cand_cr_1791277814321_0`
- **Title:** *Evaluation and implementation of large language model-based applications for electronic health records*
- **Publisher:** Maastricht University
- **Decision:** `SOURCE_REJECTED`
- **Rejection Reason:** `OUT_OF_DOMAIN_REJECTION: Matched pattern \b(?:electronic health records|ehr|clinical nlp)\b`

#### 4. Resilient Vinyl Warranty Study in Ceramic Tile Topic
- **Source ID:** `SRC-HTTP-cand_cr_1791286512921_0`
- **Title:** *Comparison Study of Mold Growth Resistance of Plastic Based Material Flooring (PBM Flooring) and Ceramic Tile Flooring*
- **Publisher:** Clemson University
- **Decision:** `SOURCE_REJECTED`
- **Applicable Domain:** `RESILIENT_PLASTIC_FLOORING`
- **Relevance Rationale:** `MATERIAL_MISMATCH: Dokumen mengevaluasi lantai vinyl/plastik (PBM) terkait garansi pabrik, bukan mekanisme popping ubin keramik dan dilatasi nat.`

#### 5. Automotive Spark Plug Grease in Fenestration Topic
- **Source ID:** `SRC-TEST-SPARKPLUG`
- **Title:** *How to use dielectric silicone grease on automotive spark plugs and battery terminals*
- **Decision:** `SOURCE_REJECTED`
- **Applicable Domain:** `AUTOMOTIVE_ELECTRICAL`
- **Relevance Rationale:** `APPLICATION_MISMATCH: Gemuk dielektrik silikon busi otomotif tidak relevan untuk sains kondensasi jendela hunian.`

---

## 5. True Positive & False Positive Evaluations

The gate distinguishes between false-domain matches and legitimate interdisciplinary physics:

| Test Candidate | Proposed Domain | Gate Decision | Rationale |
|---|---|---|---|
| Polyvinyl Butyral (PVB) interlayer viscoelasticity in laminated architectural glass | Materials Science | `SOURCE_ACCEPTED` | **True Positive:** Legitimate polymer mechanics providing post-breakage fragment retention in safety glazing. |
| Polyamide 66 thermal barrier strips in aluminium extrusions | Thermal Physics | `SOURCE_ACCEPTED` | **True Positive:** Legitimate thermal break engineering reducing linear thermal transmittance $\Psi$. |
| Neutral cure structural silicone joint sealants (ASTM C920) | Polymer Chemistry | `SOURCE_ACCEPTED` | **True Positive:** Legitimate elastomeric sealant preventing moisture infiltration and perimeter air leakage. |
| LBNL THERM 2D finite element heat transfer modeling | Computational Physics | `SOURCE_ACCEPTED` | **True Positive:** Authoritative institutional software for window frame temperature gradient calculation. |
| Nature Portfolio (Scientific Reports) 2025 AI thermal bridge analysis | Applied Physics | `SOURCE_ACCEPTED` | **True Positive:** Peer-reviewed academic thermal bridge research. |
| Incidental "Skip to main content" header on 77 KB Nature paper | Web Crawler Header | `SOURCE_ACCEPTED` | **Avoided False Rejection:** The gate recognizes authentic scientific text $> 500$ chars with legitimate physics patterns, rather than blindly discarding the entire paper for an incidental HTML header. |
| Ancient Babylonian faience tile chronology in tile popping topic | Archaeology | **Excluded** | **True Negative:** Chronological trivia excluded by `isAncientHistoryTrivia` while modern thin-set mortar and expansion joints are preserved. |

---

## 6. Historical Pack Regression Results (Task 5)

Without mutating any historical evidence pack files on disk, each pack was independently evaluated against `evaluateSourceIngestionQuality` and `checkResearchReadiness`:

| Pack Identifier | Topic | Sources Evaluated | Accepted | Rejected | Readiness Status | Authoring Eligible? | Notes |
|---|---|---|---|---|---|---|---|
| `wave1/art2` | Laminated vs Tempered Glass | 4 | **0** | **4** | **`RESEARCH_RETRY_REQUIRED`** | **NO (`false`)** | Pack was 100% contaminated by medical dissertations, EHR software, and French art listings. Correctly marked `NOT_READY`. |
| `wave1/art1` | Ceramic Floor Popping | 5 | **4** | **1** | **`READY_FOR_AUTHORING`** | **YES (`true`)** | Clemson PBM vinyl study rejected. BSI standards and modern tile engineering accepted. Ancient history trivia filtered. |
| `restore-1/artA` | Window Condensation | 7 | **7** | **0** | **`READY_FOR_AUTHORING`** | **YES (`true`)** | Architectural glass, thermal transmittance, curtain walls, window, silicone polymer sealants, EPA, and LBNL accepted. |
| `restore-1/artB` | Thermal Bridge | 4 | **4** | **0** | **`READY_FOR_AUTHORING`** | **YES (`true`)** | Thermal bridge, building insulation, Nature 2025 AI thermal bridge research, and LBNL THERM accepted. |

---

## 7. Deterministic Lifecycle & Fail-Closed Pre-Writing Gate

The research acquisition pipeline enforces a deterministic lifecycle:

```mermaid
flowchart TD
    DISC[DISCOVERY: Multi-Provider Search] --> PRE_CHK{Pre-Retrieval Strict Filter}
    PRE_CHK -->|Out of Domain| DROP[Lifecycle: REJECTED_PRE_RETRIEVAL]
    PRE_CHK -->|Eligible| RETR[RETRIEVAL: HTTP / OA / API Fetch]
    RETR --> GATE{SOURCE INGESTION QUALITY GATE}
    GATE -->|SOURCE_REJECTED| BLK[Lifecycle: REJECTED_PRE_RETRIEVAL<br/>Zero Passages Extracted<br/>Zero Claims Created]
    GATE -->|SOURCE_ACCEPTED| EXT[PASSAGE & CLAIM EXTRACTION]
    EXT --> EV_GATE[EVIDENCE QUALITY GATE]
    EV_GATE --> READINESS{RESEARCH READINESS GATE}
    READINESS -->|Insufficent / Retry| STOP_JOKO[status: BLOCKED<br/>finalGateStatus: RESEARCH_RETRY_REQUIRED<br/>Joko Authoring PREVENTED]
    READINESS -->|READY_FOR_AUTHORING| HUMAN_GATE[status: COMPLETED<br/>finalGateStatus: IRWAN_EVIDENCE_V4_HUMAN_REVIEW_REQUIRED<br/>Chief Editor Audit Required]
```

### Invariants:
1. Rejected sources never enter `retrievedDocs` or `evidencePack`.
2. `buildEvidenceState` filters out any document that is blocked or has `source_decision.decision === 'SOURCE_REJECTED'`.
3. If total accepted sources $< 2$ (or $< 1$ authoritative institutional source) or claims $< 5$, `checkResearchReadiness` returns `readiness_status: 'RESEARCH_RETRY_REQUIRED'`, deterministically stopping execution before Joko can be called.

---

## 8. Regression Test Results

### 1. Dedicated Hardening Suite (`scripts/test-irwan-research-hardening.js`)
- **Status:** **8/8 PASSED** (Execution code: 0)
- **Tests Passed:**
  - Test 1: Entity-Pinned Research Planning & Anti-Drift $\rightarrow$ PASS
  - Test 2: Cross-Domain Academic Contamination Rejection $\rightarrow$ PASS
  - Test 3: Authentic Interdisciplinary Materials Science Preservation $\rightarrow$ PASS
  - Test 4: HTTP 200 With Unrelated Document Content $\rightarrow$ PASS
  - Test 5: Scraper Navigation and Multilingual Crawler UI Rejection $\rightarrow$ PASS
  - Test 6: Ancient Ceramic Chronology Exclusion $\rightarrow$ PASS
  - Test 7: Historical Contamination Regression Across 4 Archived Packs $\rightarrow$ PASS
  - Test 8: Fail-Closed Behavior & Zero Claims from Rejected Sources $\rightarrow$ PASS

### 2. Full Surrounding Regression Suites
- `node scripts/test-research-discovery-capability.js` $\rightarrow$ **21/21 PASSED**
- `node scripts/test-evidence-quality-gate.js` $\rightarrow$ **15/15 PASSED**
- `node scripts/test-evidence-quality-runtime-integration.js` $\rightarrow$ **10/10 PASSED**
- `node scripts/test-research-acquisition-orchestration.js` $\rightarrow$ **12/12 PASSED**
- `node scripts/test-evidence-phase2a-remedial.js` $\rightarrow$ **6/6 PASSED**
- `npx tsc --noEmit` $\rightarrow$ **0 ERRORS** (Exit code: 0)

---

## 9. Remaining Unresolved Failures & Next Steps

1. **Historical `wave1/art2` Requires Fresh Acquisition:**
   - Because `wave1/art2` was 100% contaminated upstream, no genuine claims exist in the historical artifact.
   - Now that entity-pinned planning and the ingestion gate are active, `wave1/art2` should be re-acquired in a controlled live research session (using the hardened query planner) to generate a genuine architectural glass evidence pack (ASTM C1048, ASTM C1172, SNI 15-0047, PVB interlayer physics).
2. **Phase 2B Joko Prompt Integration:**
   - The newly structured `source_decisions` and `research_readiness` records in `evidencePack` should be reflected into Joko's prompt qualification to ensure Joko cites only sources with `SOURCE_ACCEPTED` status.

---

## 10. Operational Constraints Attestation

- **Production Authority:** Zero.
- **Production D1 Writes:** Zero.
- **Protected Articles (4 and 9992):** Untouched.
- **Publication & Schedulers:** Completely offline/disabled.
- **External LLM Calls:** Zero.
- **Historical Evidence Packs:** 100% read-only (zero modifications).
- **Git State:** Preserved without commit, push, stash, reset, or clean.

**STATUS: READY FOR OWNER REVIEW.**
