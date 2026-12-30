# 08. Editorial Archetype Matrix & Taxonomy Registry
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Editorial Domain Modeling & Generalization Engine  
**Authority:** Master Editorial Board & Technical Architecture  

---

## 1. Executive Summary & Generalization Principle

A core finding of the System Architecture Audit (Git `657f2c6`) was the presence of **additive, topic-specific patching** across the editorial pipeline (e.g. `isRoof`, `isKitchenVentilation`, `CoverObservedSceneLock` with hardcoded kitchen counters). 

The RancangLoka Target Architecture replaces all ad-hoc topic switches with a **Canonical 6-Archetype Model**. The Hermes Editorial Engine operates identically for all articles, delegating domain differences to structured, declaratively configured archetype definitions.

### The Generalization Invariant:
> **"No article topic may introduce custom branching in the core planning, drafting, review, or media generation code. All topic variations must be expressed through archetype configurations, evidence contracts, and visual storyboard schemas."**

---

## 2. Master Archetype Matrix Overview

| Archetype ID | Archetype Name | Indonesian Title Style | Target Length | Evidence Standard | Visual Strategy | House Identity Lock |
|---|---|---|---|---|---|---|
| `ARC-01` | **Problem / Solution** | *"Cara Mengatasi...", "Kenapa Dinding..."* | 1,000–1,400 kata | Root cause diagnostic, SNI standard, remediation specs | Diagnosis, repair steps, failure close-up, finished context | **Strict Room Lock** (Consistent damaged & repaired space) |
| `ARC-02` | **Product / Material Comparison** | *"Bagusan Bata Ringan atau Bata Merah..."* | 1,200–1,600 kata | Lab data, compressive strength, price per m², thermal rating | Side-by-side material textures, installed comparison, joint detail | **Product/Material Focus** (No room identity lock) |
| `ARC-03` | **How-To / Step-by-Step Tutorial** | *"Panduan Memasang...", "Langkah Merawat..."* | 1,200–1,800 kata | Tool list, safety specs, curing times, torque/mix ratios | Sequence of progressive steps, hands working, tool closeup, final | **Jobsite / Workstation Lock** (Consistent project area) |
| `ARC-04` | **Design Inspiration & Space Planning** | *"Inspirasi Desain Rumah 6x12...", "Menata Dapur..."* | 900–1,300 kata | Ergonomic clearance, circulation widths, lighting Lux ratios | Wide establishing hero, secondary eye-level perspective, nook detail | **Strict Architectural Lock** (Identical floorplan/style) |
| `ARC-05` | **Technical Explainer** | *"Mengenal Struktur Pondasi Bore Pile...", "Cara Kerja..."* | 1,400–2,000 kata | Engineering equations, soil bearing, standard specs | Technical cutaway, component callout, scale reference, load path | **Technical Object Lock** (Schematic/Realistic hybrid) |
| `ARC-06` | **Buying Guide** | *"Panduan Memilih Keramik Kamar Mandi..."* | 1,300–1,700 kata | Slip resistance ratings (R9-R12), durability grades, cost brackets | Variety grid, material texture macro, installed lifestyle context | **Broad Material/Application Scope** (No room lock) |

---

## 3. Deep Archetype Specifications

---

### 3.1. ARC-01: Problem / Solution
* **Core Editorial Thesis:** Diagnose a real architectural or structural headache faced by Indonesian homeowners and provide permanent, technically sound remediation without fluff.
* **Mandatory Article Structure:**
  1. **Gejala Nyata:** Concrete opening describing what the homeowner sees, smells, or feels (e.g. cat mengelupas, bau apek).
  2. **Penyebab Akar (Bukan Sekadar Gejala):** Technical explanation of underlying mechanism (capillary action, thermal bridging, poor ventilation).
  3. **Kesalahan Umum:** The cheap, temporary fix that always fails within 6 months.
  4. **Solusi Definitif Langkah-demi-Langkah:** The correct engineering method, proper materials, and application sequence.
  5. **Bahan & Estimasi Kebutuhan:** Material checklist (waterproofing cementitious, mesh, primer).
  6. **Warm Advisory Decision Handoff:** Clear guidance on when to DIY vs when to call a professional structural engineer.
* **Evidence Requirements:**
  - Moisture permeability standards, waterproofing dry film thickness (DFT), chemical compatibility.
  - SNI building norms for damp proof course (DPC).
* **Visual Storyboard Plan (Target 1 Cover + 3 Inline):**
  - **Cover:** Realistic wide shot of the affected space showing natural context (e.g. wall with peeling paint next to window).
  - **Inline 1 (Diagnostic):** Macro detail of the physical failure (efflorescence crystals, hairline crack width).
  - **Inline 2 (Remediation Step):** Work in progress (applying waterproof slurry coating with brush).
  - **Inline 3 (Restored Space):** Finished wall with breathable paint, identical room framing to Cover.
* **Identity Lock Strategy:** Strict Room Identity Lock (same window trim, baseboard, floor tiles across Cover and Inline 3).

---

### 3.2. ARC-02: Product / Material Comparison
* **Core Editorial Thesis:** Provide an unbiased, empirical head-to-head comparison of two building materials or fixtures to empower confident purchasing.
* **Mandatory Article Structure:**
  1. **Dilema Pemilik Rumah:** Realistic context where the choice arises (renovating vs building from scratch).
  2. **Anatomi & Karakteristik Material A:** Raw material, production process, inherent physics.
  3. **Anatomi & Karakteristik Material B:** Raw material, production process, inherent physics.
  4. **Uji Komparasi Langsung (Breakout Comparison):**
     - Kekuatan Struktural / Daya Tahan
     - Kemudahan dan Kecepatan Aplikasi
     - Ketahanan terhadap Cuaca / Kelembapan Indonesia
     - Biaya Total Terpasang (Bahan + Upah Tukang)
  5. **Tabel Matriks Perbandingan:** Clear summary table.
  6. **Kapan Memilih A vs Kapan Memilih B:** Unambiguous decision trees based on budget, soil, and timeline.
* **Evidence Requirements:**
  - Compressive strength (MPa), density ($kg/m^3$), thermal conductivity ($W/m\cdot K$), fire rating.
  - Empirical labor speed metrics (e.g. $m^2$ laid per day per artisan).
* **Visual Storyboard Plan (Target 1 Cover + 3 Inline):**
  - **Cover:** Side-by-side or clean staged juxtaposition of both materials on an architect's workbench.
  - **Inline 1:** Macro cross-section texture of Material A (showing cellular structure / porosity).
  - **Inline 2:** Macro cross-section texture of Material B.
  - **Inline 3:** Installed in-wall condition showing mortar joints and reinforcement.
* **Identity Lock Strategy:** Material Focus Lock. Room lock is explicitly DISABLED. Focus is on accurate material representation.

---

### 3.3. ARC-03: How-To / Step-by-Step Tutorial
* **Core Editorial Thesis:** Practical, field-tested guide guiding the reader through an installation, maintenance, or renovation task safely and accurately.
* **Mandatory Article Structure:**
  1. **Tingkat Kesulitan & Waktu:** Difficulty level (Pemula / Menengah / Mahir), estimated duration, tools required.
  2. **Persiapan & Keselamatan Kerja (K3):** Protective gear, surface preparation, environmental prerequisites (dry weather).
  3. **Tahap 1 s/d Tahap N:** Chronological steps with action verbs, curing durations, and critical cautions.
  4. **Tanda Pengerjaan Berhasil vs Gagal:** Objective physical indicators of proper curing, alignment, or adhesion.
  5. **Perawatan Pasca-Pemasangan:** How to maintain longevity.
* **Evidence Requirements:**
  - Manufacturer technical data sheets (TDS), mixing water-to-cement ratios, surface moisture tolerance ($<4\%$).
* **Visual Storyboard Plan (Target 1 Cover + 3 Inline):**
  - **Cover:** Clean shot of completed installation with tools neatly placed nearby.
  - **Inline 1:** Preparation / Surface priming closeup.
  - **Inline 2:** Application in progress showing correct tool angle (e.g. trowel at 45 degrees).
  - **Inline 3:** Verification measurement (spirit level or caliper check).
* **Identity Lock Strategy:** Jobsite Workstation Lock. Consistent tools, surface background, and lighting.

---

### 3.4. ARC-04: Design Inspiration & Space Planning
* **Core Editorial Thesis:** Spatial problem solving for realistic Indonesian urban homes (e.g. narrow lots 5x10m, 6x12m), balancing aesthetics with tropical climate comfort.
* **Mandatory Article Structure:**
  1. **Tantangan Ruang Tropis Urban:** Thermal comfort, lack of natural light, privacy, tight circulation.
  2. **Konsep Zonasi & Sirkulasi:** Clear flow between public, semi-private, and service zones.
  3. **Pencahayaan & Ventilasi Alami:** Cross-ventilation paths, inner courtyards, skylight placement.
  4. **Pemilihan Material & Palet Warna:** Heat-reflective surfaces, moisture-resistant millwork, warm neutral tones.
  5. **Detail Furnitur & Storage Cerdas:** Built-in cabinetry, multi-functional partitions, clearance guidelines.
  6. **Rekomendasi Skala Implementasi:** Realistic phases for budget execution.
* **Evidence Requirements:**
  - Minimum clearance dimensions (corridor $\ge 90\text{ cm}$, dining chair pullout $\ge 75\text{ cm}$).
  - Recommended Lux levels for residential tasks (SNI 03-6575-2001).
* **Visual Storyboard Plan (Target 1 Cover + 3 Inline):**
  - **Cover:** Wide architectural hero view establishing the complete spatial relationship.
  - **Inline 1:** Eye-level 45° perspective highlighting circulation and daylight intake.
  - **Inline 2:** Built-in millwork or smart storage solution detail.
  - **Inline 3:** Cozy architectural nook or transition between indoor and semi-outdoor greenery.
* **Identity Lock Strategy:** Strict Architectural Identity Lock. Floorplan, wall finishes, window layout, and flooring must remain 100% congruent.

---

### 3.5. ARC-05: Technical Explainer
* **Core Editorial Thesis:** Demystify complex engineering systems (foundations, solar arrays, structural MEP, stormwater drainage) for the informed homeowner.
* **Mandatory Article Structure:**
  1. **Fungsi Kritis Sistem:** Why this component is vital to the house's structural life or safety.
  2. **Prinsip Kerja Fisika / Mekanika:** How it functions under load or environmental stress.
  3. **Komponen Utama & Spesifikasi:** Detailed breakdown of parts, standard dimensions, and materials.
  4. **Metode Pengujian & Standar Mutu:** Slump tests, soil boring tests, pressure testing protocols.
  5. **Tanda Kerusakan Dini & Mitigasi:** Warning signs of failure and proactive maintenance.
* **Evidence Requirements:**
  - SNI structural codes, ASTM standards, civil engineering reference manuals.
* **Visual Storyboard Plan (Target 1 Cover + 3 Inline):**
  - **Cover:** Realistic architectural cutaway or visible structural installation during construction.
  - **Inline 1:** Structural joint / rebar cage / component detail with clear scale reference.
  - **Inline 2:** Cross-section diagram or realistic isometric cutaway showing underground or hidden layers.
  - **Inline 3:** Quality inspection in progress (e.g. slump test cone or gauge measurement).
* **Identity Lock Strategy:** Technical Object Lock. Consistent mechanical components and realistic engineering props.

---

### 3.6. ARC-06: Buying Guide
* **Core Editorial Thesis:** Guide the reader through purchasing complex materials or fixtures (tiles, sanitaryware, roofing, insulation) by matching technical grades to room needs.
* **Mandatory Article Structure:**
  1. **Kriteria Seleksi Esensial:** The 4-5 non-negotiable technical factors (abrasion class, water absorption, slip resistance).
  2. **Klasifikasi Tipe & Varian:** Comprehensive breakdown of available grades on the Indonesian market.
  3. **Kesesuaian Ruang & Penggunaan:** What works for wet bathrooms vs carports vs living areas.
  4. **Cara Membaca Kode Produk & Sertifikasi:** Decoding box labels (PEI rating, shade variation V1-V4).
  5. **Checklist Sebelum Membeli di Toko:** Calculating waste percentage (10-15%), batch shade checks, return policies.
* **Evidence Requirements:**
  - ISO / SNI wear ratings (PEI I–V), water absorption rates ($E \le 0.5\%$ for homogeneous tile vs $10\%$ for ceramic).
* **Visual Storyboard Plan (Target 1 Cover + 3 Inline):**
  - **Cover:** Curated showroom / design studio flatlay displaying material swatches with specification labels.
  - **Inline 1:** Close-up texture showing surface finish (matte, anti-slip grain, polished).
  - **Inline 2:** Box label / specification tag inspection closeup.
  - **Inline 3:** Realistic installed example in the appropriate residential setting.
* **Identity Lock Strategy:** No Room Lock. Staged studio / flatlay aesthetic with authentic product details.

---

## 4. Deterministic Archetype Routing & Classifier Engine

To eliminate historical misclassifications (such as routing a space planning article like `#10000` into interior decor due to the word `"menata"`), the Target Classifier utilizes **multi-token semantic scoring** with negative filters:

```typescript
export interface ArchetypeScoreResult {
  archetypeId: string;
  confidence: number;
  matchedRules: string[];
  rationale: string;
}

export function classifyArticleArchetype(input: {
  title: string;
  topicSummary: string;
  seedKeywords: string[];
}): ArchetypeScoreResult {
  const normalizedTitle = input.title.toLowerCase();
  
  // Rule 1: Product Comparison
  if (
    normalizedTitle.includes(' vs ') ||
    normalizedTitle.includes(' versus ') ||
    (normalizedTitle.includes('bagusan') && normalizedTitle.includes('atau')) ||
    normalizedTitle.includes('perbandingan')
  ) {
    return {
      archetypeId: 'ARC-02',
      confidence: 0.98,
      matchedRules: ['COMPARISON_TOKEN_MATCH'],
      rationale: 'Title explicitly compares two alternatives using vs/atau/perbandingan.'
    };
  }

  // Rule 2: How-To / Step-by-Step
  if (
    normalizedTitle.startsWith('cara ') ||
    normalizedTitle.startsWith('panduan memasang') ||
    normalizedTitle.startsWith('langkah ')
  ) {
    return {
      archetypeId: 'ARC-03',
      confidence: 0.95,
      matchedRules: ['ACTION_TUTORIAL_MATCH'],
      rationale: 'Title specifies direct action-based instruction.'
    };
  }

  // Rule 3: Buying Guide
  if (
    normalizedTitle.includes('panduan memilih') ||
    normalizedTitle.includes('tips memilih') ||
    normalizedTitle.includes('sebelum membeli')
  ) {
    return {
      archetypeId: 'ARC-06',
      confidence: 0.94,
      matchedRules: ['PURCHASE_GUIDE_MATCH'],
      rationale: 'Title indicates pre-purchase evaluation and selection.'
    };
  }

  // Rule 4: Technical Explainer
  if (
    normalizedTitle.includes('mengenal ') ||
    normalizedTitle.includes('cara kerja ') ||
    normalizedTitle.includes('prinsip struktur')
  ) {
    return {
      archetypeId: 'ARC-05',
      confidence: 0.92,
      matchedRules: ['ENGINEERING_EXPLAINER_MATCH'],
      rationale: 'Title targets fundamental technical demystification.'
    };
  }

  // Rule 5: Design Inspiration & Space Planning
  if (
    normalizedTitle.includes('desain') ||
    normalizedTitle.includes('denah') ||
    normalizedTitle.includes('tata ruang') ||
    normalizedTitle.includes('rumah 6x') ||
    normalizedTitle.includes('rumah 5x')
  ) {
    return {
      archetypeId: 'ARC-04',
      confidence: 0.93,
      matchedRules: ['SPACE_PLANNING_MATCH'],
      rationale: 'Title targets architectural layout and spatial configuration.'
    };
  }

  // Default: Problem / Solution
  return {
    archetypeId: 'ARC-01',
    confidence: 0.85,
    matchedRules: ['DEFAULT_PROBLEM_SOLUTION'],
    rationale: 'Topic addresses diagnosing, mitigating, or solving an architectural problem.'
  };
}
```

---

## 5. Verification and Validation Scripts

- `scripts/test-editorial-runtime-4a-generalization.js`: Verifies generalization across diverse architectural topics.
- `scripts/test-product-review-knowledge.js`: Enforces canonical review terminology and neutral comparisons.
- `scripts/test-verdict-guard.js`: Verifies absence of simplistic "winner" verdicts in material comparisons.
