# 📋 RANCANGLOKA — BATCH 1 INGEST & APPROVAL PREPARATION REPORT

**Mission:** `RANCANGLOKA_BATCH1_INGEST_AND_APPROVAL_PREPARATION_1`  
**Execution Mode:** AUDIT → PREPARE → INGEST TO DRAFT → VERIFY → REPORT  
**Date:** 2026-10-29 (WIB)  
**Safety Invariants Preserved:**
- `AUTO_PUBLISH = OFF` (Strictly enforced, target status: `DRAFT ONLY`)
- `JEV_MODE = shadow` (Zero production decision authority)
- `PRODUCTION_AUTHORITY = 0` (No direct mutations to production database records)
- `Cloudflare Deployments = 0` (No production code deployment triggered)

---

## 1. Executive Summary & Verification State

This mission audited, enhanced, and packaged the next three offline editorial articles for human review and eventual publication in RancangLoka Magazine 2.1:
1. **Article A (Moisture Wall):** *Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah*
2. **Article B (Compact Balcony):** *7 Ide Menata Balkon Rumah Kecil agar Nyaman dan Teduh*
3. **Article C (Narrow Lot Spatial Layout):** *Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi dan Bukaan agar Ruang Tengah Tidak Pengap*

### Environment Routing Audit
In accordance with Rule 8 & 9:
- `wrangler.toml` defines only a single D1 binding (`database_id = 3a86e9ad-410f-4440-884e-2eb813ec4cf7`), which is the live production database (`rancangloka_db`).
- There is NO separate remote staging environment configured in Cloudflare.
- Per safety directive: *"If staging is unavailable or environment routing is ambiguous: Do not write to any database. Produce validated import-ready payloads instead."*
- Consequently, zero mutations were made to the remote production D1 database. All payloads have been fully validated, formatted, and tested against the canonical ingestion pipeline (`src/lib/article/pipeline.ts`) in local staging simulations.

---

## 2. Inventory & Readiness Scores

| Code | Article Title | Canonical Slug | Category | Author Desk | Words | FAQs | Internal Links | Readiness Score |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **A** | Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah | `dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah` | Sistem & Konstruksi Rumah (ID: 8) | Tim Riset Materialitas (ID: 2) | 2,516 | 4 | 4 outbound, 2 inbound | **94 / 100** |
| **B** | 7 Ide Menata Balkon Rumah Kecil agar Nyaman dan Teduh | `7-ide-menata-balkon-rumah-kecil-agar-nyaman` | Eksterior & Lanskap (ID: 7) | Dewan Redaksi Spasial (ID: 1) | 1,737 | 4 | 3 outbound | **96 / 100** |
| **C** | Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi dan Bukaan agar Ruang Tengah Tidak Pengap | `menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap` | Interior & Tata Ruang (ID: 1) | Dewan Redaksi Spasial (ID: 1) | 2,312 | 4 | 4 outbound, 2 inbound | **95 / 100** |

---

## 3. Deep Editorial Audit & Provenance Verification

### Article A: *Dinding Rembes dan Cat Menggelembung*
- **Tone & Voice:** Jakarta Editorial / Warm Advisory Tone. Explains the underlying physical physics before addressing cosmetic symptoms.
- **Grounded Technical Anchors:**
  - *BRE Digest 245:* Dynamics of rising damp in masonry walls, capillary balance, and salt crystallization limits.
  - *RILEM Test Method II.4:* Water absorption of porous building materials under wind-driven rain pressure.
  - *SNI 03-6861.1-2002:* Specifications for non-metallic building materials (cement mortar trasram 1:2 vs 1:4).
  - Internal alternative source diagnostics: buried pipe leaks (meter test), shower grout failure, and surface condensation.
- **Slug Collision Risk:** Audited against all existing D1 articles (`id: 1` through `id: 9`). Zero collision.
- **Quality Score:** 94/100 (Passes canonical article contract).

### Article B: *7 Ide Menata Balkon Rumah Kecil*
- **Tone & Voice:** Highly engaging, warm, inviting, practical homeowner consultation. Free of academic jargon or marketing fluff.
- **Grounded Technical Anchors:**
  - Spatial clearance standards: 60 cm minimum walking corridor and 45–50 cm furniture depth for 1x2m balconies.
  - Material durability: Powder-coated steel, WPC composite decking, and water-repellent fabric.
  - Safety & drainage: IP44–IP65 low-voltage solar/battery lighting; unobstructed floor drains.
- **Slug Collision Risk:** Audited against all existing D1 articles. Zero collision.
- **Quality Score:** 96/100 (Passes canonical article contract).

### Article C: *Menata Denah Rumah Lebar 5–6 Meter*
- **Tone & Voice:** Authoritative yet accessible architectural advisory on narrow row houses (*rumah deret*).
- **Grounded Technical Anchors:**
  - *SNI 03-6572-2001 (Pasal 4.3.2):* Mandatory minimum 5% floor area for natural ventilation in habitable rooms.
  - *Szokolay (2014):* Stack effect and thermal buoyancy ($\Delta T$ and $\Delta h$) physics in humid tropics.
  - *Givoni (1998):* Pressure differentials ($\Delta P$), inlet/outlet mechanics, and cross-ventilation.
  - *Structural Safety Warning:* Clear, explicit prohibition against removing brick partitions or modifying roof trusses without professional structural engineering inspection.
- **Slug Collision Risk:** Audited against all existing D1 articles. Zero collision.
- **Quality Score:** 95/100 (Passes canonical article contract).

---

## 4. Visual Assets & LokaMedia AI Prompt Specifications

Detailed specifications have been compiled in [`visual-briefs-and-lokamedia-prompts.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/batch-1-import-ready/visual-briefs-and-lokamedia-prompts.json).

### Summary per Article:
1. **Article A (Moisture Wall):**
   - **Hero (16:9):** Eye-level interior photography of an authentic Indonesian living room with blistering paint texture and efflorescence salts near the skirting board contrasted with clean modern wall above.
   - **Supporting 1 (16:9):** Technical architectural cross-section diagram showing 3 wall moisture zones (roof gutter, wind-driven rain, rising damp).
   - **Supporting 2 (4:3):** Construction cutaway of reinforced concrete sloof beam with dense trasram waterproof mortar layer (1:2 ratio).
2. **Article B (Balkon):**
   - **Hero (16:9):** Architectural photography of a 1.2 x 2.4 meter balcony on second floor with acacia wood interlocking decking tiles, black railing, foldable bar table, ceramic mug, and potted plants in warm golden hour light.
   - **Supporting 1 (16:9):** Top-down 2D space planning floorplan showing 60 cm walking corridor, door swing arc, and clear floor drain.
   - **Supporting 2 (4:3):** Close-up detail of rolled bamboo blind (*kerei bambu*) filtering sunset glare with warm 2700K solar lantern.
3. **Article C (Spatial Layout 5–6m):**
   - **Hero (16:9):** Editorial interior architecture of a 6-meter facade width row house with open-concept living area centered around an internal dry garden courtyard (*inner court*).
   - **Supporting 1 (16:9):** 3D isometric cutaway comparing conventional closed tunnel house vs optimized open layout with inner court and stack void.
   - **Supporting 2 (4:3):** Architectural photograph of terracotta breeze block (*roster*) partition wall showing airflow and light penetration.

---

## 5. Ingestion Pipeline & Preview Verification

1. **Payload Contract Validation:**
   `node scripts/test-batch1-payload-validation.js` → **3 Passed, 0 Failed**.
   - Frontmatter parsing: 100% valid YAML key-values.
   - Category resolution: Deterministic mapping to official categories.
   - Author resolution: Deterministic mapping to registered authors.
   - Word count: All articles between 1,700 and 2,600 words (exceeds 300-word minimum, well within 5,000 max).
   - Zero banned tokens or dangerous executable elements.
   - FAQ comments: Extracted cleanly without leaking into rendered body HTML.

2. **Ingestion Simulation:**
   `node scripts/test-batch1-ingest-simulation.js` → **3 Succeeded, 0 Failed**.
   - Guaranteed `status = 'draft'`.
   - Verified that no draft leaks into `status = 'published'` public queries.

3. **Admin Preview Verification:**
   `node scripts/test-batch1-local-preview.js` → **3 Succeeded, 0 Failed**.
   - Admin Preview Routes:
     - `/admin/preview/dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah`
     - `/admin/preview/7-ide-menata-balkon-rumah-kecil-agar-nyaman`
     - `/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap`
   - Safe HTML bodies render cleanly.
   - Images are marked as pending generation (fallback placeholder used until approved via LokaMedia).

4. **Codebase Health:**
   - `npx tsc --noEmit` → **0 errors**.
   - `npm run build` → **Complete!** (8.68s server, 298ms client).

---

## 6. Recommendations for Owner Review

1. **First Recommended Article for Review:**
   **Article B: *7 Ide Menata Balkon Rumah Kecil agar Nyaman dan Teduh***
   - *Rationale:* Highest editorial readiness score (96/100), based on owner-calibrated tone, immediate consumer appeal, perfectly sized (1,737 words), and zero structural controversy.
2. **Second Recommended Article for Review:**
   **Article C: *Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi dan Bukaan agar Ruang Tengah Tidak Pengap***
   - *Rationale:* Directly solves the most common cluster-home urban problem in Indonesia, excellent internal linking to Article 6 (ventilasi silang) and Article 5 (kusen aluminium/uPVC).
3. **Third Recommended Article for Review:**
   **Article A: *Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah***
   - *Rationale:* Highly authoritative technical troubleshooting guide (2,516 words) with deep diagnostic value, ideal for establishing RancangLoka as the premier problem-solving authority.
