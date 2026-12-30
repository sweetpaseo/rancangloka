# 09. Quality Gates & Human Approvals Registry
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Quality Assurance, Risk Management & Governance  
**Authority:** Master Editorial Board & Safety Architecture  

---

## 1. Executive Summary & Core Quality Philosophy

In the RancangLoka ecosystem, **quality is enforced deterministically through multi-stage gates, not assumed from generative AI output**. 

The editorial and media pipelines operate under the fundamental principle of **Defense in Depth**:
1. Every stage produces verifiable artifacts evaluated against objective criteria before downstream handoff.
2. AI-generated text or images have **zero publication authority**.
3. All subjective or legal boundaries (monetary claims, external building claims, publication dispatch) require **cryptographically bound human signoff**.
4. **"Captured / Generated $\ne$ Approved $\ne$ Uploaded"**: An asset progressing through generation acquires no right to publication without explicit human approval.

---

## 2. Master Quality Gate Lifecycle

```mermaid
flowchart TD
    START([Topic Input]) --> G1{GATE 1:\nIrwan Evidence\nAdmissibility}
    G1 -->|PASS| DRAFT[Joko Drafting]
    G1 -->|FAIL| HOLD1[Reject / Request Sources]

    DRAFT --> G2{GATE 2:\nJoko Anti-\nTranslationese}
    G2 -->|PASS| VOICE[Nadia Reader Voice]
    G2 -->|FAIL| REVISE1[Targeted Prose Repair]

    VOICE --> G3{GATE 3:\nNadia Warm\nAdvisory Voice}
    G3 -->|PASS| TRUTH[Rina Editorial QA]
    G3 -->|FAIL| REVISE2[Refine Tone / Clarify Terms]

    TRUTH --> G4{GATE 4:\nRina Truth &\nConsistency}
    G4 -->|PASS| VISUAL[Dimas & Budi Visuals]
    G4 -->|FAIL| REVISE3[Fix Factual / Logic Errors]

    VISUAL --> G5{GATE 5:\nVisual Semantic\n7 Hard Gates}
    G5 -->|PASS| STAGE[Staging Reader Preview]
    G5 -->|FAIL| HOLD2[Hold Image / Re-storyboard]

    STAGE --> G6{GATE 6:\nHuman Approval\nBoundary}
    G6 -->|OWNER APPROVED| PREPUB[Publication Ready]
    G6 -->|REJECTED| DRAFT_LOCK[Retain DRAFT Status]

    PREPUB --> G7{GATE 7:\nPublication\nFirst Article Gate}
    G7 -->|13/13 PASS| DISPATCH([Public Dispatch\nActual Published])
    G7 -->|FAIL| CIRCUIT_TRIP[Trip Circuit Breaker]
```

---

## 3. Deep Gate Specifications

---

### 3.1. GATE-01: Irwan Evidence Admissibility & Grounding Gate
* **Enforcing Role:** Irwan (Lead Researcher & Standards Evaluator).
* **Execution Mode:** Deterministic Automated Validation.
* **Input Artifact:** `ENT-03` (Evidence Pack) compiled from primary sources.
* **Gate Type:** **BLOCKING**. Drafting cannot begin if Gate 1 fails.
* **Evaluation Criteria:**
  1. Minimum 3 admissible primary sources (SNI, academic journals, manufacturer technical data sheets).
  2. 100% claim-to-passage traceability: every key technical statement must cite an exact excerpt.
  3. Zero unverified monetary speculation: all prices must include exact retail/catalog citations or be purged.
  4. Minimum source diversity: at least 2 independent publisher origins.
* **Failure Behavior:** Halts workflow (`WF-EDT-01`), emits `INSUFFICIENT_EVIDENCE` notice with missing claim targets.
* **Validation Script:** `scripts/test-editorial-evidence-source-verification.js`

---

### 3.2. GATE-02: Joko Anti-Translationese & Structure Gate
* **Enforcing Role:** Automated Pre-flight Validator.
* **Execution Mode:** Deterministic Rule Check.
* **Input Artifact:** Draft Article Body (`ENT-01`).
* **Gate Type:** **BLOCKING**.
* **Evaluation Criteria:**
  1. Zero English sentence fragments or untranslated AI idioms (*"it is important to note"*, *"delve into"*, *"testament to"*).
  2. One idea per paragraph rule: paragraphs must not exceed 4 sentences.
  3. Proper Indonesian technical typography (KBBI & standard trade terminology: e.g. *plesteran*, *acian*, *waterproofing*).
  4. Word count compliance with target archetype range ($\pm 15\%$).
* **Failure Behavior:** Automated targeted repair pass or return to Joko with line-item violations.
* **Validation Script:** `scripts/test-native-indonesian-authoring.js`

---

### 3.3. GATE-03: Nadia Reader Voice & Warm Advisory Tone Gate
* **Enforcing Role:** Nadia (Audience & Language Editor).
* **Execution Mode:** Heuristic & Semantic Rubric Evaluation (`READER_VOICE_QA`).
* **Input Artifact:** Draft Article Body (`ENT-01`).
* **Gate Type:** **BLOCKING**. Articles cannot proceed to Rina without Nadia's clearance.
* **Evaluation Criteria:**
  1. **Warm Advisory Persona:** Tone must sound like an experienced, helpful architect consultant having coffee with the homeowner—not an academic examiner.
  2. **Zero Editorial Slop:** Ban on generic clichés (*"sentuhan magis"*, *"solusi sempurna"*, *"oasis ketenangan"*).
  3. **Demystified Jargon:** Any technical terms (e.g. *slump test*, *kapilaritas*) must be immediately explained with common language.
  4. **Empowering Decision Handoff:** Final section must return agency to the homeowner based on realistic trade-offs, avoiding lazy boilerplates.
* **Failure Behavior:** Emits `READER_VOICE_REVISION_REQUIRED` with specific section feedback.
* **Validation Script:** `scripts/test-nadia-reader-voice.js`, `scripts/test-warm-advisory-tone.js`

---

### 3.4. GATE-04: Rina Deterministic Truth & Consistency Gate
* **Enforcing Role:** Rina (Editorial Truth, QA & Fact Verification).
* **Execution Mode:** Strict Deterministic Validation.
* **Input Artifact:** Polished Article Draft + Evidence Pack.
* **Gate Type:** **BLOCKING**.
* **Evaluation Criteria:**
  1. **Zero Hallucination:** Every numerical dimension, tolerance, and ratio in the text must match the Evidence Pack.
  2. **Internal Consistency:** No conflicting claims between introduction, body, and conclusion.
  3. **Monetary Silence:** Re-verifies absence of speculative price figures.
  4. **Verdict Prohibition:** In comparison articles (`ARC-02`), bans declaring an absolute "winner" or "pemenang mutlak" without context.
* **Failure Behavior:** Emits `FACTUAL_INCONSISTENCY_DETECTED` with exact line and evidence cross-references.
* **Validation Script:** `scripts/test-verdict-guard.js`, `scripts/test-editorial-human-quality.js`

---

### 3.5. GATE-05: Visual Semantic Quality Gate (The 7 Hard Gates)
* **Enforcing Role:** Dimas (Art Director) & Budi (Media Production Engineer).
* **Execution Mode:** Multi-Stage Image Analysis & Metadata Verification.
* **Input Artifact:** `ENT-06` (Master) & `ENT-07` (Watermarked Derivative).
* **Gate Type:** **BLOCKING**. Images failing any gate are quarantined from CMS.
* **The 7 Hard Gates:**
  1. **Aspect Ratio & Resolution:** Strictly `16:9` landscape (min 1280x720, target 1920x1080). Zero vertical crops.
  2. **Watermark Compliance:** Discrete, high-contrast `rancangloka.com` watermark embedded bottom-right.
  3. **Visual Sharpness & Format:** High-fidelity WebP format with structural sharpness (no blur/compression artifacts).
  4. **House Identity Consistency:** When Identity Lock is enabled, room finishes, window geometry, and materials must align with Cover Anchor.
  5. **Camera Angle & Framing Divergence:** Inline shots must possess distinctive physical camera angles (e.g. 45° diagonal or 90° profile), not duplicate cover framing.
  6. **Appliance & Architectural Integrity:** Appliances (cooktops, hoods, faucets) must possess realistic, functional physical geometry matching the text.
  7. **Zero Hallucinated Claims in Metadata:** Alt text and captions must describe **only what is visually visible** in the pixels. Prohibits claiming unproven building functions (e.g. external ventilation paths) from a photograph alone.
* **Failure Behavior:** Image is marked `NEEDS_REVISION` or `REJECTED`. Staging retains empty inline slot or approved fallback.
* **Validation Script:** `scripts/test-visual-semantic-quality-gate.mjs`, `scripts/verify-real-browser-preview-article10.mjs`

---

### 3.6. GATE-06: Human Approval Boundary (Owner Signoff Gate)
* **Enforcing Role:** Human Owner (`ROLE_OWNER`) / Chief Editor.
* **Execution Mode:** Explicit Cryptographic User Interface Interaction (`CAB_APPROVAL`).
* **Input Artifact:** Full Reader Preview in Edge CMS (`/admin/preview/[slug]`).
* **Gate Type:** **ABSOLUTE BLOCKING**.
* **Key Invariant:**
  > **"Captured / Generated $\ne$ Approved $\ne$ Uploaded. The system possesses zero authority to auto-publish without an explicit, cryptographically signed Human Approval Record."**
* **Evaluation Scope:**
  - Full article layout in desktop and mobile viewports.
  - Verification of all inline photo placements, captions, and alt texts.
  - Final human judgment on editorial voice, tone, and brand reputation.
* **Approval Output:** Generates immutable `ENT-10` record signed with HMAC and the exact `content_hash` of the approved draft.
* **Validation Script:** `scripts/test-lokamedia-human-approval-boundary.js`, `scripts/test-publish-now-ux.mjs`

---

### 3.7. GATE-07: Publication First Article Gate (The 13 Invariants)
* **Enforcing Role:** Publication Engine (`PublisherService`).
* **Execution Mode:** Pre-dispatch Atomic Execution Gate.
* **Input Artifact:** Approved Article Entity + Approval Record + Edge Database.
* **Gate Type:** **ATOMIC SYSTEM BLOCKING**. Failure trips Circuit Breaker to `OPEN`.
* **The 13 Mandatory Invariants:**
  1. Article status in D1 is exactly `ready_to_publish`.
  2. Valid, non-expired Human Owner approval HMAC present in `audit_logs`.
  3. `content_hash` of approved snapshot exactly equals active database body hash.
  4. Valid `published_at` timestamp with zero clock skew ($\le 30\text{s}$ tolerance).
  5. Category and tag references are valid and exist in edge database.
  6. Featured cover image WebP URL is reachable and verified on Cloudflare R2 CDN.
  7. Image alt text is present, non-empty, and free of placeholder tokens.
  8. Reading time calculation is verified and positive.
  9. SEO meta title and meta description are populated within length bounds.
  10. Slug uniqueness verified; zero collision with existing published articles.
  11. News and standard XML sitemap generators validate the new entry.
  12. Edge RSS feed generator validates the new payload without syntax errors.
  13. Publication rate limits (max 1 article per 60 min, max 5/day) are not breached.
* **Success Output:** Atomically mutates status to `published`, emits `ACTUAL_PUBLISHED` audit log, dispatches cache purge.
* **Validation Script:** `scripts/test-soak-safety.js`, `scripts/test-publication-publisher.js`, `scripts/test-seo-date-pipeline.js`

---

## 4. Gate Summary & Governance Matrix

| Gate ID | Gate Name | Owner | Evaluator Type | Blocking? | Failure Action |
|---|---|---|---|---|---|
| `GATE-01` | Evidence Admissibility | Irwan | Deterministic Script | **YES** | Workflow halted, research request emitted |
| `GATE-02` | Anti-Translationese | Joko | Deterministic Regex/AST | **YES** | Targeted prose repair pass |
| `GATE-03` | Reader Voice & Tone | Nadia | Semantic Rubric | **YES** | Tone revision required |
| `GATE-04` | Editorial Truth & Facts | Rina | Fact Cross-Checker | **YES** | Factual correction required |
| `GATE-05` | Visual Semantic (7 Gates) | Dimas & Budi | Visual Analysis & Script | **YES** | Image quarantined from CMS |
| `GATE-06` | Human Approval Boundary | Human Owner | Manual CMS Review | **ABSOLUTE**| Article remains DRAFT indefinitely |
| `GATE-07` | First Article (13 Checks)| Publication Engine | Atomic System Pre-flight | **ATOMIC** | Mutation aborted, circuit tripped |
