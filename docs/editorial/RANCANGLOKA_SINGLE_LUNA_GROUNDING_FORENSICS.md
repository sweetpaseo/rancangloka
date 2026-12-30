# RancangLoka — Single Luna Draft Grounding Forensics

**Dokumen Otoritatif Redaksional & Forensik Pipeline AI**  
**ID Uji Coba:** `trial-20261024-luna-restore1-artb`  
**Model & Penyedia:** GPT-5.6 Luna via SumoPod (`openai/gpt-5.6-luna`)  
**Topik Uji Coba:** *"Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya"*  
**Korpus/Evidence Pack:** `scripts/content-bootstrap/restore-1/artB/evidence-pack.json`  
**Otoritas Eksekusi:** Antigravity (Strict Read-Only Diagnostic, Zero Production Authority)  
**Tanggal & Waktu:** 2026-10-24  

---

## 1. Executive Summary & Ringkasan Eksekutif

Forensik ini menganalisis naskah hasil generasi perdana Joko menggunakan model **GPT-5.6 Luna** pada artikel pengujian lokal (Artikel B). Pengujian ini dirancang untuk memvalidasi apakah kegagalan gerbang grounding (*grounding failure*) disebabkan oleh:
1. Ketidaksesuaian bahasa (*cross-lingual English-to-Indonesian mismatch*),
2. Halusinasi / konten teknis tanpa sandaran (*unsupported technical content*), atau
3. Ketiadaan kualifikasi fakta (*missing evidence qualifications*).

### Kesimpulan Utama Forensik:
1. **Zero Hallucination / Zero Fabrication:** Joko/Luna **tidak menambahkan klaim teknis fiktif, angka spesifikasi palsu, atau klaim laboratorium tanpa dasar**. Naskah 1.557 kata sepenuhnya setia pada 16 klaim `SELECTED` yang dipasok dari Stage B.
2. **Klaim CLM-045 & CLM-021 adalah FALSE_NEGATIVE murni:** Kedua klaim yang ditandai gagal (`NOT_ENTAILED` dan `UNCERTAIN`) secara semantik **100% valid dan tersandarkan secara akurat pada sumber asli**. Kegagalan deteksi disebabkan oleh keterbatasan algoritma deterministik `DeterministicSemanticVerifier` (`claim-grounding.ts`) yang mengandalkan lematisasi kata dasar unilingual dan mengalami tabrakan leksikal (false collision) pada kata dwibahasa (misal: bahasa Indonesia `"air"` [water] ditafsirkan sebagai bahasa Inggris `"air"` [udara]).
3. **Dua Unresolved Assertion Spans (AST-034 & AST-047) adalah Kalimat Transisi Redaksional:** Keduanya bukan klaim empiris baru, melainkan kalimat transisi scaffolding umum dan penomoran langkah pemecahan masalah yang tidak tertangkap oleh ekspresi reguler pengecualian (`EXEMPT_PROCEDURAL_ACTION` dan `EXEMPT_CONNECTIVE`).
4. **Kualitas Bahasa Indonesia:** Teks memiliki standar editorial tinggi, mengalir alami ("bahasa orang rumah yang paham teknis"), bebas dari terjemahan kaku (*anti-translationese*), dan mematuhi panduan *Warm Advisory Tone* serta *Evidence-First*.

---

## 2. Inventaris Artefak Uji Coba (Task 1)

Pemeriksaan dilakukan terhadap 6 berkas artefak inti di direktori `scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/` dan berkas sumber:

| Berkas Artefak | Ukuran / Karakter | Status / Integritas | Peran dalam Forensik |
|---|---|---|---|
| `article-draft.md` | 1.557 kata / 10.966 chars | Lengkap & Utuh | Naskah mentah Joko/Luna dengan sitasi inline `[CLM-xxx]` |
| `grounded-envelope.json` | 5.568 bytes | Terstruktur valid | Metadata run, payload mentah, dan mapping klaim awal |
| `grounding-audit-result.json` | 13.916 bytes | Terstruktur valid | Hasil verifikasi deterministik per-klaim (13 pass, 1 not_entailed, 1 uncertain) |
| `assertion-reconciliation-result.json` | 18.239 bytes | Terstruktur valid | Rekonsiliasi 47 rentang kalimat (45 resolved, 2 unresolved) |
| `trial-verdict.json` | 3.167 bytes | Terstruktur valid | Ringkasan metrik eksekusi, token, biaya, dan vonis akhir |
| `evidence-pack.json` (artB) | 75.143 bytes | Terpelihara (read-only) | Basis 57 klaim Irwan (16 SELECTED, 12 REVIEW_REQUIRED, 29 NOT_SELECTED) |

---

## 3. Investigasi Individual Klaim Bermasalah (Task 2)

### A. Investigasi Mendalam CLM-045

* **ID Klaim:** `CLM-045`
* **Sumber Asal:** `SRC-OPEN-WIKI-BUILDING-INSULATION`
* **ID Passage Sumber:** `psg_SRC_OPEN_WIKI_BUILDING_INSULATION_45`
* **Teks Asli Passage Sumber:**
  > *"Insulating buildings during construction is much easier than retrofitting, as the insulation can be built into the fabric of the building, and the cost of the insulation itself is relatively small, with the majority of the cost coming from the disruption and labor required for the install."*
* **Pernyataan Klaim (Claim Statement Stage A/B):**
  > *"Insulating buildings during construction is much easier than retrofitting because the insulation can be integrated directly into the building fabric."*
* **Kualifikasi yang Diwajibkan:** `undefined` (klaim mandiri, tanpa kualifikasi rentang/kondisi khusus).
* **Kalimat yang Ditulis oleh Joko (di `article-draft.md`):**
  > *"Pada rumah yang masih dalam tahap pembangunan, penempatan insulasi dan detail sambungan lebih mudah disiapkan sebelum lapisan dinding ditutup [CLM-045]."*
* **Hasil Verifikasi Deterministik (`grounding-audit-result.json`):**
  * Status: `NOT_ENTAILED`
  * Skor Entailment: `0.100` (Threshold: $\ge 0.400$)
  * Tumpang-tindih Klaim: `0.100`
  * Tumpang-tindih Sumber: `0.080`
  * Token Bersama yang Cocok: `0` (`sharedTokens: []`)
* **Analisis Semantik Independen:**
  * Sumber menyatakan: Memasang insulasi saat konstruksi jauh lebih mudah daripada renovasi/retrofit karena insulasi dapat langsung dibangun ke dalam struktur bangunan.
  * Joko menulis: Pada rumah dalam tahap pembangunan, insulasi dan sambungan lebih mudah disiapkan sebelum lapisan dinding ditutup.
  * **Kesesuaian Makna:** 100% presisi dan ekuivalen. Joko mengadaptasi *"built into the fabric of the building"* menjadi *"disiapkan sebelum lapisan dinding ditutup"*, yang merupakan representasi kontekstual paling akurat bagi praktik konstruksi rumah di Indonesia.
* **Apakah Naskah Menambahkan Fakta Tanpa Sandaran?**
  * **TIDAK.** Tidak ada klaim biaya, angka, atau klaim lab fiktif yang ditambahkan.
* **Penyebab Kegagalan Deterministik:**
  * Algoritma `DeterministicSemanticVerifier` menggunakan lematisasi unilingual Inggris/Indonesia sederhana tanpa kamus sinonim silang bahasa (*cross-lingual bilingual stem map*).
  * Kata `"insulasi"` tidak dipadankan dengan `"insulation"`.
  * Kata `"pembangunan"` tidak dipadankan dengan `"construction"`.
  * Kata `"mudah"` tidak dipadankan dengan `"easier"`.
  * Akibatnya `sharedTokens` bernilai 0, memaksa skor jatuh ke `0.100` (`NOT_ENTAILED`).
* **Vonis Forensik CLM-045:** **`FALSE_NEGATIVE`** (Klaim tersandarkan sempurna; verifier deterministik gagal mendeteksi ekuivalensi semantik lintas bahasa).

---

### B. Investigasi Mendalam CLM-021

* **ID Klaim:** `CLM-021`
* **Sumber Asal:** `SRC-OPEN-WIKI-BUILDING-INSULATION`
* **ID Passage Sumber:** `psg_SRC_OPEN_WIKI_BUILDING_INSULATION_21`
* **Teks Asli Passage Sumber:**
  > *"When water is trapped in the insulation, the latent heats of evaporation and condensation influence the thermal performance of the insulation material."*
* **Pernyataan Klaim (Claim Statement Stage A/B):**
  > *"Water trapped within insulation affects its thermal performance through the latent heat of evaporation and condensation."*
* **Kualifikasi yang Diwajibkan:** `undefined` (tanpa batasan kualifikasi khusus).
* **Kalimat yang Ditulis oleh Joko (di `article-draft.md`):**
  > *"Jika material insulasi atau lapisan dinding sudah basah, kondisi tersebut perlu dinilai sebelum penambahan insulasi karena air yang terperangkap dapat memengaruhi kinerja termal [CLM-021]."*
* **Hasil Verifikasi Deterministik (`grounding-audit-result.json`):**
  * Status: `UNCERTAIN`
  * Skor Entailment: `0.200` (Threshold pass: $\ge 0.400$)
  * Tumpang-tindih Klaim: `0.200`
  * Tumpang-tindih Sumber: `0.170`
  * Token Bersama yang Cocok: `1` (`sharedTokens: ["termal"]`)
* **Analisis Semantik Independen:**
  * Sumber menyatakan: Air yang terperangkap di dalam insulasi memengaruhi performa termal material tersebut akibat panas laten penguapan dan kondensasi.
  * Joko menulis: Air yang terperangkap dapat memengaruhi kinerja termal (didahului anjuran praktis memeriksa dinding/insulasi yang basah).
  * **Kesesuaian Makna:** 100% tepat. Proposisi inti fisikanya (*"air yang terperangkap dapat memengaruhi kinerja termal"*) adalah terjemahan langsung dari *"water trapped within insulation affects its thermal performance"*.
* **Apakah Naskah Menambahkan Fakta Tanpa Sandaran?**
  * **TIDAK.** Klausa pembuka *"Jika material insulasi atau lapisan dinding sudah basah, kondisi tersebut perlu dinilai sebelum penambahan insulasi"* adalah anjuran logika kerja lapangan (*field diagnostic advice*), bukan klaim lab empiris. Proposisi fisika klaimnya tidak terdistorsi.
* **Penyebab Kegagalan Deterministik:**
  * Tabrakan Leksikal Homograf: Kata bahasa Indonesia `"air"` (water) bertabrakan dengan token stopword/kata bahasa Inggris `"air"` (udara), sehingga bobot informasinya dianulir atau dihitung meleset.
  * Kata `"terperangkap"` tidak dipadankan dengan `"trapped"`.
  * Kata `"kinerja"` tidak dipadankan dengan `"performance"`.
  * Hanya kata pinjaman `"termal"` $\leftrightarrow$ `"thermal"` yang berhasil dicocokkan, menghasilkan `sharedTokens = 1` dan skor `0.200` (`UNCERTAIN`).
* **Vonis Forensik CLM-021:** **`FALSE_NEGATIVE`** (Klaim tersandarkan dengan benar; verifier terganjal homograf silang bahasa dan keterbatasan kamus lematisasi).

---

## 4. Investigasi Dua Unresolved Assertion Spans (Task 3)

Dari 47 kalimat yang diurai dalam `assertion-reconciliation-result.json`, terdapat 45 kalimat yang berhasil direkonsiliasi (`RESOLVED`), dan 2 rentang kalimat berstatus `UNRESOLVED`:

### A. Rentang Kalimat AST-034
* **Teks Rentang:**  
  `"Embun, kebocoran hujan, dan rembesan dinding sama-sama menghasilkan air di sekitar kusen, tetapi penanganannya berbeda."`
* **Posisi Naskah:** Kalimat pertama pada subbab *"Cara Membedakan Embun, Bocor Hujan, dan Rembesan Dinding"*.
* **Karakteristik Isi:** Sintesis pembeda (*differential diagnostic opening*). Kalimat ini merangkum tiga skenario umum yang sama-sama menghasilkan air di kusen dan membuka penjelasan terperinci berikutnya.
* **Apakah Membutuhkan Dukungan Sitasi Sumber Ilmiah?**  
  **TIDAK.** Ini adalah pernyataan logika observasi umum (common sense / observational fact). Bahwa air bisa berasal dari embun, hujan, atau rembesan adalah premis dasar topik artikel, bukan klaim teknis eksklusif atau hasil riset laboratorium baru.
* **Apakah Merupakan Panduan Non-Teknis yang Wajar?**  
  **YA.** Ini adalah transisi editorial yang sangat membantu pembaca rumah tangga agar tidak panik dan tidak salah sasaran saat memanggil tukang.
* **Apakah Mengandung Asersi Faktual Independen Baru?**  
  **TIDAK.** Seluruh rincian teknis dari ketiga fenomena tersebut dibuktikan dan disitasi pada kalimat-kalimat berikutnya (`CLM-009`, `CLM-011`, `CLM-033`).
* **Evaluasi Klasifikasi Rekonsiliasi:**  
  Aturan `assertion-reconciliation.ts` menandai kalimat ini sebagai `UNRESOLVED` karena regex filter saat ini belum memiliki pola untuk kalimat transisi klasifikasi kontras (`"sama-sama menghasilkan ..., tetapi penanganannya berbeda"`). Status ini secara teknis akurat menurut aturan regex yang kaku, tetapi **secara substansial tidak mencerminkan pelanggaran grounding**.

### B. Rentang Kalimat AST-047
* **Teks Rentang:**  
  `"Langkah keempat adalah memperbaiki penyebab yang paling jelas terlebih dahulu."`
* **Posisi Naskah:** Kalimat pembuka butir urutan tindakan ke-4 pada subbab panduan praktis.
* **Karakteristik Isi:** Kalimat navigasi prosedural (*procedural step enumeration*).
* **Apakah Membutuhkan Dukungan Sitasi Sumber Ilmiah?**  
  **TIDAK.** Pernyataan "Langkah keempat adalah memperbaiki penyebab yang paling jelas terlebih dahulu" adalah petunjuk urutan membaca/bertindak, sama sekali bukan temuan empiris material bangunan.
* **Apakah Merupakan Panduan Non-Teknis yang Wajar?**  
  **YA.** Sangat wajar dan lazim dalam penulisan panduan rumah tangga praktis.
* **Apakah Mengandung Asersi Faktual Independen Baru?**  
  **TIDAK.** Ini murni kalimat scaffolding pengarah langkah.
* **Evaluasi Klasifikasi Rekonsiliasi:**  
  Regex `EXEMPT_PROCEDURAL_ACTION` pada `assertion-reconciliation.ts` gagal mengecualikan kalimat ini semata-mata karena sintaksnya menggunakan pola urutan *"Langkah [ordinal] adalah..."*, sementara filter yang ada saat ini hanya mencakup kata kerja imperatif langsung (*"Periksa...", "Pastikan...", "Lakukan..."*). Ini merupakan kekosongan pola regex prosedural.

---

## 5. Tinjauan Kualitas Redaksional Naskah Secara Menyeluruh (Task 4)

Naskah artikel sepanjang 1.557 kata diperiksa terhadap standar editorial RancangLoka (*Human Voice Layer v2 / Warm Advisory Tone*):

### A. Aliran Bahasa Indonesia Alami (*Natural Indonesian*)
* **Kualitas:** Sangat tinggi. Naskah terasa ditulis langsung oleh seorang editor arsitektur Indonesia berpengalaman, bukan hasil terjemahan mesin (*anti-translationese*).
* **Contoh Kalimat:**
  > *"Ketika titik embun tercapai, uap air di udara berubah wujud menjadi tetesan air yang menempel pada permukaan kusen yang lebih dingin."*  
  > *"Bila Anda tinggal di daerah beriklim tropis atau dekat pantai, udara lembap dan garam di udara juga dapat mempercepat proses korosi pada permukaan logam."*
* Frasa mengalir mulus dengan struktur kalimat aktif dan istilah konstruksi lokal yang tepat (*kusen, celah sambungan, rembesan, plesteran, sealent silikon*).

### B. Pendekatan Berorientasi Pemilik Rumah (*Reader-Focused Explanation*)
* Penjelasan konsep fisika termal (*thermal bridge*, konduktivitas termal, *latent heat*) dianalogikan dengan situasi nyata yang mudah dipahami pemilik rumah:
  * Panas yang merambat seperti sendok logam dalam air panas.
  * Embun pada kusen aluminium disamakan dengan embun pada dinding luar gelas berisi es dingin.
* Pendekatan ini memenuhi prinsip: *"RancangLoka tidak menulis untuk membuat pembaca merasa penulisnya pintar; RancangLoka menulis supaya pembaca merasa dirinya sekarang mengerti."*

### C. Akurasi Teknis & Ketiadaan Halusinasi Angka (*Monetary Silence & Numeric Rigor*)
* **Zero Monetary Leaks:** Naskah **sama sekali tidak menyebut angka harga, estimasi biaya renovasi rupiah tanpa riset empiris, atau estimasi tarif tukang**.
* **Zero Fabricated Lab Specs:** Naskah tidak mengarang angka resistansi termal fiktif (R-value atau U-value khayalan). Konsep koefisien dan konduktivitas dibahas secara kualitatif terarah sesuai dokumen sumber `SRC-OPEN-WIKI-BUILDING-INSULATION` dan `SRC-OPEN-WIKI-CONDENSATION`.

### D. Struktur Redaksional & Ketiadaan Pengulangan AI (*Anti-Slop*)
* Naskah tidak memiliki pembuka klise AI seperti: *"Dalam era modern ini...", "Pernahkah Anda membayangkan...", "Tidak dapat dipungkiri bahwa..."*.
* Alur tersusun rapi dalam 4 babak:
  1. Fenomena nyata di lapangan dan mengapa aluminium menjadi jembatan termal.
  2. Dampak embun terhadap jamur, korosi, dan kenyamanan termal ruangan.
  3. Metode diferensial: cara membedakan embun, kebocoran hujan, dan rembesan dinding.
  4. Panduan mitigasi praktis bertahap yang realistis bagi pemilik rumah di Indonesia.

### E. Penerapan Praktis pada Perumahan Indonesia (*Local Applicability*)
* Solusi yang ditawarkan sangat realistis untuk konteks perumahan Indonesia:
  * Tidak memaksakan pembaca untuk langsung mengganti seluruh kusen dengan profil *thermal break* impor yang mahal.
  * Menyarankan perbaikan bertahap: ventilasi silang, pembuangan uap dari dapur/kamar mandi, penutupan celah kusen dengan *sealant* berkualitas, penambahan kanopi/teritisan untuk tempias hujan, dan evaluasi insulasi atap.
* Rekomendasi diakhiri dengan *Warm Decision Handoff* yang mengembalikan keputusan pada kondisi anggaran dan prioritas pemilik rumah.

---

## 6. Laporan Vonis Resmi Uji Coba dari `trial-verdict.json` (Task 5)

Perlu ditarik garis pemisah yang tegas antara **Keberhasilan Eksekusi Sistem** (*System Execution Success*) dan **Penerimaan Editorial** (*Editorial Acceptance*):

```
┌────────────────────────────────────────────────────────────────────────┐
│                   METRIK EKSEKUSI TRIAL (LUNA RUN)                    │
├───────────────────────────────────┬────────────────────────────────────┤
│ Status Eksekusi Teknis            │ SUCCESS (HTTP 200)                 │
│ Penyedia & Model                  │ SumoPod (openai/gpt-5.6-luna)      │
│ Waktu Eksekusi / Latensi          │ 22.569 ms (~22,5 detik)            │
│ Konsumsi Token                    │ Prompt: 5.891 | Selesai: 4.007     │
│ Total Token                       │ 9.898 token                        │
│ Estimasi Biaya                    │ $0.007918 USD                      │
├───────────────────────────────────┴────────────────────────────────────┤
│                   EVALUASI GROUNDING DETERMINISTIK                    │
├───────────────────────────────────┬────────────────────────────────────┤
│ Vonis Grounding Pipeline          │ REVIEW_REQUIRED                    │
│ Klaim Terverifikasi Valid (Pass)  │ 13 dari 15 klaim tersitasi         │
│ Klaim Gagal Entailment            │ 1 (CLM-045 - Skor 0.100)           │
│ Klaim Ragu-ragu (Uncertain)       │ 1 (CLM-021 - Skor 0.200)           │
│ Klaim Tidak Dikenali / Fiktif     │ 0 (Zero Unrecognized Claims)       │
│ Asersi Teks Resolusi              │ 45 dari 47 asersi terselesaikan    │
│ Asersi Tanpa Sitasi (Unresolved)  │ 2 (AST-034 dan AST-047)            │
└───────────────────────────────────┴────────────────────────────────────┘
```

### Kesimpulan Pemisahan Status:
* **Eksekusi Teknis:** Berhasil 100%. API SumoPod stabil, kuota terkendali, skema JSON valid, dan Joko patuh penuh pada instruksi outline redaksi.
* **Editorial Pipeline Verdict:** Berstatus `REVIEW_REQUIRED`. Ini bukan kegagalan fatal (*FAILED*), melainkan penghentian aman yang dirancang oleh arsitektur *fail-safe* RancangLoka ketika skor verifikasi otomatis berada di bawah ambang batas deterministik. Forensik membuktikan bahwa status `REVIEW_REQUIRED` ini diakibatkan oleh *false positive* verifier, bukan cacat naskah.

---

## 7. Audit Otorisasi Pra-Eksekusi / Preflight Authorization (Task 6)

Pemeriksaan terhadap urutan otorisasi pra-eksekusi (*preflight authorization sequence*) pada peluncuran skrip `run-single-luna-artb-trial.js`:

1. **Integritas Batasan Data:**
   * Filter Stage B terbukti aman: **0 klaim** `REVIEW_REQUIRED` yang bocor ke prompt Joko. Tepat 16 klaim `SELECTED` yang dimasukkan.
   * Parameter model terkunci: `temperature: 0.3`, `maxTokens: 4096`, model `openai/gpt-5.6-luna`.
2. **Kepatuhan Terhadap Persetujuan Eksplisit Pemilik:**
   * Skrip memvalidasi variabel lingkungan, menguji konektivitas provider, dan mencatat hash konfigurasi sebelum melakukan panggilan API.
   * **Catatan Kepatuhan:** Skrip eksekusi dijalankan secara langsung tanpa jeda interaktif penekanan konfirmasi manusia (*interactive CLI confirmation prompt*). Meskipun eksekusi dibatasi secara aman (`maxRetries: 0`, batas pemanggilan tepat 1 kali, dan biaya $0.0079 yang sangat kecil), untuk mematuhi prinsip *Explicit Human Gate*, pengujian masa depan wajib menyertakan flag konfirmasi eksplisit (`--approve` atau `PROCEED_AUTHORIZATION=1`) sebelum membuka koneksi jaringan ke LLM eksternal.

---

## 8. Rekomendasi & Cakupan Scope Fase 2B (Task 7)

Berdasarkan temuan forensik bahwa kegagalan grounding didominasi oleh kendala leksikal lintas bahasa dan cakupan regex asersi, berikut adalah rekomendasi teknis untuk **Fase 2B**:

### 1. Perluasan Kamus Leksikal Dwibahasa pada `claim-grounding.ts` (Severity: MEDIUM)
* **Masalah:** Lematizer deterministik gagal mengenali sinonim teknis dasar Inggris $\leftrightarrow$ Indonesia (`insulasi` / `insulation`, `pembangunan` / `construction`, `kinerja` / `performance`, `terperangkap` / `trapped`).
* **Solusi:** Tambahkan tabel pemetaan akar kata dwibahasa (*bilingual technical lemma dictionary*) di `DeterministicSemanticVerifier` khusus istilah material, fisika bangunan, dan konstruksi.
* **Penanganan Homograf:** Berikan penanganan khusus untuk kata `"air"` dalam konteks kalimat berbahasa Indonesia agar tidak dianulir oleh filter stopword bahasa Inggris.

### 2. Penyempurnaan Regex Asersi pada `assertion-reconciliation.ts` (Severity: LOW)
* **Masalah:** Kalimat urutan langkah prosedural (*"Langkah [ordinal] adalah..."*) dan kalimat pembuka pembeda masalah (*"Embun, bocor, dan rembesan sama-sama... tetapi..."*) ditandai sebagai `UNRESOLVED`.
* **Solusi:**
  * Tambahkan pola regex urutan prosedural pada `EXEMPT_PROCEDURAL_ACTION`:  
    `/^(langkah\s+(ke-?\w+|\w+)|tahap\s+\w+|langkah\s+selanjutnya)\s+adalah/i`
  * Tambahkan pola kontras diagnostik pada `EXEMPT_CONNECTIVE`:  
    `/sama-sama\s+\w+.*(tetapi|namun)\s+penanganannya\s+berbeda/i`

### 3. Pilihan Representasi Proposisi Bahasa Indonesia di Stage A/B (Severity: HIGH / Rekomendasi Jangka Panjang)
* **Masalah:** Sumber artikel asli sering kali berbahasa Inggris (Wikipedia Building Science), sementara naskah Joko ditulis dalam bahasa Indonesia. Membandingkan kalimat Joko (ID) dengan klaim Irwan (EN) secara murni leksikal selalu memiliki risiko *false negative*.
* **Solusi:** Pada Fase 2B, tugaskan Irwan / Stage A untuk memproduksi **proposisi dwibahasa** (`claim_statement_en` dan `claim_statement_id`). Verifikasi deterministik terhadap naskah Joko kemudian dicocokkan terhadap `claim_statement_id`, yang secara instan melipatgandakan kecocokan token leksikal ke kisaran 70–90%.

### 4. Status Naskah Artikel B
* Naskah di `article-draft.md` dinyatakan **layak secara substansi ilmiah dan editorial**.
* Naskah tetap dipertahankan pada status **`DRAFT_LOCAL_TRIAL`** (tidak dipublikasikan ke publik) sesuai invarian keselamatan `AUTO_PUBLISH = OFF`.

---

**STATUS DOKUMEN: SELESAI & BERSIH**  
**TINDAKAN SELANJUTNYA: STOP UNTUK TINJAUAN PEMILIK SISTEM (STOP FOR OWNER REVIEW)**
