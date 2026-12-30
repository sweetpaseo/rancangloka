# 10. Dependency & Impact Matrix
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Enterprise Architecture & Risk Analysis  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Blast-Radius Principle

The RancangLoka ecosystem comprises tightly coordinated but logically decoupled subsystems. Changes introduced in one subsystem (such as an LLM prompt modification, an image generation provider switch, or an edge database migration) have predictable ripple effects across downstream modules.

### Blast-Radius Control Invariant:
> **"Subsystems must interact across defined schema contracts (`06_DATA_CONTRACT_OWNERSHIP.md`). No subsystem may directly query the internal memory state, uncommitted files, or proprietary prompt internals of another subsystem. Failure in one subsystem must be contained by safety circuit breakers without causing cascading corruption."**

---

## 2. Cross-Subsystem Dependency Matrix

The matrix below illustrates the dependencies between major subsystems:
- **Direct Dependency (D):** Requires upstream to be functional to execute.
- **Contract Dependency (C):** Relies on schema/artifact output; can operate asynchronously or against cached fixtures.
- **Independent (I):** No direct runtime coupling.

| Downstream \ Upstream | Editorial Engine (`SUB-01`) | Media Engine (`SUB-02`) | Edge CMS & D1 (`SUB-03`) | Publication Engine (`SUB-04`) | Safety & Circuit (`SUB-05`) | Mission Control (`SUB-06`) |
|---|---|---|---|---|---|---|
| **Editorial Engine (`SUB-01`)** | — | I | C (Reads Topics) | I | D (Permits drafting) | C (Reports state) |
| **Media Engine (`SUB-02`)** | C (Reads Storyboard) | — | C (Binds Assets) | I | D (Permits unit spend) | C (Reports tasks) |
| **Edge CMS & D1 (`SUB-03`)** | C (Receives Ingest) | C (Receives Assets)| — | I | D (Respects lock) | C (Telemetry feed) |
| **Publication Engine (`SUB-04`)**| C (Reads Body/Hash)| C (Reads Media) | D (Mutates Status) | — | D (Permits dispatch) | C (Pub events) |
| **Safety & Circuit (`SUB-05`)**| C (Observes errors) | C (Observes errors)| C (Observes trips) | C (Monitors rates) | — | C (Alerts operator)|
| **Mission Control (`SUB-06`)**| C (Reads state) | C (Reads state) | C (Reads DB log) | C (Reads pub log) | C (Reads circuits) | — |

---

## 3. Blast-Radius Analysis for Key System Changes

---

### 3.1. Change Category A: Editorial Prompt or LLM Provider Modifications
* **Target Components:** `src/lib/editorial/joko-writer.ts`, `editorial-prompts.ts`, `SumoPodAdapter`.
* **Potential Blast Radius:** **HIGH**.
* **Impacted Downstream Systems:**
  - Joko Writer Gate (`GATE-02`): May trigger formatting or anti-translationese failures.
  - Nadia Voice Gate (`GATE-03`): May fail Warm Advisory Tone rubric if model drifts into academic prose.
  - Rina Fact Gate (`GATE-04`): May fail consistency if model fabricates unsubstantiated claims.
  - Visual Storyboard Planner: If headings or section anchors change, storyboard bindings may decouple.
* **Blast-Radius Containment & Mitigation:**
  1. Mandatory pre-commit validation using `scripts/test-editorial-human-quality.js` and `scripts/test-joko-prompt-generalization.js`.
  2. Model outputs must be evaluated in shadow dry-run against the benchmark suite before updating production prompts.
  3. Article body hash verification guarantees no in-flight draft is silently corrupted.

---

### 3.2. Change Category B: Visual Engine or Image Provider Switch (e.g. Kling to Fal.ai)
* **Target Components:** `src/lib/media/`, `execute-kling-omni-series-2shot.mjs`, `house-identity.ts`.
* **Potential Blast Radius:** **MEDIUM**.
* **Impacted Downstream Systems:**
  - Visual Storyboard: Prompt blueprints must be calibrated to new provider syntax.
  - House Identity Lock: Conditioning tokens, seeds, or reference image parameters must be re-verified.
  - Media Derivative Pipeline: Aspect ratio (16:9) and WebP watermark scripts remain unaffected.
  - CMS Reader Preview: Seamless if media assets satisfy `ENT-06` / `ENT-07` contracts.
* **Blast-Radius Containment & Mitigation:**
  1. Provider abstraction via `ImageGenerationProvider` interface (`11_ADDON_EXTENSION_CONTRACT.md`).
  2. Zero auto-retry and single pre-flight unit accounting prevent unexpected API charges.
  3. Pre-upload approval boundary prevents unverified images from reaching D1.

---

### 3.3. Change Category C: Cloudflare D1 Database Schema Migrations
* **Target Components:** `rancangloka-astro/d1/migrations/`, `src/lib/db/`.
* **Potential Blast Radius:** **CRITICAL**.
* **Impacted Downstream Systems:**
  - Ingestion Webhook: Payload parsing and receipts.
  - CMS Admin Dashboard & Edit Routes: Post list, status updates, metadata forms.
  - Edge SSR Frontend: Article rendering, categories, tags, sitemap, RSS feed.
  - Publication Engine: First Article Gate pre-flight checks.
* **Blast-Radius Containment & Mitigation:**
  1. Backward-compatible migrations only (additive columns with defaults; zero drop column during live deployments).
  2. Full staging validation via Wrangler CLI against staging database ID (`9e889739-0488-4667-8de8-5a731a0ae5b0`).
  3. Automated schema round-trip tests (`scripts/test-product-decision-persistence.js`, `scripts/test-article-persistence.js`).

---

### 3.4. Change Category D: Policy or Rule Precedence Updates
* **Target Components:** `src/lib/safety/policies/`, `03_SOP_POLICY_REGISTRY.md`.
* **Potential Blast Radius:** **MEDIUM to HIGH**.
* **Impacted Downstream Systems:**
  - All automated Quality Gates (`GATE-01` through `GATE-05`).
  - First Article Gate (`GATE-07`).
* **Blast-Radius Containment & Mitigation:**
  1. Strict 5-level precedence hierarchy guarantees that lower-level archetype rules cannot override Security Invariants (`SEC-01..04`).
  2. Rule version hashes logged with every evaluation to provide complete auditability.

---

### 3.5. Change Category E: Staff Capability or Role Modifications
* **Target Components:** `src/lib/mission-control/staff-registry.ts`.
* **Potential Blast Radius:** **LOW to MEDIUM**.
* **Impacted Downstream Systems:**
  - Pixel Office spatial visualization and chat queues.
  - Stage execution permissions (e.g. Nadia READER_VOICE_QA).
* **Blast-Radius Containment & Mitigation:**
  1. Capabilities are strictly additive; deprecations require formal migration.
  2. Validated via `scripts/test-staff-registry.js` and `scripts/test-mission-control-expansion.js`.

---

## 4. Failure Cascade & Circuit Breaker Containment Map

```mermaid
flowchart TD
    subgraph Failures [Potential Failure Points]
        F1[SumoPod LLM Outage / 503]
        F2[Kling Omni API Error / Throttle]
        F3[Brave Search API Rate Limit]
        F4[D1 Edge Write Latency Spike]
        F5[Editorial Fact Gate Failure]
    end

    subgraph Boundaries [Containment Boundaries]
        CB1[Editorial Circuit Breaker\nPause Drafting Stage]
        CB2[Media Cost Gate\nZero Auto-Retry, Hold Task]
        CB3[Research Cache Fallback\nLocal Verified Corpus]
        CB4[Database Transaction Abort\nRollback Local State]
        CB5[Targeted Repair Loop\nMax 2 Iterations]
    end

    subgraph Impact [Contained System Impact]
        S1[Drafting Paused\nZero Data Loss]
        S2[Units Conserved\nCMS Retains Slot]
        S3[Research Grounded\nZero Fabrication]
        S4[Edge DB Untouched\nReceipt Retried]
        S5[Draft Retained\nEscalated to Editor]
    end

    F1 --> CB1 --> S1
    F2 --> CB2 --> S2
    F3 --> CB3 --> S3
    F4 --> CB4 --> S4
    F5 --> CB5 --> S5
```

---

## 5. Verification and Validation Scripts

- `scripts/test-soak-safety.js`: Multi-cycle validation of failure containment and circuit breaker trips.
- `scripts/test-mission-control-anomalies.js`: Verifies anomaly detection across subsystem boundaries.
- `scripts/test-media-a5-retry-policy.js`: Ensures media retry policies do not cascade into runaway spend.
