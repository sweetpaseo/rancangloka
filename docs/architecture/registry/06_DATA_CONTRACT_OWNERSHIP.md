# 06. Data Contract & Ownership Registry
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Enterprise Architecture & Data Governance  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Core Invariants

The RancangLoka ecosystem processes high-stakes architectural, construction, and design editorial content. Data integrity is maintained through explicit ownership boundaries, formal schema validation (Zod & TypeScript), and strict System of Record (SoR) distinctions.

### Core Data Invariants:
1. **Single Source of Truth (SSOT):** Every business entity has exactly ONE authoritative System of Record. Ephemeral cache, local JSON manifests, and frontend states are non-authoritative read-projections.
2. **Immutable History:** Historical audit logs, publication receipts, HMAC ingestion records, and human approval signatures are append-only and strictly immutable.
3. **Decoupled Lifecycle:** Media assets, editorial text, research evidence, and publication state maintain independent lifecycle states, linked via immutable cryptographic hashes and unique identifiers.
4. **Schema Enforcement at Boundaries:** No untyped or unvalidated JSON crosses process boundaries (Ingestion API, Agent IPC, Provider Adapters, or DB queries).

---

## 2. Canonical Data Entity Directory

| Entity ID | Entity Name | Primary System of Record (SoR) | Primary Identifier | Mutation Permitted | Mutator Roles |
|---|---|---|---|---|---|
| `ENT-01` | **Article Entity** | Cloudflare D1 (`articles`) | `article_id` / `slug` | Yes (in Draft) | Chief Editor, Joko, Admin |
| `ENT-02` | **Article Revision** | Cloudflare D1 (`article_revisions`) | `revision_id` | Append-Only | System, Joko, Rina |
| `ENT-03` | **Evidence Pack** | Local Storage / D1 (`evidence_packs`) | `pack_id` (`SHA-256`) | Append-Only | Irwan (Lead Researcher) |
| `ENT-04` | **Evidence Claim** | Embedded in Evidence Pack | `claim_id` | Append-Only | Irwan, External Sources |
| `ENT-05` | **Visual Storyboard** | Staging D1 / Local Cache | `storyboard_id` | Yes (pre-approval) | Nadia, Dimas |
| `ENT-06` | **Media Asset Master** | Cloudflare R2 (`/masters/private`) | `media_id` (`SHA-256`) | Immutable | Budi, LokaMedia |
| `ENT-07` | **Media Derivative** | Cloudflare R2 (`/public/derivatives`) | `derivative_id` | Immutable | Budi (Image Processor) |
| `ENT-08` | **Kling Task Record** | Local JSON / Staging DB | `kling_task_id` | Append-Only | LokaMedia Runner |
| `ENT-09` | **Ingest Receipt** | Cloudflare D1 (`ingest_receipts`) | `receipt_id` (HMAC hash) | Immutable | Cloudflare Edge Ingestion |
| `ENT-10` | **Approval Record** | Cloudflare D1 (`audit_logs`) | `approval_id` | Immutable | Human Owner, Chief Editor |
| `ENT-11` | **Safety / Circuit State**| Edge Memory / KV / D1 | `circuit_id` | Yes (state machine) | Safety Controller, Operator |
| `ENT-12` | **Archetype Template** | Git Repository (`src/lib/...`) | `archetype_id` | Git Commit | System Architect |

---

## 3. Data Entity Specifications & Contracts

### 3.1. ENT-01: Article Entity
* **System of Record:** Cloudflare D1 (`articles` table).
* **Authority:** Chief Editor / Human Admin.
* **Schema Contract (Zod):**
```typescript
import { z } from 'zod';

export const ArticleStatusSchema = z.enum([
  'draft',
  'in_review',
  'ready_to_publish',
  'scheduled',
  'published',
  'archived',
  'quarantined'
]);

export const CanonicalArticleSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(3).max(128).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(10).max(200),
  excerpt: z.string().max(500),
  body: z.string().min(200), // Markdown / HTML with canonical component placeholders
  category_id: z.number().int().positive(),
  archetype_id: z.enum([
    'problem_solution',
    'material_comparison',
    'how_to_tutorial',
    'design_inspiration',
    'technical_explainer',
    'buying_guide'
  ]),
  status: ArticleStatusSchema,
  image_url: z.string().url().nullable().optional(),
  image_alt: z.string().max(300).nullable().optional(),
  content_hash: z.string().length(64), // SHA-256 of canonical body
  reading_time_minutes: z.number().int().min(1).max(60),
  meta_title: z.string().max(100).nullable().optional(),
  meta_description: z.string().max(200).nullable().optional(),
  published_at: z.string().datetime().nullable().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});
```
* **State Transition Rules:**
  - `draft` → `in_review`: Permitted when Joko Writer Gate passes.
  - `in_review` → `ready_to_publish`: Permitted ONLY after Nadia, Rina, and Visual Quality Gates pass.
  - `ready_to_publish` → `published`: Permitted ONLY via explicit Human Owner approval (`CAB_APPROVAL`).
  - `published` → `published` (Content Mutated): **FORBIDDEN** without creating an `Article Revision` and re-verifying publication gates.

---

### 3.2. ENT-03 & ENT-04: Evidence Pack & Grounded Claims
* **System of Record:** Local Storage (`storage/research/evidence_packs/`) synced to D1.
* **Authority:** Irwan (Lead Researcher).
* **Schema Contract (Zod):**
```typescript
export const EvidenceSourceTypeSchema = z.enum([
  'building_code_sni',
  'academic_journal',
  'manufacturer_spec_sheet',
  'trade_standard',
  'verified_field_interview',
  'empirical_test_data'
]);

export const EvidenceClaimSchema = z.object({
  claim_id: z.string().uuid(),
  statement: z.string().min(10),
  source_id: z.string(),
  source_type: EvidenceSourceTypeSchema,
  source_title: z.string(),
  source_url: z.string().url().optional(),
  exact_passage: z.string().min(15),
  retrieval_timestamp: z.string().datetime(),
  verification_status: z.enum(['verified', 'unverified', 'rejected']),
  confidence_score: z.number().min(0).max(1)
});

export const EvidencePackSchema = z.object({
  pack_id: z.string().length(64), // SHA-256 hash of claims
  topic_slug: z.string(),
  archetype_id: z.string(),
  claims: z.array(EvidenceClaimSchema).min(3),
  monetary_claims_present: z.boolean(),
  admissibility_status: z.enum(['admissible', 'insufficient_evidence', 'contains_prohibited_speculation']),
  compiler_version: z.string(),
  compiled_at: z.string().datetime()
});
```
* **Invariants:**
  - If `monetary_claims_present === true`, every price figure MUST have exact store/catalog citation.
  - Zero fabricated citations; all URLs must be verified reachable or marked as offline physical documentation.

---

### 3.3. ENT-05: Visual Storyboard
* **System of Record:** Staging D1 (`storyboards`) & Local Cache (`storage/media/storyboards/`).
* **Authority:** Nadia (Audience Voice) & Dimas (Visual Art Director).
* **Schema Contract (Zod):**
```typescript
export const StoryboardShotTypeSchema = z.enum([
  'cover_anchor',
  'inline_detail',
  'inline_context',
  'inline_comparison_a',
  'inline_comparison_b',
  'inline_process_step'
]);

export const StoryboardShotSchema = z.object({
  shot_index: z.number().int().min(0).max(10),
  shot_type: StoryboardShotTypeSchema,
  target_heading: z.string().min(3),
  shot_intent: z.string().min(10),
  camera_framing: z.enum([
    'wide_architectural',
    'diagonal_45_elevation',
    'side_profile_90',
    'macro_detail_close_up',
    'isometric_cutaway'
  ]),
  house_identity_locked: z.boolean(),
  room_context: z.string(),
  prompt_blueprint: z.string().min(50),
  negative_prompt: z.string(),
  clearance_and_ergonomics: z.string().optional(),
  alt_text_requirement: z.string().min(20),
  caption_requirement: z.string().min(15)
});

export const VisualStoryboardSchema = z.object({
  storyboard_id: z.string().uuid(),
  article_slug: z.string(),
  shots: z.array(StoryboardShotSchema).min(1).max(5),
  identity_lock_model_version: z.string().default('v1.2'),
  status: z.enum(['draft', 'approved_for_generation', 'rejected', 'completed']),
  created_at: z.string().datetime()
});
```

---

### 3.4. ENT-06 & ENT-07: Media Asset Master & Derivatives
* **System of Record:** Cloudflare R2 Storage (`rancangloka-media`).
  - Private Masters: `/masters/private/<hash>.png`
  - Public Watermarked Derivatives: `/public/derivatives/<hash>_watermarked.webp`
* **Authority:** Budi (Media Production Engineer).
* **Schema Contract (Zod):**
```typescript
export const MediaAssetSchema = z.object({
  asset_id: z.string().length(64), // SHA-256 of master binary
  article_id: z.number().int(),
  slot: z.enum(['cover', 'inline_1', 'inline_2', 'inline_3']),
  provider: z.enum(['kling_omni', 'fal_flux', 'authentic_capture']),
  master_r2_path: z.string(),
  master_format: z.enum(['png', 'jpg']),
  master_dimensions: z.object({
    width: z.number().int(),
    height: z.number().int(),
    aspect_ratio: z.literal('16:9')
  }),
  derivative_r2_path: z.string(),
  derivative_format: z.literal('webp'),
  watermark_applied: z.literal(true),
  watermark_text: z.literal('rancangloka.com'),
  generation_provenance: z.object({
    kling_task_id: z.string().optional(),
    units_consumed: z.number().int().min(0),
    generation_timestamp: z.string().datetime()
  }),
  visual_qa_status: z.enum(['PENDING', 'ACCEPTED', 'NEEDS_REVISION', 'REJECTED']),
  human_owner_approval: z.enum(['PENDING', 'APPROVED', 'REJECTED']).default('PENDING')
});
```
* **Immutability Invariant:** Once a derivative is committed to `/public/derivatives/`, the binary is never overwritten. Changes generate a new SHA-256 asset ID.

---

### 3.5. ENT-09: HMAC Ingestion Receipt
* **System of Record:** Cloudflare D1 (`ingest_receipts`).
* **Authority:** Cloudflare Workers Edge Gateway (`/api/internal/v1/hermes-ingest.ts`).
* **Contract Details:**
```typescript
export const IngestReceiptSchema = z.object({
  receipt_id: z.string().length(64), // SHA-256 of payload + timestamp
  article_slug: z.string(),
  client_id: z.string(),
  nonce: z.string().uuid(),
  hmac_signature: z.string(),
  received_at: z.string().datetime(),
  content_hash: z.string().length(64),
  status: z.enum(['SUCCESS', 'DUPLICATE_REJECTED', 'INVALID_SIGNATURE', 'QUARANTINED'])
});
```
* **Exactly-Once Invariant:** If `receipt_id` or `nonce` already exists in D1, ingestion fails immediately with `HTTP 409 Conflict`. Zero duplicate records.

---

### 3.6. ENT-10: Human Approval Record
* **System of Record:** Cloudflare D1 (`audit_logs` / `article_approvals`).
* **Authority:** Human Owner (`ROLE_OWNER`).
* **Schema Contract (Zod):**
```typescript
export const ApprovalRecordSchema = z.object({
  approval_id: z.string().uuid(),
  entity_type: z.enum(['ARTICLE_PUBLICATION', 'MEDIA_PROMOTION', 'POLICY_OVERRIDE']),
  entity_id: z.string(),
  approver_role: z.literal('OWNER'),
  decision: z.enum(['APPROVED', 'REJECTED', 'REVISION_REQUESTED']),
  decision_rationale: z.string().min(5),
  signature_hmac: z.string().length(64),
  timestamp: z.string().datetime(),
  state_snapshot_hash: z.string().length(64) // Hash of the exact payload approved
});
```
* **Security Rule:** Any change to the article or media after `timestamp` invalidates `state_snapshot_hash`, returning approval state to `PENDING`.

---

## 4. Systems of Record vs. Read Projections

```mermaid
flowchart TD
    subgraph Authoritative SoR [Authoritative Systems of Record]
        D1[(Cloudflare D1 Staging/Prod\nArticles, Ingest, Approvals, Revisions)]
        R2[(Cloudflare R2\nPrivate Masters & Derivatives)]
        GIT[(Git Repository\nPolicies, Archetypes, Code)]
        LOCAL[(Local Secure Storage\nRaw Research, Provider Cache)]
    end

    subgraph Projections [Read-Only Projections & Views]
        CMS[CMS Admin Dashboard / Post Edit]
        PREVIEW[Reader Preview Edge Route\n/admin/preview/[slug]]
        PUB_EDGE[Public Website Edge SSR\n/[slug]]
        RSS[Edge Feeds\n/rss.xml, sitemap.xml]
        OFFICE[Pixel Office / Mission Control State]
    end

    D1 -->|Hydrate Read Model| CMS
    D1 -->|Render Draft| PREVIEW
    D1 -->|Render Live| PUB_EDGE
    D1 -->|Generate Index| RSS
    LOCAL -->|Sync Status| OFFICE
    R2 -->|Stream Image| PREVIEW
    R2 -->|Serve CDN| PUB_EDGE
```

---

## 5. Lifecycle Mutator Matrix

| Lifecycle Stage | Modifiable Entities | Prohibited Mutations | Enforcing Authority |
|---|---|---|---|
| **Research (`STG-01..02`)** | `ENT-03` (Evidence Pack) | Mutating Article or Media | Irwan Gate Validator |
| **Drafting (`STG-03..04`)** | `ENT-01` (Article Body/Title) | Mutating Evidence Pack or Publishing | Joko Gate Validator |
| **Voice QA (`STG-05`)** | `ENT-01` (Tone/Readability) | Altering technical facts or numbers | Nadia Voice Gate |
| **Truth QA (`STG-06`)** | `ENT-01` (Fixing slop/err) | Fabricating unsourced claims | Rina Deterministic Gate |
| **Visual Plan (`STG-07`)** | `ENT-05` (Storyboard) | Generating paid media before lock | Dimas Storyboard Gate |
| **Media Gen (`STG-08..09`)**| `ENT-06`, `ENT-07`, `ENT-08` | Direct CMS binding without approval | Budi Media Gate |
| **Human Review (`STG-11`)** | `ENT-10` (Approval Record) | System-generated approval | Owner Boundary Gate |
| **Publishing (`STG-12`)** | `ENT-01` (`status='published'`) | Modifying `content_hash` or body | Publication First Article Gate |

---

## 6. Verification and Validation Scripts

The following scripts deterministically enforce data contracts:
- `scripts/test-product-decision-engine-contract.js`: Validates PDE schemas and data integrity.
- `scripts/test-article-render-integrity.js`: Verifies article render contracts and canonical placeholder integrity.
- `scripts/test-article-persistence.js`: Tests D1 schema persistence and HTML sanitization contracts.
- `scripts/test-media-a5-durable-retry.js`: Validates media asset accounting and optimistic concurrency control (OCC).
