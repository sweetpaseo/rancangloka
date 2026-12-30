# ⚖️ RancangLoka — Editorial Policy Conflicts & Contract Audit

**Baseline Commit:** `657f2c6` (`feat/jev-lokamedia-integration`)  
**Tujuan Audit:** Mengidentifikasi seluruh tumpang-tindih (*duplication*), kontradiksi (*contradiction*), aturan kaku (*hardcoding*), dan spesifikasi sempit per artikel (*article-specific leakage*) dalam seluruh dokumen kebijakan redaksi aktif RancangLoka.

---

## 1. Ringkasan Eksekutif Konflik Kebijakan

Basis kode RancangLoka saat ini memuat **5 lapisan kebijakan redaksi historis** yang ditambahkan secara bertahap sejak September hingga November 2026. Karena lapisan-lapisan sebelumnya tidak pernah dibersihkan saat kebijakan baru disahkan, terjadi kontradiksi aktif di runtime:

```mermaid
graph TD
    P1["Lapisan 1: Jakarta Editorial v2<br>(Lugas, Orang Rumah, Bebas Teori)"] --> P2["Lapisan 2: Warm Advisory Tone<br>(Konsultan Arsitektur Hangat, Edukatif)"]
    P2 --> P3["Lapisan 3: Conversational Editorial<br>(kamu/rumahmu, 0 'Anda', Paragraf <= 60 kata)"]
    P3 --> P4["Lapisan 4: Diagram Arsitektural SVG<br>(Schematics 16:9, Text-Free Photo)"]
    P4 --> P5["Lapisan 5: Photo-First v1.1 + House Identity Lock<br>(100% Foto Autentik, 0 SVG, Single House Anchor)"]

    style P1 fill:#334155,stroke:#64748b,color:#fff
    style P2 fill:#334155,stroke:#64748b,color:#fff
    style P3 fill:#1e293b,stroke:#3b82f6,color:#fff
    style P4 fill:#831843,stroke:#f43f5e,color:#fff
    style P5 fill:#065f46,stroke:#10b981,color:#fff
```

---

## 2. Matriks 8 Domain Kebijakan: Duplikasi, Kontradiksi & Hardcoding

### Domain 1: Struktur Artikel & Gaya Penulisan (Writing Style)
* **Aturan Aktif:**
  - `Conversational Editorial Tone`: Menggunakan kata ganti "kamu" dan "rumahmu". Melarang mutlak kata "Anda" (0 toleransi).
  - `Aturan Paragraf Pendek (ED-PARA-01)`: Paragraf maksimal 60 kata atau 3 kalimat; ideal 25–45 kata.
  - `Warm Decision Handoff`: Menutup artikel dengan menyerahkan agensi pilihan kepada pemilik rumah, bukan memvonis merk/pilihan tertentu.
* **Kontradiksi / Tumpang Tindih:**
  - Dalam `src/lib/editorial/joko-prompt-builder.ts`, terdapat aturan warisan `Jakarta Editorial` ("bahasa lugas tanpa perumpamaan") yang bersaing dengan prompt `Warm Advisory` ("kehangatan seorang konsultan yang ramah"). Joko terkadang bingung antara menjadi editor straight-to-the-point atau konsultan yang berbasa-basi santun.
  - Aturan paragraf pendek $\le 60$ kata dievaluasi di 3 tempat berbeda: `auditShortParagraphs()` di `editorial-knowledge.ts`, `nadia-reader-voice.ts`, dan `rina-truth-verifier.ts`. Jika satu parser menggunakan regex split `\n\n` dan parser lain menggunakan split `\n`, skor paragraf dapat berbeda antara Nadia dan Rina.

---

### Domain 2: Bukti & Akurasi Faktual (Evidence & Factual Accuracy)
* **Aturan Aktif:**
  - `Evidence-First`: Dilarang mengarang klaim teknis, hasil uji lab, atau angka tanpa sumber.
  - `Author-Safe Claims`: Joko hanya boleh menulis angka numerik yang telah dinyatakan lolos kurasi oleh Irwan dalam `EvidencePack`.
  - `Monetary Silence`: Dilarang menyebut estimasi harga rupiah/dolar tanpa riset harga empiris mutakhir.
* **Status Evaluasi:** **BERFUNGSI SANGAT BAIK (HARUS DIPERTAHANKAN).**
  - Kebijakan ini adalah pilar integritas RancangLoka paling sukses. Telah terbukti mencegah halusinasi harga dan klaim SNI palsu di seluruh batch canary.

---

### Domain 3: Klasifikasi Jenis Artikel (Article Classification)
* **Aturan Aktif:**
  - `detectEditorialArticleFamily()` di `src/lib/editorial/editorial-planner.ts:229-281`.
* **Cacat Arsitektur & Hardcoding:**
  - **Crude Keyword Substring Matching:** Klasifikasi hanya menguji keberadaan substring kata (`includes('menata')`, `includes('balkon')`, `includes(' vs ')`).
  - **Kategori Terlalu Sempit (Hanya 4 Family):** `INSPIRATION_DECOR`, `MATERIAL_COMPARISON`, `PROBLEM_SOLVER`, `BUILDING_GUIDE`.
  - **Efek Samping:** Artikel perencanaan denah tanah memanjang 5–6 meter (#10000) terpaksa masuk ke `INSPIRATION_DECOR` karena judulnya diawali kata *"Menata"*, sehingga memicu outline dekorasi ruang tamu Japandi dan rumus warna 60-30-10.

---

### Domain 4: Kebijakan Visual Photo-First (Photo-First Policy)
* **Aturan Aktif:**
  - Standardisasi alokasi visual: **1 Cover Hero + 3 Inline Photos** untuk artikel 800–1.500 kata.
  - **Zero SVG Diagrams:** Seluruh diagram SVG dihapus dari Canary #10011 demi keaslian fotografi arsitektur nyata.
* **Kontradiksi Aktif:**
  - Di `src/lib/editorial/nadia-visual-storyboard.ts:45`, tipe media masih mendukung `TECHNICAL_DIAGRAM_SVG` dan `SECTION_CUT_DIAGRAM`.
  - Modul `kitchen-ventilation-diagrams.ts` masih ada dan aktif di basis kode dengan ratusan baris kode generator SVG, meskipun kebijakan visual aktif melarang diagram SVG pada artikel canary.
  - Aturan "wajib tepat 3 foto inline" dipaksakan secara seragam pada semua artikel, padahal artikel tutorial pendek (600 kata) mungkin hanya butuh 2 foto, sedangkan panduan komparasi multi-material mungkin butuh 4 visual.

---

### Domain 5: Konstruksi Storyboard Visual Nadia (Storyboard Construction)
* **Aturan Aktif:**
  - Setiap slot visual wajib mendeklarasikan `educational_purpose`, `reader_takeaway`, `must_include`, dan `must_avoid`.
  - Binding visual wajib terikat pada heading slug stabil (`#section-anchor`), bukan nomor paragraf acak.
* **Hardcoding Parah (Article-Specific Leakage):**
  - Di `src/lib/editorial/nadia-visual-storyboard.ts:158-367`, implementasi slot inline **di-hardcode secara literal untuk Artikel #10011**:
    ```typescript
    if (policy === 'PHOTO_FIRST' && isKitchenVentilation) {
      // Slot 1: inline_1_problem_trapped_steam (uap masakan di kompor)
      // Slot 2: inline_2_detail_cooker_hood_filter (filter aluminium & karbon)
      // Slot 3: inline_3_solution_exhaust_fan (exhaust fan dinding + undercut pintu)
    }
    ```
  - Untuk artikel selain dapur, kode jatuh ke generic fallback yang tidak memiliki ketajaman instruksi arsitektural.

---

### Domain 6: House Identity Lock (Pengunci Identitas Rumah)
* **Aturan Aktif:**
  - `SINGLE_HOUSE_ANCHOR`: Semua foto dalam satu artikel harus berasal dari satu rumah/ruangan yang sama.
  - `BUILDABLE_INDONESIAN_REALISM`: Material nyata, tropis, tidak ada kolom melayang.
* **Kontradiksi Filosofis:**
  - **Kontradiksi pada Artikel Komparasi:** Pada artikel komparasi material (*Aluminium vs UPVC vs Kayu* atau *Genteng Metal vs Beton*), aturan *Single House Anchor* justru menciptakan anomali: bagaimana mungkin satu jendela rumah yang sama dipotret dengan 3 bahan berbeda tanpa melanggar prinsip "satu rumah nyata"?
  - **Hardcoded Kitchen Fields:** Antarmuka `CoverObservedSceneLock` di `src/lib/editorial/house-identity.ts:50-76` mendefinisikan field `cooktop_type`, `hood_type`, dan `observed_kitchen_topology`. Modul ini mengasumsikan seluruh rumah di RancangLoka adalah dapur!
  - **Hardcoded Negative Tokens:** `compileNegativeTokensFromHouseIdentity()` selalu menyuntikkan `'different kitchen cabinetry'` dan `'different countertop material'` ke seluruh artikel, termasuk artikel dinding rembes, atap bocor, atau balkon.

---

### Domain 7: Penilaian Mutu & Gerbang QA (Quality Assessment)
* **Aturan Aktif:**
  - Gerbang evaluasi fakta Rina (Deterministic Factual QA).
  - Gerbang evaluasi suara pembaca Nadia (Reader Voice Gate).
  - Larangan klaim sepihak tanpa verifikasi visual (Anti-hallucination guard).
* **Cacat Implementasi:**
  - **Blanket 100% PASS Illusion:** Skrip-skrip automated test sebelumnya cenderung meloloskan metrik konsistensi kamera dan kelayakan visual hanya dengan memeriksa apakah metadata JSON terisi, tanpa memeriksa piksel aktual. Ketika Owner memeriksa gambar secara langsung, terbukti bahwa sudut kamera gagal 45° dan kompor induksi memunculkan knop gas fiktif.
  - Evaluasi entropi Shannon (`entropy: 7.21`) keliru dianggap sebagai bukti kualitas arsitektur, padahal citra berisik/rusak juga memiliki entropi tinggi.

---

### Domain 8: Batas Persetujuan Manusia (Human Approvals)
* **Aturan Aktif:**
  - `AUTO_PUBLISH = OFF` (Invarian mutlak).
  - `Human Approval Boundary`: No generated/captured media may cross the upload boundary without explicit human approval.
  - `Dual-Control Security`: Perangkat media hanya dapat mengajukan permohonan promosi; admin menyetujui secara kriptografis via antarmuka admin.
* **Status Evaluasi:** **BERFUNGSI SANGAT BAIK & WAJIB DIJAGA.**
  - Tidak ada satupun artikel atau media yang bocor ke publik tanpa otorisasi Owner. Batasan ini harus tetap menjadi inti dari arsitektur target.
