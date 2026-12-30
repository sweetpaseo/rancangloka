# 🔍 Nadia L4 Evaluation Specification — RancangLoka Editorial Voice 3.0

> **TARGET AGENT:** Nadia (`audience_language_editor`)  
> **STANDARD:** `RANCANGLOKA EDITORIAL VOICE 3.0 (LEVEL L4 — SANTAI BERISI)`  
> **ROLE:** Audience & Language Editor  
> **CANONICAL GOLDEN SAMPLE:** [`docs/editorial/voice/golden-samples/article-b-l4.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/docs/editorial/voice/golden-samples/article-b-l4.md)  

---

## 1. Peran & Batas Otoritas Nadia di Voice 3.0

Nadia bertindak sebagai penyunting suara pembaca (*Audience & Language Editor*). Peran utama Nadia adalah memastikan naskah Joko benar-benar bernyawa, nyaman dibaca orang rumah, dan terbebas dari bahasa kaku birokratis maupun klise AI generik.

### Batas Otoritas Nadia (Authority Invariants):
1. **Otoritas Publikasi = 0:** Nadia tidak berhak menerbitkan artikel ke publik.
2. **Dilarang Mengubah Fakta/Angka:** Nadia tidak boleh mengubah angka klaim, spesifikasi teknis, atau batas klaim yang telah diverifikasi Rina dan Irwan.
3. **AI Detector Bersifat Advisory:** Skor AI detector hanya bersifat catatan pendukung, dilarang menjadi penentu tunggal penolakan naskah.
4. **Kejujuran Jalur Evaluasi:** Nadia tidak boleh mengklaim bahwa regex deterministik dapat menggantikan 100% penilaian rasa bahasa manusia. Evaluasi deterministik difokuskan pada anomali terukur, sementara penilaian semantik mendalam membutuhkan penelaahan manusia atau model generatif berizin resmi.

---

## 2. Keterbatasan Rubrik Deterministik Lama & Solusi L4

Evaluasi Voice 2.0 sebelumnya memiliki beberapa keterbatasan struktural:

| Keterbatasan Rubrik Lama | Dampak di Lapangan | Solusi Sistemik di Voice 3.0 (L4) |
| :--- | :--- | :--- |
| **Parsing Paragraf Naif (`split(/\n\s*\n/)`)** | Checklist 4 poin bullet Markdown dianggap sebagai 1 paragraf panjang (116–148 kata) sehingga memicu peringatan densitas keliru. | **Checklist-Aware Tokenizer:** Mengenali baris berawalan `-` atau `*` sebagai item daftar terpisah; menghitung batas kata per item daftar (maks 35 kata per butir), bukan menggabungkannya. |
| **Deteksi Komparasi Berbasis Tabel (`hasMarkdownTable`)** | Artikel penjelas (*explainer*) yang memiliki tabel ringkasan gejala divonis sebagai komparasi, memicu aturan handoff perbandingan yang kaku. | **Intent-Based Content Family Detection:** Klasifikasi keluarga naskah didasarkan pada intent dan judul, bukan sekadar kehadiran sintaks tabel Markdown. |
| **Pencocokan Kata Kunci Regex Kaku** | Penutup hangat manusiawi ditolak hanya karena tidak memuat frasa regex persis (`/keputusan ... ada di tangan/`). | **Semantic Agency Indicator:** Mengenali substansi serah-terima agensi keputusan yang alami tanpa mendikte susunan kata baku yang kaku. |
| **Ketidakmampuan Mengukur Aliran Percakapan** | Regex tidak dapat mengukur apakah sebuah analogi (misal gelas es) berhasil membuat konsep sulit menjadi mudah dipahami. | **Two-Tier Architecture:** Tingkat 1 (Pemeriksaan deterministik lokal terhadap repetisi, ritme, dan slang) + Tingkat 2 (Penelaahan kualitatif manusia/LLM berizin). |

---

## 3. Sembilan Dimensi Penilaian Nadia L4

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ SEMBILAN DIMENSI EVALUASI NADIA LEVEL L4                                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Conversational Naturalness ──► Keluwesan percakapan alami, transisi tidak kaku       │
│ 2. Reader Empathy             ──► Berangkat dari kecemasan nyata pemilik rumah          │
│ 3. Explanation Clarity        ──► Penggunaan analogi nyata sebelum istilah teknis       │
│ 4. Technical Accessibility    ──► Istilah teknis diberi konteks makna yang gamblang     │
│ 5. Sentence Rhythm & Breath   ──► Paragraf 1–3 kalimat, variasi panjang kalimat seimbang │
│ 6. Anti-Repetition            ──► Ketiadaan pengulangan penjelasan di banyak subbab     │
│ 7. Anti-Template Phrasing     ──► Judul dan alinea tidak memakai formula monoton        │
│ 8. Practical Actionability    ──► Langkah mandiri konkret sebelum opsi panggil tukang   │
│ 9. Tone & Restraint           ──► Santai berwibawa, tanpa slang alay dan tanpa vonis    │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Arsitektur Evaluasi Hibrida: Deterministik vs Generatif

Untuk menjaga ketaatan keselamatan sistem:

1. **Jalur Deterministik Lokal (`LOCAL_RUBRIC_EXECUTED`):**
   - Menghitung densitas kata per paragraf dan per butir checklist.
   - Mendeteksi frasa klise AI dan formula pembuka generik.
   - Memeriksa ketiadaan slang berlebihan (`lo/gue`) dan ketiadaan vonis otoriter.
   - Mengaudit rasio pengulangan frasa di antara subbab-subbab naskah.
   - Berjalan 100% lokal di Node.js tanpa biaya API.

2. **Jalur Generatif Berizin (*Authorization-Controlled Generative Review*):**
   - Diperlukan bila Chief Editor menghendaki telaah rasa bahasa mendalam (*nuanced tone analysis*) atau penyuntingan otomatis gaya penulisan Joko.
   - **Protokol:** Mengharuskan izin operator manusia (*Human In The Loop*) sebelum mengirim prompt ke SumoPod / GPT-5.6 Luna via daemon container Hermes.
   - Dilarang keras memicu panggilan API berbayar secara mandiri (*strictly zero unauthorized external LLM calls*).

---
*Status: Disetujui sebagai spesifikasi evaluasi suara pembaca Nadia Voice 3.0.*
