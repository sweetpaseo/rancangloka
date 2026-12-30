/**
 * RancangLoka — Joko Winning Editorial Pipeline Integration Test Suite
 * Milestone: JOKO-WINNING-PIPELINE-INTEGRATION
 *
 * Verifies:
 * 1. Editorial Planner compilation across content families (INSPIRATION_DECOR & MATERIAL_COMPARISON).
 * 2. Research integrity taxonomy: verified facts, SNI 1727:2020 load distinction, slope degrees vs percent, 60-30-10 optional rule.
 * 3. Joko Prompt Builder integration: winning Article Y editorial principles injected cleanly.
 * 4. Backward compatibility when editorialBrief is omitted.
 * 5. Editorial Runtime integration: automatic brief compilation & EDITORIAL_PLAN_COMPILED trace event.
 * 6. Nadia post-substitution grammar safeguard against duplicate conjunctions.
 * 7. Invariants: zero publishing authority, final status is DRAFT, stop gate is HUMAN_REVIEW_REQUIRED.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectEditorialArticleFamily,
  auditFactualClaimsTaxonomy,
  compileReaderFocusedOutline,
  compileEditorialBrief
} from '../src/lib/editorial/editorial-planner.ts';

import {
  buildJokoSystemPrompt,
  buildJokoUserPrompt,
  buildJokoPrompt
} from '../src/lib/editorial/joko-prompt-builder.ts';

import {
  executeEditorialDraftJob
} from '../src/lib/editorial/editorial-runtime.ts';

import {
  applyNadiaDeterministicPolish
} from '../src/lib/editorial/nadia-reader-voice.ts';

console.log('================================================================');
console.log('🧪 JOKO WINNING EDITORIAL PIPELINE INTEGRATION TEST SUITE');
console.log('================================================================\n');

// --------------------------------------------------------------------------
// TEST 1: Editorial Planner Content Family Detection
// --------------------------------------------------------------------------
console.log('Test 1: Content Family Detection Across Diverse Topics');
{
  const fam1 = detectEditorialArticleFamily('Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?');
  assert.equal(fam1, 'MATERIAL_COMPARISON', 'Atap Metal vs Genteng Beton must be MATERIAL_COMPARISON');

  const fam2 = detectEditorialArticleFamily('Prinsip Desain Japandi: Memadukan Kesederhanaan Skandinavia dan Estetika Jepang');
  assert.equal(fam2, 'INSPIRATION_DECOR', 'Desain Japandi must be INSPIRATION_DECOR');

  const fam3 = detectEditorialArticleFamily('Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai');
  assert.equal(fam3, 'INSPIRATION_DECOR', 'Menata Balkon must be INSPIRATION_DECOR');

  const fam4 = detectEditorialArticleFamily('Mengapa Dinding Kamar Mandi Rembes dan Cat Mengelupas?');
  assert.equal(fam4, 'PROBLEM_SOLVER', 'Mengapa Dinding Rembes must be PROBLEM_SOLVER');

  console.log('  ✅ PASS: All 4 content families detected accurately.');
}

// --------------------------------------------------------------------------
// TEST 2: Research Integrity Taxonomy Audit
// --------------------------------------------------------------------------
console.log('\nTest 2: Research Integrity & Factual Claims Taxonomy Audit');
{
  const testClaims = [
    {
      claim_id: 'CLM-SNI-01',
      statement: 'SNI 1727:2020 menetapkan beban mati desain minimum cement tile sebesar 0,77 kN/m² (~78,5 kg/m²) dan metal deck sebesar 0,07-0,14 kN/m² (~7-14 kg/m²).'
    },
    {
      claim_id: 'CLM-SLOPE-01',
      statement: 'Atap metal lembaran berprofil Trimdek dapat dipasang pada sudut kemiringan 3° hingga 5°, sementara genteng beton membutuhkan sudut minimal 25° hingga 30°.'
    },
    {
      claim_id: 'CLM-COLOR-01',
      statement: 'Palet warna 60-30-10: 60% warna netral hangat, 30% warna kayu alami sekunder, 10% aksen kontras gelap.'
    },
    {
      claim_id: 'CLM-CIRC-01',
      statement: 'Sediakan jalur sirkulasi selebar minimal 60 sentimeter di depan pintu balkon agar lalu lintas leluasa.'
    }
  ];

  const taxonomy = auditFactualClaimsTaxonomy(
    testClaims,
    { claim_inventory: testClaims },
    'MATERIAL_COMPARISON'
  );

  // 1. SNI 1727:2020 has explicit distinction notes
  const sniEv = taxonomy.verifiedEvidence.find((e) => e.claim_id === 'CLM-SNI-01');
  assert.ok(sniEv, 'SNI 1727:2020 must be classified as verified evidence');
  assert.ok(sniEv.distinction_notes && sniEv.distinction_notes.includes('batas desain beban mati struktural minimum'), 'SNI claim must have structural design allowance distinction note');
  assert.ok(sniEv.distinction_notes && sniEv.distinction_notes.includes('40–50 kg/m²'), 'SNI claim must mention actual tile market weight');

  // 2. Slope distinction note
  const slopeEv = taxonomy.verifiedEvidence.find((e) => e.claim_id === 'CLM-SLOPE-01');
  assert.ok(slopeEv, 'Slope claim must be verified evidence');
  assert.ok(slopeEv.distinction_notes && slopeEv.distinction_notes.includes('derajat sudut (°) dan persen kemiringan (%)'), 'Slope must distinguish degrees from percent');

  // 3. 60-30-10 color rule is classified as optional heuristic
  assert.ok(
    taxonomy.optionalExamples.some((ex) => ex.includes('60-30-10') && ex.includes('panduan visual opsional')),
    '60-30-10 must be categorized as optional heuristic, not dogma'
  );

  // 4. Practical circulation guidelines
  assert.ok(
    taxonomy.practicalGuidelines.some((g) => g.includes('60 sentimeter') || g.includes('insulasi')),
    'Practical guidelines must contain circulation and insulation rules'
  );

  console.log('  ✅ PASS: Research integrity taxonomy accurately classifies facts vs heuristics.');
}

// --------------------------------------------------------------------------
// TEST 3: Outline Design & Heading Answering Contract
// --------------------------------------------------------------------------
console.log('\nTest 3: Reader-Focused Outline & Heading Answering Contract');
{
  const comparisonOutline = compileReaderFocusedOutline(
    'MATERIAL_COMPARISON',
    'Atap Metal vs Genteng Beton',
    'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?'
  );

  assert.ok(comparisonOutline.length >= 6, 'Comparison outline must have at least 6 sections');
  assert.equal(comparisonOutline[0].heading, 'Bobot Ringan vs Massa yang Kokoh');
  assert.ok(comparisonOutline[0].key_points[0].includes('Langsung jawab perbedaan berat'), 'Section 1 must answer heading directly in sentence 1');

  const decorOutline = compileReaderFocusedOutline(
    'INSPIRATION_DECOR',
    'Ide Menata Balkon Rumah Kecil',
    'Ide Menata Balkon Rumah Kecil agar Nyaman untuk Bersantai'
  );

  assert.ok(decorOutline.length >= 6, 'Decor outline must have at least 6 sections');
  assert.equal(decorOutline[0].heading, 'Karakter Khas Desain dan Penataan Ruang');
  assert.ok(decorOutline[1].heading.includes('Paduan Warna'), 'Section 2 must cover calming color palette');

  console.log('  ✅ PASS: Reader-focused outline generated with heading-answering contracts.');
}

// --------------------------------------------------------------------------
// TEST 4: Full Editorial Brief Compilation
// --------------------------------------------------------------------------
console.log('\nTest 4: Full Editorial Brief Compilation');
{
  const brief = compileEditorialBrief({
    topic: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    evidencePack: {
      claim_inventory: [
        {
          claim_id: 'CLM-01',
          statement: 'Lembaran metal berbobot 3,5-4,5 kg/m² sedangkan genteng beton berbobot 40-50 kg/m².'
        }
      ]
    },
    authorSafeClaims: [
      {
        claim_id: 'CLM-01',
        statement: 'Lembaran metal berbobot 3,5-4,5 kg/m² sedangkan genteng beton berbobot 40-50 kg/m².'
      }
    ]
  });

  assert.equal(brief.article_family, 'MATERIAL_COMPARISON');
  assert.ok(brief.tone_guidance.includes('Dewasa dan santai'), 'Tone guidance must include winning formula');
  assert.ok(brief.tone_guidance.includes('flow baca lebih enak nyambung ke title atau heading'), 'Tone guidance must include heading continuity');
  assert.equal(brief.word_count_target.min, 1200);
  assert.equal(brief.word_count_target.max, 1500);

  console.log('  ✅ PASS: Editorial Brief compiled with full tone and target specifications.');
}

// --------------------------------------------------------------------------
// TEST 5: Joko Prompt Builder Integration with Editorial Brief
// --------------------------------------------------------------------------
console.log('\nTest 5: Joko Prompt Builder Integration with Editorial Brief');
{
  const sysPrompt = buildJokoSystemPrompt();
  assert.ok(sysPrompt.includes('WINNING EDITORIAL STANDARD - ARTIKEL Y'), 'System prompt must contain winning Article Y section');
  assert.ok(sysPrompt.includes('Dewasa dan santai, flow baca lebih enak nyambung ke title atau heading'), 'System prompt must state winning feedback');
  assert.ok(sysPrompt.includes('Answer First'), 'System prompt must enforce Answer First opening');

  // Test with editorialBrief
  const contextWithBrief = {
    topic: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
    evidencePack: { claim_inventory: [] },
    editorialBrief: compileEditorialBrief({
      topic: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?',
      evidencePack: { claim_inventory: [] }
    })
  };

  const compiledWithBrief = buildJokoPrompt(contextWithBrief);
  assert.ok(compiledWithBrief.userPrompt.includes('# PANDUAN REDAKSI TERFOKUS-PEMBACA (EDITORIAL PLANNER BRIEF)'), 'User prompt must include Editorial Planner Brief block');
  assert.ok(compiledWithBrief.userPrompt.includes('Bobot Ringan vs Massa yang Kokoh'), 'User prompt must contain outline section headings');

  // Test without editorialBrief (backward compatibility)
  const contextWithoutBrief = {
    topic: 'Thermal Bridge Kusen Aluminium',
    evidencePack: { claim_inventory: [] }
  };

  const compiledWithoutBrief = buildJokoPrompt(contextWithoutBrief);
  assert.ok(compiledWithoutBrief.userPrompt.includes('# PERSYARATAN STRUKTUR ARTIKEL (ONE IDEA — ONE BEST HOME)'), 'Fallback structure block must remain for legacy contexts');

  console.log('  ✅ PASS: Joko prompt builder integrates Editorial Brief while preserving backward compatibility.');
}

// --------------------------------------------------------------------------
// TEST 6: Editorial Runtime Integration & Trace Events
// --------------------------------------------------------------------------
console.log('\nTest 6: Editorial Runtime Integration & Auto-Compilation of Brief');
{
  // Mock LLM provider that simulates a valid Grounded Draft Envelope
  const mockProvider = {
    providerName: 'sumopod',
    modelName: 'gpt-5.6-luna',
    generate: async () => ({
      success: true,
      content: JSON.stringify({
        article_markdown: '# Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?\n\nMemilih antara atap metal dan genteng beton adalah keputusan penting bagi pemilik rumah tropis...\n\n## Bobot Ringan vs Massa yang Kokoh\n\nPerbedaan paling mendasar antara atap metal dan genteng beton terletak pada bobotnya...\n\nPenutup: Keputusan akhir tetap kembali pada kebutuhan rumah Anda.',
        claim_usage: [],
        unsupported_claim_candidates: []
      }),
      provider: 'sumopod',
      model: 'gpt-5.6-luna',
      latencyMs: 1500,
      usage: { promptTokens: 1200, completionTokens: 400, totalTokens: 1600 },
      attempts: 1
    })
  };

  const evPackPath = path.resolve('scripts/dryrun/evidence-pack.json');
  const evPack = JSON.parse(fs.readFileSync(evPackPath, 'utf8'));

  const jobInput = {
    taskId: 'test_integration_task_1',
    topic: 'Atap Metal Terasa Panas: Apakah Insulasi Foil Cukup atau Perlu Ventilasi Atap?',
    requestedTitle: 'Atap Metal Terasa Panas: Apakah Insulasi Foil Cukup atau Perlu Ventilasi Atap?',
    evidencePack: evPack,
    operatorAuth: {
      authorizedBy: 'chief_editor_test'
    }
  };

  const result = await executeEditorialDraftJob(jobInput, {
    providerInstance: mockProvider
  });

  // Verify brief was compiled and emitted in trace
  assert.ok(result.editorialBrief.article_family === 'PROBLEM_SOLVER' || result.editorialBrief.article_family === 'MATERIAL_COMPARISON', 'Article family must be resolved');

  const planEvent = result.traceEvents.find((e) => e.type === 'EDITORIAL_PLAN_COMPILED');
  assert.ok(planEvent, 'EDITORIAL_PLAN_COMPILED trace event must be emitted');
  assert.equal(planEvent.staff_id, 'editorial_planner');

  // Verify safety invariants
  assert.equal(result.publicationStatus, 'DRAFT', 'Publication status must strictly be DRAFT');
  assert.equal(result.humanStopGateStatus, 'HUMAN_REVIEW_REQUIRED', 'Human stop gate must be HUMAN_REVIEW_REQUIRED');

  console.log('  ✅ PASS: Editorial Runtime compiles brief, emits trace event, and enforces DRAFT stop gate.');
}

// --------------------------------------------------------------------------
// TEST 7: Nadia Post-Substitution Grammar Safeguard
// --------------------------------------------------------------------------
console.log('\nTest 7: Nadia Post-Substitution Grammar Safeguard');
{
  const textWithDuplicate = 'Rumah ini nyaman tetapi udara di luar panas tetapi kami tetap menikmati sore.';
  const polishRes = applyNadiaDeterministicPolish(textWithDuplicate);

  assert.ok(!polishRes.polishedContent.includes('tetapi udara di luar panas tetapi'), 'Duplicate conjunction "tetapi ... tetapi" must be cleaned');
  assert.ok(polishRes.changes.some((c) => c.includes('Pencegahan repetisi/kerusakan tata bahasa')), 'Grammar safeguard must be recorded in changes applied');

  console.log('  ✅ PASS: Nadia grammar safeguard detects and resolves repetitive conjunctions.');
}

console.log('\n================================================================');
console.log('🎉 ALL 7 JOKO WINNING PIPELINE INTEGRATION TESTS PASSED!');
console.log('================================================================\n');
