# 🚀 RancangLoka — Offline Checkpoint: Autonomous Pilot #10016 Preflight Complete

> **Tanggal:** 2026-11-22  
> **Status:** READY_FOR_PAID_EXECUTION  
> **Milestone:** `HERMES-AUTONOMOUS-PILOT-10016-PREFLIGHT`  
> **Target Artikel:** Pilot #10016 (`perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered`)  
> **Safety Invariants:** `AUTO_PUBLISH = OFF`, `manual_hold = 1`, `status = 'draft'`, `Zero Unauthorized Paid Spend ($0.00 spend on preflight)`

---

## 1. Ringkasan Eksekutif Preflight

Seluruh persiapan teknis untuk Autonomous Pilot #10016 telah selesai dan terbukti 100% lulus melalui pengujian regresi offline:

1. **Eliminasi Hardcoded Prompt Artikel #10015:**
   - Seluruh token spesifik artikel #10015 (kompor induksi, tungku gas, wajan stainless) telah dibersihkan sepenuhnya dari `src/lib/editorial/master-editorial-orchestrator.ts`.
   - Fungsi generik `compileDynamicStoryboardVisualSlots` secara dinamis menghasilkan slot visual berdasarkan `storyboard.cover` dan `storyboard.inline_slots` dari Nadia, serta topik dari SEON.

2. **Audit Evidence Pack Irwan (Topic 14 — Kanopi Teras):**
   - **Acoustic Rain Attenuation:** Angka palsu desibel ("25–28 dB vs 45–50 dB") dihapus total. Diganti dengan mekanisme fisik redaman getaran akustik melalui bantalan udara profil berongga ganda (*twin-wall UPVC*) vs resonansi lembaran tunggal pejal.
   - **Framing Structural Thickness:** Angka ketebalan non-standar ("2.3–3.2 mm") dihapus total. Diganti dengan standar SNI 1727:2020 profil baja hollow galvanis 40x80/50x100 mm (tebal nominal 1.4–2.0 mm) untuk beban ringan dan Wide Flange (WF 100/150) untuk beban mati kaca tempered laminated (25–30 kg/m²).
   - **Polycarbonate UV Durability:** Klaim mutlak "pasti kuning setelah 3 tahun" dihapus. Diganti penjelasan proteksi lapisan ko-ekstrusi anti-UV 50 mikron pada polikarbonat berkualitas dan penyegelan tepi kaca laminated dengan *neutral-cure silicone* untuk melindungi film interlayer PVB dari kelembapan.
   - **Roof Drainage Pitch:** Aturan kaku "wajib minimal 5–7 derajat" dihapus. Diganti kemiringan fungsional 2–5 derajat (penurunan 3.5–8 cm per meter bentang).

3. **Distribusi Visual Object-First v1.1 (Tepat 5 Slot):**
   - **Slot 1 (Featured Cover Hero):** `cand_10016_kling_cover`
   - **Slot 2 (Supporting Inline 1):** `cand_10016_kling_inline_1_karakter_fisik_dan_reda_1`
   - **Slot 3 (Supporting Inline 2):** `cand_10016_kling_inline_2_transmisi_cahaya_alami__2`
   - **Slot 4 (Supporting Inline 3):** `cand_10016_kling_inline_3_beban_mati_material_dan_3`
   - **Slot 5 (Pre-Closing Inline):** `cand_10016_kling_inline_pre_closing_decision` (posisi: `before_heading`, target: `## Jadi, bagaimana mengambil keputusan yang tepat untuk rumahmu?`)

4. **Hasil Verifikasi Suite:**
   - `scripts/test-autonomous-pilot-10016-preflight.mjs`: 14/14 PASS (100%).
   - `scripts/test-hermes-autonomous-editorial-v1.mjs`: 9/9 PASS (100%).
   - TypeScript `tsc --noEmit`: Code 0 (0 error).
   - Total Biaya Preflight: $0.00 USD (0 Kling units).

---

## 2. Model Anggaran & Estimasi Biaya Produksi Nyata

Untuk eksekusi live berbayar setelah otorisasi Owner:

| Komponen | Provider / Model | Kuantitas / Satuan | Biaya Efektif (Prepaid) | Biaya List Price |
|---|---|---|---|---|
| **Joko (Lead Content Writer)** | SumoPod GPT-6 Luna | 1 Naskah Lengkap (~1.200 kata) | ~$0.0125 USD | ~$0.0150 USD |
| **Budi (Object-First Visuals)** | Kling Image 3.0 (2K Native) | 5 Visual x 8 Units = 40 Units | $0.0980 USD ($0.00245/unit) | $0.1400 USD ($0.00350/unit) |
| **Rina, Jefry, Sari** | Deterministic Guards & Local Edge | 0 Biaya API Eksternal | $0.0000 USD | $0.0000 USD |
| **Total Estimasi Proyek** | — | **40 Kling Units** | **~$0.1105 USD** | **~$0.1550 USD** |

*Hard Cap Anggaran Sistem: $0.30 USD (Biaya aktual $0.1105 jauh di bawah batas maksimum).*

---

## 3. Status Pipeline

```
STATUS: READY_FOR_PAID_EXECUTION
GATE: HOLDING FOR OWNER BUDGET APPROVAL
```
- Menunggu persetujuan eksplisit Owner: `OWNER AUTHORIZATION: APPROVED (KLING BUDGET: MAXIMUM 40 UNITS)`.
- Tidak ada panggilan API Kling berbayar atau SumoPod yang dijalankan tanpa otorisasi.
