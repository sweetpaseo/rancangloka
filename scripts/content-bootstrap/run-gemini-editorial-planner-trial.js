/**
 * RancangLoka — Gemini 3.8 Flash Joko Editorial Planner Trial Runner
 * Milestone: JOKO-EDITORIAL-PLANNER-TRIAL
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Sequential Local Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Article 9992 in D1 SQLite is NOT modified
 * - Saves raw output directly to scripts/content-bootstrap/trials/gemini-3-8-flash-planned-trial-raw.md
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
  console.log('🚀 JOKO EDITORIAL PLANNER TRIAL (GEMINI 3.8 FLASH)');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  // Read the concise reader-focused editorial brief
  const briefPath = path.resolve('scripts/content-bootstrap/trials/japandi-editorial-brief.md');
  const editorialBriefContent = fs.readFileSync(briefPath, 'utf8');

  // Owner Style Reference
  const ownerStyleReference = `
CONTOH ACUAN GAYA PENULISAN (STYLE REFERENCE):
"Bayangkan ketenangan rumah tradisional Jepang bertemu dengan kehangatan hunian khas Skandinavia—itulah Japandi. Perpaduan ini melahirkan konsep interior yang bersih, fungsional, tapi jauh dari kesan kaku atau dingin. Kuncinya ada pada kesederhanaan yang bikin betah: ruangan yang lega, sentuhan kayu alami, dan palet warna yang menenangkan mata."

Karakter Gaya yang Diharapkan:
- Buka artikel langsung dengan menjelaskan Japandi secara menarik dan ringkas di paragraf pertama.
- Bahasa Indonesia yang hidup, hangat, dan alami layaknya majalah home and living berkualitas.
- Kalimat-kalimat yang jernih dan ramah dengan ritme bervariasi (tidak monoton).
- Banyak contoh interior nyata dan inspirasi dekorasi praktis yang membumi.
- Menghindari metafora abstrak (JANGAN gunakan 'kejujuran material', 'jiwa meletakkan lelah', atau 'material bumi yang akrab disentuh').
- Menghindari kuliah filsafat yang bertele-tele; cukup jelaskan Hygge dan Wabi-Sabi seringkas mungkin dalam hubungannya dengan kenyamanan ruang.
- Menggunakan diksi santun: utamakan 'tidak', 'sudah', 'ingin', dan 'seperti'.
- Menargetkan panjang naskah sekitar 1.200 hingga 1.500 kata.
`.trim();

  const systemPrompt = `You are an Indonesian home and living magazine writer for RancangLoka.com.

Write a complete, engaging article about Japandi interior design based on the supplied Reader-Focused Editorial Brief and Style Reference.

Writing instructions:
1. Explain Japandi immediately in the first paragraph with an attractive, concise opening.
2. Follow the 7-part outline in the Editorial Brief. Keep each section focused on practical reader decisions rather than encyclopedic theory.
3. Adopt the warm, lively, and concrete magazine style of the Style Reference.
4. Avoid artificial philosophical exposition, invented reader dilemmas, excessive poetic imagery, repetitive generalities, and unnecessary technical specifications.
5. Use polite everyday Indonesian: prefer 'tidak', 'sudah', 'ingin', and 'seperti'.
6. Target length: approximately 1,200 to 1,500 Indonesian words. Write a full, well-developed article that stays naturally within this target.
7. Published author identity: Dewan Redaksi RancangLoka.

Return the full article in clean Markdown.`;

  const userPrompt = `Topik: "Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang"

PANDUAN REDAKSI (EDITORIAL BRIEF):
${editorialBriefContent}

${ownerStyleReference}

Silakan tulis naskah lengkap sekarang dalam format Markdown bersih.`;

  console.log('[Step 2] Sending generation request to Gemini 3.8 Flash via SumoPod...');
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

  if (cleanMarkdown.startsWith('```markdown')) {
    cleanMarkdown = cleanMarkdown.replace(/^```markdown\s*/, '').replace(/\s*```$/, '');
  } else if (cleanMarkdown.startsWith('```')) {
    cleanMarkdown = cleanMarkdown.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  cleanMarkdown = cleanMarkdown.trim();

  const rawWordCount = countWords(cleanMarkdown);
  console.log(`  -> Planned Trial Word Count: ${rawWordCount} words`);

  // [Step 3] Save RAW Output directly without altering
  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const rawFilePath = path.join(trialsDir, 'gemini-3-8-flash-planned-trial-raw.md');
  fs.writeFileSync(rawFilePath, cleanMarkdown, 'utf8');
  console.log(`[Step 3] Preserved RAW Planned Trial Draft to: ${rawFilePath}`);

  const metaFilePath = path.join(trialsDir, 'gemini-3-8-flash-planned-trial-meta.json');
  const trialMeta = {
    model: 'gemini/gemini-3.8-flash',
    provider: 'sumopod',
    promptMode: 'editorial_planner_trial',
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
  console.log('✅ JOKO EDITORIAL PLANNER TRIAL COMPLETE');
  console.log('================================================================');
}

run().catch(err => {
  console.error('Fatal error during planned trial:', err);
  process.exit(1);
});
