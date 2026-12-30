# Editorial & Visual Lessons Learned: Article #10017
**Slug:** `cara-membuat-partisi-drywall-kedap-suara-antarkamar`  
**Milestone:** `AUTONOMOUS_EDITORIAL_PILOT_V1_RETROSPECTIVE`  
**Date:** 2026-11-23

---

## 1. Editorial & Acoustic Terminology Lessons
1. **STC Terminology & Assembly Precision:**
   - STC (*Sound Transmission Class*) adalah angka indeks komparasi laboratorium uji kedap suara berstandar ASTM E90, bukan angka penurunan desibel langsung di lapangan rumah nyata.
   - Angka STC harus selalu dirujuk ke susunan partisi spesifik (misal GA-600 File WP 1052 / WP 1053) dan tidak boleh disajikan sebagai klaim universal.
2. **Klaim Beban Struktural:**
   - Dilarang membuat klaim bahwa dinding partisi yang lebih ringan otomatis membuat renovasi lantai atas "jauh lebih aman secara struktural".
   - Selalu tekankan bahwa daya dukung struktur pelat dan balok eksisting tetap memerlukan verifikasi teknis tenaga ahli/insinyur struktur.
3. **De-duplikasi Paragraf:**
   - Pastikan tahap QA redaksional (Rina) secara ketat memeriksa paragraf yang berulang (seperti penjelasan batas redam frekuensi rendah dan batasan laboratorium) agar tidak lolos ke naskah final.

---

## 2. Visual Object-First Lessons
1. **Kegagalan Macro-Detail AI:**
   - Model generatif AI (Kling / Seedream) cenderung gagal saat menghasilkan material pasta/cairan elastis seperti *caulking sealant* pada close-up detail, sering menghasilkan gumpalan pasta melengkung atau sosis tebal yang tidak realistis.
   - **Solusi ke Depan:** Hindari detail makro ekstrim yang melibatkan deformasi fluida/pasta jika tidak didukung reference image murni. Fokuskan visual pada komponen konstruksi padat berskala nyata (sambungan rangka, panel gipsum, insulasi mineral wool).
2. **Kontinuitas Dinding Partisi:**
   - Gambar interior yang dimaksudkan menunjukkan partisi peredam suara tidak boleh memiliki bukaan terbuka (*open passage*), ceruk tembus, atau ventilasi yang membingungkan fungsi insulasi suara. Framing harus memotong rapat bidang dinding dari lantai ke plafon.
3. **Provider Selection & Cost-Efficiency:**
   - **Kling Image 3.0 (fal.ai):** Sangat unggul dalam rendering material baja ringan (*metal stud*), tekstur insulasi rockwool, dan interior arsitektural berskala luas (~$0.028 – $0.056 USD).
   - **Seedream 5.0 Pro (fal.ai):** Sangat unggul dalam pemahaman teks instruksi spesifik, pengeditan gambar terpandu (*image-edit*), dan komposisi native 16:9 ($0.0675 USD per generasi).
   - **Cloudflare Workers AI (Flux / SD):** Bebas biaya tambahan token eksternal, namun kurang presisi untuk detail teknis konstruksi mikro.

---

## 3. Autonomous Pilot V1 Baseline Invariants
- Naskah #10017 tetap abadi (*immutable*) di produksi.
- Golden Article #9993 tetap menjadi standar tertinggi kedalaman editorial Conversational Editorial 2.1.
- Pilot #10018 wajib berjalan dengan anggaran total yang disetujui satu kali oleh Owner, tanpa request berulang di tengah eksekusi.
