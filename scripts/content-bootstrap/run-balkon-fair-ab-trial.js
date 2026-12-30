/**
 * RancangLoka — Fair Model A/B Trial Runner (GPT-5.6 Luna vs Gemini 3.8 Flash)
 * Milestone: JOKO-FAIR-MODEL-AB-TRIAL
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Sequential Local Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Article 9992 and Article 4 in D1 SQLite are NOT modified
 * - Saves raw model outputs without rewriting or deterministic polishing
 * - Generates anonymized Article X and Article Y for blind owner reading review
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

function cleanMarkdownFences(text) {
  let clean = text.trim();
  if (clean.startsWith('```markdown')) {
    clean = clean.replace(/^```markdown\s*/, '').replace(/\s*```$/, '');
  } else if (clean.startsWith('```')) {
    clean = clean.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return clean.trim();
}

async function run() {
  console.log('================================================================');
  console.log('⚖️ FAIR MODEL A/B TRIAL: GPT-5.6 LUNA vs GEMINI 3.8 FLASH');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const briefPath = path.resolve('scripts/content-bootstrap/trials/balkon-editorial-brief.md');
  const briefContent = fs.readFileSync(briefPath, 'utf8');

  const systemPrompt = `You are an Indonesian home and living magazine writer for RancangLoka.com.

Write a complete, engaging article about decorating a small balcony ("Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai") based on the supplied Reader-Focused Editorial Brief and Style Reference.

Writing instructions:
1. Open by explaining the topic immediately in the first paragraph with an attractive, concise, and welcoming introduction.
2. Follow the outline in the Editorial Brief. Keep each section focused on practical reader decisions and inspiring ideas.
3. Adopt the warm, lively, and concrete magazine style of the Style Reference:
   "Bayangkan ketenangan rumah tradisional Jepang bertemu dengan kehangatan hunian khas Skandinavia—itulah Japandi. Perpaduan ini melahirkan konsep interior yang bersih, fungsional, tapi jauh dari kesan kaku atau dingin. Kuncinya ada pada kesederhanaan yang bikin betah: ruangan yang lega, sentuhan kayu alami, dan palet warna yang menenangkan mata."
   (Match the friendly, concrete character, smooth rhythm, and warmth of this style—adapted naturally to the balcony decorating topic).
4. Avoid artificial philosophical exposition, invented reader dilemmas, excessive poetic imagery, repetitive generalities, and unnecessary technical specifications.
5. Use polite everyday Indonesian: prefer 'tidak', 'sudah', 'ingin', and 'seperti'. Avoid informal slang ('nggak', 'udah', 'pengen', 'kayak').
6. Provide concrete, believable exterior/interior decorating inspiration and practical suggestions.
7. Target length: approximately 1,200 to 1,500 Indonesian words. Write a full, well-developed article that stays naturally within this target.
8. Published author identity: Dewan Redaksi RancangLoka.

Return the full article in clean Markdown.`;

  const userPrompt = `Topik: "Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai"

PANDUAN REDAKSI (EDITORIAL BRIEF):
${briefContent}

Silakan tulis naskah lengkap sekarang dalam format Markdown bersih. Target panjang sekitar 1.200–1.500 kata.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  // -------------------------------------------------------------
  // RUN MODEL 1: gpt-5.6-luna
  // -------------------------------------------------------------
  console.log('\n[Model A Execution] Requesting draft from gpt-5.6-luna...');
  const providerLuna = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-5.6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  const startLuna = Date.now();
  const resLuna = await providerLuna.generate({ messages });
  const latencyLuna = Date.now() - startLuna;

  if (!resLuna.success || !resLuna.content) {
    throw new Error(`Luna generation failed: [${resLuna.errorCategory}] ${resLuna.error}`);
  }

  const rawLuna = cleanMarkdownFences(resLuna.content);
  const wordCountLuna = countWords(rawLuna);
  console.log(`  -> Luna completed in ${latencyLuna} ms (${wordCountLuna} words)`);

  const lunaFilePath = path.join(trialsDir, 'balkon-luna-raw.md');
  fs.writeFileSync(lunaFilePath, rawLuna, 'utf8');

  const metaLuna = {
    model: 'gpt-5.6-luna',
    provider: 'sumopod',
    timestamp: new Date().toISOString(),
    latencyMs: latencyLuna,
    wordCount: wordCountLuna,
    usage: resLuna.usage,
    generationParameters: {
      temperature: 0.6,
      maxTokens: 8000,
      timeoutMs: 180000
    }
  };
  fs.writeFileSync(path.join(trialsDir, 'balkon-luna-meta.json'), JSON.stringify(metaLuna, null, 2), 'utf8');

  // -------------------------------------------------------------
  // RUN MODEL 2: gemini/gemini-3.8-flash
  // -------------------------------------------------------------
  console.log('\n[Model B Execution] Requesting draft from gemini/gemini-3.8-flash...');
  const providerGemini = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gemini/gemini-3.8-flash',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  const startGemini = Date.now();
  const resGemini = await providerGemini.generate({ messages });
  const latencyGemini = Date.now() - startGemini;

  if (!resGemini.success || !resGemini.content) {
    throw new Error(`Gemini generation failed: [${resGemini.errorCategory}] ${resGemini.error}`);
  }

  const rawGemini = cleanMarkdownFences(resGemini.content);
  const wordCountGemini = countWords(rawGemini);
  console.log(`  -> Gemini completed in ${latencyGemini} ms (${wordCountGemini} words)`);

  const geminiFilePath = path.join(trialsDir, 'balkon-gemini-raw.md');
  fs.writeFileSync(geminiFilePath, rawGemini, 'utf8');

  const metaGemini = {
    model: 'gemini/gemini-3.8-flash',
    provider: 'sumopod',
    timestamp: new Date().toISOString(),
    latencyMs: latencyGemini,
    wordCount: wordCountGemini,
    usage: resGemini.usage,
    generationParameters: {
      temperature: 0.6,
      maxTokens: 8000,
      timeoutMs: 180000
    }
  };
  fs.writeFileSync(path.join(trialsDir, 'balkon-gemini-meta.json'), JSON.stringify(metaGemini, null, 2), 'utf8');

  // -------------------------------------------------------------
  // BLIND ASSIGNMENT: ARTICLE X & ARTICLE Y
  // -------------------------------------------------------------
  // Deterministic assignment:
  // Article X = gemini/gemini-3.8-flash
  // Article Y = gpt-5.6-luna
  const mapping = {
    article_x: {
      model: 'gemini/gemini-3.8-flash',
      wordCount: wordCountGemini,
      latencyMs: latencyGemini,
      rawFilePath: geminiFilePath
    },
    article_y: {
      model: 'gpt-5.6-luna',
      wordCount: wordCountLuna,
      latencyMs: latencyLuna,
      rawFilePath: lunaFilePath
    },
    generatedAt: new Date().toISOString()
  };

  fs.writeFileSync(path.join(trialsDir, 'balkon-blind-mapping.json'), JSON.stringify(mapping, null, 2), 'utf8');

  // Write anonymized files
  const anonymizedHeaderX = `# Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai\n\n*Naskah Uji Coba: ARTIKEL X*\n*Oleh Dewan Redaksi RancangLoka*\n\n`;
  const anonymizedHeaderY = `# Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai\n\n*Naskah Uji Coba: ARTIKEL Y*\n*Oleh Dewan Redaksi RancangLoka*\n\n`;

  const cleanBodyX = rawGemini.replace(/^#\s+[^\n]+\n+/, '');
  const cleanBodyY = rawLuna.replace(/^#\s+[^\n]+\n+/, '');

  fs.writeFileSync(path.join(trialsDir, 'balkon-article-x.md'), anonymizedHeaderX + cleanBodyX, 'utf8');
  fs.writeFileSync(path.join(trialsDir, 'balkon-article-y.md'), anonymizedHeaderY + cleanBodyY, 'utf8');

  console.log('\n[Blind Review Files Generated]');
  console.log(`  -> Anonymized Article X: ${path.join(trialsDir, 'balkon-article-x.md')}`);
  console.log(`  -> Anonymized Article Y: ${path.join(trialsDir, 'balkon-article-y.md')}`);
  console.log(`  -> Secret Mapping saved to: ${path.join(trialsDir, 'balkon-blind-mapping.json')}`);

  console.log('\n================================================================');
  console.log('✅ FAIR A/B GENERATION & BLIND PACKAGING COMPLETE');
  console.log('================================================================');
}

run().catch(err => {
  console.error('Fatal error during fair trial:', err);
  process.exit(1);
});
