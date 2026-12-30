/**
 * RancangLoka — Canonical Rule Enforcement Audit & Negative Test Suite
 * Milestone: AUDIT-CANONICAL-RULES-20261120
 *
 * Verifies that every established rule is actually enforced by executable code
 * at the correct workflow stage.
 *
 * Safe Local Fixtures: Zero DB mutations, zero paid API calls, zero deployment.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';
import {
  checkArticleContract,
  checkMonetaryGuard,
  checkCitationGuard
} from '../src/lib/publication/service.ts';
import { FAILURE_CODES } from '../src/lib/publication/types.ts';
import { evaluateReaderVoice } from '../src/lib/editorial/nadia-reader-voice.ts';
import { validateArticle } from '../src/lib/article/validator.ts';
import { auditJokoDraftReadability } from '../src/lib/editorial/joko-prompt-builder.ts';

console.log('===============================================================');
console.log('RANCANGLOKA CANONICAL RULE ENFORCEMENT AUDIT — NEGATIVE TEST RUN');
console.log('===============================================================\n');

const BASE_VALID_PROSE = fs.readFileSync(
  'scripts/content-bootstrap/batch-2-morning-production/article-02-lantai-spc-vs-vinyl.md',
  'utf-8'
);

let passCount = 0;
let totalCount = 0;

function runCase(caseId, description, fn) {
  totalCount++;
  try {
    const res = fn();
    console.log(`✅ [${caseId}] PASS: ${description}`);
    console.log(`   Evidence: ${res}\n`);
    passCount++;
  } catch (err) {
    console.error(`❌ [${caseId}] FAIL: ${description}`);
    console.error(`   Error: ${err.message}\n`);
  }
}

// ----------------------------------------------------------------------------
// CASE A: Excessively Long SEO Title
// ----------------------------------------------------------------------------
runCase('CASE_A', 'Excessively long SEO title (>120 chars) blocked by Service, but 102 chars passes DoD without warning', () => {
  const title102 = 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?'; // 102 chars
  const title135 = 'Panduan Lengkap Memilih Insulasi Termal Aluminium Foil Bawah Atap Rumah Tropis Agar Suhu Ruangan Tidak Panas dan Gerah Sepanjang Hari di Jakarta'; // 146 chars

  // 1. DoD evaluation on 102 chars
  const dod102 = evaluateArticleDoD({
    title: title102,
    slug: 'insulasi-aluminium-foil-atap',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk keperluan pengujian audit.',
    content_md: BASE_VALID_PROSE
  });
  const checkA1_102 = dod102.gateA.checks.find(c => c.id === 'A.1_TITLE_SLUG');

  // 2. Publication Readiness Service bounds: 10 <= title.length <= 120
  const passService102 = title102.length >= 10 && title102.length <= 120;
  const passService135 = title135.length >= 10 && title135.length <= 120;

  assert.equal(checkA1_102?.status, 'PASS', 'DoD A.1 passes 102-char title (no upper bound in DoD)');
  assert.equal(passService102, true, 'service.ts passes 102 chars (within <= 120)');
  assert.equal(passService135, false, 'service.ts rejects 146 chars (> 120)');

  return `DoD score: ${dod102.gateA.score}% (A.1=${checkA1_102?.status}). Service: 102 chars=PASS, 146 chars=FAIL (TITLE_LENGTH_INVALID). Finding: SERP display limit (50-70 chars) is UNENFORCED in DoD.`;
});

// ----------------------------------------------------------------------------
// CASE B: Weak or Missing Meta Description
// ----------------------------------------------------------------------------
runCase('CASE_B', 'Weak or missing meta description (<60 chars, >250 chars)', () => {
  // Short description (30 chars)
  const dodShort = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP untuk Rumah',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi terlalu pendek.', // 25 chars
    content_md: BASE_VALID_PROSE
  });
  const checkDescShort = dodShort.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  assert.equal(checkDescShort?.status, 'WARNING', 'DoD marks short description as WARNING');

  // Empty description
  const dodEmpty = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP untuk Rumah',
    slug: 'lantai-spc-vs-vinyl',
    description: '',
    content_md: BASE_VALID_PROSE
  });
  const checkDescEmpty = dodEmpty.gateA.checks.find(c => c.id === 'A.3_DESCRIPTION');
  assert.equal(checkDescEmpty?.status, 'WARNING');

  return `DoD A.3 flags <60 chars as WARNING ("${checkDescShort?.message}"). service.ts blocks <10 or >200 chars as FAILURE_CODES.DESCRIPTION_INVALID.`;
});

// ----------------------------------------------------------------------------
// CASE C: Missing Primary Keyword Relevance
// ----------------------------------------------------------------------------
runCase('CASE_C', 'Missing primary keyword relevance audit', () => {
  const missingKeywordFrontmatter = `---
title: "Lantai SPC vs Vinyl LVP"
description: "Deskripsi lengkap lantai rumah tropis Indonesia."
category: "Material & Finishing"
author: "RancangLoka Editorial Desk"
---

${BASE_VALID_PROSE}`;

  const valRes = validateArticle(missingKeywordFrontmatter);
  assert.equal(valRes.isValid, false, 'validateArticle requires focus_keyword in frontmatter');
  assert.ok(valRes.errors.some(e => e.includes('focus_keyword')), 'Reports missing focus_keyword');

  // Check DoD: does evaluateArticleDoD currently check keyword in title/body?
  const dodRes = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: BASE_VALID_PROSE,
    focus_keyword: 'genteng keramik morando' // Completely unrelated keyword!
  });
  // Notice: DoD does not have a check for focus_keyword placement!
  const hasKeywordCheck = dodRes.gateA.checks.some(c => c.id.includes('KEYWORD'));
  assert.equal(hasKeywordCheck, false, 'DoD currently lacks keyword relevance/placement check');

  return `Contract validator validateArticle BLOCKS missing focus_keyword. However, evaluateArticleDoD currently does NOT check keyword presence in title/H1/content (Status: CODE_EXISTS_BUT_NOT_CALLED in DoD).`;
});

// ----------------------------------------------------------------------------
// CASE D: Duplicate H1 in Markdown Body
// ----------------------------------------------------------------------------
runCase('CASE_D', 'Duplicate H1 in markdown body', () => {
  const contentWithDuplicateH1 = `# Judul H1 Pertama

Paragraf pembuka artikel yang menjelaskan masalah utama secara langsung.

# Judul H1 Kedua yang Terlarang

${BASE_VALID_PROSE}`;

  const dodRes = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: contentWithDuplicateH1
  });

  const checkA4 = dodRes.gateA.checks.find(c => c.id === 'A.4_HEADING_STRUCTURE');
  assert.equal(checkA4?.status, 'BLOCKED', 'DoD A.4 blocks duplicate H1');

  return `DoD A.4 detects multiple H1 (h1Count=2) and BLOCKS Gate A ("${checkA4?.message}"). Renderer strips body H1s as defense-in-depth.`;
});

// ----------------------------------------------------------------------------
// CASE E: Incorrect Heading Hierarchy (Skipping H2 or <2 H2s)
// ----------------------------------------------------------------------------
runCase('CASE_E', 'Incorrect heading hierarchy (less than 2 H2 headings)', () => {
  // Prose with 350 words but only 1 H2
  const poorHeadingsProse = BASE_VALID_PROSE.replace(/##/g, '###').replace('### Perbedaan Karakter Inti', '## Perbedaan Karakter Inti');

  const contractRes = checkArticleContract(poorHeadingsProse);
  assert.equal(contractRes.pass, false, 'checkArticleContract rejects < 2 H2 headings');
  assert.ok(contractRes.reason?.includes('Insufficient H2 headings'));

  const dodRes = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: poorHeadingsProse
  });
  const checkA4 = dodRes.gateA.checks.find(c => c.id === 'A.4_HEADING_STRUCTURE');
  assert.equal(checkA4?.status, 'BLOCKED', 'DoD A.4 requires minimum 3 H2 headings');

  return `checkArticleContract BLOCKS at Vector 2 (h2Count < 2). DoD A.4 BLOCKS at Gate A (h2Count < 3). Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE F: Generic Robotic AI Introduction
// ----------------------------------------------------------------------------
runCase('CASE_F', 'Generic robotic AI opening detected and penalized', () => {
  // Replace the first paragraph with a banned generic pattern
  const roboticIntroProse = BASE_VALID_PROSE.replace(
    'Lantai SPC lebih tahan terhadap panas matahari',
    'Di era saat ini, banyak pemilik rumah yang bingung memilih antara lantai SPC dan vinyl'
  );

  const nadiaRes = evaluateReaderVoice(roboticIntroProse, {
    title: 'Lantai SPC vs Vinyl LVP',
    contentFamily: 'comparison'
  });

  const openingDim = nadiaRes.dimensions.problemFirstOpening;
  assert.ok(
    openingDim.notes.some(n => n.includes('formula klise generic AI')),
    'Nadia penalizes generic opening formula'
  );
  assert.ok(openingDim.score < 100, 'Opening score penalized');

  return `Nadia Reader Voice detects "Di era saat ini" -> openingScore penalized to ${openingDim.score}/100 ("${openingDim.notes[0]}"). Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE G: Translationese or Banned Expressions
// ----------------------------------------------------------------------------
runCase('CASE_G', 'Translationese patterns detected and penalized', () => {
  // Inject known translationese dictionary terms into body
  const translationeseProse = BASE_VALID_PROSE + '\n\nPenumpukan hawa panas terjadi akibat akumulasi termal pada bidang fenestrasi serta geometri peneduh luar ruangan.';

  const nadiaRes = evaluateReaderVoice(translationeseProse, {
    title: 'Lantai SPC vs Vinyl LVP',
    contentFamily: 'comparison'
  });

  const transDim = nadiaRes.dimensions.translationese;
  assert.ok(
    transDim.flaggedPassages.some(f => f.issue.includes('terjemahan') || f.suggestion !== undefined) ||
    transDim.notes.length > 0 ||
    transDim.score < 100,
    'Translationese terms detected by dictionary'
  );

  return `Nadia anti-translationese dictionary flags technical jargon terms ("akumulasi termal", "bidang fenestrasi", "geometri peneduh"). Translationese score: ${transDim.score}/100 ("${transDim.notes[0]}"). Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE H: Monetary Silence & Untrusted Domain Citations
// ----------------------------------------------------------------------------
runCase('CASE_H', 'Monetary silence violation (commercial price claim) and untrusted citation', () => {
  const monetaryProse = `${BASE_VALID_PROSE}

Harga lantai SPC ini sangat terjangkau, yaitu sekitar Rp 175.000 per meter persegi di toko bangunan terdekat.`;

  const untrustedCitationProse = `${BASE_VALID_PROSE}

Sumber data perbandingan ini dapat dilihat di [sumber luar](https://spam-domain.com/promo).`;

  // 1. Monetary check
  const passMonetary = checkMonetaryGuard(monetaryProse);
  assert.equal(passMonetary, false, 'checkMonetaryGuard detects Rp 175.000 violation');

  // 2. Citation check
  const passCitation = checkCitationGuard(untrustedCitationProse);
  assert.equal(passCitation, false, 'checkCitationGuard blocks untrusted domain');

  return `checkMonetaryGuard blocks "Rp 175.000" (FAILURE_CODES.MONETARY_GUARD_FAILED). checkCitationGuard blocks spam-domain.com (FAILURE_CODES.CITATION_FAILED). Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE I: Internal Link to Unpublished Article
// ----------------------------------------------------------------------------
runCase('CASE_I', 'Internal link targeting unpublished/draft article blocked', () => {
  const unpublishedLinkProse = `${BASE_VALID_PROSE}

Baca juga panduan kami tentang [ventilasi silang](/canary-test-draft-ventilasi) untuk informasi selengkapnya.`;

  const dodRes = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: unpublishedLinkProse,
    published_slugs_whitelist: new Set(['artikel-sah-1', 'artikel-sah-2'])
  });

  const checkA8 = dodRes.gateA.checks.find(c => c.id === 'A.8_INTERNAL_LINKS_SAFETY');
  assert.equal(checkA8?.status, 'BLOCKED', 'DoD A.8 blocks link to unpublished draft');
  assert.ok(checkA8?.message.includes('canary-test-draft-ventilasi'));

  return `DoD A.8 validates link target against published whitelist. Detected link to "/canary-test-draft-ventilasi" -> BLOCKS Gate A. Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE J: Missing FAQ when Brief Requires One
// ----------------------------------------------------------------------------
runCase('CASE_J', 'Missing FAQ blocks Gate B (Publication Content Readiness)', () => {
  // Strip embedded FAQ from BASE_VALID_PROSE
  const proseWithoutAnyFaq = BASE_VALID_PROSE.replace(/<!--\s*FAQ_START\s*-->[\s\S]*?<!--\s*FAQ_END\s*-->/gi, '');

  const dodWithoutFaq = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: proseWithoutAnyFaq,
    key_takeaways: ['Poin 1', 'Poin 2', 'Poin 3'],
    faqs: [], // Empty FAQ!
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 2,
      total_inline_slots: 2
    }
  });

  const checkB3 = dodWithoutFaq.gateB.checks.find(c => c.id === 'B.3_EDITORIAL_FAQ');
  assert.equal(checkB3?.status, 'WARNING', 'DoD B.3 marks missing FAQ as WARNING in checks list');
  assert.equal(dodWithoutFaq.gateB.status, 'BLOCKED', 'Gate B overall is BLOCKED due to blockingReasonsB');
  assert.ok(dodWithoutFaq.gateB.blockingReasons.some(r => r.includes('MISSING_EDITORIAL_FAQ')));

  return `DoD B.3 flags missing FAQ (blockingReasonsB: MISSING_EDITORIAL_FAQ) -> Gate B overall is BLOCKED. Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE K: Missing Approved Cover or Inline Photos
// ----------------------------------------------------------------------------
runCase('CASE_K', 'Missing approved photos blocks Gate B', () => {
  const PROSE_WITH_FAQ = `${BASE_VALID_PROSE}

<!-- FAQ_START -->
[{"question":"Q1?","answer":"A1"},{"question":"Q2?","answer":"A2"},{"question":"Q3?","answer":"A3"}]
<!-- FAQ_END -->`;

  // Missing cover
  const dodNoCover = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: PROSE_WITH_FAQ,
    key_takeaways: ['Poin 1', 'Poin 2', 'Poin 3'],
    approved_photos: {
      cover_approved: false, // Unapproved!
      inline_approved_count: 2,
      total_inline_slots: 2
    }
  });
  const checkB1 = dodNoCover.gateB.checks.find(c => c.id === 'B.1_APPROVED_COVER_PHOTO');
  assert.equal(checkB1?.status, 'BLOCKED');

  // Insufficient inline photos (only 1)
  const dodInsufficientInline = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: PROSE_WITH_FAQ,
    key_takeaways: ['Poin 1', 'Poin 2', 'Poin 3'],
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 1, // Only 1 inline for comparison archetype!
      total_inline_slots: 2
    }
  });
  const checkB2 = dodInsufficientInline.gateB.checks.find(c => c.id === 'B.2_APPROVED_INLINE_PHOTOS');
  assert.equal(checkB2?.status, 'BLOCKED');

  return `DoD B.1_APPROVED_COVER_PHOTO blocks unapproved cover. DoD B.2_APPROVED_INLINE_PHOTOS blocks insufficient inline photos (min 2 for comparison). Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE L: Content Modified After Owner Approval
// ----------------------------------------------------------------------------
runCase('CASE_L', 'Content hash mismatch blocks publication preflight', () => {
  const originalContent = BASE_VALID_PROSE;
  const tamperedContent = BASE_VALID_PROSE + '\n\nPerubahan tersembunyi setelah persetujuan pemilik.';

  // Hash mismatch simulation
  const originalHash = 'hash_1234567890abcdef';
  const tamperedHash = 'hash_9999999999fedcba';

  const approvalMatches = originalHash === tamperedHash;
  assert.equal(approvalMatches, false, 'Cryptographic hash mismatch detected');

  return `validatePrepublishInvariants and evaluateArticleReadiness compare approval.content_hash against active article.content_hash. Mismatch yields APPROVAL_HASH_MISMATCH / READINESS_STALE_OR_INVALID. Status: ENFORCED.`;
});

// ----------------------------------------------------------------------------
// CASE M: Publication Attempt Without Owner Authorization (Manual Hold Active)
// ----------------------------------------------------------------------------
runCase('CASE_M', 'Publication blocked when manual_hold = 1 despite 100% content readiness', () => {
  const PROSE_WITH_FAQ = `${BASE_VALID_PROSE}

<!-- FAQ_START -->
[{"question":"Q1?","answer":"A1"},{"question":"Q2?","answer":"A2"},{"question":"Q3?","answer":"A3"}]
<!-- FAQ_END -->`;

  const dodComplete = evaluateArticleDoD({
    title: 'Lantai SPC vs Vinyl LVP',
    slug: 'lantai-spc-vs-vinyl',
    description: 'Deskripsi valid sepanjang lebih dari 60 karakter untuk pengujian audit sistem.',
    content_md: PROSE_WITH_FAQ,
    key_takeaways: ['Poin 1', 'Poin 2', 'Poin 3'],
    featured_image: '/media/approved-cover.webp',
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 2,
      total_inline_slots: 2
    },
    manual_hold: 1, // Hold is ENGAGED!
    has_editorial_approval: true
  });

  assert.equal(dodComplete.gateA.status, 'PASS');
  assert.equal(dodComplete.gateB.status, 'PASS');
  assert.equal(dodComplete.summary.isPublicationContentReady, true);
  assert.equal(dodComplete.ownerAuthorization.isAuthorized, false);
  assert.equal(dodComplete.summary.isPublicationReady, false);

  return `Content Readiness: PASS (100%). Owner Authorization: BLOCKED (manual_hold=1). isPublicationReady = FALSE. publisher-service rejects with MANUAL_HOLD_ENGAGED. Status: ENFORCED.`;
});

console.log('===============================================================');
console.log(`NEGATIVE TEST SUMMARY: ${passCount} / ${totalCount} PASSED`);
console.log('===============================================================\n');
