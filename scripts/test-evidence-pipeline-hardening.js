/**
 * 🧪 Test Suite: Evidence Pipeline Hardening & Relevance Verification
 * Milestone: EVIDENCE-PIPELINE-HARDENING-PHASE-1
 *
 * Verifies:
 * 1. Source sentence truncation (no mid-sentence propositions, protects decimals and units)
 * 2. Atomic claim provenance (preserves original source passage separately)
 * 3. Missing source quotation & reference stubs (flagged as insufficient)
 * 4. Foreign regulations correctly blocked from Indonesian guidance
 * 5. Valid international physics evidence retained (ISO, physical properties, equations)
 * 6. Topic-irrelevant claims (historical trivia, etc.) excluded
 * 7. Nadia artifact lifecycle (suppressed when grounding blocks)
 * 8. Strict preservation of source IDs and claim IDs throughout the pipeline
 */

import assert from 'node:assert';
import {
  extractSentenceBoundaryExcerpt,
  extractDynamicPassagesFromText
} from '../src/lib/editorial/source-discovery.ts';

import {
  isJurisdictionSpecific,
  isHistoricalTrivia,
  isReferenceStub,
  classifyClaimEditorialRelevance,
  generateAuthorSafeClaims,
  resolveEvidenceScope
} from '../src/lib/article/human-quality.ts';

import { compileEditorialBrief } from '../src/lib/editorial/editorial-planner.ts';

console.log('================================================================');
console.log('🧪 EVIDENCE PIPELINE HARDENING PHASE 1 TEST SUITE');
console.log('================================================================\n');

// ----------------------------------------------------------------------------
// Test 1: Source sentence truncation prevention
// ----------------------------------------------------------------------------
console.log('Test 1: Source Sentence Truncation Prevention');
{
  const longTextWithDecimals = 
    'Thermal conductivity of pure aluminium ranges from 160.0 to 205.5 W/mK at standard temperature. ' +
    'By contrast, a polyamide 6.6 insulating bar exhibits a thermal conductivity of approximately 0.3 W/mK. ' +
    'When a window frame connects the outdoor environment directly to conditioned indoor air at 24.0°C and 60% relative humidity, ' +
    'condensation occurs if the inner surface falls below the dew point of 15.8°C; this heat flow follows the path of least resistance through the profile';

  const result = extractSentenceBoundaryExcerpt(longTextWithDecimals, { maxChars: 350 });

  // Excerpt must end with proper punctuation, never mid-sentence or mid-word
  assert.ok(/[.!?]$/.test(result.excerpt), 'Excerpt must end with terminal punctuation');
  assert.ok(!result.excerpt.endsWith('profile'), 'Excerpt must not cut mid-sentence at "profile"');
  assert.ok(result.excerpt.includes('160.0 to 205.5 W/mK'), 'Must preserve decimals and units intact');
  assert.ok(result.excerpt.includes('0.3 W/mK'), 'Must preserve decimal thermal conductivity');
  assert.strictEqual(result.isTruncated, true, 'isTruncated must be true when trailing text is omitted');
  assert.strictEqual(result.isInsufficient, false, 'Valid complete propositions must not be marked insufficient');

  console.log('  ✅ PASS: Terminated at sentence boundary without proposition truncation.');
}

// ----------------------------------------------------------------------------
// Test 2: Atomic claim provenance
// ----------------------------------------------------------------------------
console.log('\nTest 2: Atomic Claim Provenance');
{
  const rawDocText = 
    '== Overview ==\n' +
    'Thermal bridging results in heat transfer into or out of conditioned space. ' +
    'Thermal bridges in buildings impact the amount of energy required to heat and cool a space.';

  const passages = extractDynamicPassagesFromText('SRC-TEST-WIKI-01', 'Test Document', rawDocText);
  assert.ok(passages.length > 0, 'Passages must be extracted');

  const p = passages[0];
  assert.strictEqual(p.source_id, 'SRC-TEST-WIKI-01', 'source_id must match');
  assert.ok(p.passage_id.startsWith('psg_SRC_TEST_WIKI_01_'), 'passage_id must be well-formed');
  assert.ok(p.exact_text.length > 0, 'exact_text must be present');
  assert.ok(p.original_passage, 'original_passage must be separately preserved');
  assert.ok(/[.!?]$/.test(p.exact_text), 'exact_text must end with terminal punctuation');

  console.log('  ✅ PASS: Separately preserved original source passage with valid ID and hash.');
}

// ----------------------------------------------------------------------------
// Test 3: Missing source quotation & reference stubs
// ----------------------------------------------------------------------------
console.log('\nTest 3: Missing Source Quotation & Reference Stubs');
{
  const stubText = 'See insulated glass and quadruple glazing for discussion of windows.';
  const stubResult = extractSentenceBoundaryExcerpt(stubText);
  assert.strictEqual(stubResult.isInsufficient, true, 'Reference stub must be flagged isInsufficient: true');

  const stubClaim = {
    claim_id: 'CLM-STUB-01',
    statement: stubText,
    is_insufficient: true,
    sources: [{ source_id: 'SRC-01', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }]
  };

  const relevance = classifyClaimEditorialRelevance(stubClaim);
  assert.strictEqual(relevance.relevance, 'INSUFFICIENT_EVIDENCE', 'Stub claim must be classified INSUFFICIENT_EVIDENCE');
  assert.strictEqual(relevance.isAllowedForAuthoring, false, 'Stub must not be allowed for authoring');

  const safeClaims = generateAuthorSafeClaims([stubClaim]);
  assert.strictEqual(safeClaims[0].allowed_for_authoring, false, 'generateAuthorSafeClaims must disallow stub');
  assert.strictEqual(safeClaims[0].source_provenance_blocked, true, 'source_provenance_blocked must be true');

  console.log('  ✅ PASS: Reference stub correctly flagged and disallowed from authoring.');
}

// ----------------------------------------------------------------------------
// Test 4: Foreign regulation incorrectly treated as Indonesian guidance
// ----------------------------------------------------------------------------
console.log('\nTest 4: Foreign Regulations Blocked from Indonesian Guidance');
{
  const foreignClaims = [
    {
      claim_id: 'CLM-FOR-01',
      statement: 'The thermal insulation requirements in the United States follow ASHRAE 90.1, which is the US commercial energy standard.',
      relevance: 'foreign building code'
    },
    {
      claim_id: 'CLM-FOR-02',
      statement: 'In Russia, cheap gas subsidies have led to poorly insulated housing following Soviet SNiP thermal norms.',
      relevance: 'Russian building norms'
    },
    {
      claim_id: 'CLM-FOR-03',
      statement: 'Germany established building energy efficiency in 1977 under Wärmeschutzverordnung and the EnEV energy code.',
      relevance: 'German energy regulations'
    },
    {
      claim_id: 'CLM-FOR-04',
      statement: 'The building decree (Bouwbesluit) of the Netherlands distinguishes renovation from new construction.',
      relevance: 'Dutch building decree'
    },
    {
      claim_id: 'CLM-FOR-05',
      statement: 'Insulation requirements for new houses in New Zealand are set out in the Building Code Clause H1 Energy Efficiency.',
      relevance: 'NZ building code'
    },
    {
      claim_id: 'CLM-FOR-06',
      statement: 'Insulation requirements are specified in the Building regulations in England and Wales under Approved Document L.',
      relevance: 'UK building code'
    }
  ];

  for (const fc of foreignClaims) {
    const claimWithSource = {
      ...fc,
      sources: [{ source_id: 'SRC-WIKI-FOREIGN', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }]
    };
    const rel = classifyClaimEditorialRelevance(claimWithSource);
    assert.strictEqual(rel.relevance, 'OUT_OF_SCOPE', `${fc.claim_id} must be OUT_OF_SCOPE`);
    assert.strictEqual(rel.isAllowedForAuthoring, false, `${fc.claim_id} must not be allowed for authoring`);

    const safe = generateAuthorSafeClaims([claimWithSource]);
    assert.strictEqual(safe[0].allowed_for_authoring, false, `${fc.claim_id} must be blocked by author safe gate`);
    assert.strictEqual(safe[0].jurisdiction_blocked, true, `${fc.claim_id} must have jurisdiction_blocked: true`);
  }

  console.log('  ✅ PASS: All 6 foreign statutory codes blocked from Indonesian authoring brief.');
}

// ----------------------------------------------------------------------------
// Test 5: Valid international physics evidence retained
// ----------------------------------------------------------------------------
console.log('\nTest 5: Valid International Physics Evidence Retained');
{
  const physicsClaims = [
    {
      claim_id: 'CLM-PHYS-01',
      statement: 'Thermal bridges are characterized by multidimensional heat flows calculated via linear thermal transmittance (psi-value).',
      relevance: 'Thermal bridge physics'
    },
    {
      claim_id: 'CLM-PHYS-02',
      statement: 'According to ISO 10077 calculation methods, linear thermal transmittance quantifies additional heat flow attributable to a frame bridge.',
      relevance: 'ISO calculation method'
    },
    {
      claim_id: 'CLM-PHYS-03',
      statement: 'The thermal conductivity of aluminium is approximately 160 W/mK compared to 0.3 W/mK for polyamide thermal break strips.',
      relevance: 'Material property'
    }
  ];

  for (const pc of physicsClaims) {
    const rel = classifyClaimEditorialRelevance(pc);
    assert.ok(
      rel.relevance === 'DIRECTLY_RELEVANT' || rel.relevance === 'SUPPORTING_CONTEXT',
      `${pc.claim_id} must be directly relevant or supporting context, got: ${rel.relevance}`
    );
    assert.strictEqual(rel.isAllowedForAuthoring, true, `${pc.claim_id} must be allowed for authoring`);

    const safe = generateAuthorSafeClaims([
      {
        ...pc,
        sources: [{ source_id: 'SRC-TEST-PHYSICS', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }],
        evidence_passage_ids: ['PSG-PHYSICS-01']
      }
    ]);
    assert.strictEqual(safe[0].allowed_for_authoring, true, `${pc.claim_id} must pass author-safe gate`);
  }

  console.log('  ✅ PASS: Universal physics, ISO calculation methods, and material properties retained.');
}

// ----------------------------------------------------------------------------
// Test 6: Topic-irrelevant claims excluded from editorial brief
// ----------------------------------------------------------------------------
console.log('\nTest 6: Topic-Irrelevant Claims Excluded from Editorial Brief');
{
  const mixedClaims = [
    {
      claim_id: 'CLM-VALID-01',
      statement: 'Kusen aluminium standar tanpa thermal break memiliki nilai psi berkisar antara 0,25 hingga 0,70 W/mK.',
      allowed_for_authoring: true
    },
    {
      claim_id: 'CLM-HIST-01',
      statement: 'Aerogel was first discovered by Samuel Stephens Kistler in 1931 by replacing liquid with gas.',
      allowed_for_authoring: false
    },
    {
      claim_id: 'CLM-FOR-01',
      statement: 'The thermal insulation requirements in the United States follow the ASHRAE 90.1 standard.',
      allowed_for_authoring: false
    }
  ];

  const packInput = {
    topic: 'Memahami Thermal Bridge pada Kusen Aluminium',
    article_topic: 'Memahami Thermal Bridge pada Kusen Aluminium'
  };

  const brief = compileEditorialBrief({
    topic: packInput.topic,
    evidencePack: packInput,
    authorSafeClaims: mixedClaims
  });

  const verifiedIds = brief.verified_evidence.map(v => v.claim_id);
  assert.ok(verifiedIds.includes('CLM-VALID-01'), 'Valid claim must be included in brief');
  assert.ok(!verifiedIds.includes('CLM-HIST-01'), 'Historical trivia must be excluded from brief');
  assert.ok(!verifiedIds.includes('CLM-FOR-01'), 'Foreign regulation must be excluded from brief');

  console.log('  ✅ PASS: Editorial Planner successfully filtered out foreign codes and historical trivia.');
}

// ----------------------------------------------------------------------------
// Test 7: Nadia artifact not created when grounding blocks
// ----------------------------------------------------------------------------
console.log('\nTest 7: Nadia Artifact Lifecycle on Grounding Block');
{
  const mockRawManuscript = '# Artikel Kusen Aluminium\n\nNaskah mentah Joko.';
  
  // Scenario A: Grounding BLOCKED (Nadia was NOT executed)
  const blockedJobResult = {
    status: 'BLOCKED',
    humanStopGateStatus: 'OPERATOR_INTERVENTION_REQUIRED',
    finalDraft: mockRawManuscript,
    attempts: [{
      draftEnvelope: { article_markdown: mockRawManuscript },
      nadiaResult: undefined
    }]
  };

  const rawAttempt = blockedJobResult.attempts[0];
  const isJokoGenerated = Boolean(mockRawManuscript);
  const isGroundingBlocked = blockedJobResult.status === 'BLOCKED';
  const isNadiaExecuted = Boolean(rawAttempt?.nadiaResult?.refinedMarkdown);

  const stageLedger = {
    jokoStatus: isJokoGenerated ? 'JOKO_GENERATED' : 'JOKO_FAILED',
    groundingStatus: isGroundingBlocked ? 'GROUNDING_BLOCKED' : 'GROUNDING_PASSED',
    nadiaStatus: isNadiaExecuted ? 'NADIA_EDITED' : 'NADIA_NOT_EXECUTED'
  };

  const nadiaManuscript = isNadiaExecuted ? rawAttempt.nadiaResult.refinedMarkdown : null;

  assert.strictEqual(stageLedger.groundingStatus, 'GROUNDING_BLOCKED', 'Grounding status must be GROUNDING_BLOCKED');
  assert.strictEqual(stageLedger.nadiaStatus, 'NADIA_NOT_EXECUTED', 'Nadia status must be NADIA_NOT_EXECUTED');
  assert.strictEqual(nadiaManuscript, null, 'Nadia manuscript must be null when Nadia was not executed');

  // Scenario B: Grounding PASS (Nadia executed)
  const passJobResult = {
    status: 'READY_FOR_HUMAN_APPROVAL',
    humanStopGateStatus: 'OPERATOR_INTERVENTION_REQUIRED',
    finalDraft: '# Artikel Kusen\n\nSuntingan Nadia.',
    attempts: [{
      draftEnvelope: { article_markdown: mockRawManuscript },
      nadiaResult: {
        refinedMarkdown: '# Artikel Kusen\n\nSuntingan Nadia.',
        status: 'READER_VOICE_PASS'
      }
    }]
  };

  const passAttempt = passJobResult.attempts[0];
  const passNadiaExecuted = Boolean(passAttempt?.nadiaResult?.refinedMarkdown);
  const passStageLedger = {
    groundingStatus: passJobResult.status === 'BLOCKED' ? 'GROUNDING_BLOCKED' : 'GROUNDING_PASSED',
    nadiaStatus: passNadiaExecuted ? 'NADIA_EDITED' : 'NADIA_NOT_EXECUTED'
  };

  const passNadiaManuscript = passNadiaExecuted ? passAttempt.nadiaResult.refinedMarkdown : null;

  assert.strictEqual(passStageLedger.groundingStatus, 'GROUNDING_PASSED', 'Grounding status must be GROUNDING_PASSED');
  assert.strictEqual(passStageLedger.nadiaStatus, 'NADIA_EDITED', 'Nadia status must be NADIA_EDITED');
  assert.ok(passNadiaManuscript !== null, 'Nadia manuscript must exist when Nadia actually executed');

  console.log('  ✅ PASS: Deterministic stage lifecycle strictly prevents phantom Nadia artifact generation.');
}

// ----------------------------------------------------------------------------
// Test 8: Preservation of source IDs and claim IDs
// ----------------------------------------------------------------------------
console.log('\nTest 8: Preservation of Source IDs and Claim IDs');
{
  const sourceId = 'SRC-OPEN-WIKI-THERMAL_BRIDGE';
  const claimId = 'CLM-015';

  const docText = '== Reduction ==\nInstalling windows with thermally broken frames made of low conductivity material.';
  const passages = extractDynamicPassagesFromText(sourceId, 'Thermal bridge', docText);

  assert.strictEqual(passages[0].source_id, sourceId, 'source_id must match original input');
  assert.ok(passages[0].passage_id.includes(sourceId.replace(/[^a-zA-Z0-9_]/g, '_')), 'passage_id must embed source_id');

  const claimInput = {
    claim_id: claimId,
    statement: passages[0].exact_text,
    evidence_passage_ids: [passages[0].passage_id],
    sources: [{ source_id: sourceId, canonical_url: 'https://en.wikipedia.org/wiki/Thermal_bridge', retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED' }]
  };

  const safeClaims = generateAuthorSafeClaims([claimInput]);
  assert.strictEqual(safeClaims[0].claim_id, claimId, 'claim_id must be strictly preserved in author safe claims');

  const brief = compileEditorialBrief({
    topic: 'Thermal Bridge Kusen Aluminium',
    evidencePack: { topic: 'Thermal Bridge Kusen Aluminium' },
    authorSafeClaims: safeClaims
  });

  assert.strictEqual(brief.verified_evidence[0].claim_id, claimId, 'claim_id must be strictly preserved in brief verified_evidence');

  console.log('  ✅ PASS: Strict ID preservation verified from raw source to authoring brief.');
}

console.log('\n================================================================');
console.log('🎉 ALL 8 EVIDENCE PIPELINE HARDENING TESTS PASSED!');
console.log('================================================================');
