import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoTargetedSectionPrompt } from '../src/lib/editorial/joko-prompt-builder.ts';
import { assembleModularArticle } from '../src/lib/editorial/modular/assembler.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadEnv() {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  return env;
}

const env = loadEnv();
const sumopodKey = env.SUMOPOD_API_KEY || process.env.SUMOPOD_API_KEY;
if (!sumopodKey) throw new Error('SUMOPOD_API_KEY is missing');

const provider = new EditorialLlmProvider({
  provider: 'sumopod',
  apiKey: sumopodKey,
  endpoint: 'https://ai.sumopod.com/v1/chat/completions',
  model: 'gpt-6-luna',
  timeoutMs: 60000
});

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_exec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

function runD1Query(sql) {
  const cmd = `npx wrangler d1 execute DB --env staging --remote --json --command="${sql.replace(/"/g, '\\"')}"`;
  const rawOut = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  return JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0]?.results || [];
}

async function main() {
  console.log('====================================================================');
  console.log('✍️ JOKO TARGETED CLOSING REVISIONS (ARTICLES #10031 & #10033)');
  console.log('   Invariants: Genuine Joko GPT-6 Luna Execution (DEC-09)');
  console.log('   Preference: Natural Heading, Exactly 2 Substantive Paragraphs,');
  console.log('               Canonical Focus Keyword in Final Narrative Sentence.');
  console.log('   Budget: Max $0.045 USD for targeted revisions.');
  console.log('====================================================================\n');

  let totalLlmCostUsd = 0;

  // -------------------------------------------------------------------------
  // ARTICLE #10031: Layering Pencahayaan Ruangan
  // -------------------------------------------------------------------------
  console.log('--- EXECUTING JOKO TARGETED REVISION: ARTICLE #10031 ---');
  const d1_10031 = runD1Query('SELECT content_md, content_html FROM articles WHERE id = 10031;')[0];
  const topic10031 = 'Layering Pencahayaan Ruangan: Memadukan Ambient, Task, dan Accent Lighting agar Rumah Tidak Datar';
  const kw10031 = 'layering pencahayaan ruang tamu';
  const heading10031 = 'Rumah yang Bernyawa di Waktu Malam';

  const prompt10031 = buildJokoTargetedSectionPrompt({
    context: {
      topic: topic10031,
      editorialVoiceLevel: 'L4',
      enableVoiceL4: true,
      intentProfile: { focus_keyword: kw10031 },
      evidencePack: { sources: [] }
    },
    revision: {
      sectionId: 'sec_conclusion',
      sectionHeading: heading10031,
      currentParagraphs: [
        'Dengan memadukan tiga lapisan cahaya yang tepat, layering pencahayaan ruang tamu akan mengubah rumah biasa menjadi tempat pulang yang paling menenangkan.'
      ],
      revisionReason: `Sesuai preferensi editorial Owner L4 Santai Berisi:
1. Tulis tepat 2 (dua) paragraf substantif:
   - Paragraf 1: Sintesis pentingnya memadukan ambient, task, dan accent lighting untuk mengatasi jebakan ruangan datar/mati akibat satu lampu plafon putih.
   - Paragraf 2: Rekomendasi langkah praktis bertahap bagi pemilik rumah (memulai dari sudut baca, lampu meja, dan saklar terpisah) agar suasana rumah lentur.
2. Tempatkan focus keyword "${kw10031}" secara mengalir di kalimat narasi paling akhir.`
    }
  });

  console.log('  🚀 Calling SumoPod GPT-6 Luna for Joko #10031 closing revision...');
  const res10031 = await provider.generate({
    messages: prompt10031.messages,
    model: 'gpt-6-luna',
    temperature: 0.3,
    maxTokens: 1200
  });

  if (!res10031.success || !res10031.content) {
    throw new Error(`JOKO_REVISION_FAILED for #10031: ${res10031.error}`);
  }

  const cost10031 = (res10031.usage?.totalTokens || 1200) * 0.000012;
  totalLlmCostUsd += cost10031;
  console.log(`  ✓ Joko #10031 revision completed! (Tokens: ${res10031.usage?.totalTokens}, ~$${cost10031.toFixed(4)})`);

  // Clean raw Joko output into paragraphs
  const paras10031 = res10031.content
    .replace(/^```markdown\s*/i, '').replace(/```\s*$/, '').trim()
    .replace(/^##\s+[^\n]+\n+/, '').trim()
    .split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  console.log(`  Paragraphs returned: ${paras10031.length}`);
  paras10031.forEach((p, idx) => console.log(`    [P${idx + 1} (${p.split(/\s+/).length}w)]: ${p}`));

  // Update Article #10031 in D1
  // Replace the closing section in content_md
  let md10031 = d1_10031.content_md;
  const closingRegex10031 = /##\s*Kesimpulan:[^\n]+[\s\S]*?(?=<!-- EDITORIAL_FAQ_START -->|$)/i;
  const newClosingSection10031 = `## ${heading10031}\n\n${paras10031.join('\n\n')}\n\n`;
  md10031 = md10031.replace(closingRegex10031, newClosingSection10031);
  const html10031 = await renderArticleMarkdownSafely(md10031);

  // Update in Staging D1
  const updateSql10031 = `UPDATE articles 
SET content_md = '${md10031.replace(/'/g, "''")}',
    content_html = '${html10031.replace(/'/g, "''")}',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 10031;`;
  runD1SqlFile('DB --env staging', updateSql10031);
  console.log(`  ✓ Updated Staging D1 for Article #10031!\n`);

  // -------------------------------------------------------------------------
  // ARTICLE #10033: Tips Memilih Sofa Ruang Keluarga
  // -------------------------------------------------------------------------
  console.log('--- EXECUTING JOKO TARGETED REVISION: ARTICLE #10033 ---');
  const d1_10033 = runD1Query('SELECT content_md, content_html FROM articles WHERE id = 10033;')[0];
  const topic10033 = 'Panduan Memilih Sofa Ruang Keluarga yang Tahan Bertahun-tahun: Rangka Kayu Solid vs Busa Densitas Tinggi';
  const kw10033 = 'tips memilih sofa ruang keluarga';
  const heading10033 = 'Investasi Kenyamanan Jangka Panjang untuk Keluarga';

  const prompt10033 = buildJokoTargetedSectionPrompt({
    context: {
      topic: topic10033,
      editorialVoiceLevel: 'L4',
      enableVoiceL4: true,
      intentProfile: { focus_keyword: kw10033 },
      evidencePack: { sources: [] }
    },
    revision: {
      sectionId: 'sec_conclusion',
      sectionHeading: heading10033,
      currentParagraphs: [
        'Memilih sofa ruang keluarga tahan lama bukan sekadar mengejar tren bentuk di ruang pamer, melainkan berinvestasi pada konstruksi rangka dan busa yang siap menemani hangatnya obrolan keluargamu bertahun-tahun ke depan.'
      ],
      revisionReason: `Sesuai preferensi editorial Owner L4 Santai Berisi:
1. Tulis tepat 2 (dua) paragraf substantif:
   - Paragraf 1: Sintesis esensial bahwa ketahanan sofa ditentukan oleh apa yang tersembunyi (rangka kayu solid oven, busa D30–D35 HR, dan pegas sinuous) bukan sekadar tampilan busa empuk di ruang pamer.
   - Paragraf 2: Panduan praktis saat berada di toko (jangan ragu menanyakan spesifikasi teknis dan melakukan uji fisik duduk mandiri) untuk membuat keputusan bijak.
2. Tempatkan focus keyword "${kw10033}" secara mengalir di kalimat narasi paling akhir.`
    }
  });

  console.log('  🚀 Calling SumoPod GPT-6 Luna for Joko #10033 closing revision...');
  const res10033 = await provider.generate({
    messages: prompt10033.messages,
    model: 'gpt-6-luna',
    temperature: 0.3,
    maxTokens: 1200
  });

  if (!res10033.success || !res10033.content) {
    throw new Error(`JOKO_REVISION_FAILED for #10033: ${res10033.error}`);
  }

  const cost10033 = (res10033.usage?.totalTokens || 1200) * 0.000012;
  totalLlmCostUsd += cost10033;
  console.log(`  ✓ Joko #10033 revision completed! (Tokens: ${res10033.usage?.totalTokens}, ~$${cost10033.toFixed(4)})`);

  const paras10033 = res10033.content
    .replace(/^```markdown\s*/i, '').replace(/```\s*$/, '').trim()
    .replace(/^##\s+[^\n]+\n+/, '').trim()
    .split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  console.log(`  Paragraphs returned: ${paras10033.length}`);
  paras10033.forEach((p, idx) => console.log(`    [P${idx + 1} (${p.split(/\s+/).length}w)]: ${p}`));

  let md10033 = d1_10033.content_md;
  const closingRegex10033 = /##\s*Kesimpulan:[^\n]+[\s\S]*?(?=<!-- EDITORIAL_FAQ_START -->|$)/i;
  const newClosingSection10033 = `## ${heading10033}\n\n${paras10033.join('\n\n')}\n\n`;
  md10033 = md10033.replace(closingRegex10033, newClosingSection10033);
  const html10033 = await renderArticleMarkdownSafely(md10033);

  const updateSql10033 = `UPDATE articles 
SET content_md = '${md10033.replace(/'/g, "''")}',
    content_html = '${html10033.replace(/'/g, "''")}',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 10033;`;
  runD1SqlFile('DB --env staging', updateSql10033);
  console.log(`  ✓ Updated Staging D1 for Article #10033!\n`);

  // -------------------------------------------------------------------------
  // ARTICLE #10032: Color Drenching (Preserve existing 2 paragraphs, update heading)
  // -------------------------------------------------------------------------
  console.log('--- RE-ASSEMBLING HEADING FOR ARTICLE #10032 (ZERO PROSE REVISION) ---');
  const d1_10032 = runD1Query('SELECT content_md, content_html FROM articles WHERE id = 10032;')[0];
  let md10032 = d1_10032.content_md;
  // Replace ## Kesimpulan & Rekomendasi with natural heading
  md10032 = md10032.replace(/##\s*Kesimpulan\s*&\s*Rekomendasi/i, '## Ruang Tamu Hangat yang Memeluk Penghuninya');
  const html10032 = await renderArticleMarkdownSafely(md10032);
  const updateSql10032 = `UPDATE articles 
SET content_md = '${md10032.replace(/'/g, "''")}',
    content_html = '${html10032.replace(/'/g, "''")}',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 10032;`;
  runD1SqlFile('DB --env staging', updateSql10032);
  console.log(`  ✓ Updated Staging D1 for Article #10032 with natural heading: "Ruang Tamu Hangat yang Memeluk Penghuninya"!\n`);

  console.log('====================================================================');
  console.log(`🎉 ALL CLOSING REVISIONS COMPLETE & RECORDED!`);
  console.log(`   Total Joko LLM Expenditure: ~$${totalLlmCostUsd.toFixed(4)} USD (Max Authorized: $0.045 USD)`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
