# 📋 Voice L4 Live Pilot Readiness & Safety Audit Report

**Dokumen Otoritatif:** `docs/editorial/voice/voice-l4-live-pilot-readiness.md`  
**Status Evaluasi:** **BLOCKED (RESEARCH_PACK_REQUIRED & OWNER_AUTH_REQUIRED)**  
**Otoritas Publikasi:** **0 (STRICTLY DRAFT ONLY / ZERO PRODUCTION MUTATION)**  
**Tanggal Verifikasi:** 25 Oktober 2026  
**Pelaksana Audit:** Antigravity AI Engine (Hermes Integration Arbiter)  

---

## 1. Executive Summary

Berdasarkan pengujian teknis, penelusuran AST, dan audit `git diff` pada sistem editorial RancangLoka Hermes, integrasi runtime **Editorial Voice 3.0 L4 ("Santai Berisi")** telah diverifikasi pada lapisan fungsi deterministik lokal. 

Seluruh 10 pengujian L4 (`test-editorial-voice-l4-pilot.js`) dan seluruh rangkaian regresi historis (termasuk 35 pengujian suara pembaca Nadia, 22 pengujian kualitas penulisan manusia Rina, dan 18 pengujian kestabilan runtime) **100% LULUS (PASS)** dengan kepatuhan penuh TypeScript (`tsc --noEmit` lolos 0 error).

Namun, untuk pelaksanaan penulisan riil pertama (*live owner-controlled trial*), kesiapan sistem saat ini berstatus:
> **🛑 BLOCKED ON PRE-REQUISITES:**  
> 1. **RESEARCH_PACK_REQUIRED:** Tidak ada paket bukti (*evidence pack*) terverifikasi yang sah dan relevan di repositori untuk topik usulan *"Kenapa Dinding Rumah Menggelembung Setelah Hujan?"*. Sesuai invarian Hermes, bukti dilarang dikarang secara sintetis. Irwan wajib menjalankan riset otentik terlebih dahulu.  
> 2. **OWNER_AUTH_REQUIRED:** Tidak ada panggilan API LLM berbayar eksternal yang diizinkan tanpa otorisasi eksplisit dari pemilik (*Human Owner Approval*).

---

## 2. Task 1 — Change Safety Audit (7 Core Files)

Audit keamanan menyeluruh dilakukan terhadap 7 berkas inti redaksional:
1. `src/lib/editorial/editorial-runtime.ts`
2. `src/lib/editorial/claim-grounding.ts`
3. `src/lib/article/human-quality.ts`
4. `src/lib/editorial/editorial-llm-provider.ts`
5. `src/lib/editorial/joko-prompt-builder.ts`
6. `src/lib/editorial/nadia-reader-voice.ts`
7. `src/lib/editorial/nadia-voice-l4.ts`

### Temuan Keamanan & Remedi Langsung
* **Vulnerabilitas Terdeteksi:** Pada `src/lib/editorial/editorial-runtime.ts` (baris 477), logika otorisasi berbayar sebelumnya membaca:
  ```ts
  const hasPaidAuth = Boolean(
    (input.operatorAuth as any)?.allowPaidExecution ||
    (options as any)?.allowPaidExecution ||
    process.env.AUTHORIZE_PAID_EDITORIAL_LLM === 'true'
  );
  ```
  *Risiko:* Objek `input` merupakan payload tugas yang berasal dari antrean atau payload eksternal yang belum tentu tepercaya. Membaca izin eksekusi berbayar dari `input.operatorAuth` memungkinkan payload yang tidak tepercaya mengotorisasi sendiri pemanggilan API eksternal berbayar (*untrusted privilege escalation*).
* **Remedi yang Diterapkan:** Baris 477 telah diperbaiki secara ketat:
  ```ts
  const hasPaidAuth = Boolean(
    options.allowPaidExecution ||
    process.env.AUTHORIZE_PAID_EDITORIAL_LLM === 'true'
  );
  ```
  Izin pemanggilan model berbayar kini hanya dapat diberikan melalui opsi runtime server tepercaya (`options.allowPaidExecution`) atau konfigurasi lingkungan server (`AUTHORIZE_PAID_EDITORIAL_LLM=true`). Payload tugas (`input`) **sama sekali tidak memiliki otoritas** untuk mengaktifkan pemanggilan berbayar.
  Pengujian keamanan otomatis (`test-editorial-voice-l4-pilot.js` Uji 8) telah diperbarui untuk memastikan injeksi payload `operatorAuth.allowPaidExecution: true` tetap **BLOCKED** secara deterministik.

### Verifikasi 6 Invarian Keselamatan

| Invarian Keselamatan | Lokasi Kode | Status Audit | Keterangan Verifikasi |
| :--- | :--- | :--- | :--- |
| **1. L3 tetap fungsional tanpa perubahan saat L4 nonaktif** | `joko-prompt-builder.ts:316`<br>`nadia-reader-voice.ts:251`<br>`editorial-runtime.ts:394,608` | ✅ **VERIFIED** | Default level adalah `L3`. Saat `enableVoiceL4: false`, Joko hanya menerima prompt L3 standar, Nadia hanya menjalankan evaluasi L3 standar, dan envelope klaim asli tidak dimutasi oleh rekonsiliasi L4. |
| **2. Perlindungan faktual inti tidak dilemahkan** | `claim-grounding.ts:384-480`<br>`editorial-runtime.ts:740-775` | ✅ **VERIFIED** | Pemeriksaan token overlap, batas angka teknis (*numerical bounds*), kualifikasi wajib, dan larangan kata absolut tetap aktif 100%. Tidak ada toleransi pelonggaran klaim pada L4. |
| **3. L4 tidak dapat membypass grounding via aturan historis** | `claim-grounding.ts:750`<br>`human-quality.ts:182-192` | ✅ **VERIFIED** | Pengecualian paket historis (atap metal lawas) diproteksi dengan syarat ketat: `if (options?.isHistoricalRoof && !options?.enableVoiceL4)`. Mode L4 secara otomatis mematikan bypass historis (`isHistoricalRoof = false`). |
| **4. Injeksi mock fetch uji tidak dapat membypass auth produksi** | `editorial-runtime.ts:475-490`<br>`editorial-llm-provider.ts:160,170` | ✅ **VERIFIED** | Properti `hasCustomFetchFn` bersifat `readonly`. Pada runtime live produksi, `options` tidak disediakan oleh klien web, dan endpoint live (`sumopod`/`openrouter`) wajib memiliki kunci rahasia server (`process.env`). |
| **5. Otorisasi API berbayar tidak dapat disuplai oleh payload tak tepercaya** | `editorial-runtime.ts:477`<br>`scripts/test-editorial-voice-l4-pilot.js:223-241` | ✅ **VERIFIED** | Remedi baris 477 mencabut pembacaan dari `input.operatorAuth`. Upaya injeksi dari payload tugas ditolak dengan kode `AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION`. |
| **6. Ketidakpastian semantik (UNCERTAIN) tetap fail-closed** | `editorial-runtime.ts:762-768`<br>`claim-grounding.ts:600-620` | ✅ **VERIFIED** | Setiap hasil evaluasi entailment berstatus `UNCERTAIN` langsung menghentikan proses (*halt*) dan menghasilkan keputusan `HUMAN_OR_AUTHORIZED_SEMANTIC_REVIEW_REQUIRED`. Zero auto-pass. |

---

## 3. Task 2 — End-to-End Readiness Distinction

Alur eksekusi kanonikal redaksional adalah:
$$\text{Joko L4 (Draf)} \longrightarrow \text{Nadia L4 (Suara Pembaca)} \longrightarrow \text{Rina (Audit Faktual & QA)} \longrightarrow \text{Persetujuan Manual Pemilik (Owner Approval)}$$

Untuk memastikan kejujuran sistemik (*truthful provenance*), status kesiapan dibedakan secara tegas:

| Lapisan Eksekusi | Status Saat Ini | Detail & Bukti Verifikasi |
| :--- | :---: | :--- |
| **1. Runtime Function Execution** | 🟢 **READY** | Seluruh fungsi pipeline (`buildJokoPrompt`, `executeNadiaReaderVoiceEdit`, `evaluateVoice3L4Assessment`, `validateClaimGrounding`, `evaluateHumanWritingQuality`) telah terintegrasi di `executeEditorialDraftJob` dan diverifikasi lolos tes lokal. |
| **2. Mock Provider Execution** | 🟢 **VERIFIED** | Terbukti pada `scripts/test-editorial-voice-l4-pilot.js` (Uji 10). Draf mock L4 berhasil diproses melalui Joko L4 $\rightarrow$ Nadia L4 $\rightarrow$ Rina QA dengan pencatatan event trace lengkap. |
| **3. Actual Model Execution** | 🔴 **NOT EXECUTED** | **Belum pernah dipanggil.** Sistem terhenti secara aman pada `AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION`. Belum ada token yang dikirim ke OpenRouter atau SumoPod untuk draf L4 live. Zero receipt. |
| **4. Hermes Orchestrator Dispatch** | 🟡 **STANDBY** | Modul siap dieksekusi melalui skrip dispatch terkendali. Tidak ada cron otomatis, background daemon, atau webhook publik yang dapat menjalankannya tanpa instruksi terminal eksplisit. |

---

## 4. Task 3 — Audit Paket Bukti untuk Topik Usulan

**Topik Usulan:** *"Kenapa Dinding Rumah Menggelembung Setelah Hujan?"*

### Hasil Audit Koleksi Bukti di Repositori
1. **Pemeriksaan Paket Bukti yang Ada:**
   * Diperiksa: `scripts/runtime-proof/runtime4b-final2-evidence-pack.json`
     * Topik asli paket: *"Dinding Rumah Lembap dan Berjamur: Cat Waterproofing Cukup atau Sumber Air Harus Diperbaiki?"*
     * Domain: `MOISTURE_WALL_REMEDIATION`
   * Uji Keselarasan Topik (`auditTopicEvidenceAlignment`):
     * Hasil pengujian teknis terhadap topik usulan menghasilkan status:
       ```json
       {
         "aligned": false,
         "rejection_code": "RESEARCH_COVERAGE_INSUFFICIENT",
         "rejection_reason": "RESEARCH_COVERAGE_INSUFFICIENT: Paket bukti hanya mencakup 0/6 pertanyaan riset yang didukung bukti terverifikasi (rasio 0%)."
       }
       ```
   * Paket bukti lama tersebut tidak memiliki rujukan spesifik mengenai fenomena gelembung cat akibat tekanan uap air pascahujan (*blistering due to trapped interstitial moisture / osmotic blistering*), melainkan berfokus pada kapilaritas air tanah (*rising damp*) dan jamur umum.
2. **Status Integritas Bukti:**
   * Sesuai mandat redaksi RancangLoka (*Evidence-First Invariant*), **dilarang keras memfabrikasi atau merekayasa paket bukti sintetis**.
   * Status resmi: **`RESEARCH_PACK_REQUIRED`**.
   * Penulisan artikel tidak boleh dimulai sebelum Irwan mengompilasi paket bukti otentik dengan sumber sah (misal: SNI bahan plesteran/acian, panduan teknis cat dinding tropis, atau literatur fisika bangunan mengenai *blistering/efflorescence*).

---

## 5. Spesifikasi Proposed Live Trial (Jika Diotorisasi)

Jika pemilik menyetujui pelaksanaan riset Irwan dan penulisan draf Joko L4, berikut adalah rancangan eksekusi terkontrol:

### Parameter Konfigurasi Uji Coba Mandiri
* **Topik:** *"Kenapa Dinding Rumah Menggelembung Setelah Hujan?"*
* **Target Pembaca:** Pemilik rumah Indonesia yang bingung mengapa cat dindingnya menggelembung/melepuh setelah musim hujan, mencari penyebab fisik nyata (bukan sekadar menambal cat baru).
* **Level Suara Editorial:** `L4` (`enableVoiceL4: true`, `editorialVoiceLevel: 'L4'`).
* **Referensi Gaya:** Golden Sample Article B L4 (`docs/editorial/voice/golden-samples/article-b-l4.md`).
* **Level Suara Eksisting L3:** Tetap tidak berubah pada artikel dan pipeline lainnya.
* **Status Publikasi:** Wajib `DRAFT` (`publicationStatus: 'DRAFT'`, `publishingAuthority: 0`).
* **Otoritas Manusia:** `HUMAN_REVIEW_REQUIRED` (wajib diperiksa Chief Editor).

### Estimasi Token dan Biaya (Zero Surprises)

| Provider / Model | Input Tokens (Est.) | Output Tokens (Est.) | Estimasi Biaya per Upaya | Maks. Upaya (Retries) | Maks. Total Biaya |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **OpenRouter** (`google/gemini-2.0-flash-001`) | ~1.800 token | ~1.800 token | ~$0.001 (~Rp 16) | 2 kali | **~$0.003 (~Rp 48)** |
| **SumoPod** (`gpt-5.6-luna`) | ~1.800 token | ~1.800 token | Termasuk kuota SumoPod | 2 kali | **Kuota SumoPod** |

---

## 6. Tindakan Eksplisit yang Membutuhkan Izin Pemilik

Sebelum sistem menjalankan pemanggilan eksternal, Antigravity **WAJIB BERHENTI** dan meminta persetujuan pemilik untuk 4 langkah berikut:

1. **[ ] Izin Akuisisi Riset Otentik Irwan:**  
   Menjalankan modul riset Irwan untuk mengumpulkan dan memverifikasi sumber-sumber ilmiah/teknis terkait topik gelembung dinding pascahujan.
2. **[ ] Izin Pemanggilan Model LLM Berbayar:**  
   Menyetujui flag runtime `allowPaidExecution: true` atau variabel lingkungan `AUTHORIZE_PAID_EDITORIAL_LLM=true`.
3. **[ ] Pemilihan Provider Model:**  
   Menentukan apakah uji coba menggunakan `google/gemini-2.0-flash-001` via OpenRouter atau `gpt-5.6-luna` via SumoPod.
4. **[ ] Keputusan Akhir Editorial:**  
   Meninjau draf hasil penulisan Joko L4 setelah melewati evaluasi Nadia dan Rina sebelum draf disimpan ke database D1.

---

## 7. Status Kesiapan Akhir

| Kriteria | Status | Catatan |
| :--- | :---: | :--- |
| **Audit Keamanan Perubahan Kode** | 🟢 **PASS** | Celah pada baris 477 telah ditutup; 6 invarian terverifikasi ketat. |
| **Kepatuhan Tipe & Regresi** | 🟢 **PASS** | `tsc --noEmit` bersih, 10 uji L4 + seluruh regresi lolos. |
| **Isolasi Fitur Flag** | 🟢 **PASS** | L3 tidak terpengaruh; L4 hanya aktif jika diminta secara eksplisit. |
| **Ketersediaan Paket Bukti** | 🔴 **BLOCKED** | Melaporkan `RESEARCH_PACK_REQUIRED`. Bukti tidak difabrikasi. |
| **Otorisasi Biaya / API LLM** | 🔴 **BLOCKED** | Menunggu persetujuan pemilik. Zero external call dilakukan. |
| **STATUS KESIAPAN KESELURUHAN** | 🛑 **STOP FOR OWNER REVIEW** | Sistem siap secara struktural; berhenti menunggu arahan pemilik. |
