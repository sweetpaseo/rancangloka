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
  console.log('🛡️ RANCANGLOKA — TARGETED EDITORIAL CORRECTION (GPT-6 LUNA)');
  console.log('   Target: Article #10000 Candidate Revision 2');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const currentCandidatePath = path.resolve('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final.md');
  const currentContent = fs.readFileSync(currentCandidatePath, 'utf8');

  const outDir = path.resolve('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000');

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.4 // Lower temperature for surgical precision
  });

  const irwanFindings = `TEMUAN AUDIT TEKNIS DARI IRWAN (RESEARCH & EVIDENCE):
1. SNI VENTILASI ALAMI (Klaim 5% vs 10%):
   - Standar lama SNI 03-6572-2001 memang mensyaratkan luas bukaan ventilasi alami minimal 5% dari luas lantai.
   - Namun, standar pembaruan terbaru untuk bangunan residensial, yaitu SNI 6572-2:2024 (Tata Cara Perancangan Sistem Ventilasi pada Bangunan Gedung - Bagian 2: Bangunan Gedung Residensial), mensyaratkan bukaan ventilasi alami efektif ideal minimal 10% dari luas lantai ruangan.
   - Koreksi: Jelaskan bahwa 5% (SNI 03-6572-2001) adalah batas ambang minimum dasar, sedangkan pedoman residensial terkini (SNI 6572-2:2024) merekomendasikan hingga 10% untuk menjamin pertukaran udara dan pembuangan panas/polutan yang sehat di iklim tropis.

2. INNER COURT (Ukuran 1,5 x 2 meter):
   - Ukuran 1,5 x 2 meter (luas 3 m2) adalah batas fungsional minimal agar tidak menjadi 'air shaft' sempit yang gelap atau memerangkap kelembapan.
   - Pada rumah 2 lantai (dinding keliling setinggi 6-7 meter), rasio bukaan atas terhadap kedalaman sumur cahaya sangat menentukan. Dinding harus bercat cerah, talang perimeter wajib presisi bebas tempias, dan saluran lantai bebas sumbatan daun.

3. VENTILASI SILANG & STACK EFFECT:
   - Aliran stack effect di iklim tropis siang hari bersuhu landai (0,1 - 0,3 m/s), murni berfungsi membuang kantong akumulasi panas plafon secara perlahan (bukan penyejuk angin kencang).
   - Detail teknis penting: Kisi clerestory atas wajib memiliki bilah louver anti-tempias dan kasa nyamuk. Ingat bahwa kasa nyamuk mengurangi luas ventilasi efektif bersih hingga 30-40%, sehingga ukuran fisik kisi harus dirancang lebih longgar.

4. REKOMENDASI MATERIAL ATAP / SKYLIGHT:
   - Hindari saran 'genteng kaca' polos tanpa kontrol surya karena memiliki koefisien panas matahari (SHGC) tinggi yang memicu efek rumah kaca lokal di dapur/ruang bawah.
   - Rekomendasikan pemakaian polikarbonat berperedam panas (tipe solar control / twinwall opal) atau kaca laminasi berfilm penolak panas surya, yang WAJIB dipadukan kisi udara samping anti-tempias untuk membuang udara panas di bawah lembaran atap.

CATATAN GAYA DARI NADIA:
- Kurangi ungkapan dramatis seperti 'memanggang' atau 'lorong buntu yang pengap'.
- Jaga bahasa tetap tenang, hangat, dewasa, profesional, dan gunakan sapaan 'kamu' secara konsisten.

ATURAN HARD SEO DARI OWNER:
- Primary keyword ("denah rumah lebar 5–6 meter") HARUS tetap muncul secara natural pada KALIMAT PERTAMA artikel.
- Primary keyword ("denah rumah lebar 5–6 meter") HARUS tetap muncul secara natural pada KALIMAT TERAKHIR artikel.
- Jawaban inti tetap pada 1-2 kalimat awal.
- Pertahankan struktur H2/H3 dan tabel komparasi.
- Pertahankan format FAQ baku RancangLoka.`;

  const systemPrompt = `Kamu adalah Joko, penulis senior RancangLoka yang bekerja sama dengan Irwan (Peneliti Teknis), Nadia (Editor Suara Pembaca), dan Rina (Editor QA).
Tugasmu adalah melakukan revisi terarah (targeted editorial correction) pada draf kandidat Artikel #10000.
JANGAN merombak naskah dari nol. Pertahankan kerangka, struktur, dan gaya penulisan yang sudah disetujui, dan perbaiki secara presisi poin-poin yang diminta Irwan dan Nadia.`;

  const userPrompt = `Berikut adalah naskah kandidat saat ini:

${currentContent}

Berikut instruksi koreksi terarah dari Tim Redaksi:
${irwanFindings}

Lakukan revisi terarah pada naskah di atas dengan presisi teknis tinggi. Kembalikan naskah lengkap hasil revisi (lengkap dengan frontmatter YAML dan FAQ).`;

  console.log('[STEP 1] Mengirim instruksi targeted correction ke GPT-6 Luna via SumoPod...');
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
  console.log('Tokens:', response.usage);

  if (!response.success || !response.content) {
    throw new Error(`Eksekusi GPT-6 Luna gagal: ${response.error || 'Empty content'}`);
  }

  // Simpan hasil revisi kandidat rev-2
  const rev2Path = path.join(outDir, 'candidate-art10000-rev2.md');
  fs.writeFileSync(rev2Path, response.content, 'utf8');
  console.log('Tersimpan kandidat revisi 2 di:', rev2Path);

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
    correction_type: 'TARGETED_EDITORIAL_CORRECTION_REV2',
    auditors: ['Irwan', 'Joko (GPT-6 Luna)', 'Nadia', 'Rina', 'Dimas']
  };
  fs.writeFileSync(path.join(outDir, 'candidate-art10000-rev2-meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  console.log('================================================================');
  console.log('✅ REVISI TERARAH GPT-6 LUNA SELESAI');
  console.log('================================================================');
}

main().catch(err => {
  console.error('FATAL ERROR:', err);
  process.exit(1);
});
