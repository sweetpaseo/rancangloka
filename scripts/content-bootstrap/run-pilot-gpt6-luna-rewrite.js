import fs from 'node:fs';
import path from 'node:path';
import { EditorialLlmProvider } from '../../src/lib/editorial/editorial-llm-provider.ts';

function resolveSumopodKey() {
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const content = fs.readFileSync(labEnvPath, 'utf8');
      const m = content.match(/SUMOPOD_API_KEY=(.+)/);
      if (m && m[1].trim()) apiKey = m[1].trim();
    }
  }
  return apiKey;
}

async function main() {
  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — GPT-6 LUNA EDITORIAL REWRITE PILOT (ARTICLE #10000)');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const outDir = path.resolve('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  const systemPrompt = `Kamu adalah Joko, jurnalis arsitektur senior dan penulis utama untuk RancangLoka (media arsitektur dan hunian Indonesia independen).
Karakter tulisanmu:
- Bahasa Indonesia alami, cerdas, santai, profesional, dan enak dibaca seperti majalah hunian premium (Jakarta Editorial / Warm Advisory).
- Problem-first dan answer-first: langsung menjawab kebutuhan pembaca tanpa pembukaan yang bertele-tele atau sok puitis.
- Menggunakan sapaan "kamu" secara luwes, hangat, dan konsisten (bukan "Anda" yang kaku, bukan pula "kita" yang tidak jelas).
- Menjelaskan masalah nyata rumah klaster Indonesia dengan contoh fisik konkret (tanah sisa 5x12 atau 6x15 meter yang ditutup habis untuk dapur, asap tumisan mengendap, lampu harus menyala di siang hari).
- Memberikan penjelasan sains bangunan dan struktur dengan analogi sederhana yang mudah dipahami orang rumah, namun tetap berbobot dan akurat.
- Dilarang menggunakan kalimat klise AI ("Di era modern ini", "Tidak dapat dipungkiri", "Menyelami", "Sebuah oasis").
- Dilarang membocorkan simbol formula mentah LaTeX seperti $\\Delta T$ atau $\\Delta h$. Gunakan kalimat bahasa Indonesia yang mengalir ("perbedaan suhu", "ketinggian atap").
- Dilarang mengarang testimoni, pengalaman pribadi fiktif, atau studi kasus palsu.`;

  const userPrompt = `TULIS ULANG ARTIKEL DARI NOL untuk RancangLoka dengan rincian berikut:

JUDUL ARTIKEL:
Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi, Bukaan, dan Ruang Tengah Tidak Pengap

PRIMARY KEYWORD:
denah rumah lebar 5–6 meter

ATURAN SEO & STRUKTUR WAJIB DARI OWNER:
1. Primary keyword ("denah rumah lebar 5–6 meter") HARUS muncul secara natural pada KALIMAT PERTAMA artikel.
2. Jawaban inti dari solusi pengap HARUS langsung dijelaskan pada 1–2 kalimat awal (answer-first).
3. Primary keyword ("denah rumah lebar 5–6 meter") HARUS muncul kembali secara natural pada KALIMAT TERAKHIR artikel sebagai simpulan keputusan.
4. Heading (H2/H3) menggunakan bahasa pertanyaan atau subtopik alami yang mencerminkan search intent pembaca.
5. Gunakan format tabel HTML atau Markdown bersih untuk komparasi teknis antar-pendekatan tata ruang.
6. Sertakan bagian peringatan keselamatan struktur yang tegas (jangan sembarangan bobok dinding bata yang menopang balok/kuda-kuda atau membobok dak beton tanpa balok penguat).
7. Rujuk standar SNI 03-6572-2001 (luas ventilasi alami minimal 5% dari luas lantai ruangan) dan prinsip fisika Szokolay/Givoni (perbedaan tekanan udara dan efek cerobong) secara natural.
8. Berikan rekomendasi skenario keputusan nyata yang membantu pembaca memilih opsi berdasarkan kondisi rumahnya (bangun baru vs rumah 2 lantai vs rumah 1 lantai yang telanjur tertutup).
9. Tambahkan 3-4 butir FAQ relevan di akhir naskah dalam format JSON komentar baku RancangLoka:
<!-- FAQ_START -->
[
  { "question": "...", "answer": "..." }
]
<!-- FAQ_END -->

KERANGKA ARTIKEL:
- Pembukaan: Problem-first & answer-first. Jelaskan fenomena efek lorong pada rumah kaveling memanjang di Indonesia saat tanah belakang ditutup rapat.
- Mengapa Ruang Tengah Bisa Pengap? (Prinsip SNI 5% dan ketiadaan lubang keluar/perbedaan tekanan).
- Solusi 1: Menyisipkan Taman Kering Dalam (Inner Court) — cara kerja inlet-outlet, pencahayaan alami, serta manajemen tempias/talang air hujan.
- Solusi 2: Memaksimalkan Void Tangga sebagai Cerobong Udara (Stack Effect) — pergerakan udara hangat ke atas, kisi ventilasi atas (clerestory), peringatan bahaya skylight kaca mati yang memerangkap panas, dan karakter aliran udara tenang di iklim tropis.
- Solusi 3: Denah Terbuka (Open Plan) dengan Sekat Bernapas — menyatukan alur sirkulasi, partisi roster, kisi kayu/hollow, rak buku terbuka dua sisi.
- Peringatan Keselamatan Konstruksi: Bahaya membongkar dinding penopang beban (bearing wall) atau melubangi dak tanpa balok penguat.
- Tabel Komparasi Pendekatan Tata Sirkulasi (keunggulan, konsekuensi lapangan, catatan struktur).
- Panduan Memilih Sesuai Kondisi Rumah Kamu (Rumah Baru, Renovasi 2 Lantai, Renovasi 1 Lantai Telanjur Tertutup).
- Catatan Rujukan Standar & FAQ.

Sertakan Frontmatter YAML lengkap di bagian atas:
---
title: "Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi, Bukaan, dan Ruang Tengah Tidak Pengap"
slug: "menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap"
description: "Ruang tengah rumah klaster lebar 5–6 meter terasa pengap dan gelap? Pelajari strategi menata sirkulasi dengan inner court, void tangga cerobong, dan sekat bernapas."
category: "Interior & Tata Ruang"
author: "Joko"
focus_keyword: "denah rumah lebar 5–6 meter"
key_takeaways:
  - "..."
---

Tulis artikel secara lengkap, utuh, tanpa pemotongan, dan tanpa placeholder!`;

  console.log('[STEP 1] Memanggil GPT-6 Luna via SumoPod API...');
  const startTime = Date.now();

  const response = await provider.generate({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });

  const durationMs = Date.now() - startTime;
  console.log(`[STEP 2] Respon diterima dalam ${durationMs}ms`);
  console.log('Success:', response.success);
  console.log('Model:', response.model);
  console.log('Provider:', response.provider);
  console.log('Tokens:', response.usage);

  if (!response.success || !response.content) {
    throw new Error(`Eksekusi GPT-6 Luna gagal: ${response.error || 'Empty content'}`);
  }

  // Simpan raw output Joko
  const rawPath = path.join(outDir, 'candidate-art10000-joko-raw.md');
  fs.writeFileSync(rawPath, response.content, 'utf8');
  console.log('Tersimpan naskah mentah Joko di:', rawPath);

  // Simpan metadata eksekusi
  const meta = {
    timestamp: new Date().toISOString(),
    article_id: 10000,
    requested_model: 'gpt-6-luna',
    effective_model: response.model,
    provider: response.provider,
    latency_ms: durationMs,
    usage: response.usage,
    word_count: response.content.split(/\s+/).length,
    character_count: response.content.length,
    finish_reason: response.finishReason || 'stop'
  };
  fs.writeFileSync(path.join(outDir, 'candidate-art10000-meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  console.log('================================================================');
  console.log('✅ EKSEKUSI JOKO GPT-6 LUNA BERHASIL');
  console.log('================================================================');
}

main().catch(err => {
  console.error('FATAL ERROR:', err);
  process.exit(1);
});
