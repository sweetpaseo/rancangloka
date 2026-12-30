/**
 * RancangLoka — Mock Media Promotion Isolation Test
 * Milestone: STAFF-CAPABILITY-COMPLETION-1
 *
 * Proves that EXPLICIT MOCK / PLACEHOLDER media can never satisfy publication
 * readiness (Gate B) — i.e. cannot be promoted, bound, or published as a genuine
 * production asset. Reuses the canonical Article DoD Gate B guard (no new system).
 *
 * Deterministic, zero-network, zero-DB.
 */

import assert from 'node:assert/strict';
import {
  evaluateArticleDoD,
  evaluateTextOnlyEditorialAcceptance
} from '../src/lib/editorial/article-definition-of-done.ts';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log('  ✅ PASS: ' + name);
    passed++;
  } catch (err) {
    console.error('  ❌ FAIL: ' + name);
    console.error('     ' + (err && err.message ? err.message : err));
    throw err;
  }
}

const goodManuscript = `## Pendahuluan

Atap metal menghantarkan panas dengan cepat pada siang hari.

## Pembahasan

Rongga udara di bawah atap membantu memutus hantaran panas sebelum mencapai plafon rumah.

## Pertimbangan

Pilihan akhir bergantung pada kondisi rumah dan prioritas pemilik.

## Kesimpulan

Kombinasi ventilasi dan insulasi yang tepat menjaga kenyamanan rumah tropis.`;

function baseInput(overrides = {}) {
  return {
    id: 90001,
    slug: 'uji-mock-media',
    title: 'Uji Mock Media',
    content_md: goodManuscript,
    key_takeaways: ['Poin 1', 'Poin 2', 'Poin 3'],
    faqs: [
      { q: 'Apa itu atap metal?', a: 'Penutup atap dari lembaran logam.' },
      { q: 'Mengapa panas?', a: 'Karena konduktivitas logam tinggi.' },
      { q: 'Solusinya?', a: 'Ventilasi dan insulasi.' }
    ],
    status: 'draft',
    manual_hold: 1,
    ...overrides
  };
}

console.log('🧪 Mock Media Promotion Isolation Suite\n');

test('M01: an SVG placeholder cover cannot satisfy Gate B cover requirement', () => {
  const r = evaluateArticleDoD(baseInput({
    featured_image: '/media/placeholder-cover.svg',
    approved_photos: { cover_approved: false, inline_approved_count: 3, total_inline_slots: 3 }
  }));
  assert.equal(r.gateB.status, 'BLOCKED', 'Gate B must be BLOCKED for an SVG placeholder cover');
  assert.ok(
    r.gateB.blockingReasons.some((b) => b.includes('MISSING_APPROVED_COVER_PHOTO')),
    'Must block with MISSING_APPROVED_COVER_PHOTO'
  );
});

test('M02: a "placeholder" URL cannot satisfy Gate B cover requirement', () => {
  const r = evaluateArticleDoD(baseInput({
    featured_image: 'https://example.test/placeholder-cover.jpg',
    approved_photos: { cover_approved: false, inline_approved_count: 3, total_inline_slots: 3 }
  }));
  assert.equal(r.gateB.status, 'BLOCKED');
  assert.ok(r.gateB.blockingReasons.some((b) => b.includes('MISSING_APPROVED_COVER_PHOTO')));
});

test('M03: an "editorial-desk" fallback image cannot satisfy Gate B', () => {
  const r = evaluateArticleDoD(baseInput({
    featured_image: '/media/editorial-desk-fallback.jpg',
    approved_photos: { cover_approved: false, inline_approved_count: 3, total_inline_slots: 3 }
  }));
  assert.equal(r.gateB.status, 'BLOCKED');
  assert.ok(r.gateB.blockingReasons.some((b) => b.includes('MISSING_APPROVED_COVER_PHOTO')));
});

test('M04: zero approved inline photos blocks Gate B even with a cover', () => {
  const r = evaluateArticleDoD(baseInput({
    featured_image: '/media/genuine-cover.jpg',
    approved_photos: { cover_approved: true, inline_approved_count: 0, total_inline_slots: 3 }
  }));
  assert.equal(r.gateB.status, 'BLOCKED');
  assert.ok(r.gateB.blockingReasons.some((b) => b.includes('INSUFFICIENT_INLINE_PHOTOS')));
});

test('M05: mock media NEVER affects text-only editorial acceptance (Gate A)', () => {
  const withMock = evaluateTextOnlyEditorialAcceptance(baseInput({
    featured_image: '/media/placeholder-cover.svg',
    approved_photos: { cover_approved: false, inline_approved_count: 0, total_inline_slots: 3 }
  }));
  const withoutMedia = evaluateTextOnlyEditorialAcceptance(baseInput({
    featured_image: null,
    approved_photos: { cover_approved: false, inline_approved_count: 0, total_inline_slots: 3 }
  }));
  // Text acceptance is media-independent, and mock media in particular cannot promote it.
  assert.equal(withMock.accepted, withoutMedia.accepted);
  assert.equal(withMock.gateAScore, withoutMedia.gateAScore);
  assert.equal(withMock.mediaRequired, false);
});

test('M06: publication readiness is FALSE while only mock media exists', () => {
  const r = evaluateArticleDoD(baseInput({
    featured_image: '/media/placeholder-cover.svg',
    approved_photos: { cover_approved: false, inline_approved_count: 0, total_inline_slots: 3 }
  }));
  assert.equal(r.summary.isPublicationReady, false, 'Mock media must never yield publication readiness');
  assert.equal(r.summary.isPublicationContentReady, false);
});

console.log(`\n🎉 All ${passed}/${passed} mock-media isolation tests passed successfully!`);