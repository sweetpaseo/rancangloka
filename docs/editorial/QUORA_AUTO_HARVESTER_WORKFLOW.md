---
title: Quora Auto-Harvester & Comment-Mining SOP
tags:
  - editorial
  - workflow
  - quora-harvester
  - gravy-pipeline
created: 2026-12-31
---

# 🌾 Quora Auto-Harvester & Comment-Mining Workflow (`QUORA-HARVEST-1`)

Panduan standar operasi (SOP) bagi Antigravity/Gravy saat Owner meminta riset topik berbasis **Quora Indonesia** cukup dengan menyebut nama tema atau kategori — tanpa perlu *copy-paste* dan sortir URL manual satu per satu.

---

## 1. Alur Eksekusi 4 Langkah

1. **Siapkan *Seed Keywords* Pendek (`2–3` Kata Maksimal):**
   - Fitur pencarian Quora (`https://id.quora.com/search?q=<kueri>&type=question`) mengembalikan `0` hasil jika kueri terlalu panjang (`4+` kata).
   - Gunakan frasa pendek berdaya jangkau tinggi sesuai kategori target *(contoh: `fengshui rumah`, `rumah tusuk sate`, `arah hadap rumah`, `garasi mobil`, `carport rumah`)*.
2. **Buka Pencarian Terautentikasi & Ekspansi Bola Salju via Browser Subagent:**
   - Jalankan browser subagent pada sesi terautentikasi `id.quora.com`. *(Jika sesi meminta login, hentikan dan minta Owner masuk `1x` terlebih dulu di panel browser — dilarang mem-bypass login/CAPTCHA).*
   - Selain hasil pencarian langsung, ambil juga tautan relevan dari kotak **"Pertanyaan terkait"** (*Related Questions*) pada thread aktif yang berjawaban ramai.
   - Buang URL berstatus `/unanswered/` kosong, jawaban guyonan satu baris, atau jawaban terjemahan bot luar negeri yang tidak relevan dengan iklim/regulasi hunian Indonesia.
3. **Wajib Ekstrak Jawaban Utama + Kolom Komentar Pembaca (`Quora Comment-Mining Rule`):**
   - Untuk setiap URL kandidat terpilih, browser **wajib**:
     - Klik filter `Jawaban (...)` (mengabaikan jawaban lintas pertanyaan acak di feed).
     - Mengekspansi teks penuh jawaban (*Lanjutkan Membaca*).
     - **Membuka dan merangkum kolom komentar pembaca/debat praktisi** — karena poin terunik, keluhan nyata (apartemen sempit, tipe 36/72, kasus *resale*, revisi solusi di lapangan), dan sanggahan teknis hampir selalu muncul di komentar!
4. **Auto-Deduplikasi `rancangloka_db` & Penggabungan Klaster:**
   - Jalankan kueri SQL terhadap tabel `articles` (`published` dan `scheduled`) berdasarkan kata kunci topik sebelum menyusun rencana produksi.
   - Gabungkan `2–6` pertanyaan Quora yang membahas masalah serupa menjadi **1 artikel pilar `1.000+` kata** ber-angle tajam.
   - Sorot kandidat artikel & sumber ke Owner terlebih dulu (**Mode A / Semi-Auto**) kecuali Owner memerintahkan produksi penuh langsung (**Mode B**).

---

## 2. Catatan Audit Kualitas (*Editorial Guard*)

- **Evidence-First & Monetary Silence:** Jangan menyalin mentah mitos mistis, klaim uji lab fiktif, atau perkiraan harga/biaya dari jawaban Quora tanpa verifikasi empiris. Untuk topik tradisi seperti `Fengshui & Kearifan Hunian`, wajib hadirkan penjelasan logis arsitektur/iklim/kenyamanan di balik aturannya.
- **Anti-Slop & Gravy Voice:** Susun kerangka `8–10` subjudul `## `, paragraf maksimal `2` kalimat, bebas `—`, bebas kata formal `Anda`, dan lengkapi `1` cover + `4` inline images AVIF `1280x720` via `publish-gravy-local.mjs`.
- **Sinkronisasi Obsidian & GitHub:** Setiap batch selesai diproduksi dan diverifikasi live R2/D1, perbarui [[HOME|HOME.md]], [[QUORA_TOPIC_BACKLOG|QUORA_TOPIC_BACKLOG.md]], dan `HISTORY.md`, lalu push ke `origin/feat/jev-lokamedia-integration`.
