/**
 * RancangLoka — Gemini 3.8 Flash Golden Style Calibration Trial Runner
 * Milestone: JOKO-GEMINI-GOLDEN-STYLE-CALIBRATION
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Sequential Local Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Article 9992 in D1 SQLite is NOT modified
 * - Saves raw output directly to scripts/content-bootstrap/trials/gemini-3-8-flash-golden-style-raw.md
 * - Does NOT inject heavy Joko V3 prompt or Nadia/Rina rubric
 * - Does NOT rewrite output after generation
 */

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
      if (m && m[1].trim()) {
        apiKey = m[1].trim();
      }
    }
  }
  return apiKey;
}

function countWords(text) {
  if (!text) return 0;
  const clean = text
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*_`>\-\[\]()]/g, ' ')
    .trim();
  const tokens = clean.split(/\s+/).filter(Boolean);
  return tokens.length;
}

async function run() {
  console.log('================================================================');
  console.log('🚀 GEMINI 3.8 FLASH GOLDEN STYLE CALIBRATION TRIAL');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const topic = 'Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang';

  // Verified Research Materials
  const verifiedResearch = `
Informasi Riset Terverifikasi:
- Konsep Dasar: Japandi adalah perpaduan fungsionalitas Skandinavia (Hygge) dan estetika kesederhanaan alami Jepang (Wabi-Sabi), menekankan kenyamanan praktis dengan apresiasi terhadap material alami tanpa polesan berlebih.
- Palet Warna: Rumus proporsi 60-30-10: 60% warna dasar netral hangat (off-white, krem, oatmeal), 30% nada kayu alami terang hingga medium (oak, ash, jati muda), dan 10% aksen kontras gelap (hitam arang, abu-abu batu, slate) untuk memberi penegasan struktural/aksen kontras.
- Proporsi Furnitur: Furnitur profil rendah (low-profile furniture) seperti tempat tidur panggung (platform bed) dan sofa berkaki pendek, menciptakan ilusi vertikal plafon lebih tinggi dan pandangan ruang yang lebih lapang.
- Karakter Material: Mengutamakan tekstur alami: kayu berserat terbuka (open-pore), keramik gerabah matte, kain linen atau katun bertekstur alami, dan anyaman serat alami (rattan atau jute), bukan laminasi plastik berkilap tinggi.
- Pencahayaan: Cahaya alami siang hari dimaksimalkan melalui tirai tipis transparan (sheer curtain), dipadukan dengan pencahayaan hangat malam hari (suhu warna 2700K hingga 3000K) yang disebarkan lewat kap lampu kertas washi atau kain diffuser.
- Penataan Ruang: Menolak kekosongan steril minimalisme murni; menerapkan konsep ruang bernapas (Ma / negative space) tetapi tetap menempatkan elemen fungsional yang memiliki nilai guna harian atau ikatan emosional penghuni.
- Kompromi & Perawatan Tropis: Kayu tanpa pernis tebal perlu dilap microfiber kering dan peka tumpahan cairan seperti kopi/teh; anyaman serat alami seperti rotan dan jute di iklim lembap memerlukan ventilasi udara yang baik agar terhindar dari jamur saat musim hujan.

Sumber Referensi Terverifikasi:
- "Japandi Living: Japanese and Scandinavian Design Harmony" (Architectural Digest & Gestalten Interior Series, 2022)
- "The Principles of Spatial Proportions in Modern Residential Interiors" (RIBA & Scandinavian Architectural Review, 2021)
`.trim();

  // The Owner's Style Reference and Editorial Directives
  const styleReference = `
CONTOH GAYA PENULISAN ACUAN REDAKSI (GOLDEN STYLE REFERENCE):
"Bayangkan ketenangan rumah tradisional Jepang bertemu dengan kehangatan hunian khas Skandinavia—itulah Japandi. Perpaduan ini melahirkan konsep interior yang bersih, fungsional, tapi jauh dari kesan kaku atau dingin. Kuncinya ada pada kesederhanaan yang bikin betah: ruangan yang lega, sentuhan kayu alami, dan palet warna yang menenangkan mata."

Karakteristik Gaya yang Disukai Pemilik:
- Paragraf pembuka langsung menjawab inti topik secara ringkas dan menarik (tidak bertele-tele, tidak memakai pertanyaan klise).
- Bahasa Indonesia yang hidup, luwes, alami, dan hangat seperti obrolan seorang konsultan interior majalah terkemuka.
- Kosakata konkret dan menarik (hindari metafora abstrak seperti "kejujuran material", "jiwa meletakkan lelah", atau "material bumi yang akrab disentuh").
- Irama kalimat mengalir enak, tidak kaku atau mekanis.
- Penjelasan singkat, padat, dan mudah dibaca oleh pemilik rumah biasa (bukan akademisi atau arsitek teknis).
- Memberi inspirasi ruangan nyata dan tips praktis yang membumi.
- Menggunakan pembagian subjudul yang jelas dan poin-poin yang membantu kenyamanan membaca.
- Hangat dan bersahaja tanpa menjadi puisi berlebihan atau fiksi dramatis.
`;

  const systemPrompt = `You are an Indonesian home and living magazine writer for RancangLoka.com.

Write a complete, engaging article about Japandi interior design using the supplied research information and style reference.

Follow these strict writing guidelines:
1. Explain Japandi immediately in the first paragraph. Do not start with generic rhetorical questions or fake dilemmas.
2. Adopt the tone and character of the Golden Style Reference: warm, concrete, friendly, and lively Indonesian, like an experienced magazine writer sharing practical interior wisdom.
3. Use everyday Indonesian with polite editorial diction:
   - Prefer 'tidak', 'sudah', 'ingin', and 'seperti'.
   - Avoid overly informal slang ('nggak', 'udah', 'pengen', 'kayak').
4. Avoid abstract or overly poetic metaphors (DO NOT use phrases like 'kejujuran material', 'jiwa meletakkan lelah', or 'material bumi yang akrab disentuh').
5. Avoid unnecessary technical or academic jargon.
6. Provide concrete, believable interior inspiration (room examples, furniture choices, daily living habits).
7. Naturally explore: concept & philosophy (Wabi-Sabi & Hygge), 60-30-10 colors, low-profile furniture, natural materials, warm lighting, the concept of Ma (breathing space), practical tropical maintenance (wood care, ventilation for rattan/jute), and practical starting steps.
8. Use clean Markdown paragraphs with helpful bullet points where they improve readability.
9. Meet the canonical article length requirement: approximately 1,200 to 1,500 Indonesian words. Do not shorten or truncate the article.
10. The published author identity is Dewan Redaksi RancangLoka.

Return the full article in clean Markdown.`;

  const userPrompt = `Topik: "${topic}"

${verifiedResearch}

${styleReference}

Silakan tulis artikel lengkap sekarang dalam bahasa Indonesia yang mengalir, hangat, konkret, dan menyenangkan dibaca. Target panjang sekitar 1.200–1.500 kata.`;

  console.log('[Step 2] Sending request to Gemini 3.8 Flash via SumoPod with Golden Style Prompt...');
  console.log(`  Model: gemini/gemini-3.8-flash`);
  console.log(`  Temperature: 0.6`);
  console.log(`  Max Tokens: 8000`);

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gemini/gemini-3.8-flash',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  const startTime = Date.now();
  const response = await provider.generate({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });

  const latencyMs = Date.now() - startTime;
  console.log(`  -> Response received in ${latencyMs} ms`);

  if (!response.success || !response.content) {
    throw new Error(`Generation failed: [${response.errorCategory}] ${response.error}`);
  }

  let rawGeneratedContent = response.content.trim();
  let cleanMarkdown = rawGeneratedContent;

  // Clean code fences if wrapped
  if (cleanMarkdown.startsWith('```markdown')) {
    cleanMarkdown = cleanMarkdown.replace(/^```markdown\s*/, '').replace(/\s*```$/, '');
  } else if (cleanMarkdown.startsWith('```')) {
    cleanMarkdown = cleanMarkdown.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  cleanMarkdown = cleanMarkdown.trim();

  const rawWordCount = countWords(cleanMarkdown);
  console.log(`  -> Version C Word Count: ${rawWordCount} words`);

  // [Step 4] Save RAW Output directly without altering
  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const rawFilePath = path.join(trialsDir, 'gemini-3-8-flash-golden-style-raw.md');
  fs.writeFileSync(rawFilePath, cleanMarkdown, 'utf8');
  console.log(`[Step 4] Preserved RAW Version C Draft to: ${rawFilePath}`);

  const metaFilePath = path.join(trialsDir, 'gemini-3-8-flash-golden-style-meta.json');
  const trialMeta = {
    model: 'gemini/gemini-3.8-flash',
    provider: 'sumopod',
    promptMode: 'golden_style_calibration',
    timestamp: new Date().toISOString(),
    latencyMs,
    usage: response.usage,
    wordCount: rawWordCount,
    promptTokens: response.usage?.promptTokens,
    completionTokens: response.usage?.completionTokens,
    totalTokens: response.usage?.totalTokens,
    generationParameters: {
      temperature: 0.6,
      maxTokens: 8000,
      timeoutMs: 180000
    }
  };
  fs.writeFileSync(metaFilePath, JSON.stringify(trialMeta, null, 2), 'utf8');
  console.log(`  -> Preserved metadata to: ${metaFilePath}`);

  console.log('\n================================================================');
  console.log('✅ VERSION C GENERATION COMPLETE');
  console.log('================================================================');
}

run().catch(err => {
  console.error('Fatal error during golden style trial:', err);
  process.exit(1);
});
