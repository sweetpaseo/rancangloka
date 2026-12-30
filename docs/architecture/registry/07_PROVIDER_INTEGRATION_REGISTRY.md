# 07. Provider Integration Registry
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Infrastructure, External APIs & Cost Governance  
**Authority:** Master Engineering Architecture  

---

## 1. Overview & Policy Governance

The RancangLoka ecosystem integrates with external AI foundation models, visual generation engines, search indexes, edge databases, and object storage. To prevent runaway API costs, credential leaks, and system fragility, all provider interactions are governed by strict policies:
1. **Zero Secret Leaks:** No API keys are committed to Git, logged in plain text, or exposed to frontend code.
2. **Quota & Rate Envelopes:** Every paid provider has strict hard stops, unit counters, and cost accounting.
3. **Deterministic Fallbacks:** Network timeouts, upstream outages, and model errors trigger bounded exponential backoff and safe fallbacks without corrupting pipeline state.
4. **Owner-Authorized Paid Calls:** AI generation calls costing financial credits (e.g. Kling Omni) require pre-authorized preflight and human approval.

---

## 2. Integrated Provider Master Directory

| Provider ID | Provider Name | Primary Capability | Auth / Secret Method | Cost Model | Quota / Spend Status | Fallback Policy |
|---|---|---|---|---|---|---|
| `PRV-01` | **SumoPod API** | Editorial Drafting (GPT-6 Luna) | `SUMOPOD_API_KEY` (env) | Per-token (Prompt/Completion) | Enterprise pool | Retry 3x, exponential backoff |
| `PRV-02` | **OpenRouter API** | Decision Triage (TypeSafe Jev 1.13) | `OPENROUTER_API_KEY` (env) | Per-decision ($0.00015/call) | Shadow Mode Only (`JEV_MODE=shadow`) | Non-blocking silent bypass |
| `PRV-03` | **Kling AI (Kuaishou)** | Image Series Generation (Omni v3) | `KLING_API_KEY` / Secret Header | 8 units / image (~$0.028/unit) | **928 units remaining** (72 spent) | Zero auto-retry; Human Review |
| `PRV-04` | **Fal.ai** | Fallback Visual Engine (Flux Pro) | `FAL_KEY` (env) | Per-megapixel | Secondary fallback | Fail to manual upload |
| `PRV-05` | **Brave Search API** | Open Web Discovery / Research | Encrypted in D1 / `BRAVE_API_KEY` | Free tier / Per-query | 1 query / 2 sec rate limit | Cached fixture fallback |
| `PRV-06` | **Cloudflare R2** | Private Masters & Public Media CDN | S3-compatible API credentials | Zero egress, storage based | Unlimited within project tier | Local disk staging |
| `PRV-07` | **Cloudflare D1** | Edge Relational Database (SQLite) | Cloudflare API Token / Wrangler | D1 standard tier | 100k reads/day budget | Edge KV / local mock |

---

## 3. Provider Technical Profiles

### 3.1. PRV-01: SumoPod API (Editorial Engine — GPT-6 Luna)
* **Role in System:** Primary large language model for Joko (Writer) and secondary verification support for Rina (Consistency QA).
* **Base URL:** `https://api.sumopod.com/v1` (or internal gateway).
* **Model ID:** `gpt-6-luna-editorial`.
* **Security & Auth:** Passed via `Bearer $SUMOPOD_API_KEY`. Processed exclusively in isolated Node.js/Python Hermes container.
* **Timeout & Retry Contract:**
  - Timeout: 60,000 ms.
  - Retries: Maximum 2 retries with jittered exponential backoff (2s, 5s).
  - Rate Limits: 60 RPM.
* **Failure Handling:**
  - If upstream returns HTTP 429/500/503: Mark current editorial stage as `PAUSED_RETRYABLE`. Do not purge drafted sections. Alert operator in Mission Control.

---

### 3.2. PRV-02: OpenRouter Decisions API (TypeSafe Jev 1.13)
* **Role in System:** Shadow-mode decision telemetry. Analyzes metadata signals to evaluate publication risk and next action.
* **Endpoint:** `POST https://openrouter.ai/api/alpha/decisions`.
* **Model Snapshot:** `typesafe/jev-1.13:20260917`.
* **Zero Authority Invariant:**
  - Jev operates **STRICTLY IN SHADOW MODE (`JEV_MODE=shadow`)**.
  - Jev scores are logged to `decision_telemetry` for longitudinal evaluation. Jev has **0% authority** to publish, hold, or edit content.
* **Payload Boundary (Minimal State Principle):**
  - Jev receives ONLY high-level metadata (slug, category, word count, validation passes, reference count). **NEVER full article body or proprietary prompts.**
* **Cost & Budget:**
  - ~$0.00015 per decision.
  - If API is down or throttled, Jev fails open silently: pipeline execution proceeds unhindered.

---

### 3.3. PRV-03: Kling AI / Kuaishou (Omni v3 Image Series)
* **Role in System:** Multi-angle consistent architectural image series generation (Cover Anchor + Inline series).
* **Base URL:** `https://api.klingai.com/v1/images/generations`.
* **Model:** `kling-v3-omni` (Image Series multi-view conditioning).
* **Cost Accounting Model:**
  - Standard Generation: 8 units per image.
  - Multi-Shot 2-Series: 16 units per execution.
  - Initial Grant: 1,000 units.
  - **Actual Spent:** 72 units across 6 verified historical tasks.
  - **Current Balance:** 928 units remaining.
* **Zero Duplicate Charge Invariant:**
  - The executor (`execute-kling-omni-series-2shot.mjs`) MUST NOT execute automatic retries upon receiving a successful Kling Task ID.
  - Image fetching polls the task status. Raw output is fetched once, saved to private master, converted to WebP, and watermarked locally.
* **Angle Control Requirement:**
  - Prompts must employ explicit camera rig directives (`isometric 45° corner`, `orthogonal 90° elevation profile`) and dynamic negative prompts to combat image-conditioning clinging.

---

### 3.4. PRV-04: Fal.ai (Secondary Visual Fallback)
* **Role in System:** Secondary fallback for isolated material detail generation or macro shots if Kling Omni is unavailable.
* **Endpoint:** `POST https://fal.run/fal-ai/flux-pro`.
* **Cost:** ~$0.05 per generation.
* **Conditioning:** Used only for single-shot isolated textures or non-room locked diagrams.

---

### 3.5. PRV-05: Brave Search API (Open Web Discovery)
* **Role in System:** Empirically grounding Irwan's research with real-world building code documents, manufacturer technical spec sheets, and academic papers.
* **Base URL:** `https://api.search.brave.com/res/v1/web/search`.
* **Security & Credential Management:**
  - Stored encrypted in Cloudflare D1 system settings table or injected via environment variable.
  - Accessible only to authorized background research workers.
* **Rate Limits:** 1 request per second. Bounded query window (max 3 candidate queries per article outline).
* **Safety Invariant:** All fetched URLs are parsed locally via safe headless scraper (`readability-stream`). Raw HTML is never executed; zero cookie/script execution.

---

### 3.6. PRV-06: Cloudflare R2 (Object Storage)
* **Role in System:** Durable asset storage for media masters and optimized WebP delivery.
* **Bucket Architecture:**
  - `rancangloka-media-private`: `/masters/private/<hash>.png` (strictly private, no public HTTP access).
  - `rancangloka-media-public`: `/public/derivatives/<hash>_watermarked.webp` (public CDN edge cache).
* **Access Protocol:** S3-compatible API via AWS SDK v3 with scoped Cloudflare credentials.
* **Performance:** Sub-50ms cache hits globally via Cloudflare CDN.

---

### 3.7. PRV-07: Cloudflare D1 (Serverless Relational Edge DB)
* **Role in System:** Authoritative transactional database for articles, categories, tags, receipts, approvals, and audit logs.
* **Database IDs:**
  - Staging: `9e889739-0488-4667-8de8-5a731a0ae5b0` (`rancangloka-db-staging`).
  - Production: Production dedicated D1 binding.
* **Isolation Invariant:**
  - Staging and Production databases are completely isolated. Staging credentials cannot write to Production.
  - Production deployments require explicit Wrangler environment routing (`--env production`).

---

## 4. Provider Error & Timeout Matrix

| Provider | Timeout | Max Retries | Backoff Strategy | Action on Permanent Failure |
|---|---|---|---|---|
| **SumoPod (LLM)** | 60s | 2 | Exponential (2s, 5s) | Stage paused, operator alert in MC |
| **OpenRouter (Jev)**| 5s | 0 | None (Fail-open) | Silent skip, record `TELEMETRY_UNAVAILABLE` |
| **Kling AI** | 120s (async) | 0 | Zero auto-retry | Keep Task ID, alert operator, zero bill |
| **Fal.ai** | 45s | 1 | Linear (5s) | Fallback to manual media slot placeholder |
| **Brave Search** | 10s | 2 | Exponential (1s, 3s) | Fall back to local verified corpus |
| **Cloudflare R2** | 15s | 3 | Exponential (500ms, 2s, 5s) | Local disk buffer; retry sync on next cycle |
| **Cloudflare D1** | 10s | 2 | Exponential (200ms, 1s) | Abort transaction, rollback local state |

---

## 5. Security & Secret Management Protocols

```mermaid
flowchart LR
    ENV[Environment Variables\nLocal / Container .env]
    D1_ENC[Encrypted D1 Store\nAdmin Managed Keys]
    
    subgraph Secret Boundaries
        S1[Node.js / Hermes\nEditorial Runtime]
        S2[Wrangler Cloudflare\nEdge Workers]
    end

    ENV -->|Process Env| S1
    D1_ENC -->|Decrypted in Memory| S2

    S1 -->|Bearer Token| SUMOPOD[SumoPod API]
    S1 -->|Auth Header| KLING[Kling AI]
    S1 -->|S3 HMAC| R2[Cloudflare R2]
    S2 -->|Direct Binding| D1[Cloudflare D1]
    S2 -->|Alpha Key| OPENROUTER[OpenRouter]
```

1. **Local Development:** Secrets are sourced from non-committed `.env` files in `rancangloka-astro/`.
2. **Hermes Container:** Secrets are injected via container environment variables supervised by `s6-overlay`.
3. **Cloudflare Workers:** Secrets are configured via `wrangler secret put <KEY>` directly on the edge.
4. **Zero Log Policy:** Logging interceptors strip all headers matching `authorization`, `x-api-key`, and `cookie`.
