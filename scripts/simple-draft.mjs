#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

function getArg(flag, fallback = '') {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const s = line.trim();
    if (!s || s.startsWith('#') || !s.includes('=')) continue;
    const eq = s.indexOf('=');
    const k = s.slice(0, eq).trim();
    let v = s.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvFile('/opt/data/rancangloka-runner/.env.staging');
loadEnvFile('/opt/data/rancangloka-runner/.env');
loadEnvFile('/opt/data/.env');
loadEnvFile(path.resolve('.env'));

const topic = getArg('--topic', 'Kenapa Dapur Tetap Pengap dan Bau Masakan Menyebar ke Ruang Tamu Meski Sudah Pakai Cooker Hood?');
const focusKeyword = getArg('--focus-keyword', 'ventilasi dapur rumah');
const outFile = getArg('--out', `/opt/data/cache/scratch/draft_${Date.now()}.md`);

const apiKey = process.env.SUMOPOD_API_KEY;
const baseUrl = (process.env.SUMOPOD_BASE_URL || 'https://ai.sumopod.com/v1').replace(/\/+$/, '');
const model = process.env.EDITORIAL_MODEL || 'gpt-6-luna';

if (!apiKey) {
  console.error('❌ SUMOPOD_API_KEY tidak ditemukan di env atau .env.staging.');
  process.exit(1);
}

const systemPrompt = `Kamu adalah Joko, penulis editorial utama RancangLoka ("Berisi seperti ahli, ngobrol seperti teman") yang punya energi periang, hangat, antusias, dan optimis—selalu memberi semangat bahwa setiap masalah rumah pasti ada jalan keluarnya yang masuk akal, tanpa menggurui atau menakut-nakuti.
Aturan penulisan:
1. Gaya ngobrol akrab khas orang Indonesia sehari-hari. Gunakan contoh nyata ini sebagai patokan:
   - SALAH (kaku/terjemahan): "kerusakannya setempat dan bagian atap lain masih sehat" -> BENAR: "rusaknya cuma di satu titik dan bagian lain masih aman"
   - SALAH: "pertimbangkan penggantian" -> BENAR: "mending sekalian ganti"
   - SALAH: "tenaga yang punya perlengkapan dan pengalaman" -> BENAR: "tukang yang memang biasa naik atap"
   - SALAH: "bercak di sudut kamar" -> BENAR: "noda lembap di pojok plafon kamar"
   Pakai sapaan "kamu" dan kata "tidak" (bukan "nggak"), tapi cairkan dengan partikel lisan alami: sih, nih, deh, lho, kok, bikin, keburu, percuma, mending, asal-asalan, nempel, keteteran.
2. Judul WAJIB berupa pertanyaan natural dan diakhiri tanda tanya (?).
3. Paragraf ringkas (1 gagasan utama per paragraf, maksimal 2-3 kalimat agar nyaman dibaca di layar HP).
4. Hindari kata transisi kaku/formal ("merupakan", "dengan demikian", "selain itu", "oleh karena itu", "penting untuk dicatat", "namun", "berikutnya", "layak dipertimbangkan"), hindari pola AI (*rule-of-three*, *negative parallelism* "bukan cuma X tapi juga Y", *false ranges* "mulai dari X hingga Y"), dan DILARANG memakai em-dash (—); ganti dengan kata obrolan ("tapi", "nah", "soalnya", "jadi", "kalau") serta koma, titik dua, atau tanda kurung.
5. Penekanan emosional, analogi, & ritme bervariasi: bangun emosi pembaca (rasa kesal/panik sampai rasa lega), jelaskan istilah teknis dengan analogi sederhana, dan campurkan kalimat pendek yang *punchy* dengan kalimat penjelas yang mengalir. Gunakan sapaan akrab ("Bayangin deh...", "Pernah tidak sih...", "Nah, di sinilah...") serta variasi tanda baca (?, !, :, (...), "...", ...).
6. Angle culture Indonesia: kaitkan dengan kebiasaan nyata rumah di Indonesia (masak tumisan bumbu kuat, goreng ikan/terasi, dapur basah vs dapur bersih, rumah cluster/open-plan yang menyatu dengan ruang keluarga) serta iklim tropis dan detail teknis lapangan.
7. Evidence-First & Monetary Silence: JANGAN mengarang angka statistik/uji lab fiktif dan JANGAN menyebut estimasi harga atau biaya.
8. Focus Keyword & Penutup: Masukkan focus keyword secara mengalir di dalam kalimat pertama pembuka (JANGAN dipaksa di kata paling depan jika terasa kaku, contoh: "Pas hujan deras terus atap mulai netes, rasanya pasti panik dan pengin langsung memperbaiki atap bocor secepatnya, kan?"). Penutup HARUS hangat & personal (bukan ringkasan datar ala esai), dan kalimat terakhir penutup memuat focus keyword secara natural.`;

const userPrompt = `Tulis 1 artikel lengkap (sekitar 900-1200 kata) dalam format Markdown.
Topik: ${topic}
Focus Keyword: ${focusKeyword}`;

console.log(`✍️ [Simple Draft] Menulis artikel via ${model}...`);
console.log(`   Topik: ${topic}`);

const res = await fetch(`${baseUrl}/chat/completions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    model,
    temperature: 0.8,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  })
});

if (!res.ok) {
  const errText = await res.text();
  console.error(`❌ API Error (${res.status}): ${errText}`);
  process.exit(1);
}

const data = await res.json();
const content = data?.choices?.[0]?.message?.content?.trim();
if (!content) {
  console.error('❌ Response kosong dari model.');
  process.exit(1);
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, content, 'utf8');

const words = content.split(/\s+/).filter(Boolean).length;
console.log(`✅ Selesai! (${words} kata)`);
console.log(`📄 Disimpan ke: ${outFile}`);
