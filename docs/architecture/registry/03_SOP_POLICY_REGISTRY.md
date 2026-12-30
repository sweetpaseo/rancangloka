# 📜 RancangLoka — SOP & Policy Registry

**Versi Dokumen:** 1.0.0 (Baseline Git `657f2c6`)  
**Status:** Canonical Rule & Policy Registry  
**Tujuan:** Mengonsolidasi seluruh aturan main, invariant keselamatan, pedoman penulisan, SOP staf, dan kebijakan visual dalam satu model preseden deterministik yang dapat diaudit.

---

## 1. Model Preseden Aturan Deterministik (Rule Precedence Model)

Untuk mencegah kontradiksi di mana parameter pekerjaan tingkat rendah menimpa kebijakan keselamatan tingkat tinggi, RancangLoka memberlakukan **Hierarki Preseden 5 Tingkat**:

```mermaid
graph TD
    L1["Level 1: SECURITY & PUBLICATION INVARIANTS (Non-Overridable)"] --> L2["Level 2: APPROVED GLOBAL POLICIES (Seluruh Sistem)"]
    L2 --> L3["Level 3: ARCHETYPE & DOMAIN POLICIES (Per Jenis Artikel)"]
    L3 --> L4["Level 4: ARTICLE-SPECIFIC CONFIGURATIONS (Metadata Brief)"]
    L4 --> L5["Level 5: RUNTIME JOB PARAMETERS (CLI Flags & Tokens)"]

    style L1 fill:#991b1b,stroke:#f87171,color:#fff
    style L2 fill:#1e3a8a,stroke:#60a5fa,color:#fff
    style L3 fill:#065f46,stroke:#34d399,color:#fff
    style L4 fill:#78350f,stroke:#fbbf24,color:#fff
    style L5 fill:#334155,stroke:#94a3b8,color:#fff
```

> **INVARIAN UTAMA:** Parameter Level 5 atau 4 **DILARANG KERAS** menimpa aturan Level 1 atau Level 2 secara diam-diam (*silent override*). Setiap upaya penimpaan invariant otomatis memicu `CRITICAL_SECURITY_REJECTION`.

---

## 2. Tabel Registri Aturan & Kebijakan Lengkap

| Policy ID | Rule Name | Exact Intent / Summary | Scope | Owner | Source Location | Precedence | Enforcement Location | Test Coverage | Status |
|---|---|---|---|---|---|:---:|---|---|:---:|
| `POL-SEC-001` | **Emergency Kill Switch** | Saklar global pemutus seluruh mutasi publikasi dan dispatch API saat terjadi anomali sistemik | Global | Owner / Security Lead | `src/lib/safety/automation-controller.ts` | **Level 1** | Runtime Middleware & Publication Service | `test-soak-safety.js` (54 tes) | `VERIFIED_OPERATIONAL` |
| `POL-SEC-002` | **Auto-Publish Absolute OFF** | Seluruh artikel dari pipeline AI wajib berhenti di status `DRAFT`. Publikasi hanya lewat persetujuan manusia | Global | Owner | `src/lib/publication/authorization-resolver.ts` | **Level 1** | D1 Ingestion Endpoint & Publisher Service | `test-soak-safety.js` | `VERIFIED_OPERATIONAL` |
| `POL-SEC-003` | **Human Approval Boundary** | Media tidak boleh melewati batas unggah/promosi tanpa persetujuan eksplisit manusia bound to job ID | Media | Owner / Media Lead | `src/lib/media/candidate-promotion.ts` | **Level 1** | `/api/admin/media-promotions/` | `test-lokamedia-human-approval-boundary.js` | `VERIFIED_OPERATIONAL` |
| `POL-SEC-004` | **Monetary Silence** | Dilarang keras mengarang estimasi harga rupiah/dolar tanpa riset harga empiris terverifikasi | Editorial | Chief Editor / Irwan | `src/lib/article/human-quality.ts` | **Level 1** | Rina Factcheck & Joko Prompt Builder | `test-editorial-human-quality.js` | `VERIFIED_OPERATIONAL` |
| `POL-SEC-005` | **Zero Authority JEV Shadow** | Jev hanya bertindak sebagai penilai risiko asinkron; rekomendasi Jev dilarang memblokir/menerbitkan draf | Governance | Owner / Lead Arch | `src/lib/decision/decision-engine.ts` | **Level 1** | Decision Router (`JEV_MODE=shadow`) | `test-decision-engine.js` | `VERIFIED_OPERATIONAL` |
| `POL-SEC-006` | **Zero Secret Leaks** | Kunci API (SumoPod, OpenRouter, Kling, Fal, HMAC) tidak boleh dicatat dalam log, dicetak, atau dikomit | Platform | Security Lead | `src/lib/media/device-auth.ts`, `.gitignore` | **Level 1** | CI / Pre-commit & Sanitizer | Static Secret Audit | `VERIFIED_OPERATIONAL` |
| `POL-GLB-001` | **First Article Gate (13 Kriteria)** | Daftar periksa pra-penerbitan 13 kriteria ketat untuk verifikasi integritas artikel sebelum live | Penerbitan | Chief Editor | `src/lib/publication/publisher-service.ts` | **Level 2** | Publisher Service | `test-publication-publisher.js` | `VERIFIED_OPERATIONAL` |
| `POL-GLB-002` | **Single Featured Slot** | Hanya ada tepat satu artikel berstatus featured hero pada homepage dalam satu waktu | Layout | Layout Lead | `src/lib/publication/publisher-service.ts` | **Level 2** | D1 Database Trigger & Publisher | `test-lokamedia-manual-promotion-execution-dispatch.js` | `VERIFIED_OPERATIONAL` |
| `POL-EDT-001` | **Evidence-First & Claim Provenance** | Setiap klaim numerik wajib memiliki keterlacakan ke sumber primer yang valid (SNI/Jurnal) | Riset | Irwan | `src/lib/editorial/irwan-research-runtime.ts` | **Level 2** | Irwan Runtime & Rina Gate | `test-editorial-evidence-provenance.js` | `VERIFIED_OPERATIONAL` |
| `POL-EDT-002` | **Zero 'Anda' Invariant** | Naskah wajib menggunakan kata ganti "kamu/rumahmu" dan melarang mutlak kata "Anda" | Gaya Tulis | Nadia | `src/lib/article/editorial-knowledge.ts` | **Level 2** | Nadia L4 Parser & Rina Gate | `test-nadia-reader-voice.js` | `VERIFIED_OPERATIONAL` |
| `POL-EDT-003` | **Short Paragraph Rule (ED-PARA-01)** | Paragraf maksimal 60 kata atau 3 kalimat; ideal 25–45 kata per paragraf untuk keterbacaan mobile | Tipografi | Nadia / Rina | `src/lib/article/editorial-knowledge.ts` | **Level 2** | Runtime Markdown Parser | `test-editorial-human-quality.js` | `VERIFIED_OPERATIONAL` |
| `POL-EDT-004` | **Verdict Prohibition** | Melarang pemberian vonis sepihak ("terbaik", "paling unggul"); wajib menyajikan trade-off berimbang | Etika | Jefry / Rina | `src/lib/editorial/jev-quality-supervision.ts` | **Level 2** | Rina Gate | `test-verdict-guard.js` | `VERIFIED_OPERATIONAL` |
| `POL-EDT-005` | **Warm Decision Handoff** | Bagian penutup artikel komparasi wajib mengembalikan agensi pilihan kepada prioritas rumah pembaca | Gaya Tulis | Nadia | `src/lib/editorial/editorial-planner.ts` | **Level 3** | Joko Writer & Nadia Voice | `test-warm-advisory-tone.js` | `VERIFIED_OPERATIONAL` |
| `POL-VIS-001` | **Photo-First Allocation v1.1** | Standar alokasi visual artikel mendalam: 1 Cover Hero + 3 Inline Photos nyata | Visual | Nadia / Budi | `src/lib/editorial/nadia-visual-storyboard.ts` | **Level 2** | Storyboard Engine | `test-visual-semantic-quality-gate.mjs` | `VERIFIED_OPERATIONAL` |
| `POL-VIS-002` | **Zero SVG Diagrams on Long-form** | Seluruh diagram SVG dekoratif ditiadakan dari tampilan artikel canary demi keaslian fotografi | Visual | Layout Lead | `src/pages/admin/preview/[slug].astro` | **Level 2** | Astro Template Renderer | `verify-art10011-reader-preview.mjs` | `VERIFIED_OPERATIONAL` |
| `POL-VIS-003` | **Local Human Casting Policy v1.0** | Jika visual menampilkan manusia, wajib memprioritaskan profil khas Indonesia / Asia Tenggara | Visual | Nadia / Budi | `src/lib/editorial/local-human-casting-policy.ts` | **Level 2** | Budi Prompt Engine | `test-local-human-casting-policy.mjs` (16 tes) | `VERIFIED_OPERATIONAL` |
| `POL-VIS-004` | **Canonical Text Watermarking** | Seluruh aset publik WebP wajib menanamkan teks watermark `rancangloka.com` di sudut kanan bawah | Hak Cipta | Media Lead | `src/lib/watermark/` | **Level 2** | Derivative Processing Pipeline | `test-p0-image-deduplication.mjs` | `VERIFIED_OPERATIONAL` |
| `POL-VIS-005` | **Private Canonical Master Isolation** | Master PNG asli disimpan di storage privat R2 tanpa akses publik / URL anonim | Keamanan | Media Lead | `storage/masters/`, R2 `masters/` | **Level 1** | R2 Bucket ACL & Edge Route | `test-staging-media-pipeline.mjs` | `VERIFIED_OPERATIONAL` |
| `POL-VIS-006` | **House Identity Lock v1.2** | Seluruh foto dalam satu artikel harus mempertahankan kontinuitas arsitektur ruangan yang sama | Visual | Budi / Nadia | `src/lib/editorial/house-identity.ts` | **Level 3** | Budi Engine & Kling Adapter | `test-kling-omni-series-contract.mjs` | `PARTIAL` (Overfitting Dapur) |
| `POL-ARC-001` | **Archetype-Specific Structure** | Format seksi, heading, dan fokus naskah wajib mengikuti matriks arketipe yang bersangkutan | Arketipe | Editorial Lead | `docs/editorial/ARTICLE_ARCHETYPE_MATRIX.md` | **Level 3** | Archetype Resolver & Planner | `GENERALIZATION_GAP_ANALYSIS.md` | `PLANNED` (Sprint Konsolidasi) |

---

## 3. Identifikasi Aturan Konflik, Usang & Ter-Hardcode

1. **Konflik Visual: SVG vs 100% Fotografi (POL-VIS-001 vs SVG Generators):**
   * *Status:* Konflik Aktif.
   * *Fakta:* Modul `kitchen-ventilation-diagrams.ts` masih memproduksi kode SVG, sementara kebijakan `Photo-First v1.1` melarang penggunaan diagram SVG pada artikel canary.
   * *Tindakan:* Jadikan diagram SVG sebagai modul ekstensi terpisah (*optional add-on*) hanya untuk Technical Explainer kompleks, bukan default pipeline.
2. **Hardcoded Kitchen Invariant pada House Lock (POL-VIS-006):**
   * *Status:* Cacat Arsitektur.
   * *Fakta:* Modul `house-identity.ts` menyuntikkan larangan `'different kitchen cabinetry'` ke semua artikel, termasuk artikel tentang dinding rembes atau fasad atap.
   * *Tindakan:* Parameterisasi kamus negatif berbasis `room_type` aktif dari metadata brief artikel.
3. **Konflik Suara Redaksi: Jakarta Editorial vs Warm Advisory (POL-EDT-002 vs POL-EDT-005):**
   * *Status:* Tumpang Tindih Historis.
   * *Fakta:* Naskah terkadang ambigu antara gaya "lugas to-the-point tanpa basa-basi" (Jakarta Editorial) dengan "konsultan hangat yang panjang lebar" (Warm Advisory).
   * *Tindakan:* Standarisasi tunggal pada **Conversational Editorial**: bahasa orang rumah yang santai, lugas, hangat, bersahaja, menggunakan "kamu/rumahmu", tanpa basa-basi brosur.
