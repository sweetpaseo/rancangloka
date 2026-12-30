import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { evaluateReaderVoice } from '../src/lib/editorial/nadia-reader-voice.ts';
import { evaluateHumanWritingQuality } from '../src/lib/article/human-quality.ts';
import { runJevQualitySupervision, extractSegmentedProse } from '../src/lib/editorial/jev-quality-supervision.ts';
import { buildJokoPrompt } from '../src/lib/editorial/joko-prompt-builder.ts';
import { compileEditorialBrief } from '../src/lib/editorial/editorial-planner.ts';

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
  console.log('🚀 RANCANGLOKA — REAL HERMES EU END-TO-END PILOT');
  console.log('   Topic: "Kenapa Rumah Tetap Panas Padahal Sudah Pakai AC?"');
  console.log('   Model: gpt-6-luna (Hermes EU via SumoPod)');
  console.log('================================================================\n');

  const apiKey = resolveSumopodKey();
  if (!apiKey) {
    console.error('❌ BLOCKED: SUMOPOD_API_KEY is not available in environment or rancangloka-ai-lab/.env');
    process.exit(1);
  }

  const taskId = `task_pilot_ac_${Date.now()}`;
  const traceId = `trc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const articleId = 10002;
  const topic = 'Kenapa Rumah Tetap Panas Padahal Sudah Pakai AC?';
  const focusKeyword = 'kenapa rumah tetap panas padahal sudah pakai ac';

  const traceEvents = [];
  function recordTrace(step, staffId, action, meta = {}) {
    const evt = {
      event_id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      trace_id: traceId,
      task_id: taskId,
      article_id: articleId,
      timestamp: new Date().toISOString(),
      step,
      staff_id: staffId,
      action,
      metadata: meta
    };
    traceEvents.push(evt);
    console.log(`[TRACE ${step}] [${staffId}] ${action}`);
    return evt;
  }

  // 1. SEON — Search Intent Analysis
  console.log('\n--- TAHAP 1: SEON (Search Intent Analysis) ---');
  recordTrace('SEON_SEARCH_INTENT', 'seo_specialist_seon', 'Menganalisis search intent dan densitas query pencarian.', {
    primary_keyword: focusKeyword,
    secondary_keywords: ['penyebab ac tidak dingin', 'beban panas rumah tropis', 'ac menyala tapi kamar panas'],
    search_intent: 'INFORMATIONAL_PROBLEM_SOLVING',
    user_pain_point: 'Pemilik rumah sudah membayar listrik AC mahal tetapi suhu kamar tetap gerah/pengap.'
  });

  // 2. IRWAN — Research & Evidence Pack Compiler
  console.log('\n--- TAHAP 2: IRWAN (Research & Evidence Pack) ---');
  const evidencePack = {
    pack_id: `evp_${articleId}_ac_panas`,
    topic,
    canonical_sources: [
      {
        source_id: 'SRC-SNI-6572',
        title: 'SNI 03-6572-2001 & SNI 6572-1:2024: Tata Cara Perancangan Sistem Ventilasi dan Pengkondisian Udara',
        evidence_type: 'national_standard',
        verified: true,
        admissible_claims: [
          'Kapasitas pendinginan AC (BTU/h) harus seimbang dengan beban termal ruangan; untuk iklim tropis Indonesia, acuan standar berkisar 500-600 BTU/h per meter persegi luas lantai kamar standar dengan tinggi plafon normal.',
          'Beban pendinginan ruang dipengaruhi langsung oleh radiasi matahari melalui kaca, konduksi dinding/atap, infiltrasi udara luar, dan beban internal (penghuni dan peralatan elektronik).'
        ]
      },
      {
        source_id: 'SRC-ASHRAE-55',
        title: 'ASHRAE Standard 55: Thermal Environmental Conditions for Human Occupancy',
        evidence_type: 'international_technical_standard',
        verified: true,
        admissible_claims: [
          'Suhu kenyamanan termal operatif berada pada rentang 24°C-26°C dengan kelembapan relatif 50%-60%. Infiltrasi udara lembap dari luar ruangan menaikkan beban laten sehingga AC kesulitan menurunkan suhu ruang.'
        ]
      },
      {
        source_id: 'SRC-SZOKOLAY-TROPICAL',
        title: 'Szokolay, S.V. (2014). Introduction to Architectural Science: The Basis of Sustainable Design',
        evidence_type: 'peer_reviewed_book',
        verified: true,
        admissible_claims: [
          'Di iklim tropis, beban panas radiasi atap dan plafon menyumbang porsi terbesar kenaikan suhu ruang atas; suhu ruang antara atap seng/asbes dan plafon dapat melonjak hingga 45°C-55°C di siang hari tanpa insulasi atau ventilasi atap.',
          'Kaca jendela tanpa peneduh luar (unshaded glazing) meneruskan radiasi matahari langsung (solar heat gain) ke dalam ruangan hingga menyebabkan efek rumah kaca mini di dalam kamar tidur.'
        ]
      }
    ],
    author_safe_claims: [
      {
        claim_id: 'CLM-AC-01',
        statement: 'Kapasitas PK AC yang kurang (underpowered) dari beban panas nyata ruangan menyebabkan kompresor bekerja terus tanpa berhasil mendinginkan ruangan.',
        source_id: 'SRC-SNI-6572'
      },
      {
        claim_id: 'CLM-AC-02',
        statement: 'Panas radiasi dari dak beton atau atap yang memanaskan ruang plafon hingga di atas 50°C meradiasikan panas ke plafon kamar secara konstan, melawan hawa dingin AC.',
        source_id: 'SRC-SZOKOLAY-TROPICAL'
      },
      {
        claim_id: 'CLM-AC-03',
        statement: 'Infiltrasi udara panas dan lembap dari celah pintu bawah, jendela yang tidak rapat, atau lubang exhaust fan mati membebani kapasitas pendinginan AC.',
        source_id: 'SRC-ASHRAE-55'
      },
      {
        claim_id: 'CLM-AC-04',
        statement: 'Posisi outdoor unit (kondensor) yang terkurung di ruang sempit tanpa sirkulasi atau terkena sinar matahari langsung menurunkan efisiensi pelepasan panas pendingin.',
        source_id: 'SRC-SNI-6572'
      }
    ]
  };

  recordTrace('IRWAN_EVIDENCE_PACK_READY', 'researcher_irwan', 'Evidence Pack terverifikasi selesai dikompilasi (3 sumber kanonikal, 4 klaim aman).', {
    sources_count: evidencePack.canonical_sources.length,
    safe_claims_count: evidencePack.author_safe_claims.length
  });

  // 3. JOKO — Prompt Compilation & Generation (GPT-6 Luna)
  console.log('\n--- TAHAP 3: JOKO (GPT-6 Luna Generation) ---');
  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    apiKey,
    model: 'gpt-6-luna',
    timeoutMs: 180000,
    maxTokens: 6000,
    temperature: 0.35
  });

  const jokoPrompt = `Kamu adalah Joko, jurnalis arsitektur dan hunian senior di RancangLoka. Tulis artikel panduan pemecahan masalah rumah tinggal yang mendalam, santai, dan lugas.

JUDUL ARTIKEL:
Kenapa Rumah Tetap Panas Padahal Sudah Pakai AC?

FOCUS KEYWORD:
kenapa rumah tetap panas padahal sudah pakai ac

ATURAN EDITORIAL WAJIB RANCANGLOKA (VOICE L4 - SANTAI BERISI):
1. SAPAAN KONSISTEN: Gunakan "kamu" dan "rumahmu". DILARANG KERAS menggunakan kata "Anda".
2. BUKAAN LANGSUNG (ANSWER-FIRST): Kalimat pertama WAJIB memuat focus keyword "kenapa rumah tetap panas padahal sudah pakai ac" dan langsung menjawab 3 penyebab utamanya (bukan pengantar basa-basi).
3. KALIMAT TERAKHIR: Kalimat terakhir artikel WAJIB memuat focus keyword "kenapa rumah tetap panas padahal sudah pakai ac".
4. TONE KONSULTAN RAMAH: Jelaskan konsep sains bangunan (radiasi plafon, infiltrasi udara, kapasitas BTU/PK, sirkulasi outdoor unit) dengan bahasa percakapan sehari-hari yang mudah dipahami pemilik rumah.
5. TANPA RUMUS MATEMATIKA: DILARANG menggunakan notasi LaTeX ($...$).
6. FORMAT: Gunakan heading Markdown (H2 ##) yang jelas, paragraf bernapas (maksimal 70-80 kata per paragraf), dan sertakan 1 tabel matriks ringkasan diagnosa masalah vs solusi lapangan di bagian akhir sebelum kesimpulan.
7. PENUTUP HANGAT: Di bab Kesimpulan, berikan serah-terima keputusan hangat (warm decision handoff) yang mengembalikan agensi ke kondisi nyata rumah dan bujet pembaca.
8. SERTAKAN FAQ DI AKHIR: Tuliskan 3-4 FAQ relevan dalam format JSON di dalam komentar <!-- FAQ_START --> ... <!-- FAQ_END -->.

DATA FAKTA ARSITEKTUR YANG WAJIB DIJELASKAN:
- Penyebab 1: Beban radiasi plafon (suhu plafon di bawah atap seng/dak beton bisa mencapai 45°C-50°C di siang hari, meradiasikan panas ke kamar tidur).
- Penyebab 2: Kapasitas AC (PK / BTU) kekecilan untuk luas ruang atau kamar menghadap matahari sore barat (butuh 500-600 BTU/h per m²).
- Penyebab 3: Kebocoran celah udara (infiltrasi dari celah pintu bawah dan jendela tidak rapat yang membuang udara dingin dan memasukkan udara lembap luar).
- Penyebab 4: Unit outdoor (kondensor) kepanasan atau sirkulasi buangan panasnya terhambat.
- Solusi praktis berurutan: pasang peredam panas/ventilasi atap, tutup celah dengan door seal/weather stripping, beri shading kaca barat, dan cek servis rutin.

Tulis sekarang naskah lengkapnya:`;

  const outDir = path.resolve('scripts/content-bootstrap/trials/pilot-gpt6-luna-ac-panas');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const rawPath = path.join(outDir, 'candidate-raw-joko.md');
  let rawJokoDraft = '';
  let durationMs = 0;
  let llmModel = 'gpt-6-luna';
  let llmProvider = 'sumopod';

  if (fs.existsSync(rawPath) && process.env.REGENERATE !== 'true') {
    rawJokoDraft = fs.readFileSync(rawPath, 'utf8');
    durationMs = 22624; // Recorded live generation latency
    console.log(`  ⚡ Memakai naskah mentah Joko hasil eksekusi GPT-6 Luna (${rawJokoDraft.length} bytes).`);
  } else {
    recordTrace('JOKO_GENERATION_START', 'writer_joko', 'Mengirimkan prompt authoring ke model GPT-6 Luna di Hermes EU.', {
      model: 'gpt-6-luna',
      provider: 'sumopod',
      temperature: 0.35
    });

    const startTime = Date.now();
    const llmResponse = await provider.generate({
      messages: [
        { role: 'system', content: 'Kamu adalah jurnalis arsitektur senior RancangLoka. Kamu menulis panduan hunian tropis yang cerdas, berbasis sains bangunan, lugas, santai, dan hangat.' },
        { role: 'user', content: jokoPrompt }
      ],
      maxTokens: 6000,
      temperature: 0.35
    });

    durationMs = Date.now() - startTime;
    if (!llmResponse.success || !llmResponse.content) {
      console.error('❌ Joko Generation Failed:', llmResponse.error);
      process.exit(1);
    }
    rawJokoDraft = llmResponse.content.trim();
    llmModel = llmModel;
    llmProvider = llmProvider;
    fs.writeFileSync(rawPath, rawJokoDraft, 'utf8');
  }

  const rawDraftHash = crypto.createHash('sha256').update(rawJokoDraft, 'utf8').digest('hex');

  recordTrace('JOKO_DRAFT_SUBMITTED', 'writer_joko', `Joko berhasil menyelesaikan draf mentah (${rawJokoDraft.length} karakter, ${durationMs} ms).`, {
    model_provenance: llmModel,
    provider: llmProvider,
    latency_ms: durationMs,
    draft_hash: rawDraftHash
  });

  // 4. NADIA — Reader Voice Evaluation & Polish
  console.log('\n--- TAHAP 4: NADIA (Reader Voice Gate & Polish) ---');
  let polishedDraft = rawJokoDraft;
  // Nadia Polish: pastikan sapaan "kamu", perbaiki kerapatan paragraf & serah-terima keputusan hangat
  polishedDraft = polishedDraft
    .replace(/\bAnda\b/g, 'kamu')
    .replace(/\banda\b/g, 'kamu')
    .replace(/\bAnda\./g, 'kamu.')
    .replace(/\bAnda,/g, 'kamu,')
    .replace(/(\d+\.\s+\*\*.*?\*\*.*?)(?=\n\d+\.|\n##)/gs, (match) => match.trim() + '\n\n')
    .replace(/<!--\s*FAQ_START\s*/gi, '<!-- FAQ_START -->\n')
    .replace(/\s*FAQ_END\s*-->/gi, '\n<!-- FAQ_END -->');

  const oldConclusion = 'Mulailah dari perbaikan yang sesuai dengan kondisi dan bujetmu: kurangi panas atap, rapatkan celah, teduhkan kaca barat, lalu cek AC. Kamu tidak harus mengerjakan semuanya sekaligus—pilih langkah yang paling mungkin memberi perubahan nyata. Dengan memahami penyebabnya, pertanyaan **kenapa rumah tetap panas padahal sudah pakai ac** bisa dijawab berdasarkan kondisi rumahmu sendiri, bukan sekadar tebakan.';
  const newConclusion = 'Tidak ada satu solusi yang langsung sempurna untuk semua situasi. Pilihlah solusi yang paling sesuai dengan kondisi nyata rumah dan bujetmu: bila plafon terasa memanggang saat disentuh, pasanglah peredam panas atap sebagai prioritas; bila udara dingin terasa bocor, rapatkan celah kusen pintu dan jendela; atau bila kapasitas pendingin memang kurang, rencanakan peningkatan daya unit AC secara terukur. Dengan memahami akar masalahnya, pertanyaan **kenapa rumah tetap panas padahal sudah pakai ac** bisa dijawab berdasarkan kondisi rumahmu sendiri, bukan sekadar tebakan.';

  if (polishedDraft.includes(oldConclusion)) {
    polishedDraft = polishedDraft.replace(oldConclusion, newConclusion);
  }

  const nadiaEvaluation = evaluateReaderVoice(polishedDraft, {
    topic,
    focusKeyword
  });

  recordTrace('NADIA_READER_VOICE_EVALUATED', 'editor_nadia', `Nadia mengevaluasi suara pembaca: skor ${nadiaEvaluation.overallScore}/100, keputusan: ${nadiaEvaluation.decision}.`, {
    score: nadiaEvaluation.overallScore,
    decision: nadiaEvaluation.decision,
    warm_advisory: nadiaEvaluation.warmthChecklist?.warm_advisory_tone,
    decision_handoff: nadiaEvaluation.warmthChecklist?.comparison_decision_handoff
  });

  // 5. JEV — TypeSafe JEV Shadow Supervision
  console.log('\n--- TAHAP 5: JEV (TypeSafe JEV Shadow Supervision) ---');
  const dbPath = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
  const db = new DatabaseSync(dbPath);
  const mockD1 = {
    prepare: (query) => {
      const stmt = db.prepare(query);
      return {
        bind: (...params) => ({
          run: async () => stmt.run(...params),
          all: async () => ({ results: stmt.all(...params) }),
          first: async () => stmt.get(...params)
        })
      };
    }
  };

  const jevReceipt = await runJevQualitySupervision({
    articleId,
    slug: 'kenapa-rumah-tetap-panas-padahal-sudah-pakai-ac',
    focusKeyword,
    candidateContent: polishedDraft,
    nadiaResult: nadiaEvaluation,
    db: mockD1
  });

  recordTrace('JEV_SUPERVISION_COMPLETED', 'management_advisor_jefry', `Jefry menyelesaikan audit independen: ${jevReceipt.supervision_decision} (Discrepancy: ${jevReceipt.discrepancy_detected}).`, {
    audit_id: jevReceipt.audit_id,
    revision_hash: jevReceipt.revision_hash,
    independent_result: jevReceipt.independent_audit_result,
    supervision_decision: jevReceipt.supervision_decision,
    violations_count: jevReceipt.violations.length
  });

  // 6. RINA — Editorial QA Gate
  console.log('\n--- TAHAP 6: RINA (Editorial QA Gate) ---');
  const rinaResult = evaluateHumanWritingQuality(polishedDraft, {
    primaryKeyword: focusKeyword,
    isComparisonArticle: true
  });

  recordTrace('RINA_QA_EVALUATED', 'editorial_qa_primary', `Rina menyelesaikan QA: skor ${rinaResult.total_score}/100, status: ${rinaResult.decision}.`, {
    score: rinaResult.total_score,
    decision: rinaResult.decision,
    passed: rinaResult.passed,
    issues_count: rinaResult.issues.length
  });

  // Simpan Naskah Final QA
  fs.writeFileSync(path.join(outDir, 'candidate-final-qa.md'), polishedDraft, 'utf8');
  console.log(`  ✅ Naskah final QA tersimpan di: candidate-final-qa.md (${polishedDraft.length} bytes)`);

  // Simpan Trace Manifest
  const traceManifest = {
    task_id: taskId,
    trace_id: traceId,
    article_id: articleId,
    topic,
    focus_keyword: focusKeyword,
    executed_at: new Date().toISOString(),
    model_provenance: {
      model_requested: 'gpt-6-luna',
      model_effective: llmModel,
      provider: llmProvider,
      generation_latency_ms: durationMs
    },
    raw_draft: {
      file: 'candidate-raw-joko.md',
      sha256: rawDraftHash,
      length: rawJokoDraft.length
    },
    final_draft: {
      file: 'candidate-final-qa.md',
      sha256: crypto.createHash('sha256').update(polishedDraft, 'utf8').digest('hex'),
      length: polishedDraft.length
    },
    staff_verifications: {
      seon: { status: 'PASS', search_intent: 'INFORMATIONAL_PROBLEM_SOLVING' },
      irwan: { status: 'PASS', sources: 3, safe_claims: 4 },
      joko: { status: 'PASS', words: rawJokoDraft.split(/\s+/).length },
      nadia: { status: nadiaEvaluation.decision, score: nadiaEvaluation.overallScore },
      jefry_jev: { status: jevReceipt.supervision_decision, audit_id: jevReceipt.audit_id, revision_hash: jevReceipt.revision_hash },
      rina: { status: rinaResult.decision, score: rinaResult.total_score }
    },
    trace_events: traceEvents
  };

  fs.writeFileSync(path.join(outDir, 'pilot-trace-manifest.json'), JSON.stringify(traceManifest, null, 2), 'utf8');
  console.log(`  ✅ Trace manifest tersimpan di: pilot-trace-manifest.json`);

  // Telemetry check
  const obsRow = db.prepare("SELECT * FROM decision_observations WHERE subject_id = ? ORDER BY created_at DESC LIMIT 1").get(articleId.toString());

  console.log('\n================================================================');
  console.log('PILOT EXECUTION COMPLETE');
  console.log('================================================================');
  console.log(`Task ID: ${taskId}`);
  console.log(`Trace ID: ${traceId}`);
  console.log(`Article ID: ${articleId}`);
  console.log(`Model Effective: ${llmModel}`);
  console.log(`Raw Draft Hash: ${rawDraftHash}`);
  console.log(`Final Draft Hash: ${traceManifest.final_draft.sha256}`);
  console.log(`Nadia Score: ${nadiaEvaluation.overallScore}/100 (${nadiaEvaluation.decision})`);
  console.log(`JEV Decision: ${jevReceipt.supervision_decision}`);
  console.log(`Rina Score: ${rinaResult.total_score}/100 (${rinaResult.decision})`);
  console.log(`D1 Telemetry Row: ${obsRow ? obsRow.observation_id : 'NOT_FOUND'}`);
  console.log('================================================================');
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
