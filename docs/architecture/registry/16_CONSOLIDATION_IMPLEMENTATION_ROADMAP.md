# 16. Consolidation Implementation Roadmap
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Strategic Planning, Phased Engineering Roadmap & Risk Governance  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Phased Implementation Strategy

Following the Owner's directive (Priority P0), this roadmap establishes a **dependency-aware, risk-managed migration plan** to transition the RancangLoka ecosystem from its current state (Git `657f2c6`) into the Target Architecture (`15_TARGET_ARCHITECTURE_BLUEPRINT.md`).

To protect active editorial assets and prevent regressions, refactoring is executed in **4 sequential phases**. No phase may commence until all validation criteria of the preceding phase pass unconditionally.

---

## 2. Master Phase Timeline & Dependency Graph

```mermaid
flowchart LR
    P0[Phase 0:\nP0 Generalization &\nHardcode Purge\n(Est. 3-4 Days)]
    P1[Phase 1:\nP1 Repeatable Production\n3-5 Articles/Day\n(Est. 5-7 Days)]
    P2[Phase 2:\nP2 Modular Plugins &\nProvider Adapters\n(Est. 5-6 Days)]
    P3[Phase 3:\nP3 Scaled Production\n10-20 Articles/Day\n(Future Horizon)]

    P0 -->|Gates Verified| P1
    P1 -->|Cadence Proven| P2
    P2 -->|System Modular| P3
```

---

## 3. Detailed Phase Breakdown

---

### 3.1. Phase 0: P0 Generalization & Hardcode Purge
* **Objective:** Eliminate all article-specific and topic-specific hardcoding across the editorial and media pipelines, unlocking true archetype-driven generalization.
* **Prerequisites:** Full inventory approval (`01` through `15`). Git branch `refactor/generalization-p0`.
* **Key Work Packages:**
  1. **Purge Topic Switches:** Remove `isRoof` in `editorial-planner.ts:897`, `isKitchenVentilation` in `nadia-visual-storyboard.ts:158`, and specific article ID checks.
  2. **Generalize House Identity Lock:** Refactor `CoverObservedSceneLock` in `house-identity.ts:54-76` from fixed kitchen fields (`countertop`, `cooktop`) to a generic `ObservedRoomAttributes` dictionary.
  3. **Implement Canonical Archetype Classifier:** Replace crude substring matching in `detectEditorialArticleFamily()` with the multi-token semantic scoring engine defined in `08_EDITORIAL_ARCHETYPE_MATRIX.md`.
  4. **Camera Rig Terminology Integration:** Update Kling Omni prompt generation to use explicit physical camera rig terminology (`orthogonal 90° profile`, `isometric 45° corner`) and dynamic negative prompts to combat image conditioning clinging.
* **Risk Mitigation:**
  - Golden Article #9993 and Staging Article #10011 are frozen as immutable regression benchmarks.
  - Test suite `test-editorial-runtime-4a-generalization.js` must pass across all 6 archetypes.
* **Estimated Effort:** 3–4 Engineering Days.
* **Exit Gate:** 100% pass on generalization tests; zero topic-specific `if/else` checks remaining in `src/lib/editorial/`.

---

### 3.2. Phase 1: P1 Repeatable Production Pipeline (3–5 Articles/Day)
* **Objective:** Stabilize daily operations, consolidate the fragmented script catalog, and establish clean CLI tooling for end-to-end production.
* **Prerequisites:** Phase 0 complete and verified.
* **Key Work Packages:**
  1. **Script Catalog Consolidation:**
     - Archive 450+ legacy milestone scripts into `scripts/archive/`.
     - Standardize 15 canonical operational CLI scripts under `scripts/ops/` (e.g. `run-pipeline.js`, `generate-storyboard.js`, `verify-gates.js`).
     - Migrate regression tests to a structured `tests/` directory runnable via `npm test`.
  2. **Sequential Local Job Queue:** Implement simple, robust sequential async task execution in local Node.js / SQLite ($0 infra cost, zero race conditions).
  3. **Unified Ingestion & Reader Preview Verification:** Harden Reader Preview route (`/admin/preview/[slug]`) to support instant live rendering of all 6 archetypes on mobile and desktop viewports.
  4. **Complete Article #10011 Media Storyboard:** Finalize the remaining 2 inline photo candidates for Article #10011 under the generalized camera rig engine and obtain Human Owner approval.
* **Risk Mitigation:**
  - Automated pre-flight checks enforce single-shot / 2-shot Kling unit limits ($\le 16$ units).
  - Production D1 remains strictly read-only during staging dry runs.
* **Estimated Effort:** 5–7 Engineering Days.
* **Exit Gate:** Hermes successfully produces and stages 3 distinct archetype articles in 24 hours with zero manual code modifications and zero test failures.

---

### 3.3. Phase 2: P2 Modular Plugin System & Provider Abstraction
* **Objective:** Formalize abstract interfaces for LLM providers, image engines, and quality evaluators, eliminating direct vendor coupling.
* **Prerequisites:** Phase 1 complete and stable.
* **Key Work Packages:**
  1. **Implement Extension Interfaces:** Implement TypeScript contracts from `11_ADDON_EXTENSION_CONTRACT.md` (`ArticleArchetypePlugin`, `LLMProviderAdapter`, `ImageProviderAdapter`, `QualityGatePlugin`).
  2. **Provider Adapter Decoupling:** Wrap SumoPod, OpenRouter, Kling AI, and Fal.ai in compliant adapter classes with standardized error handling and quota metrics.
  3. **Declarative Archetype Loading:** Convert the 6 hardcoded archetypes into standalone plugin modules under `src/lib/editorial/archetypes/`.
  4. **Dynamic Quality Gate Pipeline:** Allow registering new automated gates (e.g. accessibility, link health) without modifying core orchestration loops.
* **Risk Mitigation:**
  - Adapter fallback paths ensure that primary provider outages trigger immediate safe pauses without data loss.
* **Estimated Effort:** 5–6 Engineering Days.
* **Exit Gate:** Successfully executing an end-to-end dry-run swapping between SumoPod and a mock LLM adapter via configuration flag alone.

---

### 3.4. Phase 3: P3 Scaled Production (10–20 Articles/Day)
* **Objective:** Scale publishing throughput, introduce automated batch staging, and integrate secondary distribution channels.
* **Prerequisites:** Phase 2 complete. Daily operational stability proven over 30 consecutive days.
* **Key Work Packages:**
  1. **Automated Batch Scheduling:** Batch topic intake and parallel evidence compilation during off-peak hours.
  2. **Multi-Channel Distribution Plugins:** Implement `DistributionChannelPlugin` for automated syndication to Telegram, newsletter services, and social graphs.
  3. **Evaluate Jev Active Mode Transition:** Analyze 500+ shadow decision records to determine if TypeSafe Jev can graduate from shadow mode to advisory gating.
  4. **Edge CDN Optimization:** Fine-tune Cloudflare Cache Rules and stale-while-revalidate headers for sub-30ms global TTFB.
* **Risk Mitigation:**
  - Circuit Breakers and Safety Envelopes enforce strict daily publishing ceilings (max 20 articles/day, max 1 article / 30 min).
* **Estimated Effort:** Future Horizon (Evaluated post-Phase 2).
* **Exit Gate:** Sustained multi-day production of 10+ articles/day with zero human editorial quality degradation.

---

## 4. Phase Risk and Effort Summary

| Phase | Core Objective | Primary Risk | Mitigation Strategy | Target Effort | Status |
|---|---|---|---|---|---|
| **Phase 0** | Generalization & Hardcode Purge | Regression on Article #10011 / #9993 | Frozen regression benchmarks + automated suite | 3–4 days | **READY TO START** |
| **Phase 1** | Repeatable Production (3–5/day) | Operational CLI confusion | Script catalog consolidation to 15 core tools | 5–7 days | Planned |
| **Phase 2** | Modular Plugin Architecture | Abstraction overhead / performance | Zero untyped contracts + lean adapter layer | 5–6 days | Planned |
| **Phase 3** | Scaled Production (10–20/day) | Quality dilution at high volume | Strict Human Approval Boundary retained | Future | Planned |

---

## 5. Governance and Verification Protocol

Every phase must conclude with a formal **Phase Review Meeting with the Human Owner**:
1. Live execution of the automated verification suite.
2. Demonstration of the Reader Preview on real mobile and desktop devices.
3. Provenance and financial unit audit confirming zero unauthorized API spend.
4. Formal Git tag marking the milestone (e.g. `v2.0-phase0-generalization-complete`).
