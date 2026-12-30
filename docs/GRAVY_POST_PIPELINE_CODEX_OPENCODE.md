# Panduan Akses & Alur Gravy Post Pipeline untuk Codex, ChatGPT, dan OpenCode

Dokumen ini menjelaskan apakah **Codex CLI**, **ChatGPT**, dan **OpenCode** bisa dipakai untuk membuat gambar artikel RancangLoka, serta panduan teknis lengkap langkah demi langkah agar agen coding eksternal tersebut dapat menjalankan **Gravy Post Pipeline** (`AVIF 1280x720` + watermark transparan -> Cloudflare R2 -> Cloudflare D1 `rancangloka_db`) secara aman dan patuh terhadap [AGENTS.md](../../AGENTS.md).

---

## 1. Bisakah Codex / ChatGPT / OpenCode Membuat Gambar?

Jawaban singkatnya: **tergantung cara pakainya.** Berbeda dengan Antigravity yang punya subagent gambar bawaan (`image-generator` / Nano Banana), coding agent terminal seperti Codex CLI atau OpenCode **tidak memiliki model generator gambar gratis bawaan di dalam CLI-nya**, tetapi bisa menghasilkan atau memproses gambar melalui beberapa jalur:

| Jalur | Bisa Buat Gambar? | Keterangan Teknis & Catatan |
| :--- | :--- | :--- |
| **ChatGPT (Web / App Desktop)** | **Ya (Langsung)** | Bisa generate 5 gambar 16:9 via GPT Image / DALL-E langsung di chat. Unduh hasilnya ke folder lokal (mis. `art275_cover.jpg`, `inline1..4.jpg`), lalu serahkan ke Codex/OpenCode untuk tahap watermark, AVIF, upload R2, dan insert D1. |
| **Codex CLI / OpenCode + Cloudflare Workers AI Free Tier** | **Ya (Via Script)** | Adapter sudah ada di `src/lib/media/cloudflare-ai-image-adapter.ts` (`@cf/black-forest-labs/flux-1-schnell`). Memakai token OAuth Wrangler lokal atau `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` (kuota gratis 10.000 Neurons/hari). *Catatan: kualitas anatomi manusia/arsitektur Indonesia umumnya lebih mentah daripada Nano Banana, wajib dicek visual ketat.* |
| **Codex CLI / OpenCode + Kling AI (`KLING_API_KEY`)** | **Ya (Via Script)** | `KLING_API_KEY` sudah tersedia di `rancangloka-astro/.env` (lihat contoh skrip `scripts/execute-kling-*` & `scripts/query-kling-account.mjs`). **Wajib meminta otorisasi biaya dari Owner terlebih dahulu sebelum mengeksekusi panggilan berbayar.** |
| **Codex CLI / OpenCode + `fal.ai` (`FAL_KEY`)** | **Tergantung Saldo** | `FAL_KEY` ada di `.env`, tetapi saat ini saldo habis (`403 Exhausted balance`). Dapat dipakai kembali jika saldo sudah diisi ulang oleh Owner. |
| **Codex CLI / OpenCode + OpenAI Images API / Gemini API / MCP Image** | **Ya (Jika Dikonfigurasi)** | Jika di lingkungan Codex/OpenCode dipasang `OPENAI_API_KEY` (endpoint `gpt-image-1`), `GEMINI_API_KEY`, atau MCP Server generator gambar dengan saldo aktif, agen bisa memanggilnya via script `fetch` atau tool MCP. |

> **Rekomendasi Praktis Saat Kuota Antigravity Habis:** Gunakan kombinasi **ChatGPT Web/Plus** (atau AI image generator eksternal) untuk menghasilkan 5 file gambar mentah berkualitas tinggi, simpan ke folder kerja lokal, lalu perintahkan **Codex / OpenCode** untuk memvalidasi naskah dan memublikasikannya lewat skrip Gravy Pipeline.

---

## 2. Prasyarat Teknis & Aturan Keselamatan Wajib

Sebelum Codex atau OpenCode menjalankan pipeline apa pun di workspace `d:\antigravity\rancangloka`, pastikan aturan berikut dipenuhi:

1. **Baca Konteks Master:** Wajib membaca [AGENTS.md](../../AGENTS.md) khususnya **Bagian 3 (Safety Invariants & Poin 9: Gravy Post Pipeline)**.
2. **Direktori Eksekusi:** Seluruh perintah `npx wrangler` dan import paket `sharp` harus mengarah ke `d:\antigravity\rancangloka\rancangloka-astro`.
3. **Kredensial Cloudflare Aktif:** Mesin lokal sudah terautentikasi `wrangler` (OAuth token tersimpan di konfigurasi Wrangler) untuk mengakses:
   - **R2 Bucket:** `rancangloka-media`
   - **D1 Database:** `rancangloka_db`
4. **`AUTO_PUBLISH = OFF`:** Dilarang memublikasikan artikel AI langsung menjadi `published` tanpa persetujuan manusia. Status insert wajib `'scheduled'` (dengan `published_at` terjadwal) atau `'draft'`, dengan `author_id = 3`.
5. **Zero Secret Leaks:** Dilarang membaca, mencetak ke log/chat, atau meng-commit isi `.env` maupun token Wrangler.
6. **Aturan Editorial & Visual Ketat (Gravy Post Pipeline):**
   - **Nada & Bahasa:** Hangat, optimistis, komunikatif (*Jakarta Editorial*), kosakata Indonesia sehari-hari, dilarang memakai kata formal **`Anda`** (ganti dengan `kamu` / `kita`), dilarang terjemahan kaku.
   - **Zero Em-Dash (`—`):** Dilarang keras memakai tanda pisah panjang (`—`) di judul, meta description, maupun isi.
   - **Heading Alami (Zero `"Penutup:"`):** Dilarang memberi awalan `Penutup:` atau `Penutup -` pada judul bagian akhir (`## `). Bagian FAQ dan penutup tidak diberi nomor urut.
   - **Paragraf Ringkas:** Maksimal **2 kalimat** per paragraf (hindari tanda titik singkatan atau desimal angka di tengah kalimat; eja seperti `"satu setengah meter"` atau pakai bilangan bulat).
   - **Panjang & Struktur:** Minimal **1.000 kata** (ideal 1.150–1.500 kata) dengan **10 sub-judul `## `** (atau 8–10) agar penempatan 4 gambar inline jatuh proporsional (~20%, ~40%, ~60%, ~80%).
   - **SEO Lengkap:** Panjang judul **40–65 karakter** (*clickbait* jujur dan menarik), `description` **100–160 karakter**, `focus_keyword` muncul natural di judul, paragraf pembuka, dan paragraf penutup, serta `key_takeaways` berformat JSON array (`["poin 1", ...]`).
   - **Evidence-First & Monetary Silence:** Dilarang mengarang angka statistik/uji lab atau menyebut estimasi harga/biaya tanpa sumber empiris.
   - **Standar Media (5 Gambar):** **1 Cover + 4 Inline** beresolusi **1280x720** format **`.avif`**, watermark teks putih transparan dengan bayangan halus **`rancangloka.com`** di pojok kanan bawah (tanpa kotak solid), seluruh URL memakai path relatif **`/media/articles/<slug>/<nama>.avif`**.
   - **Local Human Casting Policy:** Jika gambar menampilkan manusia (penghuni, keluarga, tukang, arsitek), wajib berpenampilan **orang Indonesia / Asia Tenggara / Asia** dalam busana dan konteks rumah Indonesia yang wajar.
   - **Riset Topik, Quora, Ulasan Marketplace & Affiliate-Ready:** Utamakan masalah rumah tropis Indonesia dan komparasi spesifikasi `[A] vs [B]`; gali pertanyaan nyata pemilik rumah/pembeli dari **Quora Indonesia**, Google *People Also Ask*, serta **kolom komentar/ulasan Shopee & Tokopedia** (keluhan pasang, daya tahan, selisih ukuran) sebagai bekal panduan produk/afiliasi yang jujur.
   - **Cluster, GSC Gap & Buffer Musiman:** Fokus melengkapi *topic cluster* kategori yang masih tipis (mis. `#6`, `#5`, `#8`), garap kueri GSC posisi `11–20`, dan jadwalkan topik musiman **2–3 minggu lebih awal** sebelum puncak pencarian.
   - **Otomasi Internal Link (`INTERNAL-LINK-ENGINE-1`):** Setelah insert ke D1, skrip otomatis menjalankan `scripts/auto-link-articles.mjs --slug <slug>` untuk menyambungkan kartu pendukung `PLANE_A_DYNAMIC` dua arah ke artikel terkait (anti-karantina & bebas kuota mekanis). Jika memakai tautan inline `[anchor](/slug)` dalam naskah, pastikan target relevan dan bukan artikel karantina.

---

## 3. Daftar `category_id` Resmi (`rancangloka_db`)

Gunakan ID kategori berikut saat menyusun payload artikel:

| `category_id` | Nama Kategori | Slug |
| :---: | :--- | :--- |
| `1` | Interior & Tata Ruang | `interior-design` |
| `2` | Smart Home & Otomasi | `smart-home` |
| `3` | Arsitektur & Renovasi | `arsitektur-renovasi` |
| `4` | Gaya Hidup & Hunian | `lifestyle-hunian` |
| `5` | Material & Finishing | `material-finishing` |
| `6` | Kenyamanan Rumah | `kenyamanan-rumah` |
| `7` | Eksterior & Lanskap | `eksterior-lanskap` |
| `8` | Sistem & Konstruksi Rumah | `sistem-konstruksi-rumah` |
| `9` | Taman & Berkebun | `taman-berkebun` |
| `10` | Furnitur & Dekorasi | `furnitur-dekorasi` |
| `11` | Dapur & Ruang Makan | `dapur-ruang-makan` |
| `12` | Ruang Usaha & Komersial | `ruang-usaha-komersial` |
| `13` | Fasilitas Publik & Sosial | `fasilitas-publik-sosial` |

---

## 4. Alur Kerja End-to-End (8 Langkah untuk Codex / OpenCode)

### Langkah 1: Cek Duplikat & Jadwal Terakhir di D1
Sebelum menulis topik apa pun, wajib memeriksa apakah topik sudah ada di database dan cek tanggal `published_at` terakhir agar antrean jadwal (default `10:15 WIB` = `T10:15:00+07:00`) tidak bentrok:

```powershell
Set-Location "d:\antigravity\rancangloka\rancangloka-astro"
npx wrangler d1 execute rancangloka_db --remote --command "SELECT id, title, slug, status, published_at FROM articles ORDER BY id DESC LIMIT 5"
npx wrangler d1 execute rancangloka_db --remote --command "SELECT id, title, slug, status FROM articles WHERE title LIKE '%KATA_KUNCI%' OR slug LIKE '%kata-kunci%'"
```

### Langkah 2: Riset Gap, Quora/Marketplace, & Usulan 3 Judul ke Owner
1. Lakukan riset web untuk menemukan celah informasi yang relevan bagi rumah iklim tropis Indonesia: cek Google *People Also Ask*, thread **Quora Indonesia**, dan pertanyaan nyata calon pembeli di **kolom komentar/ulasan produk Shopee/Tokopedia** (untuk topik material, perlengkapan rumah, atau panduan belanja *affiliate-ready* tanpa melanggar *Monetary Silence*).
2. Prioritaskan topik dalam *topic cluster* kategori yang perlu penguatan atau kueri GSC yang tertahan di posisi `11–20`, dan sisipkan buffer jadwal **2–3 minggu** lebih awal untuk topik musiman.
3. Ajukan ke Owner: ringkasan hasil cek duplikat D1, gap/sumber keluhan pembaca, kategori usulan, serta **3 opsi judul (40–65 karakter)**.
4. Tunggu konfirmasi Owner sebelum mengeksekusi penulisan & upload (kecuali Owner sudah memberi persetujuan topik sebelumnya).

### Langkah 3: Siapkan 5 Gambar Mentah (1 Cover + 4 Inline)
Pastikan rasio **16:9 landscape** tanpa teks, tanpa logo, tanpa watermark bawaan generator:
- **`cover`**: Visual utama hero yang merepresentasikan inti artikel.
- **`inline1` – `inline4`**: Empat visual berbeda yang mendukung isi sub-judul di ~20%, ~40%, ~60%, dan ~80% artikel.
- **Catatan Sumber Gambar:**
  - Jika dibuat lewat **ChatGPT Web**: minta 5 gambar 16:9, unduh lalu simpan ke folder kerja (misalnya `d:\antigravity\rancangloka\tmp-gravy\art275\`).
  - Jika dibuat lewat **API/Adapter (Cloudflare AI / Kling / OpenAI)**: pastikan skrip menyimpan output `.jpg`/`.png` ke folder lokal terlebih dahulu, lalu **inspeksi secara visual** (pastikan tidak ada jari cacat, teks aneh, atau karakter non-Indonesia).

### Langkah 4: Susun Payload JSON (`artXXX.json`)
Buat file JSON berisi metadata artikel, daftar 5 gambar lokal, dan naskah Markdown (`content_md`) yang sudah memenuhi seluruh aturan pada Bagian 2.

Contoh struktur `artXXX.json`:

```json
{
  "title": "Judul Artikel 40 Sampai 65 Karakter!",
  "slug": "slug-artikel-seo-ramah-pembaca",
  "category_id": 9,
  "published_at": "2027-07-11T10:15:00+07:00",
  "focus_keyword": "kata kunci utama",
  "description": "Meta description 100 sampai 160 karakter yang padat manfaat dan mengajak pembaca.",
  "key_takeaways": [
    "Poin ringkasan pertama yang faktual dan praktis.",
    "Poin ringkasan kedua.",
    "Poin ringkasan ketiga.",
    "Poin ringkasan keempat."
  ],
  "images": [
    {
      "name": "cover",
      "src": "D:/antigravity/rancangloka/tmp-gravy/artXXX/cover.jpg",
      "alt": "Deskripsi gambar cover akurat dalam bahasa Indonesia",
      "caption": ""
    },
    {
      "name": "inline1",
      "src": "D:/antigravity/rancangloka/tmp-gravy/artXXX/inline1.jpg",
      "alt": "Deskripsi gambar inline 1",
      "caption": "Keterangan singkat informatif di bawah gambar inline 1."
    },
    {
      "name": "inline2",
      "src": "D:/antigravity/rancangloka/tmp-gravy/artXXX/inline2.jpg",
      "alt": "Deskripsi gambar inline 2",
      "caption": "Keterangan singkat informatif di bawah gambar inline 2."
    },
    {
      "name": "inline3",
      "src": "D:/antigravity/rancangloka/tmp-gravy/artXXX/inline3.jpg",
      "alt": "Deskripsi gambar inline 3",
      "caption": "Keterangan singkat informatif di bawah gambar inline 3."
    },
    {
      "name": "inline4",
      "src": "D:/antigravity/rancangloka/tmp-gravy/artXXX/inline4.jpg",
      "alt": "Deskripsi gambar inline 4",
      "caption": "Keterangan singkat informatif di bawah gambar inline 4."
    }
  ],
  "content_md": "Paragraf pembuka maksimal 2 kalimat dengan **kata kunci utama**...\n\n## Subjudul 1\n\n..."
}
```

> **Penting:** Jangan menuliskan tag gambar `![...](...)` maupun placeholder `{{inline1}}` secara manual di dalam `content_md`, karena skrip pemroses akan menyisipkan 4 tag `<figure>` secara otomatis dan presisi setelah heading `##` pada posisi ~20%, ~40%, ~60%, dan ~80%.

### Langkah 5–7: Jalankan Skrip Runner (`publish-gravy-local.mjs`)
Gunakan skrip resmi yang sudah tersedia di `rancangloka-astro/scripts/publish-gravy-local.mjs` (menggunakan helper `gravy-post-template.mjs` dan `auto-link-articles.mjs`):

```powershell
Set-Location "d:\antigravity\rancangloka\rancangloka-astro"
node scripts/publish-gravy-local.mjs "D:\antigravity\rancangloka\tmp-gravy\artXXX\artXXX.json"
```

Apa yang dikerjakan skrip secara berurutan:
1. **Pra-Validasi Ketat:** Mengecek nol em-dash (`—`), nol `"Anda"`, nol awalan `## Penutup:`, panjang judul 40–65 karakter, panjang meta description 100–160 karakter, tidak ada paragraf >2 kalimat, minimal 1.000 kata, keberadaan `focus_keyword` di paragraf pembuka & penutup, dan nol tautan ke slug karantina **sebelum** mengunggah aset apa pun ke R2.
2. **Olahan `sharp`:** Resize setiap gambar ke **`1280x720`** (`fit: 'cover'`), menempelkan watermark SVG transparan **`rancangloka.com`** (putih 85% opacity dengan bayangan hitam halus 45% opacity di pojok kanan bawah), lalu mengompresi menjadi **`.avif`** (`quality: 75`).
3. **Upload R2:** Menjalankan `npx wrangler r2 object put rancangloka-media/articles/<slug>/<name>.avif --file=... --content-type=image/avif --remote` untuk semua 5 aset.
4. **Penyisipan Inline & Konversi HTML:** Menyisipkan `<figure><img src="/media/articles/<slug>/inlineN.avif" ...><figcaption>...</figcaption></figure>` ke `content_md`, lalu mengonversi seluruh blok Markdown (`##`, `###`, `[anchor](/slug)`, `-`, `1.`, `|table|`, `***`, `**bold**`, `*italic*`, `<figure>`) menjadi **`content_html` valid** (bukan Markdown mentah).
5. **Insert D1 Remote:** Menulis SQL sementara dan mengeksekusi `npx wrangler d1 execute rancangloka_db --remote --file=...` ke tabel `articles` dengan `author_id = 3` dan `status = 'scheduled'` (atau `'draft'`).
6. **Otomasi Internal Link (`INTERNAL-LINK-ENGINE-1`):** Menjalankan `node scripts/auto-link-articles.mjs --slug <slug>` untuk menyambungkan kartu `PLANE_A_DYNAMIC` dua arah ke artikel terkait di `article_internal_links`.

### Langkah 8: Verifikasi Wajib di Remote D1
Setelah skrip sukses, wajib verifikasi hasil aktual artikel beserta tautan internalnya di database remote:

```powershell
Set-Location "d:\antigravity\rancangloka\rancangloka-astro"
npx wrangler d1 execute rancangloka_db --remote --command "SELECT id, title, slug, status, category_id, published_at, (CASE WHEN content_html LIKE '%<h2>%' THEN 1 ELSE 0 END) as has_h2, (CASE WHEN content_html LIKE '%inline4.avif%' THEN 1 ELSE 0 END) as has_inline4, (CASE WHEN content_md GLOB '*—*' OR content_md GLOB '*Penutup:*' OR content_html GLOB '*![*' OR content_md GLOB '* Anda[ ,.!?]*' THEN 1 ELSE 0 END) as has_defect FROM articles WHERE slug = 'SLUG_ARTIKEL'"
npx wrangler d1 execute rancangloka_db --remote --command "SELECT l.id, l.source_article_id, l.target_article_id, l.relationship_type, l.confidence_score, l.status FROM article_internal_links l JOIN articles a ON (a.id = l.source_article_id OR a.id = l.target_article_id) WHERE a.slug = 'SLUG_ARTIKEL'"
```

Pastikan output menampilkan **`has_h2: 1`**, **`has_inline4: 1`**, **`has_defect: 0`**, **`status: "scheduled"`** (atau `"draft"`), **`author_id = 3`**, dan baris `PLANE_A_DYNAMIC` sudah tercatat jika ditemukan kecocokan semantik `>= 0.78`.

---

## 5. Skrip Pipeline Resmi di Repository
Seluruh logika skrip berada di direktori `rancangloka-astro/scripts/` (jangan menduplikasi logika manual):
- `scripts/gravy-post-template.mjs` (`validateArticle`, `mdToHtml`, `applyWatermark`, `buildInsertSql`)
- `scripts/auto-link-articles.mjs` (CLI auto-linker berbasis `src/lib/internal-link/service.ts` -> `autoLinkArticlePlaneA`)
- `scripts/publish-gravy-local.mjs` (runner *end-to-end* R2 + D1 + auto-link)

```
# Backfill manual seluruh artikel published & scheduled yang belum terhubung:
node scripts/auto-link-articles.mjs --all --dry-run
node scripts/auto-link-articles.mjs --all
```

---

## 6. Contoh Prompt Siap Pakai untuk Codex / OpenCode

Saat ingin memerintahkan Codex atau OpenCode memproses antrean artikel baru (atau melanjutkan draf seperti `art275.json`), kamu bisa mengirim instruksi seperti ini:

> "Baca `AGENTS.md` (terutama Bagian 3 poin 9: Gravy Post Pipeline) dan `rancangloka-astro/docs/GRAVY_POST_PIPELINE_CODEX_OPENCODE.md`. Saya sudah menyiapkan 5 gambar mentah 16:9 di `D:\antigravity\rancangloka\tmp-gravy\art275\`. Tolong cek duplikat di D1, buat/lengkapi `art275.json` sesuai aturan editorial RancangLoka (0 em-dash, 0 `Anda`, 0 `Penutup:`, max 2 kalimat/paragraf, min 1.000 kata), proses gambar ke AVIF 1280x720 dengan watermark `rancangloka.com`, upload ke R2 `rancangloka-media`, insert ke D1 `rancangloka_db` sebagai `scheduled` (`author_id = 3`), lalu verifikasi hasilnya di D1."
