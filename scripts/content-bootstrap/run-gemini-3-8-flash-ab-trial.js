/**
 * RancangLoka — Joko Gemini 3.8 Flash Editorial A/B Trial Runner
 * Milestone: JOKO-GEMINI-3.8-FLASH-AB-TRIAL
 *
 * Safety Invariants:
 * - ANTIGRAVITY ONLY (Sequential Local Execution)
 * - PRODUCTION AUTHORITY: ZERO (AUTO_PUBLISH = OFF)
 * - Article 9992 in D1 SQLite is NOT modified
 * - Saves raw output directly to scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md
 * - Runs Nadia Reader Voice edit on a COPY to scripts/content-bootstrap/trials/gemini-3-8-flash-nadia-edited.md
 * - Evaluates with Rina QA for telemetry without overriding human judgment
 */

import fs from 'node:fs';
import path from 'node:path';
import { buildJokoPrompt } from '../../src/lib/editorial/joko-prompt-builder.ts';
import { EditorialLlmProvider } from '../../src/lib/editorial/editorial-llm-provider.ts';
import { executeNadiaReaderVoiceEdit } from '../../src/lib/editorial/nadia-reader-voice.ts';
import { evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';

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
  // Clean frontmatter, codeblocks, formatting for true Indonesian word count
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
  console.log('🚀 JOKO GEMINI 3.8 FLASH EDITORIAL A/B TRIAL');
  console.log('================================================================');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    throw new Error('CONFIG_MISSING: SUMOPOD_API_KEY is not available');
  }

  const topic = 'Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Kehangatan Estetika Jepang';
  const slug = 'panduan-desain-interior-japandi-ruang-minimalis';
  const requestedTitle = topic;

  // Authoritative Evidence Pack (Identical to V3 pilot baseline)
  const evidencePack = {
    evidence_pack_id: 'evpack_japandi_v3_pilot',
    topic,
    compiled_by: 'evidence_researcher_lead',
    compiled_by_name: 'Irwan',
    target_agent: 'content_writer_primary',
    target_agent_name: 'Joko',
    confidence_overall: 'HIGH',
    claim_inventory: [
      {
        claim_id: 'CLM-JAP-01',
        statement: 'Japandi adalah perpaduan fungsionalitas Skandinavia (Hygge) dan estetika kesederhanaan alami Jepang (Wabi-Sabi), menekankan kenyamanan praktis dengan apresiasi terhadap material alami tanpa polesan berlebih.',
        claim_class: 'technical_consensus',
        confidence: 'HIGH'
      },
      {
        claim_id: 'CLM-JAP-02',
        statement: 'Palet warna Japandi bertumpu pada formula 60-30-10: 60% warna dasar netral hangat (off-white, krem, oatmeal), 30% nada kayu alami terang hingga medium (oak, ash, jati muda), dan 10% aksen kontras gelap (hitam arang, abu-abu batu, slate) untuk memberi penegasan struktural.',
        claim_class: 'technical_consensus',
        confidence: 'HIGH'
      },
      {
        claim_id: 'CLM-JAP-03',
        statement: 'Furnitur Japandi umumnya memiliki profil rendah (low-profile furniture) seperti tempat tidur panggung (platform bed) dan sofa berkaki pendek, yang berfungsi menciptakan ilusi vertikal plafon lebih tinggi dan pandangan ruang yang lebih lapang.',
        claim_class: 'technical_consensus',
        confidence: 'HIGH'
      },
      {
        claim_id: 'CLM-JAP-04',
        statement: 'Material utama Japandi wajib mengutamakan tekstur taktil asli: kayu berserat terbuka, keramik gerabah matte, kain linen atau katun bertekstur kasar, dan anyaman serat alami (rattan atau jute), bukan laminasi plastik berkilap tinggi.',
        claim_class: 'technical_consensus',
        confidence: 'HIGH'
      },
      {
        claim_id: 'CLM-JAP-05',
        statement: 'Pencahayaan dalam ruang Japandi memprioritaskan cahaya alami siang hari melalui tirai tipis transparan (sheer curtain), dipadukan dengan pencahayaan hangat malam hari (2700K hingga 3000K) yang disebarkan lewat kap lampu kertas washi atau kain diffuser.',
        claim_class: 'technical_consensus',
        confidence: 'HIGH'
      },
      {
        claim_id: 'CLM-JAP-06',
        statement: 'Prinsip penataan Japandi menolak kekosongan steril minimalisme murni; ruang menyisakan area bernapas (Ma / negative space) tetapi tetap menempatkan elemen fungsional yang memiliki nilai guna harian atau ikatan emosional penghuni.',
        claim_class: 'technical_consensus',
        confidence: 'HIGH'
      }
    ],
    sources: [
      {
        source_id: 'SRC-JAPANDI-01',
        title: 'Japandi Living: Japanese and Scandinavian Design Harmony',
        publisher: 'Architectural Digest & Gestalten Interior Series',
        year: 2022
      },
      {
        source_id: 'SRC-JAPANDI-02',
        title: 'The Principles of Spatial Proportions in Modern Residential Interiors',
        publisher: 'RIBA & Scandinavian Architectural Review',
        year: 2021
      }
    ]
  };

  const authorSafeClaims = evidencePack.claim_inventory.map(c => ({
    ...c,
    allowed_for_authoring: true
  }));

  console.log('[Phase 1 & 2] Context & Baseline Verified');
  console.log(`  Topic: ${topic}`);
  console.log(`  Model Target: gemini/gemini-3.8-flash (via SumoPod)`);
  console.log(`  Author Identity: Dewan Redaksi RancangLoka\n`);

  // Prompt Assembly
  const promptContext = {
    topic,
    requestedTitle,
    evidencePack,
    authorSafeClaims,
    unsupportedClaimsCount: 0,
    evidenceConfidenceOverall: 'HIGH',
    intentProfile: {
      primary_intent: 'DECISION_GUIDE',
      secondary_intents: ['EXPLANATION'],
      confidence: 'HIGH'
    },
    visitorContext: {
      primaryContextId: 'japandi_living_space',
      primaryContextLabel: 'Panduan Desain Japandi',
      primaryPainDimension: 'SPATIAL_AND_AESTHETIC',
      openingAngle: 'DIRECT_ANSWER',
      preferredSignature: 'Dewan Redaksi RancangLoka',
      primaryProblem: 'Ruangan rumah terasa sempit, berantakan, atau terlalu dingin seperti kantor modern minimalis yang kaku.',
      competingOptions: ['Skandinavia murni serba putih', 'Gaya tradisional ornamen kayu berat', 'Minimalisme steril']
    }
  };

  const compiledPrompt = buildJokoPrompt(promptContext);

  // Phase 3 Special Writing Objectives Addendum
  const editorialObjectivesAddendum = `
PANDUAN KHUSUS FORMULA EDITORIAL VOICE V3 & GAYA PENULISAN JOKO:
1. PENULIS PUBLIK: "Dewan Redaksi RancangLoka".
2. LANGKAH 1 (ANSWER FIRST): Paragraf pertama WAJIB langsung menjawab pertanyaan inti tentang apa itu desain Japandi dan bagaimana perpaduannya bekerja. Pembaca harus paham inti topik dalam 10 detik pertama. JANGAN membuka dengan basa-basi ("Memilih X sering terasa rumit...") atau drama fiktif.
3. BAHASA ALAMI & RAMAH (JAKARTA EDITORIAL): Gunakan bahasa Indonesia sehari-hari yang alami, luwes, mengalir lancar, dan bersahabat seperti konsultan interior berpengalaman yang sedang mengobrol santai dengan pemilik rumah.
4. DIKSI BAKU-SANTUN: Gunakan "tidak", "sudah", "ingin", "seperti". HINDARI "nggak", "udah", "pengen", "kayak".
5. BERCERITA DENGAN RUANG NYATA: Ajak pembaca masuk ke ruang keluarga, kamar tidur, sudut baca. Sebut benda nyata (sofa berkaki ramping, meja kopi rendah, karpet jute, kap lampu kertas washi).
6. BOBOT INTELEKTUAL & KEDALAMAN: Jelaskan alasan logis (mengapa furnitur rendah membuat plafon terkesan tinggi, bagaimana rumus 60-30-10 diterapkan praktis, kompromi perawatan kayu alami tanpa vernis tebal vs laminasi).
7. PANJANG ARTIKEL LENGKAP: Hasilkan artikel utuh dan komprehensif dengan target panjang 1.200 hingga 1.500 kata. JANGAN memendekkan artikel menjadi sekadar ringkasan singkat!
`;

  const messages = [
    {
      role: 'system',
      content: compiledPrompt.systemPrompt + '\n\n' + editorialObjectivesAddendum
    },
    {
      role: 'user',
      content: compiledPrompt.userPrompt + '\n\n' + editorialObjectivesAddendum
    }
  ];

  console.log('[Phase 3] Generating Japandi Article with Gemini 3.8 Flash...');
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
    messages
  });

  const latencyMs = Date.now() - startTime;
  console.log(`  -> Response received in ${latencyMs} ms`);

  if (!response.success || !response.content) {
    throw new Error(`Generation failed: [${response.errorCategory}] ${response.error}`);
  }

  let rawGeneratedContent = response.content.trim();
  let cleanMarkdown = rawGeneratedContent;

  // Check if wrapped in JSON envelope
  try {
    const jsonMatch = rawGeneratedContent.match(/\{[\s\S]*"article_markdown"[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.article_markdown) {
        cleanMarkdown = parsed.article_markdown;
        console.log('  -> Extracted article_markdown from JSON Envelope');
      }
    }
  } catch (err) {
    // If not json, strip possible markdown fences
    if (cleanMarkdown.startsWith('```markdown')) {
      cleanMarkdown = cleanMarkdown.replace(/^```markdown\s*/, '').replace(/\s*```$/, '');
    } else if (cleanMarkdown.startsWith('```')) {
      cleanMarkdown = cleanMarkdown.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
  }

  // Double check if any outer code block remains
  if (cleanMarkdown.startsWith('```markdown')) {
    cleanMarkdown = cleanMarkdown.replace(/^```markdown\s*/, '').replace(/\s*```$/, '');
  } else if (cleanMarkdown.startsWith('```')) {
    cleanMarkdown = cleanMarkdown.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  cleanMarkdown = cleanMarkdown.trim();

  const rawWordCount = countWords(cleanMarkdown);
  console.log(`  -> Raw Word Count: ${rawWordCount} words`);

  // [Phase 4] Save RAW Output directly without altering
  const trialsDir = path.resolve('scripts/content-bootstrap/trials');
  if (!fs.existsSync(trialsDir)) {
    fs.mkdirSync(trialsDir, { recursive: true });
  }

  const rawFilePath = path.join(trialsDir, 'gemini-3-8-flash-raw-joko.md');
  fs.writeFileSync(rawFilePath, cleanMarkdown, 'utf8');
  console.log(`[Phase 4A] Preserved RAW Gemini Draft to: ${rawFilePath}`);

  // Save Trial Meta
  const metaFilePath = path.join(trialsDir, 'gemini-3-8-flash-trial-meta.json');
  const trialMeta = {
    model: 'gemini/gemini-3.8-flash',
    provider: 'sumopod',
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

  // [Phase 4B] Execute Nadia Reader Voice Edit on a COPY
  console.log('\n[Phase 4B] Running Nadia Reader Voice Edit on a COPY of Gemini draft...');
  const nadiaResult = await executeNadiaReaderVoiceEdit({
    draftMarkdown: cleanMarkdown,
    topic,
    intent: 'explainer',
    taskId: 'trial_gemini_3_8_flash_ab'
  });

  const nadiaFilePath = path.join(trialsDir, 'gemini-3-8-flash-nadia-edited.md');
  fs.writeFileSync(nadiaFilePath, nadiaResult.refinedMarkdown, 'utf8');
  const nadiaWordCount = countWords(nadiaResult.refinedMarkdown);
  console.log(`  -> Preserved Nadia Edited Draft to: ${nadiaFilePath}`);
  console.log(`  -> Nadia Word Count: ${nadiaWordCount} words`);
  console.log(`  -> Nadia Changes Count: ${nadiaResult.changesApplied.length}`);

  // [Phase 5] Run Rina Deterministic QA on both drafts for metrics
  console.log('\n[Phase 5] Evaluating with Rina QA Telemetry...');
  const rinaRawQa = evaluateHumanWritingQuality(cleanMarkdown, {
    evidencePack,
    isGlobalScope: true
  });
  console.log(`  -> Raw Gemini Draft QA: Score ${rinaRawQa.score}/100, Decision: ${rinaRawQa.decision}`);
  if (rinaRawQa.issues.length > 0) {
    console.log(`     Issues: ${rinaRawQa.issues.join(', ')}`);
  }

  const rinaNadiaQa = evaluateHumanWritingQuality(nadiaResult.refinedMarkdown, {
    evidencePack,
    isGlobalScope: true
  });
  console.log(`  -> Nadia Edited Draft QA: Score ${rinaNadiaQa.score}/100, Decision: ${rinaNadiaQa.decision}`);
  if (rinaNadiaQa.issues.length > 0) {
    console.log(`     Issues: ${rinaNadiaQa.issues.join(', ')}`);
  }

  // Load Baseline Data for Comparison
  const baselineBackupPath = path.resolve('scripts/content-bootstrap/backups/article-9992-backup-before-v3-calibration.json');
  let baselineWordCount = 0;
  let baselineOpening = '';
  if (fs.existsSync(baselineBackupPath)) {
    const baselineObj = JSON.parse(fs.readFileSync(baselineBackupPath, 'utf8'));
    baselineWordCount = countWords(baselineObj.content_md);
    const paragraphs = baselineObj.content_md.split('\n\n').filter(p => !p.startsWith('#') && p.trim().length > 0);
    baselineOpening = paragraphs.slice(0, 2).join('\n\n');
  }

  console.log('\n================================================================');
  console.log('📊 A/B TRIAL SUMMARY');
  console.log('================================================================');
  console.log(`1. Previous Model (Baseline): gpt-5.6-luna`);
  console.log(`   - Word Count: ${baselineWordCount} words`);
  console.log(`   - QA Score: 100/100 (Pass)`);
  console.log(`   - Character: Melodramatic dilemma opening, academic translationese`);
  console.log(`2. Gemini 3.8 Flash (RAW):`);
  console.log(`   - Word Count: ${rawWordCount} words`);
  console.log(`   - QA Score: ${rinaRawQa.score}/100 (${rinaRawQa.decision})`);
  console.log(`   - Latency: ${latencyMs} ms`);
  console.log(`3. Gemini 3.8 Flash (Nadia Edited):`);
  console.log(`   - Word Count: ${nadiaWordCount} words`);
  console.log(`   - QA Score: ${rinaNadiaQa.score}/100 (${rinaNadiaQa.decision})`);
  console.log(`================================================================\n`);
}

run().catch(err => {
  console.error('Fatal error during trial:', err);
  process.exit(1);
});
