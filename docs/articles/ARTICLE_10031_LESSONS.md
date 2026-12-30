# 📚 Pembelajaran Editorial & Teknis — Artikel #10031

> **Dokumentasi Internal RancangLoka — Batch 01 Backlog Recovery (Day 2-B)**  
> **Topik:** *Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar*  
> **Slug Kanonikal:** `cara-menata-lampu-ruang-tamu-dengan-layering-pencahayaan`  
> **Target Database:** Cloudflare Staging D1 (`rancangloka_staging_db`, ID: `10031`)  
> **Kategori Editorial:** `Interior & Tata Ruang` (`category_id = 1`)  
> **Status:** `draft` | `manual_hold = 1` | `AUTO_PUBLISH = OFF`  
> **Focus Keyword:** `layering pencahayaan ruang tamu` (Hadir alami di kalimat pertama dan kalimat terakhir)

---

## 1. Fondasi Faktual & Standar Tata Cahaya (Irwan & Rina)

* **Solusi Anti-Rumah Sakit:**
  * Menghilangkan kebiasaan keliru memasang satu lampu downlight putih dingin (cool white 6500K) di tengah plafon yang memicu bayangan mata panda keras dan membuat sudut ruang mati.
* **Tiga Lapisan Cahaya (IESNA Lighting Handbook & CIBSE Standards):**
  1. *Ambient Lighting (100–150 lux):* Selimut penerangan dasar merata tanpa silau. Sumber: pendaran tersembunyi *indirect cove lighting* atau kap lampu gantung difus (2700K–3000K).
  2. *Task Lighting (300–500 lux):* Cahaya kerja terfokus untuk membaca santai atau aktivitas sudut tanpa mengganggu anggota keluarga lain (3000K–4000K).
  3. *Accent Lighting (50–100 lux):* Sorotan terarah (beam angle 24°–36°) pada lukisan, ambalan pajangan, atau tekstur dinding untuk menghadirkan kontras visual 3:1 hingga 5:1.
* **Kualitas Warna (Color Rendering Index - CRI > 80/90):**
  * Lampu murah ber-CRI rendah (<70) membuat ruangan pucat keabu-abuan.
  * Lampu LED ber-CRI 90+ mereproduksi spektrum warna matahari secara akurat sehingga serat kayu, kain sofa, dan makanan terlihat hidup dan kaya.
* **Manajemen Saklar & Kontrol Skenario Suasana:**
  * Memisahkan jalur saklar untuk tiap lapisan cahaya (*multi-gang switches*).
  * Menghadirkan skenario dinamis: terang fungsional siang hari, hangat santai sore hari, dan temaram intim saat malam hari untuk melepas lelah.

---

## 2. Refinement Suara Editorial (Joko & Nadia)

* **Gaya Bahasa L4 Santai Berisi:** *"Berisi seperti ahli, ngobrol seperti teman"*.
* **Evaluasi Semantik Nadia:** **79/100** (Solid pass).
* **Catatan Nadia:** *"Naskah sudah hangat, mudah diikuti, dan menyapa pembaca dengan natural. Pembukaannya berangkat dari masalah yang akrab, analoginya membantu, dan fokus keyword masuk dengan wajar tanpa kesan kaku."*
* **Integrasi Kata Kunci Alami:**
  * Kalimat pertama: *"Layering pencahayaan ruang tamu bisa membantu kamu mengubah ruangan yang terasa datar tanpa langsung mengganti seluruh plafon atau membeli lampu dengan watt lebih besar."*
  * Kalimat penutup: *"Dengan begitu, layering pencahayaan ruang tamu membuat rumahmu lebih lentur untuk menemani kegiatan sehari-hari."*

---

## 3. Akuntansi Biaya & Pagu Produksi Riil

* **Pagu Anggaran Disetujui Owner:** MAX **$0.1800 USD**
* **Realisasi Biaya LLM (GPT-6 Luna):**
  * Joko Authoring (8.200 token): $0.0146 USD
  * Nadia Semantic QA (4.982 token): $0.0075 USD
  * **Subtotal LLM:** **$0.0221 USD** (Di bawah plafon $0.0380 USD)
* **Realisasi Biaya Visual (Kling Image 3.0 Native 2K):**
  * 5 Aset 2K (1 Cover + 4 Inlines = 40 Units): **$0.1400 USD**
* **Total Pengeluaran Produksi:** **$0.1621 USD**
* **Sisa Pagu Anggaran:** **$0.0179 USD** (Surplus / Efisien)

---

## 4. Integritas Visual & Peramban (Budi & CDP)

* **5/5 Aset Kling 2K Terverifikasi:**
  1. `cand_10031_kling_cover` -> `art10031_cover_hero_1200w.webp`
  2. `cand_10031_kling_inline1_ambient` -> `art10031_inline_1_ambient_diffuse_1200w.webp` (Subbab: Tiga lapisan cahaya)
  3. `cand_10031_kling_inline2_task` -> `art10031_inline_2_task_reading_1200w.webp` (Subbab: Suhu warna dan CRI)
  4. `cand_10031_kling_inline3_accent` -> `art10031_inline_3_accent_feature_1200w.webp` (Subbab: Jebakan satu lampu / Kedalaman dinding)
  5. `cand_10031_kling_inline4_scenes` -> `art10031_inline_4_switch_scene_control_1200w.webp` (Subbab: Manajemen saklar dan skenario)
* **Audit Headless Chrome CDP:**
  * Desktop (1280x800): 100% PASS, 7/7 gambar loaded (cover + 4 inlines + avatar), 0 broken images, 0 horizontal overflow.
  * Mobile (390x844): 100% PASS, 0 broken images, 0 horizontal overflow.
  * Tangkapan layar tersimpan di: `staging_art10031_desktop.png` dan `staging_art10031_mobile.png`.
