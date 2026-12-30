# 🛡️ RancangLoka — Article A Controlled Luna Trial Preflight Acceptance Report

> **IDENTITAS LAPORAN TEKNIS & INTEGRITAS SISTEM**
> **Milestone:** `ARTA-CONTROLLED-LUNA-TRIAL-PREFLIGHT`
> **Tanggal & Waktu:** 24 Oktober 2026, 20:46 WIB
> **Status Preflight:** **PASS — READY FOR CONTROLLED SINGLE LUNA AUTHORING TRIAL**
> **Branch Git:** `feat/jev-lokamedia-integration`
> **HEAD Komit Basis:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`
> **Target Paket Bukti:** `scripts/content-bootstrap/restore-1/artA/evidence-pack.json`
> **Topik Artikel:** *Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?*
> **Otoritas Produksi:** **ZERO (Local Preflight Only — Zero External LLM Calls Made)**

---

## 1. Baseline & Verifikasi Integritas File

### A. Status Git & Lingkungan Kerja
- **Branch Aktif:** `feat/jev-lokamedia-integration`
- **HEAD Commit:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`
- **Working Tree:** Modifikasi lokal terkontrol pada engine semantik dwibahasa dan grounding, seluruh aset bukti historis dan trial terisolasi utuh.

### B. Hash Kriptografis (SHA-256) Berkas Kritis:
| Berkas Sumber / Aset | SHA-256 Checksum | Peran Sistem |
|---|---|---|
| `src/lib/editorial/bilingual-normalizer.ts` | `47b2c3564947acc1c73511bc19360246dec6567e6c40da7f04c5bd8a96cbe0ed` | Engine Proposisi Dwibahasa & Sub-tipe Material |
| `src/lib/editorial/claim-grounding.ts` | `9595811c3ae2f728f7f30cfaca66081ba069f25253f6c27b0104c33969323bbf` | Verifier Semantik Deterministik & Grounding Gate |
| `scripts/test-phase2c1-semantic-fallback.js` | `37fb427b48a0c19eee2c8352f5b7fc88fced36eb270d4f5367891adc6872aa10` | Suite Pengujian Pengerasan Semantik (36/36 PASS) |
| `scripts/content-bootstrap/restore-1/artA/evidence-pack.json` | `e8dbbc276b97574a5b8d5a50c30197aa5a729e5bcb93d0352acc76dc63f14c3a` | Paket Bukti Jendela Berkondensasi (Target Art A) |
| `scripts/content-bootstrap/restore-1/artB/evidence-pack.json` | `b0e74dc4d65f8f8eff1f2229a1343fa48bd28f52d00f961e05508b398cd31373` | Paket Bukti Thermal Bridge Aluminium (Baseline Art B) |

---

## 2. Rekonsiliasi Vonis Replay Artikel B (Task 1)

Audit independen dilakukan terhadap artefak hasil eksekusi Fase 2B dan pengujian Fase 2C.1 untuk menyelesaikan diskrepansi antara vonis `PASS` pada teks laporan Fase 2B dengan vonis `REVIEW_REQUIRED` pada runner replay:

### A. Akar Penyebab Diskrepansi
1. **Narasi Laporan Fase 2B (`RANCANGLOKA_PHASE2B_CROSS_LINGUAL_GROUNDING_REPORT.md`):**  
   Laporan menyatakan `PASS` dalam konteks **penyelesaian target kuratif Fase 2B**, yaitu:
   - 2 klaim *false negative* (`CLM-045` dan `CLM-021`) berhasil terverifikasi `ENTAILED` (100% terselesaikan).
   - 2 asersi target (`AST-034` dan `AST-047`) berhasil direkonsiliasi menjadi `EDITORIAL_INFERENCE` dan `NON_CLAIM_PROSE` (100% terselesaikan).
   - Valid claims count meningkat dari 13/15 menjadi 15/15 ($100\%$).
   - Penulis laporan menggeneralisasikan keberhasilan perbaikan target tersebut sebagai `PASS` naskah secara keseluruhan.
2. **Kenyataan Artefak Eksekusi Riil (`run-phase2b-trial-replay.js` & `trial-verdict.json`):**  
   Pada runner kode riil, penentuan vonis akhir dihitung secara ketat oleh rumus:
   ```javascript
   verdict: newGroundingAudit.isValid && newReconResult.metrics.unresolved_assertion_count === 0 ? 'PASS' : 'REVIEW_REQUIRED'
   ```
   Di dalam draf artikel asli Joko, terdapat 1 kalimat non-target yang belum dicakup oleh klaim bukti apa pun:
   > *"Pada musim hujan, periksa kembali apakah air muncul setelah hujan atau hanya ketika ruangan didinginkan."*
   
   Karena kalimat ini memuat asersi teknis diferensial dan tidak memenuhi pola pengecualian prosedural murni, ledger asersi menandainya sebagai `ARTICLE_ASSERTION_UNACCOUNTED`. Akibatnya:
   - `unaccountedAssertionsCount` = 1
   - `newGroundingAudit.isValid` = `false` (1 error)
   - `unresolved_assertion_count` = 1
   - **Vonis terkomputasi otomatis:** **`REVIEW_REQUIRED`**.

### B. Kesimpulan Regresi
**TIDAK ADA REGRESI SEMANTIK MAUPUN KODE.**  
Baik pada Fase 2B maupun Fase 2C.1, engine komputasi menghasilkan metrik yang 100% identik:
- Valid claims: 15 dari 15 klaim ($100\%$).
- Klaim bertentangan (*entailment mismatch*): 0.
- Klaim tidak dikenal (*unrecognized*): 0.
- Asersi tak terselesaikan: 1 kalimat (*residual unaccounted span*).
- Status akhir: `REVIEW_REQUIRED` (Fail-Closed).

Diskrepansi semata-mata adalah perbedaan antara pelaporan naratif keberhasilan remediasi target vs penegakan gerbang otomatis ketat end-to-end.

### C. Pemisahan Empat Tahapan Status Validasi:
1. **Grounding Validity (`isValid: false`):** Menilai apakah semua asersi deklaratif artikel memiliki bukti rujukan. Keberadaan 1 rentang tanpa bukti menyebabkan `isValid: false` (gagal-tutup).
2. **Assertion Reconciliation (`69/70 Spans Reconciled`):** Mengklasifikasikan rentang kalimat ke dalam taksonomi redaksional. 47 berbasis bukti, 1 inferensi editorial, 6 prosa non-klaim, 15 panduan praktis, dan 1 tak terselesaikan.
3. **Human Editorial Approval (`MANDATORY`):** Berdasarkan invarian keselamatan `AUTO_PUBLISH = OFF`, setiap naskah wajib melalui persetujuan manual manusia sebelum terbit.
4. **Overall Article Disposition (`REVIEW_REQUIRED`):** Status penjaga yang mencegah artikel dengan asersi tanpa bukti melompat langsung ke status siap publikasi tanpa telaah Chief Editor.

---

## 3. Hasil Preflight Paket Bukti Jendela Berkondensasi / Art A (Task 2)

Evaluasi kelayakan riset pada `scripts/content-bootstrap/restore-1/artA/evidence-pack.json`:

```
================================================================
EVIDENCE READINESS AUDIT: restore-1/artA
================================================================
Pack ID:                      pack_restore1_artA
Topik:                        Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?
Family:                       PROBLEM_SOLVER
Research Readiness Status:    READY_FOR_AUTHORING (Authoring Eligible: TRUE)
Kategori Pertanyaan Riset:    6 / 6 Terpenuhi Lengkap (100%)
Dokumen Diterima (Accepted):  7 Dokumen
Dokumen Ditolak (Rejected):   0 Dokumen (Nol Kontaminasi Medis/Out-of-Domain)
Total Klaim Tersedia:         172 Klaim
Stage A (Eligible Claims):    171 Klaim (1 excluded non-authorable)
Stage B (Selected Claims):    60 Klaim Terpilih untuk Outline
Stage B (Excluded Claims):    108 Klaim Dikecualikan (REVIEW_REQUIRED Peripheral)
================================================================
```

### A. Inventaris 7 Dokumen Sumber Sah & Terverifikasi:
1. **Architectural glass** (`SRC-OPEN-WIKI-ARCHITECTURAL_GLASS` — Wikimedia Foundation): Prinsip fisik kaca ganda, laminasi, annealed, dan sifat mekanis kaca.
2. **Thermal transmittance** (`SRC-OPEN-WIKI-THERMAL_TRANSMITTANCE` — Wikimedia Foundation): Nilai U-value, konduksi panas, radiasi, dan perhitungan transmisi termal fenestrasi.
3. **Curtain wall** (`SRC-OPEN-WIKI-CURTAIN_WALL` — Wikimedia Foundation): Rainscreen principle, infiltrasi udara, penetrasi air, dan pergerakan termal sambungan.
4. **Window** (`SRC-OPEN-WIKI-WINDOW` — Wikimedia Foundation): Jenis bukaan, profil kusen, kisi muntin, dan performa selubung.
5. **Silicone** (`SRC-OPEN-WIKI-SILICONE` — Wikimedia Foundation): Sifat elastisitas, daya tahan cuaca, degradasi seal perimeter, dan sealing rongga.
6. **A Brief Guide to Mold, Moisture and Your Home** (`SRC-GOV-EPA-MOLD` — U.S. Environmental Protection Agency): Ambang batas kelembapan relatif (<60%, ideal 30–50%), ventilasi uap alat rumah tangga, pencegahan jamur, dan kondensasi pada jendela.
7. **THERM: Two-Dimensional Building Heat-Transfer Modeling Software** (`SRC-GOV-LBNL-THERM` — Lawrence Berkeley National Laboratory): Pemodelan perpindahan panas dua dimensi fenestrasi dan jembatan termal kusen.

### B. Konsistensi ID Klaim & Kualitas Bukti:
- Seluruh 60 klaim Stage B memiliki `qualified_claim_id` dengan awalan sah `pack_restore1_artA::CLM-xxx`.
- Seluruh klaim terpilih terikat pada cuplikan teks bukti riil (`evidence_passage_ids`) dan URL kanonikal.
- Nol klaim palsu atau klaim tanpa dokumen rujukan.
- Nol pelanggaran *Monetary Silence* (klaim biaya rupiah dilarang keras).

**Vonis Task 2:** **PASS (READY FOR AUTHORING).**

---

## 4. Metadata Kompilasi Prompt Joko (Task 3)

Prompt Joko dikompilasi secara lokal tanpa pemanggilan model eksternal melalui `buildJokoPrompt()`:

```
================================================================
JOKO COMPILED PROMPT PREFLIGHT METRICS
================================================================
Evidence Pack ID:             pack_restore1_artA
Karakter System Prompt:       9,096 karakter (91 baris)
Karakter User Prompt:         30,559 karakter (132 baris)
Total Karakter Prompt:        39,655 karakter
Estimasi Token Input:         ~10,436 tokens
System Prompt SHA-256:        6370bb918a994ef06b97063a8a3eeadba055f1f8cb159d33b49e1a1792d1a37c
User Prompt SHA-256:          c8dbad5b37e96bfa0fc827e387c2aa5b214041b65b6ec67e584f234cb0c3e7b1
Full Prompt SHA-256:          3718ecc8c3df3ac4f63d770943a8f1c71a043e567b83c66d8cc3e00cd243314b
Prompt Leak Audit:            PASSED (Nol kebocoran data terlarang)
Penyedia Terkonfigurasi:      sumopod
Model Terkonfigurasi:         gpt-5.6-luna
Batas Token Output:           8,000 tokens
Tahapan LLM Tambahan:         NOL (Strictly 1 single generation stage)
================================================================
```

### A. Struktur 4 Subbab Outline Editorial:
1. **Subbab 1:** *Memahami Masalah Pokok di Lapangan* (Gejala embun pada kaca/kusen, perbedaan kondensasi vs kebocoran, peran titik embun).
2. **Subbab 2:** *Pertimbangan Teknis dan Pilihan Solusi* (Pengaruh kelembapan udara tropis, konduktivitas kusen aluminium, nilai U-value kaca).
3. **Subbab 3:** *Langkah Penanganan Praktis dan Perawatan* (Pengaturan ventilasi, pembuangan uap air alat rumah tangga, inspeksi seal silikon perimeter).
4. **Subbab 4:** *Keputusan yang Tepat untuk Rumah Anda* (Serah terima keputusan ramah pemilik rumah, pertimbangan biaya operasional vs penggantian profil).

### B. Distribusi Kata Kunci Fisika Kritis pada User Prompt:
- `kondensasi`: 5 kemunculan
- `titik embun` / `dew point`: 3 kemunculan
- `kelembapan` / `humidity`: 13 kemunculan
- `ventilasi`: 7 kemunculan
- `thermal bridge`: 2 kemunculan
- `kusen`: 3 kemunculan
- `kaca`: 7 kemunculan

**Vonis Task 3:** **PASS (PROMPT VERIFIED & READY).**

---

## 5. Pemeriksaan Keselamatan Fase 2C.1 & Analisis Kerentanan (Task 4)

### A. Verifikasi Penegakan Pengerasan Semantik
1. **Penolakan Sub-tipe Kaca:** Kasus `NEG-04` (kaca tempered diklaim memiliki interlayer PVB dari bukti kaca laminasi) terbukti **100% ditolak (`NOT_ENTAILED`)**.
2. **Invarian Otoritas Fallback:** Fallback leksikal terbukti diblokir saat terdapat `hasUnresolvedConflict`.
3. **Penjaga Kontradiksi Analog:** Seluruh 5 penjaga analog (balok beton vs kusen aluminium, genteng beton vs atap seng, keramik vs vinil, insulasi vs waterproofing, kondensasi vs bocor hujan) terbukti menolak distorsi fakta (`NOT_ENTAILED`).
4. **Isolasi Lintas Paket:** Klaim dengan awalan paket asing (`foreign_pack_roof::CLM-028`) terbukti ditolak seketika oleh runtime `validateClaimGrounding`.

### B. Analisis Kerentanan Fallback Leksikal yang Masih Ada
> **Pertanyaan Audit:** *Dapatkah fallback leksikal saat ini meloloskan asersi yang tidak didukung bukti jika tidak ada kontradiksi semantik eksplisit yang dikenali?*

**JAWABAN FORENSIK: YA (TERBATAS PADA ASPEK OVERLAP LEKSIKAL TINGGI DILUAR KAMUS).**
- **Mekanisme Risiko:**  
  Jika draf naskah memuat kalimat asersi yang mengarang detail teknis di luar kamus konsep kanonikal (misalnya *"lapisan film perak penolak radiasi"*), namun kalimat tersebut meminjam 4 atau lebih kata dari klaim sumber (misalnya *kaca*, *kusen*, *jendela*, *panas*), maka:
  - Tidak ada kontradiksi polaritas atau angka yang terpicu.
  - Subjek baru tidak terdaftar dalam kamus material mismatch.
  - Kondisi baris 443 `claim-grounding.ts` (`sharedTokens.length >= 4`) akan terpenuhi, sehingga verifier leksikal mengembalikan `ENTAILED`.
- **Pertahanan Berlapis (*Defense-in-Depth*):**
  1. Ledger asersi (`buildArticleAssertionLedger`) memeriksa kelengkapan span artikel secara independen.
  2. Rina Editorial QA memeriksa keaslian istilah produk dan ketiadaan klaim absolut.
  3. Chief Editor Human Approval bertindak sebagai otoritas gerbang terakhir sebelum penerbitan.
  4. Rekomendasi masa depan: Integrasi NLI probabilistik terikat untuk menggantikan fallback leksikal secara permanen.

**Vonis Task 4:** **PASS WITH NOTED LIMITATION.**

---

## 6. Batasan Otorisasi Berbayar & Parameter Eksekusi (Task 5)

Mekanisme perlindungan pemanggilan API berbayar pada runner uji coba telah diverifikasi:

1. **Otorisasi Eksplisit Wajib:**  
   Eksekusi API berbayar dikunci secara fail-closed oleh pemeriksaan ganda:
   ```javascript
   const isExplicitlyAuthorized =
     process.argv.includes('--owner-authorized') ||
     process.env.OWNER_PAID_TRIAL_AUTHORIZED === '1';
   ```
   Tanpa flag/variabel ini, skrip langsung berhenti pada status `PAID_TRIAL_UNAUTHORIZED` sebelum inisialisasi jaringan.
2. **Transparansi Pra-Eksekusi:**  
   Penyedia (`sumopod`), endpoint (`ai.sumopod.com`), model (`gpt-5.6-luna`), budget token (8000), estimasi token input (~10.436 tokens), dan hash prompt ditampilkan ke layar operator sebelum eksekusi.
3. **Maksimal Tepat 1 Permintaan:**  
   Eksekusi hanya memanggil 1 kali `providerLuna.generate()`. Tidak ada loop, tidak ada rekursi.
4. **Nol Percobaan Ulang (`maxRetries = 0`):**  
   Ditegakkan langsung pada level konfigurasi provider HTTP.
5. **Nol Penyedia Cadangan (*No Fallback Provider*):**  
   Bila terjadi kegagalan jaringan atau timeout, eksekusi langsung gagal tanpa mengalihkan panggilan ke OpenAI atau Google Gemini berbayar.
6. **Nol Panggilan LLM untuk Nadia/Rina:**  
   Evaluasi Nadia dan Rina dalam trial ini berjalan 100% pada aturan deterministik lokal tanpa panggilan LLM tambahan.
7. **Isolasi Artefak:**  
   Seluruh output trial akan ditulis ke direktori mandiri baru:  
   `scripts/content-bootstrap/trials/trial-<timestamp>-luna-restore1-arta/`
8. **Tidak Ada Persistensi Otorisasi:**  
   Flag otorisasi berada di memori proses CLI sesaat dan musnah seketika saat proses selesai, mencegah kebocoran otorisasi ke uji coba berikutnya.
9. **Kerahasiaan Kunci Terjaga:** Kunci API diselesaikan dari environment lokal tanpa dicetak ke layar atau artefak log.

**Vonis Task 5:** **PASS (AUTHORIZATION BOUNDARY SECURED).**

---

## 7. Rekomendasi Keputusan Akhir (GO / NO-GO)

Berdasarkan hasil preflight komprehensif tanpa pemanggilan LLM eksternal:

| Parameter Evaluasi | Status | Keterangan |
|---|:---:|---|
| Kesiapan Riset & Bukti (`restore-1/artA`) | **PASS** | 7 sumber accepted, 60 klaim terpilih, nol kontaminasi medis. |
| Kompilasi & Keamanan Prompt Joko | **PASS** | 4 subbab seimbang, nol semantic leak, fokus kondensasi & titik embun. |
| Eliminasi Cacat Fase 2C (`NEG-04`) | **PASS** | 100% ditolak deterministik, invarian otoritas fallback ditegakkan. |
| Rekonsiliasi Replay Artikel B | **PASS** | Diskrepansi terurai tuntas; 100% bebas regresi semantik. |
| Batasan Otorisasi Berbayar | **PASS** | Terkunci fail-closed di balik flag `--owner-authorized`. |

### **REKOMENDASI: GO — READY FOR ONE CONTROLLED LUNA TRIAL**
> **Syarat Pelaksanaan:**  
> Uji coba penulisan Artikel A hanya boleh dijalankan sebagai **satu permintaan terisolasi mandiri**, dengan argumen eksplisit `--owner-authorized`, dan wajib berhenti untuk tinjauan pemilik (*Owner Review*) setelah draf selesai ditulis dan diverifikasi oleh gerbang lokal.

---

🛑 **STOP FOR OWNER REVIEW.**
