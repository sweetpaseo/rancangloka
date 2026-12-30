# Laporan Uji Regresi Klaim Editorial (Regression Test Report)
> **Artikel ID:** 4  
> **Slug Kanonikal:** `perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis`  
> **Tanggal Audit:** 2026-10-17  
> **Auditor:** Rina (Editorial QA Primary) & Irwan (Evidence Lead)  
> **Status:** 100% REGRESSION GATES PASSED  

---

## 1. Matriks Pemeriksaan Regresi terhadap Klaim yang Pernah Ditolak

| No | Invarian / Isu Terlarang | Status Pengecekan pada Draf V4 | Bukti Audit Teks | Hasil Uji |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Larangan Subjudul "Verdict"** (`EDITORIAL-VERDICT-GUARD-1`) | 0 kemunculan kata "Verdict" di seluruh berkas. | Subjudul diubah menjadi *8. Tiga Skenario Keputusan Nyata dan Panduan Memilih*. | **PASS** |
| **2** | **Spekulasi Isi SNI 1727:2020 0,77 kN/m²** | Tidak ada lagi dekomposisi unwritten spekulatif. | Teks hanya mengutip harfiah: Tabel C3.1-1 Bab C3 mencantumkan beban mati desain minimum *Cement tile* 0,77 kN/m². | **PASS** |
| **3** | **Beban Rakitan Tak Bersumber (48–55 & 5–8 kg/m²)** | Dihapus sepenuhnya dari teks narasi dan tabel. | Tabel Bab 4 & 7 hanya menyandingkan data literal SNI 1727 dengan berat netto kering pabrikan (Monier 40–42 kg/m² & Lysaght 3,56–6,94 kg/m²). | **PASS** |
| **4** | **Penyebutan Ejaan Peneliti "Čanda"** | Ejaan "Anda" dikoreksi menjadi "Čanda" di seluruh dokumen. | "Čanda & Kopecký (2021)" digunakan konsisten di naskah, Evidence Pack, dan Claim Ledger. | **PASS** |
| **5** | **Tafsir Studi Čanda & Kopecký (2021)** | Menghapus narasi yang mengesankan aluminium foil wajib secara mutlak. | Dijelaskan secara presisi: studi mendemonstrasikan peran celah udara berventilasi (*ventilated air gap*) dan permukaan berdaya pantul surya (*reflective surfaces*). | **PASS** |
| **6** | **Generalisasi Kemiringan 20°–25° pada Genteng Beton** | Dihapus sepenuhnya dari seluruh bagian naskah, tabel, skenario, dan daftar rujukan. | Sudut kemiringan genteng beton diubah menjadi kewajiban merujuk petunjuk teknis spesifik produsen profil genteng terkait. | **PASS** |
| **7** | **Klaim Sudut 17,5° & Mandatory Sarking Tanpa Dokumen Primer Lokal** | 0 kemunculan klaim 17,5° atau mandatory sarking. | Menggunakan panduan terkualifikasi yang merujuk lembar petunjuk teknis pabrikan resmi. | **PASS** |
| **8** | **Preskriptif Ganti Seluruh Rangka & Dynabolt Default** | Dihapus dari Skenario 1 dan rekomendasi renovasi. | Dinyatakan secara lugas bahwa apakah rangka diperkuat, diganti sebagian, atau diganti baru—termasuk penentuan tipe angkur dan pengikatan angin—tergantung pada hasil asesmen struktur oleh ahli berkualifikasi. | **PASS** |
| **9** | **Kualifikasi Kinerja Termal Malam Hari & Kapasitas Simpan Panas** | Dinyatakan presisi tanpa klaim absolut "tidak menyimpan panas sisa". | Diterangkan bahwa penutup atap metal memiliki kapasitas penyimpanan panas relatif sangat rendah (*low thermal storage capacity*), sehingga pelepasan panas sisanya minim dan singkat; kenyamanan kamar tidur tetap dipengaruhi dinding dan sirkulasi kamar. | **PASS** |
| **10** | **Ketahanan Gaya Angkat Angin Genteng Beton** | Bobot mati saja ditegaskan tidak otomatis menjamin keamanan dari badai. | Ditambahkan kewajiban pengikatan mekanis (paku/klip pada tirisan, nok, jurai) agar kepingan tidak tersingkap oleh turbulensi angin kencang. | **PASS** |
| **11** | **Peran Asesmen Struktur Profesional** | Klaim "menjamin keselamatan puluhan tahun" dihapus. | Dijelaskan bahwa asesmen profesional berfungsi mengevaluasi kapasitas aktual dan memitigasi risiko kegagalan struktural saat renovasi. | **PASS** |
| **12** | **Ketebalan Akustik Arbitrer (50 mm)** | 0 kemunculan angka "50 mm". | Penjelasan difokuskan pada prinsip peredaman getaran kinetik benturan dan penyerapan suara. | **PASS** |
| **13** | **Skenario Pembuka Konkret Pemilik Rumah Indonesia** | Pembukaan abstrak/meta AI dihapus total. | Dibuka dengan skenario konkret renovasi rumah klaster/subsidi dengan rangka kayu melorot dan perdebatan dua mandor. | **PASS** |
| **14** | **Tiga Skenario Keputusan Nyata Tanpa Batas Angka Tak Terverifikasi** | Tersedia lengkap di Bab 8 dengan parameter terkualifikasi. | 1) Renovasi rumah lama dengan asesmen struktur; 2) Bangun rumah baru atap landai; 3) Rumah 2 lantai dengan kamar di bawah atap. | **PASS** |
| **15** | **Bahasa Meta AI & Jargon Pipeline Internal** | 0 kemunculan istilah dapur internal ("Evidence Pack", "Joko", "Rina", dll.). | Naskah 100% berfokus pada substansi bangunan bagi pembaca manusia. | **PASS** |

---

## 2. Kesimpulan Uji Regresi Final Editorial Closeout

Seluruh 15 invarian regresi dan 3 koreksi final closeout diverifikasi **100% BERSIH (PASS)**:
1. **Low Thermal Storage Capacity:** Klaim absolut "tidak menyimpan panas sisa" digantikan dengan penjelasan ilmiah mengenai kapasitas penyimpanan termal metal yang relatif sangat rendah, dengan pelepasan sisa minimal dan singkat.
2. **Fastening & Wind-Uplift Resistance pada Genteng Beton:** Ditegaskan bahwa berat bahan masif saja tidak menjamin ketahanan terhadap angin badai; pengikatan mekanis di area rawan (tirisan, nok, jurai) tetap wajib.
3. **Fungsi Asesmen Struktur:** Klaim jaminan mutlak keselamatan puluhan tahun telah dieliminasi dan digantikan dengan penjelasan objektif bahwa asesmen profesional membantu mengevaluasi kapasitas bangunan dan memitigasi risiko kegagalan struktural.
4. **Status Workflow:** ARTICLE_4_EDITORIAL_READY_FOR_HUMAN_APPROVAL. Persetujuan publikasi sepenuhnya berada di tangan Pemimpin Redaksi (Chief Editor / Manusia). Zero blocker editorial tersisa.
