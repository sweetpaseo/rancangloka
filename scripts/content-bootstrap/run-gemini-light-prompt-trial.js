/**
 * RancangLoka — Gemini 3.8 Flash Light Prompt Editorial A/B Test Runner
 * Milestone: JOKO-GEMINI-LIGHT-PROMPT-AB-TEST
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Sequential Local Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Article 9992 in D1 SQLite is NOT modified
 * - Saves raw output directly to scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-raw.md
 * - Does NOT inject Joko V3 prompt, Nadia rules, or Rina grading rubric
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
  console.log('🚀 GEMINI 3.8 FLASH LIGHT PROMPT A/B TEST');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const topic = 'Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang';

  // Research Information
  const verifiedResearch = `
Informasi Riset Terverifikasi:
- Konsep Dasar: Japandi adalah perpaduan fungsionalitas Skandinavia (Hygge) dan estetika kesederhanaan alami Jepang (Wabi-Sabi), menekankan kenyamanan praktis dengan apresiasi terhadap material alami tanpa polesan berlebih.
- Palet Warna: Rumus proporsi 60-30-10: 60% warna dasar netral hangat (off-white, krem, oatmeal), 30% nada kayu alami terang hingga medium (oak, ash, jati muda), dan 10% aksen kontras gelap (hitam arang, abu-abu batu, slate) untuk memberi penegasan struktural/aksen kontras.
- Proporsi Furnitur: Furnitur profil rendah (low-profile furniture) seperti tempat tidur panggung (platform bed) dan sofa berkaki pendek, menciptakan ilusi vertikal plafon lebih tinggi dan pandangan ruang yang lebih lapang.
- Karakter Material: Mengutamakan tekstur taktil asli: kayu berserat terbuka (open-pore), keramik gerabah matte, kain linen atau katun bertekstur alami, dan anyaman serat alami (rattan atau jute), bukan laminasi plastik berkilap tinggi.
- Pencahayaan: Cahaya alami siang hari dimaksimalkan melalui tirai tipis transparan (sheer curtain), dipadukan dengan pencahayaan hangat malam hari (suhu warna 2700K hingga 3000K) yang disebarkan lewat kap lampu kertas washi atau kain diffuser.
- Penataan Ruang: Menolak kekosongan steril minimalisme murni; menerapkan konsep ruang bernapas (Ma / negative space) tetapi tetap menempatkan elemen fungsional yang memiliki nilai guna harian atau ikatan emosional penghuni.
- Kompromi & Perawatan: Kayu tanpa pernis tebal perlu dilap microfiber kering dan peka tumpahan cairan; anyaman serat alami di iklim lembap memerlukan ventilasi udara yang baik agar terhindar dari jamur.

Sumber Referensi:
- "Japandi Living: Japanese and Scandinavian Design Harmony" (Architectural Digest & Gestalten Interior Series, 2022)
- "The Principles of Spatial Proportions in Modern Residential Interiors" (RIBA & Scandinavian Architectural Review, 2021)
`.trim();

  // The Exact Simplified Writing Prompt Requested by Owner
  const systemPrompt = `You are an Indonesian home and living magazine writer for RancangLoka.com.

Write a complete, engaging article about Japandi interior design using the supplied research information.

Write in natural, lively, warm, conversational Indonesian, similar in reading experience to a high-quality home and living magazine.

Explain ideas clearly while making the reader interested in continuing.

Use pleasant, varied sentence rhythm, vivid but believable descriptions, and practical examples.

Avoid unnecessarily academic or technical language.

Avoid exaggerated storytelling, invented reader problems, repetitive advice, and promotional clichés.

Start by explaining what Japandi is, then naturally explore its characteristics, colors, materials, furniture, decoration, practical implementation, and limitations.

Write in paragraphs and use lists only where they make the article easier to read.

Use polite Indonesian. Prefer 'tidak', 'sudah', 'ingin', and 'seperti'.

Write for everyday homeowners rather than architects or engineers.

Use the supplied verified research. Do not fabricate factual claims, sources, or specifications.

The published author identity is Dewan Redaksi RancangLoka.

Target article length: approximately 1,200 to 1,500 Indonesian words.

Return the full article in clean Markdown.`;

  const userPrompt = `Topik: "${topic}"

${verifiedResearch}

Silakan tulis artikel lengkap sekarang dalam bahasa Indonesia yang mengalir, hangat, dan menyenangkan dibaca. Target panjang sekitar 1.200–1.500 kata.`;

  console.log('[Step 2] Sending request to Gemini 3.8 Flash via SumoPod with Light Prompt...');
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
  console.log(`  -> Version B Word Count: ${rawWordCount} words`);

  // [Step 3] Save RAW Output directly without altering
  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const rawFilePath = path.join(trialsDir, 'gemini-3-8-flash-light-prompt-raw.md');
  fs.writeFileSync(rawFilePath, cleanMarkdown, 'utf8');
  console.log(`[Step 3] Preserved RAW Version B Draft to: ${rawFilePath}`);

  const metaFilePath = path.join(trialsDir, 'gemini-3-8-flash-light-prompt-meta.json');
  const trialMeta = {
    model: 'gemini/gemini-3.8-flash',
    provider: 'sumopod',
    promptMode: 'light_editorial_prompt',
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
  console.log('✅ GENERATION COMPLETE');
  console.log('================================================================');
}

run().catch(err => {
  console.error('Fatal error during light prompt trial:', err);
  process.exit(1);
});
