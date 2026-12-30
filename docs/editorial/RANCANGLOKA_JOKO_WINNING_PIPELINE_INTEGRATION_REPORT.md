# 📋 RancangLoka — Joko Winning Editorial Pipeline Integration Report

> **Status:** PROVISIONAL INTEGRATION COMPLETE (STOPPING FOR OWNER REVIEW)  
> **Milestone:** `JOKO-WINNING-PIPELINE-INTEGRATION`  
> **Mode:** Local Development Only (Production Authority: ZERO)  
> **Date:** 2026-10-23  
> **Selected Model:** `gpt-5.6-luna` (via SumoPod provider)  
> **Selected Character:** *"Dewasa dan santai, flow baca lebih enak nyambung ke title atau heading yang sedang dibahas."*

---

## 1. Executive Summary

Berdasarkan keputusan editorial pemilik publikasi (*owner editorial decision*) yang memilih naskah **Article Y** karya **GPT-5.6 Luna** dalam uji buta (*blind review*), pendekatan penulisan yang terfokus pada pembaca (*reader-focused editorial approach*) telah berhasil diintegrasikan ke dalam pipeline kepengarangan Joko yang sesungguhnya.

Integrasi dilakukan dengan prinsip bedah minimal (*smallest integration change necessary*) tanpa merusak:
- Gerbang verifikasi fakta dan silsilah sumber (*provenance*) Irwan/SEON.
- Gerbang suara dan keterbacaan pembaca (*reader voice QA*) Nadia.
- Gerbang validasi kepengarangan manusia deterministik (*human quality QA*) Rina.
- Batasan keselamatan absolut: status artikel tetap **`DRAFT`** dengan gerbang **`HUMAN_REVIEW_REQUIRED`**, zero auto-publish, dan zero mutasi database produksi.

---

## 2. Exact Files Changed

| File Path | Action | Description |
|:---|:---:|:---|
| [src/lib/editorial/editorial-planner.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-planner.ts) | **NEW** | Modul Editorial Planner yang mengompilasi `EditorialBrief` terfokus-pembaca: taksonomi fakta vs heuristik desain, deteksi famili konten, outline dengan kontrak kalimat pertama menjawab heading, dan panduan nada *"dewasa dan santai"*. |
| [src/lib/editorial/editorial-llm-provider.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-llm-provider.ts) | **MODIFIED** | Mengubah default model SumoPod menjadi `gpt-5.6-luna` (model pemenang Article Y). Model OpenRouter dan fallback behavior tetap terjaga utuh. |
| [src/lib/editorial/joko-prompt-builder.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/joko-prompt-builder.ts) | **MODIFIED** | Menyuntikkan kontrak suara *"dewasa dan santai, flow baca lebih enak nyambung ke title atau heading"* ke dalam System Prompt. Merender `editorialBrief` ke User Prompt dengan tetap menjaga kompatibilitas mundur jika brief tidak diisi. |
| [src/lib/editorial/editorial-runtime.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/editorial-runtime.ts) | **MODIFIED** | Menambahkan event trace `'EDITORIAL_PLAN_COMPILED'`. Mengompilasi brief secara otomatis sebelum perakitan prompt Joko dan menyematkan `editorialBrief` ke dalam `EditorialJobResult`. |
| [src/lib/editorial/nadia-reader-voice.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/nadia-reader-voice.ts) | **MODIFIED** | Menambahkan pengaman tata bahasa dan repetisi pasca-substitusi deterministik agar penggantian kata buta tidak menghasilkan repetisi konjungsi berdampingan (contoh: *tetapi ... tetapi*). |
| [scripts/test-joko-winning-pipeline-integration.js](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/test-joko-winning-pipeline-integration.js) | **NEW** | Suite uji regresi integrasi 7 tes menyeluruh (deteksi famili, taksonomi riset, outline kontrak, brief, prompt builder, runtime trace, pengaman Nadia). |

---

## 3. Before vs After Joko Runtime Path

### Before Integration
```
[Irwan / SEON] -> Evidence Pack (Klaim Mentah)
      ↓
[Evidence Quality Gate] -> Author-Safe Claims
      ↓
[Joko Prompt Builder] -> Heavy Prompt (Banjir rubrik QA internal, teks regulasi kaku)
      ↓
[Joko LLM Generation] -> Menghasilkan draf yang cenderung kaku / akademis / klise
      ↓
[Nadia Reader Voice] -> Evaluasi & Polish deterministik sederhana
      ↓
[Rina Deterministic QA] -> Penilaian 5 Dimensi Mutu Tulisan Manusia
      ↓
[Status: DRAFT / HUMAN_REVIEW_REQUIRED]
```

### After Integration
```
[Irwan / SEON] -> Evidence Pack & Traceable Sources
      ↓
[Evidence Quality Gate] -> Author-Safe Claims
      ↓
★ [EDITORIAL PLANNER STEP (New)] ★
   ├─ Deteksi Famili Konten (INSPIRATION_DECOR, MATERIAL_COMPARISON, PROBLEM_SOLVER, BUILDING_GUIDE)
   ├─ Taksonomi Riset: Pisahkan Fakta Terverifikasi vs Panduan Praktis vs Heuristik Pilihan (60-30-10)
   ├─ Outline Terfokus-Pembaca: Kontrak kalimat 1 menjawab heading secara langsung
   └─ Kompilasi Editorial Brief & Emisi Trace 'EDITORIAL_PLAN_COMPILED'
      ↓
[Joko Prompt Builder]
   ├─ System Prompt: Panduan nada pemenang Article Y ("Dewasa dan santai, nyambung ke title/heading")
   └─ User Prompt: Menerima brief terstruktur ringkas tanpa banjir rubrik QA yang membingungkan
      ↓
[Joko LLM Generation: GPT-5.6 Luna] -> Draf matang, alur mengalir alami, bebas drama retoris
      ↓
[Nadia Reader Voice]
   ├─ Audit Suara Pembaca & Anti-Translationese
   └─ Deterministic Polish + Pengaman Repetisi Konjungsi (Anti-broken grammar)
      ↓
[Rina Deterministic QA] -> Memisahkan Integritas Sumber dari Mutu Gaya Bahasa
      ↓
[Status: DRAFT / HUMAN_REVIEW_REQUIRED] (Zero Auto-Publish, Verifikasi Manusia Tetap Wajib)
```

---

## 4. Evidence of Actual Planner Invocation

Event trace baru `EDITORIAL_PLAN_COMPILED` kini secara deterministik dipancarkan oleh runtime editorial sebelum Joko dipanggil:

```json
{
  "event_id": "ev_1729617988000_plan",
  "type": "EDITORIAL_PLAN_COMPILED",
  "timestamp": "2026-10-22T17:26:45.000Z",
  "task_id": "test_integration_task_1",
  "staff_id": "editorial_planner",
  "summary": "Editorial Planner menyusun brief terfokus-pembaca (5 bab, tipe: PROBLEM_SOLVER).",
  "metadata": {
    "articleFamily": "PROBLEM_SOLVER",
    "sectionsCount": 5,
    "verifiedEvidenceCount": 1,
    "practicalGuidelinesCount": 3,
    "optionalExamplesCount": 2
  }
}
```

Hasil kompilasi brief ini (`editorialBrief`) disematkan langsung pada return value `EditorialJobResult` dan dioperasikan ke dalam prompt Joko.

---

## 5. Model Routing & Fallback Behavior

1. **Provider SumoPod (`DEFAULT_SUMOPOD_EDITORIAL_MODEL`):**
   - Diperbarui menjadi `gpt-5.6-luna` (model pemenang evaluasi editorial Article Y).
   - Mendukung override eksplisit melalui `SUMOPOD_MODEL` environment variable atau `options.model`.
2. **Provider OpenRouter (`DEFAULT_EDITORIAL_MODEL`):**
   - Tetap pada `anthropic/claude-3.5-sonnet` sebagai cadangan stabil teruji.
3. **Fallback & Retry Invariants:**
   - Jika SumoPod mengembalikan error koneksi, timeout, atau limit, mekanisme retry terisolasi berjalan dengan backoff eksponensial (maksimal 2 retry).
   - Kegagalan permanen berhenti aman (*fail-closed*) dengan status `BLOCKED` dan stop-gate `OPERATOR_INTERVENTION_REQUIRED`.

---

## 6. Research Integrity Audit Findings

Sesuai instruksi Fase 2, berikut hasil audit taksonomi klaim faktual pada topik lintas tema:

| Domain Subjek | Klaim Asli / Draf | Hasil Audit Taksonomi | Penegakan Sistem di Editorial Planner |
|:---|:---|:---|:---|
| **SNI 1727:2020 (Beban Mati Atap)** | Draf sering mencampuradukkan beban desain struktur dengan berat fisik genteng di pasaran. | **DISTINCTION ENFORCED:**<br>• SNI 1727:2020 menetapkan *beban mati desain struktural minimum* sebesar 0,77 kN/m² (~78,5 kg/m²) untuk *cement tile* dan 0,07–0,14 kN/m² (~7–14 kg/m²) untuk *metal deck*.<br>• Timbangan fisik material di pasaran: genteng beton ~40–50 kg/m², lembaran atap metal ~3,5–4,5 kg/m². | Planner menandai klaim ini dengan `distinction_notes` eksplisit agar Joko tidak menuliskan seolah-olah fisik genteng beton berbobot 78 kg/m². |
| **Kemiringan Atap (Derajat vs Persen)** | Tertukar antara 3°–5° (derajat) dan 5% (persen). | **UNIT INTEGRITY ENFORCED:**<br>Atap lembaran metal profil gelombang/rib dapat dipasang pada sudut kemiringan rendah 3° hingga 5° (derajat), sedangkan genteng beton membutuhkan sudut curam minimal 25° hingga 30° agar tidak tempias. | Planner melarang penggunaan satuan persen (%) untuk sudut kemiringan guna mencegah kebocoran akibat salah tafsir tukang. |
| **Termal & Akustik Atap Metal** | Draf marketing mengklaim atap metal modern "pasti kedap dan dingin". | **UNVERIFIED CLAIM BLOCKED:**<br>Atap metal lembaran secara fisik memiliki massa rendah sehingga meneruskan energi suara hujan dan meradiasikan panas tanpa isolasi. | Wajib menyertakan sistem pelengkap: insulasi peredam (lapisan aluminium foil/glasswool/PU foam) dan ventilasi rongga atap (*cross-ventilation*). |
| **Aturan Warna 60-30-10 (Japandi)** | Ditulis seolah-olah menjadi "hukum wajib arsitektur Japandi". | **CLASSIFIED AS OPTIONAL HEURISTIC:**<br>Rasio 60-30-10 adalah panduan visual dekoratif interior umum (60% warna dominan netral, 30% warna kayu sekunder, 10% aksen), bukan hukum mutlak Jepang maupun Skandinavia. | Planner mengelompokkan rasio ini ke dalam `optional_design_examples`, bukan `verified_evidence`. Penulis diinstruksikan menyajikannya sebagai panduan yang luwes. |
| **Perawatan Material Alami** | Membersihkan kayu dengan disiram detergen atau pemutih kimia. | **PRACTICAL GUIDELINE ENFORCED:**<br>Material kayu dan rotan cukup diseka kain mikrofiber lembap; hindari genangan air dan paparan sinar matahari terik langsung dari jendela barat. | Dikelompokkan dalam `practical_guidelines`. |

---

## 7. Nadia & Rina Safeguards

1. **Nadia Post-Substitution Grammar Guard:**
   - Dalam [src/lib/editorial/nadia-reader-voice.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/nadia-reader-voice.ts), fungsi `applyNadiaDeterministicPolish` kini dilengkapi regex penelaah repetisi:
     - Mencegah konjungsi berdampingan yang rusak akibat substitusi buta (seperti `tetapi ... tetapi`, `karena ... karena`, `namun ... namun`, `namun ... tetapi`).
     - Jika terdeteksi cacat sintaksis berulang, draft ditandai dengan saran revisi kontekstual dan tidak diloloskan secara serampangan.
2. **Pemisahan Dimensi Rina (Integritas Sumber vs Kualitas Bahasa):**
   - [src/lib/article/human-quality.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/article/human-quality.ts) tetap mempertahankan audit fakta (`evidence_integration`, `hasMissingClaimProvenance`) sebagai cek independen terhadap kelancaran gaya bahasa (`sentence_rhythm`, `editorial_voice`).
   - Rina tidak dapat memanipulasi atau memalsukan skor pembuktian fakta (*zero synthetic QA score*).

---

## 8. Test Execution & Verification Results

Semua pengujian dijalankan dan diverifikasi secara lokal:

```bash
# 1. Pipeline Integration Test Suite (7 Tes Baru)
node scripts/test-joko-winning-pipeline-integration.js
# Output:
# Test 1: Content Family Detection Across Diverse Topics -> PASS
# Test 2: Research Integrity & Factual Claims Taxonomy Audit -> PASS
# Test 3: Reader-Focused Outline & Heading Answering Contract -> PASS
# Test 4: Full Editorial Brief Compilation -> PASS
# Test 5: Joko Prompt Builder Integration with Editorial Brief -> PASS
# Test 6: Editorial Runtime Integration & Auto-Compilation of Brief -> PASS
# Test 7: Nadia Post-Substitution Grammar Safeguard -> PASS
# Status: ALL 7 JOKO WINNING PIPELINE INTEGRATION TESTS PASSED!

# 2. Nadia Reader Voice Test Suite (35 Tes)
node scripts/test-nadia-reader-voice.js
# Status: ALL 35/35 NADIA AUDIENCE & LANGUAGE EDITOR TESTS PASSED!

# 3. Human Quality Test Suite (22 Tes)
node scripts/test-editorial-human-quality.js
# Status: 22 Passed, 0 Failed

# 4. TypeScript Compilation & Typecheck
npx tsc --noEmit
# Status: Exit code 0 (Zero errors)
```

---

## 9. Remaining Blockers & Next Review Steps

> [!IMPORTANT]
> **Formula Artikel Khas RancangLoka V3 Berstatus PROVISIONAL:**
> - Rumusan V3 belum dideklarasikan sebagai formula final.
> - Tidak ada aktivasi publikasi otomatis (`AUTO_PUBLISH = OFF`).
> - Database D1 artikel publikasi (`Article 9992`, `Article 4`) tidak disentuh sama sekali.
> - Model `gpt-5.6-luna` beroperasi pada lingkungan runtime lokal yang siap ditinjau secara langsung oleh Chief Editor / Owner.

**Langkah Selanjutnya:**
Menunggu tinjauan dan konfirmasi pemilik editorial terhadap hasil integrasi Editorial Planner sebelum menguji penulisan naskah artikel baru.
