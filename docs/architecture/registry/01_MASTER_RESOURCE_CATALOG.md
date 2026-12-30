# 📚 RancangLoka — Master Resource Catalog

**Versi Dokumen:** 1.0.0 (Baseline Git `657f2c6`)  
**Status:** Canonical Master Inventory  
**Auditor:** Principal Enterprise Architecture Lead  
**Tujuan:** Inventarisasi lengkap, terstruktur, dan berbasis bukti terhadap seluruh aset sistem RancangLoka di seluruh domain organisasi, redaksional, media, rekayasa, operasi, dan distribusi bisnis.

---

## 1. Skema Klasifikasi Sumber Daya

Setiap sumber daya dipetakan dengan atribut baku:
* **ID:** Pengenal unik kanonikal (`DOM-XXX-NNN`).
* **Name & Domain:** Nama resmi dan domain fungsional.
* **Purpose:** Peran arsitektural dan nilai bisnis.
* **Current Implementation:** Wujud fisik aktual dalam basis kode/infrastruktur.
* **Source Location:** Jalur file atau endpoint otoritatif.
* **Responsible Owner:** Pemilik kebijakan / PIC operasional.
* **Dependencies & Consumers:** Ketergantungan sistemik dan pemakai output.
* **Status:** `IMPLEMENTED` | `VERIFIED_OPERATIONAL` | `PARTIAL` | `PLANNED` | `EXPERIMENTAL` | `DEPRECATED` | `UNKNOWN`.
* **Criticality:** `CRITICAL_P0` | `HIGH_P1` | `MEDIUM_P2` | `LOW_P3`.
* **Recommended Action:** `KEEP` | `CONSOLIDATE` | `SIMPLIFY` | `REFACTOR` | `REDESIGN` | `DEFER` | `RETIRE`.

---

## 2. Katalog Lengkap Domain A: Organization & Staff

| Resource ID | Name | Sub-Domain | Purpose | Current Implementation | Source Location | Responsible Owner | Dependencies | Consumers | Status | Criticality | Rec. Action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `ORG-STF-001` | **JEV (Chief Decision Officer)** | Governance | Supervisi risiko publikasi & rekomendasi aksi secara objektif tanpa bias editorial | Model `typesafe/jev-1.13` via OpenRouter Decisions API | `src/lib/decision/` | Owner / Lead Arch | OpenRouter API Key | Publisher, CMS Admin | `VERIFIED_OPERATIONAL` (Shadow Mode) | `HIGH_P1` | `KEEP` (Pertahankan Shadow Mode) |
| `ORG-STF-002` | **SEON (Search Strategy Lead)** | Editorial Strategy | Riset tren pencarian, volume kata kunci, dan pemetaan kanibalisasi topik | Modul discovery & planner heuristics | `src/lib/editorial/source-discovery.ts` | SEON / Editor | Brave Search API (Opsional) | Irwan, Planner | `PARTIAL` | `MEDIUM_P2` | `CONSOLIDATE` (Satukan dengan Discovery) |
| `ORG-STF-003` | **Irwan (Structural & Evidence Lead)** | Research & Verification | Kurasi bukti teknis, standar SNI, fisika bangunan, dan penyusunan `AuthorSafeClaims` | Runtime kurasi bukti & grounding semantik | `src/lib/editorial/irwan-research-runtime.ts` | Chief Engineer | Open-access sources, SNI vault | Joko, Rina | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Pilar Integritas Faktual) |
| `ORG-STF-004` | **Joko (Principal Content Writer)** | Authoring | Penulisan draf artikel bahasa Indonesia alami (*Conversational Editorial*) dari brief terstruktur | Runtime prompt builder + GPT-6 Luna runner | `src/lib/editorial/joko-prompt-builder.ts` | Editorial Desk | Evidence Pack, Brief Planner | Nadia, Rina | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `SIMPLIFY` (Hapus redundansi prompt) |
| `ORG-STF-005` | **Nadia (Audience & Visual Story Editor)** | Voice & Visual Storyboard | Penjagaan suara pembaca hangat bersahaja dan perancangan storyboard visual terarah | Parser suara L4 + Storyboard Engine | `src/lib/editorial/nadia-visual-storyboard.ts` | Head of Audience | Article AST, House Identity | Budi, Rina, CMS Preview | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `REFACTOR` (Hapus hardcode topik dapur) |
| `ORG-STF-006` | **Budi (Prompt & Visual Engineer)** | Visual Production | Penerjemahan storyboard menjadi parameter prompt visual sinematik photorealistic | Prompt compiler DeepPromptV2 + House Lock | `src/lib/editorial/budi-prompt-engine.ts` | Visual Lead | House Identity Profile, Casting Policy | Kling/Seedream Adapters | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `REFACTOR` (Ganti derajat ke rig fisik) |
| `ORG-STF-007` | **Rina (Truth & Consistency Reviewer)** | Quality Assurance | Audit deterministik kebenaran klaim, larangan vonis, aturan paragraf, dan anti-halusinasi | Evaluator aturan deterministik | `src/lib/editorial/visual-quality-reviewer.ts` | Chief Editor | Claim Ledger, Article Text | Sari, Owner | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Gerbang Kualitas Utama) |
| `ORG-STF-008` | **Sari (Production & Operations Desk)** | Dispatch & Operations | Koordinasi pembungkusan draf, penyiapan HMAC ingest, dan pencatatan run ledger | Ingestion client & publisher coordinator | `src/lib/publication/publisher-service.ts` | Operations Lead | D1 Database, Cloudflare Edge | Staging D1, Admin CMS | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `CONSOLIDATE` (Unifikasi schema payload) |
| `ORG-STF-009` | **Dimas (Semantic Placement Lead)** | Layout Integration | Verifikasi penempatan anchor gambar dan eliminasi visual dekoratif liar | Aturan semantic placement visual | `src/lib/editorial/semantic-segmentation.ts` | Layout Lead | Article Heading Anchors | Reader Renderer | `VERIFIED_OPERATIONAL` | `MEDIUM_P2` | `KEEP` |
| `ORG-STF-010` | **Tara (Distribution & Social Lead)** | Distribution | Adaptasi naskah panjang menjadi micro-content media sosial terarah | Meta Graph API Client & Cryptographic Vault | `src/lib/social/` | Social Media Lead | Approved Article HTML | Meta Threads, Instagram | `PARTIAL` (Vault Ready, Auto Off) | `LOW_P3` | `DEFER` (Fokus editorial inti dahulu) |
| `ORG-STF-011` | **Jefry (Product Quality Auditor)** | Quality Audit | Evaluasi konsistensi terminologi review produk komersial | Model audit leksikal & verdict ban | `src/lib/editorial/jev-quality-supervision.ts` | Chief Auditor | Canonical Product Terminology | Rina, Chief Editor | `EXPERIMENTAL` (Advisory Only) | `LOW_P3` | `SIMPLIFY` |

---

## 3. Katalog Lengkap Domain B: Editorial

| Resource ID | Name | Purpose | Current Implementation | Source Location | Dependencies | Status | Criticality | Rec. Action |
|---|---|---|---|---|---|---|---|---|
| `EDT-PLN-001` | **Reader-Focused Editorial Planner** | Menyusun outline per seksi, search intent, dan sudut pandang editorial dari topic input | Fungsi `compileEditorialBrief()` | `src/lib/editorial/editorial-planner.ts` | Evidence Pack, Family Classifier | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `REFACTOR` (Hapus hardcode atap/japandi) |
| `EDT-CLS-002` | **Family Classifier** | Mengelompokkan jenis artikel ke dalam kategori editorial | Fungsi `detectEditorialArticleFamily()` | `src/lib/editorial/editorial-planner.ts:229` | Substring keyword matching | `PARTIAL` (Cacat Klasifikasi) | `CRITICAL_P0` | `REDESIGN` (Ganti Zod Archetype Resolver) |
| `EDT-EVD-003` | **Evidence Pack & Claim Ledger** | Pengemasan bukti riset terverifikasi dan pemisahan klaim fakta vs heuristik | Skema `EvidencePackInput`, `ClaimSelectionLedger` | `src/lib/article/human-quality.ts` | Riset primer Irwan | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Pilar Kebenaran Naskah) |
| `EDT-KNO-004` | **Master Editorial Knowledge** | Kamus terminologi kanonikal bahasa Indonesia, larangan vonis, dan anti-translationese | Objek konstanta TypeScript | `src/lib/article/editorial-knowledge.ts` | Pedoman Bahasa Indonesia | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` |
| `EDT-WRT-005` | **Joko Prompt Builder** | Merakit prompt sistem dan prompt pengguna untuk pemanggilan LLM penulisan | Modul `buildJokoPrompt()` (ESM) | `src/lib/editorial/joko-prompt-builder.ts` | Editorial Brief, Evidence Pack | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `SIMPLIFY` (Hapus legacy domain leak) |
| `EDT-VOI-006` | **Nadia Voice L4 Evaluator** | Memeriksa kepatuhan suara redaksi hangat, bersahaja, dan ritme paragraf pendek | Evaluator heuristik teks | `src/lib/editorial/nadia-voice-l4.ts` | Teks artikel naskah | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` |
| `EDT-CST-007` | **Local Human Casting Policy v1.0** | Menjamin representasi manusia khas Indonesia/Asia Tenggara dan melarang default Caucasian | Modul `local-human-casting-policy.ts` | `src/lib/editorial/local-human-casting-policy.ts` | Budi Engine, Nadia Storyboard | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` |

---

## 4. Katalog Lengkap Domain C: Media

| Resource ID | Name | Purpose | Current Implementation | Source Location | Dependencies | Status | Criticality | Rec. Action |
|---|---|---|---|---|---|---|---|---|
| `MED-ADP-001` | **Kling Omni Provider Adapter** | Integrasi API Kling Image 3.0 Omni (`kling-v3-omni`), mode single & series | Kelas `KlingImageProviderAdapter` | `src/lib/media/kling-image-adapter.ts` | Kling API Secret | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Primary Production Adapter) |
| `MED-ADP-002` | **Fal.ai Seedream Adapter** | Integrasi API Fal.ai Seedream 5.0 Pro untuk benchmark visual | Kelas `FalImageAdapter` | `src/lib/media/fal-image-adapter.ts` | Fal.ai API Secret | `VERIFIED_OPERATIONAL` | `MEDIUM_P2` | `KEEP` (Secondary Benchmark Adapter) |
| `MED-ADP-003` | **Cloudflare Workers AI Adapter** | Integrasi model diffusion lokal di edge Cloudflare (Flux/SDXL) | Kelas `CloudflareAiImageAdapter` | `src/lib/media/cloudflare-ai-image-adapter.ts` | CF Account AI Binding | `EXPERIMENTAL` | `LOW_P3` | `DEFER` (Kualitas di bawah standar editorial) |
| `MED-ADP-004` | **OpenAI DALL-E Adapter** | Adapter DALL-E 3 warisan rilis awal | Kelas `OpenAiImageAdapter` | `src/lib/media/openai-image-adapter.ts` | OpenAI API Secret | `DEPRECATED` | `LOW_P3` | `RETIRE` (Ditinggalkan demi photorealism) |
| `MED-LCK-005` | **House Identity Profile Engine** | Penguncian arsitektur ruangan, material kabinet, dan pencahayaan agar foto konsisten | Modul `house-identity.ts` | `src/lib/editorial/house-identity.ts` | Cover Image Anchor | `PARTIAL` (Overfitting Dapur) | `CRITICAL_P0` | `REFACTOR` (Buat dinamis per tipe ruangan) |
| `MED-STB-006` | **Nadia Visual Storyboard** | Perancangan alokasi visual artikel (1 Cover + 3 Inline) berbasis heading anchor | Modul `nadia-visual-storyboard.ts` | `src/lib/editorial/nadia-visual-storyboard.ts` | Article AST, House Identity | `PARTIAL` (Hardcode Kitchen) | `CRITICAL_P0` | `REFACTOR` (Hubungkan ke Archetype Matrix) |
| `MED-WTR-007` | **Canonical Watermark Pipeline** | Menanamkan teks watermark kanonikal `rancangloka.com` pada derivative WebP | Sharp pipeline engine | `src/lib/watermark/` | Node Sharp, TrueType Font | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Proteksi Hak Cipta Publik) |
| `MED-STR-008` | **Private Canonical Master Vault** | Penyimpanan file PNG asli tanpa URL publik | Local disk + Cloudflare R2 Private Bucket | `storage/masters/`, R2 `masters/` | Cloudflare R2 Binding | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Pencegahan Kebocoran Master) |
| `MED-DER-009` | **Public WebP Derivative Delivery** | Penyajian file WebP ber-watermark untuk reader web & Google Images | R2 Public Staging / Cloudflare CDN | `/media/articles/...` | Cloudflare Workers Route | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` |
| `MED-EXT-010` | **LokaMedia Chrome Extension** | Companion tools untuk inspeksi, capture manual, dan otentikasi perangkat media | Chrome Manifest V3 Extension | `extensions/lokamedia/` | Chrome Browser API | `VERIFIED_OPERATIONAL` | `MEDIUM_P2` | `SIMPLIFY` (Pertahankan mode pasif/inspeksi) |

---

## 5. Katalog Lengkap Domain D: Engineering & Platform

| Resource ID | Name | Purpose | Current Implementation | Source Location | Dependencies | Status | Criticality | Rec. Action |
|---|---|---|---|---|---|---|---|---|
| `ENG-COR-001` | **Astro SSR Web Application** | Frontend publik, reader layout, responsive image, dan panel admin | Astro v7.3.3 SSR Mode | `src/pages/`, `src/layouts/` | Node.js / CF Workers | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Core Platform) |
| `ENG-EDG-002` | **Cloudflare Workers Edge Adapter** | Edge runtime serverless untuk eksekusi Astro di 300+ lokasi global | `@astrojs/cloudflare` | `wrangler.toml` | Cloudflare Workers Runtime | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` |
| `ENG-DAT-003` | **Cloudflare D1 Database** | Database relasional SQLite di edge untuk artikel, metadata, log audit, receipts | Cloudflare D1 `DB` binding | `rancangloka-db-staging` | Cloudflare D1 Engine | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` |
| `ENG-OBJ-004` | **Cloudflare R2 Storage** | Object storage untuk master privat dan aset publik terdistribusi | Cloudflare R2 `MEDIA_BUCKET` | `rancangloka-media-staging` | Cloudflare R2 Engine | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` |
| `ENG-SFT-005` | **Safety & Publication Engine** | Pengendali keselamatan: Circuit Breaker, Kill Switch darurat, Rate Limiter | Modul `src/lib/safety/` | `src/lib/safety/`, `src/lib/publication/` | In-memory state / D1 ledger | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Non-Overridable Invariants) |
| `ENG-ING-006` | **HMAC Ingestion API Gateway** | Webhook penerima draf artikel otomatis dari pipeline Hermes luar | Endpoint `/api/internal/v1/hermes-ingest` | `src/pages/api/internal/v1/hermes-ingest.ts` | Secret HMAC Key, D1 DB | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `SIMPLIFY` (Perketat schema Zod) |
| `ENG-ADM-007` | **CMS Admin & Reader Preview** | Dashboard kurasi editorial, inspeksi pratinjau artikel, dan kendali publikasi | Halaman `/admin/preview/[slug]` | `src/pages/admin/` | Astro Admin Session, D1 | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` (Single Human Approval Interface) |
| `ENG-MC-008` | **Mission Control & Pixel Office** | Dashboard telemetri aktivitas agen dan visualisasi spatial pergerakan staf | 24 modul TypeScript + Sprite UI | `src/lib/mission-control/` | Canvas / SVG DOM | `VERIFIED_OPERATIONAL` | `LOW_P3` | `SIMPLIFY` (Isolasi agar tidak membebani SSR) |

---

## 6. Katalog Lengkap Domain E: Operations & Runtime

| Resource ID | Name | Purpose | Current Implementation | Source Location | Dependencies | Status | Criticality | Rec. Action |
|---|---|---|---|---|---|---|---|---|
| `OPS-EU-001` | **Hermes EU Container Runtime** | Lingkungan daemon agen di SumoPod EU (Node v26.12.1, Python venv) | Container Docker + `s6-overlay` | Remote SumoPod Container | SumoPod API, SSH Bridge | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` (Primary Autonomous Runner) |
| `OPS-RUN-002` | **Autonomous Editorial Pipeline Runner** | Skrip orkestrasi batch penulisan naskah (Irwan $\rightarrow$ Joko $\rightarrow$ Nadia $\rightarrow$ Rina $\rightarrow$ Sari) | Skrip Node.js mandiri | `scripts/content-bootstrap/` | Local filesystem / Env | `PARTIAL` (Ad-hoc CLI params) | `HIGH_P1` | `CONSOLIDATE` (Unifikasi CLI arguments) |
| `OPS-LOG-003` | **Run Ledger & Execution Provenance** | Pencatatan riwayat siklus eksekusi artikel, task ID, hash konten, dan biaya | Read-model JSON & D1 receipts | `public/experimental-media/*provenance.json` | Filesystem / D1 | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` |
| `OPS-REC-004` | **Replay & Idempotency Controller** | Kemampuan memproses ulang draf dari disk lokal kontainer tanpa biaya AI baru | Parameter `--replay` pada runner | Runner script CLI flags | Local disk draft cache | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` (Penghemat Biaya Krusial) |
| `OPS-SCR-005` | **Historical Verification Scripts** | Kumpulan 308 skrip pengujian verifikasi ad-hoc historis | Direktori `scripts/test-*.js` | `scripts/` | Node.js Test Runner | `DEPRECATED_ACCUMULATION` | `MEDIUM_P2` | `CONSOLIDATE` (Arsipkan ke `scripts/archive/`) |

---

## 7. Katalog Lengkap Domain F: Distribution & Business

| Resource ID | Name | Purpose | Current Implementation | Source Location | Dependencies | Status | Criticality | Rec. Action |
|---|---|---|---|---|---|---|---|---|
| `DIS-SEO-001` | **Canonical SEO & Sitemap Engine** | Pembuatan sitemap news, RSS feed, schema org JSON-LD, dan robots.txt | Astro endpoint sitemap & RSS | `src/pages/sitemap.xml.ts`, `rss.xml.ts` | D1 Published Articles | `VERIFIED_OPERATIONAL` | `CRITICAL_P0` | `KEEP` |
| `DIS-LNK-002` | **Semantic Internal Link Engine V1** | Penyisipan tautan internal artikel secara kontekstual berbasis graf semantik | Modul internal link analyzer | `src/lib/internal-link/` | D1 Article Taxonomy | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` |
| `DIS-PDE-003` | **Product Decision Engine (PDE-1)** | Evaluasi objektif spesifikasi material/produk untuk panduan keputusan pembaca | Modul PDE data contract & evaluator | `src/lib/product-decision/` | D1 Decision Models | `VERIFIED_OPERATIONAL` (Shadow) | `MEDIUM_P2` | `KEEP` |
| `DIS-REV-004` | **Canonical Product Review Knowledge** | Penegakan leksikon review netral dan pelarangan vonis mutlak komersial | Modul kamus review produk | `src/lib/product-review/` | Master Knowledge Base | `VERIFIED_OPERATIONAL` | `HIGH_P1` | `KEEP` |
| `DIS-SOC-005` | **Meta Social Auto-Publisher** | Distribusi ringkasan artikel ke Facebook/Threads via Meta Graph API | Provider Meta + Credential Vault | `src/lib/social/` | Meta API Key (Vaulted) | `PARTIAL` (Auto Off) | `LOW_P3` | `DEFER` (Jaga tetap non-aktif hingga scale) |
