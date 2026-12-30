# Owner Decision Register
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** ACTIVE GOVERNANCE REGISTER  
**Classification:** Strategic Decisions & Owner Authorization Gates  
**Authority:** Master Editorial Board & Engineering Governance  
**Baseline Git:** `657f2c6` | **Target Branch:** `feat/jev-lokamedia-integration`  

---

## 1. Overview & Decision Framework

In accordance with core security invariants (`SEC-01`, `SEC-04`), no architectural refactoring that impacts database schemas, paid API spend, publication authority, or editorial standards may commence without formal Human Owner authorization.

This register documents the **7 Key Architectural Decisions** submitted to the Owner for review and approval.

---

## 2. Key Decisions Requiring Owner Sign-Off

---

### Decision ID: `DEC-01`
* **Title:** Authorization of Phase P0 Hardcode Purge (`isRoof`, `isKitchenVentilation`, `house-identity.ts`)
* **Context & Problem:**
  - The editorial engine currently contains hardcoded topic checks (`isRoof`, `isKitchenVentilation`, fixed kitchen fields in `CoverObservedSceneLock`).
  - This prevents Hermes from producing non-kitchen, non-roof articles using the same unified pipeline.
* **Options Considered:**
  1. *Option A (Recommended):* Purge hardcoded checks and generalize `CoverObservedSceneLock` into a flexible `observedAttributes` dictionary driven by Archetype Visual Strategies (`PKG-P0-02`).
  2. *Option B:* Keep hardcoded checks and continue adding additive `else if` branches for new topics.
* **Trade-offs:**
  - Option A requires careful regression testing against Article #10011 and #9993 prompts to ensure no degradation in prompt quality, but permanently unlocks clean multi-topic generation.
  - Option B creates mounting technical debt and eventual maintenance gridlock.
* **Recommended Action:** Authorize Option A (`PKG-P0-02`).
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-02`
* **Title:** Application of Pending Migrations `0033` through `0036` on Cloudflare D1 Staging
* **Context & Problem:**
  - Migrations `0033_internal_link_engine.sql` through `0036_product_review_desk.sql` exist in the repository but have not been formally executed against remote Staging D1 via Wrangler.
  - Active codebase modules (`internal-link`, `product-decision`, `product-review`) depend on these tables.
* **Options Considered:**
  1. *Option A (Recommended):* Execute `npx wrangler d1 migrations apply DB --env staging --remote` to synchronize Staging D1 (`PKG-P0-04`).
  2. *Option B:* Revert migrations `0033` through `0036` and decouple the dependent TypeScript modules.
* **Trade-offs:**
  - Option A aligns database state with codebase contracts; migrations are strictly additive and carry zero data destruction risk.
  - Option B discards completed architectural features.
* **Recommended Action:** Authorize Option A (`PKG-P0-04`).
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-03`
* **Title:** Kling AI Multi-Shot Series 2 Completion for Article #10011 (Max 16 Units)
* **Problem & Context:**
  - Article #10011 currently has 2 approved visual assets (Cover Anchor + Inline Shot 2).
  - Editorial Photo-First policy targets 1 Cover + 3 Inline photos for a 1,200-word article.
  - Candidate Shot A was rejected for cover angle clinging; Shot B was held for angle review.
  - A revised execution using physical camera rig terminology (`isometric 45° corner`, `orthogonal 90° elevation`) is prepared.
* **Options Considered:**
  1. *Option A (Recommended):* Authorize a single, non-retrying paid execution of Kling Omni Series (max 16 units) to generate 2 fresh candidates with explicit camera rig framing (`PKG-P1-01`).
  2. *Option B:* Retain Article #10011 with only 1 inline photo and proceed to editorial sign-off without completing the remaining 2 slots.
* **Trade-offs:**
  - Option A consumes 16 Kling units (~$0.45 list price / ~$0.05 prepaid balance; 912 units remaining post-run), achieving complete editorial visual excellence.
  - Option B saves 16 units but leaves the article visually incomplete relative to the 1+3 standard.
* **Recommended Action:** Authorize Option A (`PKG-P1-01`).
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-04`
* **Title:** Critical D1 Query Optimization in `getRelatedArticles` (`SELECT a.*` Pruning)
* **Problem & Context:**
  - `src/lib/db.ts:1732` executes an unconstrained `SELECT a.*` without `LIMIT`, pulling full Markdown and HTML for all published articles into Worker memory on every single article request.
* **Options Considered:**
  1. *Option A (Recommended):* Prune projection to lightweight metadata and add `LIMIT 15` in SQL (`PKG-P0-01`).
  2. *Option B:* Leave as-is until memory errors occur in production.
* **Trade-offs:**
  - Option A reduces Worker memory footprint by $>90\%$ and prevents catastrophic memory crashes as article corpus grows. Zero functional downside.
* **Recommended Action:** Authorize immediate implementation of Option A (`PKG-P0-01`).
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-05`
* **Title:** Script Catalog Consolidation (Archiving 450+ Milestone Scripts)
* **Problem & Context:**
  - `scripts/` contains 507 scripts, creating operational clutter. 480+ are one-off historical tests.
* **Options Considered:**
  1. *Option A (Recommended):* Move legacy test scripts into `scripts/archive/` (zero deletions) and establish 15 canonical operational CLI scripts under `scripts/ops/` (`PKG-P1-04`).
  2. *Option B:* Hard-delete legacy scripts from Git.
  3. *Option C:* Leave all 507 scripts in the root `scripts/` directory.
* **Trade-offs:**
  - Option A preserves 100% audit provenance and file history while delivering clean daily operations.
* **Recommended Action:** Authorize Option A (`PKG-P1-04`).
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-06`
* **Title:** Deferral of Distributed Message Queues (Cloudflare Queues / Redis)
* **Problem & Context:**
  - Early architectural discussions considered migrating Hermes background jobs to Cloudflare Queues or distributed workers.
* **Options Considered:**
  1. *Option A (Recommended):* Formally defer distributed message queues. Maintain sequential asynchronous execution in local Node.js / SQLite ($0 infra cost, zero race conditions) for current 3–5 articles/day targets.
  2. *Option B:* Provision Cloudflare Queues and refactor worker architecture immediately.
* **Trade-offs:**
  - Option A saves engineering time and Cloudflare subscription costs while fully satisfying 3–5 articles/day requirements.
* **Recommended Action:** Formally adopt Option A.
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-07`
* **Title:** Retention of TypeSafe Jev in Shadow Mode Indefinitely
* **Problem & Context:**
  - TypeSafe Jev 1.13 operates via OpenRouter Decisions API (`JEV_MODE=shadow`).
* **Options Considered:**
  1. *Option A (Recommended):* Maintain shadow mode indefinitely. Log decision telemetry for longitudinal study; keep publication authority at $0\%$.
  2. *Option B:* Activate Jev in active gating mode (`JEV_MODE=active`).
* **Trade-offs:**
  - Option A preserves 100% deterministic safety and prevents any unexpected automated blocking or publishing.
* **Recommended Action:** Formally adopt Option A.
* **Owner Sign-off Status:** **PENDING**

---

### Decision ID: `DEC-08`
* **Title:** Google SEO Knowledge Consolidation and Staff Alignment
* **Problem & Context:**
  - Historical SEO interpretations introduced unverified rules (mandatory 40-65 chars, 120-160 chars, rigid paragraph word counts, mandatory word counts, artificial E-E-A-T scores).
  - Google discontinued FAQ rich results on May 7, 2026 (docs removed June 15, 2026).
  - High-level journalistic knowledge (5W+1H) was disconnected from runtime prompts or risked becoming a rigid 6-heading template.
* **Owner Executive Direction:**
  - Official Google documentation is the authoritative source for SEO requirements, policies, and guidance.
  - Purge unsupported SEO enforcement across codebase and prompts.
  - Separate explicit Owner editorial preferences (first & last sentence keyword placement) from Google ranking requirements.
  - Restore 5W+1H as journalistic research completeness knowledge for Irwan and explanation depth for Joko.
* **Status:** **APPROVED & IMPLEMENTED BY OWNER DIRECTIVE (2026-11-25)**

---

### Decision ID: `DEC-09`
* **Title:** Strict Editorial Role Boundaries & Anti-Impersonation Governance
* **Problem & Context:**
  - Gravy (Antigravity AI Assistant) is an engineering, orchestration, and troubleshooting agent, NOT an article author.
  - In Article #10019 refinement, prose narrative was hardcoded directly into a script (`scripts/refine-art10019-full-l4.mjs`) instead of being authored by Joko through the Hermes runtime and configured LLM (`gpt-6-luna`), and evaluation was run deterministically rather than receiving genuine semantic feedback from Nadia.
  - This violated core role boundaries and obscured Joko's actual capabilities and learning loop.
* **Owner Executive Direction:**
  1. Gravy is strictly prohibited from authoring or rewriting RancangLoka article content.
  2. Joko is the sole designated article author. Joko must write and revise articles through the actual Hermes runtime and configured LLM (`gpt-6-luna`).
  3. Absolute prohibitions enforced:
     - Gravy writing articles on behalf of Joko.
     - Hardcoding article prose into scripts.
     - Substituting Gravy output for Joko output.
     - Simulating Joko's writing execution.
     - Fabricating Nadia semantic evaluation scores.
     - Fabricating staff execution receipts.
     - Bypassing the actual Hermes editorial pipeline.
  4. Nadia must provide genuine semantic feedback; Joko must perform the resulting revisions.
  5. Preserve editorial feedback and lessons learned in the existing knowledge and memory system (Primary & Second Brain) so Joko's future performance can improve.
  6. If Joko cannot execute, STOP AND REPORT. Do not substitute another author.
  7. Invalidation: The Gravy-authored Article #10019 text is invalidated as a Joko performance benchmark; its historical snapshot is preserved as an experimental artifact.
  8. Assembly deduplication: Correct the duplicated conclusion at the assembly level without rewriting editorial prose.
  9. Paid API calls strictly require explicit Owner budget approval.
* **Status:** **APPROVED & IMPLEMENTED PERMANENTLY BY OWNER DIRECTIVE (2026-11-25)**

---

### Decision ID: `DEC-10`
* **Title:** Final Editorial Consolidation & Article #10019 Benchmark Lock
* **Problem & Context:**
  - The evolution of Article #10019 produced substantial architectural, editorial, and quality improvements across SEO, role contracts, MAA-V1 assembly, and media rendering.
  - Owner confirmed that the latest revision of Article #10019 is lighter, more natural, and more comfortable to read.
  - These improvements must be consolidated into the permanent production pipeline, contracts, knowledge, and memory rather than treated as one-off temporary fixes.
* **Owner Executive Direction:**
  1. **Dual Complementary Benchmarks:**
     - Preserve Golden Article #9993 (*Dinding Rembes dan Cat Menggelembung* - Troubleshooting / Problem Solving).
     - Preserve Supplementary Benchmark Article #10019 (*Plafon Gipsum vs GRC: Mana yang Lebih Bagus?* - Material Comparison & Decision Guide, L4 Santai Berisi, "Berisi seperti ahli, ngobrol seperti teman").
  2. **Owner Reading Feedback Primacy:**
     - The latest revision with Nadia score 72/100 was confirmed by Owner as lighter and more comfortable to read than the previous 78/100 revision.
     - Evaluator model scores are strictly advisory; internal evaluator scores must NEVER override actual Owner reading feedback.
     - Do NOT turn this benchmark into a rigid article template or add mechanical writing rules.
  3. **Permanent MAA-V1 Media Placement Invariant:**
     - MAA-V1 is the canonical single source of truth for editorial image placement.
     - Raw Markdown image placeholders (`![...](slot_...)`) from model outputs must be deterministically stripped by the assembler so they never become broken images in the browser.
     - Original model outputs are preserved immutably, and sanitized assemblies are stored separately.
     - Verified: Exactly 1 cover hero + 4 inline figures, zero broken images, zero unresolved placeholders, zero duplicate images, responsive desktop/mobile.
  4. **Production Readiness:**
     - All verified knowledge, lessons learned, and contracts are consolidated for future article authoring.
     - Invariants enforced: `AUTO_PUBLISH = OFF`, `manual_hold = 1`, `JEV_MODE = shadow`.
* **Status:** **APPROVED & IMPLEMENTED PERMANENTLY BY OWNER DIRECTIVE (2026-11-25)**

---

## 3. Summary of Decisions Awaiting Sign-off

| Decision ID | Decision Title | Recommended Choice | Risk Level | Urgency |
|---|---|---|---|---|
| `DEC-01` | Phase P0 Hardcode Purge (`isRoof`, kitchen locks) | **Option A (Authorize Purge)** | Medium | **HIGH (Blocks Generalization)** |
| `DEC-02` | Apply Pending Migrations `0033..0036` on Staging D1 | **Option A (Apply Migrations)** | Low | **HIGH (Blocks PDE & Link Engine)**|
| `DEC-03` | Kling Omni Series 2 Authorization for #10011 (16u)| **Option A (Authorize 16u)** | Low | **MEDIUM (Visual Quality)** |
| `DEC-04` | Critical D1 Query Pruning (`getRelatedArticles`) | **Option A (Implement P0-01)** | Very Low | **CRITICAL (Memory Safety)** |
| `DEC-05` | Script Catalog Consolidation (Archive 450+ scripts) | **Option A (Archive to scripts/archive/)**| Zero | **MEDIUM (Operational Clarity)**|
| `DEC-06` | Deferral of Distributed Message Queues | **Option A (Maintain Local Queue)**| Zero | **LOW (Cost / Architecture)** |
| `DEC-07` | Maintain TypeSafe Jev in Shadow Mode | **Option A (Shadow Mode Only)**| Zero | **HIGH (Safety Invariant)** |
| `DEC-08` | Google SEO Knowledge Consolidation & Staff Alignment | **APPROVED BY OWNER** | Zero | **COMPLETED (Canonical Alignment)** |
| `DEC-09` | Strict Editorial Role Boundaries & Anti-Impersonation | **APPROVED BY OWNER** | Zero | **COMPLETED (Role Invariant Enforced)** |
| `DEC-10` | Final Editorial Consolidation & #10019 Benchmark Lock | **APPROVED BY OWNER** | Zero | **COMPLETED (Dual Benchmark Locked)** |
| `DEC-11` | OLCI Consolidation, 10 Staff Roles & Native 1K Cost Optimization | **APPROVED BY OWNER** | Zero | **COMPLETED** |
| `DEC-12` | Final Quality Closure, Multimodal Vision, Asset Versioning & Batch 01 Closeout | **APPROVED BY OWNER** | Zero | **COMPLETED** |
| `DEC-13` | Production Activation & Live Publication for Articles #10030, #10031, #10032, #10033 | **APPROVED & FULLY PUBLISHED BY OWNER (21 Live Articles)** | Zero | **COMPLETED (LIVE IN PRODUCTION)** |
| `DEC-14` | Maya Content Strategy, Audited EPIS Calibration & Article #10034 Real Production Activation | **APPROVED & EXECUTED TO STAGING D1** | Zero | **COMPLETED (STAGING READY FOR OWNER REVIEW)** |

---

### Decision ID: `DEC-14`
* **Title:** Maya Content Strategy, Audited EPIS Calibration & Article #10034 Real Production Activation
* **Status:** **APPROVED & EXECUTED TO STAGING D1 (2026-11-26)**
* **Context & Enforcement:**
  1. **Integrasi Staf Maya & Content Strategy Center:**
     - Maya resmi beroperasi sebagai `Head of Content Strategy, Planning & Audience Intelligence` dengan workstation di Virtual Office (`editorial_strategy_desk`), atribusi aktivitas, dan 7 kapabilitas terdaftar.
     - Dashboard Content Strategy Center (`/admin/content-strategy`) aktif mengawasi 8 kategori kanonikal dan 18 subkategori hunian dengan deteksi ketimpangan intra-kategori.
  2. **Kalibrasi Kanonis Audited EPIS Engine:**
     - Skor EPIS Day 5-A terkalibrasi tunggal pada angka **56.50** ($S_{search} = 85, S_{starve} = 10, S_{depth} = 85, S_{urgency} = 45$).
     - Moratorium kategori dikonfirmasi sebagai rem pendingin dinamis (*dynamic cooling brake*) yang melonggar secara otomatis saat kategori lain bertambah.
     - Label data provisional (`PROVISIONAL_HYPOTHESIS_V1`) dipertahankan secara transparan.
  3. **Aktivasi Produksi Nyata Artikel #10034 (Day 4-A Eksterior & Lanskap):**
     - Naskah orisinal ditulis Joko via SumoPod GPT-6 Luna (`gpt-6-luna`), 1.259 kata, L4 Santai Berisi.
     - Evaluasi semantik redaksional oleh Nadia via SumoPod GPT-6 Luna (skor 78/100).
     - Factual QA oleh Rina mematuhi *Monetary Silence* dan standar teknis SNI 03-2453-2002, ASTM D4632/D4751, dan SNI 03-2834-2000.
     - Produksi visual 4 slot (1 cover hero + 3 inlines) oleh Budi via Kling Image 3.0 Native 1K + varian WebP responsif (1200w, 800w, 400w) diunggah ke Staging R2.
     - Perakitan modular MAA-V1 tersinkronisasi ke Staging Cloudflare D1 (`id: 10034, status: 'draft', manual_hold: 1`).
     - Reader Preview diaudit via Headless Chrome CDP pada resolusi desktop dan mobile (100% OK, 0 broken images, 0 layout shift).
  4. **Buku Kas Finansial:**
     - Realisasi produksi Artikel #10034: $0.1039 USD ($0.0479 LLM + $0.0560 Kling 1K) vs pagu $0.1800 USD (surplus +$0.0761 USD).
     - Akumulasi biaya Batch 01: $0.9646 USD dari pagu $1.9800 USD.
     - Sisa anggaran produksi Batch 01: **$1.0154 USD**.
  5. **Invarian Keselamatan:**
     - `AUTO_PUBLISH = OFF`, `publishingAuthority = 0`, `writingAuthority = 0`, `JEV_MODE = shadow`.
     - 21 Artikel Live di Production D1 (IDs 4..28) & R2 tetap utuh dan terlindungi.

---

### Decision ID: `DEC-13`
* **Title:** Production Activation & Live Publication for Articles #10030, #10031, #10032, #10033 (21 Live Articles Milestone)
* **Status:** **APPROVED & FULLY EXECUTED TO PRODUCTION (2026-11-25)**
* **Context & Enforcement:**
  1. **Mandat Owner (Reopen Milestone & Production Activation):**
     - Owner mengesahkan bahwa penerimaan editorial tidak sama dengan penyelesaian produksi; diperlukan eksekusi publikasi riil ke lingkungan produksi live.
     - Mengotorisasi promosi penuh 4 artikel yang telah diterima:
       * Artikel #10030 (Smart Lock) -> Production ID: 25 (`published_at = '2026-11-25 15:30:00'`)
       * Artikel #10031 (Layering Pencahayaan) -> Production ID: 26 (`published_at = '2026-11-25 17:00:00'`)
       * Artikel #10032 (Color Drenching) -> Production ID: 27 (`published_at = '2026-11-25 18:30:00'`)
       * Artikel #10033 (Sofa Ruang Keluarga) -> Production ID: 28 (`published_at = '2026-11-25 20:00:00'`)
  2. **Promosi Media R2 & Integritas Aset:**
     - Seluruh 66 berkas derivatif terversi diunggah ke Production R2 (`rancangloka-media`).
     - Seluruh 18 endpoint media utama diverifikasi berstatus HTTP 200 OK.
     - Artikel #10030 terkonfirmasi terbit menggunakan Cover Hero v3 (`art10030_cover_hero_v3_1200w.webp`).
  3. **Verifikasi Browser Nyata (Real Chrome CDP Verification):**
     - 4/4 URL produksi live (`https://rancangloka.com/[slug]`) berstatus HTTP 200 OK.
     - 0 broken images, 0 layout overflow, single semantic H1 pada mode Desktop (1280x800) dan Mobile (390x844).
     - Seluruh screenshot disimpan di artifacts.
  4. **Rekonsiliasi Inventaris & Peta Situs (Sitemap):**
     - Total artikel berstatus `published` di Production D1 terbukti **tepat 21 artikel** (17 artikel lama + 4 artikel baru).
     - Seluruh 4 slug artikel terverifikasi masuk ke `https://rancangloka.com/sitemap-posts-1.xml` (HTTP 200 OK).
  5. **Buku Kas Produksi Batch 01 Terjaga:**
     - Nol pengeluaran biaya API tambahan untuk promosi dan verifikasi.
     - Sisa pagu anggaran produksi konten Batch 01 tetap utuh sebesar **$1.1193 USD** untuk 5 artikel backlog berikutnya.

---

---

### Decision ID: `DEC-12`
* **Title:** Final Quality Closure, Multimodal Vision, Asset Versioning & Batch 01 Closeout
* **Status:** **APPROVED & CLOSED BY OWNER (2026-11-25)**
* **Context & Decisions Enforced:**
  1. **Final Editorial Acceptance:**
     - Articles #10030 (Smart Lock), #10031 (Layering Pencahayaan), #10032 (Color Drenching), and #10033 (Sofa Ruang Keluarga) officially ACCEPTED by Owner.
     - All accepted manuscripts, closing sections, inline visuals, and snapshots are preserved byte-for-byte.
  2. **Budi Closed-Loop Visual Improvement:**
     - Budi Vision activated via `gemini/gemini-3.5-flash-lite` for authentic multimodal pixel evaluation.
     - Budi independently resolved Case 01 Cover Hero (#10030) using GPT-6 Luna, formulating an unambiguous single-closed-door architectural prompt for Kling Native 1K.
     - Replacement Cover v3 verified and approved (Budi Vision: PASS, scores 95/100, zero duplicated door leaf illusion).
  3. **Permanent Operational Capabilities Preserved:**
     - Gemini Multimodal Vision.
     - Kling Image 3.0 Native 1K Default.
     - Permanent Media Asset Versioning (`versioned-asset.ts`).
     - Natural Editorial Closing Preference (contextual tagline heading, exactly 2 substantive paragraphs, focus keyword in final sentence).
  4. **Financial Reconciliation:**
     - Batch 01 Authorized Budget: **$1.9800 USD**.
     - Reported Regular Content Production Spend (6 articles): **$0.8607 USD**.
     - Remaining Production Budget: **$1.1193 USD** (reserved for remaining 5 articles in Batch 01).
     - Remediation & OLCI Learning Ledger (Strictly Decoupled): Total **$0.1518 USD effective prepaid** ($0.2106 USD list), inclusive of initial $0.0280 USD visual remediation, Cover v2 & v3 iterations, vision evaluations, Joko revisions, and failed calls.
  5. **Operational Stop Conditions & Next Milestone:**
     - Zero additional paid calls, zero rewrites, zero deployments without authorization.
     - `AUTO_PUBLISH = OFF`, `JEV_MODE = shadow`, `manual_hold = 1` preserved across all staging articles.
     - Clean handoff prepared for **Maya** (Head of Content Strategy, Planning & Audience Intelligence).

---

### Decision ID: `DEC-13`
* **Title:** Maya Agent Strategic Integration — Content Strategy, Planning & Audience Intelligence (MAYA-AGENT-INTEGRATION-V1)
* **Status:** **APPROVED & FULLY IMPLEMENTED (2026-11-25)**
* **Context & Master Implementation:**
  1. **Official Staff Establishment:**
     - Maya appointed as official executive AI staff: `Head of Content Strategy, Planning & Audience Intelligence`.
     - Authoritative machine IDs: `maya` (primary), aliased to `content_strategy_primary` and `content_strategy_lead`.
     - Department: `content_strategy` (Content Strategy & Planning), supervised directly by `JEV`.
  2. **Core Strategic Capabilities:**
     - 7 canonical capabilities registered in capability registry: `CONTENT_STRATEGY_PLANNING`, `CATEGORY_BALANCE_MANAGEMENT`, `AUDIENCE_INTENT_INTELLIGENCE`, `PRODUCTION_BACKLOG_PRIORITIZATION`, `TOPIC_CANNIBALIZATION_PREVENTION`, `EDITORIAL_PORTFOLIO_ANALYTICS`, `CATEGORY_INCUBATION_STRATEGY`.
  3. **EPIS Engine V1 (Editorial Prioritization & Impact Scoring):**
     - Mathematical scoring: $EPIS = 0.35 \times S_{search} + 0.30 \times S_{starve} + 0.20 \times S_{depth} + 0.15 \times S_{urgency}$.
     - 8 Canonical Categories Policy enforced with strict starvation thresholds (<5% corpus = STARVED) and dominance limits (>30% corpus = DOMINANT).
     - Day 4-A *Patio Kerikil* (Category 7: Eksterior & Lanskap) scored 94.25/100 and prioritized as #1 in production backlog.
  4. **Virtual Office & Administrative UI:**
     - Pixel Office (`/admin/mission-control/office`): Maya workstation established in Editorial Room (`editorial_strategy_desk`) with dual monitors (`STRAT ☵`), pixel avatar, nameplate, deterministic movement routing (`lounge_seat_8`), and interactive inspector modal linking directly to Content Strategy Center.
     - Content Strategy Center (`/admin/content-strategy`): Full management dashboard displaying Unified Inventory, 8-Category Balance Matrix with live status badges, EPIS Priority Queue, Audience Intent Radar, and Strategic Decisions Log.
     - CMS Navigation (`AdminLayout.astro`): Added sidebar menu and breadcrumbs under KONTEN.
  5. **Knowledge & Memory Architecture:**
     - Primary Brain authored: `docs/shared-memory/06-staff-memory/maya-content-strategy/PRIMARY_BRAIN_MAYA_CONTENT_STRATEGY_V1.md`.
     - Second Brain experience records authored: `EXP-MAYA-20261125-01-CATEGORY-BALANCE-AUDIT.md` and `EXP-MAYA-20261125-02-DAY4-STRATEGIC-PRIORITIZATION.md`.
  6. **Strict Production & Governance Invariants:**
     - `DEC-09 Strict Boundary`: Maya does NOT write article prose; Joko remains the sole author. Irwan remains the sole literature researcher.
     - `Zero Publication Authority`: Maya has `publishingAuthority = 0`. All publication remains human-gated (`AUTO_PUBLISH = OFF`).
     - `Social Department Preservation`: Social room (Zone S) remains strictly unstaffed and unavailable in MC-2 baseline.
     - `Zero Paid Spend`: 100% implementation completed with $0.00 additional API expenditure.
  7. **Real Chrome CDP Verification:**
     - Desktop (1440x900) and Mobile (375x812) verified 100% pass via Headless Chrome with zero browser console errors. Screenshots captured in artifacts.

* **Title:** OLCI Consolidation, 10 Professional Staff Identities & Visual Production Cost Optimization (Native 1K Default)
* **Status:** **APPROVED BY OWNER (2026-11-25)**
* **Context & Problem:**
  - Owner mengesahkan arah awal implementasi Organizational Learning & Continuous Improvement (OLCI) dan mengotorisasi konsolidasi inkremental bersama optimalisasi biaya produksi visual.
  - Diperlukan integrasi penuh seluruh 10 peran staf (termasuk Maya untuk strategi konten), kejelasan akuntansi buku kas Batch 01 (memisahkan biaya produksi artikel dari biaya belajar), pengaktifan default Kling Image 3.0 Native 1K, dan rekonsiliasi antrean topik Day 3 sesuai kalender editorial resmi.
* **Keputusan yang Ditetapkan:**
  1. **Invarian Tata Kelola Dipertahankan:**
     - DEC-08 (Otoritas Google Search Central untuk SEO).
     - DEC-09 (Larangan peniruan staf oleh Gravy; 100% eksekusi AI nyata via SumoPod GPT-6 Luna).
     - DEC-10 (Benchmark ganda #9993 dan #10019, kedaulatan evaluasi keterbacaan Owner).
     - `AUTO_PUBLISH = OFF`, `manual_hold = 1`, `JEV_MODE = shadow`, `publishingAuthority = 0`.
  2. **Optimalisasi Biaya Visual (Kling Image 3.0 Native 1K Default):**
     - Native 1K (4 unit Kling = $0.0140 list / $0.0098 prepaid) menjadi resolusi default baru di `src/lib/media/kling-image-adapter.ts`.
     - Jumlah visual adaptif ditentukan oleh Budi sesuai kebutuhan narasi (tidak kaku 5 gambar). Native 2K dipertahankan sebagai opsi berjustifikasi.
     - Penghematan visual mencapai ~60% per artikel; biaya total produksi turun ke ~$0.0780–$0.0950 USD (jauh di bawah batas pagu $0.1800 USD).
  3. **Integrasi 10 Peran Staf Lengkap:**
     - Maya (`content_strategy_primary` / `social_distribution_operator`) resmi diintegrasikan ke dalam OLCI dengan ruang memori `docs/shared-memory/06-staff-memory/maya-content-strategy/`.
     - 10 Peran: Maya, SEON, Irwan, Joko, Nadia, Rina, Budi, Sari, Dimas, JEV/Jefry.
  4. **Rekonsiliasi Buku Kas Batch 01:**
     - Pengeluaran Day 1 sebesar $0.3289 mencakup Artikel #10028 ($0.1646) dan #10029 ($0.1643), bukan #10019 dan #10020.
     - Pengeluaran Day 2 sebesar $0.3256 mencakup Artikel #10030 ($0.1635) dan #10031 ($0.1621).
     - Total produksi 4 artikel: $0.6545 USD (Surplus: +$0.0655 USD). Sisa pagu produksi: $1.3255 USD (tersisa 7 artikel).
     - Biaya pembelajaran OLCI Kasus 01 ($0.034889 USD) dicatat terpisah pada Ledger Pembelajaran, tidak memotong plafon produksi per-artikel.
  5. **Rekonsiliasi Antrean Topik Day 3 (EDITORIAL_CALENDAR_V3_PILOT.md):**
     - Usulan ad-hoc ("Pintu Kamar Mandi" & "Stop Kontak Dapur") dibatalkan.
     - Antrean resmi Day 3:
       * Day 3-A: Topik 9 — *Tren Color Drenching: Cara Mengecat Dinding, Plafon, dan Kusen dengan Satu Warna Bernuansa Hangat* (`panduan-teknik-mengecat-color-drenching-ruang-tamu`).
       * Day 3-B: Topik 10 — *Panduan Memilih Sofa Ruang Keluarga yang Tahan Bertahun-tahun: Rangka Kayu Solid vs Busa Densitas Tinggi* (`tips-memilih-sofa-ruang-keluarga-tahan-lama-dan-nyaman`).
  6. **Penegakan Integritas Provider LLM:**
     - Fallback reasoning di `src/lib/editorial/editorial-llm-provider.ts` dihapus; fail-stop behavior murni ditegakkan.
  7. **Status Artikel #10030 & Proposal PROP-2026-11-001:**
     - Artikel #10030 tetap **HOLD (`manual_hold = 1`)** di Staging D1; nol generasi berbayar tanpa otorisasi anggaran remedi.
     - PROP-2026-11-001 diterima sebagai perbaikan profesional eksperimental, belum dibakukan sebagai kebijakan permanen di `object-first-visual-policy.ts`.

---

### DEC-13: Maya Content Strategy & Planning Integration & EPIS Operational Validation (2026-11-25)

* **Title:** Pembentukan Maya (Head of Content Strategy & Planning), Audited EPIS Engine, Multi-Level Content Balance & Virtual Office Integration
* **Status:** **APPROVED & FULLY VALIDATED (2026-11-25)**
* **Context & Problem:**
  - Owner menyetujui pembentukan peran staf ke-11 bernama **Maya** (`maya`, `content_strategy_primary`) sebagai pengarah strategi konten, perencana portofolio editorial, pemeriksa multi-level keseimbangan subkategori, dan orkestrator antrean backlog.
  - Diperlukan koreksi matematis atas rumus EPIS (reconciled theoretical ceiling for BALANCED), klasifikasi ambang batas kategori ketat ($<5.0\%$ STARVED), deteksi ketimpangan intra-kategori (misal dominasi Kitchen 50% di Interior), integritas data audiens (model persona hipotesis awal V1), dan pembuktian operasional aktual melalui runtime Hermes.
* **Keputusan yang Ditetapkan:**
  1. **Invarian Tata Kelola Dipertahankan:**
     - DEC-08 (Otoritas SEO Google), DEC-09 (Joko penulis tunggal; Gravy dilarang menulis prosa), DEC-10 (Benchmark ganda), DEC-11 (Promosi dan publikasi kanonikal).
     - `AUTO_PUBLISH = OFF`, `publishingAuthority = 0`, `writingAuthority = 0` bagi Maya.
     - 21 artikel terbit di Production D1 (IDs 4..28) & R2 tetap abadi dan terlindungi.
  2. **Multi-Level Content Balance & Intra-Category Supervision:**
     - Maya mengawasi 8 kategori kanonikal dan 18 subkategori hunian, topic cluster, search intent, dan content archetype.
     - Terdeteksi ketimpangan intra-kategori kritis: Subkategori Kitchen menyerap 4 dari 8 artikel (50.0%) di Kategori Interior, sementara Bedroom dan Bathroom memiliki 0 artikel (0.0%). Maya memberlakukan moratorium sementara pada penambahan topik Dapur di Kategori 1.
  3. **Audited EPIS Mathematical Engine:**
     - Formula terverifikasi: $\text{EPIS} = 0.35 \times S_{\text{search}} + 0.30 \times S_{\text{starve}} + 0.20 \times S_{\text{depth}} + 0.15 \times S_{\text{urgency}}$.
     - Rekonsiliasi matematis membuktikan batas atas teoritis kategori BALANCED ($S_{starve} = 40$) adalah $82.00$. Day 4-B terhitung di $70.25$, Day 5-A ditekan oleh rem dominasi ke $55.75$, dan Day 4-A (*Patio Kerikil*) sah menduduki peringkat #1 dengan skor $94.00$.
  4. **Ambang Batas Kategori Ketat (CategoryThresholdConfig):**
     - Ambang batas $<5.0\%$ diklasifikasikan secara konsisten sebagai `STARVED`. Kategori Smart Home (1 artikel = 4.8%) dan Kenyamanan Rumah (1 artikel = 4.8%) diklasifikasikan sebagai `STARVED`.
  5. **Integritas Data Audiens (Zero Synthetic Metrics):**
     - Segmentasi pembaca dilabeli jujur sebagai `PROVISIONAL_HYPOTHESIS_V1`.
     - Matriks data provenance dipublikasikan secara transparan (D1 dan SEON `ACTIVE`, GSC dan GA4 `PENDING_INTEGRATION`, Trends `PROVISIONAL_ESTIMATE`).
  6. **Category Discovery Proof & OLCI Innovation Proposal:**
     - Maya mendaftarkan proposal inovasi kategori baru `INNOV-MAYA-20261125-01-INDOOR-AIR-QUALITY` ("Kesehatan Rumah & Kualitas Udara Dalam Ruang") dengan portofolio awal 4 artikel tanpa mengubah skema URL web.
  7. **Bukti Operasional Hermes & Rapat Staf Nyata:**
     - Maya memimpin rapat koordinasi staf lintas peran (Maya, SEON, Irwan, Joko) yang tercatat resmi di Second Brain (`EXP-MAYA-20261125-02-STAFF-MEETING`).
     - Siklus 5 langkah pembelajaran berkelanjutan OLCI (Retrieve $\rightarrow$ Apply $\rightarrow$ Evaluate $\rightarrow$ Store $\rightarrow$ Reuse) terbukti 100% deterministik.
     - Pilot operasional Day 4-A (*Patio Kerikil*) diselesaikan dari Maya hingga Budi Media Plan dengan $0.00 pengeluaran tambahan.
  8. **Verifikasi Browser Nyata (Real Chrome CDP Proof):**
     - Halaman `/admin/content-strategy` dan `/admin/mission-control/office` lulus 100% verifikasi headless Chrome CDP pada Desktop (1440x900) dan Mobile (375x812) dengan nol error console JavaScript.


---

### DEC-14: Maya V1 Final Correction & Real Production Activation (2026-11-26)

* **Title:** Final Correction of EPIS Engine, Category Moratorium Dynamic Bounds & Real Hermes Production Execution of Article #10034
* **Status:** **APPROVED & FULLY EXECUTED (2026-11-26)**
* **Context & Problem:**
  - Owner menginstruksikan koreksi presisi atas skor EPIS Day 5-A menjadi 56.50, penegakan dynamic moratorium, dan aktivasi operasional nyata staf Maya melalui runtime Hermes dengan memproduksi naskah nyata Artikel #10034 (Day 4-A Eksterior & Lanskap).
* **Keputusan yang Ditetapkan:**
  1. Skor EPIS Day 5-A terkonsolidasi kanonikal pada angka 56.50 di dashboard, memory, dan reports.
  2. Moratorium kategori ditegaskan sebagai rem dinamis (dynamic cooling brake), bukan pelarangan permanen.
  3. Pelaksanaan produksi nyata Artikel #10034 (*Patio Kerikil*, ID 10034) dengan alur lengkap Irwan -> Joko -> Nadia -> Rina -> Budi -> MAA-V1 -> Staging D1 (`manual_hold = 1`).
  4. Realisasi pengeluaran Artikel #10034 sebesar $0.1039 USD (hemat 42.3% dari pagu $0.1800 USD). Sisa pagu Batch 01: $1.0154 USD.

---

### DEC-15: Staff Meeting Minutes, Decision Register & Action Item Tracking System (2026-11-26)

* **Title:** Pembentukan Sistem Administrasi Notulen Rapat Internal Staf, Buku Register Keputusan & Pelacak Rencana Aksi Terintegrasi OLCI
* **Status:** **APPROVED & OPERATIONAL (2026-11-26)**
* **Context & Problem:**
  - Owner menginstruksikan agar seluruh kegiatan rapat internal staf RancangLoka tercatat secara otomatis, lengkap, transparan, persisten, dan dapat diaudit sebagaimana administrasi notulen rapat perusahaan profesional.
  - Owner harus dapat memantau seluruh dinamika rapat dan keputusan staf meskipun sedang offline.
  - Sistem harus terintegrasi dengan memori OLCI existing tanpa menciptakan framework tandingan atau pemborosan token LLM.
* **Keputusan yang Ditetapkan:**
  1. **Invarian Kejujuran & Transparansi Dokumen (Unvarnished Transparency):**
     - Seksi D (Masalah & Keluhan Staf) wajib mencatat kritik terbuka dan friksi operasional antar-staf secara jujur tanpa sensor atau penghalusan buatan (*unvarnished truth*).
     - Seluruh notulen rapat terstruktur atas 14 seksi kanonikal (Seksi A hingga N) dalam format Bahasa Indonesia formal korporat.
  2. **Invarian Pemisahan Siklus Hidup Rapat & Aksi (Lifecycle Separation):**
     - Rapat yang telah bubar namun masih memiliki tindak lanjut yang belum tuntas wajib berstatus `COMPLETED_WITH_PENDING_ACTIONS`.
     - Status rapat hanya dapat menjadi `COMPLETED` apabila seluruh action items telah berstatus `COMPLETED`.
  3. **Invarian Kejujuran Pembuktian (Provenance Tracking):**
     - Setiap rekaman rapat wajib membawa label bukti eksekusi eksplisit: `REAL_RUNTIME`, `DRY_RUN`, `SIMULATION`, atau `FIXTURE_TEST`.
     - Rapat historis `MEETING-OLCI-MWWAMSP9` wajib berlabel `DRY_RUN` dan `MEETING-OLCI-COLLAB-10030` berlabel `REAL_RUNTIME`.
  4. **Penyimpanan Ganda & Integritas Data Persisten:**
     - Data rapat tersimpan secara deterministik pada filesystem di `docs/shared-memory/08-meeting-minutes/` dalam bentuk berkas `.json` (mesin) dan `.md` (manusia).
     - Migrasi D1 `0041_staff_meetings_and_decisions.sql` mendefinisikan tabel relasional edge `mission_control_meetings`, `mission_control_meeting_decisions`, dan `mission_control_meeting_action_items`.
  5. **Kedaulatan Keputusan Staf & Otoritas Arbitrase:**
     - Setiap keputusan rapat (`MeetingDecision`) mencantumkan tipe otoritas (`STAFF_AUTONOMOUS`, `COORDINATOR_ARBITRATION`, atau `PENDING_OWNER_APPROVAL`). Keputusan dengan dampak pengeluaran atau perubahan kebijakan fundamental tetap memerlukan persetujuan Owner.
  6. **Aksesibilitas Dashboard Offline Owner:**
     - Owner Dashboard di `/admin/mission-control/meetings` menyediakan 5 tab terstruktur (Histori Notulen, Buku Keputusan, Pelacak Rencana Aksi, Keluhan Staf, Pembelajaran Organisasi) dengan fitur ekspor dan salin instan.
