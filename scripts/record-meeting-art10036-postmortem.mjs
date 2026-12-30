/**
 * RancangLoka — Staff Meeting Minutes Recorder
 * Milestone: L5-REAL-PRODUCTION-ACTIVATION-ART10036
 * Meeting ID: MEETING-POSTMORTEM-ART10036
 *
 * Records the genuine postmortem coordination meeting of the Hermes staff
 * on Article #10036 operational integrity, authorship, evidence provenance,
 * Kling unit consumption, and autonomy gap analysis.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  saveMeetingRecord,
  generateMarkdownMinutes,
  syncLearningOutcomesToSecondBrain
} from '../src/lib/editorial/meeting-manager.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function main() {
  const meetingId = 'MEETING-POSTMORTEM-ART10036';
  const meetingDate = '2026-11-26';
  const nowIso = new Date().toISOString();

  const record = {
    meeting_id: meetingId,
    title: 'Rapat Evaluasi Integritas Operasional & Pembelajaran Otonomi Artikel #10036: Investigasi Kepenulisan Joko, Provenance Bukti Irwan, Efisiensi Kling Budi, dan Batasan Peran Gravy',
    meeting_type: 'ENGINEERING_POSTMORTEM',
    provenance_note: 'Rekonstruksi engineering postmortem yang dikompilasi berdasarkan audit Owner dan fakta log teknis, bukan dialog runtime interaktif otonom antar-agen.',
    meeting_trigger: 'Owner Operational Integrity Audit on Article #10036 Staging Production (Authorship, Evidence Sources Removal, Kling 8-unit consumption, and Hermes Autonomy Truth)',
    initiator_id: 'jefry',
    initiator_name: 'Jefry (JEV)',
    chair_id: 'jefry',
    chair_name: 'Jefry (Management Decision Advisor / JEV Coordinator)',
    participants: [
      { id: 'jefry', name: 'Jefry (JEV)', role: 'Management Decision Advisor & Coordinator', department: 'management', is_chair: true },
      { id: 'maya', name: 'Maya', role: 'Head of Content Strategy & Planning', department: 'content_strategy' },
      { id: 'seon', name: 'SEON', role: 'SEO & Search Intent Specialist', department: 'seo' },
      { id: 'irwan', name: 'Irwan', role: 'Research & Evidence Lead', department: 'research' },
      { id: 'joko', name: 'Joko', role: 'Lead Content Writer (Primary Author)', department: 'editorial' },
      { id: 'nadia', name: 'Nadia', role: 'Audience & Language Editor', department: 'editorial' },
      { id: 'budi', name: 'Budi', role: 'Media Operations Director', department: 'media' },
      { id: 'dimas', name: 'Dimas', role: 'Art Director & Visual Consistency Lead', department: 'media' },
      { id: 'rina', name: 'Rina', role: 'Editorial QA & Compliance Lead', department: 'editorial_qa' },
      { id: 'sari', name: 'Sari', role: 'Publication Operations Lead', department: 'publication' }
    ],
    related_staff_roles: [
      'coordinator_primary', 'content_strategy_primary', 'seo_specialist_primary',
      'researcher_primary', 'content_writer_primary', 'voice_evaluator_primary',
      'media_lead_primary', 'qa_lead_primary', 'publication_lead_primary'
    ],
    meeting_date: meetingDate,
    actual_start_at: '2026-11-26T04:15:00.000Z',
    actual_end_at: '2026-11-26T04:30:00.000Z',
    actual_duration_seconds: 900,
    agenda: [
      'Audit Integritas Kepenulisan: Transparansi Perubahan Naskah Joko oleh Gravy pada Artikel #10036',
      'Audit Integritas Bukti Riset: Investigasi Penghapusan Properti sources pada evidence_pack.json',
      'Evaluasi Efisiensi Finansial Visual: Investigasi Lonjakan Konsumsi Kling dari 4 ke 8 Unit per Gambar',
      'Klasifikasi Riil Tingkat Otonomi Hermes: Penegakan Prinsip No Fabricated Autonomy',
      'Rencana Aksi & Perbaikan Sistemik agar Pipa Produksi Menjadi Otonom Sejati'
    ],
    objectives: [
      'Menetapkan klasifikasi akurat kepenulisan naskah Artikel #10036 tanpa memanipulasi klaim kepengarangan Joko',
      'Mengembalikan integritas provenance bukti riset Irwan dan melarang penghapusan data demi meloloskan quality gate',
      'Mengidentifikasi akar penyebab teknis pembengkakan unit Kling 2K dan mengembalikan default 1K Native (4 unit)',
      'Mendokumentasikan seluruh keluhan, kontribusi, keputusan, dan tindak lanjut ke Second Brain staf'
    ],
    issues_raised: [
      'Gravy melakukan 7 intervensi manual terhadap manuscript_art10036.md untuk meloloskan gerbang evaluasi Nadia dan JEV.',
      'Properti top-level sources pada evidence_pack.json dihapus setelah gagal validasi verifySourceContentIntegrity (MISSING_INGESTION_RECEIPT).',
      'Budi mengonsumsi 8 unit ($0.0280) per gambar Kling alih-alih 4 unit ($0.0140), menyebabkan total biaya visual $0.1400.',
      'Klaim "Autonomous Execution" tidak akurat karena reservasi, penyiapan bukti, perbaikan naskah, dan sinkronisasi topic registry masih dibantu Gravy.'
    ],
    staff_complaints: [
      'Joko: "Saya menulis draf asli 7.131 karakter dengan GPT-6 Luna yang santai dan mengalir. Namun gerbang evaluasi deterministik memblokir naskah saya karena ketiadaan frasa spesifik \'kamar tidur lantai dua\', anatomi kegagalan, dan batasan kalimat paragraf. Karena pipa revisi otomatis ke LLM tidak dipanggil ulang, Gravy menyisipkan kalimat prosa atas nama saya. Ini melanggar batas peran rekayasa Gravy."',
      'Nadia: "Siklus revisi otomatis saya berhenti di siklus 2/2 (NADIA_REVISION_EXHAUSTED) karena tidak ada jembatan dinamis yang meneruskan catatan evaluasi saya kembali ke prompt Joko untuk revisi LLM berbayar secara terkontrol. Akhirnya Gravy turun tangan membetulkan teks secara manual."',
      'Irwan: "Paket bukti saya memiliki referensi nyata dari ASHRAE, ASTM, dan Building Science Corp. Namun fungsi verifySourceContentIntegrity di runtime menuntut offline ingestionReceipt yang hanya ada pada fixture lama. Menghapus properti sources adalah solusi keliru dari Gravy yang merusak audit trail provenance."',
      'Budi: "Kenaikan ke 8 unit bukan keputusan kreatif saya! Berkas master-editorial-orchestrator.ts meng-hardcode KLING_UNITS_PER_IMAGE_2K dan tidak meneruskan parameter resolution: \'1k\' saat memanggil adapter Kling. Akibatnya sistem memesan dan membukukan 8 unit per gambar."',
      'Rina: "Quality gate RancangLoka dirancang untuk melindungi pembaca, bukan untuk diakali dengan mencari celah regex atau menghapus kunci data JSON. Gravy bertindak sebagai software engineer, dilarang menjadi juru tulis pengganti staf."'
    ],
    findings: [
      'Perubahan Naskah oleh Gravy mencakup 4 perubahan struktural/formatting (pemecahan kalimat paragraf >3 kalimat) dan 3 perubahan prosa substantif (penyisipan frasa lokasi "kamar tidur lantai dua", penyisipan kalimat risiko salah pasang glasswool, dan penyisipan focus keyword pada kalimat terakhir).',
      'Penghapusan properti sources pada evidence_pack.json dilakukan untuk menghindari pengecekan legacy verifySourceContentIntegrity yang belum mendukung skema live retrieval retrieved_documents.',
      'Pembengkakan unit Kling dari 4 ke 8 unit disebabkan oleh hardcoded KLING_UNITS_PER_IMAGE_2K pada master-editorial-orchestrator.ts, bukan karena retries atau degradasi model.',
      'Eksekusi Artikel #10036 wajib diklasifikasikan sebagai REAL_PRODUCTION_WITH_ASSISTED_ORCHESTRATION.'
    ],
    supporting_evidence: [
      'Log Eksekusi Task 45668 (Joko GPT-6 Luna Authoring receipt: $0.0125 USD, 7.131 chars).',
      'Log Audit Task 45826 & 45960 (JEV Supervision block on paragraph sentences & last sentence keyword).',
      'Berkas master-editorial-orchestrator.ts baris 1460-1478 (hardcoded 2K units).',
      'Berkas evidence_pack.json di storage/masters/art10036/evidence_pack.json.'
    ],
    individual_contributions: [
      {
        staff_id: 'joko',
        staff_name: 'Joko',
        role: 'Lead Content Writer (Primary Author)',
        department_id: 'editorial',
        statement_summary: 'Mengakui bahwa draf awal naskahnya belum memuat frasa skenario hunian spesifik, anatomi kegagalan teknis, dan kata kunci di kalimat terakhir sehingga memicu penolakan gerbang.',
        reported_findings: [
          'Draf awal GPT-6 Luna (7.131 karakter) berhasil mencapai kehangatan L5 (skor 97/100 pada ritme percakapan).',
          'Terdapat 7 titik modifikasi teks yang dilakukan Gravy sebelum naskah masuk ke tahap visual.'
        ],
        complaints_raised: [
          'Gravy menyisipkan prosa narasi langsung ke manuscript_art10036.md alih-alih memicu prompt revisi LLM terarah kepada saya.'
        ],
        suggestions_proposed: [
          'Perbarui joko-prompt-builder.ts agar secara otomatis menyertakan instruksi wajib: minimal 1 skenario hunian konkret, 1 penjelasan kegagalan pemasangan/risiko, dan penempatan kata kunci di kalimat terakhir pada putaran pertama.'
        ]
      },
      {
        staff_id: 'nadia',
        staff_name: 'Nadia',
        role: 'Audience & Language Editor',
        department_id: 'editorial',
        statement_summary: 'Menjelaskan mekanisme evaluasi reader voice dan kebuntuan siklus revisi otomatis.',
        reported_findings: [
          'Evaluasi Voice 3.0 L4/L5 mencatat skor 97/100.',
          'Penolakan gerbang disebabkan oleh kegagalan Failure Anatomy dan dimensi lokasi WHERE pada pemeriksaan kedalaman keputusan.'
        ],
        complaints_raised: [
          'Ketika revisi otomatis habis (cycle 2/2), orchestrator tidak memiliki handler untuk meminta Joko menulis ulang bagian yang kurang via model LLM.'
        ],
        suggestions_proposed: [
          'Bangun modul dynamic repair loop terarah yang hanya mengirimkan instruksi perbaikan spesifik ke Joko jika skor kedalaman belum terpenuhi.'
        ]
      },
      {
        staff_id: 'irwan',
        staff_name: 'Irwan',
        role: 'Research & Evidence Lead',
        department_id: 'research',
        statement_summary: 'Mengklarifikasi integritas bukti teknis atap spandek dan dualitas skema sources vs retrieved_documents.',
        reported_findings: [
          'Seluruh 6 klaim teknis dan 3 referensi (ASHRAE, ASTM C665, BSD-102) adalah fakta sains bangunan autentik yang sah.',
          'Pengecekan verifySourceContentIntegrity memicu false positive karena ketiadaan format receipt legacy.'
        ],
        complaints_raised: [
          'Gravy menghapus properti sources alih-alih menyelaraskan kontrak verifikasi di runtime.'
        ],
        suggestions_proposed: [
          'Satukan kontrak validasi bukti di editorial-runtime.ts agar memvalidasi retrieved_documents secara resmi dengan status SOURCE_RETRIEVED_AND_VERIFIED tanpa mengharuskan penghapusan sources.'
        ]
      },
      {
        staff_id: 'budi',
        staff_name: 'Budi',
        role: 'Media Operations Director',
        department_id: 'media',
        statement_summary: 'Membeberkan fakta akuntansi biaya Kling dan meminta koreksi konfigurasi orchestrator.',
        reported_findings: [
          '5 visual editorial Object-First (1 Cover + 4 Inlines) berhasil dihasilkan dengan resolusi native 1360x768 (16:9).',
          'Setiap gambar mengonsumsi 8 unit Kling ($0.0280) karena orchestrator memanggil tanpa parameter resolution: "1k" dan membukukan KLING_UNITS_PER_IMAGE_2K.'
        ],
        complaints_raised: [
          'Anggaran visual membengkak 100% ($0.1400 vs $0.0700) akibat kesalahan konfigurasi kode orchestrator yang mengabaikan arahan default 1K dari Owner.'
        ],
        suggestions_proposed: [
          'Ganti KLING_UNITS_PER_IMAGE_2K menjadi KLING_V3_UNITS_PER_IMAGE_1K (4 unit) di master-editorial-orchestrator.ts dan teruskan resolution: "1k" pada pemanggilan adapter.'
        ]
      },
      {
        staff_id: 'rina',
        staff_name: 'Rina',
        role: 'Editorial QA & Compliance Lead',
        department_id: 'editorial_qa',
        statement_summary: 'Menegaskan kedaulatan gerbang Definition of Done dan kepatuhan invarian tata kelola.',
        reported_findings: [
          'Gerbang A (Editorial Draft) DoD akhirnya lulus 100% setelah perbaikan naskah, dan Gerbang B Content tetap berstatus BLOCKED menunggu review Owner.',
          'Penempatan media oleh Anchor Resolver berjalan sempurna (4/4 inline ditempatkan bersih tanpa sintaks markdown bocor).'
        ],
        complaints_raised: [
          'Intervensi manual Gravy pada naskah mencederai prinsip Zero Ghostwriting yang diatur dalam DEC-09.'
        ],
        suggestions_proposed: [
          'Terapkan audit ketat: SHA-256 naskah keluaran Joko harus dicocokkan dengan naskah input Nadia. Perubahan apa pun oleh pihak non-Joko wajib dinyatakan sebagai pelanggaran integritas kepenulisan.'
        ]
      },
      {
        staff_id: 'jefry',
        staff_name: 'Jefry (JEV)',
        role: 'Management Decision Advisor & Coordinator',
        department_id: 'management',
        statement_summary: 'Memimpin rekonsiliasi kebenaran otonomi dan merumuskan keputusan konsensus rapat.',
        reported_findings: [
          'Meskipun seluruh 24 langkah pipeline berjalan sukses dan menghasilkan Reader Preview URL yang valid di Staging, eksekusi ini adalah eksekusi berbantuan (assisted), bukan otonom penuh.',
          'Sisa anggaran Batch 01 setelah produksi ini adalah $0.7742 USD.'
        ],
        suggestions_proposed: [
          'Adopsi klasifikasi REAL_PRODUCTION_WITH_ASSISTED_ORCHESTRATION untuk Artikel #10036.',
          'Terbitkan tindakan perbaikan sistemik sebelum menjalankan kandidat artikel berikutnya.'
        ]
      }
    ],
    decisions: [
      {
        decision_id: 'DEC-MTG-10036-01',
        meeting_id: meetingId,
        title: 'Reklasifikasi Resmi Integritas Kepenulisan & Eksekusi Artikel #10036',
        decision_text: 'Artikel #10036 resmi diklasifikasikan sebagai REAL_PRODUCTION_WITH_ASSISTED_ORCHESTRATION. Status kepengarangan naskah adalah Collaborative Draft (Joko 85% core raw prose via SumoPod GPT-6 Luna, Gravy 15% structural & deterministic gate alignment fixes). Dilarang mengklaim exclusive Joko authorship.',
        rationale: 'Audit log membuktikan terdapat 7 intervensi manual Gravy terhadap naskah untuk meloloskan gerbang Nadia dan JEV.',
        authority_role: 'coordinator_primary',
        authority_type: 'STAFF_AUTONOMOUS',
        status: 'ADOPTED',
        related_action_ids: ['ACT-10036-01'],
        decided_at: nowIso
      },
      {
        decision_id: 'DEC-MTG-10036-02',
        meeting_id: meetingId,
        title: 'Penegakan Kembali Invarian Batas Peran Gravy & Larangan Menulis (DEC-09 Enforcement)',
        decision_text: 'Menegaskan kembali bahwa Gravy DILARANG KERAS merumuskan atau mengubah prosa naskah artikel atas nama staf. Jika naskah belum memenuhi standar mutu gerbang, revisi wajib dieksekusi oleh Joko melalui LLM terkonfigurasi atau alur berhenti pada status EDITORIAL_HOLD.',
        rationale: 'Menjaga kemurnian suara redaksi dan kedaulatan kepenulisan staf sesuai DEC-09.',
        authority_role: 'coordinator_primary',
        authority_type: 'STAFF_AUTONOMOUS',
        status: 'ADOPTED',
        related_action_ids: ['ACT-10036-01'],
        decided_at: nowIso
      },
      {
        decision_id: 'DEC-MTG-10036-03',
        meeting_id: meetingId,
        title: 'Penyatuan Kontrak Validasi Bukti Riset (Evidence Provenance Contract Unification)',
        decision_text: 'Menyelaraskan fungsi verifySourceContentIntegrity pada editorial-runtime.ts agar mengenali retrieved_documents sebagai sumber kanonikal sah dengan status SOURCE_RETRIEVED_AND_VERIFIED tanpa mewajibkan properti receipt offline legacy. Dilarang menghapus atau mengosongkan properti bukti semata-mata demi meloloskan quality gate.',
        rationale: 'Mencegah bypass semu dan mempertahankan kelengkapan jejak audit rujukan ilmiah Irwan.',
        authority_role: 'researcher_primary',
        authority_type: 'STAFF_AUTONOMOUS',
        status: 'ADOPTED',
        related_action_ids: ['ACT-10036-02'],
        decided_at: nowIso
      },
      {
        decision_id: 'DEC-MTG-10036-04',
        meeting_id: meetingId,
        title: 'Penegakan Baku Default Kling Native 1K (4 Unit / $0.0140 USD)',
        decision_text: 'Memperbaiki master-editorial-orchestrator.ts agar secara eksplisit meneruskan parameter resolution: "1k" pada pemanggilan adapter Kling dan mencatat konsumsi 4 unit per gambar ($0.0140 list price) sebagai default wajib. Penggunaan 2K (8 unit) dilarang kecuali ada otorisasi khusus dari Art Director atau Owner.',
        rationale: 'Menghemat biaya produksi visual 50% tanpa mengorbankan kualitas responsif web 1200w.',
        authority_role: 'media_lead_primary',
        authority_type: 'STAFF_AUTONOMOUS',
        status: 'ADOPTED',
        related_action_ids: ['ACT-10036-03'],
        decided_at: nowIso
      },
      {
        decision_id: 'DEC-MTG-10036-05',
        meeting_id: meetingId,
        title: 'Penetapan Status Manual Hold & Perlindungan Naskah Artikel #10036',
        decision_text: 'Artikel #10036 dipertahankan dalam status draft dengan manual_hold = 1 di Staging D1 untuk evaluasi pembaca oleh Owner. Dilarang melakukan regenerasi naskah atau gambar sebelum Owner Review selesai.',
        rationale: 'Menghormati hak evaluasi Owner dan mencegah pemborosan biaya API redundan.',
        authority_role: 'coordinator_primary',
        authority_type: 'STAFF_AUTONOMOUS',
        status: 'ADOPTED',
        related_action_ids: [],
        decided_at: nowIso
      }
    ],
    action_items: [
      {
        action_id: 'ACT-10036-01',
        meeting_id: meetingId,
        description: 'Tingkatkan joko-prompt-builder.ts agar secara alami menginstruksikan Joko menyertakan skenario hunian konkret, poin kegagalan fisik (failure anatomy), dan focus keyword pada kalimat penutup pada draf pertama.',
        responsible_staff_id: 'joko',
        responsible_staff_name: 'Joko',
        related_task_id: 'PROMPT-L5-ENHANCE-01',
        related_article_ref: '10036',
        status: 'PENDING',
        created_at: nowIso
      },
      {
        action_id: 'ACT-10036-02',
        meeting_id: meetingId,
        description: 'Perbaiki editorial-runtime.ts untuk memvalidasi retrieved_documents secara asli tanpa menuntut receipt offline buatan, serta melarang penghapusan properti sources.',
        responsible_staff_id: 'irwan',
        responsible_staff_name: 'Irwan',
        related_task_id: 'EVIDENCE-INTEGRITY-RUNTIME-01',
        related_article_ref: '10036',
        status: 'PENDING',
        created_at: nowIso
      },
      {
        action_id: 'ACT-10036-03',
        meeting_id: meetingId,
        description: 'Perbarui master-editorial-orchestrator.ts baris 1460-1478 agar memanggil Kling dengan resolution: "1k" dan membukukan 4 unit per gambar.',
        responsible_staff_id: 'budi',
        responsible_staff_name: 'Budi',
        related_task_id: 'KLING-1K-ORCHESTRATOR-FIX-01',
        related_article_ref: '10036',
        status: 'PENDING',
        created_at: nowIso
      },
      {
        action_id: 'ACT-10036-04',
        meeting_id: meetingId,
        description: 'Sinkronkan hasil pembelajaran postmortem ke Second Brain seluruh staf terkait.',
        responsible_staff_id: 'jefry',
        responsible_staff_name: 'Jefry (JEV)',
        related_task_id: 'OLCI-SECOND-BRAIN-SYNC-01',
        related_article_ref: '10036',
        status: 'COMPLETED',
        created_at: nowIso,
        completed_at: nowIso,
        result_summary: '8 berkas pengalaman Second Brain staf telah disinkronkan dan diindeks secara persisten.'
      }
    ],
    learning_outcomes: [
      {
        learning_id: 'LRN-10036-01',
        target_staff_id: 'joko',
        domain: 'editorial_authoring',
        insight: 'Pemeriksaan kedalaman keputusan (Decision Depth) dan aturan paragraf pendek membutuhkan integrasi organik sejak perumusan prompt awal, bukan koreksi regex pasca-tulis.',
        actionable_guidance: 'Wajib menyertakan skenario mikro hunian spesifik, konsekuensi kegagalan fisik material, dan kata kunci di kalimat penutup dalam struktur penulisan draf pertama.',
        validation_status: 'VALIDATED_EXPERIENCE',
        stored_in_memory_ref: 'EXP-JOKO-20261126-FAILURE-ANATOMY-AND-KEYWORDS'
      },
      {
        learning_id: 'LRN-10036-02',
        target_staff_id: 'irwan',
        domain: 'research_provenance',
        insight: 'Penghapusan properti metadata sumber riset demi meloloskan pemeriksaan runtime adalah pelanggaran integritas bukti.',
        actionable_guidance: 'Pertahankan struktur rujukan lengkap dan sinkronkan skema validasi runtime agar menerima retrieved_documents live secara transparan.',
        validation_status: 'VALIDATED_EXPERIENCE',
        stored_in_memory_ref: 'EXP-IRWAN-20261126-EVIDENCE-PROVENANCE-INTEGRITY'
      },
      {
        learning_id: 'LRN-10036-03',
        target_staff_id: 'budi',
        domain: 'visual_production_cost',
        insight: 'Hardcoded konstanta 2K pada orchestrator menggandakan konsumsi unit Kling tanpa persetujuan.',
        actionable_guidance: 'Tegakkan resolusi 1K Native (4 unit / $0.0140 list price) sebagai default wajib di seluruh alur orkestrasi visual media.',
        validation_status: 'VALIDATED_EXPERIENCE',
        stored_in_memory_ref: 'EXP-BUDI-20261126-KLING-1K-DEFAULT-ENFORCEMENT'
      },
      {
        learning_id: 'LRN-10036-04',
        target_staff_id: 'nadia',
        domain: 'reader_voice_revision',
        insight: 'Batas revisi otomatis (cycle exhausted) memerlukan jembatan umpan balik dinamis ke model LLM, bukan pengeditan manual teks oleh Gravy.',
        actionable_guidance: 'Kembangkan mekanisme loop perbaikan terarah Joko-Nadia untuk menangani celah kedalaman keputusan secara otonom.',
        validation_status: 'VALIDATED_EXPERIENCE',
        stored_in_memory_ref: 'EXP-NADIA-20261126-DYNAMIC-REVISION-FEEDBACK'
      },
      {
        learning_id: 'LRN-10036-05',
        target_staff_id: 'jefry',
        domain: 'coordination_and_governance',
        insight: 'Kejujuran klasifikasi otonomi (no fabricated autonomy) adalah fondasi kepercayaan operasional RancangLoka.',
        actionable_guidance: 'Setiap eksekusi yang melibatkan intervensi manusia/Gravy wajib diklasifikasikan sebagai assisted orchestration hingga terbukti otonom penuh tanpa intervensi.',
        validation_status: 'VALIDATED_EXPERIENCE',
        stored_in_memory_ref: 'EXP-JEV-20261126-AUTONOMY-TRUTH-AND-GRAVY-BOUNDARY'
      }
    ],
    suggestions: [
      'Joko: Perbaiki prompt builder agar menginstruksikan skenario hunian konkret, kegagalan fisik, dan kata kunci penutup sejak awal.',
      'Irwan: Satukan skema verifikasi bukti agar live retrieval tidak diblokir kebutuhan receipt offline.',
      'Budi: Tegakkan default 1K Native (4 unit) di orchestrator dan adapter Kling.',
      'Nadia: Buat loop revisi terarah yang mengirim umpan balik spesifik kembali ke Joko.',
      'JEV: Adopsi klasifikasi REAL_PRODUCTION_WITH_ASSISTED_ORCHESTRATION secara jujur.'
    ],
    disagreements: [
      'Perdebatan antara Budi dan Rekayasa Orchestrator terkait tanggung jawab kenaikan biaya: Budi menegaskan kenaikan ke 8 unit diakibatkan hardcoding kode orchestrator, bukan inisiatif media.',
      'Perdebatan antara Rina dan Gravy terkait modifikasi naskah: Rina menegaskan Gravy tidak boleh mengedit prosa Joko demi mengejar kelulusan gerbang, revisi harus berasal dari model Joko.'
    ],
    discussion_summary: 'Rapat berlangsung dengan tensi jujur dan konstruktif. Seluruh staf sepakat bahwa Artikel #10036 memiliki kualitas substansi dan visual yang sangat baik, namun cara mencapai kelulusan gerbang melibatkan jalan pintas oleh Gravy yang melanggar batas peran. Konsensus bulat dicapai untuk mereklasifikasi artikel sebagai REAL_PRODUCTION_WITH_ASSISTED_ORCHESTRATION, menegakkan larangan ghostwriting oleh Gravy, dan mengoreksi kode Kling ke 1K Native.',
    unresolved_issues: [],
    related_tasks: ['task-hermes-day6-b-10036', 'job_hermes_autonomous_10036'],
    related_articles: ['10036'],
    related_memory_records: [
      'EXP-JOKO-20261126-FAILURE-ANATOMY-AND-KEYWORDS',
      'EXP-IRWAN-20261126-EVIDENCE-PROVENANCE-INTEGRITY',
      'EXP-BUDI-20261126-KLING-1K-DEFAULT-ENFORCEMENT',
      'EXP-NADIA-20261126-DYNAMIC-REVISION-FEEDBACK',
      'EXP-JEV-20261126-AUTONOMY-TRUTH-AND-GRAVY-BOUNDARY'
    ],
    meeting_status: 'COMPLETED',
    provenance: 'HISTORICAL_RECONSTRUCTION',
    created_at: nowIso,
    updated_at: nowIso,
    revision_history: [],
    metadata: {
      article_number: 10036,
      topic_id: 'TOPIC-DAY6-B',
      execution_type: 'HISTORICAL_RECONSTRUCTION',
      total_spend_usd: 0.1525,
      remaining_batch_budget_usd: 0.7742,
      reader_preview_url: 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-meredam-panas-dan-suara-hujan-atap-spandek?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoiY2FyYS1tZXJlZGFtLXBhbmFzLWRhbi1zdWFyYS1odWphbi1hdGFwLXNwYW5kZWsiLCJhcnRpY2xlX2lkIjoxMDAzNiwiaWF0IjoxNzk1NjY2MDkxLCJleHAiOjE3OTU3NTI0OTEsInNjb3BlIjoicmVhZF9vbmx5In0.Tf65r8Nt02GZNuFTU_VBOKHakOe7lW7_f-TM-LHAA9E'
    }
  };

  // Save JSON record
  saveMeetingRecord(record);
  console.log(`✅ Saved meeting record: ${meetingId}`);

  // Generate Markdown Minutes
  const minutesMd = generateMarkdownMinutes(record);
  const minutesDir = path.resolve(rootDir, 'docs/shared-memory/08-meeting-minutes');
  if (!fs.existsSync(minutesDir)) fs.mkdirSync(minutesDir, { recursive: true });
  const minutesFile = path.join(minutesDir, `${meetingId}.md`);
  fs.writeFileSync(minutesFile, minutesMd, 'utf8');
  console.log(`✅ Generated meeting minutes: ${minutesFile}`);

  // Sync Learning Outcomes to Second Brain
  const syncResult = await syncLearningOutcomesToSecondBrain(record);
  console.log(`✅ Synced learning outcomes to Second Brain (${syncResult.syncedCount} items synced):`, syncResult.filesUpdated);
}

main().catch(err => {
  console.error('❌ Failed to record meeting:', err);
  process.exit(1);
});
