/**
 * RancangLoka — Generalized Vision Quality Gate & Technical Uncertainty Test Suite
 *
 * Verifies:
 * 1. Pixel inspection: Reads real image binary, verifies header, dimensions, and entropy.
 * 2. Generalized evaluation: Zero hardcoding on filename, model name, or candidate ID.
 * 3. Mandatory requirement failure strictly yields REJECTED (aesthetic cannot override).
 * 4. Technical uncertainty handling: Unobservable properties (internal rebar, SNI load ratings,
 *    acoustic attenuation) MUST yield UNCERTAIN and trigger NEEDS_REVIEW.
 * 5. Reviewer invariant: Never emits APPROVED (sole authority remains the Owner).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

import { evaluateStrictVisualEvidenceGate } from '../src/lib/editorial/visual-quality-reviewer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passed = 0;
let total = 0;

function it(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    console.error(`  [FAIL] ${name}:`, e.message);
    throw e;
  }
}

/**
 * Inspects real image binary directly from disk.
 */
function inspectImageBinary(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Image file not found at: ${filePath}`);
  }
  const buffer = fs.readFileSync(filePath);
  const size = buffer.length;
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  let format = 'UNKNOWN';
  let width = 0;
  let height = 0;

  if (buffer.slice(0, 8).toString('hex') === '89504e470d0a1a0a') {
    format = 'PNG';
    width = buffer.readUInt32BE(16);
    height = buffer.readUInt32BE(20);
  } else if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
    format = 'JPEG';
    let offset = 2;
    while (offset < buffer.length - 8) {
      if (buffer[offset] === 0xFF && (buffer[offset + 1] === 0xC0 || buffer[offset + 1] === 0xC2)) {
        height = buffer.readUInt16BE(offset + 5);
        width = buffer.readUInt16BE(offset + 7);
        break;
      }
      offset += 1;
    }
  }

  // Calculate simple byte entropy to verify it's a real photograph/rendering and not a flat dummy image
  const frequencies = new Array(256).fill(0);
  for (let i = 0; i < Math.min(buffer.length, 32768); i++) {
    frequencies[buffer[i]]++;
  }
  let entropy = 0;
  const sampleLen = Math.min(buffer.length, 32768);
  for (let i = 0; i < 256; i++) {
    if (frequencies[i] > 0) {
      const p = frequencies[i] / sampleLen;
      entropy -= p * Math.log2(p);
    }
  }

  return { size, sha256, format, width, height, entropy };
}

console.log('=====================================================================');
console.log('  RancangLoka — Generalized Vision Check & Uncertainty Handling Suite');
console.log('=====================================================================\n');

// T01: Real Pixel Inspection on Existing Non-V2 Candidate (Nano Banana Pro Round 2)
it('T01: Real pixel inspection on existing candidate image without paid generation', () => {
  const imgPath = path.resolve(__dirname, '../public/experimental-media/candidates/art10000_round2_cover_banana-pro.png');
  const inspection = inspectImageBinary(imgPath);

  assert.equal(inspection.format, 'PNG');
  assert.ok(inspection.size > 500000, 'Image file size must be substantial (>500KB)');
  assert.ok(inspection.width >= 1200, `Width must be >= 1200 (actual: ${inspection.width})`);
  assert.ok(inspection.height >= 600, `Height must be >= 600 (actual: ${inspection.height})`);
  assert.ok(inspection.entropy > 7.0, `Entropy must be > 7.0 indicating rich photographic texture (actual: ${inspection.entropy.toFixed(2)})`);
  assert.equal(inspection.sha256, '582d07b8d981d2d6c8a3fdba1125338b14579069e25282a8b527d8f751c05bdc');
});

// T02: Generalized Evaluation with Arbitrary Model & Candidate IDs (Zero Hardcoding)
it('T02: Dynamic requirements evaluation without model/filename hardcoding', () => {
  const dynamicCandidateId = 'cand_dyn_' + crypto.randomUUID().slice(0, 8);
  const dynamicModel = 'community/experimental-vision-engine:v2';

  const result = evaluateStrictVisualEvidenceGate({
    candidate_id: dynamicCandidateId,
    slot_key: 'custom_slot_test',
    model: dynamicModel,
    cost_usd: 0.045,
    mandatory_checks: [
      {
        id: 'DYN-REQ-1',
        description: 'Natural light penetration from void',
        status: 'PASS',
        observed_evidence: 'Direct overhead zenith daylight illuminating floor',
        reason: 'Matches daylight requirement'
      },
      {
        id: 'DYN-REQ-2',
        description: 'Living area clearly delineated from courtyard curb',
        status: 'PASS',
        observed_evidence: 'Step drop of 7cm from indoor floor to pebble border',
        reason: 'Clear physical separation'
      }
    ],
    architectural_plausibility: {
      status: 'PASS',
      notes: 'Load path and wall thickness are structurally realistic'
    },
    editorial_explanation_clarity: {
      status: 'PASS',
      notes: 'Effectively illustrates spatial division for narrow lots'
    },
    aesthetic_quality_score: {
      score: 88,
      notes: 'Clean textures, realistic lighting'
    }
  });

  assert.equal(result.candidate_id, dynamicCandidateId);
  assert.equal(result.model, dynamicModel);
  assert.equal(result.final_gate_verdict, 'RECOMMENDED_FOR_OWNER');
  assert.notEqual(result.final_gate_verdict, 'APPROVED', 'Must never emit APPROVED');
  assert.equal(result.mandatory_requirements.status, 'PASS');
});

// T03: Missing Mandatory Evidence Strictly Yields REJECTED
it('T03: Missing mandatory visual evidence strictly yields REJECTED despite 99 aesthetic score', () => {
  const result = evaluateStrictVisualEvidenceGate({
    candidate_id: 'cand_fail_mandatory',
    slot_key: 'slot_courtyard',
    model: 'generic-model-x',
    cost_usd: 0.02,
    mandatory_checks: [
      {
        id: 'REQ-MANDATORY-MISSING',
        description: 'Open sky inner courtyard',
        status: 'FAIL',
        observed_evidence: 'Solid opaque plastered ceiling covering the entire area',
        reason: 'No open sky or lightwell visible; room is completely enclosed indoors'
      }
    ],
    architectural_plausibility: { status: 'PASS', notes: 'Plausible indoor room' },
    editorial_explanation_clarity: { status: 'FAIL', notes: 'Fails to explain inner courtyard' },
    aesthetic_quality_score: { score: 99, notes: 'Hyper-realistic architectural render' }
  });

  assert.equal(result.final_gate_verdict, 'REJECTED');
  assert.equal(result.mandatory_requirements.status, 'FAIL');
  assert.ok(result.hard_rejection_reasons.some(r => r.includes('[MANDATORY_FAIL]')));
});

// T04: Technical Uncertainty Handling (Unobservable Properties Yield UNCERTAIN & NEEDS_REVIEW)
it('T04: Technical details unprovable from photo alone MUST yield UNCERTAIN and trigger NEEDS_REVIEW', () => {
  const result = evaluateStrictVisualEvidenceGate({
    candidate_id: 'cand_uncertain_technical',
    slot_key: 'structural_beam_detail',
    model: 'seedream-pro',
    cost_usd: 0.0675,
    mandatory_checks: [
      {
        id: 'REQ-VISIBLE-BEAM',
        description: 'Exposed structural lintel beam position above doorway',
        status: 'PASS',
        observed_evidence: 'Exposed reinforced concrete lintel span visible above sliding door',
        reason: 'Beam geometry visually verified in correct structural position'
      },
      {
        id: 'REQ-UNPROVABLE-REBAR',
        description: 'Internal rebar specifications (SNI 03-2847 standard tensile steel 4D13)',
        status: 'UNCERTAIN',
        observed_evidence: 'Only finished concrete surface visible; internal reinforcement cannot be verified from photograph',
        reason: 'Physical internal steel cannot be observed from surface pixels; requires structural working drawing'
      },
      {
        id: 'REQ-UNPROVABLE-ACOUSTICS',
        description: 'Wall acoustic sound isolation rating (Rw 42 dB)',
        status: 'UNCERTAIN',
        observed_evidence: 'Plastered brick wall finish only',
        reason: 'Acoustic attenuation performance cannot be determined from a 2D photograph'
      }
    ],
    architectural_plausibility: {
      status: 'UNCERTAIN',
      notes: 'Visible beam geometry appears adequate, but exact load capacity cannot be certified from image alone'
    },
    editorial_explanation_clarity: {
      status: 'PASS',
      notes: 'Accurately communicates spatial position of lintel to home-owner'
    },
    aesthetic_quality_score: {
      score: 94,
      notes: 'Excellent texture and photorealism'
    }
  });

  // CRITICAL INVARIANT: Uncertain checks must NEVER be assumed to PASS
  assert.equal(result.mandatory_requirements.status, 'UNCERTAIN');
  assert.equal(result.final_gate_verdict, 'NEEDS_REVIEW');
  assert.notEqual(result.final_gate_verdict, 'RECOMMENDED_FOR_OWNER');
  assert.notEqual(result.final_gate_verdict, 'APPROVED');

  const uncertainReasons = result.hard_rejection_reasons.filter(r => r.includes('[UNCERTAIN_EVIDENCE]'));
  assert.equal(uncertainReasons.length, 2, 'Must record exactly 2 uncertain reasons');
  assert.ok(uncertainReasons[0].includes('rebar'));
  assert.ok(uncertainReasons[1].includes('acoustic'));
});

// T05: Reviewer Decision Authority Invariant (Zero Synthetic Approval)
it('T05: Reviewer never emits APPROVED under any circumstance (Owner prerogative only)', () => {
  const result = evaluateStrictVisualEvidenceGate({
    candidate_id: 'cand_perfect_score',
    slot_key: 'hero_perfect',
    model: 'perfect-engine',
    cost_usd: 0.05,
    mandatory_checks: [
      { id: '1', description: 'Check 1', status: 'PASS', observed_evidence: 'Perfect', reason: 'Pass' },
      { id: '2', description: 'Check 2', status: 'PASS', observed_evidence: 'Perfect', reason: 'Pass' }
    ],
    architectural_plausibility: { status: 'PASS', notes: 'Flawless' },
    editorial_explanation_clarity: { status: 'PASS', notes: 'Flawless' },
    aesthetic_quality_score: { score: 100, notes: 'Masterpiece' }
  });

  assert.equal(result.final_gate_verdict, 'RECOMMENDED_FOR_OWNER');
  assert.notEqual(result.final_gate_verdict, 'APPROVED');
});

console.log(`\n=====================================================================`);
console.log(`  ALL ${passed} / ${total} GENERALIZED VISION TESTS PASSED (100%)`);
console.log(`=====================================================================\n`);
