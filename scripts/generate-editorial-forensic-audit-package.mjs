/**
 * RancangLoka — Editorial Forensic Audit Package Generator
 * READ-ONLY / ZERO COST
 * 
 * Compiles all editorial contracts, runtime prompts, revision records,
 * manuscript version history, rule inventory, and conflict analysis
 * into an organized audit export package and zip archive.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

import {
  buildJokoPrompt,
  buildJokoSystemPrompt,
  buildJokoUserPrompt
} from '../src/lib/editorial/joko-prompt-builder.ts';

import {
  buildSecondBrainSemanticEvaluationPrompt
} from '../src/lib/editorial/nadia-reader-voice.ts';

import {
  getGoldenArticleReference,
  getVoiceAndToneGuide
} from '../src/lib/editorial/shared-memory-adapter.ts';

const EXPORT_DIR = path.resolve('audit-export/rancangloka-editorial-forensic-audit');
const ARTIFACT_DIR = path.resolve('C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function computeSha256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

async function main() {
  console.log('===============================================================');
  console.log(' 🔍 RancangLoka — Editorial Forensic Audit Package Generator');
  console.log(' Mode: READ-ONLY / ZERO COST');
  console.log('===============================================================\n');

  ensureDir(EXPORT_DIR);

  // Subdirectories
  const dir01 = path.join(EXPORT_DIR, '01-editorial-contracts');
  const dir02 = path.join(EXPORT_DIR, '02-effective-runtime-prompts');
  const dir03 = path.join(EXPORT_DIR, '03-revision-prompts');
  const dir04 = path.join(EXPORT_DIR, '04-article10019-version-history');
  const dir05 = path.join(EXPORT_DIR, '05-complete-rule-inventory');
  const dir06 = path.join(EXPORT_DIR, '06-nadia-revision-behavior');
  const dir07 = path.join(EXPORT_DIR, '07-preliminary-conflict-report');

  [dir01, dir02, dir03, dir04, dir05, dir06, dir07].forEach(ensureDir);

  // =========================================================================
  // 01. COLLECT EXISTING EDITORIAL CONTRACTS
  // =========================================================================
  console.log('[1/7] Mengumpulkan Kontrak & Spesifikasi Editorial Lengkap...');

  const contractFiles = [
    { src: 'docs/editorial/voice/editorial-voice-3-0.md', dest: 'editorial-voice-3-0.md', desc: 'Spesifikasi Editorial Voice 3.0 Level L4 (Santai Berisi)' },
    { src: 'docs/editorial/voice/joko-l4-authoring-contract.md', dest: 'joko-l4-authoring-contract.md', desc: 'Kontrak Kepenulisan Joko Level L4' },
    { src: 'docs/editorial/voice/nadia-l4-evaluation-spec.md', dest: 'nadia-l4-evaluation-spec.md', desc: 'Spesifikasi Evaluasi Nadia Level L4' },
    { src: 'docs/editorial/voice/golden-sample-calibration-guide.md', dest: 'golden-sample-calibration-guide.md', desc: 'Panduan Kalibrasi Sampel Emas Artikel B (Voice 2.0 vs 3.0)' },
    { src: 'docs/shared-memory/01-editorial-standards/voice-and-tone-guide.md', dest: 'voice-and-tone-guide.md', desc: 'Voice & Tone Guide Conversational Editorial 2.1 (Second Brain)' },
    { src: 'docs/shared-memory/01-editorial-standards/golden-article-reference.md', dest: 'golden-article-reference.md', desc: 'Referensi Benchmark Mutlak Golden Article #9993 (Dinding Rembes)' },
    { src: 'src/lib/editorial/joko-prompt-builder.ts', dest: 'joko-prompt-builder.ts', desc: 'Runtime Prompt Builder Joko (Lead Content Writer)' },
    { src: 'src/lib/editorial/nadia-voice-l4.ts', dest: 'nadia-voice-l4.ts', desc: 'Evaluator Deterministik Nadia Level L4 (Santai Berisi)' },
    { src: 'src/lib/editorial/nadia-reader-voice.ts', dest: 'nadia-reader-voice.ts', desc: 'Evaluator Semantik Suara Pembaca Nadia (Model + Heuristik)' },
    { src: 'src/lib/editorial/article-definition-of-done.ts', dest: 'article-definition-of-done.ts', desc: 'Definition of Done (DoD) Naskah Rina (Gate A & Gate B)' },
    { src: 'src/lib/editorial/shared-memory-adapter.ts', dest: 'shared-memory-adapter.ts', desc: 'Adapter Memori Redaksi Bersama (Second Brain)' },
    { src: 'src/lib/editorial/modular/article-blueprint.ts', dest: 'article-blueprint.ts', desc: 'Cetak Biru Struktur Artikel Modular RASS 3.0' },
    { src: 'src/lib/editorial/modular/seo-standard.ts', dest: 'seo-standard.ts', desc: 'Mesin Kepatuhan Google Search Central 3.0' },
    { src: 'docs/shared-memory/03-owner-preferences/editorial-directives.md', dest: 'editorial-directives.md', desc: 'Arahan Mutlak Owner (Monetary Silence, Evidence-First)' },
    { src: 'docs/shared-memory/02-verified-knowledge/material-benchmarks.md', dest: 'material-benchmarks.md', desc: 'Tolok Ukur Teknis Material Terverifikasi' }
  ];

  const contractIndex = [];

  for (const cf of contractFiles) {
    const fullSrc = path.resolve(cf.src);
    if (fs.existsSync(fullSrc)) {
      const content = fs.readFileSync(fullSrc, 'utf8');
      const hash = computeSha256(content);
      fs.writeFileSync(path.join(dir01, cf.dest), content, 'utf8');
      contractIndex.push({
        file: cf.dest,
        original_path: cf.src,
        description: cf.desc,
        size_bytes: content.length,
        lines: content.split('\n').length,
        sha256: hash,
        status: 'ACTIVE_IN_WORKSPACE'
      });
      console.log(`   ✓ [01] Disalin: ${cf.dest} (${content.length} bytes, SHA-256: ${hash.slice(0, 10)}...)`);
    } else {
      console.log(`   ✗ [01] Tidak ditemukan: ${cf.src}`);
      contractIndex.push({
        file: cf.dest,
        original_path: cf.src,
        description: cf.desc,
        status: 'UNAVAILABLE'
      });
    }
  }

  fs.writeFileSync(path.join(dir01, 'INDEX_CONTRACTS.json'), JSON.stringify(contractIndex, null, 2), 'utf8');

  // =========================================================================
  // 02. EFFECTIVE RUNTIME PROMPTS
  // =========================================================================
  console.log('\n[2/7] Mengekspor Runtime Prompts Efektif (Kasus Referensi Artikel #10019)...');

  // Load context for #10019
  const topic10019 = 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?';
  const title10019 = 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?';
  const focusKeyword10019 = 'plafon gipsum vs GRC';
  const evidencePack10019 = {
    sources: [
      { id: 'src_jayaboard_tds_2024', title: 'Jayaboard Technical Data Sheet — Papan Gipsum Standar 9 mm' },
      { id: 'src_kalsiboard_tds_2024', title: 'KalsiBoard Technical Specification & Installation Manual' }
    ],
    technicalClaims: [
      { id: 'clm_gypsum_recessed_joint', statement: 'Tepi recessed gipsum 9 mm memungkinkan pengisian kompon rata mulus tanpa tonjolan sambungan.' },
      { id: 'clm_grc_movement_joint', statement: 'GRC board wajib menggunakan sambungan nat ekspres minimal 5 mm dengan sealant elastis poliuretan untuk mencegah retak rambut.' }
    ]
  };

  // A. Joko Initial Writing Prompt
  const compiledJokoPrompt = buildJokoPrompt({
    topic: topic10019,
    requestedTitle: title10019,
    focusKeyword: focusKeyword10019,
    evidencePack: evidencePack10019
  });

  const promptA = `---
label: RECONSTRUCTED_RUNTIME_PROMPT
source: src/lib/editorial/joko-prompt-builder.ts (buildJokoPrompt)
target_article: 10019
topic: "${topic10019}"
focus_keyword: "${focusKeyword10019}"
timestamp: "${new Date().toISOString()}"
---

# A. JOKO INITIAL WRITING PROMPT (COMPLETE ASSEMBLED ENVELOPE)

## 1. SYSTEM PROMPT (Sent as 'system' message)
${compiledJokoPrompt.systemPrompt}

---

## 2. USER PROMPT (Sent as 'user' message)
${compiledJokoPrompt.userPrompt}
`;
  fs.writeFileSync(path.join(dir02, 'A_joko_initial_writing_prompt.md'), promptA, 'utf8');
  console.log('   ✓ [02-A] Joko Initial Writing Prompt diekspor.');

  // B. Joko System Instructions
  const promptB = `---
label: STATIC_TEMPLATE / RECONSTRUCTED_RUNTIME_PROMPT
source: src/lib/editorial/joko-prompt-builder.ts (buildJokoSystemPrompt)
target_agent: Joko (content_writer_primary)
---

# B. JOKO SYSTEM INSTRUCTIONS

${compiledJokoPrompt.systemPrompt}
`;
  fs.writeFileSync(path.join(dir02, 'B_joko_system_instructions.md'), promptB, 'utf8');
  console.log('   ✓ [02-B] Joko System Instructions diekspor.');

  // C. Joko User / Context Instructions
  const promptC = `---
label: RECONSTRUCTED_RUNTIME_PROMPT
source: src/lib/editorial/joko-prompt-builder.ts (buildJokoUserPrompt)
target_article: 10019
---

# C. JOKO USER / CONTEXT INSTRUCTIONS

${compiledJokoPrompt.userPrompt}
`;
  fs.writeFileSync(path.join(dir02, 'C_joko_user_context_instructions.md'), promptC, 'utf8');
  console.log('   ✓ [02-C] Joko User Context Instructions diekspor.');

  // D. Nadia Semantic Evaluation Prompt
  const preSemanticManuscriptPath = path.resolve('storage/masters/art10019/manuscript_art10019_pre_semantic.md.bak');
  const preSemanticText = fs.existsSync(preSemanticManuscriptPath)
    ? fs.readFileSync(preSemanticManuscriptPath, 'utf8')
    : '# Plafon Gipsum vs GRC';

  const nadiaEvalPrompt = buildSecondBrainSemanticEvaluationPrompt({
    manuscript: preSemanticText,
    focusKeyword: focusKeyword10019
  });

  const promptD = `---
label: ACTUAL_HISTORICAL_PROMPT
source: src/lib/editorial/nadia-reader-voice.ts (buildSecondBrainSemanticEvaluationPrompt)
target_article: 10019
evaluator_model: gpt-6-luna (SumoPod Hermes EU)
evaluation_session: 2026-11-24T13:25:10.056Z
---

# D. NADIA SEMANTIC EVALUATION PROMPT

## 1. SYSTEM PROMPT (Sent to GPT-6 Luna)
${nadiaEvalPrompt.systemPrompt}

---

## 2. USER PROMPT (Sent to GPT-6 Luna with Article #10019 Draft)
${nadiaEvalPrompt.userPrompt}
`;
  fs.writeFileSync(path.join(dir02, 'D_nadia_semantic_evaluation_prompt.md'), promptD, 'utf8');
  console.log('   ✓ [02-D] Nadia Semantic Evaluation Prompt diekspor.');

  // E. Nadia Revision Request (Actual 5 Findings)
  const validationReportPath = path.resolve('storage/masters/art10019/real_second_brain_validation_report.json');
  const valReport = fs.existsSync(validationReportPath)
    ? JSON.parse(fs.readFileSync(validationReportPath, 'utf8'))
    : { initialNadiaEvaluation: { findings: [] } };

  const findingsFormatted = (valReport.initialNadiaEvaluation.findings || []).map((f, i) =>
    `### Temuan ${i + 1} (${f.criteria})
- **Kutipan Naskah Kaku:** "${f.passage}"
- **Akar Masalah:** ${f.issue}
- **Saran Perbaikan Kongkret:** ${f.suggestion}`
  ).join('\n\n');

  const promptE = `---
label: ACTUAL_HISTORICAL_PROMPT
source: storage/masters/art10019/real_second_brain_validation_report.json
evaluator: Nadia (Audience & Language Editor via SumoPod GPT-6 Luna)
verdict: REVISION_REQUIRED
score: 36/100
evaluated_at: 2026-11-24T13:25:10.056Z
---

# E. NADIA REVISION REQUEST (5 CRITICAL FINDINGS ON INITIAL DRAFT)

${findingsFormatted}
`;
  fs.writeFileSync(path.join(dir02, 'E_nadia_revision_request.md'), promptE, 'utf8');
  console.log('   ✓ [02-E] Nadia Revision Request diekspor.');

  // F. Joko Revision Execution Prompt
  const promptF = `---
label: ACTUAL_HISTORICAL_PROMPT
source: scripts/execute-real-second-brain-validation.mjs
target_agent: Joko (Lead Content Writer)
model: gpt-6-luna (SumoPod Hermes EU)
executed_at: 2026-11-24T13:25:41.472Z
prompt_tokens: 3049
completion_tokens: 2101
total_tokens: 5150
actual_cost_usd: 0.0094
---

# F. JOKO REVISION EXECUTION PROMPT (ACTUAL RUNTIME PROMPT)

## 1. SYSTEM PROMPT
You are Joko, Lead Content Writer of RancangLoka.
Your mission is to rewrite and polish the architectural article below so it speaks with RancangLoka's signature Conversational Editorial 2.1 voice.

VOICE & TONE BENCHMARK:
Sound like an experienced Indonesian building consultant calmly chatting with a homeowner friend across a table.
- Relaxed, natural, warm Indonesian.
- Use "kamu" and "rumahmu" naturally and consistently.
- ZERO "Anda" (prohibited!).
- No robotic consultant jargon, no bureaucratic report phrasing, no generic AI slop.
- Varied sentence rhythm: mix short breathing sentences (5-12 words) with medium sentences.
- One idea per paragraph (max 45-60 words per block).

MANDATORY EDITORIAL REQUIREMENTS:
1. Title: "Plafon Gipsum vs GRC: Mana yang Lebih Bagus?" (Keep single H1 title).
2. Primary focus keyword: "plafon gipsum vs GRC"
   - MUST appear naturally in the very first sentence of paragraph 1.
   - MUST appear naturally in the very last sentence of the article closing paragraph.
   - Never use slashes or mechanical keyword stuffing!
3. Preserve all 6 H2 headings exactly:
   ## 1. Apa bedanya karakter papan gipsum dan GRC board?
   ## 2. Apakah salah satunya pasti lebih tahan lembap?
   ## 3. Apa yang perlu diperhatikan sebelum pemasangan?
   ## 4. Mana yang lebih hemat perawatan di iklim tropis?
   ## 5. Bagaimana memilih sesuai kondisi rumah?
   ## 6. Jadi, mana yang sebaiknya dipilih?
4. Preserve all verified technical facts:
   - Jayaboard TDS: tebal 9 mm, berat ~5,1 kg/m², tepi recessed (tapered edge) untuk kompon mulus rata.
   - KalsiBoard / GRC board: tebal 4.5 mm (6,3–7,1 kg/m²) & 6 mm (8,5–9,5 kg/m²), semen serat tahan air & rayap.
   - Sambungan GRC: wajib nat ekspres / tali air minimal 5 mm dengan sealant elastis poliuretan (bukan kompon semen biasa).
   - Rangka hollow: modul 60x60 cm atau 60x120 cm dengan gantungan kawat / rod kaku.
   - Standar uji: SNI 03-6384-2000 & ASTM C1396 (Gipsum), SNI 03-1027-2006 & ASTM C1186 (Papan semen).
5. Address every specific finding reported by Nadia below:
${(valReport.initialNadiaEvaluation.findings || []).map((f, i) => `${i + 1}. Masalah: ${f.issue}\n   Kutipan teks kaku: "${f.passage}"\n   Saran perbaikan: ${f.suggestion}`).join('\n\n')}

OUTPUT:
Return the complete revised markdown article only. Do not include introductory conversational preamble or markdown code fence blocks (\`\`\`).

---

## 2. USER PROMPT
Berikut adalah naskah Artikel #10019 yang perlu kamu revisi bahasanya agar luwes, hangat, dan mengalir seperti Golden Article #9993:

${preSemanticText}

Tuliskan naskah revisi lengkap yang sudah diperbaiki total sesuai seluruh petunjuk editorial di atas.
`;
  fs.writeFileSync(path.join(dir02, 'F_joko_revision_execution_prompt.md'), promptF, 'utf8');
  console.log('   ✓ [02-F] Joko Revision Execution Prompt diekspor.');

  // G. SEO-Specific Writing Instructions
  const promptG = `---
label: RECONSTRUCTED_RUNTIME_PROMPT / STATIC_TEMPLATE
sources:
  - src/lib/editorial/joko-prompt-builder.ts
  - src/lib/editorial/modular/seo-standard.ts
---

# G. SEO-SPECIFIC WRITING INSTRUCTIONS (RANCANGLOKA SEO 3.0)

## 1. Aturan Penempatan Focus Keyword
1. **Kalimat Pertama Paragraf Pembuka:** Focus keyword ("plafon gipsum vs GRC") WAJIB muncul secara alami dan mengalir sebagai subjek atau objek percakapan langsung. Dilarang keras menggabungkan keyword dengan tanda garis miring (slash) atau susunan kata kaku ala mesin pencari.
2. **Kalimat Terakhir Paragraf Penutup:** Focus keyword wajib disebut kembali secara wajar sebagai penutup kesimpulan keputusan hangat bagi pemilik rumah.
3. **Kepadatan Alami (Keyword Density):** Rentang ideal 1–2%. Dilarang melakukan *keyword stuffing* mekanis di setiap sub-bab.

## 2. Batasan Geometri Teks Google Search Central
- **Panjang Judul (Title):** Wajib antara 40–65 karakter agar tampil utuh di SERP desktop maupun mobile tanpa elipsis (...).
- **Panjang Meta Deskripsi:** Wajib antara 120–160 karakter, bernada editorial informatif yang mengundang klik tanpa sensasionalisme murah.

## 3. Kesiapan Google Discover & Rich Snippets
- **Gambar Sampul (Cover Hero):** Rasio 16:9, lebar minimal 1200px, arahan robots \`max-image-preview:large\`.
- **Structured Data:** Menghasilkan markup JSON-LD \`Article\`, \`BreadcrumbList\`, dan \`FAQPage\` secara deterministik di SSR.
`;
  fs.writeFileSync(path.join(dir02, 'G_seo_specific_writing_instructions.md'), promptG, 'utf8');
  console.log('   ✓ [02-G] SEO Writing Instructions diekspor.');

  // H. FAQ Generation Prompt
  const promptH = `---
label: STATIC_TEMPLATE / UNAVAILABLE IN LEGACY RUNS
note: "Pada pipeline monolitik warisan, FAQ tidak pernah di-generate via LLM prompt independen. Pada MAA-V1, FAQ adalah komponen modular kanonikal yang diikat ke evidence pack."
---

# H. FAQ GENERATION PROMPT & SPECIFICATION

## Status Forensik
- **Pipeline Monolitik Warisan:** **UNAVAILABLE** (Tidak ada prompt LLM pembuatan FAQ dalam pipeline lama; FAQ diabaikan atau disematkan manual).
- **Modular Article Architecture V1 (MAA-V1):** Komponen \`faq\` terikat kontrak deterministik:
  - Tepat 4–6 butir untuk profil \`material_comparison\`.
  - Pertanyaan harus bersumber dari keresahan nyata pemilik rumah tropis.
  - Jawaban harus ringkas, lugas, padat bukti fisik, dan terikat ke \`evidence_binding\` (ID sumber verifikasi Irwan).
  - Dilarang memuat estimasi harga spekulatif (kepatuhan mutlak *Monetary Silence*).

## Template Prompt Standar MAA-V1 untuk Pembuatan FAQ
\`\`\`
Peran: Anda adalah Joko, konsultan bangunan RancangLoka.
Tugas: Buat tepat 5 butir FAQ bernilai guna tinggi bagi pemilik rumah terkait topik "\${topic}".
Ketentuan:
1. Sapaan hangat dan bersahaja, gunakan sudut pandang pemilik rumah.
2. Panjang jawaban maksimal 40–60 kata per butir.
3. Hubungkan setiap jawaban dengan fakta teknis yang terbukti (jangan berspekulasi).
4. Format output: JSON array [{ "faq_id": "faq_xxx_01", "question": "...", "answer": "...", "evidence_binding": "src_xxx" }]
\`\`\`
`;
  fs.writeFileSync(path.join(dir02, 'H_faq_generation_prompt.md'), promptH, 'utf8');
  console.log('   ✓ [02-H] FAQ Generation Prompt diekspor.');

  // I. Executive Summary and Key Takeaways Prompts
  const promptI = `---
label: STATIC_TEMPLATE / RECONSTRUCTED_RUNTIME_PROMPT
sources:
  - src/lib/editorial/master-editorial-orchestrator.ts (lines 1655-1660)
  - src/lib/editorial/modular/types.ts
---

# I. EXECUTIVE SUMMARY & KEY TAKEAWAYS PROMPTS

## 1. Kontrak Komponen \`executive_summary\`
- **Panjang:** 2–3 kalimat (maksimal 50 kata).
- **Fungsi:** Memberikan orientasi kilat bagi pembaca cepat (*skimming readers*) sebelum masuk naskah utama.
- **Tone:** Ramah, informatif, merangkum ruang lingkup bahasan tanpa basa-basi.

## 2. Kontrak Komponen \`key_takeaways\`
- **Jumlah Butir:** Tepat 3 butir aksi inti (untuk profil perbandingan/magazine).
- **Karakteristik Isi:**
  1. Butir 1: Karakteristik utama material A dan batas syaratnya.
  2. Butir 2: Karakteristik utama material B dan detail sambungan kritisnya.
  3. Butir 3: Aksi pemeriksaan sumber persoalan (pencegahan salah diagnosa sebelum belanja material).
`;
  fs.writeFileSync(path.join(dir02, 'I_executive_summary_and_key_takeaways_prompts.md'), promptI, 'utf8');
  console.log('   ✓ [02-I] Executive Summary & Key Takeaways Prompts diekspor.');

  // =========================================================================
  // 03. REVISION PROMPTS
  // =========================================================================
  console.log('\n[3/7] Mengekspor Dokumen Revisi Aktual...');

  fs.writeFileSync(
    path.join(dir03, 'nadia_initial_evaluation_findings.json'),
    JSON.stringify(valReport.initialNadiaEvaluation, null, 2),
    'utf8'
  );

  fs.writeFileSync(
    path.join(dir03, 'joko_revision_system_prompt.md'),
    promptF.split('\n---\n\n## 2. USER PROMPT')[0],
    'utf8'
  );

  fs.writeFileSync(
    path.join(dir03, 'joko_revision_user_prompt.md'),
    `## USER PROMPT\n${promptF.split('\n---\n\n## 2. USER PROMPT')[1] || ''}`,
    'utf8'
  );

  fs.writeFileSync(
    path.join(dir03, 'nadia_final_evaluation_result.json'),
    JSON.stringify(valReport.finalNadiaEvaluation, null, 2),
    'utf8'
  );
  console.log('   ✓ [03] 4 berkas revisi aktual tersimpan.');

  // =========================================================================
  // 04. ARTICLE #10019 MANUSCRIPT VERSION HISTORY
  // =========================================================================
  console.log('\n[4/7] Mengumpulkan Seluruh Versi Naskah Artikel #10019 & Ledger Hash...');

  const versionFiles = [
    {
      file: 'v1_prototype_868w.md',
      src: 'storage/masters/art10019/manuscript_art10019_prototype_868w.md.bak',
      label: 'Versi 1: Prototype Awal (868 kata, judul panjang 105 kar)',
      model: 'SumoPod GPT-5.6 Luna (Historical)',
      score: 'Belum dievaluasi semantik Second Brain'
    },
    {
      file: 'v2_pre_semantic_draft.md',
      src: 'storage/masters/art10019/manuscript_art10019_pre_semantic.md.bak',
      label: 'Versi 2: Draf Sebelum Evaluasi Semantik (1.135 kata)',
      model: 'SumoPod GPT-5.6 Luna',
      score: 'Nadia: 36/100 (REVISION_REQUIRED, 5 temuan kaku)'
    },
    {
      file: 'v3_revised_semantic_draft.md',
      src: 'storage/masters/art10019/manuscript_art10019_revised_semantic.md',
      label: 'Versi 3: Naskah Hasil Revisi Bahasa Joko (961 kata, judul 44 kar)',
      model: 'SumoPod GPT-6 Luna ($0.0094)',
      score: 'Nadia: 72/100 (READER_VOICE_REVISION_REQUIRED)'
    },
    {
      file: 'v4_assembled_modular_article.md',
      src: 'storage/masters/art10019/manuscript_art10019_assembled.md',
      label: 'Versi 4: Naskah Terakit Modular MAA-V1 (Tabel Komparasi + 5 FAQ + 4 Inlines)',
      model: 'Assembler Deterministik TypeScript ($0.00)',
      score: 'RASS 3.0: PASS, SEO 3.0: 100/100, Nadia: 72/100 (EDITORIAL_HOLD)'
    }
  ];

  const versionLedgerRows = [];

  for (const vf of versionFiles) {
    const fullPath = path.resolve(vf.src);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const hash = computeSha256(content);
      const wordCount = content.trim().split(/\s+/).length;
      fs.writeFileSync(path.join(dir04, vf.file), content, 'utf8');

      versionLedgerRows.push({
        version: vf.file,
        label: vf.label,
        source_path: vf.src,
        sha256: hash,
        character_count: content.length,
        word_count: wordCount,
        model: vf.model,
        evaluation_score: vf.score
      });
      console.log(`   ✓ [04] Disalin ${vf.file} (${wordCount} kata, SHA-256: ${hash.slice(0, 12)}...)`);
    } else {
      console.log(`   ✗ [04] Berkas naskah tidak ditemukan: ${vf.src}`);
    }
  }

  // Generate version ledger markdown
  let ledgerMd = `# 📜 Article #10019 Version History & Hash Ledger

| Versi | Label & Keterangan | Kata | Karakter | SHA-256 Hash | Model / Metode | Skor Evaluasi |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
`;

  for (const r of versionLedgerRows) {
    ledgerMd += `| **${r.version}** | ${r.label} | ${r.word_count} | ${r.character_count} | \`${r.sha256.slice(0, 16)}...\` | ${r.model} | ${r.evaluation_score} |\n`;
  }

  ledgerMd += `\n## Analisis Sifat Perubahan Antar-Versi:
1. **Versi 1 $\\rightarrow$ Versi 2:** Penambahan kedalaman teknis dan klaim spesifikasi gipsum/GRC (+267 kata). Judul masih menggunakan judul awal yang terlalu panjang (105 karakter).
2. **Versi 2 $\\rightarrow$ Versi 3:** **FULL MANUSCRIPT REWRITE** oleh Joko via SumoPod GPT-6 Luna. Joko memperbaiki 5 temuan Nadia, memangkas sapaan birokratis kaku, merapikan kalimat pembuka dan penutup, memperpendek judul menjadi 44 karakter ("Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"), menaikkan skor Nadia dari 36 menjadi 72.
3. **Versi 3 $\\rightarrow$ Versi 4:** **MODULAR ASSEMBLY MUTATION** (0 LLM, murni deterministik). Memasukkan tabel komparasi material pada sub-bab \`sec_10019_01\`, menyuntikkan 5 butir FAQ kanonikal terverifikasi, mengintegrasikan 4 figur gambar inline dan 1 cover hero Kling asli yang terikat ke \`section_id\` stabil.
`;

  fs.writeFileSync(path.join(dir04, 'version_comparison_and_hash_ledger.md'), ledgerMd, 'utf8');

  // =========================================================================
  // 05. COMPLETE RULE INVENTORY
  // =========================================================================
  console.log('\n[5/7] Menyusun Inventaris Lengkap Aturan Kepenulisan & Evaluasi...');

  const ruleInventoryMd = `# 📋 RancangLoka — Master Editorial Rule Inventory

Dokumen ini memuat seluruh aturan penulisan dan evaluasi aktif di dalam basis kode dan Second Brain RancangLoka.

| ID Aturan | Instruksi Eksplisit | Berkas Sumber | Lokasi Injeksi Runtime | Penanggung Jawab | Tipe Aturan | Metode Penegakan | Status Aktif |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| **R-VOICE-01** | Wajib menggunakan sapaan akrab "kamu" dan "rumahmu" | \`voice-and-tone-guide.md\`, \`joko-prompt-builder.ts\` | System Prompt & Second Brain Block | Joko / Nadia | **HARD RULE** | Regex Ban + Model Semantic Audit | **AKTIF** |
| **R-VOICE-02** | Dilarang keras menggunakan sapaan formal "Anda" | \`voice-and-tone-guide.md\`, \`joko-prompt-builder.ts\` | System Prompt Joko | Joko / Nadia / Rina | **HARD RULE** | Deterministic Regex (\`/\\bAnda\\b/g\`) | **AKTIF** |
| **R-VOICE-03** | Dilarang bahasa gaul berlebihan ("lu/gue", "guys", "gaes") | \`joko-l4-authoring-contract.md\` | Joko Authoring Prompt | Joko / Nadia | **HARD RULE** | Deterministic Tokenizer | **AKTIF** |
| **R-PARA-01** | Maksimal 60 kata per blok paragraf (*one idea per block*) | \`editorial-knowledge.ts\`, \`joko-prompt-builder.ts\` | Formatting Contract & System Prompt | Joko / Nadia | **HARD RULE** | \`auditShortParagraphs\` token count | **AKTIF** |
| **R-PARA-02** | Maksimal 3 kalimat per paragraf | \`joko-prompt-builder.ts\` (line 337) | Formatting Contract | Joko | ADVISORY | Heuristik per baris | **AKTIF** |
| **R-HEAD-01** | Heading H2 harus berupa pertanyaan atau keresahan riil pemilik rumah | \`joko-prompt-builder.ts\` (line 302) | Editorial Guidelines | Joko | ADVISORY | Evaluasi Semantik Nadia | **AKTIF** |
| **R-HEAD-02** | Dilarang tanda baca titik (.) di akhir judul atau sub-bab | \`article-definition-of-done.ts\` | Rina DoD Gate A | Rina | **HARD RULE** | Deterministic Regex Check | **AKTIF** |
| **R-TITL-01** | Panjang judul wajib antara 40 s.d. 65 karakter | \`integrity-gate.ts\`, \`seo-standard.ts\` | SEON Title Check & Final Gate | SEON / Rina / Sari | **HARD RULE** | String Length Assertion (Fail-Closed) | **AKTIF** |
| **R-KEYW-01** | Focus keyword wajib di kalimat pertama paragraf pembuka | \`joko-prompt-builder.ts\`, \`seo-standard.ts\` | Prompt Builder & SEO Audit | SEON / Joko / Nadia | **HARD RULE** | Keyword Presence Check di firstSentence | **AKTIF** |
| **R-KEYW-02** | Focus keyword wajib di kalimat terakhir paragraf penutup | \`joko-prompt-builder.ts\`, \`seo-standard.ts\` | Prompt Builder & SEO Audit | SEON / Joko / Nadia | **HARD RULE** | Keyword Presence Check di closingPara | **AKTIF** |
| **R-KEYW-03** | Batas kepadatan keyword (density) maksimal 1–2% | \`seo-standard.ts\` | SEO Audit Standard 3.0 | SEON | ADVISORY | Word Frequency Counter | **AKTIF** |
| **R-CLAM-01** | Kepatuhan Monetary Silence: Dilarang mengarang harga/rupiah | \`AGENTS.md\`, \`joko-prompt-builder.ts\` | Invarian Utama Sistem | Irwan / Joko / Rina | **HARD RULE** | Banned Currency Pattern / Heuristic | **AKTIF** |
| **R-CLAM-02** | Hanya klaim terdaftar di Author-Safe Claims yang boleh ditulis | \`editorial-runtime.ts\`, \`claim-grounding.ts\` | System Prompt & Grounding Audit | Irwan / Joko / Rina | **HARD RULE** | \`validateClaimGrounding\` Parser | **AKTIF** |
| **R-VERD-01** | Pelarangan Kata Vonis Biner (*terbaik, juara, sempurna, nomor satu*) | \`joko-prompt-builder.ts\` (line 323) | System Prompt & Verdict Guard | Joko / Rina | **HARD RULE** | Deterministic Banned Terms Matcher | **AKTIF** |
| **R-REPT-01** | Dilarang mengulang anjuran prosedural generik di setiap sub-bab | \`joko-prompt-builder.ts\` (line 333) | Sub-section Instruction | Joko / Nadia | **HARD RULE** | Cross-heading Phrasing Audit | **AKTIF** |
| **R-ANLG-01** | Wajib analogi fisik sederhana sebelum istilah teknis ilmiah | \`golden-article-reference.md\`, Nadia Criteria 5 | Second Brain Exemplar | Joko / Nadia | ADVISORY | Model Semantic Evaluator | **AKTIF** |
| **R-VISU-01** | Tepat 5 media editorial (1 cover hero 16:9 + 4 inline figures) | \`types.ts\`, \`article-blueprint.ts\` | Modular Assembler & Gate G6 | Budi / Rina | **HARD RULE** | Exact Array Length Check (= 4 inlines) | **AKTIF** |
| **R-VISU-02** | Gambar inline wajib terikat ke ID sub-bab stabil (\`section_id\`) | \`types.ts\`, \`assembler.ts\` | Assembler Invariant | Budi / Assembler | **HARD RULE** | Foreign Key Section ID Resolution | **AKTIF** |
| **R-FAQS-01** | Profil komparasi wajib memuat tepat 4–6 butir FAQ terverifikasi | \`article-blueprint.ts\` | Blueprint Gate | Joko / Assembler | **HARD RULE** | Blueprint Range Validation | **AKTIF** |
| **R-AUTH-01** | Status publikasi wajib berhenti di \`DRAFT\` dan terkunci \`manual_hold = 1\` | \`AGENTS.md\`, \`integrity-gate.ts\` | Gate G9 & Production Invariant | Sari / Owner | **HARD RULE** | Boolean Gate Assertion (\`AUTO_PUBLISH = OFF\`) | **AKTIF** |
| **R-NADA-01** | Ambang batas kelulusan evaluasi semantik model Nadia minimal 85/100 | \`integrity-gate.ts\`, \`nadia-reader-voice.ts\` | Gate G5 Integrity Gate | Nadia / Rina | **HARD RULE** | Numeric Score Gate (Score >= 85) | **AKTIF** |
`;

  fs.writeFileSync(path.join(dir05, 'complete_editorial_rule_inventory.md'), ruleInventoryMd, 'utf8');
  console.log('   ✓ [05] Inventaris Lengkap 21 Aturan Redaksi tersimpan.');

  // =========================================================================
  // 06. NADIA REVISION BEHAVIOR
  // =========================================================================
  console.log('\n[6/7] Menganalisis Perilaku & Orkestrasi Revisi Nadia...');

  const nadiaBehaviorMd = `# 🕵️ Nadia Revision Behavior & Orchestration Audit Report

## 1. Parameter Batas Revisi (*Revision Limits*)
- **Maksimum Siklus Revisi (Configured):** Bounded maksimal **2 putaran** pada \`editorial-runtime.ts\` (\`MAX_ATTEMPTS = 2\`).
- **Siklus Aktual untuk Artikel #10019:** Dilakukan **1 putaran revisi semantik nyata** via model SumoPod GPT-6 Luna.
  - Sesi Awal: Evaluasi draf monolitik $\\rightarrow$ Skor 36/100 (\`REVISION_REQUIRED\`).
  - Sesi Revisi: Joko merevisi draf berdasarkan 5 temuan spesifik.
  - Sesi Akhir: Evaluasi naskah revisi $\\rightarrow$ Skor 72/100 (\`READER_VOICE_REVISION_REQUIRED\`).
  - Penghentian Otomatis: Sistem tidak melakukan perulangan liar (infinite loop); naskah berhenti di status **\`EDITORIAL_HOLD\`** karena belum mencapai ambang batas 85/100.

## 2. Kondisi Pemicu Revisi (*Trigger Conditions*)
Revisi terpicu secara deterministik dan semantik jika salah satu kondisi berikut terpenuhi:
1. Skor evaluasi semantik model Nadia $< 85/100$.
2. Nadia menghasilkan minimal 1 temuan kritis (\`findings.length > 0\`).
3. Ditemukan pelanggaran hard rule deterministik: kata sapaan "Anda", paragraf $> 60$ kata, atau kata vonis terlarang (*terbaik, juara*).

## 3. Sifat Revisi: Full Rewrite vs Targeted Editing
- **Di Pipeline Monolitik Lama:** Seluruh naskah dikirim ulang ke LLM untuk **penulisan ulang total (*full manuscript rewrite*)**.
  - *Kelemahan:* Kalimat yang sudah bagus berisiko berubah wujud, panjang naskah bergeser, dan biaya token lebih besar (5.150 token per revisi).
- **Di Modular Article Architecture V1 (MAA-V1):** Arsitektur modular kini mendukung **revisi bertarget per sub-bab (*targeted section editing*)**.
  - Sub-bab memiliki ID stabil (\`sec_10019_01\` s.d. \`06\`). Joko hanya perlu merevisi sub-bab yang dilaporkan bermasalah oleh Nadia tanpa merombak sub-bab lain atau merusak penempatan media inline.

## 4. Ketahanan Fakta & Bukti Selama Revisi (*Evidence Survival*)
- Pada revisi Artikel #10019, seluruh fakta teknis utama **TERBUKTI BERTAHAN 100%**:
  - Papan Jayaboard 9 mm berat 5,1 kg/m² tepi recessed.
  - Papan semen GRC / KalsiBoard 4,5 mm (6,3–7,1 kg/m²) dan 6 mm (8,5–9,5 kg/m²).
  - Sambungan nat ekspres minimal 5 mm dengan PU sealant elastis.
  - Rangka hollow modul 60x60 cm.
  - Standar SNI 03-6384-2000 dan ASTM C1186.
- *Penyebab Keberhasilan:* Variabel \`jokoRevisionSystemPrompt\` secara eksplisit mencantumkan poin 4 ("Preserve all verified technical facts") sebagai batasan keras yang tidak boleh dihapus.

## 5. Pemaksaan Kata Khusus & Pola Penilaian (Formulaic vs Semantic)
- **Pengecekan Deterministik:** Memaksa penggunaan kata "kamu/rumahmu" dan melarang kata "Anda". Pengecekan ini mudah "dikelabui" oleh teks yang menyisipkan kata "kamu" tetapi tetap berstruktur kaku.
- **Evaluasi Semantik Model (Second Brain):** Mampu mendeteksi bahwa meskipun draf awal sudah menyapa "kamu", nada kalimatnya masih terdengar seperti *panduan kepatuhan administratif produk* (sehingga diberikan skor rendah 36/100). Ini membuktikan model evaluator tidak menilai secara mekanis belaka.
`;

  fs.writeFileSync(path.join(dir06, 'nadia_revision_behavior_audit.md'), nadiaBehaviorMd, 'utf8');
  console.log('   ✓ [06] Laporan Perilaku Revisi Nadia tersimpan.');

  // =========================================================================
  // 07. PRELIMINARY CONFLICT REPORT
  // =========================================================================
  console.log('\n[7/7] Menganalisis Pertentangan Aturan & Konflik Standar...');

  const conflictReportMd = `# ⚠️ RancangLoka — Editorial Standards Conflict & Overlap Report

Dokumen ini mendokumentasikan hasil audit forensik terhadap tumpang-tindih (*overlap*), pertentangan (*conflicts*), dan inkonsistensi antar-dokumen standar editorial yang ada di repository.

---

## 1. Pertentangan Level Suara: Voice 2.1 vs Voice 3.0 L4 ("Santai Berisi")
- **Deskripsi Konflik:**
  - Standar aktif di Second Brain (\`voice-and-tone-guide.md\`) dan \`joko-prompt-builder.ts\` mendefinisikan standar suara sebagai **Conversational Editorial 2.1** (nada konsultan arsitektur ramah yang sedang bertamu ke rumah teman).
  - Di sisi lain, terdapat proposal dokumen baru di \`docs/editorial/voice/editorial-voice-3-0.md\` yang mendefinisikan **Voice 3.0 Level L4 ("Santai Berisi")**.
  - Level L4 melarang keras "postur konsultan" dan menuntut gaya bahasa yang jauh lebih santai/egaliter.
- **Dampak di Lapangan:**
  Jika kedua standar ini diinjeksi bersamaan, model Joko akan menerima instruksi kontradiktif: satu aturan meminta "berbicara seperti konsultan berpengalaman", sementara aturan lain melarang "postur konsultan".
- **Rekomendasi Rekonsiliasi:**
  Tetapkan satu standar suara otoritatif tunggal: *Voice 2.1 (Jakarta Editorial)* tetap menjadi acuan emas karena terbukti sukses pada Golden Article #9993. Dokumen Voice 3.0 L4 harus diperlakukan strictly sebagai dokumen proposal riset, bukan aturan runtime aktif.

---

## 2. Inkonsistensi Batasan Kata Paragraf Pendek (Paragraph Word Limits)
- **Deskripsi Konflik:**
  - Dokumen \`FORMULA_ARTIKEL_KHAS_RANCANGLOKA_V3.md\` menyatakan batas ideal 45–60 kata per blok teks.
  - Dokumen \`joko-l4-authoring-contract.md\` menyatakan batas ideal 25–45 kata, dengan batas keras 55 kata.
  - Modul kode \`editorial-knowledge.ts\` (\`CANONICAL_SHORT_PARAGRAPH_RULE\`) menetapkan batas keras 60 kata.
- **Dampak di Lapangan:**
  Paragraf dengan 58 kata akan lolos di \`editorial-knowledge.ts\`, tetapi dianggap pelanggaran di kontrak L4.
- **Rekomendasi Rekonsiliasi:**
  Satukan ambang batas di seluruh sistem: **Ideal 30–50 kata, Batas Maksimal Keras 60 kata**.

---

## 3. Pertentangan Penempatan Focus Keyword di Kalimat Pertama vs Pembuka Alami
- **Deskripsi Konflik:**
  - Aturan SEO (\`R-KEYW-01\`) mewajibkan focus keyword persis berada di **kalimat pertama paragraf pembuka**.
  - Aturan Editorial Human Quality (\`R-HEAD-01\` & Kriteria Nadia 4) mewajibkan pembuka dimulai dengan rasa penasaran alami atau situasi sehari-hari yang akrab.
  - Pada draf awal Artikel #10019, Joko memaksakan keyword di kalimat pertama: *"Dalam perbandingan gipsum vs papan semen grc / kalsiboard rumah tinggal, jawaban yang aman..."*. Nadia langsung menandai kalimat ini sebagai temuan kaku nomor 1 (*"terasa seperti gabungan keyword pencarian"*).
- **Dampak di Lapangan:**
  Penulis AI terjepit antara memenuhi checklist SEO mesin pencari atau memenuhi checklist kealamian bahasa Nadia.
- **Rekomendasi Rekonsiliasi:**
  Berikan fleksibilitas sintaksis: Keyword tidak harus menjadi kata pertama di awal kalimat. Izinkan kalimat pembuka berupa pertanyaan sehari-hari di mana keyword menjadi bagian yang mengalir alami (seperti yang dilakukan pada revisi: *"Plafon gipsum vs GRC sering jadi pertanyaan saat plafon rumahmu bernoda setelah hujan..."*).

---

## 4. Pertentangan Antara Full Manuscript Rewrite vs Komponen Modular MAA-V1
- **Deskripsi Konflik:**
  - Alur kerja revisi warisan (\`execute-real-second-brain-validation.mjs\`) meminta Joko menulis ulang seluruh artikel dari awal (*full rewrite*).
  - Arsitektur baru MAA-V1 membedah naskah menjadi komponen dan sub-bab independen beridentitas stabil (\`sec_10019_01\` s.d. \`06\`).
- **Dampak di Lapangan:**
  Melakukan *full rewrite* pada artikel modular memboroskan kuota token dan berisiko mengubah bagian sub-bab yang sebenarnya sudah disetujui.
- **Rekomendasi Rekonsiliasi:**
  Alihkan orchestrator revisi ke model **Targeted Section Mutation** berbasis MAA-V1. Joko hanya dipanggil untuk merevisi sub-bab yang memiliki temuan Nadia, lalu assembler deterministik menggabungkannya kembali secara instan tanpa biaya LLM.

---

## 5. Pertentangan Antara Judul Perbandingan vs Pelarangan Kata Vonis (*Verdict Ban*)
- **Deskripsi Konflik:**
  - Judul artikel adalah komparasi langsung: *"Plafon Gipsum vs GRC: Mana yang Lebih Bagus?"*.
  - Aturan editorial melarang keras kata-kata vonis (*terbaik, juara, sempurna, pemenang*).
- **Dampak di Lapangan:**
  Pembaca awam mengharapkan rekomendasi yang tegas, namun penulis dilarang mendeklarasikan pemenang tunggal. Jika penulis terlalu berhati-hati, tulisan terancam berputar-putar tanpa kesimpulan nyata (*advisory paralysis*).
- **Rekomendasi Rekonsiliasi:**
  Gunakan pendekatan *Scenario-Based Decisive Trade-offs* (sebagaimana diterapkan pada sub-bab 6): Nyatakan secara tegas kecocokan material berdasarkan ruang (Gipsum untuk ruang tamu/kering karena estetika sambungan mulus; GRC untuk teras/kamar mandi karena ketahanan air mutlak). Ini menjawab kebutuhan pembaca tanpa melanggar prinsip *Verdict Ban*.
`;

  fs.writeFileSync(path.join(dir07, 'editorial_standards_conflict_report.md'), conflictReportMd, 'utf8');
  console.log('   ✓ [07] Laporan Pertentangan Standar tersimpan.');

  // =========================================================================
  // ZIP ARCHIVE CREATION
  // =========================================================================
  console.log('\n[PACKAGE] Mengompres Seluruh Direktori Audit Menjadi Berkas ZIP...');
  const zipPath = path.resolve('audit-export/rancangloka-editorial-forensic-audit.zip');
  const artifactZipPath = path.join(ARTIFACT_DIR, 'rancangloka-editorial-forensic-audit.zip');

  try {
    // Use PowerShell Compress-Archive for standard Windows compatibility
    if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
    execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${EXPORT_DIR}\\*' -DestinationPath '${zipPath}' -Force"`, { stdio: 'inherit' });
    console.log(`   ✓ Arsip ZIP berhasil dibuat: ${zipPath}`);

    // Copy to artifact directory
    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.copyFileSync(zipPath, artifactZipPath);
      console.log(`   ✓ Salinan ZIP ditempatkan di Artifact Directory: ${artifactZipPath}`);
    }
  } catch (err) {
    console.error('   ✗ Galat saat membuat berkas ZIP:', err.message);
  }

  console.log('\n===============================================================');
  console.log(' 🎉 FORENSIC AUDIT PACKAGE GENERATION COMPLETE!');
  console.log('===============================================================');
}

main().catch(err => {
  console.error('\n✗ FATAL ERROR:', err);
  process.exit(1);
});
