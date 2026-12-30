/**
 * 🧪 Test Suite: Phase 2A Topic-Specific Evidence Selection & Provenance
 * Milestone: EVIDENCE-PHASE2A-TOPIC-SELECTION
 *
 * Verifies the 10 Negative & Positive Regressions:
 * 1. Irrelevant foreign regulations are excluded.
 * 2. Universal foreign scientific findings remain eligible when applicable.
 * 3. Thermography evidence is retained for inspection sections.
 * 4. Thermal-break component evidence is retained when relevant.
 * 5. Important qualifying evidence is not lost.
 * 6. Unrelated general insulation content is not automatically selected.
 * 7. Claim IDs and source references remain stable.
 * 8. Empty or insufficient evidence does not yield an artificial PASS.
 * 9. Topic selection adapts to different article families.
 * 10. Historical grounding remains fail-closed.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

import {
  compileEditorialBrief,
  auditFactualClaimsTaxonomy
} from '../src/lib/editorial/editorial-planner.ts';

import {
  generateAuthorSafeClaims,
  classifyClaimEditorialRelevance
} from '../src/lib/article/human-quality.ts';

import {
  buildJokoPrompt,
  buildJokoUserPrompt,
  auditPromptSemanticLeaks
} from '../src/lib/editorial/joko-prompt-builder.ts';

import {
  validateClaimGrounding
} from '../src/lib/editorial/claim-grounding.ts';

console.log('================================================================');
console.log('🧪 EVIDENCE PIPELINE PHASE 2A: TOPIC SELECTION & PROVENANCE SUITE');
console.log('================================================================\n');

// Load real archived artB evidence pack
const artBPath = path.resolve(process.cwd(), 'scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
const artBPack = JSON.parse(fs.readFileSync(artBPath, 'utf8'));
const thermalBridgeTopic = 'Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya';
const safeClaims = generateAuthorSafeClaims(artBPack.claim_inventory, { topic: thermalBridgeTopic });

const thermalBrief = compileEditorialBrief({
  topic: thermalBridgeTopic,
  requestedTitle: thermalBridgeTopic,
  evidencePack: artBPack,
  authorSafeClaims: safeClaims
});

const ledger = thermalBrief.claim_selection_ledger;
assert.ok(ledger, 'Editorial brief must include claim_selection_ledger');

// ----------------------------------------------------------------------------
// Test 1: Irrelevant foreign regulations are excluded
// ----------------------------------------------------------------------------
console.log('Test 1: Irrelevant foreign regulations are excluded');
{
  const foreignRegClaims = [
    'CLM-025', // ASHRAE 90.1
    'CLM-026', // Bouwbesluit Netherlands
    'CLM-027', // German EnEV
    'CLM-028', // UK Building Regulations Approved Document L
    'CLM-029', // Title 24 California
    'CLM-030', // US IECC
    'CLM-031', // Canada NBC Part 9
    'CLM-032', // New Zealand NZBC Clause H1
    'CLM-035'  // Historical thermal insulation history 1970s
  ];

  for (const cid of foreignRegClaims) {
    const entry = ledger.entries.find((e) => e.claim_id === cid);
    assert.ok(entry, `Ledger must record entry for foreign regulation claim ${cid}`);
    assert.strictEqual(entry.selection_status, 'NOT_SELECTED', `${cid} must have selection_status NOT_SELECTED`);
    assert.ok(
      entry.relevance_class === 'OUT_OF_SCOPE' ||
      entry.relevance_class === 'PERIPHERAL_BUILDING_ENVELOPE' ||
      entry.relevance_class === 'PERIPHERAL_CONTEXT',
      `${cid} must be classified as OUT_OF_SCOPE, PERIPHERAL_BUILDING_ENVELOPE or PERIPHERAL_CONTEXT (got ${entry.relevance_class})`
    );
    assert.ok(
      entry.selection_reason.toLowerCase().includes('foreign') ||
      entry.selection_reason.toLowerCase().includes('statutory') ||
      entry.selection_reason.toLowerCase().includes('out_of_scope') ||
      entry.selection_reason.toLowerCase().includes('peripheral'),
      `${cid} selection_reason must mention foreign code/scope: got ${entry.selection_reason}`
    );

    // Confirm that excluded claims are NOT in verified_evidence
    const inVerified = thermalBrief.verified_evidence.some((v) => v.claim_id === cid);
    assert.strictEqual(inVerified, false, `${cid} must NOT be included in verified_evidence`);
  }

  console.log('  ✅ PASS: All foreign statutory codes and irrelevant trivia excluded from authoring brief.');
}

// ----------------------------------------------------------------------------
// Test 2: Universal foreign scientific findings remain eligible when applicable
// ----------------------------------------------------------------------------
console.log('Test 2: Universal foreign scientific findings remain eligible when applicable');
{
  const universalPhysicsClaims = [
    'CLM-001', // Thermal bridge physics definition
    'CLM-002', // Heat transfer mechanisms: conduction, convection, radiation
    'CLM-010', // Aluminium high thermal conductivity
    'CLM-021', // Relative humidity 0% to 90-95% effect on thermal conductivity
    'CLM-043'  // Thermal bridge path of least resistance
  ];

  for (const cid of universalPhysicsClaims) {
    const entry = ledger.entries.find((e) => e.claim_id === cid);
    assert.ok(entry, `Ledger must record entry for universal physics claim ${cid}`);
    assert.strictEqual(entry.selection_status, 'SELECTED', `${cid} must be SELECTED`);
    assert.ok(
      entry.relevance_class === 'CORE_MECHANISM' || entry.relevance_class === 'SAFETY_CAVEAT',
      `${cid} must be CORE_MECHANISM or SAFETY_CAVEAT (got ${entry.relevance_class})`
    );

    // Must be present in verified_evidence
    const inVerified = thermalBrief.verified_evidence.some((v) => v.claim_id === cid);
    assert.strictEqual(inVerified, true, `${cid} must be present in verified_evidence`);
  }

  console.log('  ✅ PASS: Universal thermodynamic and materials physics retained as eligible and selected.');
}

// ----------------------------------------------------------------------------
// Test 3: Thermography evidence is retained for inspection sections
// ----------------------------------------------------------------------------
console.log('Test 3: Thermography evidence is retained for inspection sections');
{
  const entry = ledger.entries.find((e) => e.claim_id === 'CLM-003');
  assert.ok(entry, 'Ledger must record CLM-003 (Infrared thermography inspection)');
  assert.strictEqual(entry.selection_status, 'SELECTED', 'CLM-003 must be SELECTED');
  assert.strictEqual(entry.relevance_class, 'CORE_DIAGNOSIS', 'CLM-003 must have CORE_DIAGNOSIS relevance class');
  assert.ok(
    entry.related_section_ids.length > 0,
    'CLM-003 must be mapped to at least one section'
  );

  // Check section objective mapping in brief
  const verifiedItem = thermalBrief.verified_evidence.find((v) => v.claim_id === 'CLM-003');
  assert.ok(verifiedItem, 'CLM-003 must be in verified_evidence');
  assert.strictEqual(verifiedItem.relevance_class, 'CORE_DIAGNOSIS');

  // Verify that an inspection/practical outline section references CLM-003
  const secWithDiagnosis = thermalBrief.outline.find((sec) => sec.claim_ids?.includes('CLM-003'));
  assert.ok(secWithDiagnosis, 'At least one outline section must reference CLM-003');

  console.log(`  ✅ PASS: Thermography diagnosis retained and mapped to section: ${secWithDiagnosis.heading}.`);
}

// ----------------------------------------------------------------------------
// Test 4: Thermal-break component evidence is retained when relevant
// ----------------------------------------------------------------------------
console.log('Test 4: Thermal-break component evidence is retained when relevant');
{
  const entry = ledger.entries.find((e) => e.claim_id === 'CLM-015');
  assert.ok(entry, 'Ledger must record CLM-015 (Thermal break polyamide barrier)');
  assert.strictEqual(entry.selection_status, 'SELECTED', 'CLM-015 must be SELECTED');
  assert.strictEqual(entry.relevance_class, 'CORE_SOLUTION', 'CLM-015 must have CORE_SOLUTION relevance class');
  assert.ok(entry.related_section_ids.includes('sec_2'), 'CLM-015 must be mapped to solution section (sec_2)');

  const verifiedItem = thermalBrief.verified_evidence.find((v) => v.claim_id === 'CLM-015');
  assert.ok(verifiedItem, 'CLM-015 must be in verified_evidence');
  assert.strictEqual(verifiedItem.relevance_class, 'CORE_SOLUTION');

  console.log('  ✅ PASS: Polyamide thermal break solution retained and routed to Section 2 (Solusi).');
}

// ----------------------------------------------------------------------------
// Test 5: Important qualifying evidence is not lost
// ----------------------------------------------------------------------------
console.log('Test 5: Important qualifying evidence is not lost');
{
  const caveatClaims = [
    'CLM-011', // Jembatan termal memicu kondensasi dan pertumbuhan jamur
    'CLM-021', // Kelembapan 90-95% meningkatkan konduktivitas termal
    'CLM-044', // Insulasi basah memindahkan panas lebih mudah
    'CLM-045'  // Retrofit insulasi setelah konstruksi jauh lebih sulit
  ];

  for (const cid of caveatClaims) {
    const entry = ledger.entries.find((e) => e.claim_id === cid);
    assert.ok(entry, `Ledger must record ${cid}`);
    assert.strictEqual(entry.selection_status, 'SELECTED', `${cid} must be SELECTED`);
    assert.strictEqual(entry.relevance_class, 'SAFETY_CAVEAT', `${cid} must be classified as SAFETY_CAVEAT`);

    const verifiedItem = thermalBrief.verified_evidence.find((v) => v.claim_id === cid);
    assert.ok(verifiedItem, `${cid} must be in verified_evidence`);
    assert.strictEqual(verifiedItem.relevance_class, 'SAFETY_CAVEAT');
  }

  console.log('  ✅ PASS: All critical safety caveats, humidity consequences, and installation constraints preserved.');
}

// ----------------------------------------------------------------------------
// Test 6: Unrelated general insulation content is not automatically selected
// ----------------------------------------------------------------------------
console.log('Test 6: Unrelated general insulation content is not automatically selected');
{
  const peripheralClaims = [
    'CLM-008', // Cavity wall brick ties and thermal bridging
    'CLM-009', // Internal masonry wall heat flow
    'CLM-018', // Cavity insulation slump over time
    'CLM-023', // Attic radiant barrier aluminium foil
    'CLM-034', // Radiant foil dust accumulation on attic floor
    'CLM-046', // Loose-fill cellulose settling in wall studs
    'CLM-047'  // Structural insulated panel splines
  ];

  for (const cid of peripheralClaims) {
    const entry = ledger.entries.find((e) => e.claim_id === cid);
    assert.ok(entry, `Ledger must record entry for peripheral claim ${cid}`);
    assert.strictEqual(entry.selection_status, 'NOT_SELECTED', `${cid} must NOT be selected for kusen aluminium`);
    assert.strictEqual(entry.relevance_class, 'PERIPHERAL_CONTEXT', `${cid} must be PERIPHERAL_CONTEXT`);
    assert.ok(
      entry.selection_reason.includes('PERIPHERAL_BUILDING_ENVELOPE'),
      `Selection reason must explain envelope mismatch: got "${entry.selection_reason}"`
    );

    // Must NOT be in verified_evidence
    const inVerified = thermalBrief.verified_evidence.some((v) => v.claim_id === cid);
    assert.strictEqual(inVerified, false, `${cid} must not be in verified_evidence`);
  }

  console.log('  ✅ PASS: Cavity wall ties, loose-fill cellulose, and attic radiant foils properly demoted.');
}

// ----------------------------------------------------------------------------
// Test 7: Claim IDs and source references remain stable
// ----------------------------------------------------------------------------
console.log('Test 7: Claim IDs and source references remain stable');
{
  for (const verified of thermalBrief.verified_evidence) {
    // 1. Claim ID must match an original claim in artBPack
    const originalClaim = artBPack.claim_inventory.find((c) => (c.claim_id || c.id) === verified.claim_id);
    assert.ok(originalClaim, `Verified claim ${verified.claim_id} must exist in original pack inventory`);

    // 2. Statement must be word-for-word identical
    const origStatement = originalClaim.statement || originalClaim.claim_text || originalClaim.text;
    assert.strictEqual(verified.fact, origStatement, `Statement for ${verified.claim_id} must not be altered`);

    // 3. Provenance metadata in ledger entry must match source pack
    const ledgerEntry = ledger.entries.find((e) => e.claim_id === verified.claim_id);
    assert.ok(ledgerEntry, `Ledger entry must exist for ${verified.claim_id}`);
    assert.strictEqual(ledgerEntry.exact_supporting_text_reference.length > 0, true, 'Supporting text reference must not be empty');
  }

  console.log('  ✅ PASS: 100% stable claim identities and word-for-word proposition integrity.');
}

// ----------------------------------------------------------------------------
// Test 8: Empty or insufficient evidence does not yield an artificial PASS
// ----------------------------------------------------------------------------
console.log('Test 8: Empty or insufficient evidence does not yield an artificial PASS');
{
  // Test reference stub CLM-041 from artBPack
  const stubEntry = ledger.entries.find((e) => e.claim_id === 'CLM-041');
  assert.ok(stubEntry, 'CLM-041 must exist in ledger');
  assert.strictEqual(stubEntry.selection_status, 'NOT_SELECTED', 'CLM-041 stub must NOT be selected');
  assert.strictEqual(stubEntry.relevance_class, 'INSUFFICIENT_EVIDENCE', 'CLM-041 must be INSUFFICIENT_EVIDENCE');

  // Test with empty evidence pack
  const emptyPack = {
    evidence_pack_id: 'pack_empty',
    topic: 'Topik Tanpa Bukti',
    claim_inventory: [],
    sources: [],
    evidence_passages: []
  };

  const emptyBrief = compileEditorialBrief({
    topic: 'Topik Tanpa Bukti',
    evidencePack: emptyPack,
    authorSafeClaims: []
  });

  assert.strictEqual(emptyBrief.verified_evidence.length, 0, 'Empty evidence pack must yield 0 verified_evidence');
  assert.strictEqual(emptyBrief.claim_selection_ledger?.total_claims_in_pack, 0);
  assert.strictEqual(emptyBrief.claim_selection_ledger?.selected_count, 0);

  console.log('  ✅ PASS: Incomplete reference stubs (< 50 chars) and empty packs reject gracefully.');
}

// ----------------------------------------------------------------------------
// Test 9: Topic selection adapts to different article families
// ----------------------------------------------------------------------------
console.log('Test 9: Topic selection adapts to different article families');
{
  // Family A: MATERIAL_COMPARISON (Atap Metal vs Genteng Beton)
  const roofTopic = 'Atap Metal Pasir vs Genteng Beton: Perbandingan Bobot, Peredaman Panas, dan Biaya Rangka';
  const roofBrief = compileEditorialBrief({
    topic: roofTopic,
    requestedTitle: roofTopic,
    evidencePack: artBPack, // Pass the same pack to observe family-aware selection
    authorSafeClaims: safeClaims
  });

  assert.strictEqual(roofBrief.article_family, 'MATERIAL_COMPARISON');
  // For roof topic, fenestration claims like CLM-015 (polyamide thermal break for window frame) should NOT be selected as core
  const roofLedger = roofBrief.claim_selection_ledger;
  const clm015InRoof = roofLedger.entries.find((e) => e.claim_id === 'CLM-015');
  assert.ok(clm015InRoof, 'CLM-015 must exist in roof ledger');
  assert.strictEqual(
    clm015InRoof.selection_status,
    'NOT_SELECTED',
    'Window frame thermal break CLM-015 must NOT be selected for a roof comparison article'
  );

  // Family B: INSPIRATION_DECOR (Balkon Minimalis)
  const decorTopic = 'Ide Penataan Balkon Sempit Rumah Minimalis: Pilihan Furnitur Ramping dan Tanaman Tangguh';
  const decorBrief = compileEditorialBrief({
    topic: decorTopic,
    requestedTitle: decorTopic,
    evidencePack: artBPack,
    authorSafeClaims: safeClaims
  });

  assert.strictEqual(decorBrief.article_family, 'INSPIRATION_DECOR');
  const decorLedger = decorBrief.claim_selection_ledger;
  const clm015InDecor = decorLedger.entries.find((e) => e.claim_id === 'CLM-015');
  assert.ok(clm015InDecor, 'CLM-015 must exist in decor ledger');
  assert.strictEqual(
    clm015InDecor.selection_status,
    'NOT_SELECTED',
    'Window frame thermal break CLM-015 must NOT be selected for a decor article'
  );

  console.log('  ✅ PASS: Topic selection correctly suppresses fenestration claims in roof and decor families.');
}

// ----------------------------------------------------------------------------
// Test 10: Historical grounding remains fail-closed
// ----------------------------------------------------------------------------
console.log('Test 10: Historical grounding remains fail-closed');
{
  // 1. Test ungrounded manuscript with invented numbers and missing claims
  const fakeDraft = `
# Kusen Aluminium Berembun dan Solusinya

Kusen aluminium rumah Anda pasti mengalami jembatan termal karena suhu kaca mencapai tepat 8.2 derajat Celsius.
Biaya pasang thermal break adalah Rp 4.500.000 per meter persegi berdasarkan standar Eurocode 99.
`;

  const fakeEnvelope = {
    article_markdown: fakeDraft,
    claim_usage: [
      {
        claim_id: 'CLM-999-FAKE',
        article_excerpt: 'Kusen aluminium rumah Anda pasti mengalami jembatan termal',
        usage_type: 'DIRECT_PARAPHRASE'
      }
    ]
  };

  const groundResult = validateClaimGrounding(fakeEnvelope, artBPack, safeClaims);

  assert.strictEqual(groundResult.isValid, false, 'Ungrounded envelope with fake claims must FAIL grounding gate');
  assert.ok(
    groundResult.errors.length > 0,
    'Grounding gate must record errors for nonexistent claims'
  );
  assert.ok(
    groundResult.unrecognizedClaimIds.includes('CLM-999-FAKE'),
    'Unrecognized claim CLM-999-FAKE must be caught'
  );

  // 2. Test Joko prompt builder with selected claims: verifies prompt length & leak check
  const prompt = buildJokoPrompt({
    topic: thermalBridgeTopic,
    requestedTitle: thermalBridgeTopic,
    evidencePack: artBPack,
    authorSafeClaims: safeClaims,
    editorialBrief: thermalBrief
  });

  assert.ok(prompt.userPrompt.includes('# FAKTA & KLAIM TEKNIS AMAN (AUTHOR SAFE CLAIMS)'));
  assert.ok(prompt.userPrompt.includes('[CLM-001] (CORE_MECHANISM)'));
  assert.ok(prompt.userPrompt.includes('[CLM-015] (CORE_SOLUTION)'));
  assert.ok(!prompt.userPrompt.includes('[CLM-025]'), 'Excluded foreign regulation CLM-025 must NOT be in user prompt');
  assert.ok(!prompt.userPrompt.includes('[CLM-008]'), 'Excluded cavity wall CLM-008 must NOT be in user prompt');

  const leakAudit = auditPromptSemanticLeaks(prompt, {
    topic: thermalBridgeTopic,
    requestedTitle: thermalBridgeTopic,
    evidencePack: artBPack,
    authorSafeClaims: safeClaims,
    editorialBrief: thermalBrief
  });

  assert.strictEqual(leakAudit.passed, true, `Prompt semantic leak audit must PASS: ${leakAudit.rejectionReason || ''}`);

  console.log('  ✅ PASS: Historical grounding verification remains fail-closed and prompt leaks are zero.');
}

console.log('\n================================================================');
console.log('🎉 ALL 10 EVIDENCE PIPELINE PHASE 2A TESTS PASSED SUCCESSFULLY!');
console.log('================================================================\n');
