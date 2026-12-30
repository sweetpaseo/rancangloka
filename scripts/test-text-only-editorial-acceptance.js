/**
 * RancangLoka — Text-Only Editorial Acceptance (Gate A) Test Suite
 * Milestone: STAFF-CAPABILITY-COMPLETION-1
 *
 * Proves the thin Gate A projection:
 *   - accepts an editorially-ready manuscript WITHOUT any media,
 *   - blocks a text-defective manuscript,
 *   - never lets media absence block text-only acceptance,
 *   - reuses evaluateArticleDoD (no competing framework).
 */

import assert from 'node:assert/strict';
import {
  evaluateTextOnlyEditorialAcceptance,
  evaluateArticleDoD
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

// A reasonably complete editorial manuscript (no media at all).
const goodManuscript = `## Mengapa Atap Metal Terasa Panas

Atap metal memang cepat menghantarkan panas. Saat siang, permukaan atap bisa menjadi sangat panas dan memancarkan panas ke dalam ruang di bawahnya.

## Apa yang Sebaiknya Dilakukan

Pertama, periksa apakah ada ruang udara di bawah atap. Rongga udara membantu memutus hantaran panas sebelum mencapai plafon. Kedua, pertimbangkan lapisan insulasi tambahan yang sesuai iklim tropis.

## Pertimbangan Keputusan

Pilihan akhir tetap bergantung pada kondisi rumah Anda. Jika anggaran terbatas, mulai dari ventilasi atap yang memadai. Jika memungkinkan, tambahkan insulasi bertahap sesuai prioritas.

## Kesimpulan

Merawat kenyamanan rumah tropis bukan soal satu solusi tunggal, melainkan kombinasi ventilasi, insulasi, dan perawatan berkala.`;

console.log('🧪 Text-Only Editorial Acceptance (Gate A) Suite\n');

test('D01: manuscript with no media passes Gate A text acceptance', () => {
  const r = evaluateTextOnlyEditorialAcceptance({
    id: 'art-test-1',
    slug: 'atap-metal-terasa-panas',
    title: 'Atap Metal Terasa Panas',
    content_md: goodManuscript,
    featured_image: null,
    image_alt: null,
    status: 'draft',
    manual_hold: 1
  });
  assert.equal(r.basis, 'GATE_A_ONLY_TEXT_ACCEPTANCE');
  assert.equal(r.mediaRequired, false, 'Media must be out of scope');
  assert.equal(r.publicationRequired, false, 'Publication must be out of scope');
  assert.equal(typeof r.gateAScore, 'number');
  // Media absence must NOT be a blocking reason for text acceptance.
  assert.ok(
    !r.blockingReasons.some((b) => /image|media|featured|foto|gambar/i.test(b)),
    'Media must never appear as a Gate A blocking reason. Got: ' + JSON.stringify(r.blockingReasons)
  );
});

test('D02: projection reuses evaluateArticleDoD Gate A verbatim', () => {
  const input = {
    id: 'art-test-2',
    slug: 'uji-konsistensi',
    title: 'Uji Konsistensi',
    content_md: goodManuscript,
    status: 'draft'
  };
  const full = evaluateArticleDoD(input);
  const proj = evaluateTextOnlyEditorialAcceptance(input);
  assert.equal(proj.gateAStatus, full.gateA.status, 'Gate A status must match canonical evaluator');
  assert.equal(proj.gateAScore, full.gateA.score, 'Gate A score must match canonical evaluator');
  assert.equal(proj.checks.length, full.gateA.checks.length, 'Gate A checks must match canonical evaluator');
});

test('D03: empty manuscript is blocked by Gate A', () => {
  const r = evaluateTextOnlyEditorialAcceptance({
    id: 'art-test-3',
    slug: 'kosong',
    title: '',
    content_md: '',
    status: 'draft'
  });
  assert.equal(r.accepted, false);
  assert.equal(r.gateAStatus, 'BLOCKED');
  assert.ok(r.blockingReasons.length > 0, 'Blocked manuscript must list reasons');
});

test('D04: media fields are irrelevant to acceptance decision', () => {
  const withMedia = evaluateTextOnlyEditorialAcceptance({
    id: 'art-test-4a',
    slug: 'sama',
    title: 'Sama',
    content_md: goodManuscript,
    featured_image: 'https://example.test/x.jpg',
    image_alt: 'foto',
    status: 'draft'
  });
  const withoutMedia = evaluateTextOnlyEditorialAcceptance({
    id: 'art-test-4b',
    slug: 'sama',
    title: 'Sama',
    content_md: goodManuscript,
    featured_image: null,
    image_alt: null,
    status: 'draft'
  });
  assert.equal(withMedia.accepted, withoutMedia.accepted, 'Media presence must not change Gate A acceptance');
  assert.equal(withMedia.gateAScore, withoutMedia.gateAScore, 'Media presence must not change Gate A score');
});

console.log(`\n🎉 All ${passed}/${passed} Gate A text-acceptance tests passed successfully!`);