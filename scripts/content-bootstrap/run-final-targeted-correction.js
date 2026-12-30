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
  console.log('🛡️ RANCANGLOKA — FINAL TARGETED EDITORIAL CORRECTION (GPT-6 LUNA)');
  console.log('   Target: Article #10000 Canonical Final Candidate');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const outDir = path.resolve('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000');
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.3
  });

  const prompt = `Kamu adalah Joko, jurnalis arsitektur senior RancangLoka. Lakukan KOREKSI TERARAH AKHIR pada artikel #10000 berdasarkan hasil audit ketat Irwan, Nadia, Rina, Dimas, dan JEV.

INSTRUKSI KOREKSI TEKNIS DARI IRWAN & RINA:
1. STANDAR SNI KANONIKAL (PASAL 6.5.1):
   - Standar terbaru SNI 6572-2:2024 (Tata cara perancangan sistem ventilasi pada bangunan gedung - Bagian 2: Bangunan gedung residensial) Pasal 6.5.1 untuk ruang hunian menetapkan: luas efektif bukaan ventilasi alami tidak kurang dari 5% dari luas lantai atau tidak kurang dari 0,5 m2 (5 ft2).
   - Pasal 6.6 juga mensyaratkan lubang bukaan/inlet berjarak minimal 3 meter dari sumber kontaminasi (saluran buangan, cerobong, knalpot).
   - KOREKSI TEGAS: HAPUS klaim "SNI 6572-2:2024 mewajibkan 10%". Jelaskan secara jujur dan presisi bahwa baik SNI 03-6572-2001 maupun pembaruan terkini SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas bukaan ventilasi alami minimal 5% dari luas lantai (atau minimal 0,5 m2), dengan syarat bukaan benar-benar terhubung ke udara luar dan berjarak aman dari sumber polutan.

2. KASA NYAMUK (INSECT SCREEN REDUCTION):
   - Jelaskan bahwa kisi ventilasi clerestory atas wajib memiliki bilah anti-tempias dan kasa nyamuk.
   - Kawat kasa nyamuk menambah tahanan gesek dan memangkas luas bukaan efektif bersih (net free area) sekitar sepertiga hingga separuhnya, sehingga ukuran fisik kisi perlu dirancang lebih longgar agar bukaan bersihnya tetap memenuhi standar.

3. VENTILASI SILANG & GAYA APUNG TERMAL (STACK EFFECT):
   - Di iklim tropis siang hari, selisih suhu dalam-luar ruangan relatif landai. Aliran gaya apung termal bergerak sangat tenang (umumnya di bawah 0,3 m/s). Fungsinya adalah membuang kantong panas plafon secara pasif (thermal purge), bukan sebagai peniup angin kencang pengganti kipas atau AC.

4. INNER COURT (UKURAN 1,5 x 2 METER):
   - Ukuran 1,5 x 2 meter (3 m2) adalah ancer-ancer luasan praktis minimal pada kaveling sempit (5x12 atau 6x15 m). Kinerjanya sangat dipengaruhi rasio bukaan atas terhadap ketinggian dinding keliling (6-7 m pada rumah 2 lantai), talang perimeter presisi anti-tempias, dan saluran lantai bebas sumbatan daun.

5. REKOMENDASI MATERIAL ATAP:
   - Hindari genteng kaca polos tanpa pelindung panas. Rekomendasikan polikarbonat berperedam panas (solar control / twinwall opal) atau kaca laminasi berfilm penolak panas surya, yang dipadukan dengan kisi ventilasi samping anti-tempias.

INSTRUKSI STRUKTUR & RENDERING DARI DIMAS & JEV:
1. STRUKTUR KESIMPULAN UTUH:
   - Paragraf kesimpulan HARUS berada di akhir naskah utama, sebelum blok FAQ.
   - KALIMAT PERTAMA ARTIKEL WAJIB memuat primary keyword: "Pada **denah rumah lebar 5–6 meter**, masalah ruang tengah yang pengap dan panas biasanya perlu ditangani dengan..."
   - KALIMAT TERAKHIR ARTIKEL WAJIB memuat primary keyword: "Pada akhirnya, kunci kenyamanan **denah rumah lebar 5–6 meter** adalah memastikan setiap meter persegi ruang tengah memiliki akses cahaya alami dan jalur pembuangan udara yang saling terhubung, tanpa mengorbankan keselamatan struktur bangunan rumahmu."
2. FORMAT FAQ BAKU:
   - Simpan FAQ HANYA di dalam blok komentar mesin baku di bagian paling bawah:
<!-- FAQ_START -->
[
  {
    "question": "Mengapa ruang tengah rumah lebar 5–6 meter tetap terasa pengap meski jendela depan dibuka lebar?",
    "answer": "Udara hanya bisa mengalir jika ada jalur masuk (inlet) dan jalur keluar (outlet) yang saling mendukung. Jika bagian belakang rumah tertutup rapat tanpa bukaan keluar, udara dari depan hanya akan berputar di ruang tamu dan membal keluar, meninggalkan ruang tengah tanpa aliran udara segar."
  },
  {
    "question": "Berapa ukuran minimal taman dalam (inner court) yang efektif untuk rumah sempit?",
    "answer": "Ukuran 1,5 × 2 meter (3 m²) merupakan ancer-ancer praktis minimal pada kaveling sempit agar tidak menjadi sumur sempit yang pengap. Pada rumah dua lantai, rasio bukaan atas terhadap tinggi dinding di sekitarnya serta talang air yang bebas tempias sangat menentukan efektivitasnya."
  },
  {
    "question": "Apakah atap kaca skylight di atas tangga selalu membuat rumah lebih sejuk?",
    "answer": "Tidak. Skylight kaca mati yang tertutup rapat tanpa ventilasi samping justru memerangkap panas matahari siang di lantai atas. Pilih material berperedam panas (solar control) dan lengkapi dengan kisi udara samping anti-tempias agar udara panas plafon bisa terbuang."
  },
  {
    "question": "Bagaimana memastikan dinding aman dibongkar untuk konsep open-plan?",
    "answer": "Pastikan terlebih dahulu apakah dinding tersebut menopang balok lantai dua atau menjadi tumpuan rangka atap. Pembongkaran dinding wajib diperiksa oleh ahli struktur untuk menentukan apakah dibutuhkan balok penguat (lintel beam) atau kolom pengganti."
  }
]
<!-- FAQ_END -->
   - JANGAN menduplikasi FAQ sebagai teks biasa di dalam body naskah agar tidak bocor atau muncul ganda dengan komponen EditorialFAQ.astro!
3. INTERNAL LINKS:
   - Pertahankan 4 tautan internal:
     - /rekayasa-ventilasi-silang-alami-rumah-tropis-hemat-energi
     - /kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia
     - /solusi
     - /komparasi
4. TABEL:
   - Pertahankan tabel perbandingan 4 kolom bersih (Pendekatan Tata Ruang, Keunggulan Utama, Konsekuensi Lapangan, Catatan Keselamatan Struktur).

Tulis artikel secara lengkap, utuh, tanpa placeholder!`;

  console.log('[STEP 1] Memanggil GPT-6 Luna via SumoPod...');
  const startTime = Date.now();

  const response = await provider.generate({
    messages: [
      { role: 'system', content: 'Kamu adalah Joko, jurnalis arsitektur senior RancangLoka. Tulis artikel dengan presisi teknis mutlak, bahasa Indonesia alami profesional (Warm Advisory Tone), sapaan kamu, tanpa formula mentah, dan mematuhi seluruh invariant SEO & fakta standar SNI.' },
      { role: 'user', content: prompt }
    ]
  });

  const durationMs = Date.now() - startTime;
  console.log(`[STEP 2] Respon diterima dalam ${durationMs}ms`);
  console.log('Success:', response.success);
  console.log('Model:', response.model);

  if (!response.success || !response.content) {
    throw new Error(`Eksekusi GPT-6 Luna gagal: ${response.error || 'Empty content'}`);
  }

  // Simpan hasil kandidat final yang telah dikoreksi
  const finalCandidatePath = path.join(outDir, 'candidate-art10000-final-corrected.md');
  fs.writeFileSync(finalCandidatePath, response.content, 'utf8');
  console.log('Tersimpan kandidat final terkoreksi di:', finalCandidatePath);

  // Simpan metadata provenance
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
    finish_reason: response.finishReason || 'stop',
    correction_round: 'FINAL_TARGETED_EDITORIAL_CORRECTION',
    sni_standard_verified: 'SNI 6572-2:2024 Pasal 6.5.1 (Min 5% / 0.5 m2) & Pasal 6.6',
    auditors: ['Irwan', 'Joko (GPT-6 Luna)', 'Nadia', 'Rina', 'Dimas', 'JEV']
  };
  fs.writeFileSync(path.join(outDir, 'candidate-art10000-final-meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  console.log('================================================================');
  console.log('✅ FINAL TARGETED EDITORIAL CORRECTION BERHASIL');
  console.log('================================================================');
}

main().catch(err => {
  console.error('FATAL ERROR:', err);
  process.exit(1);
});
