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

### Langkah 2: Riset Gap & Usulan 3 Judul ke Owner
1. Lakukan riset web / baca referensi untuk menemukan celah informasi yang relevan bagi rumah iklim tropis Indonesia.
2. Ajukan ke Owner: ringkasan hasil cek duplikat D1, gap konten, kategori usulan, serta **3 opsi judul (40–65 karakter)**.
3. Tunggu konfirmasi Owner sebelum mengeksekusi penulisan & upload (kecuali Owner sudah memberi persetujuan topik sebelumnya).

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

### Langkah 5–7: Jalankan Skrip Watermark, Upload R2, Konversi HTML, dan Insert D1
Gunakan skrip Node.js self-contained pada **Bagian 5** di bawah ini (simpan misalnya sementara atau di `rancangloka-astro/scripts/` sesuai izin kerja, lalu jalankan):

```powershell
node "d:\antigravity\rancangloka\rancangloka-astro\scripts\publish-gravy-local.mjs" "D:\antigravity\rancangloka\tmp-gravy\artXXX\artXXX.json"
```

Apa yang dikerjakan skrip secara berurutan:
1. **Validasi Keras:** Mengecek nol em-dash (`—`), nol `"Anda"`, nol awalan `## Penutup:`, panjang judul 40–65 karakter, panjang meta description 100–160 karakter, tidak ada paragraf >2 kalimat, minimal 1.000 kata, 5 gambar tersedia di disk, dan keberadaan `focus_keyword` di paragraf pembuka & penutup.
2. **Olahan `sharp`:** Resize setiap gambar ke **`1280x720`** (`fit: 'cover'`), menempelkan watermark SVG transparan **`rancangloka.com`** (putih 85% opacity dengan bayangan hitam halus 45% opacity di pojok kanan bawah), lalu mengompresi menjadi **`.avif`** (`quality: 75`).
3. **Upload R2:** Menjalankan `npx wrangler r2 object put rancangloka-media/articles/<slug>/<name>.avif --file=... --content-type=image/avif --remote` untuk semua 5 aset.
4. **Penyisipan Inline & Konversi HTML:** Menyisipkan `<figure><img src="/media/articles/<slug>/inlineN.avif" ...><figcaption>...</figcaption></figure>` ke `content_md`, lalu mengonversi seluruh blok Markdown (`##`, `###`, `-`, `1.`, `|table|`, `**bold**`, `*italic*`, `<figure>`) menjadi **`content_html` valid** (bukan Markdown mentah).
5. **Insert D1 Remote:** Membuat file SQL dan mengeksekusi `npx wrangler d1 execute rancangloka_db --remote --file=...` ke tabel `articles` dengan `author_id = 3` dan `status = 'scheduled'`.

### Langkah 8: Verifikasi Wajib di Remote D1
Setelah skrip sukses, wajib verifikasi hasil aktual di database remote:

```powershell
Set-Location "d:\antigravity\rancangloka\rancangloka-astro"
npx wrangler d1 execute rancangloka_db --remote --command "SELECT id, title, slug, status, category_id, published_at, (CASE WHEN content_html LIKE '%<h2>%' THEN 1 ELSE 0 END) as has_h2, (CASE WHEN content_html LIKE '%inline4.avif%' THEN 1 ELSE 0 END) as has_inline4, (CASE WHEN content_md GLOB '*—*' OR content_md GLOB '*Penutup:*' OR content_html GLOB '*![*' OR content_md GLOB '* Anda[ ,.!?]*' THEN 1 ELSE 0 END) as has_defect FROM articles WHERE slug = 'SLUG_ARTIKEL'"
```

Pastikan output menampilkan **`has_h2: 1`**, **`has_inline4: 1`**, **`has_defect: 0`**, **`status: "scheduled"`** (atau `"draft"`), dan **`author_id = 3`**.

---

## 5. Kode Skrip Runner Siap Pakai (`publish-gravy-local.mjs`)

Codex / OpenCode dapat menyalin kode berikut ke dalam `rancangloka-astro/scripts/publish-gravy-local.mjs` (pastikan tidak meng-commit file payload sementara/gambar ke Git):

```javascript
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire('d:/antigravity/rancangloka/rancangloka-astro/package.json');
const sharp = require('sharp');

const payloadPath = process.argv[2];
if (!payloadPath) {
  console.error('Usage: node publish-gravy-local.mjs <payload.json>');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(payloadPath, 'utf8'));
const workDir = path.dirname(payloadPath);
const astroDir = 'd:/antigravity/rancangloka/rancangloka-astro';

// 1. Validasi Ketat Editorial & SEO
if (data.content_md.includes('—') || data.title.includes('—') || data.description.includes('—')) {
  throw new Error('Em-dash (—) detected!');
}
if (/\bAnda\b/.test(data.content_md)) {
  throw new Error('Formal "Anda" detected in content_md! Use "kamu" instead.');
}
if (/^#{1,6}\s+Penutup\s*[:\-]/im.test(data.content_md)) {
  throw new Error('Heading prefix "Penutup:" detected! Use a natural flowing heading instead.');
}
if (data.title.length < 40 || data.title.length > 65) {
  throw new Error(`Title length ${data.title.length} out of range (40-65)`);
}
if (data.description.length < 100 || data.description.length > 160) {
  throw new Error(`Description length ${data.description.length} out of range (100-160)`);
}
if (!Array.isArray(data.images) || data.images.length !== 5) {
  throw new Error('Exactly 5 images (1 cover + 4 inline) are required!');
}
for (const img of data.images) {
  if (!fs.existsSync(img.src)) {
    throw new Error(`Missing source image file: ${img.src}`);
  }
}

const paras = data.content_md
  .split(/\n\n+/)
  .filter(x => !x.startsWith('#') && !x.startsWith('**') && !x.startsWith('*') && !x.startsWith('-') && !/^\d+\./.test(x) && !x.startsWith('|'));

const longParas = paras.filter(x => x.split(/[.!?]+/).filter(z => z.trim().length > 0).length > 2);
if (longParas.length > 0) {
  throw new Error(`Found ${longParas.length} paragraphs with >2 sentences!`);
}
const words = data.content_md.trim().split(/\s+/).length;
if (words < 1000) {
  throw new Error(`Word count too low: ${words} (min 1000)`);
}
const kw = data.focus_keyword.toLowerCase();
if (!paras[0].toLowerCase().includes(kw) || !paras[paras.length - 1].toLowerCase().includes(kw)) {
  throw new Error(`Focus keyword "${data.focus_keyword}" must appear in both opening and closing paragraphs!`);
}

// 2. Watermark transparan & konversi 1280x720 AVIF, upload ke R2
const watermarkSvg = Buffer.from(`
<svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
  <text x="1248" y="692" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="rgba(0,0,0,0.45)" text-anchor="end">rancangloka.com</text>
  <text x="1246" y="690" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="rgba(255,255,255,0.85)" text-anchor="end">rancangloka.com</text>
</svg>`);

const r2Base = '/media';
const uploadedUrls = [];

for (let i = 0; i < data.images.length; i++) {
  const img = data.images[i];
  const r2Key = `articles/${data.slug}/${img.name}.avif`;
  const outAvif = path.join(workDir, `${data.slug}_${img.name}.avif`);

  await sharp(img.src)
    .resize(1280, 720, { fit: 'cover' })
    .composite([{ input: watermarkSvg, top: 0, left: 0 }])
    .avif({ quality: 75 })
    .toFile(outAvif);

  execSync(`npx wrangler r2 object put rancangloka-media/${r2Key} --file="${outAvif}" --content-type=image/avif --remote`, {
    cwd: astroDir,
    stdio: 'inherit'
  });
  uploadedUrls.push(`${r2Base}/${r2Key}`);
}

const coverUrl = uploadedUrls[0];
const inlineUrls = uploadedUrls.slice(1);

// 3. Sisipkan 4 inline images di ~20%, ~40%, ~60%, ~80% posisi heading ##
const lines = data.content_md
  .split('\n')
  .filter(l => !/^\{\{inline\d+\}\}$/.test(l.trim()));
const h2Indices = [];
for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('## ')) h2Indices.push(i);
}

const positions = [0.2, 0.4, 0.6, 0.8].map(p =>
  Math.min(h2Indices.length - 1, Math.max(0, Math.floor(h2Indices.length * p)))
);
for (let i = 1; i < positions.length; i++) {
  if (positions[i] <= positions[i - 1]) positions[i] = Math.min(h2Indices.length - 1, positions[i - 1] + 1);
}

const insertedMap = new Map();
for (let i = 0; i < inlineUrls.length; i++) {
  const h2LineIdx = h2Indices[positions[i]];
  insertedMap.set(h2LineIdx, {
    url: inlineUrls[i],
    alt: data.images[i + 1].alt || data.images[i + 1].caption || data.title,
    caption: data.images[i + 1].caption
  });
}

const finalMdLines = [];
for (let i = 0; i < lines.length; i++) {
  finalMdLines.push(lines[i]);
  if (insertedMap.has(i)) {
    const item = insertedMap.get(i);
    finalMdLines.push('');
    finalMdLines.push(`<figure><img src="${item.url}" alt="${item.alt}" loading="lazy" /><figcaption style="font-size:0.8125rem;color:#64748b;margin-top:0.5rem;text-align:center;">${item.caption}</figcaption></figure>`);
    finalMdLines.push('');
  }
}
const finalMd = finalMdLines.join('\n');

// 4. Konversi Markdown ke HTML ter-render
function inlineFmt(s) {
  return s
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function mdToHtml(md) {
  const blocks = md.split(/\n\n+/);
  const html = [];
  for (let b of blocks) {
    b = b.trim();
    if (!b) continue;
    if (b.startsWith('## ')) {
      html.push(`<h2>${inlineFmt(b.slice(3).trim())}</h2>`);
    } else if (b.startsWith('### ')) {
      html.push(`<h3>${inlineFmt(b.slice(4).trim())}</h3>`);
    } else if (b.startsWith('<figure')) {
      html.push(b);
    } else if (b.startsWith('![')) {
      const m = b.match(/^!\[([^\]]*)\]\(([^)]+)\)(?:\n\*([^*]+)\*)?/);
      if (m) {
        const cap = m[3] ? `<figcaption>${inlineFmt(m[3])}</figcaption>` : '';
        html.push(`<figure><img src="${m[2]}" alt="${m[1]}" loading="lazy" />${cap}</figure>`);
      }
    } else if (b.startsWith('|')) {
      const rows = b.split('\n').filter(r => r.trim().startsWith('|'));
      if (rows.length >= 2) {
        const headers = rows[0].split('|').slice(1, -1).map(c => `<th>${inlineFmt(c.trim())}</th>`).join('');
        const bodyRows = rows.slice(2).map(r => {
          const cells = r.split('|').slice(1, -1).map(c => `<td>${inlineFmt(c.trim())}</td>`).join('');
          return `<tr>${cells}</tr>`;
        }).join('');
        html.push(`<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table>`);
      }
    } else if (/^[-*] /.test(b)) {
      const items = b.split('\n').map(l => `<li>${inlineFmt(l.replace(/^[-*]\s+/, '').trim())}</li>`).join('');
      html.push(`<ul>${items}</ul>`);
    } else if (/^\d+\.\s/.test(b)) {
      const items = b.split('\n').map(l => `<li>${inlineFmt(l.replace(/^\d+\.\s+/, '').trim())}</li>`).join('');
      html.push(`<ol>${items}</ol>`);
    } else {
      html.push(`<p>${inlineFmt(b.replace(/\n/g, ' '))}</p>`);
    }
  }
  return html.join('\n');
}

const contentHtml = mdToHtml(finalMd);
const readingTime = Math.max(4, Math.ceil(words / 200));
const esc = (s) => String(s).replace(/'/g, "''");

const sql = `INSERT INTO articles (
  slug, title, description, content_md, content_html,
  featured_image, image_alt, category_id, author_id, status,
  reading_time_minutes, key_takeaways, focus_keyword, published_at, created_at, updated_at
) VALUES (
  '${esc(data.slug)}',
  '${esc(data.title)}',
  '${esc(data.description)}',
  '${esc(finalMd)}',
  '${esc(contentHtml)}',
  '${esc(coverUrl)}',
  '${esc(data.images[0].alt)}',
  ${data.category_id},
  3,
  'scheduled',
  ${readingTime},
  '${esc(JSON.stringify(data.key_takeaways))}',
  '${esc(data.focus_keyword)}',
  '${esc(data.published_at)}',
  datetime('now'),
  datetime('now')
);`;

const sqlPath = path.join(workDir, `${data.slug}.sql`);
fs.writeFileSync(sqlPath, sql, 'utf8');

execSync(`npx wrangler d1 execute rancangloka_db --remote --file="${sqlPath}"`, {
  cwd: astroDir,
  stdio: 'inherit'
});

console.log(`SUCCESS: ${data.title} (${words} words) scheduled at ${data.published_at}`);
```

---

## 6. Contoh Prompt Siap Pakai untuk Codex / OpenCode

Saat ingin memerintahkan Codex atau OpenCode memproses antrean artikel baru (atau melanjutkan draf seperti `art275.json`), kamu bisa mengirim instruksi seperti ini:

> "Baca `AGENTS.md` (terutama Bagian 3 poin 9: Gravy Post Pipeline) dan `rancangloka-astro/docs/GRAVY_POST_PIPELINE_CODEX_OPENCODE.md`. Saya sudah menyiapkan 5 gambar mentah 16:9 di `D:\antigravity\rancangloka\tmp-gravy\art275\`. Tolong cek duplikat di D1, buat/lengkapi `art275.json` sesuai aturan editorial RancangLoka (0 em-dash, 0 `Anda`, 0 `Penutup:`, max 2 kalimat/paragraf, min 1.000 kata), proses gambar ke AVIF 1280x720 dengan watermark `rancangloka.com`, upload ke R2 `rancangloka-media`, insert ke D1 `rancangloka_db` sebagai `scheduled` (`author_id = 3`), lalu verifikasi hasilnya di D1."
