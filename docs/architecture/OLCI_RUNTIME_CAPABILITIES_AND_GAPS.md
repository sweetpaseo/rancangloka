# 🧠 RancangLoka — Organizational Learning & Continuous Improvement (OLCI)
## Runtime Capabilities, First Real-World Case Evidence & Gap Analysis

> **Dokumen Arsitektur & Laporan Implementasi Resmi**  
> **Tanggal:** 25 November 2026  
> **Status:** Terimplementasi pada Runtime & Terverifikasi melalui Kasus Riil Pertama (Artikel #10030)  
> **Prinsip Panduan:** *"Production First. Continuous Improvement. Learn While Producing."*

---

## 1. Ringkasan Eksekutif & Landasan

Berdasarkan dokumen arahan Owner `RANCANGLOKA_OLCI_IMPLEMENTATION_BLUEPRINT.md`, RancangLoka telah mengaktifkan kapabilitas **Organizational Learning & Continuous Improvement (OLCI)** secara inkremental tanpa mengganggu jalannya produksi konten Batch 01.

Sistem pembelajaran organisasi ini dibangun langsung di atas infrastruktur yang sudah ada:
- **Hermes Runtime & Editorial LLM Provider:** SumoPod GPT-6 Luna sebagai fondasi kecerdasan dan penalaran otonom staf.
- **Article Lifecycle Intelligence (ALI):** Pelacakan artikel dari topik, evidence pack, authoring, visual storyboard, assembly, hingga post-publication.
- **Second Brain (`docs/shared-memory/`):** Memori profesional persisten staf yang terstruktur dan terisolasi secara logis.
- **Edge Storage & Database:** Cloudflare D1 (SQLite Edge) & Cloudflare R2 untuk artefak master, receipt, dan snapshot.
- **Obsidian Knowledge Hub (`docs/`):** Tampilan pengetahuan terverifikasi dan dokumentasi arsitektural.

Kasus nyata pertama telah divalidasi secara langsung pada **Artikel #10030 (Smart Lock Pintu Depan)** menyusul umpan balik kritis Owner mengenai ilustrasi yang secara teknis tidak realistis. Investigasi mandiri oleh Budi (`media_director_primary`), konsultasi teknis berbasis event dengan Irwan (`researcher_primary`), dan perumusan usulan inovasi resmi telah diselesaikan dengan **100% eksekusi AI nyata (DEC-09)** dan **Nol generasi gambar berbayar tambahan ($0.00 Kling API)**.

---

## 2. Invarian Keselamatan yang Dipertahankan

1. **DEC-08:** Google Search Central sebagai satu-satunya panduan resmi SEO; tidak ada aturan mekanis SEO baru yang dibuat.
2. **DEC-09 (Larangan Peniruan Staf oleh Gravy):** Seluruh proses evaluasi diri, analisis teknis, dialog kolaborasi, dan perumusan memori profesional dihasilkan melalui pemanggilan model LLM nyata (SumoPod GPT-6 Luna). Gravy hanya bertindak sebagai orkestrator dan verifikator rekayasa perangkat lunak.
3. **DEC-10 (Dua Benchmark Terkunci):** Golden Article #9993 (*Troubleshooting*) dan Supplementary Benchmark #10019 (*Material Comparison & Decision Guide, L4 Santai Berisi*).
4. **`AUTO_PUBLISH = OFF` & `manual_hold = 1`:** Seluruh draf artikel baru tetap berada dalam status draf di Staging D1 dan tidak dapat diterbitkan tanpa persetujuan eksplisit Owner.
5. **`JEV_MODE = shadow`:** Model keputusan Jev beroperasi secara bayangan tanpa otoritas publikasi mutlak.
6. **Zero Unauthorized Paid Retries / Regenerations:** Tidak ada pemanggilan API gambar Kling yang dieksekusi selama investigasi OLCI tanpa otorisasi anggaran eksplisit Owner.

---

## 3. Matriks Kapabilitas OLCI: Rencana Blueprint vs Implementasi Aktual

| Komponen Blueprint | Rencana Blueprint | Status Implementasi | Bukti Verifikasi / Lokasi Artefak |
|---|---|---|---|
| **Article Lifecycle Intelligence (ALI)** | Melacak riwayat artikel dari discovery, research, authoring, QA, media, assembly, hingga post-publication. | **IMPLEMENTED** | `storage/masters/art10030/` memuat: `evidence_pack.json`, `genuine_joko_raw_output.md`, `run_transactions.json`, `assembled_article.md`, dan manifest media MAA-V1. |
| **Professional Memory Schema** | Struktur data pengalaman standar (`experience_id`, `staff_id`, `article_ref`, `kind`, `observation`, `lesson`, `validation`). | **IMPLEMENTED** | `src/lib/editorial/olci-contracts.ts` mendefinisikan interface TypeScript & format serialisasi Markdown frontmatter. Lulus uji `scripts/test-olci-framework.mjs` (11/11 pass). |
| **Staff Memory Namespaces** | Folder memori profesional terpisah untuk setiap peran staf di Second Brain (10 peran lengkap). | **IMPLEMENTED** | `docs/shared-memory/06-staff-memory/`: <br>• `maya-content-strategy/`<br>• `seon-seo/`<br>• `irwan-researcher/`<br>• `joko-author/`<br>• `nadia-voice-editor/`<br>• `rina-qa/`<br>• `budi-media-director/`<br>• `sari-publisher/`<br>• `dimas-assembler/`<br>• `jefry-coordinator/` |
| **Autonomous Self-Evaluation** | Staf mengevaluasi hasil kerja sendiri saat menerima feedback atau anomali tanpa menunggu intervensi manual. | **IMPLEMENTED & VERIFIED** | Budi secara mandiri membedah kelemahan prompt visual Artikel #10030 pasca-feedback Owner via SumoPod GPT-6 Luna (`storage/masters/art10030/olci_budi_phase1_analysis.json`). |
| **Event-Driven Collaboration** | Kolaborasi antarstaf dipicu oleh kebutuhan teknis riil; zero meeting terjadwal rutin. | **IMPLEMENTED & VERIFIED** | Budi memicu konsultasi teknis ke Irwan terkait standar ANSI/BHMA mortise lock. Transkrip tersimpan di `docs/shared-memory/07-collaboration-threads/COLLAB-10030-BUDI-IRWAN.md`. |
| **Staff Initiative & Innovation Inbox** | Kanal resmi aspirasi staf untuk mengajukan perbaikan proses, alat, atau kebijakan kepada manajemen. | **IMPLEMENTED & VERIFIED** | `docs/shared-memory/00-innovation-inbox/PROP-2026-11-001.md`: Usulan Budi tentang "Kebijakan Dekopling Perspektif Objek Mekanikal dan Konstruksi Arsitektural". |
| **Experience Transfer & Retrieval** | Staf mengambil pengalaman masa lalu sebelum eksekusi tugas berikutnya tanpa membebani konteks prompt penuh. | **IMPLEMENTED** | Fungsi `getStaffExperiences()` pada `src/lib/editorial/olci-manager.ts` menyaring memori berdasarkan `staff_id`, `article_ref`, atau `kind`. |
| **Reader Intelligence** | Integrasi data pembaca nyata (GSC, Google Trends, scroll depth) untuk evaluasi performa artikel. | **PENDING DATA** | Jalur data telah disiapkan, namun data live traffic/GSC saat ini belum aktif/terkoneksi sehingga berstatus *Pending Real Traffic Data* (tidak ada data rekaan). |

---

## 4. Bukti Kasus Nyata Pertama: Artikel #10030 (Smart Lock Pintu Depan)

### A. Umpan Balik Owner
> *"Several smart lock illustrations appear technically unrealistic and visually incorrect. Image-generation prompting is a suspected cause, but the actual root cause must be investigated independently by the responsible staff."*

### B. Tahap 1: Evaluasi Mandiri Budi (`media_director_primary`)
* **Pemanggilan Model:** SumoPod GPT-6 Luna (4.859 token, $0,010173 USD).
* **Temuan Kritis Budi:**
  1. **Slot `inline_1_mortise_cylinder`:** Prompt meminta foto makro yang menggabungkan bodi mortise baja di dalam tebal daun pintu (stile) dengan handle eksterior dan lubang kunci manual di bagian luar. Secara optik dan pertukangan, kedua bidang ini tegak lurus (90° / orthogonal). Model difusi mengalami halusinasi spasial karena dipaksa menampilkan mekanisme internal yang tersembunyi bersamaan dengan pelat depan pintu yang tertutup.
  2. **Slot `inline_3_battery_emergency_port`:** Prompt mengalami *prompt overcrowding* (menumpuk port USB-C, kabel braided, powerbank di atas ledge kecil, lampu indikator menyala, dan anak kunci yang dipegang jari). Terlalu banyak subjek mikro dalam satu frame makro memicu fusi kabel dan geometri logam yang cacat.
  3. **Kesimpulan Awal Budi:** Budi mengakui bahwa konstruksi prompt miliknya memicu distorsi, namun Budi membutuhkan klarifikasi mendalam dari Irwan mengenai anatomi fisik nyata bodi mortise dan standar penempatan silinder kunci. Budi memutuskan menginisiasi kolaborasi teknis dengan Irwan.

### C. Tahap 2: Konsultasi Teknis Berbasis Event dengan Irwan (`researcher_primary`)
* **Pemanggilan Model:** SumoPod GPT-6 Luna (5.344 token, $0,011878 USD).
* **Wawasan Sains Bangunan & Standar dari Irwan:**
  1. **Anatomi Mortise Cassette (ANSI/BHMA A156.13):** Bodi mortise tertanam sepenuhnya di dalam rongga kantong kayu daun pintu. Pada pintu yang terpasang normal, yang terlihat dari sisi tepi hanyalah pelat muka baja (*faceplate/armored front*) dan lidah pengunci (*latch bolt & deadbolt*). Bodi mekanis di dalamnya tidak kasat mata tanpa pembongkaran atau ilustrasi potongan (*cutaway diagram*).
  2. **Pemisahan Bidang Ortogonal:** Menampilkan pelat tepi pintu dan permukaan handle luar dalam satu bidikan makro adalah kemustahilan geometri kamera nyata. Untuk fotografi editorial fotorealistis, sudut pandang wajib didekopling: pilih sudut pandang eksterior murni (pintu tertutup rapat menampilkan escutcheon) ATAU sudut pandang tepi pintu murni (pintu terbuka 45° menampilkan deadbolt terjulur).
  3. **Port Jumpstart Darurat:** Port USB-C darurat pada smart lock modern berada di sisi bawah escutcheon luar untuk menyuplai daya transien saat baterai kosong, BUKAN untuk mengisi ulang (*charging*) baterai internal. Prompt tidak boleh menyiratkan pengisian baterai atau menumpuk powerbank/kabel melayang yang tidak stabil.

### D. Tahap 3: Sintesis Budi, Rumusan Prompt Revisi & Usulan Inovasi
* **Pemanggilan Model:** SumoPod GPT-6 Luna (7.662 token, $0,012838 USD).
* **Rumusan Prompt Revisi yang Terdekopling (Pending Otorisasi Anggaran Owner):**
  * **Inline 1 (Exterior Trim & Escutcheon Focus):**
    > *Prompt:* `Photorealistic eye-level exterior architectural documentary photograph of a real smart lock installed on an intact, closed residential timber door. Frame the exterior escutcheon so that its finish, keypad or interface, and handle are clear. Include an override cylinder below the handle only if that exact feature and position are visible in the supplied reference; otherwise omit the cylinder. Keep the door intact and show no internal mechanism. Natural architectural light, physically plausible scale and materials, crisp but restrained detail, realistic photography, no labels or technical claims.`
    > *Negative:* `Exposed or surface-mounted mortise cassette, cutaway door, exploded view, lock body emerging through the wood, faceplate shown on the exterior face, bolts protruding from the escutcheon, invented or duplicated cylinders, unverified bolt count, invented keypad or sensor, impossible handle geometry, multiple camera views, diagram overlays, CGI render, text, logos.`
  * **Inline 3 (Emergency Jumpstart Port Clean Macro Focus):**
    > *Prompt:* `Photorealistic macro editorial photograph of the exterior trim of a real smart lock, tightly framed on its external emergency power port. Match the port type, exact location, orientation, surrounding trim, and finish to the supplied product reference. Show only the port and enough of the adjacent trim to establish its physical placement; keep the port unobstructed and leave the lock surface intact. Do not imply that the port charges an internal battery. Soft natural light, realistic scale, precise physical geometry, shallow but sufficient depth of field, documentary product photography, no text or technical claims.`
    > *Negative:* `Unverified port, invented USB-C connector or port location, inserted cable, powerbank, dangling wire, key, hand, unsupported LED or amber indicator, charging animation, implied internal-battery charging, extra ledge or protrusion, port penetrating the handle or door, distorted trim, multiple focal subjects, cutaway, CGI render, text, logos.`

### E. Artefak Persisten yang Dihasilkan
1. **Memori Profesional Budi:** `docs/shared-memory/06-staff-memory/budi-media-director/EXP-BUDI-10030-01.md`
   * *Pelajaran Baku:* Aturan Dekopling Perspektif Hardware (foto produk hanya menampilkan komponen yang secara fisik terlihat dari bidang dan sudut kamera yang dipilih).
2. **Memori Profesional Irwan:** `docs/shared-memory/06-staff-memory/irwan-researcher/EXP-IRWAN-10030-01.md`
   * *Pelajaran Baku:* Edukasi standar konstruksi primer kepada pengarah visual sebelum penyusunan visual brief objek mekanis kompleks.
3. **Transkrip Kolaborasi Antarstaf:** `docs/shared-memory/07-collaboration-threads/COLLAB-10030-BUDI-IRWAN.md`
4. **Proposal Inovasi Resmi:** `docs/shared-memory/00-innovation-inbox/PROP-2026-11-001.md` ("Kebijakan Dekopling Perspektif Objek Mekanikal dan Konstruksi Arsitektural").
5. **Pembaruan Dokumen Pembelajaran Artikel:** `docs/articles/ARTICLE_10030_LESSONS.md`.

---

## 5. Analisis Kesenjangan (Gap Analysis) & Batas Runtime

| Komponen | Status Saat Ini | Kesenjangan / Pekerjaan Lanjutan yang Diperlukan | Risiko / Mitigasi |
|---|---|---|---|
| **Eksekusi Model Multi-Peran** | **Terbukti Stabil:** SumoPod GPT-6 Luna berjalan lancar dengan alokasi token `maxTokens: 4500` dan fallback `reasoningContent`. | Perlu menjaga batas token konteks agar tidak melebihi alokasi biaya per kasus. | Biaya per kasus investigasi terbukti sangat hemat ($0,0349 USD) dan jauh di bawah batas anggaran. |
| **Generasi Gambar Revisi Artikel #10030** | **On Hold:** Spesifikasi prompt revisi telah selesai dirumuskan secara sempurna, namun eksekusi Kling Image 3.0 ditahan. | Memerlukan otorisasi anggaran Owner sebelum mengeksekusi generasi 2 gambar revisi (Inline 1 dan Inline 3). | Mencegah pembengkakan biaya tanpa persetujuan Owner. |
| **Status Artikel #10030 di Database** | **Draft (`manual_hold = 1`)**: Tertahan di Staging D1 (ID: 10030). | Tidak akan dipublikasikan sebelum gambar revisi disetujui dan diaudit browser. | Menjaga reputasi kualitas visual RancangLoka. |
| **Reader Intelligence & Analytics** | **Kontrak Siap, Data Belum Ada**: Kerangka penerimaan sinyal pembaca telah dirancang di arsitektur. | Belum ada integrasi API Google Search Console live atau instrumentasi scroll analytics tanpa JS. | Data yang belum ada tetap berstatus *missing*, bukan hasil fabrikasi. |
| **Adopsi Proposal Inovasi `PROP-2026-11-001`** | **Submitted di Inbox**: Proposal Budi tersimpan di `00-innovation-inbox/`. | Menunggu peninjauan dan persetujuan Chief Editor / Owner untuk menjadi kebijakan baku di `src/lib/editorial/object-first-visual-policy.ts`. | Pengendalian otoritas tetap berada di tangan Owner. |

---

## 6. Buku Kas & Rekonsiliasi Anggaran Batch 01

### A. Ledger Produksi Konten Artikel (Pagu Disetujui: $1.9800 USD / 11 Artikel)
| Aktivitas Produksi Konten | Item / Artikel | Biaya Aktual (USD) | Status Anggaran |
|---|---|---|---|
| **Batch 01 Day 1-A** | Artikel #10028 (Japandi Minimalis — Draf Staging D1) | $0.1646 | Lolos pagu ($0.1800/artikel) |
| **Batch 01 Day 1-B** | Artikel #10029 (Refacing Kabinet Dapur — Draf Staging D1) | $0.1643 | Lolos pagu ($0.1800/artikel) |
| **Batch 01 Day 2-A** | Artikel #10030 (Smart Lock Pintu Depan — Draf Staging D1) | $0.1635 | Lolos pagu ($0.1800/artikel) |
| **Batch 01 Day 2-B** | Artikel #10031 (Layering Pencahayaan — Draf Staging D1) | $0.1621 | Lolos pagu ($0.1800/artikel) |
| **Total Pengeluaran Produksi (4 Artikel)** | **#10028, #10029, #10030, #10031** | **$0.6545 USD** | **Pagu 4 Artikel: $0.7200 USD** |
| **Total Efisiensi Produksi Konten** | **Surplus Efisiensi Produksi** | **+$0.0655 USD** | Di bawah batas pagu rata-rata |
| **Sisa Pagu Anggaran Produksi Batch 01** | **Tersisa 7 Artikel Backlog** | **$1.3255 USD** | **Rata-rata Saldo: ~$0.1893/artikel** |

*(Catatan Rekonsiliasi: Artikel benchmark #10019 dan #10020 diproduksi dan diterbitkan pada fase konsolidasi sebelumnya, bukan bagian dari pagu 11 artikel Batch 01).*

### B. Ledger Pembelajaran Organisasi & OLCI (Terpisah dari Produksi Artikel)
| Aktivitas Pembelajaran | Item / Lingkup | Biaya Riil (USD) | Catatan Kepatuhan |
|---|---|---|---|
| **OLCI Kasus Riil 01** | Investigasi Realisme Visual #10030 (3 Putaran LLM) | $0.034889 | Nol biaya gambar tambahan ($0.00 Kling) |
| **Total Biaya Pembelajaran Terakumulasi** | **Tercatat Transparan di Ledger Pembelajaran** | **$0.034889 USD** | **Tidak memotong plafon produksi per-artikel** |

---

## 7. Status Keputusan Owner & Rencana Tindak Lanjut

1. **Optimalisasi Biaya Visual: Default Native 1K & Jumlah Gambar Adaptif:**
   * Kling Image 3.0 Native 1K (4 unit = $0.0140 list / $0.0098 prepaid) telah diaktifkan sebagai default baru di `src/lib/media/kling-image-adapter.ts`.
   * Budi diberikan wewenang menentukan jumlah visual secara adaptif (misal 3-4 visual sesuai kebutuhan penjelasan narasi), tidak dipaksa kaku 5 visual.
   * Native 2K dipertahankan sebagai pengecualian yang memerlukan justifikasi.
2. **Status Proposal Inovasi `PROP-2026-11-001`:**
   * Diterima Owner sebagai *perbaikan profesional eksperimental*, belum dibakukan sebagai kebijakan permanen di `src/lib/editorial/object-first-visual-policy.ts`.
   * Klaim bahwa permukaan tegak lurus tidak dapat muncul bersamaan dalam satu foto tidak diperlakukan sebagai fakta mutlak, melainkan sebagai panduan de-crowding makro.
3. **Status Artikel #10030:**
   * Tetap berada pada status **HOLD (`manual_hold = 1`)** di Staging D1.
   * Tidak ada generasi ulang berbayar tanpa otorisasi anggaran remedi dari Owner.
4. **Rekonsiliasi Antrean Topik Day 3 (Koreksi terhadap EDITORIAL_CALENDAR_V3_PILOT.md):**
   * Usulan ad-hoc sebelumnya ("Pintu Kamar Mandi" & "Stop Kontak Dapur") resmi dibatalkan.
   * Antrean resmi Day 3 kembali ke jadwal kalender pilot:
     - **Day 3-A: Topik 9** — *Tren Color Drenching: Cara Mengecat Dinding, Plafon, dan Kusen dengan Satu Warna Bernuansa Hangat* (Slug: `panduan-teknik-mengecat-color-drenching-ruang-tamu`)
     - **Day 3-B: Topik 10** — *Panduan Memilih Sofa Ruang Keluarga yang Tahan Bertahun-tahun: Rangka Kayu Solid vs Busa Densitas Tinggi* (Slug: `tips-memilih-sofa-ruang-keluarga-tahan-lama-dan-nyaman`)
