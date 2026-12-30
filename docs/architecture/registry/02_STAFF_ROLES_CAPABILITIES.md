# 👥 RancangLoka — Staff Roles, Capabilities & Responsibility Matrix (RACI)

**Versi Dokumen:** 1.0.0 (Baseline Git `657f2c6`)  
**Status:** Canonical Staff Directory  
**Tujuan:** Mendefinisikan secara ketat identitas, wewenang, batasan, dependensi model, dan matriks tanggung jawab RACI untuk seluruh entitas agen dan staf manusia di ekosistem RancangLoka.

---

## 1. Direktori Profil Staf Kanonikal

### STF-01: JEV (Chief Decision Officer)
* **STAFF_ID:** `ORG-STF-001`
* **Department:** *Office of Editorial Governance & Risk*
* **Role:** Chief Decision Officer & Independent Quality Auditor.
* **Mission:** Memberikan penilaian risiko publikasi, kebutuhan review manusia, dan rekomendasi aksi berikutnya secara objektif tanpa bias editorial.
* **Skills / Capabilities:** `DECISION_EVALUATION`, `RISK_SCORING`, `SHADOW_MONITORING`.
* **Inputs:** Metadata faktual artikel ringkas (status validasi, jumlah referensi, status gambar, slug unik) — **Dilarang menerima naskah penuh (Minimal State Principle)**.
* **Outputs:** JSON Decision Object: `nextAction` (`continue` | `revise` | `human_review` | `stop`), `needsHumanReview` ($0.0 - 1.0$), `publicationRisk` (`very_low` | `low` | `medium` | `high` | `critical`).
* **Assigned Workflows:** `WF-GOV-01` (Publication Risk Gate).
* **Required SOPs:** `SOP-GOV-01` (Zero Authority Shadow Protocol).
* **Applicable Policies:** `POL-SEC-02` (Minimal State Policy), `POL-SEC-03` (Zero Authority Invariant).
* **Executor Implementation:** Modul TypeScript `src/lib/decision/decision-engine.ts`.
* **AI Model / Provider:** `typesafe/jev-1.13` (Snapshot: `20260917`) via OpenRouter Decisions API.
* **Tools & Permissions:** Read-only metadata query. Dilarang mengubah status D1 atau menerbitkan artikel.
* **Decision Authority:** **0 (Nol Mutlak — Advisory Only).** Rekomendasi Jev tidak boleh menahan atau menerbitkan artikel.
* **Escalation Destination:** Chief Editor / Owner.
* **Operational Status:** `VERIFIED_OPERATIONAL` (Strictly Shadow Mode `JEV_MODE=shadow`).

---

### STF-02: Irwan (Structural & Evidence Lead)
* **STAFF_ID:** `ORG-STF-003`
* **Department:** *Research, Standards & Building Physics*
* **Role:** Lead Structural Engineer & Technical Evidence Curator.
* **Mission:** Mengumpulkan, memvalidasi, dan mengurasi fakta teknis, standar SNI, batasan fisika bangunan, dan klaim empiris agar artikel 100% akurat secara ilmiah.
* **Skills / Capabilities:** `SOURCE_ACQUISITION`, `EVIDENCE_GROUNDING`, `SNI_CALIBRATION`, `CLAIM_TAXONOMY_AUDIT`.
* **Inputs:** Topic brief, keyword pencarian, dokumen SNI, literatur riset open-access.
* **Outputs:** `EvidencePackInput` yang memuat `AuthorSafeClaims` (klaim yang boleh dikutip secara numerik), `ProhibitedClaims` (klaim terlarang/salah), dan ringkasan fisika bangunan.
* **Assigned Workflows:** `WF-EDT-01` (Research & Evidence Acquisition).
* **Required SOPs:** `SOP-EDT-01` (Evidence Grounding & Source Traceability), `SOP-EDT-02` (Monetary Silence Verification).
* **Applicable Policies:** `POL-EDT-01` (Evidence-First Policy), `POL-SEC-01` (Monetary Silence).
* **Executor Implementation:** `src/lib/editorial/irwan-research-runtime.ts` dan modul kurasi bukti.
* **AI Model / Provider:** Deterministic parsing + Open-Web Research API (Brave/Perplexity fallback).
* **Tools & Permissions:** Search API query, document parser.
* **Decision Authority:** Otoritas mutlak atas penetapan fakta yang aman ditulis (`AuthorSafeClaims`).
* **Escalation Destination:** Chief Editor.
* **Operational Status:** `VERIFIED_OPERATIONAL`.

---

### STF-03: Joko (Principal Content Writer)
* **STAFF_ID:** `ORG-STF-004`
* **Department:** *Editorial & Content Authoring*
* **Role:** Lead Editorial Writer.
* **Mission:** Menulis naskah editorial panjang (800–1.500 kata) dalam bahasa Indonesia alami (*Conversational Editorial / Jakarta Editorial*), mengalir, mendalam, bebas jargon tanpa penjelasan, dan berpusat pada solusi pemilik rumah.
* **Skills / Capabilities:** `LONG_FORM_WRITING`, `CONVERSATIONAL_TONE`, `NATIVE_INDONESIAN_AUTHORING`, `TARGETED_REPAIR`.
* **Inputs:** `EditorialBrief`, `EvidencePackInput` (dari Irwan), `JokoVisitorContextInput` (pain point pembaca).
* **Outputs:** Naskah artikel utuh dalam format Markdown (`content_md`) terstruktur dengan sub-heading dan paragraf pendek $\le 60$ kata.
* **Assigned Workflows:** `WF-EDT-02` (Article Content Authoring).
* **Required SOPs:** `SOP-EDT-03` (Conversational Writing Guidelines), `SOP-EDT-04` (Short Paragraph Enforcement ED-PARA-01).
* **Applicable Policies:** `POL-EDT-02` (Anti-Slop & Anti-Translationese), `POL-EDT-03` (Zero 'Anda' Invariant).
* **Executor Implementation:** `src/lib/editorial/joko-prompt-builder.ts` dieksekusi via runner Node.js di container Hermes EU.
* **AI Model / Provider:** `gpt-6-luna` via SumoPod API (`SUMOPOD_API_KEY`).
* **Tools & Permissions:** LLM API execution. Dilarang mengarang angka di luar `AuthorSafeClaims`.
* **Decision Authority:** Otoritas kreatif penulisan naskah (draf awal).
* **Escalation Destination:** Nadia (Audience Editor).
* **Operational Status:** `VERIFIED_OPERATIONAL`.

---

### STF-04: Nadia (Audience & Visual Story Editor)
* **STAFF_ID:** `ORG-STF-005`
* **Department:** *Audience Voice & Visual Storytelling*
* **Role:** Audience & Language Editor, Visual Story Editor.
* **Mission:** Menguji keselarasan naskah dengan kebutuhan pembaca umum rumah tinggal, menghapus jargon kaku, serta merancang storyboard visual editorial (1 Cover + 3 Inlines) yang edukatif dan terikat pada heading.
* **Skills / Capabilities:** `READER_VOICE_QA`, `STORYBOARD_DESIGN`, `EDUCATIONAL_TAKEAWAY_SPEC`, `HUMAN_CASTING_OVERSIGHT`.
* **Inputs:** Naskah draf dari Joko (`content_md`), House Identity Profile.
* **Outputs:** Naskah terpoles (`nadia-l4-polish`), objek `VisualStoryboard` (Cover + 3 slot inline dengan caption intent & alt text).
* **Assigned Workflows:** `WF-EDT-03` (Voice Review & Storyboard Composition).
* **Required SOPs:** `SOP-EDT-05` (Reader Voice Review), `SOP-VIS-01` (Photo-First Storyboard Formulation).
* **Applicable Policies:** `POL-VIS-01` (Photo-First Policy v1.1), `POL-VIS-02` (Zero Decorative Slop).
* **Executor Implementation:** `src/lib/editorial/nadia-voice-l4.ts` dan `src/lib/editorial/nadia-visual-storyboard.ts`.
* **AI Model / Provider:** Heuristik deterministik TypeScript + evaluasi semantik terarah.
* **Tools & Permissions:** AST section parser, storyboard compiler. Otoritas publikasi = 0.
* **Decision Authority:** Hak veto terhadap draf yang kaku/dingin; penetapan alokasi slot visual.
* **Escalation Destination:** Rina (Truth Reviewer) & Chief Editor.
* **Operational Status:** `VERIFIED_OPERATIONAL`.

---

### STF-05: Budi (Prompt & Visual Engineer)
* **STAFF_ID:** `ORG-STF-006`
* **Department:** *Visual Production & Media Engineering*
* **Role:** Visual Prompt Engineer & Diffusion Controller.
* **Mission:** Menerjemahkan brief visual dari Nadia menjadi instruksi prompt sinematik photorealistic untuk provider diffusion (Kling Omni/Seedream), mengunci House Identity Profile dan kebijakan Local Human Casting.
* **Skills / Capabilities:** `DEEP_PROMPT_ENGINEERING`, `HOUSE_IDENTITY_INJECTION`, `NEGATIVE_CONSTRAINT_COMPILATION`, `DIFFUSION_PARAMETER_TUNING`.
* **Inputs:** `VisualStoryboard` dari Nadia, `HouseIdentityProfile`, `HumanCastingSpec`.
* **Outputs:** Positif & Negatif prompt payload per slot gambar, spesifikasi rig kamera, parameter rasio aspek.
* **Assigned Workflows:** `WF-MED-01` (Visual Prompt Assembly & Provider Dispatch).
* **Required SOPs:** `SOP-VIS-02` (House Identity Lock v1.2), `SOP-VIS-03` (Physical Rig Framing).
* **Applicable Policies:** `POL-VIS-03` (Local Human Casting Policy v1.0), `POL-VIS-04` (Text-Free Imagery).
* **Executor Implementation:** `src/lib/editorial/budi-prompt-engine.ts`.
* **AI Model / Provider:** Algoritmik deterministik TypeScript.
* **Tools & Permissions:** Mengirim request generasi ke Image Provider Adapter.
* **Decision Authority:** Otoritas formulasi parameter teknis visual.
* **Escalation Destination:** Visual Reviewer / Nadia.
* **Operational Status:** `VERIFIED_OPERATIONAL`.

---

### STF-06: Rina (Truth & Consistency Reviewer)
* **STAFF_ID:** `ORG-STF-007`
* **Department:** *Quality Assurance & Editorial Fact-Checking*
* **Role:** Lead Truth Reviewer & Final Editorial Gatekeeper.
* **Mission:** Memastikan draf 100% patuh pada bukti Irwan, tidak memuat klaim tanpa dasar, tidak melanggar monetary silence, tidak memberikan vonis produk sepihak, dan memenuhi aturan tipografi kanonikal.
* **Skills / Capabilities:** `DETERMINISTIC_FACTCHECK`, `VERDICT_BAN_ENFORCEMENT`, `PARAGRAPH_AUDIT`, `VISUAL_SEMANTIC_GATE`.
* **Inputs:** Naskah terpoles dari Nadia, `EvidencePackInput`, `ClaimSelectionLedger`, visual candidates.
* **Outputs:** `QualityReviewResult` (`PASS` | `REWRITE_REQUIRED`), `StructuredRewriteBrief` jika gagal.
* **Assigned Workflows:** `WF-QA-01` (Deterministic Editorial Quality Gate).
* **Required SOPs:** `SOP-QA-01` (Factual Entailment Verification), `SOP-QA-02` (Verdict Prohibition Check).
* **Applicable Policies:** `POL-EDT-01` (Evidence-First), `POL-QA-01` (Zero Synthetic Approval Invariant).
* **Executor Implementation:** `src/lib/editorial/visual-quality-reviewer.ts` dan modul evaluasi QA.
* **AI Model / Provider:** Rule-based TypeScript deterministik (zero LLM drift).
* **Tools & Permissions:** Hak blokir draf melompat ke publikasi.
* **Decision Authority:** Hak veto mutlak atas kebenaran faktual naskah sebelum diajukan ke Owner.
* **Escalation Destination:** Chief Editor / Owner.
* **Operational Status:** `VERIFIED_OPERATIONAL`.

---

### STF-07: Sari (Production & Operations Desk)
* **STAFF_ID:** `ORG-STF-008`
* **Department:** *Publishing Operations & Infrastructure*
* **Role:** Publishing Desk Coordinator & Ingestion Controller.
* **Mission:** Mengemas naskah dan media yang telah lolos QA Rina menjadi paket ingest berautentikasi HMAC, mendaftarkannya ke Staging D1 sebagai DRAFT, dan mengelola run ledger.
* **Skills / Capabilities:** `HMAC_PACKAGING`, `EDGE_INGEST_DISPATCH`, `LEDGER_ACCOUNTING`, `PREVIEW_ORCHESTRATION`.
* **Inputs:** Naskah final terverifikasi, public derivative WebP ter-watermark, status review Rina.
* **Outputs:** HTTP Ingestion Request ke Cloudflare Staging, pencatatan receipt ingest, status artikel `DRAFT`.
* **Assigned Workflows:** `WF-PUB-01` (Draft Ingestion & Staging Binding).
* **Required SOPs:** `SOP-PUB-01` (HMAC Ingest Protocol), `SOP-PUB-02` (Idempotent Article Registration).
* **Applicable Policies:** `POL-PUB-01` (Auto Publish OFF), `POL-PUB-02` (Single Featured Slot).
* **Executor Implementation:** `src/lib/publication/publisher-service.ts` dan skrip runner ingest.
* **AI Model / Provider:** Deterministic TypeScript / Node.js.
* **Tools & Permissions:** Menulis ke Cloudflare D1 Staging via internal API HMAC.
* **Decision Authority:** Menolak paket ingest yang tidak memiliki hash valid atau melanggar envelope keselamatan.
* **Escalation Destination:** Technical Lead / Owner.
* **Operational Status:** `VERIFIED_OPERATIONAL`.

---

### STF-08: Human Chief Editor / Owner (Ultimate Authority)
* **STAFF_ID:** `ORG-HUM-001`
* **Department:** *Executive Leadership & Editorial Direction*
* **Role:** Owner, Publisher, Chief Editor.
* **Mission:** Pemegang otoritas tertinggi penerbitan publik, kurasi akhir visual arsitektural, dan penetapan kebijakan editorial media RancangLoka.
* **Skills / Capabilities:** `FINAL_PUBLICATION_APPROVAL`, `VISUAL_ACCEPTANCE_DECISION`, `POLICY_SANCTION`.
* **Inputs:** Pratinjau reader CMS di `/admin/preview/[slug]`, halaman review visual 4 panel, audit log Jev.
* **Outputs:** Mutasi status artikel dari `DRAFT` menjadi `PUBLISHED`, keputusan visual (`ACCEPTED` | `NEEDS_REVISION` | `REJECTED`).
* **Assigned Workflows:** `WF-PUB-02` (Human Final Approval & Publication Dispatch).
* **Required SOPs:** `SOP-HUM-01` (Owner Visual Inspection & Publication Release).
* **Applicable Policies:** `POL-SEC-04` (Human Approval Boundary Invariant).
* **Executor Implementation:** Antarmuka visual web `/admin/posts` dan modal approval berotentikasi sesi admin.
* **Tools & Permissions:** Hak tunggal mempublikasikan artikel ke publik dan mengotorisasi pengeluaran kuota berbayar.
* **Decision Authority:** **100% MUTLAK (THE ONLY PUBLICATION AUTHORITY).**
* **Escalation Destination:** None (Top of Hierarchy).
* **Operational Status:** `PRODUCTION_OPERATIONAL`.

---

## 2. Matriks Tanggung Jawab RACI Lengkap

* **R (Responsible):** Pelaksana tugas utama.
* **A (Accountable):** Pemilik akuntabilitas akhir (pemegang hak veto / persetujuan).
* **C (Consulted):** Memberikan masukan data / bukti / konteks.
* **I (Informed):** Menerima laporan hasil kerja.

| Tahapan Siklus Hidup Editorial | SEON | Irwan | Joko | Nadia | Budi | Rina | Sari | JEV | Owner |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **1. Topic & Intent Discovery** | **R** | C | I | C | I | I | I | I | **A** |
| **2. Technical Evidence & SNI Pack** | I | **R** | C | I | I | C | I | I | **A** |
| **3. Reader Brief & Section Planning** | C | C | C | C | I | C | I | I | **A** |
| **4. Long-form Drafting (Markdown)** | I | C | **R** | I | I | I | I | I | **A** |
| **5. Reader Voice & Tone Polish** | I | I | C | **R** | I | C | I | I | **A** |
| **6. Visual Storyboard Formulation** | I | C | I | **R** | C | C | I | I | **A** |
| **7. Prompt Rig & House Identity Lock** | I | I | I | C | **R** | C | I | I | **A** |
| **8. Image Generation & Master Storage** | I | I | I | I | **R** | I | C | I | **A** |
| **9. Watermark WebP Derivative Pipeline** | I | I | I | I | I | I | **R** | I | **A** |
| **10. Visual QA & Defect Inspection** | I | C | I | C | C | **R** | I | I | **A** |
| **11. Deterministic Factual QA Gate** | I | C | C | C | I | **R** | I | I | **A** |
| **12. Publication Risk Scoring (Shadow)** | I | I | I | I | I | I | I | **R** | **A** |
| **13. Staging Ingest & Reader Preview** | I | I | I | I | I | C | **R** | I | **A** |
| **14. Owner Final Visual & Content Review** | I | I | I | I | I | I | I | C | **R / A** |
| **15. Atomic Edge Publication Dispatch** | I | I | I | I | I | I | **R** | I | **A** |
| **16. SEO Verification & Sitemaps** | **R** | I | I | I | I | I | C | I | **A** |

---

## 3. Klasifikasi Kematangan Status Operasional Staf

```mermaid
pie title Distribusi Status Kematangan Staf RancangLoka
    "PRODUCTION_OPERATIONAL (Owner)" : 1
    "VERIFIED_OPERATIONAL (Irwan, Joko, Nadia, Budi, Rina, Sari, Jev, Dimas)" : 8
    "PARTIAL (SEON, Tara)" : 2
    "EXPERIMENTAL (Jefry)" : 1
    "PLANNED (Tebar Specialist)" : 1
```

* **Production Operational (1 Staf):** Owner (satu-satunya pengambil keputusan publikasi aktif).
* **Verified Operational (8 Staf):** Irwan, Joko, Nadia, Budi, Rina, Sari, JEV (shadow), Dimas. Seluruhnya memiliki modul executor TypeScript yang berjalan aktif dan teruji di test suite.
* **Partial (2 Staf):** SEON (heuristik keyword jalan, integrasi automated scraping masih manual); Tara (vault kriptografi Meta ready, auto-post disupresi).
* **Experimental (1 Staf):** Jefry (advisory model leksikal komersial).
* **Planned (1 Staf):** Tebar Specialist (distribusi sindikasi pihak ketiga, belum ada implementasi).
