# 🛡️ RancangLoka Offline Checkpoint: Hermes EU Autonomous Staging Canary (#10010)

**Tanggal / Waktu:** 2026-11-17T17:00:00+07:00  
**Baseline Git HEAD:** `feat/jev-lokamedia-integration`  
**Status Sesi:** `RANCANGLOKA_HERMES_CANARY_STAGING_COMPLETE`  
**Target Artikel:** **Artikel #10010** (*Mengatasi Plafon Kamar Mandi Berjamur Hitam: Solusi Exhaust Fan dan Cat Anti-Jamur*)  
**Eksekutor:** Tim Otonom Hermes (SEON, Irwan, Joko, Nadia, Budi, Sari, Rina, JEV)  
**Invarian Keselamatan:** `AUTO_PUBLISH = OFF` | `PRODUCTION_AUTHORITY = 0` | `JEV_MODE = shadow` | `Zero Remote Production Mutations` | `Zero Main Merges` | `Pagu Media Hard Cap <= US$0.30`

---

## 1. Ringkasan Eksekusi Canary Staging #10010

Eksekusi nyata alur kerja otonom penuh dari riset hingga CMS staging edge Cloudflare tanpa intervensi manual Gravy per artikel:

1. **Riset & Fakta (SEON / Irwan):**
   - Bukti empiris: SNI 6572-2:2024 (Tata Cara Perancangan Sistem Ventilasi Mekanis, 5–8 ACH).
   - Patologi bangunan: Fisika kelembapan relatif tropis > 70% dan perbedaan mendasar titik embun vs rembesan dak beton.
   - Kebijakan bukti: Nol klaim fiktif, zero monetary leak (*Monetary Silence*).

2. **Kepenulisan Naskah (Joko):**
   - Model: `gpt-6-luna` via SumoPod API.
   - Bahasa: Conversational Editorial 2.1, santai bersahaja seperti teman menjelaskan masalah rumah, sapaan "kamu/rumahmu".
   - **0 kata "Anda" (LULUS 100% BERSIH)**.
   - Paragraf ringkas: Terpanjang 43 kata (ideal 25–45 kata, maks 60 kata).

3. **Storyboard Visual & Keterbacaan (Nadia):**
   - Cover Hero: Visualisasi interior kamar mandi modern Indonesia dengan plafon bersih, exhaust fan, pencahayaan alami jendela es.
   - Inline Slot 1 (`ast_10010_s1_diagram`): Diagram diferensiasi diagnosis titik embun uap mandi vs rembesan dak beton/pipa. Target heading: `## Perhatikan pola noda dan kapan plafon terasa basah`.
   - Inline Slot 2 (`ast_10010_s2_diagram`): Diagram standar rekayasa ventilasi SNI 6572 (5–8 ACH, kemiringan pipa 1–2°, celah bawah pintu 1,5–2 cm). Target heading: `## Jika polanya mengarah ke kondensasi, bantu uap keluar`.

4. **Produksi Visual & Gerbang Biaya (Budi):**
   - Model Cover: fal.ai (`fal-ai/flux/schnell`).
   - Ukuran & Format: 1312x672 px, JPEG fotorealistis (466.814 bytes).
   - Pengeluaran Aktual fal.ai: **US$0.0030** (Sangat hemat, jauh di bawah batas pagu keras US$0.30).
   - Diagram Inline: 2 diagram SVG Plus Jakarta Sans murni tanpa ketergantungan JavaScript pihak ketiga.
   - Cloudflare R2 Binding: Seluruh aset diunggah ke bucket staging `rancangloka-media-staging`.

5. **Ingestion Kriptografis M2M (Sari):**
   - Endpoint: `POST https://rancangloka-staging.chandrajoyko.workers.dev/api/internal/v1/hermes-ingest`.
   - Keamanan: HMAC-SHA256 fail-closed, timestamp replay protection (±300 detik), Key ID `hermes_staging_key_v1`.
   - Status Ingestion: `HTTP 201 INGEST_CREATED` / D1 `draft` (`AUTO_PUBLISH = OFF`).
   - Idempotency Gate: Teruji aman menolak konflik dan melayani idempotent replay (`DUPLICATE_CONTENT`).

6. **Supervisi Kualitas & Mutu Tampilan (Rina & JEV):**
   - **Invarian H1 Tunggal:** LULUS (Tepat 1 H1 pada seluruh dokumen HTML).
   - **Persistensi Manifest:** Tersimpan di tabel `settings` staging D1 (`visual_manifest:slug:...` dan `visual_manifest:article:10010`).
   - **Mode Reader (`?mode=reader`):** Panel checklist persetujuan disembunyikan penuh, bebas gangguan navigasi bawah, tata letak bersih untuk evaluasi Pemimpin Redaksi.

---

## 2. Output Schema Sesuai Permintaan Owner

```text
HERMES_EU_REAL_EXECUTION: PASS
LLM_GENERATION: PASS
FAL_MEDIA_GENERATION: PASS
SIGNED_HMAC_INGEST: PASS
STAGING_D1_R2_BINDING: PASS
READER_PREVIEW_URL: https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/mengatasi-plafon-kamar-mandi-berjamur-hitam-solusi-exhaust-fan-dan-cat-anti-jamur?mode=reader
MANUAL_GRAVY_INTERVENTIONS: 0
ACTUAL_MEDIA_SPEND: US$0.0030
FINAL_VERDICT: READY_FOR_CHIEF_EDITOR_REVIEW
```
