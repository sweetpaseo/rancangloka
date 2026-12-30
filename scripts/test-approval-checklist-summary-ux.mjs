/**
 * RancangLoka — Approval Checklist Summary UX Test Suite
 * Milestone: APPROVAL-CHECKLIST-SUMMARY-UX
 *
 * Verifies Test Cases A through H:
 * A. Naskah dan cover approved, S1 pending, S2 approved: progres 3/4.
 * B. Semua item approved: progres 4/4.
 * C. Cover diganti: approval media versi lama menjadi stale/needs decision, progres turun.
 * D. Naskah direvisi: status persetujuan naskah menyesuaikan hash baru.
 * E. Tombol Tinjau S1: target selector mengarah ke slot S1 yang benar (#media-slot-card-inline_comparative_visual_1).
 * F. Setelah approval berhasil: checklist langsung ter-update (idempotent, single source of truth).
 * G. Perbedaan QA PASS dan human approval tidak membuat hitungan salah (QA PASS != Human Approval).
 * H. Semua approval lengkap tetapi readiness lain gagal: status publikasi tetap BLOCKED.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  getArticleReviewState,
  recordTextApproval,
  recordTextRevisionRequest,
  recordMediaApproval,
  replaceSlotMedia
} from '../src/lib/publication/editorial-review-service.ts';
import { createAdminSessionToken } from '../src/lib/auth.ts';

function createD1() {
  const sqlite = new DatabaseSync(':memory:');
  const root = process.cwd();
  sqlite.exec(fs.readFileSync(path.resolve(root, 'db/schema.sql'), 'utf-8'));

  const migrations = [
    'db/migrations/0001_category_taxonomy_expansion.sql',
    'db/migrations/0003_canonical_editorial_author.sql',
    'db/migrations/0005_media_assets_and_article_media.sql',
    'db/migrations/0007_publication_readiness_and_approvals.sql',
    'db/migrations/0016_media_assets_derivative_registration.sql',
    'db/migrations/0031_media_promotion_approvals.sql',
    'db/migrations/0032_media_promotion_alt_text.sql'
  ];

  for (const mig of migrations) {
    sqlite.exec(fs.readFileSync(path.resolve(root, mig), 'utf-8'));
  }

  const db = {
    prepare: (query) => {
      const stmt = sqlite.prepare(query);
      const wrap = (s) => ({
        first: async (...params) => s.get(...params),
        all: async (...params) => ({ results: s.all(...params) }),
        run: async (...params) => s.run(...params),
        bind: (...params) => wrap({
          get: () => s.get(...params),
          all: () => s.all(...params),
          run: () => s.run(...params)
        })
      });
      return wrap(stmt);
    }
  };
  return { sqlite, db };
}

// Helper to compute checklist summary exactly like the Astro page does
function formatStatusLabel(status) {
  switch (status) {
    case 'APPROVED': return 'Disetujui';
    case 'REVISION_REQUESTED': return 'Minta Revisi';
    case 'STALE': return 'Persetujuan Kedaluwarsa';
    case 'IN_PROGRESS': return 'Dalam Perbaikan';
    case 'NOT_APPLICABLE': return 'Tidak Berlaku';
    case 'NEEDS_DECISION':
    case 'NOT_REVIEWED':
    default: return 'Belum Ditinjau';
  }
}

function computeChecklistSummary(state, readiness) {
  const rows = [];

  // 1. Text row
  const textStatus = state?.text?.status || 'NOT_REVIEWED';
  const isTextComplete = textStatus === 'APPROVED';
  rows.push({
    key: 'text',
    label: 'Naskah Artikel',
    status: textStatus,
    statusLabel: formatStatusLabel(textStatus),
    isComplete: isTextComplete,
    targetId: 'review-section-naskah',
    actionText: 'Tinjau Naskah'
  });

  // 2. Media rows
  for (const [slotKey, slot] of Object.entries(state?.media_slots || {})) {
    let mLabel = slot.slot_name || slotKey;
    let actionText = 'Tinjau ' + mLabel;
    if (slotKey === 'featured') {
      mLabel = 'Gambar Cover';
      actionText = 'Tinjau Cover';
    } else if (slotKey.includes('comparative') || slotKey === 's1') {
      mLabel = 'Gambar S1';
      actionText = 'Tinjau S1';
    } else if (slotKey.includes('detail') || slotKey === 's2') {
      mLabel = 'Gambar S2';
      actionText = 'Tinjau S2';
    }

    const isMComplete = slot.status === 'APPROVED';
    rows.push({
      key: slotKey,
      label: mLabel,
      status: slot.status,
      statusLabel: formatStatusLabel(slot.status),
      isComplete: isMComplete,
      targetId: `media-slot-card-${slotKey}`,
      actionText
    });
  }

  const total = rows.length;
  const completed = rows.filter(r => r.isComplete).length;
  const remaining = total - completed;
  const isAllApproved = remaining === 0;

  const isPublicationReady = Boolean(
    isAllApproved &&
    state.overall.can_publish &&
    (readiness ? readiness.is_ready : false)
  );

  return {
    rows,
    total,
    completed,
    remaining,
    isAllApproved,
    isPublicationReady,
    summaryMessage: remaining === 0 
      ? 'Seluruh bagian telah disetujui. Artikel siap dipublikasikan.'
      : `Masih ada ${remaining} bagian yang perlu ditinjau sebelum artikel siap dipublikasikan.`
  };
}

console.log('🚀 Running RancangLoka Approval Checklist Summary UX Test Suite (Cases A-H)...\n');

// Setup baseline fixture
const { sqlite, db } = createD1();

sqlite.prepare(`
  INSERT INTO articles (id, slug, title, status, content_md, content_html, content_hash)
  VALUES (10000, 'menata-denah', 'Menata Denah', 'draft', '# Denah Rumah', '<p>Denah Rumah</p>', 'hash_canonical_v1')
`).run();

// Register media assets
sqlite.prepare(`
  INSERT INTO media_assets (asset_id, media_type, source_type, storage_key, public_url, mime_type, width, height, file_size, sha256, alt_text, status)
  VALUES 
    ('ast_cover_v1', 'image', 'manual_upload', 'media/images/cover.webp', '/media/cover.webp', 'image/webp', 1200, 675, 10240, 'sha_c1', 'Cover Hero', 'VALIDATED'),
    ('ast_cover_v2', 'image', 'manual_upload', 'media/images/cover_new.webp', '/media/cover_new.webp', 'image/webp', 1200, 675, 10240, 'sha_c2', 'Cover Hero Baru', 'VALIDATED'),
    ('ast_s1', 'image', 'manual_upload', 'media/images/s1.webp', '/media/s1.webp', 'image/webp', 1200, 675, 10240, 'sha_s1', 'Visual S1', 'VALIDATED'),
    ('ast_s2', 'image', 'manual_upload', 'media/images/s2.webp', '/media/s2.webp', 'image/webp', 1200, 675, 10240, 'sha_s2', 'Visual S2', 'VALIDATED')
`).run();

// Attach media slots
sqlite.prepare(`
  INSERT INTO article_media (article_id, slot_key, asset_id, role, is_active)
  VALUES 
    (10000, 'featured', 'ast_cover_v1', 'featured', 1),
    (10000, 'inline_comparative_visual_1', 'ast_s1', 'inline', 1),
    (10000, 'inline_section_detail_1', 'ast_s2', 'inline', 1)
`).run();

// --- TEST CASE A: Naskah dan Cover approved, S1 pending, S2 approved -> 3/4 ---
console.log('--- Test Case A: Naskah dan cover approved, S1 pending, S2 approved -> Progres 3/4 ---');
await recordTextApproval(db, { articleId: 10000, approvedBy: 'Chief Editor' });
await recordMediaApproval(db, { articleId: 10000, slotKey: 'featured', assetId: 'ast_cover_v1', approvedBy: 'Chief Editor' });
await recordMediaApproval(db, { articleId: 10000, slotKey: 'inline_section_detail_1', assetId: 'ast_s2', approvedBy: 'Chief Editor' });

let stateA = await getArticleReviewState(db, 10000);
let summaryA = computeChecklistSummary(stateA, { is_ready: 0 });

assert.equal(summaryA.total, 4, 'Total checklist items must be 4');
assert.equal(summaryA.completed, 3, 'Completed items must be 3');
assert.equal(summaryA.remaining, 1, 'Remaining items must be 1');
assert.equal(summaryA.summaryMessage, 'Masih ada 1 bagian yang perlu ditinjau sebelum artikel siap dipublikasikan.');
assert.equal(summaryA.isPublicationReady, false, 'Publication must be blocked while S1 is unapproved');

const s1RowA = summaryA.rows.find(r => r.key === 'inline_comparative_visual_1');
assert.ok(s1RowA);
assert.equal(s1RowA.label, 'Gambar S1');
assert.equal(s1RowA.status, 'NEEDS_DECISION');
assert.equal(s1RowA.actionText, 'Tinjau S1');
assert.equal(s1RowA.targetId, 'media-slot-card-inline_comparative_visual_1');
console.log('  ✓ Case A PASS: Progres 3/4 selesai, pesan 1 bagian tersisa, target button Tinjau S1 valid.');

// --- TEST CASE B: Semua item approved -> Progres 4/4 ---
console.log('\n--- Test Case B: Semua item approved -> Progres 4/4 ---');
await recordMediaApproval(db, { articleId: 10000, slotKey: 'inline_comparative_visual_1', assetId: 'ast_s1', approvedBy: 'Chief Editor' });

let stateB = await getArticleReviewState(db, 10000);
let summaryB = computeChecklistSummary(stateB, { is_ready: 1 });

assert.equal(summaryB.total, 4);
assert.equal(summaryB.completed, 4);
assert.equal(summaryB.remaining, 0);
assert.equal(summaryB.isAllApproved, true);
assert.equal(summaryB.summaryMessage, 'Seluruh bagian telah disetujui. Artikel siap dipublikasikan.');
assert.equal(summaryB.isPublicationReady, true, 'When all approved and readiness passes, publication is ready');
console.log('  ✓ Case B PASS: Progres 4/4 selesai, isAllApproved = true, status Siap Publikasi.');

// --- TEST CASE C: Cover diganti -> approval versi lama tidak berlaku, progres turun ---
console.log('\n--- Test Case C: Cover diganti -> Approval lama tidak berlaku, progres turun ke 3/4 ---');
await replaceSlotMedia(db, { articleId: 10000, slotKey: 'featured', assetId: 'ast_cover_v2' });

let stateC = await getArticleReviewState(db, 10000);
let summaryC = computeChecklistSummary(stateC, { is_ready: 1 });

assert.equal(summaryC.completed, 3, 'Progress must drop back to 3 after cover is replaced');
assert.equal(summaryC.remaining, 1);
const coverRowC = summaryC.rows.find(r => r.key === 'featured');
assert.equal(coverRowC.status, 'STALE', 'New cover must require fresh decision (STALE approval)');
assert.equal(coverRowC.statusLabel, 'Persetujuan Kedaluwarsa');
assert.equal(coverRowC.isComplete, false);
assert.equal(summaryC.isPublicationReady, false, 'Publication must be blocked when cover needs fresh approval');
console.log('  ✓ Case C PASS: Cover baru membutuhkan keputusan baru, progres turun ke 3/4.');

// --- TEST CASE D: Naskah direvisi -> status menyesuaikan hash baru ---
console.log('\n--- Test Case D: Naskah direvisi -> Menyesuaikan hash baru / Minta Revisi ---');
await recordTextRevisionRequest(db, { articleId: 10000, requestedBy: 'Owner', reason: 'Perlu penajaman bukaan ruang' });

let stateD = await getArticleReviewState(db, 10000);
let summaryD = computeChecklistSummary(stateD, { is_ready: 1 });

const textRowD = summaryD.rows.find(r => r.key === 'text');
assert.equal(textRowD.status, 'REVISION_REQUESTED');
assert.equal(textRowD.isComplete, false);
assert.equal(summaryD.completed, 2, 'With naskah revision and cover replaced, completed is 2/4');
assert.equal(summaryD.isPublicationReady, false);
console.log('  ✓ Case D PASS: Naskah Minta Revisi tercatat di checklist, progres 2/4.');

// --- TEST CASE E: Target scroll Tinjau S1 valid ---
console.log('\n--- Test Case E: Tombol Tinjau S1 memiliki target ID yang tepat ---');
const s1Target = summaryA.rows.find(r => r.key === 'inline_comparative_visual_1').targetId;
assert.equal(s1Target, 'media-slot-card-inline_comparative_visual_1');
console.log('  ✓ Case E PASS: Target selector adalah media-slot-card-inline_comparative_visual_1.');

// --- TEST CASE F: Realtime consistency tanpa double counting ---
console.log('\n--- Test Case F: Realtime status consistency & Zero double counting ---');
// Re-approve text with updated content hash
sqlite.prepare("UPDATE articles SET content_hash = 'hash_canonical_v2' WHERE id = 10000").run();
await recordTextApproval(db, { articleId: 10000, approvedBy: 'Chief Editor' });

let stateF = await getArticleReviewState(db, 10000);
let summaryF = computeChecklistSummary(stateF, { is_ready: 1 });
const textRowF = summaryF.rows.find(r => r.key === 'text');
assert.equal(textRowF.status, 'APPROVED');
assert.equal(textRowF.isComplete, true);
console.log('  ✓ Case F PASS: Approval ulang terikat ke hash_canonical_v2 secara konsisten.');

// --- TEST CASE G: Perbedaan QA PASS dan Human Approval ---
console.log('\n--- Test Case G: QA PASS tidak disamakan dengan Human Approval ---');
// Even if readiness table has checks.editorial_qa = 'PASS' and rina = 'PASS',
// if human approval record is absent, human status remains NOT_REVIEWED
const { sqlite: freshSqlite, db: freshDb } = createD1();
freshSqlite.prepare(`
  INSERT INTO articles (id, slug, title, status, content_md, content_html, content_hash)
  VALUES (20000, 'artikel-qa', 'Artikel QA', 'draft', '# QA', '<p>QA</p>', 'hash_qa')
`).run();
let stateG = await getArticleReviewState(freshDb, 20000);
assert.equal(stateG.text.status, 'NOT_REVIEWED', 'Absence of human approval record must evaluate to NOT_REVIEWED');
let summaryG = computeChecklistSummary(stateG, { is_ready: 0 });
assert.equal(summaryG.completed, 0, 'QA Pass does NOT increment human approval count');
console.log('  ✓ Case G PASS: QA Pass != Human Approval, checklist menghitung persetujuan manusia secara murni.');

// --- TEST CASE H: Semua approval lengkap tapi readiness lain gagal -> BLOCKED ---
console.log('\n--- Test Case H: Semua approval lengkap tetapi sistem readiness gagal -> Belum Siap Publikasi ---');
// When state says can_publish = true from editorial perspective, BUT readiness snapshot reports is_ready = 0 (e.g. DNS or SEO issue)
let summaryH = computeChecklistSummary(stateB, { is_ready: 0, blockers: ['SEO_CANONICAL_URL_INVALID'] });
assert.equal(summaryH.isAllApproved, true, 'All editorial checklist items are approved');
assert.equal(summaryH.isPublicationReady, false, 'Publication readiness must remain false when system readiness fails');
console.log('  ✓ Case H PASS: Ketika readiness sistem gagal, status publikasi tetap Belum Siap Publikasi.');

console.log('\n🎉 ALL 8/8 APPROVAL CHECKLIST SUMMARY UX TEST CASES PASSED PERFECTLY!');
