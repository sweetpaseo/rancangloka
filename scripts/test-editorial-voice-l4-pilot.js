/**
 * RancangLoka — Editorial Voice 3.0 L4 Runtime Integration Pilot Test Suite
 * Milestone: EDITORIAL_VOICE_3_L4_PILOT
 *
 * Verifies:
 * 1. Feature Flag OFF: Joko compiles L3 prompt, Nadia evaluates L3, voice3L4Assessment is null.
 * 2. Feature Flag ON: Joko compiles L4 prompt with conversational contract & 7-step structure.
 * 3. Pre-Provider Leak Audit: L4 prompt compiles with ZERO static domain concept leaks.
 * 4. Nadia L4 Hard Gate: Anti-clustering & conversationalNaturalness cannot be bypassed by high overall score.
 * 5. Structured Feedback: Nadia L4 generates exact problematic excerpts in revisionRequests.
 * 6. Generalization: Nadia L4 evaluator evaluates non-Article B independent home topics accurately.
 * 7. Paid LLM Authorization Guard: External paid LLM calls without authorization halt with AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION.
 * 8. Entailment Uncertainty Guard: UNCERTAIN entailment on conversational rewrites halts with HUMAN_OR_AUTHORIZED_SEMANTIC_REVIEW_REQUIRED and records affected claims.
 * 9. Full Joko -> Nadia -> Rina routing preserves candidate identity and provenance.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  EditorialLlmProvider
} from '../src/lib/editorial/editorial-llm-provider.ts';

import {
  buildJokoPrompt,
  auditPromptSemanticLeaks
} from '../src/lib/editorial/joko-prompt-builder.ts';

import {
  evaluateVoice3L4Assessment
} from '../src/lib/editorial/nadia-voice-l4.ts';

import {
  executeEditorialDraftJob
} from '../src/lib/editorial/editorial-runtime.ts';

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(err);
    failed++;
  }
}

async function run() {
  console.log('================================================================');
  console.log('🧪 RANCANGLOKA — EDITORIAL VOICE 3.0 L4 RUNTIME PILOT TEST SUITE');
  console.log('================================================================\n');

  // Baseline mock evidence pack (domain neutral / standard)
  const evPackPath = path.resolve('scripts/dryrun/evidence-pack.json');
  assert.ok(fs.existsSync(evPackPath), 'scripts/dryrun/evidence-pack.json must exist');
  const baseEvidencePack = JSON.parse(fs.readFileSync(evPackPath, 'utf8'));

  // 1. FEATURE FLAG OFF REGRESSION
  await test('1. Feature Flag OFF: Joko compiles L3 prompt by default', async () => {
    const promptL3 = buildJokoPrompt({
      topic: baseEvidencePack.topic,
      requestedTitle: baseEvidencePack.topic,
      intentProfile: { primary_intent: 'EXPLAINER', detected_attributes: [] },
      evidencePack: baseEvidencePack,
      editorialVoiceLevel: 'L3',
      enableVoiceL4: false
    });

    assert.equal(promptL3.metadata.editorialVoiceLevel, 'L3', 'Voice level must be L3');
    assert.equal(promptL3.metadata.enableVoiceL4, false, 'enableVoiceL4 must be false');
    assert.ok(!promptL3.messages[0].content.includes('RANCANGLOKA EDITORIAL VOICE 3.0'), 'L3 system prompt must not include L4 title');
    assert.ok(!promptL3.messages[1].content.includes('ALUR STRUKTUR ARTIKEL L4'), 'L3 user prompt must not include L4 structure guide');
  });

  await test('2. Feature Flag ON: Joko compiles L4 prompt with conversational contract', async () => {
    const promptL4 = buildJokoPrompt({
      topic: baseEvidencePack.topic,
      requestedTitle: baseEvidencePack.topic,
      intentProfile: { primary_intent: 'EXPLAINER', detected_attributes: [] },
      evidencePack: baseEvidencePack,
      editorialVoiceLevel: 'L4',
      enableVoiceL4: true
    });

    assert.equal(promptL4.metadata.editorialVoiceLevel, 'L4', 'Voice level must be L4');
    assert.equal(promptL4.metadata.enableVoiceL4, true, 'enableVoiceL4 must be true');
    assert.ok(promptL4.messages[0].content.includes('RANCANGLOKA EDITORIAL VOICE 3.0 (LEVEL L4'), 'L4 system prompt must include L4 contract');
    assert.ok(promptL4.messages[1].content.includes('PERSYARATAN STRUKTUR ARTIKEL L4'), 'L4 user prompt must include L4 7-step structure');
    assert.ok(promptL4.messages[1].content.includes('1. Pengamatan Nyata Lapangan'), 'L4 user prompt must specify observation-first opening');
    assert.ok(promptL4.messages[1].content.includes('7. Serah-Terima Keputusan Hangat'), 'L4 user prompt must specify warm decision handoff');
  });

  await test('3. L4 Prompt Semantic Leak Audit: Zero static domain concept leaks', async () => {
    const promptL4 = buildJokoPrompt({
      topic: 'Sistem Ventilasi Kamar Mandi Lembap',
      requestedTitle: 'Sistem Ventilasi Kamar Mandi Lembap',
      intentProfile: { primary_intent: 'EXPLAINER', detected_attributes: [] },
      evidencePack: baseEvidencePack,
      editorialVoiceLevel: 'L4',
      enableVoiceL4: true
    });

    const leakAudit = auditPromptSemanticLeaks(promptL4, {
      topic: 'Sistem Ventilasi Kamar Mandi Lembap',
      requestedTitle: 'Sistem Ventilasi Kamar Mandi Lembap',
      intentProfile: { primary_intent: 'EXPLAINER', detected_attributes: [] },
      evidencePack: baseEvidencePack,
      editorialVoiceLevel: 'L4'
    });

    assert.equal(leakAudit.passed, true, `Prompt L4 must pass domain leak audit: ${leakAudit.rejectionReason}`);
    assert.equal(leakAudit.leaks.length, 0, 'No prompt domain leaks should be detected');
  });

  // 2. NADIA L4 HARD GATE & CONVERSATIONAL NATURALNESS
  await test('4. Nadia L4 Guard: Repetitive transition clustering is penalized', async () => {
    const repetitiveText = `
# Memahami Saluran Air Mampet

Nah, pernahkah Anda mengalami wastafel lambat surut? Nah, ini adalah masalah yang sering terjadi.

Nah, coba bayangkan pipa seperti pembuluh darah. Kalau lemak menumpuk, air tersumbat.

Nah, sekarang apa yang bisa kita periksa sendiri? Coba lihat bagian leher angsa di bawah bak cuci piring.

Nah, kalau Anda ingin membersihkannya, buka penutup bawah secara perlahan dan siapkan ember.

Nah, kalau sumbatan sudah mencapai pipa utama, itu saatnya memanggil tukang ledeng.
    `.trim();

    const assessment = evaluateVoice3L4Assessment(repetitiveText, { topic: 'Saluran Air Mampet' });
    assert.ok(assessment.measurableSignals.conversationalTransitionsCount >= 5, 'Detected transitions');
    assert.equal(assessment.dimensions.antiRepetition.passed, false, 'Anti-repetition must detect repetitive transition clustering');
    assert.ok(assessment.revisionRequests.some(r => r.dimension === 'Anti-Repetition'), 'Revision request generated for repetitive clustering');
  });

  await test('5. Nadia L4 Guard: Conversational naturalness hard gate prevents transition-stuffed formal text', async () => {
    const stuffedFormalText = `
# Analisis Komparatif Karakteristik Material Atap Rumah

Nah, dalam konteks pembangunan struktur perumahan di daerah perkotaan, pemilihan material atap merupakan sebuah proses yang memerlukan pertimbangan komprehensif. Berdasarkan penelitian yang dilakukan oleh berbagai institusi terkait efisiensi termal bangunan, karakteristik material penutup memiliki korelasi yang signifikan terhadap kenyamanan penghuni ruangan di bawahnya. 

Coba bayangkan apabila suatu material diimplementasikan secara tidak tepat tanpa memperhitungkan aspek isolasi termal yang memadai. Maka dari itu, fluktuasi temperatur ruangan akan mengalami peningkatan yang substansial, sehingga mengakibatkan peningkatan konsumsi energi listrik pada sistem pendingin udara.

Nah, adapun parameter yang perlu diperhatikan mencakup konduktivitas termal material, ketahanan terhadap korosi atmosferik, serta kemudahan instalasi di lapangan. Oleh karena itu, pemilik bangunan disarankan untuk melakukan konsultasi dengan tenaga ahli arsitektur guna memastikan kepatuhan terhadap standar teknis yang berlaku.
    `.trim();

    const assessment = evaluateVoice3L4Assessment(stuffedFormalText, { topic: 'Analisis Komparatif Atap' });
    assert.equal(assessment.dimensions.conversationalNaturalness.passed, false, 'Stiff formal text must fail conversational naturalness');
    assert.equal(assessment.decision, 'VOICE_3_L4_REVISION_REQUIRED', 'Decision must be REVISION_REQUIRED even with transitions');
    assert.equal(assessment.passed, false, 'Assessment passed must be false when conversational naturalness fails');
  });

  await test('6. Nadia L4 Guard: Structured revision requests provide exact problematic excerpts', async () => {
    const longParaText = `
# Masalah Dinding Retak

` + 'Ini adalah kalimat penjelasan yang sangat panjang sekali tentang bagaimana retakan dinding bisa terjadi pada rumah baru tanpa memberikan jeda nafas kepada pembaca sama sekali karena penulis terus menerus menambahkan klausa dan kalimat subordinat yang berbelit-belit hingga mencapai lebih dari delapan puluh kata dalam satu paragraf tunggal yang seharusnya bisa dipecah menjadi beberapa ide pokok sederhana agar pembaca awam tidak merasa kelelahan saat membaca analisis teknis ini padahal masalah utamanya hanya pergerakan tanah normal. '.repeat(2) + `

Nah, coba perhatikan apakah retakannya vertikal atau diagonal.
    `.trim();

    const assessment = evaluateVoice3L4Assessment(longParaText, { topic: 'Dinding Retak' });
    const longParaIssue = assessment.revisionRequests.find(r => r.dimension === 'Sentence Rhythm & Breathing');
    assert.ok(longParaIssue, 'Must flag long paragraph issue');
    assert.ok(longParaIssue.passage && longParaIssue.passage.length > 20, 'Must include exact excerpt in revision request');
  });

  // 3. GENERALIZATION BEYOND ARTICLE B
  await test('7. Nadia L4 Evaluator: Generalizes accurately on independent non-Article B topic', async () => {
    const wallCrackExplainer = `
# Dinding Rumah Baru Mulai Muncul Retak Rambut: Kapan Cukup Ditambal, Kapan Harus Waspada?

Pernahkah Anda sedang duduk santai di ruang tamu, lalu mata tanpa sengaja menangkap garis tipis seperti rambut di dinding? Garis itu tidak lebar—bahkan kuku jari pun tidak bisa masuk. Tetapi begitu terlihat, rasanya mata terus tertuju ke sana setiap kali melintas.

Kekhawatiran pertama yang wajar muncul adalah: apakah dinding ini mau roboh?

Dan itulah kabar baiknya: sebagian besar garis halus seperti ini bukan tanda bahaya struktural. Coba bayangkan adonan plesteran semen saat baru diaplikasikan ke bata: adonan itu basah dan mengembang. Saat mengering dan terkena panas cuaca harian, lapisan semen menyusut sedikit. Penyusutan alami inilah yang sering menghasilkan retak rambut di lapisan terluar dinding (acian).

Namun, ada perbedaan penting antara retakan kosmetik dan retakan struktural.

Coba perhatikan tanda-tanda sederhananya:
- Lebar retakan: Jika masih di bawah 1 milimeter dan koin tipis tidak bisa diselipkan, kemungkinan besar ini retak susut permukaan.
- Arah garis: Retak rambut acian biasanya bercabang acak seperti jaring laba-laba. Sebaliknya, retakan struktural sering membentuk garis diagonal miring 45 derajat dari sudut pintu atau jendela.
- Kondisi permukaan: Coba raba sisi kiri dan kanan garis. Jika kedua sisi masih rata, dinding Anda masih kokoh. Jika satu sisi terasa lebih menonjol, ada pergeseran dinding yang perlu diperiksa lebih lanjut.

Untuk retak rambut biasa, sebelum terburu-buru membongkar plesteran, mulailah dengan langkah sederhana. Cukup bersihkan debu di sepanjang alur retak, oleskan kompon penambal elastis khusus dinding, tunggu hingga kering sempurna, lalu cat ulang dengan warna senada.

Tetapi kalau retakan terus melebar dari minggu ke minggu, tembus hingga ke sisi luar tembok, atau pintu di dekatnya mulai seret dibuka, sebaiknya jangan ditambal sendiri. Hubungi mandor atau teknisi struktur untuk memeriksa apakah pondasi rumah mengalami penurunan setempat.

Setiap rumah baru memang butuh waktu untuk menyesuaikan diri dengan tanah di bawahnya. Yang penting, Anda sekarang tahu mana garis penyesuaian alami dan mana tanda yang butuh penanganan ahli.
    `.trim();

    const assessment = evaluateVoice3L4Assessment(wallCrackExplainer, {
      topic: 'Dinding Rumah Baru Retak Rambut'
    });

    assert.equal(assessment.decision, 'VOICE_3_L4_PASS', `Independent wall crack article must pass L4: ${JSON.stringify(assessment.revisionRequests)}`);
    assert.equal(assessment.passed, true, 'Assessment passed must be true');
    assert.ok(assessment.overallScore >= 85, `Overall score should be high (${assessment.overallScore})`);
    assert.equal(assessment.dimensions.conversationalNaturalness.passed, true, 'Conversational naturalness should pass');
    assert.equal(assessment.dimensions.readerEmpathyAndOpening.passed, true, 'Reader empathy should pass');
    assert.equal(assessment.dimensions.explanationClarityAndAnalogy.passed, true, 'Explanation clarity should pass');
    assert.equal(assessment.dimensions.practicalActionability.passed, true, 'Practical actionability should pass');
  });

  // 4. ZERO-COST LLM AUTHORIZATION GUARD
  await test('8. Paid LLM Guard: Halts with AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION when unauthenticated', async () => {
    const paidProvider = new EditorialLlmProvider({
      provider: 'sumopod',
      apiKey: 'dummy-key-for-test'
    });

    const jobResult = await executeEditorialDraftJob(
      {
        taskId: 'test_l4_auth_guard',
        topic: baseEvidencePack.topic,
        requestedTitle: baseEvidencePack.topic,
        evidencePack: baseEvidencePack,
        operatorAuth: {
          authorizedBy: 'malicious_or_untrusted_payload',
          allowPaidExecution: true // Untrusted payload injection attempt!
        },
        editorialVoiceLevel: 'L4'
      },
      {
        providerInstance: paidProvider
        // options.allowPaidExecution is deliberately omitted / false
      }
    );

    assert.equal(jobResult.status, 'BLOCKED', 'Job status must be BLOCKED');
    assert.equal(jobResult.finalDecision, 'AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION', 'Final decision must require authorization');
    assert.ok(
      jobResult.traceEvents.some(e => e.type === 'AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION'),
      'Must record AUTHORING_EXECUTION_REQUIRES_AUTHORIZATION trace event'
    );
  });

  // 5. ENTAILMENT UNCERTAINTY GUARD (RINA FACTUAL SAFETY)
  await test('9. Entailment Uncertainty Guard: UNCERTAIN entailment triggers HUMAN_OR_AUTHORIZED_SEMANTIC_REVIEW_REQUIRED', async () => {
    // Mock provider that returns a draft envelope with an assertion whose token overlap is ambiguous
    const mockUncertainDraft = {
      article_markdown: `
# Atap Metal dan Suhu Ruangan

Pernahkah Anda berdiri di bawah atap seng saat terik siang? Suhu permukaan seng memang bisa terasa sangat panas sekali di negara tropis.

Tetapi kalau kita ingin rumah tetap sejuk, kita butuh kombinasi penanganan yang pas.
      `.trim(),
      claim_usage: [
        {
          claim_id: 'CLM-001',
          article_excerpt: 'Suhu permukaan seng memang bisa terasa sangat panas sekali di negara tropis.',
          usage_type: 'DIRECT_PARAPHRASE'
        }
      ],
      unsupported_claim_candidates: []
    };

    const mockProvider = new EditorialLlmProvider({
      apiKey: 'valid-test-key',
      fetchFn: async () => new Response(JSON.stringify({
        id: 'chatcmpl_mock_unc',
        model: 'google/gemini-2.0-flash-001',
        choices: [{ message: { content: JSON.stringify(mockUncertainDraft) } }],
        usage: { prompt_tokens: 100, completion_tokens: 80, total_tokens: 180 }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    });

    const jobResult = await executeEditorialDraftJob(
      {
        taskId: 'test_l4_uncertain_entailment',
        topic: baseEvidencePack.topic,
        requestedTitle: baseEvidencePack.topic,
        evidencePack: baseEvidencePack,
        operatorAuth: {
          authorizedBy: 'test_operator'
        },
        editorialVoiceLevel: 'L4'
      },
      {
        providerInstance: mockProvider
      }
    );

    assert.equal(jobResult.status, 'BLOCKED', 'Job status must be BLOCKED on uncertain entailment');
    assert.equal(
      jobResult.finalDecision,
      'HUMAN_OR_AUTHORIZED_SEMANTIC_REVIEW_REQUIRED',
      'Uncertain entailment must NOT force PASS; must require human/semantic review'
    );
    assert.ok(
      jobResult.traceEvents.some(e => e.type === 'GROUNDING_VIOLATION_HALT' && e.metadata?.hasUncertain === true),
      'Must record GROUNDING_VIOLATION_HALT with hasUncertain = true'
    );
    const haltEvent = jobResult.traceEvents.find(e => e.type === 'GROUNDING_VIOLATION_HALT');
    assert.ok(haltEvent?.metadata?.uncertainClaims?.includes('CLM-001'), 'Must record affected claim CLM-001 in uncertainClaims');
  });

  // 6. END-TO-END ZERO-COST RUNTIME PILOT WITH MOCK PROVIDER
  await test('10. End-to-End Pilot: Joko -> Nadia -> Rina routing with L4 configuration', async () => {
    // Valid conversational draft envelope with grounded claims matching baseEvidencePack
    const validExcerpt = 'di bawah radiasi matahari tropis, suhu lembaran atap metal bisa mencapai suhu tinggi antara enam puluh hingga tujuh puluh lima derajat';
    const mockValidL4Draft = {
      article_markdown: `
# Atap Metal Terasa Panas di Siang Hari: Kapan Cukup Insulasi Foil, Kapan Perlu Ventilasi?

Pernahkah Anda berdiri di bawah atap metal pada siang bolong, lalu merasakan hawa panas seperti memanggang tepat di atas kepala? Bagi banyak pemilik rumah di Indonesia, atap metal memang pilihan praktis karena awet dan cepat dipasang, tetapi panasnya sering membuat ruangan di bawahnya terasa gerah.

Kabar baiknya, Anda tidak harus langsung membongkar atap. Coba bayangkan lembaran atap metal seperti wajan di atas kompor: karena konduktivitasnya tinggi, di bawah radiasi matahari tropis, suhu lembaran atap metal bisa mencapai suhu tinggi antara enam puluh hingga tujuh puluh lima derajat.

Coba perhatikan beberapa langkah pemeriksaan fisik yang bisa Anda lakukan sendiri:
- Cek celah ventilasi di bawah bubungan apakah ada sirkulasi udara keluar.
- Periksa apakah insulasi aluminium foil terpasang rapat tanpa sobekan.
- Raba plafon kamar di siang hari untuk merasakan apakah panas tertahan di rongga atap.

Tetapi kalau panas tetap terasa menyengat hingga sore hari dan rongga atap sama sekali tidak memiliki jalur pembuangan udara panas, memasang insulasi foil saja belum tentu cukup. Anda mungkin perlu menambahkan kisi ventilasi atap agar udara panas tidak terperangkap.

Yang penting, Anda tidak perlu terburu-buru membeli peredam panas yang mahal sebelum memahami bagaimana panas merambat di rumah Anda. Amati dulu di siang hari, lalu tentukan solusi yang paling pas untuk kenyamanan keluarga.
      `.trim(),
      claim_usage: [
        {
          claim_id: 'CLM-001',
          article_excerpt: validExcerpt,
          usage_type: 'EDITORIAL_INFERENCE'
        },
        {
          claim_id: 'CLM-004',
          article_excerpt: 'memasang insulasi foil saja belum tentu cukup',
          usage_type: 'EDITORIAL_INFERENCE'
        }
      ],
      unsupported_claim_candidates: []
    };

    const mockProvider = new EditorialLlmProvider({
      apiKey: 'valid-test-key',
      fetchFn: async () => new Response(JSON.stringify({
        id: 'chatcmpl_mock_l4',
        model: 'google/gemini-2.0-flash-001',
        choices: [{ message: { content: JSON.stringify(mockValidL4Draft) } }],
        usage: { prompt_tokens: 150, completion_tokens: 180, total_tokens: 330 }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    });

    const jobResult = await executeEditorialDraftJob(
      {
        taskId: 'pilot_l4_job_1',
        topic: baseEvidencePack.topic,
        requestedTitle: baseEvidencePack.topic,
        evidencePack: baseEvidencePack,
        operatorAuth: {
          authorizedBy: 'test_operator'
        },
        editorialVoiceLevel: 'L4'
      },
      {
        providerInstance: mockProvider,
        allowPaidExecution: true
      }
    );

    // Verify Joko step
    const jokoEvent = jobResult.traceEvents.find(e => e.type === 'JOKO_PROMPT_BUILT');
    assert.ok(jokoEvent, 'JOKO_PROMPT_BUILT event must exist');
    assert.equal(jokoEvent.metadata?.editorialVoiceLevel, 'L4', 'Joko must receive L4 voice level');

    // Verify Nadia step
    const nadiaStartEvent = jobResult.traceEvents.find(e => e.type === 'NADIA_EDIT_STARTED');
    assert.ok(nadiaStartEvent, 'NADIA_EDIT_STARTED event must exist');
    assert.equal(nadiaStartEvent.metadata?.editorialVoiceLevel, 'L4', 'Nadia must receive L4 voice level');

    const nadiaCompEvent = jobResult.traceEvents.find(e => e.type === 'NADIA_EDIT_COMPLETED');
    assert.ok(nadiaCompEvent, 'NADIA_EDIT_COMPLETED event must exist');
    assert.equal(nadiaCompEvent.metadata?.editorialVoiceLevel, 'L4', 'Nadia completion event must record L4');
    assert.ok(nadiaCompEvent.metadata?.voice3L4Decision, 'Nadia must record voice3L4Decision in trace event');

    // Verify Rina step
    const rinaEvent = jobResult.traceEvents.find(e => e.type === 'RINA_QA_STARTED');
    assert.ok(rinaEvent, 'RINA_QA_STARTED event must exist');

    // Verify job outcome
    assert.equal(jobResult.editorialVoiceLevel, 'L4', 'Job result must state editorialVoiceLevel: L4');
    assert.ok(jobResult.voice3L4Assessment, 'Job result must attach voice3L4Assessment');
    assert.equal(jobResult.voice3L4Assessment?.decision, 'VOICE_3_L4_PASS', 'Mock L4 draft must pass Nadia L4 assessment');
    assert.equal(jobResult.publicationStatus, 'DRAFT', 'Publication status must strictly remain DRAFT');
    assert.equal(jobResult.humanStopGateStatus, 'HUMAN_REVIEW_REQUIRED', 'Human stop gate must remain HUMAN_REVIEW_REQUIRED');
  });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal error in pilot test:', err);
  process.exit(1);
});
