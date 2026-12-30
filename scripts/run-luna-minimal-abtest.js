/**
 * RancangLoka — Experiment C: GPT-5.6 Luna Minimal Prompt Runner
 *
 * Purpose: Test whether Hermes system prompt restricts writing quality
 * Mode: Isolated Writing Experiment (Minimal System Prompt)
 *
 * Invariants:
 * - Exactly ONE completion using SumoPod (gpt-5.6-luna).
 * - Hermes System Prompt DISABLED (zero buildJokoSystemPrompt, zero Voice L4, zero Warm Advisory Tone, zero Nadia/Rina, zero JSON envelope).
 * - System message: "Anda adalah penulis artikel arsitektur dan hunian. Ikuti instruksi pengguna."
 * - User message: WRITING INPUT verbatim.
 * - Save output to scripts/content-bootstrap/trials/article-c-abtest-luna-minimal-raw.md
 * - Save manifest to scripts/content-bootstrap/trials/article-c-abtest-luna-minimal-manifest.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';

function resolveSumopodApiKey() {
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const content = fs.readFileSync(labEnvPath, 'utf8');
      const m = content.match(/SUMOPOD_API_KEY\s*=\s*(.+)/);
      if (m && m[1].trim() && !m[1].trim().startsWith('#')) {
        apiKey = m[1].trim();
      }
    }
  }
  return apiKey;
}

const MINIMAL_SYSTEM_MESSAGE = 'Anda adalah penulis artikel arsitektur dan hunian. Ikuti instruksi pengguna.';

const USER_WRITING_INPUT = `# UJI PENULISAN ARTIKEL RANCANGLOKA — ARTICLE C

Anda adalah penulis artikel arsitektur dan hunian untuk RancangLoka.com, media informasi rumah yang ditujukan kepada pembaca Indonesia.

Tugas Anda adalah menulis artikel baru berdasarkan bahan riset yang disediakan di bawah.

**Judul/topik:**
Memilih Peneduh Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?

**Pembaca:**
Pemilik rumah Indonesia yang ingin mengurangi panas dan silau matahari, tetapi belum memahami pilihan peneduh luar yang cocok.

**Cara menulis:**
Tulislah seperti penulis media hunian yang berpengalaman menjelaskan persoalan rumah kepada pembaca awam. Gunakan bahasa Indonesia yang alami, jelas, dan nyaman dibaca.

Anda bebas menentukan pembukaan, urutan cerita, subjudul, dan cara menyajikan perbandingan. Gunakan istilah teknis jika diperlukan, tetapi kenalkan artinya secara wajar.

Jangan mengikuti template baku, jangan mengejar skor editorial, dan jangan memaksakan gaya santai ataupun formal.

Fokus pada tulisan yang menarik, mudah dipahami, dan benar-benar membantu pembaca mengambil keputusan.

Panjang sekitar 900–1.300 kata jika materinya mencukupi. Tidak perlu dipanjangkan secara paksa.

---

# BAHAN RISET IRWAN

## A. Masalah pembaca

Pada rumah di Indonesia, jendela yang terkena matahari langsung bisa membuat ruang terasa panas, sekalipun gorden sudah ditutup.

Peneduh yang berada di luar bangunan dapat membantu mengurangi radiasi matahari langsung sebelum mengenai kaca.

Panas di dalam rumah juga dipengaruhi oleh atap, dinding, ventilasi, kelembapan, dan karakter bangunan. Jangan menyimpulkan bahwa jendela selalu menjadi sumber panas terbesar.

## B. Prinsip dasar yang didukung riset

- Paparan radiasi matahari merupakan salah satu penyebab bertambahnya panas pada bangunan (*solar heat gain*).
- Perangkat peneduh luar dapat mengurangi paparan langsung pada bukaan atau permukaan bangunan.
- Bentuk dan orientasi peneduh perlu disesuaikan dengan posisi matahari serta kondisi bangunan.
- Peneduh horizontal umumnya lebih cocok menghalangi sinar dari sudut tinggi.
- Peneduh vertikal dapat membantu menghadapi sinar dari sudut rendah, termasuk paparan dari sisi timur atau barat. Efektivitas akhirnya tetap bergantung pada orientasi dan geometri pemasangan.

## C. Empat pilihan peneduh yang perlu dibahas

### 1. Overhang / Tritisan Atap

Merupakan perpanjangan atap, dak, atau bidang peneduh tetap di atas bukaan.

Karakter:
- Tidak membutuhkan mekanisme bergerak.
- Membantu menaungi jendela dari matahari sudut tinggi.
- Perlindungannya terhadap sinar matahari rendah pada pagi dan sore hari lebih terbatas.
- Bisa membantu mengurangi paparan hujan pada bagian bukaan, bergantung desain.

Pertimbangan praktis:
- Ukuran dan posisi tritisan.
- Batas lahan.
- Arah air hujan.
- Kondisi bangunan yang sudah ada.

### 2. Louver / Kisi-kisi

Terdiri dari bilah-bilah yang dipasang sebagai peneduh.

Karakter:
- Dapat mengurangi paparan matahari langsung.
- Bergantung desainnya, celah antarbilah dapat mempertahankan sebagian pencahayaan dan pergerakan udara.
- Bilah horizontal dan vertikal mempunyai karakter perlindungan matahari yang berbeda.

Contoh material:
- Aluminium
- Kayu atau komposit kayu
- Sistem kisi-kisi fasad lainnya

Pertimbangan praktis:
- Orientasi bilah.
- Jarak antarbilah.
- Pencahayaan dalam ruangan.
- Pengaruhnya terhadap ventilasi alami.

### 3. Awning / Kanopi

Peneduh tambahan pada jendela, pintu, atau bukaan tertentu. Bisa berbentuk tetap ataupun lipat.

Karakter:
- Dapat menjadi pilihan untuk rumah yang sudah dihuni.
- Pemasangannya tidak selalu menuntut perubahan besar pada atap utama.
- Material dan mekanisme sangat bervariasi.

Pertimbangan praktis:
- Kekuatan sambungan dan titik tumpu.
- Aliran air hujan.
- Ketahanan material terhadap cuaca.
- Kemudahan perawatan.

Jangan memberikan rumus kemiringan, angka beban, atau klaim keamanan struktural tanpa sumber teknis yang memadai.

### 4. Secondary Facade / Fasad Lapis Kedua

Merupakan lapisan tambahan di depan dinding atau fasad utama.

Karakter:
- Berpotensi mengurangi paparan matahari langsung pada dinding utama.
- Dapat memiliki rongga udara di antara lapisan luar dan dinding bangunan.
- Rongga yang dirancang untuk berventilasi dapat membantu pelepasan panas melalui pergerakan udara.
- Efektivitasnya bergantung pada desain, ventilasi rongga, material, dan kondisi bangunan.

Contoh material:
- Bata roster
- Expanded metal
- Kisi-kisi komposit
- Material fasad pelapis lainnya

Pertimbangan praktis:
- Bobot konstruksi.
- Sambungan dan ketahanan terhadap angin.
- Ventilasi rongga.
- Akses perawatan dan pembersihan.

## D. Panduan keputusan untuk pembaca

Bantu pembaca memahami pilihan berdasarkan kondisi rumahnya.

Contohnya:
- Matahari tinggi yang langsung mengenai jendela.
- Matahari sore dari samping.
- Satu jendela yang panas pada rumah lama.
- Bidang dinding luas yang banyak menerima matahari.
- Kebutuhan mempertahankan ventilasi.
- Keterbatasan anggaran, ruang pemasangan, dan perawatan.

Pengamatan arah matahari, bayangan, serta permukaan yang terasa hangat dapat menjadi petunjuk awal, tetapi bukan pengukuran pasti sumber panas terbesar.

Untuk peneduh berat atau instalasi di lantai atas, arahkan pembaca berkonsultasi dengan tenaga yang kompeten mengenai kekuatan struktur dan sambungan.

## E. Referensi riset yang dicatat Irwan

1. Laina Hilma Sari dan Era Nopera Rauzi (2021), "An evaluation of shading device in tropics utilising the sun-path diagram", ARTEKS: Jurnal Teknik Arsitektur. Relevan untuk orientasi peneduh dan lintasan matahari.

2. Peraturan Menteri PUPR Nomor 21 Tahun 2021 tentang Bangunan Gedung Hijau. Relevan sebagai konteks teknis peneduhan dan selubung bangunan.

3. SNI 6389:2020 tentang konservasi energi selubung bangunan. Gunakan sebagai konteks prinsip teknik, bukan sebagai klaim bahwa setiap rumah tinggal wajib memenuhi ketentuan OTTV tertentu.

4. Luke Sidharta Wirajaya dan Wulani Enggar Sari (2024), "Double Skin Facade Optimization for Thermal Comfort in Long Building", RISA. Kajian pada 3500mm House di Jakarta Selatan yang menggunakan simulasi CFD dan pengamatan awal lokasi. Jangan menyamaratakan hasil studi kasus sebagai jaminan kinerja semua rumah.

5. Tri Harso Karyono, "Arsitektur Tropis" (2016), dan Prasasto Satwiko, "Fisika Bangunan" (2009). Keduanya tercatat dalam daftar referensi Irwan, tetapi teks halaman yang relevan belum tersedia untuk verifikasi langsung.

**Catatan penting mengenai bukti:**
Paket Irwan sebelumnya mencatat 5 asersi terdukung, 8 terdukung sebagian, dan 8 belum terverifikasi secara memadai. Daftar di atas adalah ringkasan riset, bukan kumpulan kutipan lengkap dari setiap dokumen.

Jangan membuat kutipan langsung, nomor halaman, angka efisiensi, atau hasil eksperimen yang tidak disediakan.

Saran pemeliharaan rumah boleh ditulis sebagai pertimbangan praktis yang wajar, bukan sebagai temuan penelitian yang telah terbukti.

---

# HASIL YANG DIMINTA

Tulis artikel lengkap yang berdiri sendiri.

Buat pembaca memahami masalah, mengenali kelebihan dan keterbatasan masing-masing pilihan, lalu mengetahui langkah yang masuk akal untuk memilih peneduh rumahnya.

Jangan menampilkan checklist kepatuhan, skor kualitas, laporan riset, atau penjelasan tentang bagaimana artikel dibuat.

Jangan menggunakan artikel lama atau hasil tulisan model lain sebagai referensi.

Jangan melakukan pencarian web tambahan selama pengujian ini.

**Langsung tulis artikelnya.**`;

async function run() {
  console.log('=== EXPERIMENT C: GPT-5.6 LUNA MINIMAL PROMPT ===');
  const timestamp = new Date().toISOString();

  // 1. Resolve Provider and API Key
  const apiKey = resolveSumopodApiKey();
  if (!apiKey) {
    throw new Error('SUMOPOD_API_KEY is not configured in environment or rancangloka-ai-lab/.env');
  }

  const providerName = 'sumopod';
  const modelName = 'gpt-5.6-luna';
  const endpoint = 'https://ai.sumopod.com/v1/chat/completions';
  const generationParams = {
    temperature: 0.6,
    maxTokens: 8000,
    maxRetries: 0
  };

  const inputPromptHash = crypto.createHash('sha256').update(USER_WRITING_INPUT).digest('hex');

  console.log(`Provider: ${providerName}`);
  console.log(`Model: ${modelName}`);
  console.log(`Endpoint: ${endpoint}`);
  console.log(`Hermes System Prompt: DISABLED`);
  console.log(`Active System Message: "${MINIMAL_SYSTEM_MESSAGE}"`);
  console.log(`Input Prompt SHA-256: ${inputPromptHash}`);
  console.log(`Sending exactly ONE generation request to SumoPod...`);

  const provider = new EditorialLlmProvider({
    provider: providerName,
    apiKey,
    endpoint,
    model: modelName,
    timeoutMs: 180000,
    maxTokens: generationParams.maxTokens,
    temperature: generationParams.temperature,
    maxRetries: generationParams.maxRetries
  });

  const result = await provider.generate({
    messages: [
      { role: 'system', content: MINIMAL_SYSTEM_MESSAGE },
      { role: 'user', content: USER_WRITING_INPUT }
    ]
  });

  if (!result.success || !result.content) {
    console.error('Generation failed:', result.error);
    process.exit(1);
  }

  console.log(`\nGeneration completed in ${result.latencyMs} ms.`);
  console.log(`Token usage:`, result.usage);

  const rawArticleText = result.content.trim();

  // 2. Save raw article
  const rawOutputPath = path.resolve('scripts/content-bootstrap/trials/article-c-abtest-luna-minimal-raw.md');
  fs.writeFileSync(rawOutputPath, rawArticleText, 'utf8');
  console.log(`Raw article saved to: ${rawOutputPath}`);

  // 3. Save run manifest
  const manifest = {
    timestamp,
    provider: providerName,
    actual_model: modelName,
    endpoint,
    generation_parameters: generationParams,
    system_prompt_used: MINIMAL_SYSTEM_MESSAGE,
    hermes_system_prompt_disabled: true,
    input_prompt_sha256: inputPromptHash,
    completion_status: 'SUCCESS',
    latency_ms: result.latencyMs,
    token_usage: result.usage || { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    raw_output_preservation_status: 'UNTOUCHED_RAW_RESPONSE',
    raw_content_sha256: crypto.createHash('sha256').update(rawArticleText).digest('hex')
  };

  const manifestOutputPath = path.resolve('scripts/content-bootstrap/trials/article-c-abtest-luna-minimal-manifest.json');
  fs.writeFileSync(manifestOutputPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Manifest saved to: ${manifestOutputPath}`);

  // 4. Output Summary
  console.log('\n================================================================');
  console.log('EXPERIMENT C: SUCCESS');
  console.log(`MODEL: ${modelName}`);
  console.log('HERMES SYSTEM PROMPT: DISABLED');
  console.log(`INPUT HASH: ${inputPromptHash}`);
  console.log(`OUTPUT FILE: ${rawOutputPath}`);
  console.log(`MANIFEST FILE: ${manifestOutputPath}`);
  console.log(`TOKENS: ${JSON.stringify(result.usage)}`);
  console.log('================================================================\n');

  console.log('=== RAW ARTICLE START ===\n');
  console.log(rawArticleText);
  console.log('\n=== RAW ARTICLE END ===');
}

run().catch((err) => {
  console.error('Fatal error executing Luna minimal trial:', err);
  process.exit(1);
});
