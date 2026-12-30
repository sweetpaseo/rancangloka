# 🛡️ RancangLoka Evidence Pipeline Hardening Phase 1 Report

> **STATUS:** PHASE 1 COMPLETE — VERIFIED LOCAL TEST HARNESS & CONTROLLED REPLAY  
> **DATE:** 2026-10-23  
> **AUTHORITY:** ZERO (Antigravity Read/Write Isolated to Local Workspace; No Production D1 Mutations, No Deployment, No External LLM Calls, No Git Commit/Push)  
> **TARGET REPOSITORY:** `rancangloka-astro/`  
> **BRANCH:** `feat/jev-lokamedia-integration` (HEAD `ab9b6ed`)

---

## 1. Executive Summary

Following the forensic verification established in [`docs/editorial/RANCANGLOKA_EVIDENCE_DIAGNOSTIC_CORRECTION.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/RANCANGLOKA_EVIDENCE_DIAGNOSTIC_CORRECTION.md), **Phase 1 of Evidence Pipeline Hardening** has been implemented and tested.

This phase strengthens upstream evidence extraction and editorial relevance selection without weakening the deterministic grounding gate or adding lexical shortcuts.

### Key Milestones Achieved:
1. **Sentence-Boundary-Aware Extraction:** Eliminated the 500-character hard substring slice (`s.slice(0, 500)`) in [`src/lib/editorial/source-discovery.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/source-discovery.ts). Proportions, decimals, and units (`160 W/mK`, `0.3 W/mK`) are now terminated cleanly at grammatical sentence boundaries without truncating propositions. The complete raw source passage is preserved separately (`original_passage`).
2. **Topic-Scoped Evidence Selection (4-Tier Taxonomy):** Implemented [`classifyClaimEditorialRelevance()`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/article/human-quality.ts) distinguishing physical building science (universal thermodynamics, ISO 10077) from foreign statutory building regulations (`ASHRAE 90.1`, `Bouwbesluit`, `EnEV`, `UK Document L`, `NZ Clause H1`, `Soviet SNiP`) and historical discovery trivia (`1931 Kistler aerogel`).
3. **Artifact Lifecycle & Stage Provenance:** Fixed the fallback in [`scripts/content-bootstrap/trials/run-independent-e2e-validation.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/run-independent-e2e-validation.js) that wrote raw Joko manuscripts under Nadia filenames when grounding failed. Stage progression is now explicitly audited (`JOKO_GENERATED` → `GROUNDING_BLOCKED` → `NADIA_NOT_EXECUTED`).
4. **Controlled Offline Replay:** Verified on the historical 54-claim `artB` evidence pack. Exactly 10 foreign/history claims and 1 reference stub were excluded, while all 43 valid physical/material claims were retained. When evaluated against the historical RAW manuscript, the grounding gate remained strictly **fail-closed** (`isValid: false`, `GROUNDING_REVIEW_REQUIRED`).
5. **Zero Regression:** All 8 hardening tests, 7 Joko claim reconciliation tests, 12 assertion accountability tests, 22 human writing quality tests, and 11 evidence grounding tests passed. `npx tsc --noEmit` completed with 0 errors.

---

## 2. Files Changed & Module Hashes

| File | Change Description | SHA-256 Hash |
| :--- | :--- | :--- |
| [`src/lib/editorial/source-discovery.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/source-discovery.ts) | Implemented `extractSentenceBoundaryExcerpt()`, preserving full `original_passage` and flagging `is_insufficient` / `is_truncated`. | `d10770133e2adf92bc0fc2ac33976dbdf660042e19dcece25696b8d03eb130d6` |
| [`src/lib/article/human-quality.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/article/human-quality.ts) | Added 4-tier relevance classifier (`classifyClaimEditorialRelevance`), expanded foreign statutory patterns, and integrated relevance filter into `generateAuthorSafeClaims`. | `7940b034c3342c9908998d1b47afc94fe7c4035388b9d4f47f0490b4202eebb5` |
| [`src/lib/editorial/editorial-planner.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts) | Updated `auditFactualClaimsTaxonomy` to filter out `OUT_OF_SCOPE` and `INSUFFICIENT_EVIDENCE` claims from `verified_evidence`. | `13443c8c6c47a2566aafcc6fdf425d725583130dbc202832ac3192932a924a8c` |
| [`scripts/content-bootstrap/trials/run-independent-e2e-validation.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/run-independent-e2e-validation.js) | Enforced explicit stage lifecycle (`JOKO_GENERATED`, `GROUNDING_BLOCKED`, `NADIA_NOT_EXECUTED`). Prevented emission of phantom Nadia artifact when grounding blocks. | `efcc45afc907b23f206d7ec2c3d2d42d17209ac543ddec0a4a5a58f0d0970362` |
| [`scripts/test-evidence-pipeline-hardening.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-evidence-pipeline-hardening.js) | Authoring of 8 dedicated regression tests covering sentence boundaries, provenance, stubs, foreign regulations, physics retention, topic relevance, lifecycle, and ID preservation. | `11a6f015601fc39a63a52bf0b09497be788707fe920b0544d0e747788f99f742` |

---

## 3. Root Causes Addressed

### Root Cause 1: 500-Character Hard Substring Slicing
* **Problem:** In [`src/lib/editorial/source-discovery.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/source-discovery.ts), raw passages and claims were extracted using `sentence.slice(0, 500)`. In the `artB` trial, 35 out of 54 claims were sliced exactly at character 500, splitting technical propositions, decimals, and formulas mid-sentence.
* **Resolution:** Replaced with `extractSentenceBoundaryExcerpt()`. The extractor looks ahead for grammatical sentence terminators (`.`, `!`, `?`), protects abbreviations (`e.g.`, `i.e.`, `vs.`, `SNI 1727:2020`), decimals (`0.25`, `15.8`), and units (`W/mK`, `W/m²`), cutting only at clean sentence boundaries. The full source passage is preserved untouched in `original_passage`.

### Root Cause 2: Foreign Building Codes Leaking into Indonesian Editorial Brief
* **Problem:** In [`src/lib/article/human-quality.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/article/human-quality.ts), regex matching in `resolveEvidenceScope` allowed US attic insulation standards (`CLM-019`), ASHRAE 90.1 (`CLM-025`), Russian gas infrastructure (`CLM-026`), Australian NCC (`CLM-027`), Chinese climate zones (`CLM-028`), German EnEV (`CLM-029`), Dutch Bouwbesluit (`CLM-030`), New Zealand H1 (`CLM-031`), and UK Approved Document L (`CLM-032`) to pass through as universal physics (`UNIVERSAL_PHYSICS`).
* **Resolution:** Implemented `classifyClaimEditorialRelevance()` with a 4-tier taxonomy (`DIRECTLY_RELEVANT`, `SUPPORTING_CONTEXT`, `OUT_OF_SCOPE`, `INSUFFICIENT_EVIDENCE`). Non-Indonesian statutory codes and historical trivia are flagged as `OUT_OF_SCOPE` and blocked from `generateAuthorSafeClaims()` and `editorial-planner.ts` unless the topic explicitly requests an international comparative study (`isForeignComparisonTopic`).

### Root Cause 3: Reference Stubs Treated as Usable Evidence
* **Problem:** Wikipedia navigational cross-references such as `CLM-041` (*"See insulated glass and quadruple glazing for discussion of windows."*) were treated as substantive factual claims.
* **Resolution:** Added `REFERENCE_STUB_PATTERNS` and length sanity guards (< 50 chars). Any reference stub or truncated excerpt is flagged as `INSUFFICIENT_EVIDENCE` and excluded from the authoring brief.

### Root Cause 4: Phantom Nadia Artifact on Grounding Halt
* **Problem:** When grounding halted in [`run-independent-e2e-validation.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/run-independent-e2e-validation.js), the script fell back to `jobResult.finalDraft` (which contained the ungrounded Joko RAW draft) and saved it as `e2e-independent-kusen-nadia.md`, creating the misleading illusion that Nadia had refined the text.
* **Resolution:** Updated Section 5 and 6 of `run-independent-e2e-validation.js`. `nadiaManuscript` is only retrieved if `isNadiaExecuted` (`rawAttempt.nadiaResult.refinedMarkdown`) is present. If grounding blocks, stage logging explicitly records `GROUNDING_BLOCKED` and `NADIA_NOT_EXECUTED`, and `e2e-*-nadia.md` is strictly suppressed.

---

## 4. Controlled Replay Results (artB Historical Pack)

The revised evidence preparation was executed against the frozen historical `artB` evidence pack ([`scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/wave1b-retry/artB/evidence-pack.json)) with zero external API calls:

```
--- REPLAY AUDIT OF 54 CLAIMS ---
Total Claims:                 54
Directly Relevant:            17
Supporting Context:           26
Out of Scope:                 10  (Blocked from authoring)
Insufficient Evidence:         1  (Blocked from authoring)
Retained for Joko Authoring:  43
```

### Breakdown of Excluded Claims:

| Claim ID | Category | Proposition Snippet | Exclusion Reason |
| :--- | :--- | :--- | :--- |
| **CLM-019** | `OUT_OF_SCOPE` | *For example, in the US the insulation standard for attics, is recommended...* | US regional attic recommendation; not applicable to Indonesian residential guidance. |
| **CLM-025** | `OUT_OF_SCOPE` | *The thermal insulation requirements in the United States follow the ASHRAE 90.1...* | US commercial building code (ASHRAE 90.1). |
| **CLM-026** | `OUT_OF_SCOPE` | *In Russia, the availability of abundant and cheap gas has led to poorly insulated...* | Russian gas subsidy commentary and Soviet SNiP regulations. |
| **CLM-027** | `OUT_OF_SCOPE` | *The thermal insulation requirements of Australia follow the climate of the building...* | Building Code of Australia (NCC) regional climate zones. |
| **CLM-028** | `OUT_OF_SCOPE` | *China has various climatic characters, which are divided by geographic...* | Chinese GB 50176 regional climate divisions. |
| **CLM-029** | `OUT_OF_SCOPE` | *Germany established its requirements of building energy efficiency in 1977...* | German EnEV / GEG statutory history. |
| **CLM-030** | `OUT_OF_SCOPE` | *The building decree (Bouwbesluit) of the Netherlands makes a clear distinction...* | Dutch municipal building decree (Bouwbesluit). |
| **CLM-031** | `OUT_OF_SCOPE` | *Insulation requirements for new houses and small buildings in New Zealand are...* | New Zealand Building Code (Clause H1). |
| **CLM-032** | `OUT_OF_SCOPE` | *Insulation requirements are specified in the Building regulations and in England...* | UK Building Regulations Approved Document L. |
| **CLM-036** | `OUT_OF_SCOPE` | *Aerogel was first discovered by Samuel Stephens Kistle in 1931...* | Historical discovery trivia unrelated to architectural specifications. |
| **CLM-041** | `INSUFFICIENT_EVIDENCE` | *See insulated glass and quadruple glazing for discussion of windows.* | Wikipedia navigational cross-reference stub without evidence proposition. |

### Retention of Valid Physical Science:
All 43 remaining claims—including ISO 10077 calculation principles, linear thermal transmittance ($\Psi$-values), polyamide vs aluminium conductivity (0.3 vs 160 W/mK), condensation mechanisms, and architectural profile details—are retained under `DIRECTLY_RELEVANT` or `SUPPORTING_CONTEXT`.

---

## 5. Grounding Gate Fail-Closed Verification

To adhere strictly to invariant constraints, the historical RAW manuscript ([`scripts/content-bootstrap/trials/e2e-independent-kusen-raw.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/e2e-independent-kusen-raw.md)) was evaluated against the filtered evidence pack.

* **Result:** `isValid: false`, `status: GROUNDING_REVIEW_REQUIRED`.
* **Assertion Accounting:**
  * Total Spans: 76
  * Grounded / Entailed Spans: 44
  * Entailment Mismatches: 7
  * Unaccounted / Unresolved Assertions: 25
* **Conclusion:** Changing evidence preparation did **not** artificially force a `PASS` on ungrounded prose. The grounding gate remains 100% fail-closed against extraneous assertions (e.g., soundproofing claims and arbitrary dew-point figures not supported by primary sources).

---

## 6. Regression Test Suite Results

All tests executed successfully in the local environment:

| Suite | Tests | Result | Notes |
| :--- | :--- | :--- | :--- |
| `scripts/test-evidence-pipeline-hardening.js` | 8 | ✅ 8/8 PASS | Dedicated Phase 1 regression tests (truncation, provenance, stubs, foreign codes, physics, relevance, lifecycle, IDs). |
| `scripts/test-joko-claim-reconciliation.js` | 7 | ✅ 7/7 PASS | Cross-lingual stem matching, numeric blocks, practical guidance taxonomy. |
| `scripts/test-assertion-accountability.js` | 12 | ✅ 12/12 PASS | 1:1 assertion accounting, bi-directional span reconciliation, non-claim prose. |
| `scripts/test-editorial-human-quality.js` | 22 | ✅ 22/22 PASS | Human writing gate, anti-slop, capability ownership, live ops mapping. |
| `scripts/test-editorial-evidence-grounding-hardening.js` | 11 | ✅ 11/11 PASS | Provenance locators, synthetic sentence detection, claim entailment. |
| `scripts/test-source-acquisition-authenticity.js` | 10 | ✅ 10/10 PASS | Real vs fixture provenance, snapshot verification. |
| `scripts/test-evidence-quality-gate.js` | 15 | ✅ 15/15 PASS | Multi-stream source relevance, concentration risk, off-topic detection. |
| `scripts/test-evidence-quality-runtime-integration.js` | 10 | ✅ 10/10 PASS | Runtime evidence filtering, proposition coverage gate. |
| `npx tsc --noEmit` | N/A | ✅ 0 ERRORS | Full TypeScript type check clean. |

---

## 7. Remaining Grounding Blockers & Phase 2 Scope

### Remaining Blockers in the Authoring Pipeline:
1. **Joko Assertion Drift:** In the independent trial, Joko Luna introduced assertions not present in the research pack (e.g. acoustic isolation benefits of thermal breaks, exact dew-point temperature calculations). While evidence hardening successfully cleans what is sent *to* Joko, Joko still requires tighter prompt boundary grounding to prevent introducing un-researched propositions.
2. **Entailment Verifier Nuances:** Certain valid paraphrases of multi-factor insulation were flagged as `CLAIM_USAGE_ENTAILMENT_MISMATCH` because the verifier required strict clause-level subject-predicate alignment.

### Proposed Phase 2 Scope:
1. **Prompt Grounding Constraints for Joko:** Feed the filtered, topic-scoped claim brief into the authoring prompt with explicit negative bounds (*"Do not introduce acoustics, fire ratings, or specific numerical dew-points unless explicitly present in the verified claims list"*).
2. **Entailment Verifier Semantic Calibration:** Calibrate the deterministic semantic verifier to recognize valid technical paraphrases while maintaining absolute zero tolerance for numerical hallucination.
3. **Controlled Full Re-run (Wave 1B Topic):** Execute an end-to-end dry run with the hardened pipeline on the thermal break topic once owner review approves Phase 1.

---

> **GATE STATUS:** STOPPING FOR OWNER REVIEW.  
> No production mutations were made. Working tree remains clean of unauthorized commits.
