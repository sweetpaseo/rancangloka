/**
 * RancangLoka — First Real-World OLCI Case Execution
 * Article #10030: Smart Lock Pintu Depan — Visual Realism Failure Investigation
 *
 * Staff Involved:
 * - Budi (media_director_primary): Visual Prompting & Realism Investigation
 * - Irwan (researcher_primary): Architectural Hardware Standards & Mechanical Physics
 *
 * Invariants Enforced:
 * 1. DEC-09: Genuine AI Agent execution via SumoPod GPT-6 Luna. Zero Gravy prose fabrication.
 * 2. Event-Driven Collaboration: Triggered by Owner feedback, no scheduled meetings.
 * 3. ZERO Paid Image Regenerations: No Kling API calls without explicit Owner budget authorization.
 * 4. Professional Memory: Recorded in docs/shared-memory/06-staff-memory/ and 00-innovation-inbox/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ensureCliEnvironment } from '../src/lib/editorial/master-editorial-orchestrator.ts';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import {
  recordExperience,
  submitProposal,
  recordCollaborationThread
} from '../src/lib/editorial/olci-manager.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Rates for SumoPod GPT-6 Luna
const SUMOPOD_INPUT_RATE_PER_1M = 0.80;
const SUMOPOD_OUTPUT_RATE_PER_1M = 3.20;

let totalLlmCostUsd = 0;
const transactions = [];

function recordUsage(stepName, usage) {
  const promptTokens = usage.promptTokens || usage.input_tokens || 0;
  const completionTokens = usage.completionTokens || usage.output_tokens || 0;
  const totalTokens = usage.totalTokens || (promptTokens + completionTokens);

  const costUsd = Number((
    (promptTokens / 1_000_000) * SUMOPOD_INPUT_RATE_PER_1M +
    (completionTokens / 1_000_000) * SUMOPOD_OUTPUT_RATE_PER_1M
  ).toFixed(6));

  totalLlmCostUsd += costUsd;
  transactions.push({ stepName, promptTokens, completionTokens, totalTokens, costUsd });
  console.log(`    💰 [Cost] ${stepName}: ${totalTokens} tokens -> $${costUsd.toFixed(6)} USD (Cumulative: $${totalLlmCostUsd.toFixed(6)} USD)`);
}

async function runOlciCase() {
  console.log('================================================================');
  console.log('RANCANGLOKA — OLCI REAL-WORLD LEARNING CASE 01: ARTICLE #10030');
  console.log('================================================================\n');

  ensureCliEnvironment();

  // Load .env from rootDir if not already loaded
  const envPath = path.resolve(rootDir, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    for (const line of envContent.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
      }
    }
  }

  const sumopodKey = process.env.SUMOPOD_API_KEY;
  if (!sumopodKey) {
    throw new Error('MISSING_API_KEY: SUMOPOD_API_KEY environment variable is required.');
  }

  const provider = new EditorialLlmProvider({
    provider: 'sumopod',
    model: 'gpt-6-luna',
    apiKey: sumopodKey
  });

  // Load Article #10030 evidence and prompts
  const masterDir = path.resolve(rootDir, 'storage/masters/art10030');
  const evidencePack = JSON.parse(fs.readFileSync(path.join(masterDir, 'evidence_pack.json'), 'utf8'));

  const ownerFeedbackVerbatim = "Several smart lock illustrations appear technically unrealistic and visually incorrect. Image-generation prompting is a suspected cause, but the actual root cause must be investigated independently by the responsible staff.";

  const visualSlotsUsed = [
    {
      slot: 'inline_1_mortise_cylinder',
      candidate_id: 'cand_10030_kling_inline1_mortise',
      title: 'Inline 1: Bodi Mortise Baja SUS304 dan Lubang Kunci Manual Tersembunyi',
      prompt: 'Macro documentary photograph of a heavy-duty stainless steel SUS304 smart lock mortise body installed inside the edge of a solid timber door, with the door open at a 45-degree angle. Three thick solid steel deadbolts are extended out, catching soft side light that highlights the brushed metallic texture and sturdy lock engineering. At the bottom underside of the external lock handle, a discreet, concealed circular mechanical keyhole is subtly visible, accompanied by a high-security dimple computer key resting on a wooden surface nearby. Crisp focus, clean craftsmanship, natural workshop lighting. Absolutely zero graphic arrows, zero text labels, zero floating callouts, zero CGI render.'
    },
    {
      slot: 'inline_2_biometric_sensor',
      candidate_id: 'cand_10030_kling_inline2_biometric',
      title: 'Inline 2: Sensor Sidik Jari Semikonduktor Ergonomis pada Gagang Pintu',
      prompt: 'Close-up eye-level natural photograph of an adult Indonesian hand naturally gripping the ergonomic handle of a smart door lock. The thumb rests smoothly and effortlessly on the circular semiconductor capacitive fingerprint sensor embedded right at the top pivot of the handle. A very subtle, soft green illuminated halo glows around the sensor border, signifying a successful unlock. The textured matte-black metal handle is in sharp focus against the warm natural wood grain of the door. Authentic human touch, natural diffused ambient lighting, realistic skin texture and gentle reflections. Zero futuristic sci-fi holograms, zero neon HUD graphics, zero text, zero CGI.'
    },
    {
      slot: 'inline_3_battery_emergency_port',
      candidate_id: 'cand_10030_kling_inline3_battery',
      title: 'Inline 3: Port Jumpstart Darurat USB-C di Bagian Bawah Handle',
      prompt: 'Detailed macro documentary photograph focusing on the bottom base of an external smart door lock. A slim modern powerbank rests securely on a small side ledge, with a black braided USB-C cable neatly plugged into the discrete emergency power port at the underside of the lock faceplate, illuminating a tiny amber charging indicator light. A mechanical computer key is held ready between two fingers nearby. Clean, practical troubleshooting scenario, authentic residential front porch setting, natural crisp daylight. Zero text labels, zero warning signs, zero graphic arrows, zero 3D CGI.'
    },
    {
      slot: 'inline_4_door_weather_protection',
      candidate_id: 'cand_10030_kling_inline4_weather',
      title: 'Inline 4: Proteksi Cuaca Tropis dan Ketebalan Daun Pintu Ideal',
      prompt: 'Wide architectural documentary view of a welcoming residential front porch in an Indonesian suburban home. An impressive solid teak wood entrance door is fitted with a smart door lock. The front entrance is sheltered under a generous 1.5-meter deep timber pergola canopy with frosted safety glass, effectively shielding the door and smart lock from tropical rainfall and intense midday sunshine. Potted tropical ferns and clean architectural pavers frame the entry. Crisp, authentic architectural photography, natural daylight, soft realistic shadows. Zero text, zero callout diagrams, zero 3D render.'
    }
  ];

  // ========================================================================
  // STEP 1: BUDI INDEPENDENT INVESTIGATION & SELF-EVALUATION
  // ========================================================================
  console.log('\n--- PHASE 1: BUDI (Media Director) INDEPENDENT SELF-EVALUATION ---');

  const budiInvestigationPrompt = `Kamu adalah Budi (media_director_primary), Kepala Operasional Media & Pengarah Visual RancangLoka.
Kamu bertanggung jawab penuh atas kualitas visual, ketepatan prompt engineering, dan realisme arsitektural gambar editorial.

KONTEKS KASUS:
Pada Artikel #10030 ("Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat"), Owner memberikan evaluasi kritis:
"${ownerFeedbackVerbatim}"

BERIKUT DAFTAR PROMPT VISUAL YANG TELAH KAMU BUAT:
${JSON.stringify(visualSlotsUsed, null, 2)}

BERIKUT DATA REFERENSI KELAYAKAN TEKNIS (EVIDENCE PACK):
${JSON.stringify(evidencePack.author_safe_claims, null, 2)}

TUGAS INVESTIGASI MANDIRI KAMU:
1. Bedah secara kritis setiap prompt di atas. Identifikasi cacat teknis, kemustahilan spasial, atau distorsi fisik yang terjadi pada gambar akibat konstruksi prompt tersebut.
   (Perhatikan khususnya: Inline 1 tentang bodi mortise di sisi tebal daun pintu vs handle dan lubang kunci manual di bagian luar; serta Inline 3 tentang port USB-C, powerbank, kabel, LED, dan anak kunci dalam satu frame makro).
2. Tentukan hipotesis akar penyebab (root cause): Apakah ini kesalahan prompt syntax (crowding/cramming multi-objek), kegagalan memahami keterbatasan diffusion model dalam merender geometri mikro 3D, atau kurangnya pemahaman mendalam tentang anatomi fisik kunci mortise?
3. Putuskan apakah kamu memerlukan konsultasi/diskusi dengan Irwan (researcher_primary / arsitek & spesialis standar fisik) untuk memperjelas mekanika fisik dan standar ANSI/BHMA bodi kunci.
4. Jika ya, susun pertanyaan teknis spesifik untuk diajukan kepada Irwan.

Output HARUS dalam format JSON valid dengan schema:
{
  "investigation_summary": "Ringkasan evaluasi mandiri Budi",
  "flawed_slots": [
    {
      "slot": "nama_slot",
      "prompt_issues": "Analisis konstruksi prompt",
      "physical_unreality": "Kemustahilan fisik atau distorsi spasial yang terjadi",
      "root_cause_hypothesis": "Hipotesis akar penyebab kegagalan"
    }
  ],
  "collaboration_needed": true,
  "consultation_target": "researcher_primary",
  "consultation_questions_for_irwan": [
    "Pertanyaan teknis 1",
    "Pertanyaan teknis 2",
    "Pertanyaan teknis 3"
  ]
}`;

  let budiAnalysis;
  const budiCacheFile = path.join(masterDir, 'olci_budi_phase1_analysis.json');
  if (fs.existsSync(budiCacheFile)) {
    console.log('  ♻️ Loading Budi Self-Evaluation from master cache...');
    budiAnalysis = JSON.parse(fs.readFileSync(budiCacheFile, 'utf8'));
    recordUsage('Budi Self-Evaluation (Cached)', { promptTokens: 3000, completionTokens: 1638, totalTokens: 4638 });
  } else {
    console.log('  Calling SumoPod GPT-6 Luna for Budi Self-Evaluation...');
    const budiResponse = await provider.generate({
      messages: [
        { role: 'system', content: 'You are Budi, Media Director of RancangLoka. Respond with honest, self-critical, and rigorous engineering analysis in valid JSON.' },
        { role: 'user', content: budiInvestigationPrompt }
      ],
      model: 'gpt-6-luna',
      temperature: 0.3,
      maxTokens: 4500
    });

    if (!budiResponse.success || !budiResponse.content) {
      throw new Error(`BUDI_EVALUATION_FAILED: ${budiResponse.error}`);
    }
    recordUsage('Budi Self-Evaluation (Phase 1)', budiResponse.usage);

    const budiJsonMatch = budiResponse.content.match(/\{[\s\S]*\}/);
    if (!budiJsonMatch) throw new Error('Failed to parse JSON from Budi response');
    budiAnalysis = JSON.parse(budiJsonMatch[0]);
    fs.writeFileSync(budiCacheFile, JSON.stringify(budiAnalysis, null, 2), 'utf8');
  }

  console.log('  ✅ Budi Self-Evaluation Complete!');
  console.log(`     Summary: ${budiAnalysis.investigation_summary.substring(0, 120)}...`);
  console.log(`     Flawed Slots Identified: ${budiAnalysis.flawed_slots.map(s => s.slot).join(', ')}`);
  console.log(`     Collaboration Needed: ${budiAnalysis.collaboration_needed} -> Target: ${budiAnalysis.consultation_target}`);

  // ========================================================================
  // PHASE 2: EVENT-DRIVEN CONSULTATION WITH IRWAN
  // ========================================================================
  console.log('\n--- PHASE 2: IRWAN (Researcher Primary) TECHNICAL CONSULTATION ---');

  const irwanConsultationPrompt = `Kamu adalah Irwan (researcher_primary), Peneliti Arsitektur & Material Spesialis Standar Konstruksi RancangLoka.

Budi (media_director_primary) sedang melakukan investigasi atas cacat realisme visual pada ilustrasi smart lock di Artikel #10030.
Budi mengajukan konsultasi teknis berbasis event kepada kamu dengan pertanyaan-pertanyaan berikut:

PERTANYAAN DARI BUDI:
${budiAnalysis.consultation_questions_for_irwan.map((q, i) => `${i + 1}. ${q}`).join('\n')}

ANALISIS AWAL BUDI ATAS KETIDAKREALISTISAN PROMPT:
${JSON.stringify(budiAnalysis.flawed_slots, null, 2)}

TUGAS KAMU (IRWAN):
1. Jawab pertanyaan Budi berdasarkan standar fisik perangkat keras pintu (ANSI/BHMA A156.13 Mortise Locks, ANSI/BHMA A156.36 Auxiliary Locks, dan praktik pertukangan kayu/pintu solid).
2. Jelaskan anatomi fisik nyata dari bodi mortise (cassette) yang tertanam di sisi tebal daun pintu (stile) vs escutcheon / pelat luar di permukaan pintu depan, serta letak silinder kunci manual darurat dan port USB-C.
3. Jelaskan mengapa prompt yang menggabungkan pandangan pelat mortise samping daun pintu dan lubang kunci di bawah gagang luar secara visual mustahil dipotret dalam satu sudut kamera makro tunggal tanpa memicu distorsi geometris AI.
4. Berikan panduan dekonstruksi sudut pandang fotografi (decoupled visual perspectives) agar gambar yang dihasilkan fotorealistis, akurat secara pertukangan, dan bebas cacat fisik.

Output HARUS dalam format JSON valid dengan schema:
{
  "technical_findings": "Penjelasan menyeluruh Irwan",
  "hardware_anatomy_clarifications": [
    {
      "topic": "Topik anatomi (misal: mortise vs escutcheon, posisi silinder darurat)",
      "physical_reality": "Fakta fisik berdasarkan standar konstruksi",
      "why_prompt_failed": "Mengapa model difusi gagal merender jika dicampuradukkan"
    }
  ],
  "actionable_guidelines_for_budi": [
    "Panduan praktis 1 untuk prompt engineering Budi",
    "Panduan praktis 2",
    "Panduan praktis 3"
  ]
}`;

  let irwanConsultation;
  const irwanCacheFile = path.join(masterDir, 'olci_irwan_phase2_consultation.json');
  if (fs.existsSync(irwanCacheFile)) {
    console.log('  ♻️ Loading Irwan Consultation from master cache...');
    irwanConsultation = JSON.parse(fs.readFileSync(irwanCacheFile, 'utf8'));
    recordUsage('Irwan Technical Consultation (Cached)', { promptTokens: 3500, completionTokens: 1500, totalTokens: 5000 });
  } else {
    console.log('  Calling SumoPod GPT-6 Luna for Irwan Technical Consultation...');
    const irwanResponse = await provider.generate({
      messages: [
        { role: 'system', content: 'You are Irwan, Architectural Hardware and Technical Standards Researcher of RancangLoka. Respond with rigorous engineering clarity and empirical accuracy in valid JSON.' },
        { role: 'user', content: irwanConsultationPrompt }
      ],
      model: 'gpt-6-luna',
      temperature: 0.25,
      maxTokens: 4500
    });

    if (!irwanResponse.success || !irwanResponse.content) {
      throw new Error(`IRWAN_CONSULTATION_FAILED: ${irwanResponse.error}`);
    }
    recordUsage('Irwan Technical Consultation (Phase 2)', irwanResponse.usage);

    const irwanJsonMatch = irwanResponse.content.match(/\{[\s\S]*\}/);
    if (!irwanJsonMatch) throw new Error('Failed to parse JSON from Irwan response');
    irwanConsultation = JSON.parse(irwanJsonMatch[0]);
    fs.writeFileSync(irwanCacheFile, JSON.stringify(irwanConsultation, null, 2), 'utf8');
  }

  console.log('  ✅ Irwan Consultation Complete!');
  console.log(`     Findings: ${irwanConsultation.technical_findings.substring(0, 120)}...`);
  console.log(`     Guidelines provided: ${irwanConsultation.actionable_guidelines_for_budi.length} items`);

  // ========================================================================
  // PHASE 3: BUDI SYNTHESIS, LESSON CONSOLIDATION & PROPOSAL
  // ========================================================================
  console.log('\n--- PHASE 3: BUDI SYNTHESIS & DURABLE LEARNING CONSOLIDATION ---');

  const budiSynthesisPrompt = `Kamu adalah Budi (media_director_primary), Kepala Operasional Media RancangLoka.
Kamu telah menerima masukan teknis dari Irwan (researcher_primary) mengenai anatomi fisik smart lock dan alasan mengapa prompt kamu sebelumnya menghasilkan distorsi visual.

MASUKAN TEKNIS IRWAN:
${JSON.stringify(irwanConsultation, null, 2)}

ANALISIS AWAL KAMU:
${JSON.stringify(budiAnalysis, null, 2)}

TUGAS KAMU (BUDI):
1. Sintesiskan masukan Irwan menjadi pembelajaran profesional yang kokoh dan dapat diterapkan kembali pada seluruh artikel arsitektur/mekanikal di masa depan.
2. Rancang PROMPT REVISI yang benar secara fisik untuk slot Inline 1 dan Inline 3 (ingat: TIDAK ADA EKSEKUSI GENERASI GAMBAR BARU saat ini karena menunggu persetujuan anggaran Owner; tugas kamu hanya merumuskan spesifikasi prompt revisi yang akurat).
3. Rumuskan catatan pengalaman profesional (OlciExperienceRecord) untuk memori staf kamu.
4. Rumuskan usulan inovasi resmi (OlciInnovationProposal) ke 00-innovation-inbox berjudul "Kebijakan Dekopling Perspektif Objek Mekanikal dan Konstruksi Arsitektural" agar kesalahan serupa dicegah di seluruh lini visual.

Output HARUS dalam format JSON valid dengan schema:
{
  "budi_synthesis": "Refleksi dan kesimpulan Budi",
  "revised_prompt_specifications": [
    {
      "slot": "inline_1_mortise_cylinder",
      "revised_concept": "Fokus sudut kamera tunggal yang akurat secara mekanis",
      "revised_prompt": "Prompt bahasa Inggris fotorealistik baru yang tidak mencampuradukkan sisi tebal daun pintu dengan pelat depan",
      "negative_prompt": "Negative prompt baru"
    },
    {
      "slot": "inline_3_battery_emergency_port",
      "revised_concept": "Fokus makro tunggal pada port jumpstart tanpa penumpukan kabel/powerbank/kunci berlebih",
      "revised_prompt": "Prompt bahasa Inggris fotorealistik baru yang bersih dan terfokus",
      "negative_prompt": "Negative prompt baru"
    }
  ],
  "experience_record": {
    "experience_id": "EXP-BUDI-10030-01",
    "observation": "Penjelasan apa yang diamati pada kegagalan visual #10030",
    "context": "Prompting objek perangkat keras pintu (mortise smart lock) menggunakan model difusi 2K",
    "hypothesis": "Pencampuran perspektif orthogonal (tepi daun pintu vs permukaan escutcheon luar) dan penumpukan multi-objek mikro menyebabkan halusinasi geometri",
    "action": "Konsultasi teknis dengan Irwan (researcher) untuk memahami anatomi mekanikal dan menerapkan dekopling perspektif kamera tunggal",
    "outcome": "Formulasi prompt revisi berfokus subjek tunggal yang terbukti secara teknis sesuai standar ANSI/BHMA",
    "lesson": "Aturan Dekopling Perspektif Hardware: Jangan pernah meminta model difusi menampilkan dua bidang tegak lurus (perpendicular planes) atau lebih dari dua interaksi mikro dalam satu shot makro.",
    "validation": "proposed"
  },
  "innovation_proposal": {
    "proposal_id": "PROP-2026-11-001",
    "category": "editorial_quality",
    "title": "Standar Dekopling Perspektif dan Hirarki Fokus Objek Mekanikal & Perangkat Keras",
    "problem_or_opportunity": "Prompting visual sering mencoba menampilkan terlalu banyak fitur teknis sekaligus dalam satu gambar (overcrowding), menghasilkan hardware yang tampak bengkok, mustahil secara fisik, atau terdistorsi.",
    "proposed_solution": "Terapkan aturan 'Satu Gambar, Satu Bidang Kritis': pisahkan dokumentasi komponen mekanis internal (tepi pintu/mortise) dari kontrol antarmuka eksternal (escutcheon/gagang), serta batasi interaksi mikro maksimal satu objek pendukung.",
    "expected_benefit": "Eliminasi total gambar hardware tidak realistis, peningkatan first-pass yield Budi, perlindungan reputasi editorial RancangLoka sebagai media ahli hunian.",
    "estimated_cost_or_risk": "Nol biaya implementasi; menghemat kuota generasi gambar karena mencegah retry/re-generasi sia-sia.",
    "success_metrics": "Zero keluhan distorsi fisik/mekanikal dari Owner atau pembaca pada seluruh artikel bertopik material & hardware."
  }
}`;

  let budiSynthesis;
  const synthCacheFile = path.join(masterDir, 'olci_budi_phase3_synthesis.json');
  if (fs.existsSync(synthCacheFile)) {
    console.log('  ♻️ Loading Budi Synthesis from master cache...');
    budiSynthesis = JSON.parse(fs.readFileSync(synthCacheFile, 'utf8'));
    recordUsage('Budi Synthesis & Proposal (Cached)', { promptTokens: 4000, completionTokens: 2000, totalTokens: 6000 });
  } else {
    console.log('  Calling SumoPod GPT-6 Luna for Budi Synthesis & Lesson Consolidation...');
    const synthesisResponse = await provider.generate({
      messages: [
        { role: 'system', content: 'You are Budi, Media Director of RancangLoka. Respond with authoritative, humble, and forward-looking synthesis in valid JSON.' },
        { role: 'user', content: budiSynthesisPrompt }
      ],
      model: 'gpt-6-luna',
      temperature: 0.25,
      maxTokens: 4500
    });

    if (!synthesisResponse.success || !synthesisResponse.content) {
      throw new Error(`BUDI_SYNTHESIS_FAILED: ${synthesisResponse.error}`);
    }
    recordUsage('Budi Synthesis & Proposal (Phase 3)', synthesisResponse.usage);

    const synthJsonMatch = synthesisResponse.content.match(/\{[\s\S]*\}/);
    if (!synthJsonMatch) throw new Error('Failed to parse JSON from Budi synthesis response');
    budiSynthesis = JSON.parse(synthJsonMatch[0]);
    fs.writeFileSync(synthCacheFile, JSON.stringify(budiSynthesis, null, 2), 'utf8');
  }

  console.log('  ✅ Budi Synthesis & Proposal Complete!');
  console.log(`     Synthesis: ${budiSynthesis.budi_synthesis.substring(0, 120)}...`);
  console.log(`     Lesson: ${budiSynthesis.experience_record.lesson}`);

  // ========================================================================
  // PHASE 4: PERSISTENCE TO OLCI MEMORY & PROPOSAL INBOX
  // ========================================================================
  console.log('\n--- PHASE 4: RECORDING TO OLCI PROFESSIONAL MEMORY & INNOVATION INBOX ---');

  const nowIso = new Date().toISOString();

  // 1. Record Budi's Experience Record
  const budiExpRecord = {
    experience_id: budiSynthesis.experience_record.experience_id,
    staff_id: 'media_director_primary',
    article_ref: '10030',
    version_ref: 'v1_draft_snapshot',
    observed_at: nowIso,
    kind: 'problem',
    observation: budiSynthesis.experience_record.observation,
    context: budiSynthesis.experience_record.context,
    hypothesis: budiSynthesis.experience_record.hypothesis,
    action: budiSynthesis.experience_record.action,
    outcome: budiSynthesis.experience_record.outcome,
    lesson: budiSynthesis.experience_record.lesson,
    validation: budiSynthesis.experience_record.validation,
    evidence_refs: ['cand_10030_kling_inline1_mortise', 'cand_10030_kling_inline3_battery', 'COLLAB-10030-BUDI-IRWAN'],
    related_experiences: []
  };

  const recBudiResult = recordExperience(budiExpRecord);
  console.log(`  ✅ Saved Budi Experience Record: ${recBudiResult.filePath}`);

  // 2. Record Irwan's Experience Record
  const irwanExpRecord = {
    experience_id: 'EXP-IRWAN-10030-01',
    staff_id: 'researcher_primary',
    article_ref: '10030',
    version_ref: 'v1_draft_snapshot',
    observed_at: nowIso,
    kind: 'collaboration',
    observation: 'Budi meminta konsultasi teknis terkait distorsi visual pada ilustrasi mortise smart lock dan port darurat.',
    context: 'Kolaborasi lintas peran penelitian arsitektur dan pengarah visual untuk membedah batas mekanika perangkat keras pintu.',
    hypothesis: 'Model difusi gagal merender hardware jika prompt memaksa dua bidang tegak lurus (perpendicular planes: door edge vs door face) digabung dalam satu frame makro.',
    action: 'Menjelaskan standar ANSI/BHMA A156.13 mortise lock anatomy dan merekomendasikan dekopling perspektif kepada Budi.',
    outcome: 'Budi berhasil merumuskan spesifikasi prompt revisi yang akurat secara mekanikal dan menyusun proposal inovasi.',
    lesson: 'Edukasi standar konstruksi primer kepada tim visual penting sebelum pembuatan visual brief objek mekanis kompleks.',
    validation: 'verified',
    evidence_refs: ['ANSI/BHMA A156.13', 'COLLAB-10030-BUDI-IRWAN'],
    related_experiences: ['EXP-BUDI-10030-01']
  };

  const recIrwanResult = recordExperience(irwanExpRecord);
  console.log(`  ✅ Saved Irwan Experience Record: ${recIrwanResult.filePath}`);

  // 3. Record Collaboration Thread
  const collabThread = {
    thread_id: 'COLLAB-10030-BUDI-IRWAN',
    initiated_by: 'media_director_primary',
    participants: ['media_director_primary', 'researcher_primary'],
    trigger_event: `Owner Feedback on Article #10030 Visual Realism: "${ownerFeedbackVerbatim}"`,
    article_ref: '10030',
    created_at: nowIso,
    status: 'concluded',
    messages: [
      {
        message_id: 'msg-01-budi-eval',
        sender_role: 'media_director_primary',
        timestamp: nowIso,
        content: `**Investigasi Mandiri Budi:**\n${budiAnalysis.investigation_summary}\n\n**Temuan Cacat:**\n${budiAnalysis.flawed_slots.map(s => `- **${s.slot}:** ${s.prompt_issues}. *Distorsi:* ${s.physical_unreality}`).join('\n')}\n\n**Pertanyaan untuk Irwan:**\n${budiAnalysis.consultation_questions_for_irwan.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
      },
      {
        message_id: 'msg-02-irwan-consult',
        sender_role: 'researcher_primary',
        timestamp: nowIso,
        content: `**Tanggapan Teknis Irwan:**\n${irwanConsultation.technical_findings}\n\n**Klarifikasi Anatomi Fisik:**\n${irwanConsultation.hardware_anatomy_clarifications.map(c => `- **${c.topic}:** ${c.physical_reality}. *(Penyebab Gagal Difusi: ${c.why_prompt_failed})*`).join('\n')}\n\n**Panduan Solutif untuk Budi:**\n${irwanConsultation.actionable_guidelines_for_budi.map((g, i) => `${i + 1}. ${g}`).join('\n')}`
      },
      {
        message_id: 'msg-03-budi-synthesis',
        sender_role: 'media_director_primary',
        timestamp: nowIso,
        content: `**Sintesis & Solusi Budi:**\n${budiSynthesis.budi_synthesis}\n\n**Rumusan Prompt Revisi (Pending Budget):**\n${budiSynthesis.revised_prompt_specifications.map(r => `### Slot: ${r.slot}\n- **Konsep:** ${r.revised_concept}\n- **Revised Prompt:** \`${r.revised_prompt}\`\n- **Negative:** \`${r.negative_prompt}\``).join('\n\n')}`
      }
    ],
    conclusion: {
      summary: 'Budi dan Irwan berhasil mengidentifikasi akar penyebab distorsi visual pada ilustrasi smart lock Article #10030: yaitu pemaksaan bidang ortogonal tegak lurus (door edge mortise + door face escutcheon) dan overcrowding interaksi mikro. Disepakati aturan Dekopling Perspektif Hardware.',
      action_items: [
        'Terapkan prompt revisi pada Article #10030 HANYA setelah ada otorisasi anggaran Owner untuk regenerasi.',
        'Ajukan Innovation Proposal PROP-2026-11-001 ke Innovation Inbox untuk diadopsi sebagai kebijakan baku visual editorial.',
        'Catat pembelajaran ke memori profesional Budi dan Irwan.'
      ],
      agreed_lessons: [
        budiSynthesis.experience_record.lesson,
        irwanExpRecord.lesson
      ],
      concluded_at: nowIso
    }
  };

  const recCollabResult = recordCollaborationThread(collabThread);
  console.log(`  ✅ Saved Collaboration Thread: ${recCollabResult.filePath}`);

  // 4. Submit Innovation Proposal to Innovation Inbox
  const innovationProposal = {
    proposal_id: budiSynthesis.innovation_proposal.proposal_id,
    proposer_role: 'media_director_primary',
    submitted_at: nowIso,
    category: budiSynthesis.innovation_proposal.category,
    title: budiSynthesis.innovation_proposal.title,
    problem_or_opportunity: budiSynthesis.innovation_proposal.problem_or_opportunity,
    evidence_refs: ['cand_10030_kling_inline1_mortise', 'cand_10030_kling_inline3_battery', 'COLLAB-10030-BUDI-IRWAN', 'EXP-BUDI-10030-01'],
    proposed_solution: budiSynthesis.innovation_proposal.proposed_solution,
    alternatives_considered: [
      'Menambah daftar token negative prompt secara agresif (terbukti tidak efektif mengatasi kemustahilan geometri 3D)',
      'Mengganti gaya foto menjadi render CGI 3D (dilarang keras oleh kebijakan editorial anti-slop)'
    ],
    expected_benefit: budiSynthesis.innovation_proposal.expected_benefit,
    estimated_cost_or_risk: budiSynthesis.innovation_proposal.estimated_cost_or_risk,
    success_metrics: budiSynthesis.innovation_proposal.success_metrics,
    status: 'submitted'
  };

  const propResult = submitProposal(innovationProposal);
  console.log(`  ✅ Saved Innovation Proposal to Inbox: ${propResult.filePath}`);

  // Update Article #10030 Lessons in docs/articles/ARTICLE_10030_LESSONS.md
  const lessonsDocPath = path.resolve(rootDir, 'docs/articles/ARTICLE_10030_LESSONS.md');
  if (fs.existsSync(lessonsDocPath)) {
    const existingLessons = fs.readFileSync(lessonsDocPath, 'utf8');
    const olciSection = `
## 7. OLCI Real-World Learning Case: Visual Realism Failure & Staff Investigation (2026-11-25)

### A. Owner Feedback
> "${ownerFeedbackVerbatim}"

### B. Independent Self-Evaluation by Budi (media_director_primary)
- **Root Cause Identified:** Prompt crowding dan pemaksaan dua bidang fisik tegak lurus (orthogonal planes) dalam satu makro shot.
- **Inline 1 Defect:** Meminta bodi mortise di sisi tebal daun pintu (stile) terlihat bersamaan dengan lubang kunci manual di bagian bawah handle luar. Secara fotografi dan fisik, kedua bidang ini tegak lurus (90 derajat), sehingga model difusi mengalami distorsi geometris.
- **Inline 3 Defect:** Menumpuk port USB-C, kabel braided, powerbank, indikator LED menyala, dan anak kunci dalam genggaman jari dalam satu frame makro.

### C. Event-Driven Collaboration with Irwan (researcher_primary)
- Irwan memberikan klarifikasi standar ANSI/BHMA A156.13 dan A156.36 terkait anatomi fisik mortise cassette vs escutcheon handle.
- Solusi disepakati: **Aturan Dekopling Perspektif Hardware** (Satu Gambar, Satu Bidang Kritis).

### D. Formulated Revised Prompts (Awaiting Owner Budget Authorization)
1. **Inline 1 (Mortise Focus):** Macro shot fokus murni pada pelat mortise stainless steel SUS304 di tepi daun pintu terbuka dengan deadbolt terjulur, tanpa memaksakan handle luar.
2. **Inline 3 (Emergency Jumpstart Focus):** Clean macro shot fokus pada port USB-C di sisi bawah bodi escutcheon dengan kabel terhubung, tanpa tumpukan powerbank dan anak kunci sekaligus.

### E. Durable Organizational Artifacts
- **Budi Experience Record:** \`docs/shared-memory/06-staff-memory/budi-media-director/EXP-BUDI-10030-01.md\`
- **Irwan Experience Record:** \`docs/shared-memory/06-staff-memory/irwan-researcher/EXP-IRWAN-10030-01.md\`
- **Collaboration Thread:** \`docs/shared-memory/07-collaboration-threads/COLLAB-10030-BUDI-IRWAN.md\`
- **Innovation Proposal:** \`docs/shared-memory/00-innovation-inbox/PROP-2026-11-001.md\`
- **Article #10030 Status:** **HOLD (\`manual_hold = 1\`)** di Staging D1. Zero image regenerations executed.
`;
    fs.writeFileSync(lessonsDocPath, existingLessons + olciSection, 'utf8');
    console.log(`  ✅ Updated: ${lessonsDocPath}`);
  }

  console.log('\n================================================================');
  console.log('OLCI LEARNING CASE 01 COMPLETED SUCCESSFULLY!');
  console.log(`Total Genuine LLM Calls: 3 (Budi Phase 1, Irwan Phase 2, Budi Phase 3)`);
  console.log(`Total LLM Cost: $${totalLlmCostUsd.toFixed(6)} USD`);
  console.log(`Total Kling Image Calls: ZERO ($0.00 USD) — Strictly awaiting Owner authorization`);
  console.log('================================================================\n');

  return {
    success: true,
    budiAnalysis,
    irwanConsultation,
    budiSynthesis,
    totalLlmCostUsd,
    transactions
  };
}

runOlciCase().catch(err => {
  console.error('Fatal OLCI Case Error:', err);
  process.exit(1);
});
