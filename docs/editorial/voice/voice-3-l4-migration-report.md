# 📋 RancangLoka — Editorial Voice 3.0 (Level L4) Migration & Rollout Report

**Standard Name:** `RANCANGLOKA EDITORIAL VOICE 3.0`  
**Level:** `L4 — SANTAI BERISI`  
**Style:** `NATURAL CONVERSATIONAL / HUMAN-FIRST / EXPERT-GROUNDED`  
**Milestone:** `EDITORIAL_VOICE_3_L4`  
**Date:** 2026-10-25  
**Executor:** Antigravity (Local Authorized Mode, Zero External LLM Calls, Zero Production Authority)  
**Status:** `VOICE_3_L4_READY_FOR_OWNER_EVALUATION`  

---

## 1. Executive Summary

RancangLoka has developed and calibrated **Editorial Voice 3.0 (Level L4 — Santai Berisi)** to upgrade the editorial pipeline from rigid, academic, and translationese-heavy prose to natural, conversational Indonesian homeowner advice.

The golden reference (`docs/editorial/voice/golden-samples/article-b-l4.md`) served as the calibration anchor. Using strictly local authorized execution, we have verified that:
1. **Nadia's Voice 3.0 L4 Evaluator** (`src/lib/editorial/nadia-voice-l4.ts`) accurately scores conversational naturalness, reader empathy, analogy clarity, technical accessibility, sentence rhythm, anti-repetition, anti-template headings, practical actionability, and tone restraint.
2. The Golden Sample achieved **100/100 (`VOICE_3_L4_PASS`)**, whereas the baseline candidate (`article-b-final-candidate.md`) scored **95/100 (`VOICE_3_L4_REVISION_REQUIRED`)**, failing on Conversational Naturalness (68/100) due to formal syntactic stiffness and absence of conversational transition markers.
3. **Rina's Factual Authority** remains completely uncompromised. Deterministic checks prove that while all 7 core technical concepts are present in the L4 text, conversational paraphrasing reduces literal lexical token overlap with formal source claims. The deterministic entailment verifier correctly refuses to guess semantic equivalence without an authorized model (`DeterministicSemanticVerifier` fail-closed invariant preserved).

---

## 2. Phase-by-Phase Deliverable Matrix

| Phase | Description | Deliverable Artifact | Status |
|---|---|---|---|
| **Phase 1** | Editorial Voice 3.0 Specification | [`docs/editorial/voice/editorial-voice-3-0.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/editorial-voice-3-0.md) | ✅ Complete |
| **Phase 2** | Joko L4 Authoring Contract | [`docs/editorial/voice/joko-l4-authoring-contract.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/joko-l4-authoring-contract.md) | ✅ Complete |
| **Phase 3** | Nadia L4 Evaluation Specification & Code | [`docs/editorial/voice/nadia-l4-evaluation-spec.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/nadia-l4-evaluation-spec.md)<br>[`src/lib/editorial/nadia-voice-l4.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/nadia-voice-l4.ts) | ✅ Complete |
| **Phase 4** | Rina Factual Authority & Entailment Preservation | Deterministic Semantic Verifier & Assertion Engine Guardrails intact | ✅ Complete |
| **Phase 5** | Golden Sample Calibration Guide | [`docs/editorial/voice/golden-sample-calibration-guide.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/golden-sample-calibration-guide.md) | ✅ Complete |
| **Phase 6** | Controlled Trial Runner & Audit Artifact | [`scripts/test-editorial-voice-l4-trial.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-editorial-voice-l4-trial.js)<br>[`docs/editorial/voice/trial-l4-audit-result.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/trial-l4-audit-result.json) | ✅ Complete |
| **Phase 7** | Migration & Rollout Plan | This document | ✅ Complete |

---

## 3. Controlled Trial Results (Article B Calibration)

The controlled trial evaluated both the **Golden Sample (L4)** and the **Baseline Candidate (L3 Final Candidate)** under identical deterministic harnesses.

### 3.1 Nadia Evaluation Comparison

| Dimension | Golden Sample (L4) | Baseline Candidate (L3) | L4 Benchmark Requirement |
|---|---|---|---|
| **Conversational Naturalness** | **100/100 (PASS)** | 68/100 (FAIL) | Natural Indonesian flow, conversational markers (Nah, Tapi, Coba cek) |
| **Reader Empathy & Opening** | **100/100 (PASS)** | 100/100 (PASS) | Starts from concrete observation, no abstract thesis statement |
| **Explanation Clarity & Analogy** | **100/100 (PASS)** | 100/100 (PASS) | Concrete physical everyday analogy (gelas es, jalan pintas) |
| **Technical Accessibility** | **100/100 (PASS)** | 100/100 (PASS) | Plain Indonesian translation alongside technical terms |
| **Sentence Rhythm & Breathing** | **100/100 (PASS)** | 96/100 (PASS) | Varied paragraph length (1-4 sentences), avg 34 words/paragraph |
| **Anti-Repetition** | **100/100 (PASS)** | 100/100 (PASS) | Zero cross-heading phrase duplication or loop clusters |
| **Anti-Template Headings** | **100/100 (PASS)** | 100/100 (PASS) | Question and action-oriented headings without repetitive prefixes |
| **Practical Actionability** | **100/100 (PASS)** | 100/100 (PASS) | Concrete diagnostic steps before buying/renovating |
| **Tone & Restraint** | **100/100 (PASS)** | 100/100 (PASS) | Zero slang violations (`lo/gue/boncos`), respectful advisory tone |
| **Overall Decision** | **VOICE_3_L4_PASS** | **VOICE_3_L4_REVISION_REQ** | Threshold >= 85 and all dimensions >= 75 |

### 3.2 Measurable Prose Signals

| Metric | Golden Sample (L4) | Baseline Candidate (L3) | Note |
|---|---|---|---|
| **Total Words** | 1,062 words | 1,942 words | Golden Sample is 45% more concise without losing core facts |
| **Paragraph Count** | 31 paragraphs | 35 paragraphs | Golden Sample uses shorter paragraphs |
| **Average Words/Paragraph** | 34 words | 55 words | High readability, natural conversational breath |
| **Checklist Items** | 4 items (1 list) | 12 items (3 lists) | List is focused on immediate homeowner diagnostic checks |
| **Conversational Transitions** | 11 occurrences | 1 occurrence | Authentic Indonesian advisory cadence |
| **Slang Violations** | 0 | 0 | Preserves journalistic authority and editorial dignity |

---

## 4. Factual Authority & Entailment Findings (Phase 4)

A central architectural finding of this mission involves the interaction between **conversational Indonesian prose** and **deterministic entailment verification**:

1. **Semantic Fact Preservation:**
   All 7 core technical concepts of Article B are preserved in the Golden Sample:
   - Kusen aluminium sebagai jalur perambatan panas (*thermal bridge*)
   - Peran *thermal break* sebagai lapisan pemisah termal
   - Kondensasi akibat permukaan dingin bertemu uap air di udara
   - Pengaruh suhu permukaan dan batas kelembapan pada kondensasi
   - Perlunya ventilasi udara segar yang terkontrol
   - Risiko kebocoran kronis, noda jamur, dan kerusakan dinding
   - Beban panas matahari terutama lewat kaca bukaan
2. **Deterministic Entailment Boundary:**
   When prose transitions from formal academic phrasing (*"Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material..."*) to conversational Indonesian (*"Aluminium punya satu sifat yang perlu kita kenali: material ini mudah menghantarkan panas..."*), literal lexical token overlap with English/formal Indonesian source claims drops.
3. **Preservation of Guardrails:**
   As mandated in Phase 4:
   > *"Never reuse a historical PASS verdict for substantively rewritten text. Never weaken the evidence verifier simply to accommodate the new style."*
   The `DeterministicSemanticVerifier` correctly returned `UNCERTAIN` (fail-closed) rather than hallucinating entailment authority.
4. **Resolution Path for Full L4 Rollout:**
   To verify rewritten L4 articles without compromising factual rigor, Joko's authoring workflow must emit a **Stage B Semantic Grounding Envelope** mapped to the exact conversational phrasing, or rely on an authorization-controlled generative QA verification step (Rina via remote container/Luna).

---

## 5. Runtime Invocation & Cost Accounting

- **Local Execution:**
  - Nadia Voice 3.0 L4 Evaluator: **$0.00** (Local deterministic rubric, latency: ~14 ms)
  - Rina Human Writing Quality: **$0.00** (Local deterministic rubric, latency: ~52 ms)
  - Factual Entailment Verifier: **$0.00** (Local deterministic regex and token overlap engine)
  - External Paid LLM Calls Made: **0**
- **Estimated Cost for Remote Generative Execution (When Authorized):**
  - SumoPod / Luna invocation per full article draft: ~$0.012 – $0.018 USD
  - Generative semantic QA pass (Rina): ~$0.005 – $0.008 USD
  - Total per article run: **<$0.03 USD**
  - **Invariant:** No remote generative runs will be initiated without explicit owner authorization.

---

## 6. Phased Rollout & Migration Strategy

To guarantee zero production disruptions, the adoption of Editorial Voice 3.0 follows a 3-stage controlled plan:

```mermaid
graph TD
    A[Milestone 1: Contract & Calibration] -->|Approved by Owner| B[Milestone 2: Article-by-Article Shadow Trial]
    B -->|Verified Grounding & Feedback| C[Milestone 3: Sitewide Default Activation]
    
    subgraph "Phase A (Current)"
    A1[L4 Specification & Contracts]
    A2[Nadia Voice 3.0 Evaluator]
    A3[Article B Golden Sample Calibration]
    end
    
    subgraph "Phase B (Next Step - Shadow Trial)"
    B1[Run Joko L4 prompt on Article C / Draf Baru]
    B2[Shadow Nadia L4 & Rina Grounding]
    B3[Chief Editor Manual Content Review]
    end
    
    subgraph "Phase C (Production Sitewide)"
    C1[Set L4 as default in content-writer-primary]
    C2[Enforce Nadia Voice 3.0 Gate in pipeline]
    end
```

### Stage 1: Specification & Calibration (CURRENT — COMPLETE)
- Complete L4 style guide, authoring contract, Nadia evaluator, and calibration guide.
- **Reversibility:** Fully versioned in `docs/editorial/voice/` and `src/lib/editorial/nadia-voice-l4.ts`. Does not modify existing production pipelines or database schemas.

### Stage 2: Controlled Article Shadow Trial (AWAITING OWNER APPROVAL)
- Run Joko with the L4 authoring contract on one new draft (e.g. Article C).
- Nadia Voice 3.0 evaluates the draft in shadow mode.
- Chief Editor / Owner reviews the resulting draft side-by-side with L3 output.

### Stage 3: Sitewide Rollout (POST-TRIAL)
- Set L4 as the default writing target in `content_writer_primary`.
- Bind `evaluateVoice3L4Assessment` to the standard Hermes ingest gate.

---

## 7. Deliverables Checklist & File Links

1. **Specification:** [`docs/editorial/voice/editorial-voice-3-0.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/editorial-voice-3-0.md)
2. **Authoring Contract:** [`docs/editorial/voice/joko-l4-authoring-contract.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/joko-l4-authoring-contract.md)
3. **Evaluation Specification:** [`docs/editorial/voice/nadia-l4-evaluation-spec.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/nadia-l4-evaluation-spec.md)
4. **Calibration Guide:** [`docs/editorial/voice/golden-sample-calibration-guide.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/golden-sample-calibration-guide.md)
5. **Nadia Voice 3.0 Code:** [`src/lib/editorial/nadia-voice-l4.ts`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/nadia-voice-l4.ts)
6. **Trial Runner Script:** [`scripts/test-editorial-voice-l4-trial.js`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-editorial-voice-l4-trial.js)
7. **Trial Audit JSON:** [`docs/editorial/voice/trial-l4-audit-result.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/trial-l4-audit-result.json)

---

## 8. Final Status

```
================================================================
FINAL STATUS: VOICE_3_L4_READY_FOR_OWNER_EVALUATION
================================================================
```

**STOPPING HERE FOR OWNER REVIEW.**
