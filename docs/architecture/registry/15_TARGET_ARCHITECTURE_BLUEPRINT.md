# 15. Target Architecture Blueprint
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Enterprise Target State Architecture & Systems Blueprint  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Architecture Philosophy

The Target Architecture for RancangLoka & Hermes v2.0 transitions the system from an **ad-hoc, ticket-driven, additively-patched pipeline** into a **modular, generalized, and highly auditable digital media publishing platform**.

### Target Architecture Principles:
1. **Separation of Mechanism and Policy:** The execution engine (intake, planning, drafting, review, media, publication) remains 100% generic; domain rules, evidence standards, and visual strategies are injected declaratively via Archetype Plugins.
2. **Provider-Agnostic Core:** Foundation models (SumoPod, OpenRouter) and visual engines (Kling, Fal.ai) connect via abstract adapter interfaces, preventing vendor lock-in.
3. **Deterministic Defense-in-Depth:** Every stage produces verifiable data contracts evaluated by automated quality gates before proceeding.
4. **Human Sovereign Boundary:** Generative AI tools propose; human editors approve. Zero autonomous publication authority.
5. **Cost & Safety Guardrails:** Strict unit quotas, non-blocking shadow telemetry, and automated circuit breakers protect against financial, operational, and reputational risk.

---

## 2. Target Component Architecture

```mermaid
flowchart TB
    subgraph Layer1 [1. Operational Governance & Mission Control]
        MC[Mission Control & Pixel Office\nStaff Registry, Spatial Navigation, Real-time Ops]
        JEV[TypeSafe Jev 1.13\nShadow Decision Telemetry]
        SAFETY[Safety Controller & Circuit Breaker\nRate Limiter, Kill Switch, Capability Matrix]
    end

    subgraph Layer2 [2. Core Editorial Engine (Hermes v2)]
        ORCH[Editorial Orchestrator]
        PLANNER[Generic Editorial Planner]
        DRAFTER[Joko Drafting Engine]
        VOICE_QA[Nadia Voice & Advisory QA]
        TRUTH_QA[Rina Deterministic QA]
    end

    subgraph Layer3 [3. Archetype Plugin System]
        ARC_REG[Archetype Registry]
        A1[ARC-01: Problem/Solution]
        A2[ARC-02: Product Comparison]
        A3[ARC-03: How-To Tutorial]
        A4[ARC-04: Design Inspiration]
        A5[ARC-05: Technical Explainer]
        A6[ARC-06: Buying Guide]
    end

    subgraph Layer4 [4. Media & Visual Production Engine]
        STORYBOARD[Visual Storyboard Planner]
        IDENTITY[House Identity Lock Engine\nDynamic Room Attributes]
        KLING_ADAPT[Kling Omni Series Adapter\nCamera Rig & Negative Prompts]
        WATERMARK[Derivative & Watermark Pipeline\nSharp 16:9 WebP]
    end

    subgraph Layer5 [5. Storage & Production Edge]
        D1_STAGE[(Cloudflare D1 Staging\nDrafts, Assets, Receipts)]
        D1_PROD[(Cloudflare D1 Production\nPublished Canonical Corpus)]
        R2_MEDIA[(Cloudflare R2 Storage\nPrivate Masters & Public WebP)]
        ASTRO_SSR[Astro 7.3.3 SSR Edge\nCloudflare Workers]
    end

    %% Wiring
    MC --> ORCH
    SAFETY --> ORCH
    JEV -.->|Shadow Telemetry| ORCH
    
    ORCH --> PLANNER
    PLANNER <--> ARC_REG
    ARC_REG --- A1 & A2 & A3 & A4 & A5 & A6

    PLANNER --> DRAFTER
    DRAFTER --> VOICE_QA
    VOICE_QA --> TRUTH_QA

    TRUTH_QA --> STORYBOARD
    STORYBOARD --> IDENTITY
    IDENTITY --> KLING_ADAPT
    KLING_ADAPT --> WATERMARK

    WATERMARK --> R2_MEDIA
    TRUTH_QA --> D1_STAGE
    WATERMARK --> D1_STAGE

    D1_STAGE -->|Human Approval Boundary| D1_PROD
    D1_PROD --> ASTRO_SSR
    R2_MEDIA --> ASTRO_SSR
```

---

## 3. End-to-End Data Flow Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Human Editor / Owner
    participant MC as Mission Control
    participant Irwan as Irwan (Research)
    participant Joko as Joko (Writer)
    participant Nadia as Nadia (Voice QA)
    participant Rina as Rina (Truth QA)
    participant Dimas as Dimas/Budi (Media)
    participant Staging as Staging D1 / R2
    participant Pub as Publisher Service
    participant Prod as Production Edge

    Owner->>MC: Submit Topic Request
    MC->>Irwan: Dispatch Research Task
    Irwan->>Irwan: Search Open Web / Standards
    Irwan->>MC: Output Signed Evidence Pack (Gate 1 PASS)

    MC->>Joko: Dispatch Drafting Task (with Archetype Plugin)
    Joko->>Joko: Draft Longform Prose & Structure (Gate 2 PASS)
    Joko->>Nadia: Handoff Draft

    Nadia->>Nadia: Audit Tone & Advisory Voice (Gate 3 PASS)
    Nadia->>Rina: Handoff Draft

    Rina->>Rina: Cross-check Evidence & Monetary Silence (Gate 4 PASS)
    Rina->>Staging: Ingest Polished Draft (Status: DRAFT)

    MC->>Dimas: Dispatch Visual Storyboard Task
    Dimas->>Dimas: Formulate 1 Cover + 3 Inline Plan
    Dimas->>Owner: Present Preflight & Kling Unit Cost
    Owner->>Dimas: Authorize Media Generation
    Dimas->>Dimas: Execute Kling Series, Watermark & QA (Gate 5 PASS)
    Dimas->>Staging: Bind Media Assets to Staging Draft

    Owner->>Staging: Inspect Reader Preview (Desktop & Mobile)
    Owner->>Staging: Cryptographic Human Signoff (Gate 6 PASS)

    Owner->>Pub: Trigger Publication Dispatch
    Pub->>Pub: Execute First Article Gate (13 Checks) (Gate 7 PASS)
    Pub->>Prod: Atomically Mutate Status to PUBLISHED
    Pub->>Prod: Purge Edge CDN & Regenerate RSS/Sitemap
    Prod-->>Owner: Article Live to Public
```

---

## 4. Key Target State Invariants

### 4.1. The Single Pipeline Invariant
There is only **ONE** editorial pipeline in Hermes. Whether writing about foundation engineering, kitchen ventilation, damp walls, or ceramic tile comparisons, the exact same sequence of micro-services runs. Specialized logic resides exclusively within declaratively registered `ArticleArchetypePlugin` modules.

### 4.2. Clean Script Footprint
The 507 legacy test scripts in `scripts/` are consolidated into:
- `scripts/ops/`: Exactly 15 authoritative CLI tools for daily operations.
- `tests/`: Modular test suites executed via standard `npm test`.
- `scripts/archive/`: Read-only historical scripts for provenance.

### 4.3. Deterministic Media Quota Governance
- Generation calls require explicit preflight unit checks.
- Kling Omni requests generate WebP derivatives directly, with zero duplicate PNG/JPG conversions.
- Image series prompts incorporate explicit physical camera rig terminology (`orthogonal 90° profile`, `isometric 45° corner`) and dynamic negative prompts to overcome model conditioning clinging.

### 4.4. Zero Secret Leaks & Isolated Environments
- Production credentials never touch local developer environments.
- Staging D1 (`9e889739-0488-4667-8de8-5a731a0ae5b0`) is physically isolated from Production D1.
- Ingestion endpoints enforce SHA-256 HMAC signatures with nonce replay protection.

---

## 5. Architectural Quality Attributes

| Quality Attribute | Target Metric | Architectural Mechanism |
|---|---|---|
| **Editorial Integrity** | 0% Hallucinations, 0% Unverified Prices | Evidence Pack mandatory grounding + Rina Deterministic Gate |
| **Brand Tone Quality** | 100% Warm Advisory Tone | Nadia Voice Gate + Anti-slop heuristic evaluation |
| **Visual Excellence** | 16:9 Landscape, Watermarked, Realistic | 7 Hard Gates + House Identity Lock + Human Visual Review |
| **Publication Safety** | 0 Unintended Publications | Human Approval Boundary + First Article Gate (13 Invariants) |
| **System Reliability** | 99.9% Edge Uptime | Cloudflare Edge SSR + Localized Circuit Breakers |
| **Cost Predictability** | $\le 16$ Kling units / multi-shot series | Single pre-flight authorization, zero automated retries |
