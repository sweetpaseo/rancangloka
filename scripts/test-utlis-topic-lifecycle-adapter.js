/**
 * RancangLoka — UTLIS Thin Adapter Test Suite (UTLIS-ADAPTER-V1)
 * Milestone: STAFF-CAPABILITY-COMPLETION-1
 *
 * Deterministic, zero-network, zero-DB. Proves the thin runtime adapter composes
 * the existing UTLIS contracts + duplicate-prevention engine correctly and fails
 * closed on every governance boundary.
 */

import assert from 'node:assert/strict';
import {
  evaluateTopicDispatchEligibility,
  guardTopicTransition,
  screenTopicForDispatch,
  guardOwnerTopicPreservation,
  evaluateTopicDispatchGate
} from '../src/lib/editorial/topic-lifecycle-adapter.ts';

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

console.log('🧪 UTLIS Thin Adapter Suite (UTLIS-ADAPTER-V1)\n');

test('U01: dispatchable status is eligible', () => {
  const r = evaluateTopicDispatchEligibility('READY_FOR_RESEARCH');
  assert.equal(r.verdict, 'ELIGIBLE');
  assert.equal(r.eligible, true);
});

test('U02: terminal status is blocked', () => {
  const r = evaluateTopicDispatchEligibility('PUBLISHED');
  assert.equal(r.verdict, 'BLOCKED_TERMINAL');
  assert.equal(r.eligible, false);
});

test('U03: already-in-flight status is blocked', () => {
  const r = evaluateTopicDispatchEligibility('IN_WRITING');
  assert.equal(r.verdict, 'BLOCKED_IN_FLIGHT');
  assert.equal(r.eligible, false);
});

test('U04: non-dispatchable status is blocked', () => {
  const r = evaluateTopicDispatchEligibility('DISCOVERED');
  assert.equal(r.verdict, 'BLOCKED_NOT_DISPATCHABLE');
  assert.equal(r.eligible, false);
});

test('U05: text-only cannot touch production scope', () => {
  const r = evaluateTopicDispatchEligibility('READY_FOR_RESEARCH', {
    environmentScope: 'production',
    textOnly: true
  });
  assert.equal(r.verdict, 'BLOCKED_PRODUCTION_SCOPE_VIOLATION');
  assert.equal(r.eligible, false);
});

test('U06: legal transition accepted by canonical state machine', () => {
  const r = guardTopicTransition('READY_FOR_RESEARCH', 'IN_RESEARCH');
  assert.equal(r.legal, true);
});

test('U07: illegal transition rejected', () => {
  const r = guardTopicTransition('PUBLISHED', 'IN_WRITING');
  assert.equal(r.legal, false);
});

test('U08: duplicate of an existing published slug is blocked', () => {
  const corpus = [
    {
      topicId: 't-001',
      title: 'Kusen Aluminium vs uPVC untuk Rumah Tropis',
      slug: 'kusen-aluminium-vs-upvc-untuk-rumah-tropis',
      focusKeyword: 'kusen aluminium vs upvc',
      searchIntent: 'Informational',
      contentAngle: 'comparison',
      status: 'published',
      articleUid: 'uid-001'
    }
  ];
  const r = screenTopicForDispatch(
    {
      title: 'Kusen Aluminium vs uPVC untuk Rumah Tropis',
      slug: 'kusen-aluminium-vs-upvc-untuk-rumah-tropis',
      focus_keyword: 'kusen aluminium vs upvc',
      screening_stage: 'PRE_DISPATCH'
    },
    corpus
  );
  assert.equal(r.allowed, false, 'Exact duplicate must be blocked. Got: ' + r.summary);
});

test('U09: genuinely new topic against corpus is allowed', () => {
  const corpus = [
    {
      topicId: 't-001',
      title: 'Kusen Aluminium vs uPVC untuk Rumah Tropis',
      slug: 'kusen-aluminium-vs-upvc-untuk-rumah-tropis',
      focusKeyword: 'kusen aluminium vs upvc',
      searchIntent: 'Informational',
      contentAngle: 'comparison',
      status: 'published',
      articleUid: 'uid-001'
    }
  ];
  const r = screenTopicForDispatch(
    {
      title: 'Cara Merawat Taman Vertikal di Balkon Sempit',
      slug: 'cara-merawat-taman-vertikal-balkon-sempit',
      focus_keyword: 'taman vertikal balkon',
      screening_stage: 'PRE_DISPATCH'
    },
    corpus
  );
  assert.equal(r.allowed, true, 'Novel topic must be allowed. Got: ' + r.summary);
});

test('U10: Owner topic preserved verbatim => preserved', () => {
  const r = guardOwnerTopicPreservation({
    expectedTopic: 'Atap Metal Terasa Panas',
    expectedFocusKeyword: 'atap metal panas',
    actualTopic: 'Atap Metal Terasa Panas',
    actualFocusKeyword: 'atap metal panas'
  });
  assert.equal(r.preserved, true);
  assert.equal(r.code, 'TOPIC_PRESERVED');
});

test('U11: Owner topic silently replaced => MUTATION violation', () => {
  const r = guardOwnerTopicPreservation({
    expectedTopic: 'Atap Metal Terasa Panas',
    expectedFocusKeyword: 'atap metal panas',
    actualTopic: 'Atap Metal vs Genteng',
    actualFocusKeyword: 'atap metal panas'
  });
  assert.equal(r.preserved, false);
  assert.equal(r.code, 'TOPIC_MUTATION_VIOLATION');
});

test('U12: Owner keyword silently replaced => MUTATION violation', () => {
  const r = guardOwnerTopicPreservation({
    expectedTopic: 'Atap Metal Terasa Panas',
    expectedFocusKeyword: 'atap metal panas',
    actualTopic: 'Atap Metal Terasa Panas',
    actualFocusKeyword: 'atap seng panas'
  });
  assert.equal(r.preserved, false);
  assert.equal(r.code, 'TOPIC_MUTATION_VIOLATION');
});

test('U13: combined gate allows an eligible, legal, novel, preserved topic', () => {
  const r = evaluateTopicDispatchGate({
    ownerTopic: 'Atap Metal Terasa Panas',
    ownerFocusKeyword: 'atap metal panas',
    currentStatus: 'READY_FOR_RESEARCH',
    targetStatus: 'IN_RESEARCH',
    environmentScope: 'local',
    textOnly: true,
    readOnlyCorpus: []
  });
  assert.equal(r.allowed, true);
  assert.equal(r.code, 'UTLIS_DISPATCH_ALLOWED');
});

test('U14: combined gate blocks production scope for text-only', () => {
  const r = evaluateTopicDispatchGate({
    ownerTopic: 'Atap Metal Terasa Panas',
    ownerFocusKeyword: 'atap metal panas',
    currentStatus: 'READY_FOR_RESEARCH',
    environmentScope: 'production',
    textOnly: true,
    readOnlyCorpus: []
  });
  assert.equal(r.allowed, false);
  assert.equal(r.code, 'UTLIS_NOT_ELIGIBLE');
});

test('U15: combined gate blocks an illegal transition', () => {
  const r = evaluateTopicDispatchGate({
    ownerTopic: 'Atap Metal Terasa Panas',
    ownerFocusKeyword: 'atap metal panas',
    currentStatus: 'READY_FOR_RESEARCH',
    targetStatus: 'PUBLISHED',
    environmentScope: 'local',
    textOnly: true,
    readOnlyCorpus: []
  });
  assert.equal(r.allowed, false);
  assert.equal(r.code, 'UTLIS_ILLEGAL_TRANSITION');
});

test('U16: combined gate blocks a duplicate', () => {
  const corpus = [
    {
      topicId: 't-dup',
      title: 'Atap Metal Terasa Panas',
      slug: 'atap-metal-terasa-panas',
      focusKeyword: 'atap metal panas',
      searchIntent: 'Informational',
      contentAngle: 'problem-solving',
      status: 'published',
      articleUid: 'uid-dup'
    }
  ];
  const r = evaluateTopicDispatchGate({
    ownerTopic: 'Atap Metal Terasa Panas',
    ownerFocusKeyword: 'atap metal panas',
    currentStatus: 'READY_FOR_RESEARCH',
    targetStatus: 'IN_RESEARCH',
    environmentScope: 'local',
    textOnly: true,
    readOnlyCorpus: corpus
  });
  assert.equal(r.allowed, false);
  assert.equal(r.code, 'UTLIS_DUPLICATE_BLOCKED');
});

test('U17: adapter is DB-free — no production mutation on screening', () => {
  // Calling screening with an empty corpus must not throw and must not require D1.
  const r = screenTopicForDispatch(
    { title: 'Topik Baru', focus_keyword: 'topik baru', screening_stage: 'PRE_DISPATCH' },
    []
  );
  assert.equal(typeof r.allowed, 'boolean');
});

console.log(`\n🎉 All ${passed}/${passed} UTLIS adapter tests passed successfully!`);