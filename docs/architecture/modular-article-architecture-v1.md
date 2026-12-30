# 🏗️ Modular Article Architecture V1 (MAA-V1) — Canonical Architecture Specification

**Status:** APPROVED & IMPLEMENTED (STAGING PILOT)  
**Milestone:** `MAA-V1`  
**Author:** Gravy (Lead Engineering & Implementation Agent, RancangLoka)  
**Owner Decision:** Approved Transition from Monolithic Processing to Modular Article Architecture  

---

## 1. Executive Summary & Root Cause Forensic

### A. The Structural Failure of Monolithic Manuscripts
Previously, RancangLoka articles were authored, edited, and reviewed as a single monolithic block of markdown (`articles.content_md` and `articles.content_html`). Visual media placement relied on `anchor-resolver.ts`, which cryptographically verified `content_hash` against the entire manuscript:
1. When Joko revised the manuscript to polish the language, the overall content hash mutated.
2. Because visual manifests were stored as a monolithic JSON in `settings` with the *old* content hash, the anchor resolver detected `STALE_CONTENT_HASH` and dropped all 4 inline figures.
3. FAQ was not an isolated component; it was an optional text comment. When naskah were redrafted, FAQ was easily omitted or lost without triggering any pipeline alarm.
4. Heading text renames broke fragile string-matching anchors (`target_heading_text`), causing images to lose their anchors.

### B. The Core Principle of MAA-V1
> **"AI generates content. Second Brain supplies knowledge and standards. Deterministic code protects and assembles the product."**

Instead of treating an article as a mutable text string, **MAA-V1 models an article as 14 isolated, versioned, strictly owned logical components**. These components are compiled deterministically into an immutable snapshot, canonical Markdown, sanitized HTML, a synchronized visual manifest, and JSON-LD structured data.

---

## 2. The 14 Canonical Logical Components

Every standard RancangLoka magazine article consists of 14 versioned logical components stored in the `article_components` table:

| # | Component Type | Primary Author | Allowed Mutators | Schema Key Data |
|---|---|---|---|---|
| **01** | `identity` | SEON | SEON, Owner | `article_id`, `title` (40–65 chars), `canonical_slug`, `article_type` |
| **02** | `seo` | SEON | SEON, Owner | `primary_natural_keyword`, `supporting_keywords`, `search_intent`, `description` |
| **03** | `evidence_pack` | Irwan | Irwan, Owner | `verified_sources`, `technical_claims`, `retrieval_provenance` |
| **04** | `executive_summary` | Joko | Joko, Owner | `summary_text` |
| **05** | `key_takeaways` | Joko | Joko, Owner | `takeaways` (minimum 3 actionable bullets) |
| **06** | `narrative` | Joko | Joko, Nadia, Owner | `opening`, `sections` (with stable `section_id`), `closing` |
| **07** | `cover_hero` | Budi | Budi, Owner | `asset_id`, `storage_key`, `alt_text`, `caption`, `width`, `height` |
| **08** | `inline_media` | Budi | Budi, Owner | 4 slots bound directly to `section_id`, `slot_key`, `alt_text`, `caption` |
| **09** | `faq` | Joko | Joko, Irwan, Owner | Array of `ModularFaqItem` (`faq_id`, `question`, `answer`, `evidence_binding`) |
| **10** | `internal_links` | SEON | SEON, Rina, Owner | Whitelisted internal links mapped to verified published slugs |
| **11** | `technical_references` | Irwan | Irwan, Owner | SNI, ASTM, and manufacturer TDS citations |
| **12** | `metadata` | Sari | Sari, SEON, Owner | `author_id`, `category_id`, `pillar_role`, `reading_time_minutes` |
| **13** | `publication_schedule` | Sari | Sari, Owner | `status`, `manual_hold`, `manual_hold_reason`, `scheduled_at` |
| **14** | `qa_receipts` | Rina | Rina, Nadia, Budi, Owner | Immutable receipts for Nadia semantic QA, Rina DoD, Budi visual QA |

---

## 3. Stable Section Identity & Media Placement

### A. The Stable Section Identifier
Sections are assigned immutable identifiers independent of heading wording:
```
article_id: 10019
section_id: sec_10019_01, sec_10019_02, ... sec_10019_06
```
A section may alter its:
* `heading` text (e.g. from *"1. Apa bedanya..."* to *"1. Karakter Fisik..."*)
* `paragraphs` content
* `display_order`
**without altering its stable `section_id`**.

### B. Media Placement Binding
Inline media items reference:
```json
{
  "slot_key": "inline_1_apa_bedanya_karakter_pa_1",
  "section_id": "sec_10019_01",
  "position": "after_heading",
  "asset_id": "ast_cand_10019_kling_inline_1_apa_bedanya_karakter_pa_1"
}
```
Because the media item binds to `sec_10019_01`, the Assembler guarantees the figure is injected immediately after the heading of Section 1, regardless of how many times Joko or Nadia rephrase the heading!

---

## 4. Component Ownership & Mutation Gateway

### A. Strict Role Boundaries
Enforced by `enforceComponentWritePermission(actor, componentType)`:
* **Joko cannot touch media:** Mutations from `joko` targeting `cover_hero` or `inline_media` throw `UnauthorizedMutationError`.
* **Joko cannot touch publication:** Mutations from `joko` targeting `publication_schedule` throw `UnauthorizedMutationError`.
* **Budi cannot alter narrative:** Mutations from `budi` targeting `narrative` or `evidence_pack` are rejected.
* **Owner maintains override authority:** The Owner can adjust any component when editorial intervention is required.

### B. Optimistic Concurrency Control (OCC)
Every mutation requires `expectedVersion`. If Writer B attempts to update a component that Writer A already mutated, the Gateway throws `VersionConflictError`, preventing silent overwrite.

### C. Idempotency Keys
Mutations carrying an `idempotencyKey` check `article_component_history`. Repeated submissions return the previously committed result without duplicate side-effects.

---

## 5. Dependency-Aware Invalidation Engine

Mutations trigger surgical, automatic invalidations:
* **Narrative modified:** Prior Nadia semantic QA receipts and Rina DoD receipts are marked `STALE`. Existing media assets, assignments, and storage files are **100% PRESERVED**.
* **Heading modified:** TOC projection is rebuilt; stable section identity and media placements are preserved.
* **Keyword modified:** Opening/closing keyword checks and DoD are marked `STALE`.
* **Evidence modified:** Affected claims are marked `STALE`.
* **Media modified:** Visual QA receipts are marked `STALE`.
* **Publication schedule modified:** Zero content or media regeneration!

---

## 6. Deterministic Article Assembler

The Assembler (`assembleModularArticle`) is a pure TypeScript engine (zero LLM, zero network calls):
1. **Component Verification:** Validates presence of mandatory components for the article type. If FAQ or an inline image is missing, sets `assembly_status: 'INCOMPLETE'`.
2. **Section & Anchor Assembly:** Inlines images directly into the canonical Markdown using stable section IDs.
3. **Structured Enrichment:** Injects Key Takeaways and FAQ blocks using standard semantic HTML and delimiter comments.
4. **Projection Generation:**
   * Produces canonical Markdown (`assembled_md`).
   * Produces sanitized HTML (`assembled_html`).
   * Produces matching Visual Manifest (`visual_manifest`) with `content_hash` matching the assembled markdown hash.
   * Produces JSON-LD structured data (Article + FAQPage).
   * Produces Component Version Manifest (`component_manifest`).

---

## 7. Final Integrity Gate & Snapshot Semantics

### A. Separation of Concerns
1. **`ASSEMBLY_COMPLETE`:** Structural compilation succeeded; all mandatory components are present.
2. **`EDITORIAL_QUALITY_APPROVED`:** Authentic editorial standards are met (Nadia score $\ge 85$).

### B. The 9 Integrity Checks
* `G1_COMPONENT_COMPLETENESS`: All 14 components present.
* `G2_SCHEMA_INTEGRITY`: Valid schemas, title length 40–65 characters.
* `G3_VERSION_CONSISTENCY`: Snapshot assembly hash matches active projection.
* `G4_EVIDENCE_PROVENANCE`: Verified sources without fake retrieval claims.
* `G5_SEMANTIC_EDITORIAL_QA`: Genuine Nadia model score $\ge 85$ (`NOT_EVALUATED` or $< 85 \rightarrow$ `EDITORIAL_HOLD`).
* `G6_VISUAL_RELEVANCE_QA`: 1 cover hero + 4 inline images approved.
* `G7_SEO_METADATA_QA`: Focus keyword verified, natural placement.
* `G8_RENDERED_DOM_INTEGRITY`: 1 H1, $\ge 3$ H2, zero horizontal overflow.
* `G9_PUBLICATION_AUTHORITY`: `manual_hold === 0` authorized by Owner.

---

## 8. Pilot Verification: Article #10019

Article #10019 demonstrates the architecture in live staging:
* **4 Inline Images Restored:** All 4 Kling figures now load visibly at HTTP 200 in both Desktop (1280px) and Mobile (375px) viewports.
* **FAQ Status:** Correctly identified as `MISSING` (zero fabricated FAQ).
* **Gate Verdict:** `ASSEMBLY_INCOMPLETE` & `EDITORIAL_HOLD` (Nadia score 72/100 preserved).
* **Publication Hold:** `manual_hold = 1` safely maintained.
