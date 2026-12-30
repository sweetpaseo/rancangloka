# Unified Consolidation Master Plan
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL ARCHITECTURE MASTER PLAN  
**Classification:** Enterprise Consolidation Strategy & Technical Roadmap  
**Authority:** Principal Software Architect & Database Performance Engineer  
**Baseline Git:** `657f2c6` | **Target Branch:** `feat/jev-lokamedia-integration`  

---

## 1. Executive Summary & Strategic Synthesis

This Master Plan unifies four comprehensive empirical audits:
1. **Git History & Architecture Audit** (`SYSTEM_ARCHITECTURE_AND_GIT_CONSOLIDATION_AUDIT_20261119.md`)
2. **Generalization & Policy Conflict Audit** (`GENERALIZATION_GAP_ANALYSIS.md`, `EDITORIAL_POLICY_CONFLICTS.md`)
3. **Master Architecture Registry** (`docs/architecture/registry/` 01 through 16)
4. **Cloudflare D1 Schema & Performance Audit** (`CLOUDFLARE_D1_SCHEMA_PERFORMANCE_AUDIT.md`)

### The Consolidation Thesis:
> **"RancangLoka does not need a rewrite, a new framework, or complex distributed queues. What RancangLoka needs is a disciplined consolidation: purging topic-specific hardcoding into declarative archetypes, optimizing unconstrained D1 queries, enforcing single sources of truth, and formalizing human approval boundaries."**

---

## 2. Core Architectural Invariants (Non-Negotiable)

1. **`AUTO_PUBLISH = OFF`:** System authority to publish to the public web is strictly $0\%$. All content terminates at `DRAFT` status until explicit Human Owner signoff.
2. **`JEV_MODE = shadow`:** TypeSafe Jev 1.13 operates strictly as shadow telemetry. It possesses zero execution authority.
3. **`Captured / Generated != Approved != Uploaded`:** Generated image candidates possess no right to CMS attachment or publication without independent human review.
4. **`Single Source of Truth (SSOT)`:** Cloudflare D1 Staging/Prod and Cloudflare R2 are authoritative; local files are non-authoritative caches.
5. **`Monetary Silence`:** Speculative, unsourced pricing claims are strictly prohibited.
6. **`No Destructive Script Deletion`:** Legacy test scripts are archived to `scripts/archive/`, not deleted, preserving audit provenance.

---

## 3. Prioritized Consolidation Roadmap

```mermaid
flowchart TD
    subgraph P0 [PRIORITY P0: Critical Integrity & Generalization (Est. 3-4 Days)]
        P0_1[P0-01: SSOT & Migration Reconciliation]
        P0_2[P0-02: Purge Topic Hardcoding & Generalize Archetypes]
        P0_3[P0-03: Resolve Editorial SOP & Policy Conflicts]
        P0_4[P0-04: Hermes to CMS Ingestion Idempotency & Contracts]
        P0_5[P0-05: Critical D1 Query Optimization in getRelatedArticles]
    end

    subgraph P1 [PRIORITY P1: Production Cadence & D1 Tuning (Est. 5-7 Days)]
        P1_1[P1-01: LokaMedia Pipeline Consolidation & Camera Rig]
        P1_2[P1-02: D1 Index Optimization & Duplicate Drop]
        P1_3[P1-03: D1 SSR Waterfall Pruning & Static Cache]
        P1_4[P1-04: Script Catalog Consolidation 507 to 15 Ops]
        P1_5[P1-05: Staff Execution & Responsibility Mapping]
    end

    subgraph P2 [PRIORITY P2: Modular Extensibility (Est. 5-6 Days)]
        P2_1[P2-01: Addon Extension & Provider Adapters]
        P2_2[P2-02: Local Sequential Job Queue Stabilization]
        P2_3[P2-03: Product Decision & Review Desk Integration]
    end

    subgraph P3 [PRIORITY P3: Advanced Scaling & Distribution (Future)]
        P3_1[P3-01: Multi-Channel Social & Newsletter Syndication]
        P3_2[P3-02: Long-Term Jev Advisory Evaluation]
        P3_3[P3-03: Pixel Office & UI Polish]
    end

    P0 --> P1
    P1 --> P2
    P2 --> P3
```

---

## 4. Deep Priority Specifications

---

### 4.1. PRIORITY P0: Critical Integrity & Generalization (Immediate)
*Goal: Fix architectural defects causing incorrect classifications, data divergence, and memory/performance risks.*

1. **P0-01: Canonical Source-of-Truth Reconciliation:**
   - Enforce D1 Staging as the sole authoritative state for drafts.
   - Deprecate conflicting local JSON metadata manifests.
   - Reconcile pending migrations `0033` through `0036` on Staging D1.
2. **P0-02: Article Archetype Generalization & Hardcode Purge:**
   - Remove `isRoof` from `editorial-planner.ts:897`.
   - Remove `isKitchenVentilation` from `nadia-visual-storyboard.ts:158`.
   - Generalize `CoverObservedSceneLock` in `house-identity.ts` into a flexible `ObservedRoomAttributes` dictionary.
   - Implement the multi-token semantic classifier to replace substring matching.
3. **P0-03: Resolve Editorial SOP & Policy Conflicts:**
   - Align Nadia Reader Voice Gate, Rina Truth Gate, and Joko Writer Gate to the canonical 6-Archetype contracts.
   - Enforce Verdict Prohibition (`POL-EDT-06`) across all comparison drafts.
4. **P0-04: Hermes to CMS Ingestion Idempotency:**
   - Enforce HMAC signature verification and exactly-once ingestion receipt logging.
   - Guarantee that re-ingesting a modified draft generates an immutable revision without overwriting published assets.
5. **P0-05: Critical D1 Optimization in `getRelatedArticles`:**
   - Replace `SELECT a.*` with lightweight metadata columns.
   - Add a strict `LIMIT 15` clause in SQL, preventing Worker memory exhaustion.

---

### 4.2. PRIORITY P1: Production Cadence & D1 Tuning (Next)
*Goal: Enable repeatable 3–5 articles/day production and eliminate edge database latency spikes.*

1. **P1-01: LokaMedia Pipeline Consolidation:**
   - Integrate explicit physical camera rig terminology (`isometric 45° corner`, `orthogonal 90° elevation`) and dynamic negative prompts to combat Kling image series conditioning clinging.
   - Complete the two remaining inline photo slots for Article #10011 under Owner visual review.
2. **P1-02: D1 Index Optimization & Redundancy Removal:**
   - Drop redundant duplicate indexes: `idx_articles_slug`, `idx_categories_slug`, `idx_pages_slug`.
   - Create composite index: `articles(status, published_at DESC, id DESC)` to eliminate temp B-tree sorting.
   - Create index: `articles(created_at DESC, id DESC)` for admin dashboard speed.
3. **P1-03: D1 SSR Waterfall Pruning & Static Cache:**
   - In-memory/KV caching of static `categories` and `settings` (cuts 2 D1 calls per pageview).
   - Lazy-load `getPageBySlug` only on article 404 (cuts 1 D1 call per pageview).
4. **P1-04: Script Catalog Consolidation:**
   - Archive 450+ legacy milestone scripts into `scripts/archive/`.
   - Establish 15 canonical operational CLI scripts under `scripts/ops/`.
5. **P1-05: Staff Execution & Responsibility Mapping:**
   - Bind stage boundaries in `staff-registry.ts` directly to the 7 Hard Quality Gates.

---

### 4.3. PRIORITY P2: Modular Extensibility (Medium-Term)
*Goal: Decouple foundation model and image providers behind clean, testable interfaces.*

1. **P2-01: Addon Extension & Provider Adapters:**
   - Implement `ArticleArchetypePlugin`, `LLMProviderAdapter`, and `ImageProviderAdapter` interfaces.
   - Wrap SumoPod, Kling AI, and Fal.ai in clean adapter classes with isolated secret handling.
2. **P2-02: Local Sequential Job Queue Stabilization:**
   - Maintain robust local sequential async task execution in Node.js / SQLite ($0 infrastructure cost).
3. **P2-03: Product Decision & Review Desk Integration:**
   - Formally connect `src/lib/product-decision/` and `src/lib/product-review/` into the core editorial registry.

---

### 4.4. PRIORITY P3: Advanced Scaling & Distribution (Future Horizon)
*Goal: High-volume syndication and automated multi-channel distribution.*

1. **P3-01: Multi-Channel Social & Newsletter Syndication:**
   - Activate `src/lib/social/` outbox pipeline to syndicate published articles to external platforms.
2. **P3-02: Long-Term Jev Advisory Evaluation:**
   - Evaluate longitudinal shadow telemetry from TypeSafe Jev 1.13 across 500+ articles to determine advisory feasibility.
3. **P3-03: Pixel Office & Mission Control UI Polish:**
   - Nonessential spatial animation and dashboard UI enhancements.

---

## 5. Architectural Components That Must Remain Unchanged

To protect production stability, the following battle-tested components must **NOT** be refactored or rewritten:
1. **Safety Circuit Breaker (`src/lib/safety/circuit-breaker.ts`):** The three-state machine (`CLOSED`, `OPEN`, `HALF_OPEN`) is mathematically sound and thoroughly verified.
2. **HMAC Ingestion Gateway (`src/pages/api/internal/v1/hermes-ingest.ts`):** Security verification and nonce replay protection function flawlessly.
3. **Astro SSR Architecture with Cloudflare Adapter:** Astro 7.3.3 SSR on Workers provides optimal edge delivery; do not migrate to Next.js or other frameworks.
4. **Cloudflare R2 Bucket Separation:** The separation of `/masters/private` and `/public/derivatives` is strictly sound.
5. **Sharp WebP Watermark Pipeline (`src/lib/media/watermark.ts`):** Deterministic derivative creation and watermark embedding are working cleanly.
6. **Golden Article #9993:** Remains permanently immutable as the system benchmark.
7. **Article #10011 Draft Status:** Remains `DRAFT` in Staging D1 until formal Owner publication sign-off.
