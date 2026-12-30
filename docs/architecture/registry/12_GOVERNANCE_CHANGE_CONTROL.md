# 12. Governance & Change Control Registry
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Operational Governance, ADR Standards & Risk Management  
**Authority:** Master Editorial Board & Engineering Governance  

---

## 1. Executive Summary & Change Governance Mandate

The RancangLoka ecosystem serves as an authoritative digital publication. Undocumented code changes, ad-hoc prompt edits, and unreviewed configuration mutations introduce systemic risks: editorial voice drift, factual hallucinations, and catastrophic deployment regressions.

### Core Governance Mandate:
> **"Zero stealth mutations. Every architectural modification, editorial policy amendment, database schema migration, and provider configuration change must follow the formal 7-Stage Change Lifecycle with auditable provenance."**

---

## 2. The 7-Stage Change Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PROPOSED: RFC / ADR / Issue
    PROPOSED --> ASSESSED: Impact Matrix & Blast Radius
    ASSESSED --> TESTED: Local Soak & Regression Tests
    TESTED --> APPROVED: Dual Signoff (Tech + Editorial)
    APPROVED --> VERSIONED: Git Commit & Semantic Versioning
    VERSIONED --> ACTIVATED: Staging First, Then Prod Edge
    ACTIVATED --> MONITORED: Telemetry & Circuit Surveillance
    MONITORED --> [*]: Stable State

    TESTED --> REJECTED: Test Failure
    APPROVED --> REJECTED: Owner Veto
    MONITORED --> EMERGENCY_ROLLBACK: Circuit Trip / Regressions
```

### Stage Details:
1. **Stage 1: PROPOSED (`STG-CHG-01`)**
   - Initiated via an Architectural Decision Record (ADR) or GitHub Issue describing problem statement, alternatives considered, and proposed design.
2. **Stage 2: ASSESSED (`STG-CHG-02`)**
   - Evaluated against `10_DEPENDENCY_IMPACT_MATRIX.md` to map dependencies, affected quality gates, and cost implications.
3. **Stage 3: TESTED (`STG-CHG-03`)**
   - Deterministic test execution against all relevant validation suites (e.g. `test-soak-safety.js`, `test-editorial-human-quality.js`).
4. **Stage 4: APPROVED (`STG-CHG-04`)**
   - Requires Dual Signoff:
     - Technical Signoff: System Architect (`ROLE_ARCHITECT`)
     - Editorial / Business Signoff: Chief Editor / Human Owner (`ROLE_OWNER`)
5. **Stage 5: VERSIONED (`STG-CHG-05`)**
   - Committed to Git with Conventional Commits format and semantic version tagging.
6. **Stage 6: ACTIVATED (`STG-CHG-06`)**
   - Staged to Staging Cloudflare D1/R2 and verified via live Reader Preview before production release.
7. **Stage 7: MONITORED (`STG-CHG-07`)**
   - Monitored for 24-48 hours via Mission Control telemetry and automated circuit breakers.

---

## 3. Architectural Decision Record (ADR) Framework

All significant architectural, data, or policy decisions must be documented in `docs/architecture/adr/`.

### ADR Template & Numbering Standard:
- Path: `docs/architecture/adr/ADR-XXXX-<short-title>.md` (e.g. `ADR-0012-canonical-archetype-registry.md`)
- Mandatory Sections:
  1. **Status:** `PROPOSED`, `ACCEPTED`, `REJECTED`, `DEPRECATED`, `SUPERSEDED by ADR-YYYY`.
  2. **Context & Problem Statement:** What problem are we solving? What evidence demonstrates it?
  3. **Decision Drivers:** Technical, financial, and editorial constraints.
  4. **Considered Options:** At least 2-3 concrete alternatives evaluated.
  5. **Decision Outcome:** The chosen option and exact justification.
  6. **Consequences:** Positive, negative, and operational tradeoffs.
  7. **Compliance & Verification:** Which automated tests verify this ADR?

---

## 4. Policy Change Control & Dual-Control Protocol

Modifications to core safety invariants (`03_SOP_POLICY_REGISTRY.md`) or editorial standards are strictly governed:

```mermaid
sequenceDiagram
    participant Eng as Lead Engineer
    participant System as Automated Validation
    participant Owner as Chief Editor / Owner
    participant Edge as Production Deployment

    Eng->>System: Propose Policy Diff (Git Branch)
    System->>System: Execute Policy Regression Suite
    alt Suite Fails
        System-->>Eng: Block Deployment (Violations Found)
    else Suite Passes
        System-->>Owner: Request Dual-Control Authorization
        Owner->>System: Sign HMAC Approval Token
        System->>Edge: Activate Policy on Production Edge
        System->>System: Log Immutable Audit Event
    end
```

### Dual-Control Policy Rules:
1. **Single-Party Invalidation:** No single engineer or automated agent can modify an active publication rule or safety threshold.
2. **Cryptographic Signoff:** Owner approval generates an HMAC record stored immutably in `audit_logs`.
3. **Emergency Exemption Prohibited:** Even during critical incidents, core security invariants (`SEC-01..04`) cannot be bypassed; the operator must invoke the Emergency Kill Switch instead.

---

## 5. Secret Rotation & Security Invariant Audits

| Secret / Credential | Storage Location | Rotation Cadence | Audit Protocol |
|---|---|---|---|
| `SUMOPOD_API_KEY` | Hermes Container Env | 90 days | Verified via dry-run script |
| `KLING_API_KEY` | Hermes Container Env | 90 days | Verified via preflight balance check |
| `OPENROUTER_API_KEY` | Local / Staging Env | 90 days | Verified via smoke test script |
| `HMAC_INGESTION_SECRET` | Wrangler Cloudflare Secret | 180 days | Dual-signature rotation window |
| `CLOUDFLARE_API_TOKEN` | Wrangler CLI / GitHub Secret | 90 days | Scoped permissions check |

---

## 6. Emergency Rollback & Kill Switch Procedures

### 6.1. The Emergency Kill Switch (`KILL_SWITCH = ACTIVE`)
- **Trigger Condition:** Systemic publication of hallucinated data, runaway paid API calls, or security breach.
- **Action:**
  ```bash
  # Execute from rancangloka-astro/
  node scripts/emergency-kill-switch.js --activate
  ```
- **System Impact:**
  - `PublicationEngine`: Halts all scheduled and pending dispatches immediately.
  - `MediaEngine`: Cancels all pending Kling AI API tasks.
  - `IngestionAPI`: Returns HTTP 503 to all incoming agent requests.
  - Public Website: Remains active in read-only mode from edge cache.

### 6.2. Production Rollback Procedure
If a breaking deployment occurs on Cloudflare Workers:
```bash
# Roll back to previous deployment version via Wrangler
npx wrangler rollback --env production
```
- D1 Database state is protected by transaction rollbacks; uncommitted migrations require executing down-migration scripts.
