/**
 * Record Owner Validated Editorial Feedback for L5 Natural Conversational Refinement
 * Milestone: OWNER_VALIDATED_EDITORIAL_FEEDBACK (DEC-20)
 */

import { recordExperience } from '../src/lib/editorial/olci-manager.ts';

const timestamp = '2026-11-26T09:45:00+07:00';

const experiences = [
  {
    experience_id: 'EXP-JOKO-FEEDBACK-L5-CONVERSATIONAL',
    staff_id: 'content_writer_primary',
    article_ref: '10034-10035',
    observed_at: timestamp,
    kind: 'feedback',
    validation: 'verified',
    evidence_refs: ['storage/masters/art10034/article_10034_final.md', 'storage/masters/art10035/article_10035_final.md'],
    observation: 'Owner mengevaluasi artikel #10034 dan #10035: Kualitas keseluruhan sudah bagus, namun tingkat formalitas bahasa masih perlu diturunkan satu level lagi ke L5 Natural Conversational. Owner menginginkan tulisan yang lebih santai, natural, ringan, dan mengalir seperti percakapan sehari-hari.',
    context: 'Review Owner atas draf Staging #10034 (Patio Kerikil) dan #10035 (Rumah Bebas Lembap). Evolusi gaya bahasa dari L4 Santai Berisi menuju L5 Natural Conversational.',
    action: 'Mengadopsi filosofi "Berisi seperti ahli, ngobrol seperti teman" ke dalam prompt kepenulisan Joko. Menulis dengan keluwesan kalimat santai, ragam ritme paragraf bernapas, transisi alami yang lahir dari alur pemikiran pembaca (Nah, Coba bayangkan, Sebenarnya, Masalahnya), menghadirkan contoh situasi konkret di rumah (aroma apek, sudut jemuran, gemercik drainase kerikil), serta menghindari gaya buku panduan teknis kaku/birokratis tanpa mengurangi sedikit pun kedalaman bukti teknis.',
    lesson: 'Tulisan yang santai tidak boleh miskin substansi. Keahlian dihadirkan lewat kualitas logika, pengamatan indrawi, dan analogi membumi, bukan melalui kosa kata rumit atau kalimat kaku.',
    cost_telemetry: {
      efficiency_note: 'Zero cost internal editorial learning update'
    }
  },
  {
    experience_id: 'EXP-NADIA-FEEDBACK-L5-RUBRIC',
    staff_id: 'voice_evaluator_primary',
    article_ref: '10034-10035',
    observed_at: timestamp,
    kind: 'feedback',
    validation: 'verified',
    evidence_refs: ['storage/masters/art10034/article_10034_final.md', 'storage/masters/art10035/article_10035_final.md'],
    observation: 'Owner mengarahkan evaluasi reader voice untuk mengakomodasi Level L5 Natural Conversational: menilai keluwesan percakapan wajar, ritme napas paragraf, dan kedekatan dengan pembaca tanpa memaksakan bahasa gaul atau slang pasar.',
    context: 'Penyesuaian rubrik evaluasi reader voice Nadia agar selaras dengan preferensi Owner: "Berisi seperti ahli, ngobrol seperti teman".',
    action: 'Menyesuaikan rubrik evaluasi reader voice Nadia untuk Level L5: mengaudit ritme bernapas, mendeteksi kekakuan birokratis atau kalimat buku panduan teknis, menguji grounding analogi sehari-hari, mendeteksi transisi generik robotik khas AI, sambil tetap melarang slang kasar (lo/gue/boncos/cuan) dan melarang peringkasan yang melemahkan klaim teknis.',
    lesson: 'Suara pembaca yang berhasil adalah yang tidak perlu "diterjemahkan" di kepala pembaca. Pembaca awam harus merasa nyaman seperti diajak berdiskusi oleh teman yang ahli bangunan.',
    cost_telemetry: {
      efficiency_note: 'Zero cost internal rubric adaptation'
    }
  },
  {
    experience_id: 'EXP-RINA-FEEDBACK-L5-SUBSTANCE-GUARD',
    staff_id: 'qa_lead_primary',
    article_ref: '10034-10035',
    observed_at: timestamp,
    kind: 'feedback',
    validation: 'verified',
    evidence_refs: ['storage/masters/art10034/article_10034_final.md', 'storage/masters/art10035/article_10035_final.md'],
    observation: 'Owner menegaskan bahwa penurunan tingkat formalitas bahasa ke L5 sama sekali TIDAK BOLEH mengurangi substansi, batas klaim teknis, atau kepatuhan Monetary Silence.',
    context: 'Pengawasan QA editorial Rina terhadap draf santai agar terhindar dari pendangkalan isi atau reduksi bukti demi mengejar gaya santai.',
    action: 'Memperketat gerbang QA deterministik: memastikan seluruh fakta teknis, angka empiris, batasan material, dan SEO focus keyword tetap 100% terjaga dan terikat pada Author Safe Claims meskipun disajikan dalam gaya obrolan santai.',
    lesson: 'Substansi dan kehangatan bukan trade-off. Artikel terbaik RancangLoka memiliki rigour teknis 100% dengan baju bahasa yang 100% ramah pembaca.',
    cost_telemetry: {
      efficiency_note: 'Zero cost internal QA gate alignment'
    }
  },
  {
    experience_id: 'EXP-MAYA-FEEDBACK-L5-AUDIENCE-PREF',
    staff_id: 'content_strategy_primary',
    article_ref: '10034-10035',
    observed_at: timestamp,
    kind: 'feedback',
    validation: 'verified',
    evidence_refs: ['storage/masters/art10034/article_10034_final.md', 'storage/masters/art10035/article_10035_final.md'],
    observation: 'Owner menegaskan profil audiens RancangLoka: pemilik rumah Indonesia yang cerdas dan ingin solusi praktis tanpa harus membaca diktat teknik yang membosankan.',
    context: 'Perencanaan strategi konten, pembentukan editorial brief, dan seleksi sudut pandang (angle) topik.',
    action: 'Menyematkan panduan tone L5 Natural Conversational pada setiap Editorial Brief yang disusun Maya: menetapkan sudut pandang empati pemilik rumah, menghadirkan pain point konkret di awal, dan memastikan outline mengalir mengikuti alur pemikiran manusia.',
    lesson: 'Strategi konten yang unggul berakar pada pemahaman mendalam atas suasana hati dan kebutuhan riil pemilik rumah saat menghadapi masalah hunian.',
    cost_telemetry: {
      efficiency_note: 'Zero cost internal strategy alignment'
    }
  },
  {
    experience_id: 'EXP-JEV-FEEDBACK-L5-CROSS-STAFF-SYNC',
    staff_id: 'coordinator_primary',
    article_ref: '10034-10035',
    observed_at: timestamp,
    kind: 'feedback',
    validation: 'verified',
    evidence_refs: ['storage/masters/art10034/article_10034_final.md', 'storage/masters/art10035/article_10035_final.md'],
    observation: 'Owner mengarahkan seluruh staf (Joko, Nadia, Rina, Maya, JEV) untuk bergerak serempak mengadopsi L5 Natural Conversational secara terkoordinasi.',
    context: 'Supervisi kualitas lintas staf dan pembelajaran berkelanjutan organisasi (OLCI).',
    action: 'Mengawasi sinkronisasi pemahaman lintas departemen: memastikan brief Maya mengarahkan L5, naskah Joko mengalir L5, evaluasi Nadia menilai L5, dan Rina memverifikasi substansi L5 tetap utuh tanpa degradasi. Menjaga tidak ada desinkronisasi suara antarstaf.',
    lesson: 'Konsistensi kualitas media berskala besar bergantung pada keselarasan interpretasi seluruh staf terhadap visi editorial Owner.',
    cost_telemetry: {
      efficiency_note: 'Zero cost cross-staff synchronization'
    }
  }
];

console.log('Recording Owner Validated Editorial Feedback into Second Brain memory...');
for (const exp of experiences) {
  const res = recordExperience(exp);
  console.log(`✅ [${exp.staff_id}] Recorded: ${res.filePath}`);
}
console.log('All 5 staff memory records created successfully!');
