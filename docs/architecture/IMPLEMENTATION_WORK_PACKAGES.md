# Implementation Work Packages
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL SPECIFICATION  
**Classification:** Modular Work Packages & Reversible Execution Engineering  
**Authority:** Principal Software Architect & Database Performance Engineer  
**Baseline Git:** `657f2c6` | **Target Branch:** `feat/jev-lokamedia-integration`  

---

## 1. Overview & Execution Protocol

To eliminate the risks of big-bang refactoring, all architectural changes are partitioned into **small, independent, atomic, and strictly reversible work packages**.

### The Reversibility Invariant:
> **"Every work package must be completely verifiable via automated regression tests, must be independently deployable, and must include a documented single-command git rollback procedure."**

---

## 2. Priority P0 Work Packages (Critical Integrity & Generalization)

---

### Package ID: `PKG-P0-01`
* **Title:** Critical D1 Query Pruning in `getRelatedArticles`
* **Problem & Evidence:**
  - `src/lib/db.ts:1732` executes `SELECT a.*` without a SQL `LIMIT` clause.
  - Fetches the full Markdown and HTML content of **ALL published articles in the entire database** into Worker memory on every single article SSR request.
  - Causes extreme data transfer bloat, risking Worker 128MB memory exhaustion and slow response times.
* **Affected Files:** `src/lib/db.ts`
* **Dependencies:** None.
* **Required Changes:**
  1. Replace `SELECT a.*` with lightweight metadata projection (`id`, `slug`, `title`, `description`, `featured_image`, `image_alt`, `category_id`, `published_at`).
  2. Add `LIMIT 15` directly into the SQL query string.
* **Technical Risk:** Very Low. Metadata fields are strictly compatible with recommendation ranking algorithms.
* **Acceptance Criteria:**
  - `getRelatedArticles` queries at most 15 rows.
  - Zero `content_md` or `content_html` fetched during related article selection.
  - Response payload reduced by $>90\%$.
* **Regression Tests:**
  - `node scripts/test-article-render-integrity.js`
  - `node scripts/test-d1-read-hotfix.js`
* **Rollback Strategy:** `git checkout HEAD -- src/lib/db.ts`
* **Estimated Effort:** 0.5 Engineering Day.
* **Owner Approval Requirement:** Standard Engineering Signoff.

---

### Package ID: `PKG-P0-02`
* **Title:** Purge Topic-Specific Hardcoding & Decouple Room Attributes
* **Problem & Evidence:**
  - Hardcoded topic check in `src/lib/editorial/editorial-planner.ts:897`: `if (topic.includes('atap')) isRoof = true;`
  - Hardcoded check in `src/lib/media/nadia-visual-storyboard.ts:158`: `if (topic.includes('dapur')) isKitchenVentilation = true;`
  - Fixed kitchen fields in `src/lib/media/house-identity.ts:54-76`: `countertop`, `cooktop`, `backsplash` hardcoded in `CoverObservedSceneLock`.
* **Affected Files:**
  - `src/lib/editorial/editorial-planner.ts`
  - `src/lib/media/nadia-visual-storyboard.ts`
  - `src/lib/media/house-identity.ts`
* **Dependencies:** None.
* **Required Changes:**
  1. Refactor `CoverObservedSceneLock` to use a generic `observedAttributes: Record<string, string>` dictionary.
  2. Move room-specific prompt rules into declarative Archetype Visual Strategies (`08_EDITORIAL_ARCHETYPE_MATRIX.md`).
  3. Purge all `isRoof` and `isKitchenVentilation` boolean switches.
* **Technical Risk:** Medium. Must ensure prompt quality does not degrade on existing kitchen/roof topics.
* **Acceptance Criteria:**
  - Core planning and storyboard files contain zero topic-specific keyword checks.
  - Kitchen and non-kitchen topics generate compliant prompts from archetype configurations.
* **Regression Tests:**
  - `node scripts/test-editorial-runtime-4a-generalization.js`
  - `node scripts/test-joko-prompt-generalization.js`
* **Rollback Strategy:** Revert commit on branch `refactor/generalization-p0`.
* **Estimated Effort:** 1.5 Engineering Days.
* **Owner Approval Requirement:** **OWNER REVIEW REQUIRED** (Review prompt output samples across 3 diverse topics).

---

### Package ID: `PKG-P0-03`
* **Title:** Canonical Multi-Token Semantic Archetype Classifier
* **Problem & Evidence:**
  - `detectEditorialArticleFamily()` relies on primitive substring matching.
  - Confirmed failure: Article #10000 (*"Menata Denah 5-6m"*) misclassified as interior decor due to `"menata"`.
* **Affected Files:**
  - `src/lib/editorial/classifier.ts` (or equivalent family detection module)
  - `src/lib/editorial/editorial-planner.ts`
* **Dependencies:** `PKG-P0-02`.
* **Required Changes:**
  1. Implement the multi-token semantic scoring engine defined in `08_EDITORIAL_ARCHETYPE_MATRIX.md`.
  2. Implement positive and negative token weighting to cleanly disambiguate space planning, problem solving, and comparisons.
* **Technical Risk:** Low.
* **Acceptance Criteria:**
  - Space planning topics (e.g. #10000) classify correctly as `ARC-04` (Design Inspiration & Space Planning).
  - Material comparison topics classify as `ARC-02`.
  - Zero substring overlap false positives.
* **Regression Tests:**
  - Create `scripts/test-archetype-classifier.js` testing 50 benchmark title strings.
* **Rollback Strategy:** Revert commit.
* **Estimated Effort:** 1.0 Engineering Day.
* **Owner Approval Requirement:** Standard Engineering Signoff.

---

### Package ID: `PKG-P0-04`
* **Title:** Canonical Source-of-Truth & Pending Migration Reconciliation
* **Problem & Evidence:**
  - Migrations `0033_internal_link_engine.sql` through `0036_product_review_desk.sql` exist in `db/migrations/` but have not been formally applied to Cloudflare D1 Staging.
  - Dual bookkeeping between local JSON manifests and D1 tables.
* **Affected Files:**
  - `rancangloka-astro/db/migrations/`
  - `wrangler.toml`
* **Dependencies:** None.
* **Required Changes:**
  1. Execute `npx wrangler d1 migrations apply DB --env staging --remote` to bring Staging D1 up to date through `0036`.
  2. Verify that D1 Staging is the sole authoritative store for draft status.
* **Technical Risk:** Low. Migrations are additive (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ADD COLUMN`).
* **Acceptance Criteria:**
  - `d1_migrations` table in Staging D1 records all migrations through `0036`.
  - Staging D1 schema matches codebase data models.
* **Regression Tests:**
  - `node scripts/test-product-decision-persistence.js`
  - `node scripts/test-internal-link-engine.js`
* **Rollback Strategy:** Execute down-migration scripts if required.
* **Estimated Effort:** 0.5 Engineering Day.
* **Owner Approval Requirement:** **OWNER AUTHORIZATION REQUIRED** (Authorizing migration application to Staging D1).

---

### Package ID: `PKG-P0-05`
* **Title:** Editorial SOP Alignment & Verdict Guard Enforcement
* **Problem & Evidence:**
  - Inconsistent rule enforcement between Nadia Voice QA, Rina Fact QA, and Joko Writer.
  - Risk of comparison articles declaring crude "winners" without contextual trade-offs.
* **Affected Files:**
  - `src/lib/editorial/joko-writer.ts`
  - `src/lib/editorial/nadia-evaluator.ts`
  - `src/lib/editorial/rina-truth.ts`
* **Dependencies:** `PKG-P0-02`.
* **Required Changes:**
  1. Embed the 5-Level Rule Hierarchy (`03_SOP_POLICY_REGISTRY.md`) into prompt templates.
  2. Enforce Verdict Prohibition (`POL-EDT-06`) across comparison archetypes.
  3. Enforce Warm Advisory Decision Handoff (`WARM-ADVISORY-TONE-1`).
* **Technical Risk:** Low.
* **Acceptance Criteria:**
  - 100% pass rate on `test-verdict-guard.js` and `test-warm-advisory-tone.js`.
  - Zero crude winner declarations.
* **Regression Tests:**
  - `node scripts/test-verdict-guard.js`
  - `node scripts/test-warm-advisory-tone.js`
  - `node scripts/test-nadia-reader-voice.js`
* **Rollback Strategy:** Revert commit.
* **Estimated Effort:** 0.5 Engineering Day.
* **Owner Approval Requirement:** Standard Editorial Signoff.

---

## 3. Priority P1 Work Packages (Production Cadence & D1 Tuning)

---

### Package ID: `PKG-P1-01`
* **Title:** Kling Camera Rig Decoupling & Article #10011 Storyboard Completion
* **Problem & Evidence:**
  - Image series generation clings to the Cover Anchor camera angle due to raw image conditioning overriding generic prompt text (`NEEDS_REVISION` on Series 2 Shot A).
  - Article #10011 requires 2 additional approved inline photos to reach full editorial target.
* **Affected Files:**
  - `scripts/execute-kling-omni-series-2shot.mjs`
  - `src/lib/media/nadia-visual-storyboard.ts`
* **Dependencies:** `PKG-P0-02`.
* **Required Changes:**
  1. Integrate explicit physical camera rig terminology (`orthogonal 90° elevation profile`, `isometric 45° corner cutaway`) and dynamic negative prompts.
  2. Generate 2 preflight candidates for Article #10011 (max 16 Kling units, single request).
  3. Present candidates to Human Owner for visual review.
* **Technical Risk:** Low. Unit quota strictly bounded; zero auto-retry.
* **Acceptance Criteria:**
  - Distinctive camera angles achieved without cover angle clinging.
  - Owner visually approves or rejects candidates; Article #10011 remains `DRAFT`.
* **Regression Tests:**
  - `node scripts/test-visual-semantic-quality-gate.mjs`
  - `node scripts/verify-real-browser-preview-article10.mjs`
* **Rollback Strategy:** Discard candidates; restore Staging draft manifest.
* **Estimated Effort:** 1.5 Engineering Days.
* **Owner Approval Requirement:** **OWNER AUTHORIZATION REQUIRED** (Authorizing Kling unit spend & final visual approval).

---

### Package ID: `PKG-P1-02`
* **Title:** D1 Index Optimization & Duplicate Drop
* **Problem & Evidence:**
  - Redundant duplicate indexes exist on `slug` (`idx_articles_slug`, `idx_categories_slug`, `idx_pages_slug`).
  - Missing composite index causes temporary B-tree sorting on public feeds (`articles(status, published_at DESC, id DESC)`).
* **Affected Files:**
  - `db/migrations/0037_d1_index_optimization.sql`
* **Dependencies:** `PKG-P0-04`.
* **Required Changes:**
  1. Create migration `0037_d1_index_optimization.sql`:
     ```sql
     DROP INDEX IF EXISTS idx_articles_slug;
     DROP INDEX IF EXISTS idx_categories_slug;
     DROP INDEX IF EXISTS idx_pages_slug;
     CREATE INDEX IF NOT EXISTS idx_articles_pub_feed ON articles(status, published_at DESC, id DESC);
     CREATE INDEX IF NOT EXISTS idx_articles_created_feed ON articles(created_at DESC, id DESC);
     ```
  2. Apply migration to Staging D1 via Wrangler.
* **Technical Risk:** Very Low. Dropping duplicate indexes does not break queries because SQLite auto-unique indexes remain active.
* **Acceptance Criteria:**
  - `EXPLAIN QUERY PLAN` on public feed shows `USE TEMP B-TREE` is eliminated.
  - Zero duplicate indexes on `slug`.
* **Regression Tests:**
  - Run EXPLAIN QUERY PLAN benchmarks.
* **Rollback Strategy:** Re-create dropped indexes via SQL script.
* **Estimated Effort:** 0.5 Engineering Day.
* **Owner Approval Requirement:** Standard Engineering Signoff.

---

### Package ID: `PKG-P1-03`
* **Title:** SSR Waterfall Pruning & Static Cache
* **Problem & Evidence:**
  - Public article requests trigger 7 to 8 separate D1 queries.
  - Static `categories` and `settings` are fetched freshly on every SSR request.
  - Speculative `getPageBySlug` runs in parallel with article query.
* **Affected Files:**
  - `src/pages/[slug].astro`
  - `src/lib/db.ts`
* **Dependencies:** `PKG-P0-01`.
* **Required Changes:**
  1. Implement in-memory/KV cache with 1-hour TTL for `getAllCategories()` and `getSiteSettings()`.
  2. In `[slug].astro`, query `getPublishedArticleBySlug()` first; execute `getPageBySlug()` only if article returns null.
* **Technical Risk:** Low.
* **Acceptance Criteria:**
  - D1 queries per public article pageview reduced from 8 to 5.
  - Cache hit delivers static categories in sub-1ms.
* **Regression Tests:**
  - Run Astro build and local preview.
* **Rollback Strategy:** Revert commit.
* **Estimated Effort:** 1.0 Engineering Day.
* **Owner Approval Requirement:** Standard Engineering Signoff.

---

### Package ID: `PKG-P1-04`
* **Title:** Script Catalog Consolidation (507 to 15 Ops)
* **Problem & Evidence:**
  - 450+ legacy test scripts in `scripts/` create operational confusion and maintenance overhead.
* **Affected Files:** `scripts/`
* **Dependencies:** None.
* **Required Changes:**
  1. Create `scripts/archive/` and move historical milestone test scripts there without deleting them.
  2. Consolidate daily operational CLI commands into 15 canonical scripts under `scripts/ops/`.
* **Technical Risk:** Zero. Archiving preserves all Git history and files.
* **Acceptance Criteria:**
  - Root `scripts/` contains only active operational tools.
  - All historical scripts preserved in `scripts/archive/`.
* **Regression Tests:**
  - Verify that npm scripts run without missing file errors.
* **Rollback Strategy:** Move files back from `scripts/archive/`.
* **Estimated Effort:** 1.0 Engineering Day.
* **Owner Approval Requirement:** Standard Engineering Signoff.

---

## 4. Package Summary & Prioritized Sequence

| Package ID | Title | Priority | Risk | Effort | Requires Owner Authorization? |
|---|---|---|---|---|---|
| `PKG-P0-01` | Critical D1 Query Pruning (`getRelatedArticles`) | **P0** | Very Low | 0.5 day | No (Engineering) |
| `PKG-P0-02` | Purge Topic Hardcoding (`isRoof`, kitchen locks) | **P0** | Medium | 1.5 days | **YES (Output Review)** |
| `PKG-P0-03` | Multi-Token Semantic Archetype Classifier | **P0** | Low | 1.0 day | No (Engineering) |
| `PKG-P0-04` | Source-of-Truth & Pending Migrations | **P0** | Low | 0.5 day | **YES (D1 Migration)** |
| `PKG-P0-05` | Editorial SOP Alignment & Verdict Guard | **P0** | Low | 0.5 day | No (Editorial) |
| `PKG-P1-01` | Kling Camera Rig & #10011 Storyboard Completion | **P1** | Low | 1.5 days | **YES (Kling Units & Review)**|
| `PKG-P1-02` | D1 Index Optimization & Duplicate Drop | **P1** | Very Low | 0.5 day | No (Engineering) |
| `PKG-P1-03` | SSR Waterfall Pruning & Static Cache | **P1** | Low | 1.0 day | No (Engineering) |
| `PKG-P1-04` | Script Catalog Consolidation (507 to 15 Ops) | **P1** | Zero | 1.0 day | No (Engineering) |
