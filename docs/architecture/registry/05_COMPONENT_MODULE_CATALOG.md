# 📦 RancangLoka — Component & Module Catalog

**Versi Dokumen:** 1.0.0 (Baseline Git `657f2c6`)  
**Status:** Canonical Module Inventory  
**Tujuan:** Inventarisasi lengkap modul kode sumber di seluruh direktori `src/lib/`, `src/pages/`, `src/components/`, dan `extensions/`, mendokumentasikan ukuran baris kode, tanggung jawab utama, dependensi, dan status keaktifannya.

---

## 1. Ringkasan Basis Kode Sumber (Source Code Footprint)

```mermaid
pie title Distribusi Baris Kode per Domain Utama (src/lib/ Total ~43.000+ Baris)
    "Editorial & Content Pipeline (src/lib/editorial)" : 48
    "Media Production & Storage (src/lib/media)" : 32
    "Mission Control & Pixel Office (src/lib/mission-control)" : 12
    "Publication & Safety Engine (src/lib/publication + safety)" : 5
    "Decision & Governance (src/lib/decision + product-decision)" : 3
```

---

## 2. Katalog Modul Inti (Core Module Directory)

| Module ID | Module Name | Path | LOC | Primary Responsibility | Dependencies | Active / Obsolete | Complexity | Recommended Action |
|---|---|---|:---:|---|---|:---:|:---:|:---:|
| `MOD-EDT-01` | `editorial-planner.ts` | `src/lib/editorial/editorial-planner.ts` | 1.251 | Menyusun outline per seksi, search intent, dan sudut pandang editorial dari topic input | `human-quality.ts`, `joko-prompt-builder.ts` | **ACTIVE** | `HIGH` | `REFACTOR` (Hapus hardcode atap/japandi) |
| `MOD-EDT-02` | `joko-prompt-builder.ts` | `src/lib/editorial/joko-prompt-builder.ts` | 825 | Merakit prompt sistem dan prompt user untuk pemanggilan model penulisan GPT-6 Luna | `editorial-knowledge.ts`, `visitor-pain.ts` | **ACTIVE** | `HIGH` | `SIMPLIFY` (Hapus legacy domain leak) |
| `MOD-EDT-03` | `nadia-visual-storyboard.ts` | `src/lib/editorial/nadia-visual-storyboard.ts` | 471 | Merancang alokasi visual (1 Cover + 3 Inlines) terikat pada heading slug | `house-identity.ts`, `local-human-casting-policy.ts` | **ACTIVE** | `HIGH` | `REFACTOR` (Hapus hardcode kitchen) |
| `MOD-EDT-04` | `house-identity.ts` | `src/lib/editorial/house-identity.ts` | 497 | Mengunci kontinuitas arsitektur ruangan, material kabinet, dan pencahayaan | `local-human-casting-policy.ts` | **ACTIVE** | `HIGH` | `REFACTOR` (Dinamis per tipe ruangan) |
| `MOD-EDT-05` | `budi-prompt-engine.ts` | `src/lib/editorial/budi-prompt-engine.ts` | 512 | Menerjemahkan storyboard menjadi prompt diffusion photorealistic | `house-identity.ts`, `nadia-visual-storyboard.ts` | **ACTIVE** | `MEDIUM` | `REFACTOR` (Ganti derajat ke rig fisik) |
| `MOD-EDT-06` | `local-human-casting-policy.ts` | `src/lib/editorial/local-human-casting-policy.ts` | 277 | Standardisasi representasi figur manusia Indonesia/Asia Tenggara | None (Pure TypeScript) | **ACTIVE** | `LOW` | `KEEP` (Clean implementation) |
| `MOD-EDT-07` | `visual-quality-reviewer.ts` | `src/lib/editorial/visual-quality-reviewer.ts` | 640 | Evaluasi deterministik fakta, larangan vonis, aturan paragraf pendek | `editorial-knowledge.ts` | **ACTIVE** | `MEDIUM` | `KEEP` |
| `MOD-EDT-08` | `irwan-research-runtime.ts` | `src/lib/editorial/irwan-research-runtime.ts` | 890 | Kurasi bukti teknis, standar SNI, fisika bangunan, dan ekstraksi klaim | `source-discovery.ts` | **ACTIVE** | `HIGH` | `KEEP` |
| `MOD-EDT-09` | `kitchen-ventilation-diagrams.ts` | `src/lib/editorial/kitchen-ventilation-diagrams.ts` | 740 | Generator diagram SVG teknis khusus ventilasi dapur #10011 | None (Pure SVG builder) | **OBSOLETE_ON_CANARY** | `HIGH` | `RETIRE` (Dilarang oleh Photo-First) |
| `MOD-MED-01` | `kling-image-adapter.ts` | `src/lib/media/kling-image-adapter.ts` | 580 | Adapter resmi API Kling Image 3.0 Omni (single & series mode) | `image-provider-types.ts` | **ACTIVE** | `MEDIUM` | `KEEP` (Primary image adapter) |
| `MOD-MED-02` | `fal-image-adapter.ts` | `src/lib/media/fal-image-adapter.ts` | 420 | Adapter benchmark Seedream 5.0 Pro via Fal.ai | `image-provider-types.ts` | **ACTIVE** | `LOW` | `KEEP` (Secondary benchmark adapter) |
| `MOD-MED-03` | `cloudflare-ai-image-adapter.ts` | `src/lib/media/cloudflare-ai-image-adapter.ts` | 380 | Adapter model diffusion edge Cloudflare Workers AI | `image-provider-types.ts` | **EXPERIMENTAL** | `MEDIUM` | `DEFER` |
| `MOD-MED-04` | `openai-image-adapter.ts` | `src/lib/media/openai-image-adapter.ts` | 310 | Adapter warisan DALL-E 3 | `image-provider-types.ts` | **DEPRECATED** | `LOW` | `RETIRE` |
| `MOD-MED-05` | `candidate-promotion.ts` | `src/lib/media/candidate-promotion.ts` | 460 | Manajemen promosi media manual kontrol ganda (Dual-Control) | `device-auth.ts`, Cloudflare D1 | **ACTIVE** | `MEDIUM` | `KEEP` |
| `MOD-MED-06` | `watermark/engine.ts` | `src/lib/watermark/engine.ts` | 240 | Penanaman watermark teks kanonikal `rancangloka.com` via Sharp | Sharp, FreeType Font | **ACTIVE** | `LOW` | `KEEP` |
| `MOD-SFT-01` | `automation-controller.ts` | `src/lib/safety/automation-controller.ts` | 310 | Saklar darurat Emergency Kill Switch & Capability Matrix | None (In-memory state) | **ACTIVE** | `LOW` | `KEEP` |
| `MOD-SFT-02` | `circuit-breaker.ts` | `src/lib/safety/circuit-breaker.ts` | 280 | Pemutus kegagalan sistemik (status CLOSED, OPEN, HALF_OPEN) | None | **ACTIVE** | `LOW` | `KEEP` |
| `MOD-PUB-01` | `publisher-service.ts` | `src/lib/publication/publisher-service.ts` | 650 | Orkestrator First Article Gate, kuota harian, dan mutasi D1 | D1 Database, Cache Invalidation | **ACTIVE** | `MEDIUM` | `KEEP` |
| `MOD-PUB-02` | `authorization-resolver.ts` | `src/lib/publication/authorization-resolver.ts` | 210 | Penegakan aturan `AUTO_PUBLISH = OFF` dan otorisasi sesi admin | Admin Session Token | **ACTIVE** | `LOW` | `KEEP` |
| `MOD-DEC-01` | `decision-engine.ts` | `src/lib/decision/decision-engine.ts` | 380 | Klien TypeSafe Jev via OpenRouter Decisions API | OpenRouter API Key | **ACTIVE (Shadow)** | `LOW` | `KEEP` (Tetap Shadow) |
| `MOD-MC-01-24`| `mission-control/*` (24 Files) | `src/lib/mission-control/` | ~8.200 | Simulasi pergerakan staf, rute kantor, animasi sprite Pixel Office | Canvas DOM, Internal Events | **ACTIVE (Visual UI)** | `VERY_HIGH` | `SIMPLIFY` (Isolasi dari SSR build) |

---

## 3. Analisis Ketergantungan & Hotspot Kerentanan

1. **Hotspot 1: Kopling Erat Storyboard ke Modul Dapur (`MOD-EDT-03` $\leftrightarrow$ `MOD-EDT-04`):**
   * `nadia-visual-storyboard.ts` mengimpor `getKitchenVentilationHouseProfile` secara langsung. Ini membuat pembuatan storyboard artikel apapun di RancangLoka secara otomatis terbebani oleh logika dapur #10011.
2. **Hotspot 2: Beban Kompilasi Mission Control (`MOD-MC-01-24`):**
   * 24 modul di `src/lib/mission-control/` menyumbang ~8.200 baris kode yang diimpor ke dalam bundel admin Astro. Modul ini sepenuhnya terpisah dari fungsi jurnalistik artikel dan harus diisolasi ke sub-paket mandiri.
3. **Hotspot 3: Pustaka Diagram Usang (`MOD-EDT-09`):**
   * Modul `kitchen-ventilation-diagrams.ts` memuat 740 baris kode penghasil SVG yang sudah dinonaktifkan dari tampilan canary. Modul ini menjadi dead code yang membingungkan agen baru.
