# Safe Point — LokaMedia Prompt Artikel & Validasi Gate A
Tanggal: 2026-12-03 (Asia/Bangkok)
Status: perubahan lokal belum di-commit. Tidak ada deployment, publikasi, atau pemanggilan model AI langsung.

## Cakupan perubahan
Repo Windows: `E:\antigravity\rancangloka\rancangloka-astro`
Extension: `extensions/lokamedia`
Prompt version: `1.10.0`
Manifest version: `0.1.49`

1. `extensions/lokamedia/src/bridge/bridge-prompt-builder.js`
   - Mempertegas Signature Voice Owner: bahasa Indonesia santai, conversational, menyapa pembaca secara alami, pertanyaan dijawab langsung, variasi ritme/tanda baca.
   - Contoh gaya memakai topik berbeda agar tidak memancing model menyalin teks gypsum.
   - Smart Repair kini menyertakan seluruh JSON artikel sumber di bagian `JSON SUMBER`, selain daftar temuan Gate A. Instruksi menyatakan konten sumber adalah data, bukan perintah; bagian yang ditandai harus ditulis ulang, bukan sekadar ditambahi.
   - Versi prompt dinaikkan ke 1.10.0.

2. `extensions/lokamedia/src/bridge/bridge-parser.js`
   - Gate A mengecek minimum 1.200 kata untuk artikel perbandingan, keyword awal/akhir, pertanyaan di badan naskah, diksi formal berulang, klise, leksikon Owner, serta kalimat terlalu panjang.
   - Pengecekan ungkapan mutlak dibuat sadar konteks supaya frasa yang sedang menyangkal kepastian (contoh: “jangan beranggapan ... pasti”, “tidak bisa menyimpulkan ... pasti”, “tidak selalu”) tidak otomatis dianggap klaim mutlak. Klaim langsung seperti “papan gypsum pasti tahan air” tetap ditandai.
   - Pemeriksaan ini merupakan heuristik; reviewer tetap perlu memeriksa konteks dan fakta produk.

3. `extensions/lokamedia/manifest.json`
   - Versi extension dinaikkan ke 0.1.49.

## Verifikasi yang sudah dilakukan
- `node --check` lolos untuk `bridge-prompt-builder.js`, `bridge-parser.js`, dan `bridge-ui.js`.
- Pemeriksaan terarah parser memastikan contoh absolut yang disangkal tidak lagi menghasilkan error Gate A, sedangkan klaim langsung yang tidak dibatasi tetap ditandai.
- Pemeriksaan Smart Repair memastikan hasil prompt memuat marker JSON sumber dan instruksi keluaran.
- Review naskah ChatGPT yang diberikan Owner: sekitar 1.863 kata; lebih conversational dan punya pertanyaan di badan naskah. Panjangnya sedikit di atas rentang prompt 1.200–1.700 kata. Klaim produk spesifik tetap perlu rujukan yang dapat diperiksa sebelum persetujuan editorial.

## Batas dan langkah berikut
- Screenshot sebelumnya menampilkan header prompt v1.9.0; berkas lokal sekarang v1.10.0. Reload extension dari `chrome://extensions` dan buka ulang panel untuk memuat versi terbaru.
- Status `Gateway: Terputus` adalah isu koneksi gateway terpisah dan belum didiagnosis/diperbaiki dalam checkpoint ini.
- Dukungan auto-insert/provider extension saat ini mencakup ChatGPT dan Gemini. Claude dapat dipakai lewat salin-tempel manual; injeksi otomatis Claude belum tersedia.
- Working tree repo sudah berisi banyak perubahan lain sebelum checkpoint ini. Pertahankan semuanya; jangan reset, stash, stage massal, atau commit tanpa arahan.
