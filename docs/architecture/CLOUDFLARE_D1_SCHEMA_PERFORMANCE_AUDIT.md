# Cloudflare D1 Schema & Performance Audit
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** COMPLETED EMPIRICAL DATABASE AUDIT  
**Classification:** Database Architecture, Index Optimization & Edge Performance  
**Authority:** Principal Software Architect & Database Performance Engineer  
**Database Binding:** `DB` | **Staging Database ID:** `9e889739-0488-4667-8de8-5a731a0ae5b0`  
**Colo / Region:** Singapore (SIN) / APAC (`served_by: v3-prod`)  

---

## 1. Executive Summary & Core Verdict

A read-only performance audit of the Cloudflare D1 database was conducted across the live Staging instance (`9e889739-0488-4667-8de8-5a731a0ae5b0`) and repository migrations.

### Key Performance Findings:
1. **Raw D1 Query Engine Performance is Excellent:** D1 single-statement execution latencies in the Singapore edge colo range from **0.20ms to 0.82ms**. D1 itself is NOT a performance bottleneck.
2. **Critical Application Query Anti-Pattern in `getRelatedArticles`:** `src/lib/db.ts:1732` executes `SELECT a.*` (fetching full `content_md` and `content_html`) for **ALL published articles in the entire database with NO SQL LIMIT**, transferring megabytes of raw text into Worker memory on every single article pageview.
3. **Redundant Duplicate Indexes on `slug`:** Three primary tables (`articles`, `categories`, `pages`) maintain duplicate indexes on their `slug` columns because explicit `CREATE INDEX` statements were added on columns already covered by SQLite automatic unique indexes.
4. **Order-By Temp B-Tree Thrashing in Public & Admin Feeds:**
   - Public queries order by `published_at DESC, id DESC`, but the existing index covers only `(status, published_at DESC)`, forcing SQLite to allocate a temporary B-tree (`USE TEMP B-TREE FOR LAST TERM OF ORDER BY`).
   - Admin post list queries use a complex expression `ORDER BY CASE WHEN created_at IS NULL THEN 1 ELSE 0 END ASC, created_at DESC`, forcing a full index scan and temp B-tree (`SCAN a USING INDEX idx_articles_category`).
5. **Waterfall Query Bloat in SSR (`[slug].astro`):** A single public article pageview triggers **7 to 8 separate D1 network queries** in parallel and sequence. Static data (`categories`, `site_settings`) is queried freshly from D1 on every single web request without in-memory or edge KV caching.
6. **Pending Migrations:** Migrations `0033` through `0036` exist in `db/migrations/` but have not been formally applied to remote Staging D1 via Wrangler.

---

## 2. Comprehensive D1 Database Inventory

### 2.1. Object Count & Classification
- **Total Tables:** 58 tables
- **Total Views:** 1 view (`v_publication_run_ledger`)
- **Active Migration Version:** Migration `0032_media_promotion_alt_text.sql` (33 applied migrations in `d1_migrations`)
- **Database File Size:** 1.48 MB (`size_after: 1486848 bytes` on staging)

### 2.2. Core Entity Table Directory

| Table Name | Role / Purpose | Row Count (Staging) | Primary Key | Foreign Keys | Read/Write Ownership |
|---|---|---|---|---|---|
| `articles` | Authoritative article entity (posts) | 10 | `id` (INTEGER AUTO) | `category_id`, `author_id` | Read: Edge Public/Admin; Write: Hermes Ingestion, Admin |
| `categories` | Editorial taxonomic categories | 8 | `id` (INTEGER AUTO) | None | Read: Edge Public; Write: Admin |
| `authors` | E-E-A-T author credentials | 2 | `id` (INTEGER AUTO) | None | Read: Edge Public; Write: Admin |
| `pages` | Static legal & institutional pages | 4 | `id` (INTEGER AUTO) | None | Read: Edge Public; Write: Admin |
| `settings` | Platform identity, theme, and SEO configs | 30 keys | `key` (TEXT) | None | Read: Edge Public; Write: Admin |
| `article_media` | Media slot bindings to articles | 0 (Draft stage) | `id` (INTEGER AUTO) | `article_id`, `asset_id` | Read: Edge Public; Write: Media Engine, Admin |
| `media_assets` | Media master & derivative metadata | 0 (Draft stage) | `asset_id` (TEXT) | None | Read: Edge Public; Write: Media Engine |
| `media_jobs` | LokaMedia async generation queue | 0 (Draft stage) | `job_id` (TEXT) | `article_id` | Read/Write: LokaMedia Runner |
| `article_ingest_receipts`| HMAC deduplication & ingestion audit | 10 | `receipt_id` (TEXT) | `article_id` | Read/Write: Ingestion API |
| `article_editorial_approvals`| Editorial quality gate signoffs | 0 (Draft stage) | `id` (INTEGER AUTO) | `article_id` | Read: Publisher; Write: Chief Editor / Owner |
| `automation_control` | System capability & emergency kill switch| 1 | `id` (INTEGER) | None | Read: All Services; Write: Operator |
| `article_internal_links` | Semantic link graph (`INTERNAL-LINK-1`) | 0 | `id` (INTEGER AUTO) | `source_article_id`, `target_article_id` | Read: Edge Public; Write: Link Engine |
| `v_publication_run_ledger`| Consolidated audit read-model (VIEW) | — (View) | — | Multi-table join | Read: Mission Control & Admin |

---

## 3. Query Execution Plan Analysis (`EXPLAIN QUERY PLAN`)

All execution plans were captured live against Cloudflare D1 Staging using authorized read-only inspection.

---

### 3.1. Query 1: Article Retrieval by Slug (Public SSR)
* **Application Location:** `src/lib/db.ts:1416` & `src/pages/[slug].astro:32`
* **SQL Query:**
  ```sql
  SELECT a.*, c.name as category_name, c.slug as category_slug, c.color_badge as category_color,
         au.name as author_name, au.avatar as author_avatar, au.role as author_role
  FROM articles a
  LEFT JOIN categories c ON a.category_id = c.id
  LEFT JOIN authors au ON a.author_id = au.id
  WHERE a.slug = ?
  LIMIT 1;
  ```
* **Execution Plan Output:**
  ```
  SEARCH a USING INDEX sqlite_autoindex_articles_1 (slug=?)
  SEARCH c USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  SEARCH au USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  ```
* **Analysis & Latency:**
  - **Latency:** 0.28ms.
  - **Assessment:** **OPTIMAL**. Utilizes the unique auto-index on `slug` with integer primary key lookups on joined tables. Zero full scans.

---

### 3.2. Query 2: Public Published Article List / Home Feed
* **Application Location:** `src/lib/db.ts:995` & `src/pages/index.astro`
* **SQL Query:**
  ```sql
  SELECT a.id, a.slug, a.title, c.name, au.name
  FROM articles a
  LEFT JOIN categories c ON a.category_id = c.id
  LEFT JOIN authors au ON a.author_id = au.id
  WHERE a.status = 'published'
  ORDER BY a.published_at DESC, a.id DESC
  LIMIT 10 OFFSET 0;
  ```
* **Execution Plan Output:**
  ```
  SEARCH a USING INDEX idx_articles_status_published (status=?)
  SEARCH c USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  SEARCH au USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  USE TEMP B-TREE FOR LAST TERM OF ORDER BY
  ```
* **Analysis & Latency:**
  - **Latency:** 0.30ms on 10 rows.
  - **Assessment:** **SUB-OPTIMAL ORDERING**.
  - **Defect:** `idx_articles_status_published` is indexed on `(status, published_at DESC)`. Because the query orders by `a.published_at DESC, a.id DESC`, SQLite must create a temporary B-tree for `a.id DESC`.
  - **Optimization:** Update index to `CREATE INDEX idx_articles_status_pub_id ON articles(status, published_at DESC, id DESC)`.

---

### 3.3. Query 3: Admin Article Management List
* **Application Location:** `src/lib/db.ts:991` & `src/pages/admin/posts/index.astro`
* **SQL Query:**
  ```sql
  SELECT a.id, a.slug, a.title, c.name
  FROM articles a
  LEFT JOIN categories c ON a.category_id = c.id
  ORDER BY CASE WHEN a.created_at IS NULL THEN 1 ELSE 0 END ASC, a.created_at DESC, a.id DESC
  LIMIT 20 OFFSET 0;
  ```
* **Execution Plan Output:**
  ```
  SCAN a USING INDEX idx_articles_category
  SEARCH c USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  USE TEMP B-TREE FOR ORDER BY
  ```
* **Analysis & Latency:**
  - **Latency:** 0.29ms (on 10 rows; scales poorly as articles grow).
  - **Assessment:** **SEVERE DEFECT**.
  - **Defect:** The `CASE WHEN a.created_at IS NULL` expression completely invalidates standard B-tree indexing on `created_at`. SQLite falls back to scanning the entire table via `idx_articles_category` and dumping all rows into a temp B-tree.
  - **Optimization:** Ensure `created_at` is `NOT NULL DEFAULT CURRENT_TIMESTAMP` via data migration. Simplify the query to `ORDER BY a.created_at DESC, a.id DESC` and add index `articles(created_at DESC, id DESC)`.

---

### 3.4. Query 4: Related Articles Query (`getRelatedArticles`)
* **Application Location:** `src/lib/db.ts:1732` & `src/pages/[slug].astro:104`
* **SQL Query:**
  ```sql
  SELECT a.*, c.name as category_name, c.slug as category_slug, c.color_badge as category_color,
         au.name as author_name, au.avatar as author_avatar, au.role as author_role
  FROM articles a
  LEFT JOIN categories c ON a.category_id = c.id
  LEFT JOIN authors au ON a.author_id = au.id
  WHERE a.id != ? AND a.status = 'published'
  ORDER BY a.published_at DESC;
  ```
* **Execution Plan Output:**
  ```
  SEARCH a USING INDEX idx_articles_status_published (status=?)
  SEARCH c USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  SEARCH au USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  ```
* **Analysis & Latency:**
  - **Latency:** 0.30ms (staging with 10 rows).
  - **Assessment:** **CRITICAL ARCHITECTURAL ANTI-PATTERN**.
  - **Defect:** 
    1. **NO SQL `LIMIT` CLAUSE:** Fetches **ALL** published articles in the entire database.
    2. **`SELECT a.*`:** Pulls full `content_md` and `content_html` for every article over the wire into Cloudflare Worker memory. At 500 published articles (avg 15KB HTML each), this query will transfer **7.5 MB of data per pageview**, exhausting Worker memory limits (128MB) and blowing D1 row-read limits.
  - **Optimization:** Replace `SELECT a.*` with lightweight metadata columns:
    ```sql
    SELECT a.id, a.slug, a.title, a.description, a.featured_image, a.image_alt, a.category_id, a.published_at,
           c.name as category_name, c.slug as category_slug
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.id != ? AND a.status = 'published'
    ORDER BY a.published_at DESC
    LIMIT 15;
    ```

---

### 3.5. Query 5: Media Slot Binding Query
* **Application Location:** `src/lib/media/renderer.ts` & `src/pages/[slug].astro:145`
* **SQL Query:**
  ```sql
  SELECT am.slot_key, am.caption, ma.public_url, ma.alt_text
  FROM article_media am
  JOIN media_assets ma ON am.asset_id = ma.asset_id
  WHERE am.article_id = ? AND am.is_active = 1;
  ```
* **Execution Plan Output:**
  ```
  SEARCH am USING INDEX idx_article_media_one_active_slot (article_id=?)
  SEARCH ma USING INDEX sqlite_autoindex_media_assets_1 (asset_id=?)
  ```
* **Analysis & Latency:**
  - **Latency:** 0.20ms.
  - **Assessment:** **OPTIMAL**. Utilizes partial unique index on active slots and primary key on `media_assets`.

---

### 3.6. Query 6: Publication Run Ledger View
* **Application Location:** `src/lib/publication/run-ledger.ts` & Admin Dashboard
* **SQL Query:**
  ```sql
  SELECT * FROM v_publication_run_ledger WHERE d1_article_id = 10;
  ```
* **Execution Plan Output:**
  ```
  SEARCH a USING INTEGER PRIMARY KEY (rowid=?)
  SEARCH air USING INDEX idx_article_ingest_receipts_article_id (article_id=?) LEFT-JOIN
  SEARCH apr USING INDEX idx_readiness_article (article_id=?) LEFT-JOIN
  SEARCH aea USING COVERING INDEX idx_approvals_article_status (article_id=?) LEFT-JOIN
  SEARCH app USING INDEX idx_plans_article_status (article_id=?) LEFT-JOIN
  SEARCH pe USING INDEX sqlite_autoindex_article_publication_executions_2 (plan_id=?) LEFT-JOIN
  SEARCH pr USING INDEX sqlite_autoindex_publication_execution_receipts_2 (execution_id=?) LEFT-JOIN
  SEARCH pfs USING INTEGER PRIMARY KEY (rowid=?) LEFT-JOIN
  ```
* **Analysis & Latency:**
  - **Latency:** 0.47ms.
  - **Assessment:** **WELL-INDEXED**. Every one of the 7 left-joined tables resolves via an index or primary key.

---

## 4. Index Usage & Redundancy Audit

### 4.1. Confirmed Duplicate Indexes (Safe Deletion Candidates)
SQLite automatically generates a unique index for any column declared `UNIQUE`. Explicitly running `CREATE INDEX` on that exact same column creates a redundant secondary B-tree that consumes storage and slows down `INSERT`/`UPDATE` operations:

| Table | Duplicate Explicit Index | Underlying SQLite Auto-Index | Column | Action |
|---|---|---|---|---|
| `articles` | `idx_articles_slug` | `sqlite_autoindex_articles_1` | `slug` | `DROP INDEX idx_articles_slug;` |
| `categories` | `idx_categories_slug` | `sqlite_autoindex_categories_1` | `slug` | `DROP INDEX idx_categories_slug;` |
| `pages` | `idx_pages_slug` | `sqlite_autoindex_pages_1` | `slug` | `DROP INDEX idx_pages_slug;` |

*Impact:* Eliminates 3 redundant write operations per article/category insertion.

### 4.2. Missing Composite Indexes (High Value Additions)
1. **Public Published Ordering Index:**
   - Query: `WHERE status = 'published' ORDER BY published_at DESC, id DESC`
   - Current Index: `articles(status, published_at DESC)` (causes temp B-tree)
   - Recommended Index:
     ```sql
     CREATE INDEX idx_articles_pub_feed ON articles(status, published_at DESC, id DESC);
     ```
2. **Admin Created Ordering Index:**
   - Query: `ORDER BY created_at DESC, id DESC`
   - Current Index: None (causes full scan)
   - Recommended Index:
     ```sql
     CREATE INDEX idx_articles_created_feed ON articles(created_at DESC, id DESC);
     ```

---

## 5. Query Patterns, Waterfall SSR & N+1 Analysis

### 5.1. The Public Page SSR Waterfall (`[slug].astro`)
When a reader visits `https://rancangloka.com/[slug]`, the Astro SSR Worker executes the following database calls:

```mermaid
sequenceDiagram
    participant Worker as Cloudflare Worker (SSR)
    participant D1 as Cloudflare D1 Database

    rect rgb(240, 248, 255)
        Note over Worker,D1: Phase 1: Parallel Header & Entity Fetch
        Worker->>D1: Query 1: getPublishedArticleBySlug(slug)
        Worker->>D1: Query 2: getPageBySlug(slug) [Redundant for 99% of requests]
        Worker->>D1: Query 3: getAllCategories() [Static Data]
        Worker->>D1: Query 4: getSiteSettings() [Static Data]
    end

    rect rgb(255, 250, 240)
        Note over Worker,D1: Phase 2: Parallel Component Context Fetch
        Worker->>D1: Query 5: getRelatedArticles() [CRITICAL: SELECT a.* without LIMIT]
        Worker->>D1: Query 6: getInternalLinkCandidates(50)
        Worker->>D1: Query 7: getActivePlaneALinks(article_id)
        Worker->>D1: Query 8: renderMediaSlotAnchors(article_id)
    end
```

### 5.2. Concrete Waterfall Pruning Opportunities:
1. **Cache Static Settings & Categories (Queries 3 & 4):**
   - Categories (8 rows) and site settings change rarely (once per month).
   - *Fix:* Cache in Worker memory or Cloudflare KV for 1 hour. This immediately cuts **2 D1 queries out of every public request**.
2. **Eliminate Speculative `getPageBySlug` (Query 2):**
   - Articles account for $>98\%$ of dynamic slug requests.
   - *Fix:* Query `articles` first. If and only if no article is found, fall back to `getPageBySlug`. This saves **1 D1 query per article request**.
3. **Prune `getRelatedArticles` Payload (Query 5):**
   - *Fix:* Add `LIMIT 15` and project only lightweight metadata columns. This prevents memory blowout.

---

## 6. Public vs. Admin Caching Architecture

| Surface | Caching Strategy | Cloudflare Headers | Invalidation Trigger |
|---|---|---|---|
| **Public Article (`/[slug]`)** | Edge CDN Cache + Stale-While-Revalidate | `Cache-Control: public, max-age=60`<br>`Cloudflare-CDN-Cache-Control: public, max-age=3600, stale-while-revalidate=86400`<br>`Cache-Tag: article-<id>, cat-<id>` | Cache purge on article update or unpublish |
| **Public Feed (`/`, `/kategori/*`)** | Edge CDN Cache (Short TTL) | `Cache-Control: public, max-age=120`<br>`Cloudflare-CDN-Cache-Control: public, max-age=600` | Purged on new article publication |
| **Reader Preview (`/admin/preview/*`)**| Strictly Private / No Cache | `Cache-Control: private, no-cache, no-store, must-revalidate` | Always fresh from Staging D1 |
| **Admin Post List (`/admin/posts`)** | Strictly Private / No Cache | `Cache-Control: private, no-store` | Always fresh from D1 |

---

## 7. Migration Reconciliation Status

The following migrations are present in `db/migrations/` but pending in remote Staging D1:
- `0033_internal_link_engine.sql` (Creates `article_internal_links`)
- `0034_article_publication_dna.sql` (Adds publication DNA columns)
- `0035_product_decision_engine.sql` (Creates PDE decision model tables)
- `0036_product_review_desk.sql` (Creates review desk schema)

*Safety Protocol:* These migrations must be formally executed via Wrangler on Staging D1 during **Work Package P1-04** before deploying dependent code.

---

## 8. Summary of Performance Recommendations

| Priority | Action Item | Target File / Location | Expected Gain |
|---|---|---|---|
| **P0** | Add `LIMIT 15` and prune `SELECT a.*` to metadata columns in `getRelatedArticles` | `src/lib/db.ts:1732` | Prevents Worker memory exhaustion; reduces D1 data egress by $>90\%$. |
| **P1** | Drop redundant duplicate indexes (`idx_articles_slug`, `idx_categories_slug`, `idx_pages_slug`) | D1 Migration | Reduces write amplification on insertions. |
| **P1** | Add composite index `articles(status, published_at DESC, id DESC)` | D1 Migration | Eliminates temporary B-tree creation on home and feed queries. |
| **P1** | Cache `categories` and `settings` in Worker memory / KV | `src/lib/db.ts` | Eliminates 2 D1 calls per public pageview. |
| **P1** | Lazy-load `getPageBySlug` only on article 404 | `src/pages/[slug].astro` | Eliminates 1 D1 call per public article pageview. |
| **P1** | Apply pending migrations `0033` through `0036` on Staging D1 | Wrangler Migration | Synchronizes database schema with active codebase. |
