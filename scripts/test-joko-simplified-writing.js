/**
 * RancangLoka — Joko Simplified Writing Test Preparation
 * Milestone: JOKO-WRITER-SIMPLIFICATION
 *
 * Prepared Test Runner using Article C Research Input from Experiment A/B/C.
 *
 * Safety Invariants:
 * - Paid LLM completion is BLOCKED by default (DRY RUN).
 * - Requires explicit --execute-authorized flag to run paid completion.
 * - Zero modification of canonical Article C manuscript.
 * - Zero stylistic examples or past drafts injected.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildJokoSystemPrompt } from '../src/lib/editorial/joko-prompt-builder.ts';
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

// Exactly the same research input from Experiment A/B/C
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

async function main() {
  const isAuthorized = process.argv.includes('--execute-authorized');

  console.log('===========================================================');
  console.log('🧪 JOKO SIMPLIFIED WRITING TEST RUNNER');
  console.log('===========================================================');
  console.log(`Mode: ${isAuthorized ? 'LIVE PAID COMPLETION (AUTHORIZED)' : 'DRY RUN PREPARATION (NO PAID CALLS)'}`);

  const systemPrompt = buildJokoSystemPrompt();
  const systemPromptHash = crypto.createHash('sha256').update(systemPrompt).digest('hex');
  const inputHash = crypto.createHash('sha256').update(USER_WRITING_INPUT).digest('hex');

  console.log('\n--- PROMPT METRICS ---');
  console.log(`Simplified System Prompt Chars : ${systemPrompt.length}`);
  console.log(`Simplified System Prompt Lines : ${systemPrompt.split('\n').length}`);
  console.log(`System Prompt SHA-256          : ${systemPromptHash}`);
  console.log(`User Input Chars               : ${USER_WRITING_INPUT.length}`);
  console.log(`User Input Lines               : ${USER_WRITING_INPUT.split('\n').length}`);
  console.log(`User Input SHA-256             : ${inputHash}`);
  console.log(`Combined Characters            : ${systemPrompt.length + USER_WRITING_INPUT.length}`);
  console.log(`Estimated Combined Tokens      : ~${Math.round((systemPrompt.length + USER_WRITING_INPUT.length) / 4)}`);

  console.log('\n--- SIMPLIFIED SYSTEM PROMPT PREVIEW ---');
  console.log(systemPrompt);

  console.log('\n--- STATUS ---');
  if (!isAuthorized) {
    console.log('🛡️  SAFEGUARD ACTIVE: Paid completion not executed.');
    console.log('Status: READY_FOR_ONE_WRITING_TEST');
    console.log('To execute after owner review, pass: --execute-authorized');
    return;
  }

  // Live Execution (Only when authorized)
  const apiKey = resolveSumopodApiKey();
  if (!apiKey) {
    console.error('ERROR: SUMOPOD_API_KEY not found.');
    process.exit(1);
  }

  const providerName = 'sumopod';
  const modelName = 'gpt-5.6-luna';
  const endpoint = 'https://ai.sumopod.com/v1/chat/completions';

  console.log(`\nConnecting to ${providerName} (${modelName})...`);
  const provider = new EditorialLlmProvider({
    provider: providerName,
    apiKey,
    endpoint,
    model: modelName,
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6,
    maxRetries: 0
  });

  const result = await provider.generate({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: USER_WRITING_INPUT }
    ]
  });

  if (!result.success || !result.content) {
    console.error('Generation failed:', result.error);
    process.exit(1);
  }

  console.log(`Generation completed in ${result.latencyMs} ms.`);
  console.log('Token usage:', result.usage);

  let rawArticleText = result.content.trim();
  let envelopeExtracted = false;
  try {
    let jsonStr = rawArticleText;
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    } else if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```\s*/, '').replace(/```\s*$/, '').trim();
    }
    const parsed = JSON.parse(jsonStr);
    if (parsed && typeof parsed.article_markdown === 'string' && parsed.article_markdown.trim().length > 0) {
      rawArticleText = parsed.article_markdown.trim();
      envelopeExtracted = true;
    }
  } catch {
    // Keep raw
  }

  const timestamp = new Date().toISOString();
  const rawArticleHash = crypto.createHash('sha256').update(rawArticleText).digest('hex');

  const outPath = path.resolve('scripts/content-bootstrap/trials/article-c-simplified-joko-raw.md');
  fs.writeFileSync(outPath, rawArticleText, 'utf8');
  console.log(`Saved raw article to: ${outPath}`);

  const expDPath = path.resolve('scripts/content-bootstrap/trials/article-c-experiment-d-joko-simplified-raw.md');
  fs.writeFileSync(expDPath, rawArticleText, 'utf8');
  console.log(`Saved Experiment D copy to: ${expDPath}`);

  const manifest = {
    timestamp,
    experiment: 'EXPERIMENT_D_JOKO_SIMPLIFIED_PROMPT',
    provider: providerName,
    actual_model: modelName,
    endpoint,
    generation_parameters: {
      temperature: 0.6,
      maxTokens: 8000,
      maxRetries: 0
    },
    system_prompt_used: 'JOKO_SIMPLIFIED_PROMPT',
    system_prompt_chars: systemPrompt.length,
    system_prompt_lines: systemPrompt.split('\n').length,
    system_prompt_sha256: systemPromptHash,
    input_prompt_sha256: inputHash,
    input_prompt_matches_previous_comparison: (inputHash === '13b2a45a40957ee9be4f0e745076df61b2453bcf91d7dd5a28021f3e30918999'),
    completion_status: 'SUCCESS',
    latency_ms: result.latencyMs,
    token_usage: result.usage || { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    reported_cost: null,
    envelope_extracted: envelopeExtracted,
    nadia_intervention: 'NONE',
    rina_intervention: 'NONE',
    raw_text_modifications: 'NONE',
    raw_output_preservation_status: 'UNTOUCHED_RAW_RESPONSE',
    raw_content_sha256: rawArticleHash
  };

  const manifestPath = path.resolve('scripts/content-bootstrap/trials/article-c-simplified-joko-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Saved manifest to: ${manifestPath}`);

  const manifestExpDPath = path.resolve('scripts/content-bootstrap/trials/article-c-experiment-d-manifest.json');
  fs.writeFileSync(manifestExpDPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Saved Experiment D manifest to: ${manifestExpDPath}`);

  console.log('\n================================================================');
  console.log('EXPERIMENT D: SUCCESS');
  console.log(`ACTUAL PROVIDER: ${providerName}`);
  console.log(`ACTUAL MODEL: ${modelName}`);
  console.log(`SIMPLIFIED SYSTEM PROMPT USED: YES (${systemPrompt.length} chars, SHA-256: ${systemPromptHash})`);
  console.log(`INPUT PROMPT SHA-256: ${inputHash}`);
  console.log(`MATCHES PREVIOUS COMPARISON INPUT: ${inputHash === '13b2a45a40957ee9be4f0e745076df61b2453bcf91d7dd5a28021f3e30918999' ? 'YES' : 'NO'}`);
  console.log(`OUTPUT FILE: ${outPath}`);
  console.log(`MANIFEST FILE: ${manifestPath}`);
  console.log(`TOKEN USAGE: ${JSON.stringify(result.usage)}`);
  console.log('COST: Included in existing SumoPod balance (reported_cost: null)');
  console.log('================================================================\n');
  console.log('=== COMPLETE RAW ARTICLE START ===\n');
  console.log(rawArticleText);
  console.log('\n=== COMPLETE RAW ARTICLE END ===');
}

main().catch(err => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
