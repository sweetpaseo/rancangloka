# 📚 Pembelajaran Editorial & Teknis — Artikel #10030

> **Dokumentasi Internal RancangLoka — Batch 01 Backlog Recovery (Day 2-A)**  
> **Topik:** *Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat*  
> **Slug Kanonikal:** `panduan-memilih-smart-lock-pintu-utama-rumah`  
> **Target Database:** Cloudflare Staging D1 (`rancangloka_staging_db`, ID: `10030`)  
> **Kategori Editorial:** `Smart Home & Otomasi` (`category_id = 2`)  
> **Status:** `draft` | `manual_hold = 1` | `AUTO_PUBLISH = OFF`  
> **Focus Keyword:** `smart lock pintu depan rumah` (Hadir alami di kalimat pertama dan kalimat terakhir)

---

## 1. Fondasi Faktual & Riset Keamanan Fisik (Irwan & Rina)

* **Kekuatan Bodi Mortise Baja SUS304:**
  * Standar mutu: **ANSI/BHMA A156.36** Grade 1 atau Grade 2.
  * Menghindari modul kunci digital murah bergagang tipis yang mudah didobrak atau dipatahkan paksa.
  * Lidah pengunci mati (*deadbolt*) berbahan baja padat ganda memberikan resistensi fisik nyata terhadap pembobolan mekanis.
* **Silinder Mekanis Manual Darurat (Fail-Safe Mandatori):**
  * Perangkat smart lock dilarang bergantung 100% pada rangkaian sirkuit elektronik.
  * Wajib menyertakan silinder mekanis manual berprofil anak kunci komputer (*dimple key*) dengan lubang kunci tersembunyi di bagian bawah handle.
* **Mitigasi Baterai Habis Total & Port USB-C Jumpstart:**
  * Sumber daya: 4–8 baterai alkaline AA berkualitas (dilarang menggunakan baterai carbon-zinc murah yang rentan bocor cairan asam korosif).
  * Alarm daya lemah aktif beberapa minggu sebelum baterai habis (sisa 15–20%).
  * Port darurat USB-C di sisi bawah handle untuk mengalirkan daya darurat seketika menggunakan powerbank saku tanpa merusak pintu.
* **Sensor Biometrik Semikonduktor vs Optik:**
  * Sensor semikonduktor kapasitif membaca pola kapiler lapisan dermis biologis hidup dalam waktu <0,5 detik.
  * Menolak cetakan sidik jari palsu 2D/silikon, jauh lebih aman dibanding sensor optik pemindai kaca lama.
* **Proteksi Cuaca Tropis & Dimensi Daun Pintu:**
  * Sertifikasi ketahanan debu dan air minimal IP54 (atau IP65 jika terkena tempias air sering).
  * Penempatan wajib dinaungi kanopi atau atap teras depan (kedalaman minimal 1,2–1,5 meter) untuk mencegah paparan sinar UV matahari langsung dan hujan badai.
  * Ketebalan pintu kayu solid minimal 38–40 mm dengan lebar bingkai samping (*stile*) minimal 100 mm.

---

## 2. Refinement Suara Editorial (Joko & Nadia)

* **Gaya Bahasa L4 Santai Berisi:** *"Berisi seperti ahli, ngobrol seperti teman"*.
* **Evaluasi Semantik Nadia:** **77/100** (Solid pass).
* **Catatan Nadia:** *"Strukturnya jelas, sapaan 'kamu' terasa akrab, dan kata kunci mengalir alami. Penjelasan teknis mortise baja, mitigasi baterai darurat dengan powerbank, dan fitur PIN samaran diuraikan dengan bahasa membumi yang menjawab ketakutan nyata pembaca."*
* **Integrasi Kata Kunci Alami:**
  * Kalimat pertama: *"Memilih **smart lock pintu depan rumah** berarti menimbang dua hal sekaligus: betapa praktisnya membuka pintu dengan sidik jari dan seberapa siap kunci itu saat elektroniknya bermasalah."*
  * Kalimat penutup: *"Jika bodi, silinder manual, daya cadangan, cuaca, dan daun pintu sudah cocok, **smart lock pintu depan rumah** bisa memberi kenyamanan tanpa membuatmu bergantung sepenuhnya pada elektronik."*

---

## 3. Akuntansi Biaya & Pagu Produksi Riil

* **Pagu Anggaran Disetujui Owner:** MAX **$0.1800 USD**
* **Realisasi Biaya LLM (GPT-6 Luna):**
  * Joko Authoring (9.349 token): $0.0165 USD
  * Nadia Semantic QA (4.723 token): $0.0070 USD
  * **Subtotal LLM:** **$0.0235 USD** (Di bawah plafon $0.0380 USD)
* **Realisasi Biaya Visual (Kling Image 3.0 Native 2K):**
  * 5 Aset 2K (1 Cover + 4 Inlines = 40 Units): **$0.1400 USD**
* **Total Pengeluaran Produksi:** **$0.1635 USD**
* **Sisa Pagu Anggaran:** **$0.0165 USD** (Surplus / Efisien)

---

## 4. Integritas Visual & Peramban (Budi & CDP)

* **5/5 Aset Kling 2K Terverifikasi:**
  1. `cand_10030_kling_cover` -> `art10030_cover_hero_1200w.webp`
  2. `cand_10030_kling_inline1_mortise` -> `art10030_inline_1_mortise_cylinder_1200w.webp` (Subbab: Bodi mortise & silinder)
  3. `cand_10030_kling_inline2_biometric` -> `art10030_inline_2_biometric_sensor_1200w.webp` (Subbab: Sensor biometrik & PIN samaran)
  4. `cand_10030_kling_inline3_battery` -> `art10030_inline_3_battery_emergency_port_1200w.webp` (Subbab: Mitigasi baterai habis total)
  5. `cand_10030_kling_inline4_weather` -> `art10030_inline_4_door_weather_protection_1200w.webp` (Subbab: Proteksi cuaca tropis & pintu)
* **Audit Headless Chrome CDP:**
  * Desktop (1280x800): 100% PASS, 7/7 gambar loaded (cover + 4 inlines + avatar), 0 broken images, 0 horizontal overflow.
  * Mobile (390x844): 100% PASS, 0 broken images, 0 horizontal overflow.
  * Tangkapan layar tersimpan di: `staging_art10030_desktop.png` dan `staging_art10030_mobile.png`.

## 7. OLCI Real-World Learning Case: Visual Realism Failure & Staff Investigation (2026-11-25)

### A. Owner Feedback
> "Several smart lock illustrations appear technically unrealistic and visually incorrect. Image-generation prompting is a suspected cause, but the actual root cause must be investigated independently by the responsible staff."

### B. Independent Self-Evaluation by Budi (media_director_primary)
- **Root Cause Identified:** Prompt crowding dan pemaksaan dua bidang fisik tegak lurus (orthogonal planes) dalam satu makro shot.
- **Inline 1 Defect:** Meminta bodi mortise di sisi tebal daun pintu (stile) terlihat bersamaan dengan lubang kunci manual di bagian bawah handle luar. Secara fotografi dan fisik, kedua bidang ini tegak lurus (90 derajat), sehingga model difusi mengalami distorsi geometris.
- **Inline 3 Defect:** Menumpuk port USB-C, kabel braided, powerbank, indikator LED menyala, dan anak kunci dalam genggaman jari dalam satu frame makro.

### C. Event-Driven Collaboration with Irwan (researcher_primary)
- Irwan memberikan klarifikasi standar ANSI/BHMA A156.13 dan A156.36 terkait anatomi fisik mortise cassette vs escutcheon handle.
- Solusi disepakati: **Aturan Dekopling Perspektif Hardware** (Satu Gambar, Satu Bidang Kritis).

### D. Formulated Revised Prompts (Awaiting Owner Budget Authorization)
1. **Inline 1 (Mortise Focus):** Macro shot fokus murni pada pelat mortise stainless steel SUS304 di tepi daun pintu terbuka dengan deadbolt terjulur, tanpa memaksakan handle luar.
2. **Inline 3 (Emergency Jumpstart Focus):** Clean macro shot fokus pada port USB-C di sisi bawah bodi escutcheon dengan kabel terhubung, tanpa tumpukan powerbank dan anak kunci sekaligus.

### E. Durable Organizational Artifacts
- **Budi Experience Record:** `docs/shared-memory/06-staff-memory/budi-media-director/EXP-BUDI-10030-01.md`
- **Irwan Experience Record:** `docs/shared-memory/06-staff-memory/irwan-researcher/EXP-IRWAN-10030-01.md`
- **Collaboration Thread:** `docs/shared-memory/07-collaboration-threads/COLLAB-10030-BUDI-IRWAN.md`
- **Innovation Proposal:** `docs/shared-memory/00-innovation-inbox/PROP-2026-11-001.md`
- **Article #10030 Status:** **HOLD (`manual_hold = 1`)** di Staging D1. Zero image regenerations executed.
