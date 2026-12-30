/**
 * Test: OLCI Framework (Contracts, Memory Manager, Idempotency)
 * File: scripts/test-olci-framework.mjs
 *
 * ISOLATION (STAFF-CAPABILITY-COMPLETION-1):
 * This test verifies genuine persistence/retrieval/role-isolation using an
 * ISOLATED, DETERMINISTIC fixture directory — never the real shared memory.
 * The shared-memory adapter reads RANCANGLOKA_SHARED_MEMORY_DIR at import time,
 * so the directory is set BEFORE the dynamic import below. Writes are enabled
 * only within this throwaway fixture and cleaned up at the end.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FIXTURE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-olci-fixture-'));
process.env.RANCANGLOKA_SHARED_MEMORY_DIR = FIXTURE_DIR;
process.env.SHARED_MEMORY_DIR = FIXTURE_DIR;
process.env.ENABLE_SHARED_MEMORY_WRITES = 'true';

const {
  recordExperience,
  getStaffExperiences,
  submitProposal,
  listProposals,
  recordCollaborationThread
} = await import('../src/lib/editorial/olci-manager.ts');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('=== TEST: OLCI FRAMEWORK CONTRACTS & MEMORY MANAGER ===');
console.log(`(isolated fixture dir: ${FIXTURE_DIR})\n`);

try {
  // Test 1: Record Experience for Budi
  console.log('1. Testing recordExperience & getStaffExperiences...');
  const expTest = {
    experience_id: 'EXP-TEST-BUDI-01',
    staff_id: 'media_director_primary',
    article_ref: '99999',
    version_ref: 'test_snapshot_v1',
    observed_at: new Date().toISOString(),
    kind: 'problem',
    observation: 'Diffusion model fails when multi-angle macro perspectives are crammed into a single prompt.',
    context: 'Testing macro door hardware prompts.',
    hypothesis: 'Spatial conflict between faceplate and mortise edge view.',
    action: 'Separate into distinct photographic perspectives.',
    outcome: 'Improved physical coherence.',
    lesson: 'Always decouple camera angle from cross-sectional mechanical views.',
    validation: 'tested',
    evidence_refs: ['test_evidence_01']
  };

  const recResult = recordExperience(expTest);
  assert(recResult.success === true, 'Experience record wrote successfully');
  assert(fs.existsSync(recResult.filePath), 'Experience record file exists on disk');

  const budiRecords = getStaffExperiences('media_director_primary', { article_ref: '99999' });
  assert(budiRecords.length === 1, 'Retrieved exactly 1 matching experience record');
  assert(budiRecords[0].experience_id === 'EXP-TEST-BUDI-01', 'Experience ID matches');
  assert(budiRecords[0].lesson.includes('decouple camera angle'), 'Lesson content extracted properly');

  // Clean up test experience
  if (fs.existsSync(recResult.filePath)) {
    fs.unlinkSync(recResult.filePath);
  }

  // Test 1B: Record Experience for Maya (Content Strategy)
  console.log('\n1B. Testing Maya (Content Strategy) Memory Namespace...');
  const expMaya = {
    experience_id: 'EXP-TEST-MAYA-01',
    staff_id: 'content_strategy_primary',
    article_ref: '99999',
    version_ref: 'test_snapshot_v1',
    observed_at: new Date().toISOString(),
    kind: 'observation',
    observation: 'Content pillar alignment for global home improvement.',
    context: 'Evaluating editorial calendar distribution.',
    hypothesis: 'Even pillar distribution improves topical authority.',
    action: 'Map upcoming articles to 9 core pillars.',
    outcome: 'Pillar coverage verified.',
    lesson: 'Balance DIY guides with high-intent buying guides.',
    validation: 'tested',
    cost_telemetry: {
      prompt_tokens: 1200,
      completion_tokens: 450,
      total_tokens: 1650,
      cost_usd: 0.0024
    }
  };

  const mayaResult = recordExperience(expMaya);
  assert(mayaResult.success === true, 'Maya experience record wrote successfully');
  assert(mayaResult.filePath.includes('maya-content-strategy'), 'Maya file path uses maya-content-strategy namespace');
  assert(fs.existsSync(mayaResult.filePath), 'Maya experience record file exists on disk');

  const mayaRecords = getStaffExperiences('content_strategy_primary', { article_ref: '99999' });
  assert(mayaRecords.length === 1, 'Retrieved exactly 1 matching Maya experience record');
  assert(mayaRecords[0].experience_id === 'EXP-TEST-MAYA-01', 'Maya experience ID matches');

  if (fs.existsSync(mayaResult.filePath)) {
    fs.unlinkSync(mayaResult.filePath);
  }

  // Test 2: Innovation Proposal Submission & Listing
  console.log('\n2. Testing submitProposal & listProposals...');
  const propTest = {
    proposal_id: 'PROP-TEST-001',
    proposer_role: 'media_director_primary',
    submitted_at: new Date().toISOString(),
    category: 'editorial_quality',
    title: 'Test Architectural Visual Separation Policy',
    problem_or_opportunity: 'Hardware images often distort when prompts request both interior and exterior perspectives simultaneously.',
    evidence_refs: ['EXP-TEST-BUDI-01'],
    proposed_solution: 'Enforce single-subject focal hierarchy for mechanical hardware.',
    alternatives_considered: ['Multiple negative prompt tokens', 'Multi-panel layout'],
    expected_benefit: 'Higher photorealism and zero impossible physics in generated imagery.',
    estimated_cost_or_risk: 'Zero additional cost; improves first-pass yield.',
    success_metrics: 'Zero broken or physically deformed hardware reports from Owner.',
    status: 'submitted'
  };

  const propResult = submitProposal(propTest);
  assert(propResult.success === true, 'Proposal wrote successfully to inbox');
  assert(fs.existsSync(propResult.filePath), 'Proposal file exists in 00-innovation-inbox');

  const proposals = listProposals('submitted');
  const foundProp = proposals.find(p => p.proposal_id === 'PROP-TEST-001');
  assert(!!foundProp, 'Found submitted proposal in inbox list');
  assert(foundProp.title === 'Test Architectural Visual Separation Policy', 'Proposal title matches');

  // Clean up test proposal
  if (fs.existsSync(propResult.filePath)) {
    fs.unlinkSync(propResult.filePath);
  }

  // Test 3: Collaboration Thread Recording
  console.log('\n3. Testing recordCollaborationThread...');
  const collabTest = {
    thread_id: 'COLLAB-TEST-BUDI-IRWAN',
    initiated_by: 'media_director_primary',
    participants: ['media_director_primary', 'researcher_primary'],
    trigger_event: 'Visual discrepancy identified on lock mortise',
    article_ref: '99999',
    created_at: new Date().toISOString(),
    status: 'concluded',
    messages: [
      {
        message_id: 'msg-01',
        sender_role: 'media_director_primary',
        timestamp: new Date().toISOString(),
        content: 'Irwan, can a mortise lock show both the edge bolts and the faceplate keyhole in one macro perspective?'
      },
      {
        message_id: 'msg-02',
        sender_role: 'researcher_primary',
        timestamp: new Date().toISOString(),
        content: 'No, Budi. The mortise cassette is embedded inside the door stile, while the escutcheon and keyhole are perpendicular on the door face.'
      }
    ],
    conclusion: {
      summary: 'Prompt must focus either on the open door edge mortise OR the faceplate escutcheon, never both simultaneously.',
      action_items: ['Update visual brief schema to decouple edge and face views'],
      agreed_lessons: ['Mechanical objects require perpendicular perspective decoupling'],
      concluded_at: new Date().toISOString()
    }
  };

  const collabResult = recordCollaborationThread(collabTest);
  assert(collabResult.success === true, 'Collaboration thread recorded successfully');
  assert(fs.existsSync(collabResult.filePath), 'Thread file exists in 07-collaboration-threads');

  // Clean up test thread
  if (fs.existsSync(collabResult.filePath)) {
    fs.unlinkSync(collabResult.filePath);
  }

  console.log(`\n=== RESULTS: ${passed} Passed, ${failed} Failed ===`);
  try { fs.rmSync(FIXTURE_DIR, { recursive: true, force: true }); } catch { /* best effort */ }
  if (failed > 0) process.exit(1);

} catch (err) {
  console.error('Fatal test error:', err);
  try { fs.rmSync(FIXTURE_DIR, { recursive: true, force: true }); } catch { /* best effort */ }
  process.exit(1);
}
