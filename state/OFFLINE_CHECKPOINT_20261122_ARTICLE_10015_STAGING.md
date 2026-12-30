# OFFLINE CHECKPOINT: RANCANGLOKA ARTICLE #10015 STAGING & 5-VISUAL OBJECT-FIRST PIPELINE
**Date:** 2026-11-22T19:20:00+07:00  
**Status:** `READY_FOR_OWNER_PUBLICATION_REVIEW = YES`  
**Scope:** Article #10015 (ID: 15, `perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah`)  
**Safety Invariants:**
- `status = 'draft'`
- `manual_hold = 1`
- `AUTO_PUBLISH = OFF`
- Zero production mutation or deployment.

---

## 1. Visual Production & Kling Budget Accounting
- **Approved Budget Limit:** Maximum 16 Kling Units ($0.0392 effective prepaid).
- **Slot A (Inline 2 — Thermal Transfer):**
  - Candidate ID: `cand_10015_kling_inline2_thermal_transfer`
  - Kling Task ID: `953441446743390375` (2720x1536 PNG, 5.90 MB, SHA-256: `2140d6b9c0a50738...`)
  - Units Consumed: 8 Units
- **Slot B (Inline 4 — Pre-Closing Decision):**
  - Candidate ID: `cand_10015_kling_inline4_pre_closing`
  - Kling Task ID: `953442159447919819` (2720x1536 PNG, 5.92 MB, SHA-256: `097b507907b0a81b...`)
  - Units Consumed: 8 Units
- **Total Units Consumed:** Exactly 16 Units ($0.0392 effective prepaid / $0.0560 list price).
- **Existing Approved Assets Preserved:**
  - `cand_10015_kling_cover.png` (Cover Hero)
  - `cand_10015_kling_inline1_efficiency.png` (Supporting Inline 1)
  - `cand_10015_kling_inline2_safety.png` (Mapped to Supporting Inline 3 `inline_3_safety_electrical`)

---

## 2. Total 5-Visual Manifest & Slot Mapping
| No | Role | Slot Key | Asset Base | Candidate ID | Heading Target & Position |
|---|---|---|---|---|---|
| 1 | Featured | `featured` | `art10015_featured` | `cand_10015_kling_cover` | Top Cover Hero |
| 2 | Inline 1 | `inline_1_efficiency` | `art10015_inline1_efficiency` | `cand_10015_kling_inline1_efficiency` | `after_heading` "Apa yang perlu dibandingkan..." |
| 3 | Inline 2 | `inline_2_thermal_transfer` | `art10015_inline2_thermal_transfer` | `cand_10015_kling_inline2_thermal_transfer` | `after_heading` "Mana yang lebih efisien..." |
| 4 | Inline 3 | `inline_3_safety_electrical` | `art10015_inline3_safety_electrical` | `cand_10015_kling_inline2_safety` | `after_heading` "Apa batasan dan pertimbangan..." |
| 5 | Inline 4 | `inline_4_pre_closing_decision` | `art10015_inline4_pre_closing` | `cand_10015_kling_inline4_pre_closing` | **`before_heading`** "Jadi, bagaimana mengambil keputusan?" |

---

## 3. Cloudflare R2 & D1 Staging Execution
- **Cloudflare R2 Staging (`rancangloka-media-staging`):**
  - 20 responsive WebP variants (Watermarked primary, 1200w, 800w, 400w) uploaded with retry protection.
  - 5 master PNG backups uploaded to `masters/articles/10015/`.
  - All 5 HTTP media endpoints verified: HTTP 200 OK (`image/webp`).
- **Cloudflare D1 Staging (`rancangloka_staging_db`):**
  - Table `media_assets`: 5 rows inserted/updated.
  - Table `article_media`: 5 rows bound.
  - Table `articles` (ID 15): `featured_image`, `image_alt`, clean `content_md` & `content_html` bound.
  - Table `settings`: `visual_manifest:article:15` and `visual_manifest:slug:...` populated.

---

## 4. Definition of Done & Quality Gate B.7
- **Gate B.7_PRE_CLOSING_VISUAL:** **PASS** (Tersedia foto Object-First pra-penutup sebelum sub-bab keputusan/closing).
- **Positioning Invariant:** Pre-closing figure element index `197147` < Closing heading index `198710`.

---

## 5. Real Headless Chrome CDP Verification
- Viewport tests across 5 profiles:
  - `desktop-1280 (1280px)`: Images 5/5 decoded, Pre-closing before heading: YES, Centering margin diff: 0px, TOC elements: 1.
  - `desktop-1440 (1440px)`: Images 5/5 decoded, Pre-closing before heading: YES, Centering margin diff: 0px, TOC elements: 1.
  - `desktop-1728 (1728px)`: Images 5/5 decoded, Pre-closing before heading: YES, Centering margin diff: 0px, TOC elements: 1.
  - `mobile-375 (375px)`: Images 5/5 decoded, Pre-closing before heading: YES, Centering margin diff: 0px, TOC elements: 1.
  - `mobile-390 (390px)`: Images 5/5 decoded, Pre-closing before heading: YES, Centering margin diff: 0px, TOC elements: 1.
- Screenshot artifacts preserved in artifacts directory.
- Reader Preview URL verified:
  `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbedaan-kompor-induksi-dan-kompor-gas-untuk-dapur-rumah?preview_token=...`
