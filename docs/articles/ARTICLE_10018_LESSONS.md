# 📚 Pembelajaran Editorial & Teknis — Artikel #10018

> **Dokumentasi Internal RancangLoka — Pembelajaran Pasca-Audit Pilot V1**  
> **Topik:** *Waterproofing Dak Beton Rumah: Membran Bakar, Semen Slurry, atau Poliuretan Cair?*  
> **Slug Kanonikal:** `memilih-waterproofing-dak-beton-rumah-bocor`  
> **Target Database:** Cloudflare Staging D1 (`rancangloka_staging_db`, ID: `10018`)  
> **Kategori Editorial:** `Sistem & Konstruksi Rumah` (`category_id = 8`)  
> **Status:** `draft` | `manual_hold = 1` | `AUTO_PUBLISH = OFF`  
> **Focus Keyword:** `waterproofing dak beton` (Hadir alami di kalimat pertama dan kalimat penutup)

---

## 1. Pelajaran Faktual & Penulisan Editorial (Conversational 2.1)

### A. Kemiringan Dak (*Roof Slope & Positive Drainage*)
* **Cacat Awal:** Menggeneralisasi angka tunggal *"kemiringan minimal 1 hingga 2 persen"* sebagai aturan universal.
* **Standar Baru:** Menghapus generalisasi angka tunggal. Menekankan prinsip **drainase positif (*positive drainage*)**, yaitu kemampuan permukaan mengalirkan air hujan secara tuntas ke corong pembuangan (*roof drain/scupper*) tanpa menyisakan genangan. Besaran kemiringan lantai (*appropriate slope screed*) wajib merujuk pada bentang dak, jarak/kapasitas corong, serta rekomendasi teknis dari produsen sistem penutup atap yang diaplikasikan.

### B. Batas Kelembapan Beton (*Concrete Moisture & ASTM D4263*)
* **Cacat Awal:** Mengklaim bahwa uji plastik 24 jam (ASTM D4263) membuktikan batas numerik kelembapan 4–5%.
* **Standar Baru:** ASTM D4263 adalah **metode indikasi kualitatif (*qualitative method*)** untuk mendeteksi migrasi uap air kapiler ke permukaan (titik embun/penggelapan beton). Ambang batas kadar air numerik wajib merujuk secara ketat pada lembar data teknis (*Technical Data Sheet* / TDS) produsen produk dan diukur dengan alat pengukur kelembapan terkalibrasi (*concrete moisture meter* atau probe kelembapan relatif).

### C. Uji Rendam Air & Verifikasi Beban Struktur (*Flood Test*)
* **Cacat Awal:** Menetapkan waktu pengeringan universal (24–48 jam atau 48–72 jam) dan kedalaman genangan/durasi arbitrer (3–5 cm selama 24–48 jam).
* **Standar Baru:** Durasi pengeringan matang (*curing time*), kedalaman genangan air, serta lamanya pengujian wajib mengikuti petunjuk resmi produsen. **Paling krusial:** Kapasitas daya dukung struktur pelat dak (*structural load capacity*) dan lendutan izin wajib diverifikasi aman oleh perencana/pengawas struktur sebelum air digenangkan, karena beban air genangan menambah beban mati sementara yang sangat signifikan (10 kg/m² per 1 cm genangan).

### D. Takarir Visual Objektif (*Captions Free of Performance Claims*)
* **Cacat Awal:** Takarir mengklaim bahwa foto membuktikan bahwa atap *"aman dari rembesan musiman"* atau *"terlindungi sempurna"*.
* **Standar Baru:** Foto tidak dapat membuktikan kinerja kedap air yang tak kasat mata. Seluruh takarir wajib bersifat deskripsi objektif elemen konstruksi fisik lapangan (misalnya: *penyelesaian screed mengarah ke corong*, *pembuatan plint chamfer semen*, *aplikasi pelapis semen polimer dengan jaring penguat*, dll).

---

## 2. Audit Otonomi Hakiki (*The True Autonomy Audit*)

| Parameter | Hasil Audit Riil | Catatan Jujur |
| :--- | :---: | :--- |
| **Status Otonomi** | **FAIL** | Proses tidak berjalan *zero-touch*; butuh intervensi perbaikan kode manual berulang. |
| **Manual Script Edits** | **5 Kali Edit Kode Manual** | Skema kolom D1, parsing FAL_KEY, slicing assertion HTML, karakter ampersand mentah, dan case sensitivity `&AMP;` pada Sharp XML. |
| **Eksekusi Gagal / Rerun** | **5 Kali Rerun** | 5 kegagalan sebelum berhasil pada iterasi ke-6. |
| **Image Retries vs Pipeline Retries** | **0 Image Retry / 5 Pipeline Retries** | 5 visual berhasil di-generate pada upaya pertama fal.ai ($0.1795 USD). Seluruh kegagalan terjadi pada plumbing pipeline. |
| **Integrasi Agen SEON → SARI** | **Tersimulasi dalam Skrip Batch** | Belum berjalan melalui siklus agen dinamis multi-turn otonom di `MasterEditorialOrchestrator`. |

---

## 3. Aset Visual Terikat (Preserved 5 Visuals)

1. **Cover Hero (Slot 1):** Kling Image 3.0 Native 2K ($0.0280 USD) — `art10018_cover_hero_1200w.webp`
2. **Inline 1 (Slot 2):** Kling Image 3.0 Native 2K ($0.0280 USD) — `art10018_inline_mengapa_dak_beton_atap_tetap__1_1200w.webp`
3. **Inline 2 (Slot 3):** Kling Image 3.0 Native 2K ($0.0280 USD) — `art10018_inline_titik_rawan_pertemuan_lantai__2_1200w.webp`
4. **Inline 3 (Slot 4):** Seedream 5.0 Pro T2I ($0.0675 USD) — `art10018_inline_tiga_pilihan_sistem_waterpro_3_1200w.webp`
5. **Pre-Closing (Slot 5):** Kling Image 3.0 Native 2K ($0.0280 USD) — `art10018_inline_pre_closing_decision_1200w.webp`

* **Total Belanja API:** **$0.1795 USD** (Pagu keras $0.2500 USD terjaga ketat).
* **Live Reader Preview Staging URL:**  
  `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/memilih-waterproofing-dak-beton-rumah-bocor?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoibWVtaWxpaC13YXRlcnByb29maW5nLWRhay1iZXRvbi1ydW1haC1ib2NvciIsImFydGljbGVfaWQiOjEwMDE4LCJpYXQiOjE3OTU0MjY2MDgsImV4cCI6MTc5NTUxMzAwOCwic2NvcGUiOiJyZWFkX29ubHkifQ.GDzV29M9bsq2_UhspNxY9MFszsW90hK-tbpN-2vRh3Q`

---

## 4. Tiga Pokok Kajian Utama Terverifikasi (Summary Sync)

1. **Drainase Positif & Kemiringan Atap:**  
   `Cegah genangan air statis dengan memastikan dak memiliki drainase positif yang mengalirkan air hujan tuntas ke corong pembuangan, dengan kelandaian yang disesuaikan bentang atap dan sistem penutup.`
2. **Detail Pertemuan Dinding Parapet:**  
   `Sudut temu pelat lantai dan dinding parapet memerlukan detail transisi khusus, seperti plint lengkung (chamfer) mortar semen, untuk mengurangi tegangan tarik dan mencegah sobeknya material kedap air.`
3. **Ketahanan UV Berdasarkan Formulasi Poliuretan:**  
   `Ketahanan terhadap paparan matahari langsung bergantung pada formulasi kimia: varian poliuretan alifatik atau lapisan berpelindung anti-UV tahan terbuka, sedangkan poliuretan standar dan semen slurry membutuhkan plesteran pelindung.`
