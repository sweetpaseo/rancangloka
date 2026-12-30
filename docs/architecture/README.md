# 🏛️ RancangLoka Architecture & Governance Master Registry
**System Version:** Hermes Editorial Suite & RancangLoka Ecosystem v2.0  
**Status:** CANONICAL MASTER ENTRY POINT  
**Classification:** Enterprise Architecture, Data Governance & Systems Directory  
**Authority:** Master Editorial Board & Engineering Architecture  
**Baseline Git:** `657f2c6` | **Active Branch:** `feat/jev-lokamedia-integration`  

---

## 1. Welcome & Navigation Overview

This directory (`docs/architecture/`) serves as the **authoritative, centralized single source of truth (SSOT)** for all technical architecture, organizational capabilities, editorial policies, workflow pipelines, software modules, data contracts, and operational governance across the RancangLoka and Hermes ecosystems.

Following the Owner Directive (Priority P0: Unified Architecture & Governance), the entire ecosystem has been inventoried, mapped, and structured into a 16-part canonical registry package.

```
docs/architecture/
├── README.md                                    # Master Directory & Navigation Index (This Document)
├── MASTER_REGISTRY_VALIDATION_REPORT.md         # Empirical Codebase Coverage & Gap Analysis
├── CLOUDFLARE_D1_SCHEMA_PERFORMANCE_AUDIT.md    # D1 Schema, EXPLAIN QUERY PLAN & Index Audit
├── CLOUDFLARE_INFRASTRUCTURE_OPTIMIZATION_PLAN.md # Edge Runtime, Caching, R2 & Network Tuning
├── UNIFIED_CONSOLIDATION_MASTER_PLAN.md         # Synthesized Master Plan (P0 to P3)
├── IMPLEMENTATION_WORK_PACKAGES.md              # Reversible Work Packages (PKG-P0..P1)
├── OWNER_DECISION_REGISTER.md                   # Formal Decisions Awaiting Owner Sign-Off (DEC-01..07)
├── registry/                                    # Canonical Registry Package (16 Documents)
│   ├── 01_MASTER_RESOURCE_CATALOG.md            # Complete inventory across 6 domains
│   ├── 02_STAFF_ROLES_CAPABILITIES.md           # 10 Staff Directory & RACI Matrix
│   ├── 03_SOP_POLICY_REGISTRY.md                # 5-Level Rule Hierarchy & Precedence
│   ├── 04_WORKFLOW_PIPELINE_REGISTRY.md         # End-to-end WF-EDT-01..PUB-02 Pipelines
│   ├── 05_COMPONENT_MODULE_CATALOG.md           # Complete Source Code Footprint
│   ├── 06_DATA_CONTRACT_OWNERSHIP.md            # Canonical Zod Schemas & SoR Ownership
│   ├── 07_PROVIDER_INTEGRATION_REGISTRY.md      # External APIs, Quotas & Secret Models
│   ├── 08_EDITORIAL_ARCHETYPE_MATRIX.md         # The 6 Canonical Article Archetypes
│   ├── 09_QUALITY_GATES_APPROVALS.md            # The 7 Hard Gates & Human Signoff
│   ├── 10_DEPENDENCY_IMPACT_MATRIX.md           # Blast-Radius & Subsystem Coupling
│   ├── 11_ADDON_EXTENSION_CONTRACT.md           # Open-Closed Plugin & Adapter Specs
│   ├── 12_GOVERNANCE_CHANGE_CONTROL.md          # 7-Stage Change Lifecycle & ADR Framework
│   ├── 13_TECHNICAL_DEBT_RECONCILIATION.md      # 7-Bucket Refactoring Register
│   ├── 14_CANONICAL_SOURCE_OF_TRUTH.md          # SSOT Authority & Conflict Resolution
│   ├── 15_TARGET_ARCHITECTURE_BLUEPRINT.md      # Hermes v2 Target State & Diagrams
│   └── 16_CONSOLIDATION_IMPLEMENTATION_ROADMAP.md # Phased 4-Stage Roadmap (P0 to P3)
└── adr/                                         # Architectural Decision Records (ADR-XXXX)
```

---

## 2. Master Registry Directory (The 16 Pillars)

| Document | Canonical Title | Core Question Answered | Primary Owner |
|---|---|---|---|
| [01_MASTER_RESOURCE_CATALOG.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/01_MASTER_RESOURCE_CATALOG.md) | **Master Resource Catalog** | *What assets, repositories, databases, models, and tools do we own across the 6 domains?* | Enterprise Architect |
| [02_STAFF_ROLES_CAPABILITIES.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/02_STAFF_ROLES_CAPABILITIES.md) | **Staff Roles & Capabilities Directory** | *Who does what, which capabilities do they possess, and what is the RACI matrix for all 16 lifecycle stages?* | Operations Lead |
| [03_SOP_POLICY_REGISTRY.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/03_SOP_POLICY_REGISTRY.md) | **SOP & Policy Precedence Registry** | *What rules govern the system, what is the 5-level precedence hierarchy, and where are rules enforced?* | Chief Editor / Compliance |
| [04_WORKFLOW_PIPELINE_REGISTRY.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/04_WORKFLOW_PIPELINE_REGISTRY.md) | **Workflow & Pipeline Registry** | *How does work flow from topic intake to public publication, what are the state machines, and how do retries behave?* | AI Systems Architect |
| [05_COMPONENT_MODULE_CATALOG.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/05_COMPONENT_MODULE_CATALOG.md) | **Component & Module Source Catalog** | *Where does the source code live, what are the module dependencies, and what is the code footprint?* | Principal Engineer |
| [06_DATA_CONTRACT_OWNERSHIP.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/06_DATA_CONTRACT_OWNERSHIP.md) | **Data Contract & Ownership Registry** | *What are our canonical data entities, Zod schemas, authoritative Systems of Record (SoR), and mutator permissions?* | Data Architect |
| [07_PROVIDER_INTEGRATION_REGISTRY.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/07_PROVIDER_INTEGRATION_REGISTRY.md) | **Provider Integration Registry** | *Which external APIs do we use (SumoPod, OpenRouter, Kling AI, Fal.ai, Brave Search, Cloudflare), what are their costs, and how do we prevent leaks?* | Infrastructure Lead |
| [08_EDITORIAL_ARCHETYPE_MATRIX.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/08_EDITORIAL_ARCHETYPE_MATRIX.md) | **Editorial Archetype Matrix & Taxonomy** | *What are the 6 canonical article types, their required structures, evidence standards, visual strategies, and classifier rules?* | Editorial Board |
| [09_QUALITY_GATES_APPROVALS.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/09_QUALITY_GATES_APPROVALS.md) | **Quality Gates & Approvals Registry** | *What are the 7 hard quality gates, how is human signoff enforced, and what are the 13 First Article Gate checks?* | QA Director |
| [10_DEPENDENCY_IMPACT_MATRIX.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/10_DEPENDENCY_IMPACT_MATRIX.md) | **Dependency & Impact Matrix** | *How do subsystems depend on each other, what is the blast-radius of changes, and how do circuit breakers contain failures?* | Principal Architect |
| [11_ADDON_EXTENSION_CONTRACT.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/11_ADDON_EXTENSION_CONTRACT.md) | **Add-on & Extension Contract Registry** | *How do we add new archetypes, model providers, quality gates, and distribution channels without touching core code?* | Platform Architect |
| [12_GOVERNANCE_CHANGE_CONTROL.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/12_GOVERNANCE_CHANGE_CONTROL.md) | **Governance & Change Control Registry** | *What is the 7-stage change lifecycle, how do ADRs work, what is the dual-control signoff protocol, and how does the kill switch operate?* | Technical Governance Lead |
| [13_TECHNICAL_DEBT_RECONCILIATION.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/13_TECHNICAL_DEBT_RECONCILIATION.md) | **Technical Debt Reconciliation Register** | *What do we KEEP, CONSOLIDATE, SIMPLIFY, REFACTOR, REDESIGN, DEFER, or RETIRE across our 507 scripts and codebase?* | Principal Architect |
| [14_CANONICAL_SOURCE_OF_TRUTH.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/14_CANONICAL_SOURCE_OF_TRUTH.md) | **Canonical Source of Truth Matrix** | *In any data conflict between D1, R2, Git, local files, and memory, who wins unconditionally?* | Data Governance Lead |
| [15_TARGET_ARCHITECTURE_BLUEPRINT.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/15_TARGET_ARCHITECTURE_BLUEPRINT.md) | **Target Architecture Blueprint** | *What does the clean Hermes v2 target state look like, what are the component diagrams, and how does data flow end-to-end?* | Chief Software Architect |
| [16_CONSOLIDATION_IMPLEMENTATION_ROADMAP.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/16_CONSOLIDATION_IMPLEMENTATION_ROADMAP.md) | **Consolidation Implementation Roadmap** | *What is the 4-phase execution plan (P0 Generalization to P3 Scaling), what are the dependencies, risks, and exit gates?* | Engineering Program Lead |

---

## 3. The Unified Cross-Reference Map

The RancangLoka ecosystem connects every organizational element to its technical implementation through an unbroken audit trail:

```mermaid
flowchart LR
    STAFF[Staff Roles\n02_STAFF] -->|Enforce| SOP[SOP & Policies\n03_SOP]
    SOP -->|Govern| WORKFLOW[Workflows\n04_WORKFLOW]
    WORKFLOW -->|Execute via| MODULE[Modules\n05_MODULE]
    MODULE -->|Read / Write| DATA[Data Contracts\n06_DATA]
    DATA -->|Subject to| QA[Quality Gates\n09_QUALITY]
    QA -->|Delivered to| EDGE[Production Edge\n15_TARGET]
    EDGE -->|Governed by| GOV[Change Control\n12_GOVERNANCE]
```

### Complete Cross-Reference Tracing Table:

| Staff Member | Primary SOP / Policy | Executed Workflows | Primary Modules | Authoritative Data | Quality Gates Enforced |
|---|---|---|---|---|---|
| **Irwan** (Research) | `POL-EDT-01` (Evidence Grounding)<br>`POL-EDT-02` (Monetary Silence) | `WF-EDT-01` (Research Intake) | `src/lib/editorial/irwan-research.ts` | `ENT-03` (Evidence Pack)<br>`ENT-04` (Claim Record) | `GATE-01` (Evidence Admissibility Gate) |
| **Joko** (Writer) | `POL-EDT-03` (Anti-Translationese)<br>`POL-ARC-01..06` (Archetypes) | `WF-EDT-02` (Longform Drafting) | `src/lib/editorial/joko-writer.ts` | `ENT-01` (Article Entity Draft) | `GATE-02` (Anti-Translationese Gate) |
| **Nadia** (Voice QA) | `POL-EDT-04` (Warm Advisory Tone)<br>`POL-EDT-05` (Anti-Slop) | `WF-EDT-03` (Voice Audit)<br>`WF-MED-01` (Visual Storyboard)| `src/lib/editorial/nadia-evaluator.ts`<br>`src/lib/media/nadia-storyboard.ts`| `ENT-01` (Polished Tone)<br>`ENT-05` (Storyboard) | `GATE-03` (Nadia Reader Voice Gate) |
| **Rina** (Truth QA) | `POL-EDT-01` (Evidence Match)<br>`POL-EDT-06` (Verdict Prohibition) | `WF-EDT-04` (Editorial Truth) | `src/lib/editorial/rina-truth.ts` | `ENT-01` (Verified Draft) | `GATE-04` (Rina Truth & Consistency Gate) |
| **Dimas & Budi** (Visuals) | `POL-VIS-01` (16:9 Landscape)<br>`POL-VIS-03` (House Identity Lock) | `WF-MED-02` (Kling Generation)<br>`WF-MED-03` (Watermarking) | `src/lib/media/` (Kling Omni Adapter)<br>`src/lib/media/watermark.ts` | `ENT-06` (Master R2)<br>`ENT-07` (Derivative R2) | `GATE-05` (Visual Semantic 7 Hard Gates) |
| **Human Owner** | `SEC-01` (Auto-Publish OFF)<br>`SEC-04` (Human Boundary) | `WF-PUB-01` (Human Review) | `/admin/preview/[slug]`<br>`/admin/posts` | `ENT-10` (Approval Record)<br>`ENT-09` (Ingest Receipt) | `GATE-06` (Human Approval Boundary Gate) |
| **Publisher Service**| `SEC-02` (Circuit Breaker)<br>`SEC-03` (Rate Limiting) | `WF-PUB-02` (Publication Dispatch) | `src/lib/publication/publisher.ts`<br>`src/lib/safety/` | `ENT-01` (`status='published'`)<br>`ENT-11` (Safety State) | `GATE-07` (Publication First Article Gate) |

---

## 4. Fundamental System Invariants (Always Active)

1. **`AUTO_PUBLISH = OFF`**: The system possesses zero autonomous publication authority. All articles must remain `DRAFT` until cryptographically approved by the Human Owner.
2. **`JEV_MODE = shadow`**: TypeSafe Jev 1.13 operates strictly in shadow mode for telemetry logging. Jev cannot hold, publish, or modify content.
3. **`Captured / Generated != Approved != Uploaded`**: Generation of an image asset does not permit its automatic binding or publication. Every asset requires independent visual review and approval.
4. **`Monetary Silence`**: Speculative, unverified pricing figures are strictly prohibited across all article drafts. Every monetary claim must have an empirical source.
5. **`Single Source of Truth`**: Cloudflare D1 Staging/Production and Cloudflare R2 are the authoritative systems of record. Local JSON files are ephemeral buffers.

---

## 5. How to Use This Architecture Documentation

- **For New Feature Design:** Start with [11_ADDON_EXTENSION_CONTRACT.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/11_ADDON_EXTENSION_CONTRACT.md) to implement extension interfaces without touching core code.
- **For Writing or Editing Articles:** Review [08_EDITORIAL_ARCHETYPE_MATRIX.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/08_EDITORIAL_ARCHETYPE_MATRIX.md) and [09_QUALITY_GATES_APPROVALS.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/09_QUALITY_GATES_APPROVALS.md).
- **For Managing System Refactoring:** Consult [13_TECHNICAL_DEBT_RECONCILIATION.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/13_TECHNICAL_DEBT_RECONCILIATION.md) and execute according to [16_CONSOLIDATION_IMPLEMENTATION_ROADMAP.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/16_CONSOLIDATION_IMPLEMENTATION_ROADMAP.md).
- **For Modifying Policies or Contracts:** Follow the 7-Stage Change Lifecycle in [12_GOVERNANCE_CHANGE_CONTROL.md](file:///E:/antigravity/rancangloka/rancangloka-astro/docs/architecture/registry/12_GOVERNANCE_CHANGE_CONTROL.md).
