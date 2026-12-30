# 14. Canonical Source of Truth Matrix
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Enterprise Architecture, Data Governance & Conflict Resolution  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Source of Truth Mandate

In a hybrid cloud and local agentic system like RancangLoka & Hermes, data entities reside across multiple storage environments: local disk JSON manifests, Cloudflare D1 edge databases, Cloudflare R2 object buckets, Git repositories, and in-memory application caches.

Without a strictly defined hierarchy of authority, discrepancies occur (e.g. an article being marked `DRAFT` in D1 but `READY` in a local JSON manifest).

### The Source of Truth Invariant:
> **"For every business data entity, exactly ONE authoritative store is designated as the Single Source of Truth (SSOT). All other representations are non-authoritative read projections or ephemeral staging buffers. In any data conflict, the authoritative store wins unconditionally."**

---

## 2. Canonical Domain Authority Matrix

| Domain / Entity | Authoritative Store (SSOT) | Secondary / Non-Authoritative Stores | Conflict Resolution Rule |
|---|---|---|---|
| **Published Article Entity** | **Cloudflare D1 Production (`articles`)** | Edge SSR cache, RSS XML, local backups | D1 Production database overwrites all projections. |
| **Staging Article Draft** | **Cloudflare D1 Staging (`articles`)** | Local JSON files, browser local storage | D1 Staging database is canonical. Local JSON is overwritten. |
| **Media Master Binary** | **Cloudflare R2 (`/masters/private`)** | Local staging disk, developer machines | R2 SHA-256 hash is canonical master. |
| **Media Derivative (WebP)** | **Cloudflare R2 (`/public/derivatives`)** | Edge CDN cache, browser cache | R2 WebP is canonical. CDN cache is purged upon divergence. |
| **Media Provenance & Costs**| **Kling Task Provenance Records** | Local logs, estimate spreadsheets | Kling API Task ID + D1 `media_assets` wins. |
| **Research & Evidence Pack**| **Signed Evidence Pack (`pack_id` hash)** | Scraping scratchpads, agent memories | Immutable SHA-256 evidence pack wins. |
| **System Policies & SOPs** | **Git Repository (`HEAD` on main branch)** | In-memory agent prompts, wiki pages | Git-committed markdown policies win. |
| **Staff Registry & Roles** | **`staff-registry.ts` in Git** | UI animations, pixel office DOM | TypeScript registry in Git wins. |
| **Human Approvals** | **Cloudflare D1 (`audit_logs`)** | Email threads, chat history | Cryptographically signed D1 audit log wins. |
| **Safety Circuit States** | **Edge Memory / D1 KV State** | Local process flags, admin UI widgets | Edge Circuit Breaker runtime state wins. |

---

## 3. Storage Layer Hierarchy & Precedence

```mermaid
flowchart TD
    subgraph Tier1 [TIER 1: Authoritative Operational Stores]
        D1_PROD[(Cloudflare D1 Production\nAuthoritative Published State)]
        D1_STAGE[(Cloudflare D1 Staging\nAuthoritative Draft & Review State)]
        R2_BUCKET[(Cloudflare R2 Storage\nAuthoritative Media Master & Derivatives)]
        GIT_REPO[(Git Repository main\nAuthoritative Code, Policies & Schemas)]
    end

    subgraph Tier2 [TIER 2: Ephemeral Synchronization Buffers]
        LOCAL_DISK[Local Disk Staging\n/storage/research/, /storage/media/]
        HERMES_MEM[Hermes Container Process Memory\ns6-overlay agent state]
    end

    subgraph Tier3 [TIER 3: Derived Read Projections]
        EDGE_CACHE[Cloudflare Edge CDN Cache\nHTML, WebP, RSS]
        CMS_UI[Admin CMS Browser View\n/admin/posts, /admin/preview]
        OFFICE_UI[Pixel Office DOM\nStaff animation states]
    end

    Tier1 -->|Write-Through / Commit| Tier2
    Tier1 -->|Hydrate / Purge| Tier3
    Tier2 -.->|Non-Authoritative| Tier3
```

---

## 4. Conflict Resolution Protocols

---

### 4.1. Protocol A: D1 vs. Local JSON Manifest Divergence
* **Scenario:** A local JSON manifest in `storage/media/` records an inline image as `ACCEPTED`, but Staging D1 records the slot as empty or `PENDING`.
* **Resolution Protocol:**
  1. D1 is the authoritative store for publication readiness.
  2. The local JSON manifest is treated as an uncommitted local workspace state.
  3. The system executes a reconciliation query against D1. If D1 has no record of the image, the local manifest MUST NOT push the asset without re-verifying the Human Approval Gate (`GATE-06`).

---

### 4.2. Protocol B: Cloudflare R2 vs. Local Derivative Divergence
* **Scenario:** A developer or agent generates a WebP derivative locally, but R2 public storage contains a file with the same name and differing hash.
* **Resolution Protocol:**
  1. Content-addressable naming is enforced: all derivative filenames MUST include the SHA-256 hash of their contents (`<hash>_watermarked.webp`).
  2. Filenames with differing hashes are never overwritten; a new asset record is created in D1.
  3. If hash matches but metadata differs, R2 header metadata is authoritative.

---

### 4.3. Protocol C: Code & Policy vs. Agent System Prompt Divergence
* **Scenario:** An LLM agent (e.g. Joko or Nadia) uses a cached prompt instruction that contradicts a newly committed policy in `docs/architecture/registry/03_SOP_POLICY_REGISTRY.md`.
* **Resolution Protocol:**
  1. Git `HEAD` policy documents supersede all LLM internal prompts.
  2. The prompt compiler dynamically reads policies from Git-backed sources or versioned policy files.
  3. Automated Quality Gates (`GATE-02`, `GATE-03`, `GATE-04`) enforce Git policies and reject prompt-drifted outputs.

---

### 4.4. Protocol D: Staging vs. Production Database Boundary
* **Scenario:** Staging D1 contains updated draft revisions or experimental schema columns not present in Production D1.
* **Resolution Protocol:**
  1. Staging and Production databases are physically separated Cloudflare resources.
  2. Zero automated synchronization flows from Staging to Production.
  3. Production updates occur strictly via the `PublisherService` upon passing the First Article Gate (`GATE-07`) or via formal Wrangler migration execution.

---

## 5. Auditability and Sync Verification Scripts

- `scripts/test-d1-read-hotfix.js`: Verifies D1 query efficiency and authoritative state reads.
- `scripts/test-article-persistence.js`: Verifies D1 schema persistence against edge edge-cases.
- `scripts/test-lokamedia-environment-routing.js`: Enforces strict isolation between staging and production environment profiles.
