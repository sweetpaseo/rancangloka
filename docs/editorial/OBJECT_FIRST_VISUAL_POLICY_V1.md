# 📸 RancangLoka — Object-First Editorial Visuals Policy & Permanent Visual Placement Rule

> **Kode Dokumen:** `POLICY-VISUAL-OBJECT-FIRST-V1.1`  
> **Versi Standar:** `v1.1 (Permanent Pre-Closing Visual Placement Rule)`  
> **Milestone:** `RANCANGLOKA_PERMANENT_PRE_CLOSING_VISUAL_RULE_ESTABLISHED`  
> **Otoritas:** Owner & Chief Editor RancangLoka  
> **Ruang Lingkup:** Seluruh produksi visual fotografi editorial, storyboard Nadia, prompt engine Budi, anchor resolver, dan quality gate Rina/Sari.  

---

## 1. Latar Belakang & Arahan Eksklusif Owner

RancangLoka adalah media digital arsitektur, interior, dan sains hunian tropis premium Indonesia, **BUKAN buku teks akademis atau presentasi pitch deck**. Pembaca hadir untuk melihat wujud nyata material, solusi spasial, dan detail konstruksi yang membumi.

### Prinsip Utama Object-First (Non-Negotiable):
1. **Fotografi Objek & Material Nyata (Object-First Default):**  
   Selalu memprioritaskan fotografi editorial realistis yang menampilkan material asli, sambungan konstruksi, penataan ruang, atau produk terpasang di bawah pencahayaan alami tropis.
2. **Larangan Gaya Non-Fotografis Tanpa Pengecualian Khusus:**  
   Dilarang keras memproduksi gambar bergaya infografis, tabel komparasi buatan di dalam gambar, slide presentasi/pitch deck, diagram skematik penuh teks, panel UI gelap, atau ilustrasi kartun/CGI glossy.
3. **Pengecualian Otorisasi Owner (Override Token):**  
   Diagram teknis atau infografis hanya diizinkan apabila ada persetujuan eksplisit Owner menggunakan token kriptografis `OWNER_AUTH_*`.

---

## 2. Aturan Baku Penempatan Visual Pra-Penutup (Permanent Pre-Closing Visual Placement Rule)

### A. Target Distribusi Visual Artikel Standar
Mulai berlakunya aturan ini, setiap naskah editorial baru wajib memenuhi target distribusi visual berikut:
- **1 Featured Cover Hero** (16:9 atau 1.99:1 lanskap luas pembuka).
- **3 Inline Supporting Visuals** (16:9 fotografi detail material, diagnosis masalah, atau contoh solusi perantara).
- **1 Final Pre-Closing Visual** (16:9 foto hasil akhir penerapan / keputusan praktis).
- **Total Standar Minimum: 5 Visual (1 Cover + 4 Inlines)** per artikel, kecuali naskah sangat pendek dengan dispensasi editorial eksplisit.

### B. Kriteria Visual Pra-Penutup (Pre-Closing Decision Visual)
1. **Relevansi Tematik:**  
   Wajib mencerminkan isi subbab penutup, keputusan akhir, rangkuman pilihan, atau rekomendasi praktis hunian.
2. **Karakter Visual:**  
   Menampilkan hasil akhir yang harmonis, rapi, dan *lived-in* di rumah tinggal Indonesia setelah keputusan praktis diterapkan.
3. **Anti-Slop & Anti-Dekoratif Generik:**  
   Dilarang menggunakan foto stok dekoratif tanpa konteks arsitektural nyata atau gambar yang tidak berhubungan langsung dengan keputusan yang dibahas.
4. **Posisi Anchor Deterministik (`before_heading`):**  
   Penempatan visual pra-penutup wajib berada **tepat sebelum heading subbab penutup**, seperti:
   - *"Jadi, bagaimana mengambil keputusan?"*
   - *"Menentukan pilihan terbaik..."*
   - *"Kapan ... layak dipasang?"*
   - atau heading penutup/pertimbangan akhir yang setara.

---

## 3. Implementasi Teknis Antar-Komponen Sistem

| Komponen / Modul | Peran dalam Kebijakan Visual v1.1 |
| :--- | :--- |
| **`src/lib/editorial/object-first-visual-policy.ts`** | Memuat konstanta target `CANONICAL_EDITORIAL_VISUAL_TARGETS`, detektor heading penutup `detectClosingSectionHeading`, dan token negatif kanonikal. |
| **`src/lib/editorial/nadia-visual-storyboard.ts`** | Menghasilkan slot `inline_pre_closing_decision` dengan peran `photo_role: 'pre_closing_decision'`, posisi `before_heading`, dan kontrak niat visual terikat subbab penutup. |
| **`src/lib/editorial/budi-prompt-engine.ts`** | Menyusun prompt fotografi 16:9 yang berfokus pada hasil akhir lived-in, detail arsitektural tropis, pencahayaan alami, dan nol elemen teks/tabel. |
| **`src/lib/media/anchor-resolver.ts`** | Memetakan dan menyisipkan elemen `<figure>` secara aman tepat sebelum tag `<h2>` penutup berdasarkan heading string kanonikal. |
| **`src/lib/editorial/master-editorial-orchestrator.ts`** | Memastikan pipeline otonom mengeksekusi 1 Cover + 3 Inlines + 1 Pre-Closing Visual dan mendaftarkannya ke Cloudflare D1/R2 staging. |
| **`src/lib/editorial/article-definition-of-done.ts`** | Menilai kesiapan Gerbang B melalui parameter `B.2_APPROVED_INLINE_PHOTOS` (target 4 inlines) dan `B.7_PRE_CLOSING_VISUAL`. |

---

## 4. Penanganan Artikel Eksisting (Existing Catalog Policy)

Untuk seluruh artikel yang telah terbit atau berada di repositori sebelum berlakunya aturan ini:
1. **Status Status Quo:**  
   Artikel yang telah terbit di produksi **TIDAK BOLEH DIUBAH SECARA LANGSUNG** tanpa persetujuan eksplisit Owner.
2. **Klasifikasi Enhancement:**  
   Artikel eksisting yang baru memiliki 0–3 gambar inline ditandai sebagai **Kandidat Penyempurnaan Visual (Enhancement Candidates)**.
3. **Prosedur Pembaruan Bertahap:**  
   Penyempurnaan visual artikel lama akan diajukan ke Owner secara terpisah melalui permohonan promosi media kontrol ganda (*Dual-Control Media Promotion*).
