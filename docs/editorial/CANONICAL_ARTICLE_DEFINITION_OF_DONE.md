# 📋 RancangLoka — Canonical Article Definition of Done (DoD) v1.0
**Milestone:** `EDITORIAL_DOD_V1`  
**Otoritas:** Dewan Redaksi RancangLoka (Chief Editor, Nadia, Joko, Rina, Budi, Sari)  
**Lingkup:** Berlaku untuk seluruh naskah editorial RancangLoka di CMS D1 dan platform publik.  
**Invarian Keselamatan:** `AUTO_PUBLISH = OFF` | `JEV_MODE = shadow` | `Monetary Silence = 100% MUTLAK`

---

## 1. Prinsip Utama: Pemisahan Dua Gerbang Kesiapan

Setiap artikel di RancangLoka wajib melalui dua gerbang evaluasi yang terpisah secara independen:

1. **Gerbang A: EDITORIAL DRAFT READY (Kesiapan Naskah Redaksi)**
   - Fokus pada kelengkapan naskah, pemenuhan *search intent*, akurasi fakta ilmiah, kepatuhan gaya bahasa (*Jakarta Editorial*), dan integritas data.
   - **Prinsip Utama:** Ketiadaan foto cover atau foto inline **TIDAK BOLEH MEMBLOKIR** penyelesaian naskah teks.

2. **Gerbang B: PUBLICATION READY (Kesiapan Penerbitan Publik)**
   - Fokus pada pemenuhan visual nyata (Photo-First), lisensi/provenance aset, responsive derivative, metadata SEO, rendering preview, dan persetujuan eksplisit Owner.
   - **Prinsip Utama:** Gambar logo, diagram SVG, storyboard teks, atau placeholder **TIDAK BOLEH DIANGGAP** sebagai foto editorial yang disetujui. Publikasi wajib *fail-closed* jika foto autentik belum tersedia.

---

## 2. Rincian Kriteria Gerbang A: EDITORIAL DRAFT READY

Sebuah artikel dinyatakan **EDITORIAL DRAFT READY (PASS)** apabila memenuhi seluruh 15 butir checklist berikut:

| # | Parameter | Standar Pembuktian | Validator / Evaluator |
|---|---|---|---|
| A.1 | **Judul & Slug Valid** | Judul mencerminkan topik masalah nyata; slug URL ramah SEO, huruf kecil, tanda hubung tunggal, tanpa karakter aneh. | Joko / SEO |
| A.2 | **Search Intent Terpenuhi** | Paragraf 1–2 langsung menjawab pertanyaan utama pembaca (Formula *Answer First*), bukan basa-basi AI. | Nadia (`evaluateReaderVoice`) |
| A.3 | **Deskripsi / Meta Ringkasan** | 120–160 karakter padat, merangkum solusi teknis tanpa clickbait kosong. | Joko / SEO |
| A.4 | **Kelengkapan Naskah (Panjang Kata)** | Panjang naskah 800–1.500 kata; mengupas tuntas kompromi teknis dan panduan keputusan. | Rina / Joko |
| A.5 | **Hierarki Heading Logis** | 1 H1 tunggal (judul artikel); sub-bab terstruktur menggunakan H2 dan H3 tematik tanpa lompatan level heading. | Joko / Renderer |
| A.6 | **Daftar Isi (TOC) Berfungsi** | Minimal 3 H2 untuk menghasilkan Table of Contents navigasi yang dapat diklik. | `extractTableOfContents` |
| A.7 | **Key Takeaways (Poin Kunci)** | 3–5 butir intisari eksekutif terformat JSON valid di kolom `key_takeaways`. | Joko / CMS |
| A.8 | **Bahasa Indonesia Alami (Jakarta Editorial)** | Nol kata kaku "Anda" (wajib "kamu" / "rumahmu"), nol wacana terjemahan kaku (*translationese*), nol register sensasional (*anti-slop*). | Nadia (`applyNadiaDeterministicPolish`) |
| A.9 | **Aturan Paragraf Pendek (ED-PARA-01)** | Maksimal 60 kata per paragraf/butir; ritme membaca santai (2–3 kalimat per blok). | Joko (`auditJokoDraftReadability`) |
| A.10 | **Verifikasi Fakta & Standar Ilmiah** | Setiap standar yang dikutip (ASTM, EN, SNI) diverifikasi secara tepat sesuai ruang lingkup pengujian aslinya. | Irwan / Rina |
| A.11 | **Kepatuhan Monetary Silence** | Nol estimasi harga atau biaya perbaikan fiktif tanpa riset pasar empiris valid. | Invarian RancangLoka |
| A.12 | **Ketiadaan Klaim Uji / Pengalaman Palsu** | Nol testimoni fiktif, nol klaim "telah diuji di lab kami" tanpa pengujian fisik nyata. | Rina (First Article Gate) |
| A.13 | **Nol Bocoran Markdown / Frontmatter** | Teks bersih dari karakter escape liar (`\*`, `\#`, `\---`) dan metadata internal. | Joko / Renderer |
| A.14 | **Tautan Internal Terbit Saja** | Semua tautan kontekstual hanya mengarah ke artikel yang sudah terbit di produksi. Nol tautan publik ke draf privat. | SEON / Internal Link Engine |
| A.15 | **Serah-Terima Keputusan Hangat** | Artikel komparasi/panduan ditutup dengan *Warm Decision Handoff* yang mengembalikan agensi ke kondisi nyata rumah pembaca. | Nadia (`warm-advisory-guard`) |

---

## 3. Rincian Kriteria Gerbang B: PUBLICATION READY

Sebuah artikel dinyatakan **PUBLICATION READY (PASS)** apabila telah lulus Gerbang A secara penuh, DITAMBAH seluruh 14 butir checklist berikut:

| # | Parameter | Standar Pembuktian | Validator / Evaluator |
|---|---|---|---|
| B.1 | **1 Foto Cover Editorial Disetujui** | Foto arsitektural autentik beresolusi tinggi, realistis untuk rumah tropis Indonesia. Bukan logo, bukan placeholder SVG. | Budi / Nadia / Owner |
| B.2 | **Target 3 Foto Inline Pendukung Disetujui** | Minimal 2 untuk artikel pendek jika cukup secara editorial; sudut pandang beragam (establishing, macro detail, solusi). | Budi / Nadia / Owner |
| B.2b | **1 Foto Pra-Penutup (Pre-Closing Decision)** | Foto Object-First relevan dengan rangkuman pilihan / keputusan praktis ditempatkan tepat sebelum heading subbab penutup (`before_heading`). Target total: 1 Cover + 3 Inline + 1 Pra-Penutup = 5 Visual. | Nadia / Budi / `anchor-resolver` |
| B.3 | **Kontinuitas Visual Terverifikasi** | Identitas ruangan, material, dan peralatan tetap konsisten antar-shot (*House Identity Lock*). | Nadia (`photo-quality-gate`) |
| B.4 | **Penempatan Gambar Tepat (Anchor Binding)** | Setiap gambar inline terikat kuat pada paragraf penjelasan terkait (*Contextual Anchor Placement*). | Budi / `anchor-resolver` |
| B.5 | **Teks Alt & Keterangan Akurat** | Teks alt deskriptif aksesibilitas (bukan keyword stuffing) dan teks keterangan foto mengedukasi pembaca. | Nadia / Budi |
| B.6 | **Lisensi & Provenance Aset Terverifikasi** | Asal-usul gambar tercatat lengkap (Prompt, Model, Seed, Task ID, Hak Cipta RancangLoka). | Budi / LokaMedia |
| B.7 | **Derivatif Publik Ber-Watermark** | Derivative WebP publik memiliki tanda air kanonikal `rancangloka.com` di sudut kanan bawah. | Budi (`sharp-pipeline`) |
| B.8 | **Master Privat Terisolasi di R2** | Master PNG resolusi penuh tersimpan di namespace privat `masters/*`; akses anonim/publik terblokir 404. | Dimas / Cloudflare R2 |
| B.9 | **Varian Responsif Berfungsi** | Tersedia varian WebP responsif (`-480.webp`, `-640.webp`, `-960.webp`) dengan atribut `srcset` valid. | Dimas / `image.ts` |
| B.10 | **FAQ Editorial Relevan Terpasang** | 3–5 tanya-jawab kontekstual disematkan via `<details>` dan terefleksi di JSON-LD `FAQPage`. | Rina / `EditorialFAQ.astro` |
| B.11 | **Rekomendasi Terkait & BACA JUGA Aktif** | Rekomendasi artikel terkait dan kartu BACA JUGA terisi otomatis tanpa duplikasi URL. | `RelatedArticles.astro` |
| B.12 | **Uji Pratinjau Desktop & Mobile Lulus** | Tata letak rapi pada viewport desktop (1080px) dan mobile (390px) tanpa layout shift (CLS = 0.0000). | Dimas / CDP Test |
| B.13 | **Nol Masalah Kritis Tersisa** | Seluruh catatan revisi dari Irwan, Joko, Nadia, atau Rina berstatus selesai. | Rina / JEV |
| B.14 | **Persetujuan Tertulis Owner (Human Approval)** | Saklar publikasi diotorisasi manual oleh Owner (`manual_hold = 0`). | Chief Editor / Owner |

---

## 4. Status Klasifikasi Evaluasi (Four-State Classification)

Setiap evaluasi komponen atau gerbang menghasilkan salah satu dari 4 status deterministik:

1. **`PASS`**: Seluruh kriteria terpenuhi tanpa catatan.
2. **`WARNING`**: Kriteria minor belum optimal namun tidak menghalangi kelanjutan tahap berikutnya (misal: rekomendasi internal link opsional).
3. **`BLOCKED`**: Kriteria wajib belum terpenuhi atau terjadi pelanggaran invarian keselamatan. Tahap berikutnya **DILARANG BERJALAN** (*fail-closed*).
4. **`NOT_APPLICABLE`**: Kriteria tidak relevan untuk jenis/arketipe artikel bersangkutan (misal: penutup komparasi pada artikel profil arsitek).
