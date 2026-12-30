# 13. Technical Debt Reconciliation Register
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Technical Debt & Engineering Refactoring Register  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Audit Context

The Comprehensive Architecture & Git History Audit (Git `657f2c6`) revealed that rapid iterative development produced **507 test scripts, multiple overlapping prompt files, and ad-hoc topic hardcodings**. While individual milestones succeeded, the cumulative architecture carries maintenance friction.

This document establishes the authoritative **7-Bucket Reconciliation Register** to guide safe consolidation without breaking working systems.

---

## 2. Technical Debt Summary by Category

| Category | Description | Count of Items | Risk Level | Target Resolution Phase |
|---|---|---|---|---|
| **KEEP** | Core mission-critical assets that function flawlessly | 18 assets | None (Preserve) | Ongoing |
| **CONSOLIDATE** | Redundant or fragmented duplicates to merge | 8 subsystems | Medium | Phase 1 (Clean Pipeline) |
| **SIMPLIFY** | Over-engineered components with excess complexity | 5 modules | Low | Phase 1 (Clean Pipeline) |
| **REFACTOR** | Topic-specific hardcoding to abstract into schemas | 6 critical areas| High | Phase 0 (Generalization P0) |
| **REDESIGN** | Structurally flawed implementations | 4 components | High | Phase 0 & Phase 1 |
| **DEFER** | Premature scale features not needed for 3–5 articles/day| 6 systems | Low | Phase 3 (Scaling) |
| **RETIRE** | Obsolete files, dead branches, and ephemeral scripts | 450+ scripts | Low | Phase 1 (Clean Pipeline) |

---

## 3. Deep Reconciliation Item Catalog

---

### 3.1. BUCKET 1: KEEP (High-Value Stable Foundations)
These components are stable, battle-tested, and must remain intact:
1. **Safety Circuit Breaker & Capability Controller (`src/lib/safety/`)**: State machine (`CLOSED`, `OPEN`, `HALF_OPEN`) and capability matrix.
2. **HMAC Ingestion Gateway (`/api/internal/v1/hermes-ingest.ts`)**: Cryptographic signature verification, nonce replay defense, and atomic D1 writing.
3. **Cloudflare D1 Database Schema**: Clean relational tables for articles, categories, tags, receipts, and audit logs.
4. **Cloudflare R2 Dual-Bucket Architecture**: Clear separation of `/masters/private` and `/public/derivatives`.
5. **Deterministic WebP Watermarker (`sharp`)**: Proven watermarking and derivative generation pipeline.
6. **Kling AI Task Provenance Tracker**: Accurate unit accounting (72 units spent, 928 remaining) and exact task ID logging.
7. **Human Approval Boundary Gate**: Cryptographic signoff model preventing automated publication leaks.
8. **Pixel Office Core (`src/lib/mission-control/`)**: Staff registry, role definitions, and spatial coordinate framework.

---

### 3.2. BUCKET 2: CONSOLIDATE (Redundant / Fragmented Duplicates)
Merge overlapping implementations into unified modules:
1. **Script Catalog Consolidation (507 Scripts $\to$ 15 Core Scripts)**:
   - *Problem:* 480+ scripts in `scripts/` are one-off historical tests from specific milestone tickets.
   - *Action:* Move historical test scripts into `scripts/archive/` or consolidate into modular test suites under `tests/`. Establish 15 canonical operational CLI scripts.
2. **Evidence Intake Pipeline**:
   - *Problem:* Three separate evidence collectors exist (`test-editorial-evidence-source-verification.js`, `editorial-source-acquisition.js`, `open-web-discovery.js`).
   - *Action:* Consolidate into unified `IrwanEvidenceCollector` with pluggable providers (Brave Search, local corpus, manual fixture).
3. **Editorial Prompt Fragment Consolidation**:
   - *Problem:* Prompts for Joko, Nadia, and Rina are fragmented across multiple helper files.
   - *Action:* Consolidate into canonical prompt factory under `src/lib/editorial/prompts/`.

---

### 3.3. BUCKET 3: SIMPLIFY (Over-Engineered Components)
Reduce architectural friction where simple local patterns outperform distributed complexity:
1. **Queue Architecture for 3–5 Articles/Day**:
   - *Problem:* Over-engineered asynchronous queue designs planned for massive horizontal scale.
   - *Action:* Rely on simple sequential async queue in local Node.js / SQLite. $0 additional infrastructure cost, zero distributed race conditions.
2. **Staff Activity Attribution Layer**:
   - *Problem:* Verbose micro-event logging for every internal sub-second state transition.
   - *Action:* Log state transitions only at canonical stage boundaries (`STG-01` through `STG-16`).

---

### 3.4. BUCKET 4: REFACTOR (Topic-Specific Hardcoding to Generalize)
**CRITICAL P0 PRIORITY.** Purge article-specific switches:
1. **Purge `isRoof` in `editorial-planner.ts:897`**:
   - *Refactor:* Replace with Archetype Evidence Contract (`ARC-01..06`).
2. **Purge `isKitchenVentilation` in `nadia-visual-storyboard.ts:158`**:
   - *Refactor:* Replace with dynamic room context passed from Archetype Visual Strategy.
3. **Generalize `CoverObservedSceneLock` in `house-identity.ts:54-76`**:
   - *Refactor:* Decouple hardcoded kitchen fields (`countertop`, `cooktop`, `backsplash`) into a flexible `ObservedRoomAttributes` key-value dictionary.
4. **Article #10011 & #10000 Specific Hacks**:
   - *Refactor:* Ensure no article slugs or IDs appear in production source logic.

---

### 3.5. BUCKET 5: REDESIGN (Flawed Implementations)
Redesign brittle subsystems that cause recurring operational failures:
1. **Archetype Classifier (`detectEditorialArticleFamily`)**:
   - *Problem:* Crude substring matching (e.g. routing space planning article into interior decor because of `"menata"`).
   - *Redesign:* Implement multi-token semantic scoring with positive and negative keyword weights (`08_EDITORIAL_ARCHETYPE_MATRIX.md`).
2. **Camera Angle Consistency Conditioning**:
   - *Problem:* Multi-shot image series clings to cover angle because raw image conditioning overrides prompt tokens.
   - *Redesign:* Implement explicit physical camera rig terminology (`isometric 45° corner`, `orthogonal 90° profile`) and dynamic negative prompts.
3. **Shannon Entropy as Visual QA Metric**:
   - *Problem:* Mathematical entropy (`entropy: 7.21`) does not measure visual semantic coherence or appliance realism.
   - *Redesign:* Replace with deterministic 7 Hard Gates (`09_QUALITY_GATES_APPROVALS.md`) and explicit human review.

---

### 3.6. BUCKET 6: DEFER (Premature Features Not Needed Now)
Postpone until daily article volume reaches $>10$ articles/day:
1. **Cloudflare Queues / Distributed Async Workers**: Sequential local processing is fully sufficient for current targets.
2. **Active Mode TypeSafe Jev (`JEV_MODE=active`)**: Maintain shadow mode indefinitely until 500+ articles are evaluated.
3. **Automated Multi-Channel Social Syndication**: Focus on core web publication excellence first.
4. **Complex Vector Database / Dynamic RAG**: Local structured evidence packs outperform dynamic vector lookup for curated Indonesian building standards.

---

### 3.7. BUCKET 7: RETIRE (Dead Code & Obsolete Artifacts)
Safe deletion candidates:
1. **Obsolete Test Scripts**: Archive the 450+ legacy test runners into `scripts/archive/` to restore clarity to `scripts/`.
2. **Dead Feature Branches**: Prune merged or abandoned local Git branches.
3. **Deprecated D1 Mock Schemas**: Remove deprecated temporary SQLite schemas that predate the canonical D1 migration.

---

## 4. Remediation Prioritization Matrix

```mermaid
quadrantChart
    title Technical Debt Priority vs Value
    x-axis Low Technical Risk --> High Technical Risk
    y-axis Low Architecture Value --> High Architecture Value
    quadrant-1 High Priority Refactor (P0)
    quadrant-2 Quick Architectural Wins (P1)
    quadrant-3 Retire / Defer (P2/P3)
    quadrant-4 Cautious Maintenance (Ongoing)
    
    "Purge Topic Hardcoding": [0.85, 0.95]
    "Archetype Classifier Redesign": [0.75, 0.90]
    "Generalize Identity Lock": [0.80, 0.88]
    "Consolidate 507 Scripts": [0.35, 0.85]
    "Consolidate Evidence Collectors": [0.55, 0.80]
    "Simplify Queue Architecture": [0.40, 0.70]
    "Defer Cloudflare Queues": [0.20, 0.50]
    "Retire Dead Scripts": [0.15, 0.40]
```
