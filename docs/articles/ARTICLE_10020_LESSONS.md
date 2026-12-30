# 📚 Pembelajaran Editorial & Teknis — Artikel #10020

> **Dokumentasi Internal RancangLoka — Validasi Produksi Konten Pasca-Konsolidasi DEC-10**  
> **Topik:** *Meja Dapur Granit, Marmer, atau Quartz: Mana yang Paling Tahan Noda dan Praktis?*  
> **Slug Kanonikal:** `perbandingan-meja-dapur-granit-marmer-quartz-rumah-tinggal`  
> **Target Database:** Cloudflare Staging D1 (`rancangloka_staging_db`, ID: `10020`)  
> **Kategori Editorial:** `Desain & Renovasi / Dapur` (`category_id = 2`)  
> **Status:** `draft` | `manual_hold = 1` | `AUTO_PUBLISH = OFF`  
> **Focus Keyword:** `meja dapur granit vs marmer` (Hadir secara alami di kalimat pembuka dan kalimat penutup)

---

## 1. Validasi Faktual & Standar Primer (Irwan & Rina)

### A. Koreksi Standar Primer (EN 15388:2020 vs ASTM C1795)
* **Koreksi:** Menghapus referensi keliru ASTM C1795 yang tidak relevan untuk batu lempengan meja dapur.
* **Standar Baru:** Menggunakan **EN 15388:2020** (*Agglomerated stone - Slabs and cut-to-size products for vanity and kitchen tops*) sebagai acuan resmi lempengan batu rekayasa/quartz bersama EN 14617-1/2, berdampingan dengan ASTM C615 (granit), ASTM C503 (marmer), ASTM C97 (daya serap air), ASTM C880 (kuat lentur), dan ISFA-201.

### B. Batasan Ketahanan Panas & Kejutan Termal (*Thermal Shock*)
* **Fakta Teknis:** Granit alami tahan panas tinggi di atas 250°C. Sebaliknya, engineered quartz mengandung 7%–10% resin polimer sintetis yang rentan gosong, retak mikro, atau mengalami perubahan warna permanen bila terpapar langsung panci panas mendidih di atas 150°C.
* **Aplikasi Praktis:** Penggunaan tatakan panas (*trivet*) wajib diterapkan sebagai kebiasaan pada semua meja dapur, terutama quartz.

### C. Fenomena Etching Asam pada Marmer (*Chemical Etching*)
* **Fakta Teknis:** Marmer kaya akan kalsium karbonat ($CaCO_3$) yang secara kimiawi langsung larut dan bereaksi terhadap zat asam rumah tangga (cuka, jeruk nipis, asam jawa, tomat).
* **Klarifikasi:** Reaksi kimia ini tidak dapat dicegah sepenuhnya oleh cairan pelapis pori (*penetrating sealer*), sehingga marmer lebih ideal untuk dapur bersih/pantry atau meja adonan pastry.

### D. Keamanan Silika Kristalin (RCS)
* **Fakta Teknis:** Bahaya silika kristalin (85%–95%) murni merupakan risiko kesehatan kerja bagi fabrikator saat pemotongan kering (*dry cutting*). Fabrikasi wajib menggunakan pemotongan basah (*wet cutting*) dan penyedot debu HEPA.
* **Klarifikasi:** Begitu lempengan quartz terpasang di rumah tinggal, material padat 100% stabil dan tidak melepaskan partikel apa pun ke makanan maupun pernapasan keluarga.

---

## 2. Refinement Suara Editorial (Joko & Nadia)

* **Gaya Bahasa L4 Santai Berisi:** *"Berisi seperti ahli, ngobrol seperti teman"*.
* **Evaluasi Semantik Nadia:** Skor **78/100**. Naskah terstruktur rapi, runut, dan langsung menjawab kebutuhan pemilik rumah. Catatan evaluasi menekankan pentingnya menjaga ritme percakapan tetap rileks saat menyajikan data angka dan spesifikasi teknis agar tidak berjarak seperti katalog bahan bangunan.
* **Integrasi Kata Kunci Alami:**
  * Kalimat pertama: *"Saat membandingkan meja dapur granit vs marmer, quartz sering ikut masuk sebagai pilihan ketiga yang menjanjikan perawatan lebih praktis."*
  * Kalimat penutup: *"Untuk memilih antara meja dapur granit vs marmer, cocokkan karakter itu dengan rutinitas rumahmu—dan pertimbangkan quartz jika kemudahan perawatan menjadi prioritas."*

---

## 3. Akuntansi Biaya & Pagu Produksi Riil

* **Pagu Anggaran Disetujui Owner:** MAX **$0.1800 USD**
* **Realisasi Biaya LLM (GPT-6 Luna):**
  * Joko Authoring (8,827 token): $0.0158 USD
  * Nadia Semantic QA (4,869 token): $0.0072 USD
  * **Subtotal LLM:** **$0.0230 USD** (Di bawah plafon $0.0380 USD)
* **Realisasi Biaya Visual (Kling Image 3.0 Native 2K):**
  * 5 Aset 2K (1 Cover + 4 Inlines = 40 Units): **$0.1400 USD** (Tarif resmi) / **$0.0980 USD** (Efektif prabayar)
* **Total Pengeluaran Produksi:** **$0.1630 USD**
* **Sisa Pagu Anggaran:** **$0.0170 USD** (Surplus / Efisien)

---

## 4. Integritas Visual & Peramban (Budi & CDP)

* **5/5 Aset Kling 2K Terverifikasi:**
  1. `cand_10020_kling_cover` -> `art10020_cover_hero_1200w.webp`
  2. `cand_10020_kling_inline1_texture` -> `art10020_inline_1_material_character_1200w.webp`
  3. `cand_10020_kling_inline2_prep` -> `art10020_inline_2_stain_acid_reality_1200w.webp`
  4. `cand_10020_kling_inline3_heat` -> `art10020_inline_3_heat_trivet_safety_1200w.webp`
  5. `cand_10020_kling_inline4_finish` -> `art10020_inline_4_decision_harmony_1200w.webp`
* **Audit Headless Chrome CDP:**
  * Desktop (1280x800): 100% PASS, 5/5 gambar termuat valid dan ter-decode, 0 broken, 0 horizontal overflow.
  * Mobile (375x667): 100% PASS, 0 broken images, 0 horizontal overflow.
  * Tangkapan layar tersimpan di: `staging_art10020_desktop.png` dan `staging_art10020_mobile.png`.
