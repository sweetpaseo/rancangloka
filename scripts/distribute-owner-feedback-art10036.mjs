/**
 * RancangLoka — Distribute Owner Editorial Feedback to Staff Second Brain
 * Milestone: L5-REAL-PRODUCTION-ACTIVATION-ART10036
 * File: scripts/distribute-owner-feedback-art10036.mjs
 *
 * Implements distribution of Owner Editorial Review on Article #10036:
 * - Joko (Thought flow, anti-repetition, concrete house situations, anti-generic advice)
 * - Nadia (Thinking flexibility, cross-paragraph repetition, anti-mechanical conclusions)
 * - Rina (Incremental information value, evidence depth, anti-SEO padding)
 * - Budi (Visual relevance, realistic application illustrations, anti-prompt captions)
 * - Jefry (Cross-staff coordination, zero quality gate gaming, grounded learning)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const sharedMemoryDir = path.join(rootDir, 'docs', 'shared-memory');

const ROLE_DIR_MAP = {
  'joko': 'joko-author',
  'nadia': 'nadia-voice-editor',
  'rina': 'rina-qa',
  'budi': 'budi-media-director',
  'jefry': 'jefry-coordinator'
};

function formatExperienceAsMarkdown(record) {
  const frontmatter = [
    '---',
    `experience_id: "${record.experience_id}"`,
    `staff_id: "${record.staff_id}"`,
    `article_ref: "${record.article_ref}"`,
    record.version_ref ? `version_ref: "${record.version_ref}"` : null,
    `observed_at: "${record.observed_at}"`,
    `kind: "${record.kind}"`,
    `validation: "${record.validation}"`,
    '---'
  ].filter(Boolean).join('\n');

  const body = [
    `# Experience: ${record.experience_id} (${record.kind.toUpperCase()})`,
    '',
    `**Staff Role:** \`${record.staff_id}\`  `,
    `**Article Reference:** \`${record.article_ref}\`  `,
    `**Observed At:** ${record.observed_at}  `,
    `**Validation Status:** \`${record.validation}\`  `,
    '',
    '## 1. Observation',
    record.observation,
    '',
    record.context ? ['## 2. Context & Conditions', record.context, ''].join('\n') : null,
    record.hypothesis ? ['## 3. Hypothesis & Root Cause', record.hypothesis, ''].join('\n') : null,
    record.action ? ['## 4. Action / Solution Tested', record.action, ''].join('\n') : null,
    record.outcome ? ['## 5. Outcome & Results', record.outcome, ''].join('\n') : null,
    record.lesson ? ['## 6. Durable Lesson Learned', record.lesson, ''].join('\n') : null
  ].filter(Boolean).join('\n');

  return `${frontmatter}\n\n${body}\n`;
}

function recordExperience(record) {
  const roleSub = ROLE_DIR_MAP[record.staff_id.toLowerCase()] || record.staff_id.toLowerCase();
  const targetDir = path.join(sharedMemoryDir, '06-staff-memory', roleSub);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const fileName = `${record.experience_id}.md`;
  const filePath = path.join(targetDir, fileName);
  const content = formatExperienceAsMarkdown(record);
  fs.writeFileSync(filePath, content, 'utf8');
  return { success: true, filePath };
}

const nowIso = new Date().toISOString();

const records = [
  // 1. JOKO (Primary Author)
  {
    experience_id: 'EXP-JOKO-20261126-QUALITY-OF-THINKING-L5',
    staff_id: 'joko',
    article_ref: '10036',
    observed_at: nowIso,
    kind: 'feedback',
    observation: 'Evaluasi Owner menemukan bahwa naskah #10036 masih menyisakan kesan tulisan AI karena persoalan alur berpikir (thought flow), pengulangan gagasan antarparagraf, nasihat generik, dan kalimat penutup yang mekanis.',
    context: 'Review editorial Owner atas naskah L5 Natural Conversational Artikel #10036 (Meredam Panas dan Suara Hujan Atap Spandek). Benchmark: Golden Article #9993.',
    hypothesis: 'Kesan AI tidak bisa dihilangkan hanya dengan memperbanyak kata santai atau slang, melainkan menuntut pemikiran arsitektural yang alami dan contoh konkret hunian nyata.',
    action: 'Terapkan 6 pilar kualitas berpikir Joko: (1) Natural thought flow yang runut, (2) Eliminasi pengulangan gagasan antarparagraf, (3) Contoh konkret situasi rumah sehari-hari (kanopi garasi berdenting saat hujan lebat, kamar lantai atas terasa memanggang di sore hari), (4) Hindari nasihat generik klise ("sesuaikan dengan kebutuhan Anda"), (5) Jangan mengarang pengalaman pribadi semu, (6) Sederhanakan bahasa teknis tanpa mengurangi akurasi sains bangunan.',
    outcome: 'Pedoman berpikir Joko diperbarui dan diserap langsung ke dalam memori Second Brain untuk draf artikel mendatang.',
    lesson: 'QUALITY OF THINKING, NOT JUST QUALITY OF WORDING. Tulisan yang berjiwa manusia lahir dari alur penalaran yang jujur, bukan formula kata santai mekanis.',
    validation: 'verified'
  },

  // 2. NADIA (Audience & Language Editor)
  {
    experience_id: 'EXP-NADIA-20261126-THOUGHT-FLOW-AND-AI-SLOP-DETECTION',
    staff_id: 'nadia',
    article_ref: '10036',
    observed_at: nowIso,
    kind: 'feedback',
    observation: 'Evaluasi keterbacaan Nadia pada artikel #10036 sempat meloloskan teks dengan skor 95/100 meskipun masih mengandung pengulangan gagasan dan kesimpulan penutup yang mekanis.',
    context: 'Kalibrasi rubrik evaluasi Nadia pasca-Owner Review #10036. Membandingkan raw manuscript Joko (7.131 chars) vs final manuscript (7.225 chars).',
    hypothesis: 'Evaluator AI cenderung terpaku pada checklist kosakata (ada/tidaknya kata sapaan "kamu", batas kata per paragraf) sehingga luput mendeteksi kekakuan pemikiran dan repetisi semantik.',
    action: 'Perluas dimensi evaluasi Nadia: (1) Evaluasi keluwesan pemikiran (thought flow flexibility), bukan sekadar kosakata, (2) Deteksi pengulangan semantik lintas paragraf (cross-paragraph semantic repetition), (3) Identifikasi kesimpulan penutup mekanis yang memaksakan kata kunci SEO, (4) Jangan jadikan skor AI detector eksternal sebagai ukuran tunggal kualitas, (5) Telaah perbedaan naskah mentah vs naskah akhir untuk melacak asal-usul kekakuan bahasa.',
    outcome: 'Nadia mengadopsi lensa evaluasi penalaran editorial yang lebih peka terhadap kekakuan struktural dan penutup klise.',
    lesson: 'Tugas editor bahasa bukan menghitung kata kunci, melainkan memastikan pembaca merasa didampingi oleh manusia berpengetahuan luas yang berbicara dengan wajar.',
    validation: 'verified'
  },

  // 3. RINA (Editorial QA & Compliance Lead)
  {
    experience_id: 'EXP-RINA-20261126-SUBSTANCE-VALUE-AND-ANTI-PADDING',
    staff_id: 'rina',
    article_ref: '10036',
    observed_at: nowIso,
    kind: 'feedback',
    observation: 'Owner mengamati adanya kecenderungan penambahan paragraf atau kalimat yang semata-mata disisipkan untuk memenuhi checklist kepatuhan (DoD/SEO) tanpa menambah nilai substansi baru.',
    context: 'Audit Gerbang A DoD pada Artikel #10036 di mana kalimat penutup dan paragraf tambahan disuntikkan untuk memenuhi aturan short paragraph dan keyword SEO.',
    hypothesis: 'Jika aturan kepatuhan ditegakkan secara mekanis tanpa menguji nilai informasi baru, artikel berisiko mengalami fenomena SEO padding yang menurunkan keterbacaan manusia.',
    action: 'Tegakkan prinsip Incremental Information Value: (1) Setiap paragraf dan sub-bab wajib memberikan nilai informasi tambahan yang nyata bagi pembaca, (2) Pertahankan kedalaman substansi dan akurasi bukti ilmiah bangunan, (3) Larang penambahan kalimat pengisi (padding) yang hanya bertujuan memenuhi checklist SEO atau regex gerbang.',
    outcome: 'Kriteria evaluasi QA Rina diperketat untuk menguji substansi intrinsik tiap paragraf sebelum memberikan stempel kelulusan.',
    lesson: 'Checklist kepatuhan adalah instrumen pengaman batas minimum, bukan alasan untuk memproduksi kalimat pengisi yang mubazir.',
    validation: 'verified'
  },

  // 4. BUDI (Media Operations Director)
  {
    experience_id: 'EXP-BUDI-20261126-VISUAL-APPLICATION-RELEVANCE',
    staff_id: 'budi',
    article_ref: '10036',
    observed_at: nowIso,
    kind: 'feedback',
    observation: 'Evaluasi Owner menyoroti perlunya peningkatan relevansi visual terhadap pembahasan naskah, penghapusan visual produk generik tanpa konteks aplikasi, dan penghilangan caption yang menyerupai prompt AI.',
    context: 'Review 5 visual Kling Image 3.0 Native pada Artikel #10036 di Staging Reader Preview.',
    hypothesis: 'Foto produk tanpa konteks arsitektur (misal: hanya gulungan insulasi) kurang memberikan nilai edukasi visual bagi pembaca yang ingin memahami cara kerja di atap rumah.',
    action: 'Terapkan 4 aturan visual Budi: (1) Tingkatkan relevansi visual terhadap sub-bab naskah secara kontekstual, (2) Prioritaskan ilustrasi penerapan material yang realistis dan informatif (misal: lapisan foil berongga di bawah reng spandek, glasswool berpelindung kawat kasa, atau busa PU semprot monolitik di bawah dek atap), (3) Hindari visual produk generik yang mengambang tanpa fungsi atau pemasangan, (4) Hilangkan caption generik yang menyerupai prompt image generation dan gantikan dengan caption editorial informatif dalam bahasa Indonesia wajar.',
    outcome: 'Standar pengarahan visual Budi dan Dimas diselaraskan dengan kebutuhan praktis pemilik rumah.',
    lesson: 'Visual RancangLoka adalah alat bantu pemecah masalah hunian (explanatory visual), bukan galeri gambar pajangan.',
    validation: 'verified'
  },

  // 5. JEFRY / JEV (Management Decision Advisor & Coordinator)
  {
    experience_id: 'EXP-JEV-20261126-CROSS-STAFF-QUALITY-COORDINATION',
    staff_id: 'jefry',
    article_ref: '10036',
    observed_at: nowIso,
    kind: 'feedback',
    observation: 'Owner menginstruksikan JEV untuk mengoordinasikan evaluasi dan pembelajaran lintas staf secara berkesinambungan serta mencegah quality gate gaming.',
    context: 'Pengawasan mutu menyeluruh (JEV Quality Supervision) pada siklus aktivasi L5 Natural Conversational dan otonomi Hermes.',
    hypothesis: 'Kualitas hasil akhir bergantung pada sinergi jujur antar-staf: riset Irwan memberi dasar fakta, Joko mengalirkan ide, Nadia menjaga kehangatan, Budi memberi kejelasan visual, dan Rina menjaga kebenaran.',
    action: 'Laksanakan peran supervisi JEV: (1) Koordinasikan evaluasi dan pembelajaran lintas staf melalui OLCI dan Second Brain existing, (2) Cegah manipulasi quality gate (quality gate gaming), (3) Catat seluruh pembelajaran berdasarkan bukti aktual dan hasil karya nyata, (4) Pertahankan standar L5 Natural Conversational dengan benchmark Golden Article #9993 tanpa membuat L6 atau modul development baru.',
    outcome: 'Koordinasi lintas staf berjalan di atas prinsip keterbukaan, akuntabilitas fakta, dan pembelajaran terus-menerus.',
    lesson: 'Otonomi sejati tidak diukur dari ketiadaan kesalahan, melainkan dari kemampuan sistem untuk belajar secara jujur dari setiap kekurangan nyata.',
    validation: 'verified'
  }
];

console.log('🚀 Distributing Owner Editorial Feedback to Second Brain...');
let count = 0;
for (const rec of records) {
  const res = recordExperience(rec);
  if (res.success) {
    count++;
    console.log(`✅ Recorded experience for ${rec.staff_id}: ${res.filePath}`);
  } else {
    console.warn(`⚠️ Failed to record experience for ${rec.staff_id}`);
  }
}
console.log(`\n🎉 Completed: ${count}/${records.length} staff experiences successfully recorded to Second Brain.`);
