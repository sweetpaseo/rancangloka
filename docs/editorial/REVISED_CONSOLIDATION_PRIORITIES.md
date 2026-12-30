# 🛠️ RancangLoka — Revised Consolidation Priorities & Target Architecture

**Baseline Commit:** `657f2c6` (`feat/jev-lokamedia-integration`)  
**Status:** Canonical Stabilization Roadmap  
**Prinsip:** Konsolidasi modul yang ada (*Consolidation over creation*), minimalisasi kompleksitas, preservasi penuh otoritas Owner dan invarian keselamatan publikasi.

---

## 1. Koreksi Kritis terhadap Audit Arsitektur Sebelumnya

Berdasarkan tinjauan kritis Owner, audit arsitektur sebelumnya dikoreksi pada 6 poin mendasar:

| Poin Koreksi | Asumsi Audit Sebelumnya (Keliru) | Koreksi Berdasarkan Fakta Rekayasa (Benar) |
|---|---|---|
| **Kamera & Angle Clinging** | Mengasumsikan beralih ke Single-Shot otomatis memecahkan *Camera-Angle Clinging*. | **Single-Shot TIDAK otomatis membebaskan sudut kamera jika tetap menyertakan referensi gambar Cover (`<<<image_1>>>`).** Cross-attention diffusion tetap mengunci koordinat ruang 3D dari gambar acuan. Solusi nyata: gunakan terminologi rig kamera fisik eksplisit, batasi bobot referensi visual murni untuk gaya/material, atau gunakan prompt teks terpandu tanpa gambar acuan spasial. |
| **Metrik Kualitas Visual** | Mengasumsikan nilai entropi Shannon (`entropy: 7.21`) membuktikan mutu foto arsitektur. | **Entropi hanya mengukur keacakan statistik kompresi.** Gambar yang penuh artefak halusinasi (knop kompor liar, kisi-kisi semrawut) justru memiliki entropi tinggi. Kualitas visual harus diukur dari keberadaan objek semantik dan kepatuhan terhadap batasan negatif. |
| **Infrastruktur Antrean** | Merekomendasikan implementasi Cloudflare Queues / Redis BullMQ. | **Prematur dan menambah dependensi berbayar/edge state.** Untuk skala target 3–5 artikel per hari, eksekusi asinkron berbasis SQLite job ledger lokal atau runner Node.js dengan sequential promise sudah lebih dari cukup, deterministik, dan berbiaya $0. |
| **Inventaris Skrip** | Menghitung 507 file skrip sebagai "technical debt aktif" yang membebani runtime. | **Sebagian besar (~480 file) adalah skrip verifikasi historis sekali pakai (one-off audit tests).** Skrip aktif produksi yang sesungguhnya hanya berjumlah ~10–15 file. Skrip historis cukup diarsipkan ke `scripts/archive/` tanpa perlu refactoring mahal. |
| **Otoritas Publikasi** | Mengusulkan pendelegasian wewenang publikasi ke operator teknis. | **Otoritas penerbitan akhir tetap berada 100% di tangan Owner.** Sistem hanya mempermudah penyajian (*high-signal review desk*), bukan mengurangi kendali persetujuan manusia. |
| **Invarian Keselamatan** | Tidak ada kompromi. | `AUTO_PUBLISH = OFF`, `JEV_MODE = shadow`, `Monetary Silence`, dan `Human Approval Boundary` adalah batasan abadi yang tidak boleh dilemahkan. |

---

## 2. Arsitektur Target Minimal (Minimum Viable Architecture)

RancangLoka **TIDAK** membutuhkan subsistem baru. Konsolidasi dicapai dengan merapikan aliran data di antara 4 pilar yang sudah ada:

```mermaid
flowchart TD
    subgraph INTAKE["1. Topic & Intent Intake"]
        T["Input: Topic + Requested Title + Evidence Pack"] --> AR["Archetype Resolver (Zod Schema)"]
        AR -->|Selects 1 of 6 Archetypes| AC["Archetype Config Object"]
    end

    subgraph ENGINE["2. Core Editorial Engine (Hermes Unified)"]
        AC --> IR["Irwan Evidence Curator"]
        IR -->|Author-Safe Claims| JK["Joko Dynamic Writer"]
        AC -->|Archetype Structure| JK
        JK -->|Markdown Draft| ND["Nadia Reader Voice & Storyboard"]
        AC -->|Visual Strategy + House Lock Rules| ND
        ND -->|Draft + Storyboard| RN["Rina Deterministic QA"]
    end

    subgraph MEDIA["3. Adaptive Media Gateway"]
        ND -->|Visual Slot Briefs| MG["Media Gateway (Kling Omni)"]
        MG -->|Prompt Rig Fisik + Dynamic Negative| API["Kling API (Guided Single / Series)"]
        API -->|Raw PNG| PM["Private Master Storage & R2 Private"]
        PM -->|Sharp Watermark WebP| RD["Public Derivative WebP (R2 Staging)"]
    end

    subgraph DESK["4. Human Editorial Desk (Owner Authority)"]
        RN -->|Approved Draft| OD["Unified Review Desk (/admin/preview)"]
        RD -->|Approved Visuals| OD
        OD -->|Owner Final Decision: ACCEPT / REJECT| PUB["Staging D1 Status Mutation"]
        PUB -.->|AUTO_PUBLISH = OFF| STOP["Safe Draft State"]
    end
```

---

## 3. Top 5 Perubahan dengan Return on Effort (ROE) Tertinggi

### 1. Bersihkan Hardcoding Topik dari Planner & Storyboard (Effort: 1 Hari | ROE: SANGAT TINGGI)
* **Aksi:**
  - Hapus `if (isKitchenVentilation)` dan `if (isRoof)` dari `editorial-planner.ts` dan `nadia-visual-storyboard.ts`.
  - Ganti dengan membaca outline dan slot visual dari `ARTICLE_ARCHETYPE_MATRIX`.
* **Dampak:** Engine langsung dapat memproses artikel dinding rembes, balkon, denah rumah, atau kusen tanpa modifikasi kode.

### 2. Kontekstualisasikan House Identity Lock (Effort: 0.5 Hari | ROE: SANGAT TINGGI)
* **Aksi:**
  - Hapus field dapur kaku (`cooktop_type`, `hood_type`) dari interface umum `CoverObservedSceneLock` di `house-identity.ts`.
  - Ganti token negatif statis (`different kitchen cabinetry`) menjadi token dinamis berbasis `room_type` artikel aktif.
  - Nonaktifkan `SINGLE_HOUSE_ANCHOR` untuk arketipe *Buying Guide* dan *Material Comparison* multi-opsi.
* **Dampak:** Menghilangkan halusinasi kabinet dapur pada artikel atap/dinding; memungkinkan perbandingan multi-material kusen.

### 3. Skema Kontrak Tunggal Hermes-ke-CMS (Effort: 0.5 Hari | ROE: TINGGI)
* **Aksi:**
  - Definisikan satu skema Zod `ArticleIngestPayloadSchema` di `src/lib/editorial/types.ts`.
  - Samakan penamaan field antara runner di container (`content_md`, `title`, `slug`, `author_safe_claims`) dan endpoint `/api/internal/v1/hermes-ingest`.
* **Dampak:** Menghentikan siklus patch berulang HTTP 422 (empty body) dan HTTP 409 (slug conflict) secara permanen.

### 4. Solusi Sudut Kamera via Rig Framing Fisik (Effort: 1 Hari | ROE: TINGGI)
* **Aksi:**
  - Perbarui generator prompt Budi: ganti instruksi derajat sudut abstrak (`"45 degree"`, `"90 degree"`) dengan terminologi rig penempatan kamera fisik (`"three-quarter isometric corner shot, camera placed at far left counter looking diagonally"`, `"orthogonal cross-section side profile"`).
  - Terapkan negative prompt spasial dinamis (`"front view, straight-on view, centered shot"`).
* **Dampak:** Memperbaiki kegagalan sudut pada Shot A & Shot B tanpa perlu membangun wrapper model AI baru.

### 5. Arsipkan Skrip Historis & Satukan Tes Aktif (Effort: 1 Hari | ROE: SEDANG-TINGGI)
* **Aksi:**
  - Pindahkan ~480 skrip tes historis sekali pakai dari `scripts/` ke `scripts/archive/`.
  - Sisakan ~15 skrip aktif yang menguji invarian inti (`npm test`).
* **Dampak:** Mengurangi kekacauan mental developer dan AI agent; mempercepat verifikasi pra-komit secara drastis.

---

## 4. Rekomendasi Sprint Stabilisasi Minimal (Minimal Stabilization Sprint)

Sprint kerja 3 hari tanpa perubahan arsitektur besar:

```mermaid
gantt
    title Sprint Stabilisasi Minimal (3 Hari Kerja)
    dateFormat  YYYY-MM-DD
    section Hari 1: Kontrak & Pembersihan
    Arsipkan Skrip Historis (scripts/archive)    :active, d1_1, 2026-11-20, 0.5d
    Unifikasi Zod Schema Ingest Hermes-CMS      :active, d1_2, after d1_1, 0.5d
    section Hari 2: Generalisasi Arketipe
    Hapus Hardcoding Topik di Planner/Storyboard:active, d2_1, 2026-11-21, 0.5d
    Kontekstualisasi House Identity Lock        :active, d2_2, after d2_1, 0.5d
    section Hari 3: Visual & Uji Regresi 5 Artikel
    Perbaiki Rig Framing Kamera Budi            :active, d3_1, 2026-11-22, 0.5d
    Uji Regresi Offline 5 Arketipe Artikel       :active, d3_2, after d3_1, 0.5d
```

* **Hari 1:** Bersihkan `scripts/` (arsipkan skrip lama) + kunci skema Zod kontrak ingest.
* **Hari 2:** Hapus percabangan hardcode (`isKitchenVentilation`, `isRoof`) di planner dan storyboard + jadikan House Identity fleksibel per ruangan.
* **Hari 3:** Uji regresi offline menggunakan 5 naskah fixture yang ada (Dinding Rembes, Denah 5-6m, Balkon, Kusen, Ventilasi Dapur) untuk membuktikan satu engine mampu memproses kelimanya tanpa menyentuh kode.
