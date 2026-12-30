/**
 * RancangLoka — Joko Luna Cross-Topic Validation Runner
 * Milestone: JOKO-LUNA-CROSS-TOPIC-VALIDATION
 *
 * Models: gpt-5.6-luna (SumoPod API)
 * Topics:
 *   A. Home & Living Inspiration: Prinsip Desain Japandi
 *   B. Problem Solving / Materials Comparison: Atap Metal vs Genteng Beton
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Local Controlled Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Article 9992 and Article 4 in local D1 SQLite are NOT modified
 * - Saves raw outputs without Nadia rewriting or deterministic polishing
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
  console.log('🚀 JOKO LUNA CROSS-TOPIC EDITORIAL VALIDATION');
  console.log('   Model: gpt-5.6-luna (SumoPod API)');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const providerLuna = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-5.6-luna',
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.6
  });

  // --------------------------------------------------------------------------
  // TOPIC A: Home & Living Inspiration (Desain Japandi)
  // --------------------------------------------------------------------------
  console.log('\n--- [TOPIC A] Generating Japandi Home & Living Draft ---');
  const briefAPath = path.join(trialsDir, 'japandi-calibrated-brief.md');
  const briefAContent = fs.readFileSync(briefAPath, 'utf8');

  const systemPromptA = `You are an Indonesian home and living magazine writer for RancangLoka.com.

Write a complete, engaging article about Japandi interior design ("Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang") based on the supplied Reader-Focused Editorial Brief.

Writing instructions:
1. Open by explaining the topic immediately in the first paragraph with an attractive, concise, and welcoming introduction that tells the reader what Japandi offers.
2. Follow the outline in the Editorial Brief. Keep each section focused on practical reader decisions, living experience, and inspiring ideas.
3. Adopt the winning editorial approach of Article Y:
   - Mature, calm, conversational yet polite tone ('dewasa dan santai').
   - Smooth, natural reading flow where each paragraph connects logically to the next.
   - Each section directly answers its heading without drifting.
4. Avoid artificial philosophical exposition, invented reader dilemmas, excessive poetic imagery, repetitive generalities, and unnecessary academic jargon.
5. Use polite everyday Indonesian: prefer 'tidak', 'sudah', 'ingin', and 'seperti'. Avoid informal slang ('nggak', 'udah', 'pengen', 'kayak').
6. Provide concrete, believable interior decorating inspiration and practical maintenance tips for Indonesian tropical homes.
7. Target length: approximately 1,200 to 1,500 Indonesian words. Write a full, well-developed article that stays naturally within this target.
8. Published author identity: Dewan Redaksi RancangLoka.

Return the full article in clean Markdown.`;

  const userPromptA = `Topik: "Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang"

PANDUAN REDAKSI (EDITORIAL BRIEF):
${briefAContent}

Silakan tulis naskah lengkap sekarang dalam format Markdown bersih. Target panjang sekitar 1.200–1.500 kata.`;

  const startA = Date.now();
  const resA = await providerLuna.generate({
    messages: [
      { role: 'system', content: systemPromptA },
      { role: 'user', content: userPromptA }
    ]
  });
  const latencyA = Date.now() - startA;

  if (!resA.success || !resA.content) {
    throw new Error(`Topic A generation failed: [${resA.errorCategory}] ${resA.error}`);
  }

  const rawA = cleanMarkdownFences(resA.content);
  const wordCountA = countWords(rawA);
  console.log(`✓ Topic A completed in ${latencyA} ms (${wordCountA} words)`);

  const fileAPath = path.join(trialsDir, 'luna-validation-topic-a-japandi.md');
  fs.writeFileSync(fileAPath, rawA, 'utf8');

  const metaA = {
    topic: 'Topic A: Desain Japandi (Home & Living Inspiration)',
    model: 'gpt-5.6-luna',
    provider: 'sumopod',
    timestamp: new Date().toISOString(),
    latencyMs: latencyA,
    wordCount: wordCountA,
    usage: resA.usage,
    generationParameters: {
      temperature: 0.6,
      maxTokens: 8000,
      timeoutMs: 180000
    },
    factualVerificationStatus: 'GROUNDED_CALIBRATED_BRIEF_V2',
    author: 'Dewan Redaksi RancangLoka'
  };
  fs.writeFileSync(path.join(trialsDir, 'luna-validation-topic-a-meta.json'), JSON.stringify(metaA, null, 2), 'utf8');

  // --------------------------------------------------------------------------
  // TOPIC B: Materials Comparison / Problem Solving (Atap Metal vs Genteng Beton)
  // --------------------------------------------------------------------------
  console.log('\n--- [TOPIC B] Generating Roofing Materials Comparison Draft ---');
  const briefBPath = path.join(trialsDir, 'roofing-calibrated-brief.md');
  const briefBContent = fs.readFileSync(briefBPath, 'utf8');

  const systemPromptB = `You are an Indonesian residential building consultant writer for RancangLoka.com.

Write a complete, objective, and practical comparison article about roofing materials ("Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?") based on the supplied Reader-Focused Editorial Brief.

Writing instructions:
1. Open by directly addressing the homeowner's dilemma in the first paragraph with a clear, balanced, and objective introduction (explain that there is no single universal winner; each material has distinct physical characteristics and structural trade-offs).
2. Follow the outline in the Editorial Brief. Keep each section focused on practical homeowner decisions, structural realities, thermal performance, and acoustics.
3. Adopt the winning editorial approach of Article Y:
   - Mature, calm, reassuring, and consultative tone ('dewasa dan santai').
   - Smooth, natural reading flow where each paragraph connects logically to the next.
   - Each section directly answers its heading without drifting.
4. Avoid rigid academic engineering jargon, fabricated lab claims, artificial storytelling drama, and one-sided verdicts.
5. Use polite everyday Indonesian: prefer 'tidak', 'sudah', 'ingin', and 'seperti'. Avoid informal slang ('nggak', 'udah', 'pengen', 'kayak').
6. Ground all technical comparisons in the verified factual brief: SNI 1727:2020 structural load differences, thermal mass vs rapid cooling, rain acoustics and insulation, slope requirements (3° vs 25°+).
7. Target length: approximately 1,200 to 1,500 Indonesian words. Write a full, well-developed article that stays naturally within this target.
8. Published author identity: Dewan Redaksi RancangLoka.

Return the full article in clean Markdown.`;

  const userPromptB = `Topik: "Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?"

PANDUAN REDAKSI (EDITORIAL BRIEF):
${briefBContent}

Silakan tulis naskah lengkap sekarang dalam format Markdown bersih. Target panjang sekitar 1.200–1.500 kata.`;

  const startB = Date.now();
  const resB = await providerLuna.generate({
    messages: [
      { role: 'system', content: systemPromptB },
      { role: 'user', content: userPromptB }
    ]
  });
  const latencyB = Date.now() - startB;

  if (!resB.success || !resB.content) {
    throw new Error(`Topic B generation failed: [${resB.errorCategory}] ${resB.error}`);
  }

  const rawB = cleanMarkdownFences(resB.content);
  const wordCountB = countWords(rawB);
  console.log(`✓ Topic B completed in ${latencyB} ms (${wordCountB} words)`);

  const fileBPath = path.join(trialsDir, 'luna-validation-topic-a-roofing.md'.replace('topic-a-roofing', 'topic-b-roofing'));
  fs.writeFileSync(fileBPath, rawB, 'utf8');

  const metaB = {
    topic: 'Topic B: Atap Metal vs Genteng Beton (Materials Comparison / Problem Solving)',
    model: 'gpt-5.6-luna',
    provider: 'sumopod',
    timestamp: new Date().toISOString(),
    latencyMs: latencyB,
    wordCount: wordCountB,
    usage: resB.usage,
    generationParameters: {
      temperature: 0.6,
      maxTokens: 8000,
      timeoutMs: 180000
    },
    factualVerificationStatus: 'GROUNDED_CALIBRATED_BRIEF_V2_SNI_1727_2020',
    author: 'Dewan Redaksi RancangLoka'
  };
  fs.writeFileSync(path.join(trialsDir, 'luna-validation-topic-b-meta.json'), JSON.stringify(metaB, null, 2), 'utf8');

  console.log('\n================================================================');
  console.log('🎉 CROSS-TOPIC VALIDATION GENERATION COMPLETE');
  console.log(`   Topic A (Japandi): ${wordCountA} words, ${latencyA} ms`);
  console.log(`   Topic B (Roofing): ${wordCountB} words, ${latencyB} ms`);
  console.log('================================================================');
}

run().catch((err) => {
  console.error('\n❌ EXECUTION ERROR:', err.message);
  process.exit(1);
});
