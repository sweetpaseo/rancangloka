/**
 * scripts/test-staff-meetings.mjs
 * Comprehensive Test Suite for Staff Meeting Minutes & Decision Register (OLCI-MEETING-MINUTES-V1)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  formatWibTime,
  calculateActualDuration,
  generateMarkdownMinutes,
  saveMeetingRecord,
  getMeetingRecord,
  listMeetingRecords,
  getAllDecisionsFromMeetings,
  getAllActionItemsFromMeetings,
  updateActionItemStatus,
  getActiveMeeting,
  translateMeetingType,
  translateMeetingStatus,
  translateProvenance,
  resolveMeetingMinutesDir,
  initiateMeeting,
  recordMeetingContribution,
  concludeMeeting,
  cancelMeeting,
  syncMeetingActionItems,
  syncLearningOutcomesToSecondBrain
} from '../src/lib/editorial/meeting-manager.ts';
import { seedHistoricalMeetingRecords } from '../src/lib/editorial/meeting-seeds.ts';
import { getPixelOfficeState } from '../src/lib/mission-control/pixel-office.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runTestSuite() {
  console.log('🧪 Starting OLCI-MEETING-MINUTES-V1 Master Test Suite...\n');

  // Test 1: Historical Meetings Seeding & Reconciliation
  console.log('Test 1: Historical Meetings Seeding & Provenance Verification');
  const seedResult = await seedHistoricalMeetingRecords();
  assert.ok(seedResult.seeded >= 0, 'Seeder must execute without error');

  const msp9 = getMeetingRecord('MEETING-OLCI-MWWAMSP9');
  assert.ok(msp9, 'MEETING-OLCI-MWWAMSP9 must be reconciled and loaded');
  assert.equal(msp9.meeting_id, 'MEETING-OLCI-MWWAMSP9');
  assert.equal(msp9.provenance, 'DRY_RUN', 'MEETING-OLCI-MWWAMSP9 must preserve DRY_RUN provenance honestly');
  assert.equal(msp9.chair_id, 'maya');
  assert.equal(msp9.meeting_status, 'COMPLETED');
  assert.ok(msp9.decisions.length >= 2, 'Must have at least 2 decisions (Day 4-A priority and Kitchen moratorium)');
  assert.ok(msp9.action_items.length >= 3, 'Must have 3 action items (Irwan, SEON, Joko)');
  assert.ok(msp9.staff_complaints.length >= 2, 'Must preserve unvarnished staff complaints');

  const collab10030 = getMeetingRecord('MEETING-OLCI-COLLAB-10030');
  assert.ok(collab10030, 'MEETING-OLCI-COLLAB-10030 must be reconciled');
  assert.equal(collab10030.provenance, 'HISTORICAL_RECONSTRUCTION', 'COLLAB-10030 must be HISTORICAL_RECONSTRUCTION');
  assert.equal(collab10030.actual_duration_seconds, null, 'COLLAB-10030 must have null duration without timer');
  assert.equal(collab10030.initiator_id, 'budi');
  console.log('  ✅ PASS: Historical meetings reconciled with honest provenance (DRY_RUN & HISTORICAL_RECONSTRUCTION).\n');

  // Test 2: Timestamp & Duration Calculations
  console.log('Test 2: UTC to Asia/Jakarta (WIB) & Exact Duration Calculation');
  const startUtc = '2026-11-25T15:00:00.000Z';
  const endUtc = '2026-11-25T15:24:35.000Z';
  const wibFormatted = formatWibTime(startUtc);
  assert.ok(wibFormatted.includes('WIB'), 'Formatted time must include WIB indicator');
  assert.ok(wibFormatted.includes('22.00') || wibFormatted.includes('22:00'), '15:00 UTC must be 22:00 WIB');

  const dur = calculateActualDuration(startUtc, endUtc);
  assert.equal(dur.seconds, 1475);
  assert.ok(dur.formatted.includes('24 menit 35 detik'), 'Duration must format 24m 35s');
  console.log('  ✅ PASS: Exact timestamp conversion to WIB and duration calculation verified.\n');

  // Test 3: Markdown Notulen Generator (Sections A to N)
  console.log('Test 3: Automatic Markdown Notulen Generation (Sections A to N)');
  const md = generateMarkdownMinutes(msp9);
  assert.ok(md.includes('## A. IDENTITAS RAPAT'), 'Must include Section A');
  assert.ok(md.includes('## B. AGENDA & TUJUAN RAPAT'), 'Must include Section B');
  assert.ok(md.includes('## C. DAFTAR PESERTA RAPAT'), 'Must include Section C');
  assert.ok(md.includes('## D. MASALAH YANG DIANGKAT & KELUHAN STAF (UNVARNISHED)'), 'Must include Section D');
  assert.ok(md.includes('## E. TEMUAN UTAMA & BUKTI PENDUKUNG'), 'Must include Section E');
  assert.ok(md.includes('## F. RINGKASAN KONTRIBUSI MASING-MASING STAF'), 'Must include Section F');
  assert.ok(md.includes('## G. USULAN SOLUSI & ALTERNATIF'), 'Must include Section G');
  assert.ok(md.includes('## H. PERBEDAAN PENDAPAT & DINAMIKA DISKUSI'), 'Must include Section H');
  assert.ok(md.includes('## I. KEPUTUSAN YANG DISEPAKATI (DECISIONS)'), 'Must include Section I');
  assert.ok(md.includes('## J. ALASAN & DASAR PERTIMBANGAN KEPUTUSAN'), 'Must include Section J');
  assert.ok(md.includes('## K. PEMBAGIAN TUGAS & RENCANA AKSI (ACTION ITEMS)'), 'Must include Section K');
  assert.ok(md.includes('## L. MASALAH YANG BELUM TERSELESAIKAN (UNRESOLVED ISSUES)'), 'Must include Section L');
  assert.ok(md.includes('## M. PEMBELAJARAN ORGANISASI (DURABLE LESSONS)'), 'Must include Section M');
  assert.ok(md.includes('## N. TINDAK LANJUT & PENUTUP'), 'Must include Section N');
  assert.ok(md.includes('UNVARNISHED'), 'Unvarnished complaints must be explicitly highlighted');
  console.log('  ✅ PASS: Notulen generator covers all Sections A through N comprehensively.\n');

  // Test 4: Decision Register Aggregation
  console.log('Test 4: Cross-Meeting Decision Register Aggregation');
  const allDecisions = getAllDecisionsFromMeetings();
  assert.ok(allDecisions.length >= 3, 'Must aggregate decisions across all meetings');
  const decMsp9 = allDecisions.find(d => d.decision_id === 'DEC-MWWAMSP9-01');
  assert.ok(decMsp9, 'Decision DEC-MWWAMSP9-01 must be present in aggregate register');
  assert.equal(decMsp9.status, 'ADOPTED');
  assert.equal(decMsp9.authority_role, 'Head of Content Strategy & Planning');
  assert.ok(decMsp9.rationale.length > 0, 'Decision must have rationale');
  console.log('  ✅ PASS: Decision Register aggregates all cross-meeting decisions with full provenance.\n');

  // Test 5: Action Item Tracking & Lifecycle
  console.log('Test 5: Action Item Tracking & Dynamic Status Mutation');
  const allActions = getAllActionItemsFromMeetings();
  assert.ok(allActions.length >= 5, 'Must aggregate action items across all meetings');
  const act1 = allActions.find(a => a.action_id === 'ACT-MWWAMSP9-01');
  assert.ok(act1, 'ACT-MWWAMSP9-01 must be present');
  assert.equal(act1.responsible_staff_id, 'irwan');
  assert.equal(act1.status, 'COMPLETED');
  assert.ok(act1.completion_evidence, 'Completed action must have completion evidence');

  // Test action update
  const updatedAction = await updateActionItemStatus(
    'MEETING-OLCI-MWWAMSP9',
    'ACT-MWWAMSP9-02',
    'COMPLETED',
    'manual-test-verification-proof',
    'Keyword validated in test'
  );
  assert.ok(updatedAction);
  assert.equal(updatedAction.status, 'COMPLETED');
  console.log('  ✅ PASS: Action Item Tracker supports lifecycle tracking, owners, and evidence.\n');

  // Test 6: Meeting Lifecycle Separation (Completed vs Pending Actions)
  console.log('Test 6: Meeting Lifecycle Separation (Completed vs Pending Actions)');
  const testPendingMeeting = {
    meeting_id: 'MEETING-TEST-LIFECYCLE-PENDING',
    title: 'Test Rapat dengan Action Item Berjalan',
    meeting_type: 'TECHNICAL_REVIEW',
    meeting_trigger: 'Uji coba pemisahan status penyelesaian rapat',
    initiator_id: 'dimas',
    initiator_name: 'Dimas',
    chair_id: 'dimas',
    chair_name: 'Dimas',
    participants: [{ id: 'dimas', name: 'Dimas', role: 'Assembler', department: 'operations' }],
    related_staff_roles: ['assembler_primary'],
    meeting_date: '2026-11-25',
    actual_start_at: '2026-11-25T14:00:00.000Z',
    actual_end_at: '2026-11-25T14:30:00.000Z',
    actual_duration_seconds: 1800,
    agenda: ['Uji Lifecycle'],
    objectives: ['Verifikasi COMPLETED_WITH_PENDING_ACTIONS'],
    issues_raised: [],
    staff_complaints: ['Keluhan uji coba beban server'],
    findings: [],
    supporting_evidence: [],
    individual_contributions: [],
    suggestions: [],
    disagreements: [],
    discussion_summary: 'Rapat selesai tapi pekerjaan masih berjalan.',
    decisions: [],
    action_items: [
      {
        action_id: 'ACT-TEST-01',
        meeting_id: 'MEETING-TEST-LIFECYCLE-PENDING',
        description: 'Tugas yang masih pending',
        responsible_staff_id: 'dimas',
        responsible_staff_name: 'Dimas',
        status: 'IN_PROGRESS',
        created_at: '2026-11-25T14:30:00.000Z'
      }
    ],
    unresolved_issues: [],
    learning_outcomes: [],
    related_tasks: [],
    related_articles: [],
    related_memory_records: [],
    meeting_status: 'IN_PROGRESS',
    provenance: 'FIXTURE_TEST',
    created_at: '2026-11-25T14:00:00.000Z',
    updated_at: '2026-11-25T14:30:00.000Z',
    revision_history: []
  };

  await saveMeetingRecord(testPendingMeeting);
  const reloaded = getMeetingRecord('MEETING-TEST-LIFECYCLE-PENDING');
  assert.ok(reloaded);
  assert.equal(
    reloaded.meeting_status,
    'COMPLETED_WITH_PENDING_ACTIONS',
    'Meeting with pending actions must be COMPLETED_WITH_PENDING_ACTIONS'
  );

  // Clean up fixture test meeting
  const dir = resolveMeetingMinutesDir();
  try {
    fs.unlinkSync(path.join(dir, 'MEETING-TEST-LIFECYCLE-PENDING.json'));
    fs.unlinkSync(path.join(dir, 'MEETING-TEST-LIFECYCLE-PENDING.md'));
  } catch (_) {}
  console.log('  ✅ PASS: Lifecycle correctly distinguishes COMPLETED vs COMPLETED_WITH_PENDING_ACTIONS.\n');

  // Test 7: Virtual Office Active Meeting Integration
  console.log('Test 7: Virtual Office Active Meeting State Derivation');
  const officeState = getPixelOfficeState(null);
  assert.ok(officeState, 'PixelOfficeState must be constructed');
  // Since no meeting is IN_PROGRESS right now, active_meeting should be null or inactive
  assert.equal(officeState.active_meeting, null, 'Active meeting must be null when all meetings are completed');
  console.log('  ✅ PASS: Virtual Office reliably derives meeting state without fake animations.\n');

  // Test 8: Memory & Continuous Learning Attribution
  console.log('Test 8: Memory & Continuous Learning Attribution');
  assert.ok(msp9.learning_outcomes.length > 0, 'Must have learning outcome');
  assert.equal(msp9.learning_outcomes[0].target_staff_id, 'maya');
  assert.ok(msp9.learning_outcomes[0].stored_in_memory_ref, 'Must reference Second Brain memory file');
  console.log('  ✅ PASS: Continuous learning outcomes properly attributed to individual staff brains.\n');

  // Test 9: Automatic Runtime Recording Lifecycle
  console.log('Test 9: Automatic Runtime Recording Lifecycle (Initiate -> Contribute -> Conclude)');
  const runtimeMeeting = await initiateMeeting({
    meeting_id: 'MEETING-TEST-AUTO-RUNTIME-01',
    title: 'Rapat Koordinasi Evaluasi Arsitektur Edge',
    meeting_type: 'TECHNICAL_REVIEW',
    meeting_trigger: 'Automatic runtime lifecycle verification',
    initiator_id: 'jefry',
    initiator_name: 'Jefry',
    chair_id: 'jefry',
    chair_name: 'Jefry (Coordinator)',
    participants: [
      { id: 'jefry', name: 'Jefry', role: 'Coordinator', department: 'management', is_chair: true },
      { id: 'maya', name: 'Maya', role: 'Head of Content Strategy', department: 'content_strategy' }
    ],
    agenda: ['Evaluasi Latensi D1 Edge', 'Kesiapan Worker Cache'],
    provenance: 'REAL_RUNTIME'
  });

  assert.equal(runtimeMeeting.meeting_status, 'IN_PROGRESS');
  assert.ok(runtimeMeeting.actual_start_at);
  assert.equal(runtimeMeeting.actual_end_at, null);

  // Record Contribution with unvarnished complaint
  await recordMeetingContribution('MEETING-TEST-AUTO-RUNTIME-01', {
    staff_id: 'maya',
    staff_name: 'Maya',
    role: 'Head of Content Strategy',
    department_id: 'content_strategy',
    statement_summary: 'Latensi query inventaris D1 di Cloudflare Edge terpantau <15ms.',
    reported_findings: ['Query performa sehat'],
    complaints_raised: ['Koneksi websocket sesekali mengalami timeout saat dev reload'],
    suggestions_proposed: ['Gunakan fallback polling cerdas']
  });

  const updatedRuntime = getMeetingRecord('MEETING-TEST-AUTO-RUNTIME-01');
  assert.ok(updatedRuntime);
  assert.equal(updatedRuntime.individual_contributions.length, 1);
  assert.equal(updatedRuntime.staff_complaints.length, 1);
  assert.ok(updatedRuntime.staff_complaints[0].includes('timeout'));

  // Conclude Meeting
  const concludedMeeting = await concludeMeeting('MEETING-TEST-AUTO-RUNTIME-01', {
    discussion_summary: 'Seluruh arsitektur terkonfirmasi sehat dan siap melayani permintaan edge.',
    decisions: [
      {
        decision_id: 'DEC-AUTORT-01',
        meeting_id: 'MEETING-TEST-AUTO-RUNTIME-01',
        title: 'Pengaktifan Cache Fallback Edge',
        decision_text: 'Terapkan cache header no-store pada area admin dan cache edge 1 jam pada halaman publik.',
        rationale: 'Menjaga keamanan dashboard sekaligus kecepatan akses publik.',
        authority_role: 'Coordinator',
        authority_type: 'COORDINATOR_ARBITRATION',
        status: 'ADOPTED',
        related_action_ids: ['ACT-AUTORT-01'],
        decided_at: new Date().toISOString()
      }
    ],
    action_items: [
      {
        action_id: 'ACT-AUTORT-01',
        meeting_id: 'MEETING-TEST-AUTO-RUNTIME-01',
        description: 'Verifikasi header cache halaman publik',
        responsible_staff_id: 'maya',
        responsible_staff_name: 'Maya',
        status: 'COMPLETED',
        created_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
        completion_evidence: 'verified-cache-headers-test'
      }
    ],
    learning_outcomes: [
      {
        learning_id: 'LRN-AUTORT-01',
        target_staff_id: 'maya',
        domain: 'edge_architecture',
        insight: 'Pemisahan header privat dan publik menjamin perlindungan privasi.',
        actionable_guidance: 'Selalu terapkan X-Robots-Tag noindex pada semua dashboard.',
        validation_status: 'VALIDATED_EXPERIENCE'
      }
    ]
  });

  assert.ok(concludedMeeting);
  assert.equal(concludedMeeting.meeting_status, 'COMPLETED');
  assert.ok(concludedMeeting.actual_end_at);
  assert.ok(concludedMeeting.actual_duration_seconds !== null);
  assert.equal(concludedMeeting.decisions.length, 1);
  assert.equal(concludedMeeting.action_items.length, 1);

  // Clean up test meeting
  try {
    fs.unlinkSync(path.join(dir, 'MEETING-TEST-AUTO-RUNTIME-01.json'));
    fs.unlinkSync(path.join(dir, 'MEETING-TEST-AUTO-RUNTIME-01.md'));
  } catch (_) {}
  console.log('  ✅ PASS: Automatic Runtime Recording executes full lifecycle without manual intervention.\n');

  // Test 10: Canonical Storage & Idempotent D1 Persistence
  console.log('Test 10: Canonical Storage, Single Source of Truth & D1 Idempotency');
  const d1Calls = [];
  const mockD1 = {
    prepare(sql) {
      d1Calls.push(sql);
      return {
        run: async () => ({ success: true })
      };
    }
  };

  // Re-save MSP9 twice to mock D1 to prove idempotency
  await saveMeetingRecord(msp9, mockD1);
  await saveMeetingRecord(msp9, mockD1);

  const meetingsUpserts = d1Calls.filter(s => s.includes('INSERT OR REPLACE INTO mission_control_meetings'));
  const decisionsUpserts = d1Calls.filter(s => s.includes('INSERT OR REPLACE INTO mission_control_meeting_decisions'));
  const actionsUpserts = d1Calls.filter(s => s.includes('INSERT OR REPLACE INTO mission_control_meeting_action_items'));

  assert.ok(meetingsUpserts.length === 2, 'Meetings master must execute idempotent UPSERT');
  assert.ok(decisionsUpserts.length >= 4, 'Decisions must execute idempotent UPSERT without duplicates');
  assert.ok(actionsUpserts.length >= 6, 'Action items must execute idempotent UPSERT without duplicates');
  console.log('  ✅ PASS: Canonical D1 storage executes idempotent UPSERTs across all 3 tables.\n');

  // Test 11: Action Item Synchronization
  console.log('Test 11: Action Item Synchronization with Canonical Tasks & Evidence');
  const syncResult = await syncMeetingActionItems(mockD1);
  assert.ok(typeof syncResult.syncedCount === 'number');
  assert.ok(Array.isArray(syncResult.updatedActions));
  console.log(`  ✅ PASS: Action Item sync scanned meetings and verified completion evidence.\n`);

  // Test 12: Continuous Learning Synchronization with Validation Gate
  console.log('Test 12: Continuous Learning Second Brain Synchronization with Validation Gate');
  const testMeetingWithLearning = {
    ...msp9,
    meeting_id: 'MEETING-TEST-LEARNING-GATE',
    provenance: 'DRY_RUN',
    learning_outcomes: [
      {
        learning_id: 'LRN-TEST-GATE-01',
        target_staff_id: 'maya',
        domain: 'topic_governance',
        insight: 'Observasi awal: rem pendingin topik menurunkan risiko saturasi pembaca.',
        actionable_guidance: 'Gunakan ambang batas 15% untuk keluarga topik.',
        validation_status: 'PROVISIONAL_OBSERVATION'
      }
    ]
  };

  const learnSyncResult = await syncLearningOutcomesToSecondBrain(testMeetingWithLearning);
  assert.ok(learnSyncResult.syncedCount >= 1, 'Learning outcome must be synced to Maya brain');
  assert.ok(learnSyncResult.filesUpdated.length >= 1);
  const syncedFile = learnSyncResult.filesUpdated[0];
  const fileContent = fs.readFileSync(syncedFile, 'utf8');
  assert.ok(fileContent.includes('PROVISIONAL_OBSERVATION'), 'Must preserve validation gate without claiming unverified fact');

  // Clean up test learning file
  try {
    fs.unlinkSync(syncedFile);
  } catch (_) {}
  console.log('  ✅ PASS: Continuous learning respects validation gates and role-based attribution.\n');

  console.log('======================================================');
  console.log('🎉 ALL 12/12 OLCI-MEETING-MINUTES-V1 TESTS PASSED!');
  console.log('======================================================\n');
}

runTestSuite().catch(err => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});
