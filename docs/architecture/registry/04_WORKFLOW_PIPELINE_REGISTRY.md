# 🔄 RancangLoka — Workflow & Pipeline Registry

**Versi Dokumen:** 1.0.0 (Baseline Git `657f2c6`)  
**Status:** Canonical Workflow Catalog  
**Tujuan:** Memetakan alur kerja end-to-end, state machine, titik intervensi manusia, kontrak masukan/keluaran, dan mekanisme retry idempotensi di seluruh siklus hidup artikel RancangLoka.

---

## 1. Peta Alur Kerja End-to-End Terpadu

```mermaid
flowchart TD
    subgraph STAGE_1["Fase 1: Riset & Perencanaan (Irwan & SEON)"]
        W1["WF-EDT-01: Research & Evidence Acquisition"] -->|EvidencePack + AuthorSafeClaims| W2["WF-EDT-02: Article Planning & Drafting"]
    end

    subgraph STAGE_2["Fase 2: Penulisan & Visual Storyboard (Joko & Nadia)"]
        W2 -->|Raw Markdown Draft| W3["WF-EDT-03: Reader Voice & Storyboard"]
        W3 -->|Visual Storyboard Briefs| W4["WF-MED-01: Visual Prompt & Generation"]
    end

    subgraph STAGE_3["Fase 3: Produksi Media & QA Deterministik (Budi, Rina & Sari)"]
        W4 -->|Raw Master PNG| W5["WF-MED-02: Watermark & Derivative Pipeline"]
        W3 & W5 -->|Draft + Derivative WebP| W6["WF-QA-01: Deterministic QA Gate"]
    end

    subgraph STAGE_4["Fase 4: Ingest Staging & Otoritas Owner (Sari & Owner)"]
        W6 -->|Approved Package| W7["WF-PUB-01: HMAC Ingest & Staging Binding"]
        W7 -->|Staging D1 (DRAFT)| W8["WF-PUB-02: Human Final Approval (Owner)"]
        W8 -->|Owner Decision: ACCEPT| W9["Atomic Production Publication"]
        W8 -.->|Owner Decision: REVISE| W3
        W8 -.->|AUTO_PUBLISH = OFF| W7
    end
```

---

## 2. Rincian Registri Alur Kerja Kanonikal

### WF-EDT-01: Research & Evidence Acquisition
* **WORKFLOW_ID:** `WF-EDT-01`
* **Trigger:** Input topik baru dari Editorial Calendar atau instruksi CLI (`--topic`).
* **Input Contract:** Topic string, requested title, intent profile.
* **Output Contract:** `EvidencePackInput` (JSON terstruktur: `author_safe_claims`, `prohibited_claims`, SNI references, source passages).
* **Owner:** Irwan (Lead Structural Engineer).
* **Executor:** `src/lib/editorial/irwan-research-runtime.ts` via Node.js runtime.
* **Participating Staff:** Irwan, SEON.
* **States & Transitions:** `TOPIC_RECEIVED` $\rightarrow$ `DISCOVERY_QUERY` $\rightarrow$ `PASSAGE_EXTRACTION` $\rightarrow$ `PROVENANCE_VERIFIED` $\rightarrow$ `EVIDENCE_PACK_SEALED`.
* **Applicable Policies:** `POL-EDT-01` (Evidence-First), `POL-SEC-04` (Monetary Silence).
* **Failure Behavior:** Jika sumber primer tidak mencukupi, workflow berhenti dengan status `INSUFFICIENT_EVIDENCE`.
* **Retry / Idempotency:** Deterministic hash berdasarkan topic string; hasil ekstraksi di-cache di disk lokal.
* **Human Intervention:** Nol (Otomatis deterministik).
* **Observability:** Telemetri log `evidence_pack_id`, jumlah klaim lolos/tolak.

---

### WF-EDT-02: Article Planning & Drafting
* **WORKFLOW_ID:** `WF-EDT-02`
* **Trigger:** Selesainya `WF-EDT-01` dengan status `EVIDENCE_PACK_SEALED`.
* **Input Contract:** `EditorialBrief`, `EvidencePackInput`, `JokoVisitorContextInput`.
* **Output Contract:** Markdown draft (`content_md`) memuat sub-heading, tanpa metadata frontmatter bocor, paragraf $\le 60$ kata.
* **Owner:** Joko (Principal Writer).
* **Executor:** `src/lib/editorial/joko-prompt-builder.ts` + SumoPod API (`gpt-6-luna`).
* **Participating Staff:** Joko, Editorial Planner.
* **States & Transitions:** `BRIEF_COMPILED` $\rightarrow$ `PROMPT_ASSEMBLED` $\rightarrow$ `LLM_INVOKED` $\rightarrow$ `STREAM_COMPLETE` $\rightarrow$ `DRAFT_PERSISTED`.
* **Applicable Policies:** `POL-EDT-02` (Zero 'Anda'), `POL-EDT-03` (Short Paragraph Rule).
* **Failure Behavior:** HTTP 429/500 dari SumoPod API memicu exponential backoff retry (maksimal 3 kali). Jika gagal total, fallback ke disk cache lokal.
* **Retry / Idempotency:** Menggunakan parameter `--replay` untuk membaca naskah dari disk tanpa pemanggilan AI berbayar baru ($0 spend).
* **Human Intervention:** Nol pada tahap draft awal.
* **Observability:** Input/output token usage, run duration ms, model response latency.

---

### WF-EDT-03: Reader Voice & Visual Storyboard
* **WORKFLOW_ID:** `WF-EDT-03`
* **Trigger:** Tersedianya naskah draf Markdown dari `WF-EDT-02`.
* **Input Contract:** Naskah draf mentah, House Identity Profile.
* **Output Contract:** Naskah terpoles (`nadia-l4-polish`), objek `VisualStoryboard` (1 Cover + 3 Inline slot briefs terikat heading slug).
* **Owner:** Nadia (Audience & Visual Story Editor).
* **Executor:** `src/lib/editorial/nadia-voice-l4.ts` & `src/lib/editorial/nadia-visual-storyboard.ts`.
* **Participating Staff:** Nadia.
* **States & Transitions:** `DRAFT_INSPECTED` $\rightarrow$ `VOICE_SCORED` $\rightarrow$ `HEADING_ANCHORS_EXTRACTED` $\rightarrow$ `SLOTS_ASSIGNED` $\rightarrow$ `STORYBOARD_SEALED`.
* **Applicable Policies:** `POL-VIS-01` (Photo-First v1.1), `POL-VIS-02` (Zero Decorative Slop).
* **Failure Behavior:** Jika heading naskah tidak mencukupi untuk 3 inline slots, storyboard menyesuaikan ke jumlah heading valid tanpa merusak format.
* **Retry / Idempotency:** Deterministik murni; input naskah identik selalu menghasilkan storyboard hash identik.
* **Human Intervention:** Review editorial opsional jika skor suara pembaca < 80/100.
* **Observability:** Storyboard provenance hash, total visual slots declared.

---

### WF-MED-01: Visual Prompt Assembly & Generation
* **WORKFLOW_ID:** `WF-MED-01`
* **Trigger:** Persetujuan otorisasi Owner atas kuota gambar yang diajukan (Preflight Approval).
* **Input Contract:** `VisualStoryboard`, `HouseIdentityProfile`, `HumanCastingSpec`, authorized budget cap.
* **Output Contract:** Master PNG asli (`2720x1536`), Kling Task ID, receipt pengeluaran kuota.
* **Owner:** Budi (Prompt Engineer).
* **Executor:** `src/lib/editorial/budi-prompt-engine.ts` + `KlingImageProviderAdapter`.
* **Participating Staff:** Budi.
* **States & Transitions:** `PREFLIGHT_VERIFIED` $\rightarrow$ `PROMPT_COMPILED` $\rightarrow$ `KLING_SUBMITTED` $\rightarrow$ `POLLING_COMPLETED` $\rightarrow$ `MASTER_SAVED_LOCAL` $\rightarrow$ `MASTER_BACKED_UP_R2`.
* **Applicable Policies:** `POL-VIS-03` (Local Human Casting), `POL-VIS-05` (Private Master Isolation).
* **Failure Behavior:** Polling timeout (code 1201 / net timeout) memicu pembacaan task recovery via task ID tanpa pemanggilan paid baru.
* **Retry / Idempotency:** Dilarang melakukan paid retry otomatis tanpa otorisasi Owner. Task ID disimpan untuk pemulihan hasil asinkron.
* **Human Intervention:** **WAJIB:** Otorisasi batas kuota Kling sebelum pengiriman request API berbayar.
* **Observability:** Task ID, unit terpakai (8 unit per gambar 2K), byte size, entropy, sha256 master.

---

### WF-MED-02: Watermark & Derivative Pipeline
* **WORKFLOW_ID:** `WF-MED-02`
* **Trigger:** Tersimpannya master PNG asli di `storage/masters/`.
* **Input Contract:** Master PNG asli, teks watermark kanonikal `rancangloka.com`.
* **Output Contract:** File WebP terkompresi (~250–300 KB) dengan teks watermark di sudut kanan bawah, terunggah ke Cloudflare R2 Staging.
* **Owner:** Sari / Media Lead.
* **Executor:** `src/lib/watermark/` (Sharp Node.js Engine).
* **Participating Staff:** Sari.
* **States & Transitions:** `MASTER_INGESTED` $\rightarrow$ `DIMENSIONS_VALIDATED` $\rightarrow$ `TEXT_WATERMARK_APPLIED` $\rightarrow$ `WEBP_ENCODED` $\rightarrow$ `R2_STAGING_UPLOADED`.
* **Applicable Policies:** `POL-VIS-04` (Canonical Text Watermarking).
* **Failure Behavior:** Gagal encode memicu abort; master privat tetap utuh.
* **Retry / Idempotency:** Exactly-once overwrite berbasis sha256; nama file deterministik.
* **Human Intervention:** Nol (Otomatis deterministik).
* **Observability:** Ukuran byte WebP, HTTP 200 verification URL di R2 Staging.

---

### WF-QA-01: Deterministic Factual QA Gate
* **WORKFLOW_ID:** `WF-QA-01`
* **Trigger:** Draf naskah dan derivative visual telah siap dipasangkan.
* **Input Contract:** Markdown naskah, `ClaimSelectionLedger`, public WebP derivatives.
* **Output Contract:** `QualityReviewResult` (`PASS` atau `REWRITE_REQUIRED` + `StructuredRewriteBrief`).
* **Owner:** Rina (Truth Reviewer).
* **Executor:** `src/lib/editorial/visual-quality-reviewer.ts`.
* **Participating Staff:** Rina, Nadia.
* **States & Transitions:** `PACKAGE_RECEIVED` $\rightarrow$ `FACT_ENTAILMENT_AUDIT` $\rightarrow$ `VERDICT_BAN_AUDIT` $\rightarrow$ `PARAGRAPH_AUDIT` $\rightarrow$ `GATE_DECISION`.
* **Applicable Policies:** `POL-EDT-01` (Evidence-First), `POL-EDT-04` (Verdict Ban), `POL-QA-01` (Zero Synthetic Approval).
* **Failure Behavior:** Pelanggaran fakta menghentikan publikasi dan mengirim `StructuredRewriteBrief` kembali ke Joko untuk perbaikan terarah.
* **Retry / Idempotency:** Evaluasi deterministik murni (rule-based).
* **Human Intervention:** Nol (Gerbang otomatis).
* **Observability:** Daftar pelanggaran spesifik (baris, klaim yang melanggar).

---

### WF-PUB-01: HMAC Ingestion & Staging Binding
* **WORKFLOW_ID:** `WF-PUB-01`
* **Trigger:** Lolosnya `WF-QA-01` dari Rina.
* **Input Contract:** Canonical Ingest Payload (title, slug, content_md, featured_image, inline_attachments, hmac_signature).
* **Output Contract:** Record artikel di Cloudflare D1 Staging dengan status **`draft`**, binding media terverifikasi, receipt ingest tersimpan.
* **Owner:** Sari (Operations).
* **Executor:** `src/pages/api/internal/v1/hermes-ingest.ts`.
* **Participating Staff:** Sari.
* **States & Transitions:** `HMAC_VERIFIED` $\rightarrow$ `IDEMPOTENT_UPSERT` $\rightarrow$ `ATTACHMENTS_BOUND` $\rightarrow$ `D1_COMMITTED` $\rightarrow$ `RECEIPT_LOGGED`.
* **Applicable Policies:** `POL-SEC-02` (Auto Publish OFF), `POL-PUB-01` (Draft Invariant).
* **Failure Behavior:** HMAC tidak cocok mengembalikan HTTP 401; schema invalid mengembalikan HTTP 422; slug collision ditangani dengan safe upsert idempotensi.
* **Retry / Idempotency:** Menggunakan `source_article_id` untuk pembaruan tepat-satu-kali (no duplicate records).
* **Human Intervention:** Nol (Otomatis aman; status tetap DRAFT).
* **Observability:** D1 row ID, ingest receipt hash, execution latency ms.

---

### WF-PUB-02: Human Final Approval (Owner Authority)
* **WORKFLOW_ID:** `WF-PUB-02`
* **Trigger:** Draf artikel berstatus `draft` di Staging D1 dan siap diperiksa di panel admin `/admin/preview/[slug]`.
* **Input Contract:** Pratinjau Reader CMS aktif, halaman review visual 4 panel, audit telemetri Jev.
* **Output Contract:** Mutasi status artikel D1 dari `draft` menjadi `published`, timestamp `published_at` terikat permanen, cache edge ter-invaliasi.
* **Owner:** Human Chief Editor / Owner.
* **Executor:** Modal approval manual di antarmuka web CMS `/admin/posts`.
* **Participating Staff:** Owner (Tunggal).
* **States & Transitions:** `PREVIEW_INSPECTED` $\rightarrow$ `VISUAL_VERIFIED` $\rightarrow$ `OWNER_CLICK_APPROVE` $\rightarrow$ `FIRST_ARTICLE_GATE_CHECK` $\rightarrow$ `ATOMIC_PUBLISHED`.
* **Applicable Policies:** `POL-SEC-03` (Human Approval Boundary), `POL-GLB-01` (First Article Gate 13 Kriteria).
* **Failure Behavior:** Jika Owner menolak, artikel tetap berstatus `draft` dengan catatan revisi di admin dashboard.
* **Retry / Idempotency:** Transaksi atomik D1 berotentikasi sesi admin; tidak dapat dipicu dua kali.
* **Human Intervention:** **100% MUTLAK (THE SOLE DECISION MAKER).**
* **Observability:** Audit log `approved_by: "Owner"`, timestamp `published_at`, Cloudflare CDN cache purge receipt.
