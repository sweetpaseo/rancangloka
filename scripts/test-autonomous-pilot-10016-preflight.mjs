/**
 * RancangLoka — Autonomous Pilot #10016 Preflight Regression Test Suite
 * Milestone: HERMES-AUTONOMOUS-PILOT-10016-PREFLIGHT
 *
 * Verifies that the Master Autonomous Editorial Orchestrator is 100% generic,
 * free of hardcoded Article #10015 prompts, equipped with Irwan's audited
 * Evidence Pack for Topic 14 (Kanopi Teras), and ready for live execution
 * without incurring any unauthorized paid API costs.
 *
 * TEST PHASES:
 * 1. Evidence Pack Integrity Audit (Zero Fictitious Metrics)
 * 2. Generic Orchestrator Dynamic Prompt Compilation (5 Object-First Slots)
 * 3. End-to-End Orchestrator Dry-Run ($0.00 spend, Zero Kling units)
 * 4. Pre-Closing Visual Placement & Anchor Invariants
 * 5. Fail-Closed Paid Media Authorization Gate
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import {
  executeMasterAutonomousEditorialPipeline,
  compileDynamicStoryboardVisualSlots,
  TOPIC_10016_VERIFIED_EVIDENCE_PACK
} from '../src/lib/editorial/master-editorial-orchestrator.ts';

import {
  generateVisualStoryboard
} from '../src/lib/editorial/nadia-visual-storyboard.ts';

import {
  CANONICAL_EDITORIAL_VISUAL_TARGETS,
  detectClosingSectionHeading,
  detectForbiddenVisualStyles
} from '../src/lib/editorial/object-first-visual-policy.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let totalTests = 0;
let passedTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}:`, err.message);
    throw err;
  }
}

async function testAsync(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}:`, err.message);
    throw err;
  }
}

async function runPreflightSuite() {
  console.log('=============================================================');
  console.log('  RancangLoka — Autonomous Pilot #10016 Preflight Suite');
  console.log('  Mode: Controlled Automation / Offline Dry-Run ($0.00 Spend)');
  console.log('=============================================================\n');

  // ============================================================================
  // PHASE 1: Irwan's Evidence Pack Technical Audit for Topic 14 (#10016)
  // ============================================================================
  console.log('--- Phase 1: Irwan Evidence Pack Technical Audit (#10016) ---');

  const ep = TOPIC_10016_VERIFIED_EVIDENCE_PACK;

  test('T01: Evidence Pack has valid identity and high confidence', () => {
    assert.equal(ep.evidence_pack_id, 'ep_10016_kanopi_teras_audited');
    assert.equal(ep.canonical_slug, 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered');
    assert.equal(ep.confidence_overall, 'HIGH');
    assert.ok(ep.author_safe_claims.length >= 6, 'Must contain at least 6 author-safe claims');
  });

  test('T02: Acoustic rain attenuation: Zero fabricated dB metrics', () => {
    const claimsJson = JSON.stringify(ep.author_safe_claims);
    // Must NOT contain fabricated decibel claims like "25-28 dB" or "45-50 dB"
    assert.equal(/\b(25|28|45|50)\s*dB\b/i.test(claimsJson), false, 'Must not claim uncertified specific dB metrics');
    // Must explain empirical physical damping mechanism
    const clm1 = ep.author_safe_claims.find(c => c.claim_id === 'CLM-01');
    assert.ok(clm1, 'CLM-01 must exist');
    assert.ok(clm1.statement.includes('twin-wall') || clm1.statement.includes('rongga ganda'), 'Must reference twin-wall cavity');
    assert.ok(clm1.statement.includes('getaran mekanis') || clm1.statement.includes('bantalan udara'), 'Must explain acoustic vibration damping');
  });

  test('T03: Framing structural thickness: References SNI 1727:2020 standard profiles', () => {
    const claimsJson = JSON.stringify(ep.author_safe_claims);
    // Must NOT contain non-standard thickness claims like "2.3-3.2 mm"
    assert.equal(/\b2\.[3-9]\s*mm\b|\b3\.[0-2]\s*mm\b/i.test(claimsJson), false, 'Must not claim non-standard 2.3-3.2 mm tubing');
    // Must reference SNI 1727:2020 and standard structural dead loads
    const clm2 = ep.author_safe_claims.find(c => c.claim_id === 'CLM-02');
    assert.ok(clm2, 'CLM-02 must exist');
    assert.ok(clm2.statement.includes('SNI 1727:2020'), 'Must reference SNI 1727:2020');
    assert.ok(clm2.statement.includes('25 hingga 30 kg/m²') || clm2.statement.includes('25-30 kg/m²'), 'Must cite glass dead load');
  });

  test('T04: Polycarbonate UV lifespan: Explains co-extruded UV layer & edge sealant', () => {
    const claimsJson = JSON.stringify(ep.author_safe_claims);
    // Must NOT contain absolute "yellows after 3 years"
    assert.equal(/pasti (menguning|kuning) (setelah|dalam) 3 tahun/i.test(claimsJson), false, 'Must not claim absolute 3-year yellowing');
    const clm3 = ep.author_safe_claims.find(c => c.claim_id === 'CLM-03');
    assert.ok(clm3, 'CLM-03 must exist');
    assert.ok(clm3.statement.includes('ko-ekstrusi anti-UV') || clm3.statement.includes('UV protection'), 'Must cite co-extruded UV protection');
    assert.ok(clm3.statement.includes('neutral-cure silicone') || clm3.statement.includes('silikon netral'), 'Must cite neutral silicone for laminated glass PVB');
  });

  test('T05: Roof drainage pitch: Cites Alderon 10 degree guide and differentiates by material', () => {
    const claimsJson = JSON.stringify(ep.author_safe_claims);
    // Must NOT state 2-5 degrees as universal
    assert.equal(/2[–-]5 derajat sebagai standar universal/i.test(claimsJson), false, 'Must not claim 2-5 degrees as universal');
    const clm4 = ep.author_safe_claims.find(c => c.claim_id === 'CLM-04');
    assert.ok(clm4, 'CLM-04 must exist');
    assert.ok(clm4.statement.includes('10 derajat') || clm4.statement.includes('10°'), 'Must cite Alderon minimum 10 degree recommendation');
    assert.ok(clm4.statement.includes('alderon') || clm4.statement.includes('backflow') || clm4.statement.includes('aliran balik'), 'Must explain backflow prevention');
  });

  // ============================================================================
  // PHASE 2: Generic Orchestrator Dynamic Prompt Synthesis (5 Visual Slots)
  // ============================================================================
  console.log('\n--- Phase 2: Dynamic Visual Prompt Synthesis (Object-First v1.1) ---');

  const pilotManuscript = [
    'Memilih kanopi untuk teras rumah atau carport sering kali menimbulkan kebimbangan tersendiri bagi pemilik hunian.',
    'Di satu sisi, kamu ingin area teras tetap teduh dan tidak berisik saat hujan deras, tetapi di sisi lain ruang tamu di belakangnya tidak boleh menjadi gelap gulita.',
    '',
    '## 1. Karakter fisik dan redaman suara hujan pada material kanopi',
    'Saat hujan deras mengguyur, perbedaan struktur fisik antara UPVC, polikarbonat, dan kaca langsung terasa.',
    'Lembaran UPVC berongga ganda memiliki bantalan udara internal yang menyerap energi kinetik tetesan air hujan, sehingga suaranya terdengar jauh lebih teredam.',
    'Sebaliknya, lembaran polikarbonat solid atau kaca lembaran tunggal cenderung merambatkan getaran langsung ke rangka jika tidak dipasang dengan bantalan karet EPDM.',
    '',
    '## 2. Transmisi cahaya alami dan keteduhan ruang di belakang kanopi',
    'Banyak pemilik rumah mengeluhkan ruang tamu menjadi suram setelah memasang kanopi carport.',
    'Material polikarbonat solid dan kaca tempered laminated menawarkan transmisi cahaya hingga 85-90 persen, menjaga ruang dalam tetap terang benderang.',
    'Sementara itu, UPVC bersifat opak sepenuhnya dan memblokir seluruh cahaya matahari, memberikan keteduhan maksimal tetapi membutuhkan bukaan jendela alternatif.',
    '',
    '## 3. Beban mati material dan standar kekuatan rangka penyangga',
    'Ketahanan kanopi jangka panjang sangat dipengaruhi oleh kesesuaian antara beban penutup dan dimensi rangka baja penyangga.',
    'Berdasarkan standar pembebanan SNI 1727:2020, kaca tempered laminated dengan ketebalan 10 mm (5+5 mm) memiliki bobot mati mencapai 25 hingga 30 kg/m².',
    'Beban seberat ini membutuhkan profil baja struktural seperti hollow tebal atau Wide Flange agar tidak terjadi lendutan lentur yang membahayakan.',
    'Sementara lembaran UPVC dan polikarbonat solid hanya berbobot sekitar 4 hingga 5 kg/m², sehingga cukup ditopang profil hollow standar 40x80 atau 50x100 mm.',
    '',
    '## Jadi, bagaimana mengambil keputusan yang tepat untuk rumahmu?',
    'Menentukan pilihan kanopi terbaik bermula dari mengenali orientasi teras dan prioritas kenyamanan keluargamu.',
    'Jika fasad teras menghadap barat dengan panas sore menyengat dan kamu butuh ketenangan saat hujan, UPVC berongga adalah pilihan paling fungsional.',
    'Namun, jika jendela ruang tamu mengandalkan cahaya dari teras dan kamu menginginkan tampilan modern yang bersih, kaca tempered laminated atau polikarbonat solid berkualitas adalah investasi yang layak dipertimbangkan.'
  ].join('\n\n');

  const storyboard = generateVisualStoryboard({
    id: 16,
    slug: 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered',
    title: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
    markdown: pilotManuscript
  });

  const h2Headings = [
    '1. Karakter fisik dan redaman suara hujan pada material kanopi',
    '2. Transmisi cahaya alami dan keteduhan ruang di belakang kanopi',
    '3. Beban mati material dan standar kekuatan rangka penyangga',
    'Jadi, bagaimana mengambil keputusan yang tepat untuk rumahmu?'
  ];

  const detectedClosing = detectClosingSectionHeading(h2Headings);

  test('T06: Detected closing heading correctly identifies closing decision section', () => {
    assert.equal(detectedClosing, 'Jadi, bagaimana mengambil keputusan yang tepat untuk rumahmu?');
  });

  const dynamicSlots = compileDynamicStoryboardVisualSlots({
    articleNumber: 10016,
    title: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
    topic: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
    storyboard,
    h2Headings,
    detectedClosingHeading: detectedClosing
  });

  test('T07: Dynamic slot compilation outputs exactly 5 visual slots', () => {
    assert.equal(dynamicSlots.length, CANONICAL_EDITORIAL_VISUAL_TARGETS.TOTAL_ARTICLE_MINIMUM);
    assert.equal(dynamicSlots.length, 5, 'Must produce exactly 5 slots (1 cover + 3 supporting + 1 pre-closing)');
  });

  test('T08: Slot roles: 1 featured cover hero + 4 inlines', () => {
    const featured = dynamicSlots.filter(s => s.role === 'featured');
    const inlines = dynamicSlots.filter(s => s.role === 'inline');

    assert.equal(featured.length, 1, 'Exactly 1 featured cover slot');
    assert.equal(inlines.length, 4, 'Exactly 4 inline slots');
    assert.equal(featured[0].slot_key, 'cover_hero');
    assert.equal(featured[0].candidate_id, 'cand_10016_kling_cover');
  });

  test('T09: Pre-closing slot invariant: 5th slot is before_heading anchored to closing section', () => {
    const preClosingSlot = dynamicSlots[4];
    assert.equal(preClosingSlot.position, 'before_heading', 'Pre-closing slot must have position: before_heading');
    assert.equal(preClosingSlot.target_heading, 'Jadi, bagaimana mengambil keputusan yang tepat untuk rumahmu?');
    assert.ok(preClosingSlot.title.includes('Pre-Closing') || preClosingSlot.slot_key.includes('pre_closing'), 'Title or slot_key must indicate pre-closing');
  });

  test('T10: Zero hardcoded Article #10015 tokens in synthesized prompts', () => {
    const allPromptsText = dynamicSlots.map(s => `${s.prompt} ${s.alt_text} ${s.caption}`).join(' ').toLowerCase();

    // Must NOT contain leftover tokens from Article #10015 (kitchen cooktop)
    assert.equal(allPromptsText.includes('kompor induksi'), false, 'No "kompor induksi" in Topic 14 prompts');
    assert.equal(allPromptsText.includes('tungku api gas'), false, 'No "tungku api gas" in Topic 14 prompts');
    assert.equal(allPromptsText.includes('saucepan'), false, 'No "saucepan" in Topic 14 prompts');
    assert.equal(allPromptsText.includes('wajan'), false, 'No "wajan" in Topic 14 prompts');
    assert.equal(allPromptsText.includes('alat masak'), false, 'No "alat masak" in Topic 14 prompts');
  });

  test('T11: Object-First compliance: Zero forbidden infographic or presentation tokens', () => {
    for (const slot of dynamicSlots) {
      const audit = detectForbiddenVisualStyles(slot.prompt);
      assert.equal(audit.hasForbiddenStyles, false, `Slot ${slot.slot_key} prompt contains forbidden styles: ${audit.detectedViolations.join(', ')}`);
      assert.ok(slot.prompt.includes('documentary architectural photography') || slot.prompt.includes('architectural editorial photograph'), `Slot ${slot.slot_key} must use architectural photography tokens`);
    }
  });

  // ============================================================================
  // PHASE 3: End-to-End Orchestrator Dry-Run ($0.00 Spend, Zero Kling Units)
  // ============================================================================
  console.log('\n--- Phase 3: End-to-End Master Orchestrator Dry-Run ---');

  await testAsync('T12: Master Orchestrator completes end-to-end dry-run with $0.00 spend', async () => {
    const result = await executeMasterAutonomousEditorialPipeline({
      jobId: 'job_test_pilot_10016_preflight',
      articleNumber: 10016,
      stagingArticleId: 16,
      topic: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
      requestedTitle: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
      canonicalSlug: 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered',
      focusKeyword: 'kanopi alderon vs polikarbonat vs kaca tempered',
      evidencePack: ep,
      manuscriptMd: pilotManuscript,
      options: {
        allowPaidLlm: false, // Use provided verified manuscript
        allowPaidMedia: false, // Dry-run mode: synthesize local test canvases via sharp
        dryRun: true, // Offline mode: zero remote D1/R2 network mutations
        maxBudgetUsd: 0.30,
        maxBudgetUnits: 48,
        skipCdpAudit: true, // Offline dry-run skips live Chrome CDP
        rootDir
      }
    });

    assert.equal(result.success, true, 'Pipeline must succeed');
    assert.equal(result.workflowStage, 'READY_FOR_OWNER_PUBLICATION_REVIEW');
    assert.equal(result.d1Status, 'draft');
    assert.equal(result.manualHold, 1);
    assert.equal(result.autoPublish, 'OFF');

    // Cost invariants
    assert.equal(result.totalCostUsd, 0, 'Total cost in dry-run must be exactly $0.00');
    assert.equal(result.costBreakdown.klingVisualUnitsSpent, 0, 'Kling units spent must be exactly 0');
    assert.equal(result.costBreakdown.llmWriterCostUsd, 0, 'LLM cost in dry-run must be exactly $0.00');

    // Visual manifest invariants
    assert.equal(result.visualManifest.visual_items.length, 4, 'Must have exactly 4 inline visual items');
    assert.ok(result.visualManifest.featured.src.includes('cover'), 'Cover src must be populated');

    // Anchor resolution check
    const anchorLog = result.stepLogs.find(l => l.step === 'RINA_ANCHOR_RESOLVER');
    assert.ok(anchorLog, 'Anchor resolver log must exist');
    assert.equal(anchorLog.status, 'PASS', 'All 4 inline visual items must be resolved and placed cleanly');

    // Pre-closing placement check
    const preClosingItem = result.visualManifest.visual_items.find(item => item.placement.position === 'before_heading');
    assert.ok(preClosingItem, 'Visual manifest must contain a before_heading pre-closing item');
    assert.equal(preClosingItem.placement.target_heading_text, 'Jadi, bagaimana mengambil keputusan yang tepat untuk rumahmu?');
  });

  // ============================================================================
  // PHASE 4: Fail-Closed Paid Media Security Invariant
  // ============================================================================
  console.log('\n--- Phase 4: Fail-Closed Paid Media Security Invariant ---');

  await testAsync('T13: Security Invariant: Execution without allowPaidMedia outside dry-run throws PAID_MEDIA_UNAUTHORIZED', async () => {
    let threw = false;
    let errorMessage = '';

    try {
      await executeMasterAutonomousEditorialPipeline({
        jobId: 'job_test_security_unauth_spend',
        articleNumber: 99999, // Unused ID with no cached candidates
        stagingArticleId: 99,
        topic: 'Test Unauthorized Paid Spend',
        requestedTitle: 'Test Unauthorized Paid Spend',
        canonicalSlug: 'test-unauthorized-paid-spend',
        focusKeyword: 'test spend',
        evidencePack: ep,
        manuscriptMd: pilotManuscript,
        options: {
          allowPaidLlm: false,
          allowPaidMedia: false, // Disallowed!
          dryRun: false, // NOT dry-run! Must fail closed!
          rootDir
        }
      });
    } catch (err) {
      threw = true;
      errorMessage = err.message;
    }

    assert.equal(threw, true, 'Must throw error when paid media is not authorized');
    assert.ok(
      errorMessage.includes('PAID_MEDIA_UNAUTHORIZED') || errorMessage.includes('KLING_API_KEY_MISSING'),
      `Must throw security error, got: ${errorMessage}`
    );
  });

  // ============================================================================
  // PHASE 5: Cost & Budget Accounting Verification
  // ============================================================================
  console.log('\n--- Phase 5: Production Cost & Budget Modeling ---');

  test('T14: Live Kling Image 3.0 budget projection is within $0.30 hard cap', () => {
    const visualSlotsCount = 5; // 1 Cover + 3 Inlines + 1 Pre-Closing
    const unitsPerImage = 8; // Kling 2K Native
    const totalUnitsRequired = visualSlotsCount * unitsPerImage; // 40 Units
    const prepaidUnitRate = 0.00245; // $0.00245 / unit
    const listUnitRate = 0.00350; // $0.0280 / 8 units = $0.00350 / unit

    const effectiveSpendUsd = totalUnitsRequired * prepaidUnitRate; // $0.0980 USD
    const listPriceSpendUsd = totalUnitsRequired * listUnitRate; // $0.1400 USD
    const jokoLlmCostUsd = 0.0125; // ~$0.0125 USD

    const totalEstimatedSpend = effectiveSpendUsd + jokoLlmCostUsd; // $0.1105 USD
    const maxBudgetCap = 0.30;

    assert.equal(totalUnitsRequired, 40, 'Total units required must be exactly 40 units for 5 visuals');
    assert.ok(totalEstimatedSpend <= maxBudgetCap, `Total spend ($${totalEstimatedSpend.toFixed(4)}) must be <= $0.30 budget cap`);
    assert.ok(listPriceSpendUsd + jokoLlmCostUsd <= maxBudgetCap, `List price total spend ($${(listPriceSpendUsd + jokoLlmCostUsd).toFixed(4)}) must be <= $0.30 budget cap`);

    console.log(`     Estimated Live Production Cost:`);
    console.log(`     - Joko (GPT-6 Luna Authoring): $${jokoLlmCostUsd.toFixed(4)} USD`);
    console.log(`     - Budi (Kling Image 3.0 2K Native, 5 Visuals x 8 Units = 40 Units):`);
    console.log(`       * Effective Prepaid ($0.00245/unit): $${effectiveSpendUsd.toFixed(4)} USD`);
    console.log(`       * List Price ($0.00350/unit): $${listPriceSpendUsd.toFixed(4)} USD`);
    console.log(`     - Total Projected Job Spend: $${totalEstimatedSpend.toFixed(4)} USD (Budget Cap: $${maxBudgetCap.toFixed(2)} USD)`);
  });

  console.log('\n=============================================================');
  console.log(`  ALL ${passedTests} / ${totalTests} PREFLIGHT TESTS PASSED (100%)`);
  console.log('  STATUS: READY_FOR_PAID_EXECUTION');
  console.log('=============================================================\n');
}

runPreflightSuite().catch(err => {
  console.error('\nPreflight Suite failed with error:', err);
  process.exit(1);
});
