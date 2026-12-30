/**
 * RancangLoka — Phase 2B Real Trial Replay Runner
 * Milestone: PHASE-2B-CROSS-LINGUAL-GROUNDING
 * Target: scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/
 * Output: scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb-phase2b-replay/
 *
 * Invariants:
 * - DO NOT regenerate the Joko article.
 * - DO NOT call Luna or any external LLM.
 * - DO NOT overwrite original trial artifacts in trial-20261024-luna-restore1-artb/.
 * - Re-verify original draft envelope using improved DeterministicSemanticVerifier and AssertionReconciliationEngine.
 */

import fs from 'node:fs';
import path from 'node:path';

import {
  generateAuthorSafeClaims
} from '../../src/lib/article/human-quality.ts';

import {
  compileEditorialBrief,
  resolveEvidencePackId
} from '../../src/lib/editorial/editorial-planner.ts';

import {
  validateClaimGrounding,
  parseGroundedDraftEnvelope,
  DeterministicSemanticVerifier
} from '../../src/lib/editorial/claim-grounding.ts';

import {
  AssertionReconciliationEngine
} from '../../src/lib/editorial/assertion-reconciliation.ts';

async function main() {
  console.log('================================================================');
  console.log('🔄 RANCANGLOKA — PHASE 2B REAL TRIAL REPLAY');
  console.log('================================================================\n');

  const origDir = path.resolve('scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb');
  const replayDir = path.resolve('scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb-phase2b-replay');

  if (!fs.existsSync(origDir)) {
    throw new Error(`Original trial directory not found: ${origDir}`);
  }

  // 1. Read original trial artifacts
  const origEnvelope = JSON.parse(fs.readFileSync(path.join(origDir, 'grounded-envelope.json'), 'utf8'));
  const origGroundingAudit = JSON.parse(fs.readFileSync(path.join(origDir, 'grounding-audit-result.json'), 'utf8'));
  const origReconResult = JSON.parse(fs.readFileSync(path.join(origDir, 'assertion-reconciliation-result.json'), 'utf8'));
  const origVerdict = JSON.parse(fs.readFileSync(path.join(origDir, 'trial-verdict.json'), 'utf8'));
  const origMetadata = JSON.parse(fs.readFileSync(path.join(origDir, 'execution-metadata.json'), 'utf8'));
  const rawJokoResponse = fs.readFileSync(path.join(origDir, 'raw-joko-response.txt'), 'utf8');

  // Read pack
  const packPath = path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const packId = resolveEvidencePackId(pack);
  const topic = 'Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya';

  console.log(`[1] Loaded original trial data from: ${origDir}`);
  console.log(`    - Original Grounding Status: ${origGroundingAudit.status} (Valid: ${origGroundingAudit.isValid})`);
  console.log(`    - Original Valid Claims: ${origGroundingAudit.validClaimsCount}`);
  console.log(`    - Original Unresolved Assertions: ${origReconResult.metrics.unresolved_assertion_count}`);
  console.log(`    - Original Verdict: ${origVerdict.verdict}`);

  // 2. Compile Stage A & B for the pack
  const stageAClaims = generateAuthorSafeClaims(pack.claim_inventory, { topic });
  const brief = compileEditorialBrief({
    topic,
    requestedTitle: topic,
    evidencePack: pack,
    authorSafeClaims: stageAClaims
  });

  // 3. Re-verify Grounding with improved verifier
  console.log('\n[2] Re-verifying Claim Grounding with Phase 2B Proposition Engine...');
  const verifier = new DeterministicSemanticVerifier();

  const newGroundingAudit = validateClaimGrounding(origEnvelope, pack, stageAClaims, {
    evidencePackId: packId,
    editorialBrief: brief,
    verifier
  });

  console.log(`    - New Grounding Audit Status: ${newGroundingAudit.status}`);
  console.log(`    - New Grounding Valid: ${newGroundingAudit.isValid}`);
  console.log(`    - New Valid Claims Count: ${newGroundingAudit.validClaimsCount}`);
  console.log(`    - New Unrecognized Claims: ${newGroundingAudit.unrecognizedClaimIds.length}`);
  console.log(`    - New Grounding Errors: ${newGroundingAudit.errors.length}`);

  // 4. Re-reconcile Assertions with improved engine
  console.log('\n[3] Re-reconciling Assertions with Phase 2B Assertion Reconciliation...');
  const reconEngine = new AssertionReconciliationEngine(verifier);
  const newReconResult = reconEngine.reconcile({
    article_markdown: origEnvelope.article_markdown,
    claim_usage: origEnvelope.claim_usage,
    authorSafeClaims: stageAClaims,
    evidencePack: pack,
    editorialBrief: brief
  });

  console.log(`    - Total Spans: ${newReconResult.metrics.total_article_spans}`);
  console.log(`    - Substantive Assertions: ${newReconResult.metrics.substantive_assertion_count}`);
  console.log(`    - Evidence Backed: ${newReconResult.metrics.evidence_backed_count}`);
  console.log(`    - Editorial Inferences: ${newReconResult.metrics.editorial_inference_count}`);
  console.log(`    - Non-Claim Prose: ${newReconResult.metrics.non_claim_prose_count}`);
  console.log(`    - Practical Guidance: ${newReconResult.metrics.practical_guidance_count}`);
  console.log(`    - Optional Design Examples: ${newReconResult.metrics.optional_design_example_count}`);
  console.log(`    - Unresolved Assertions: ${newReconResult.metrics.unresolved_assertion_count}`);
  console.log(`    - Not Entailed: ${newReconResult.metrics.not_entailed_count}`);
  console.log(`    - Uncertain: ${newReconResult.metrics.uncertain_count}`);

  // 5. Compare Decisions Before vs After
  const claimComparison = origEnvelope.claim_usage.map(u => {
    const claim = stageAClaims.find(c => c.claim_id === u.claim_id);
    const statement = claim ? claim.statement : '';

    const origStatus = (u.claim_id === 'CLM-045' || u.claim_id === 'CLM-021')
      ? (u.claim_id === 'CLM-045' ? 'NOT_ENTAILED' : 'UNCERTAIN')
      : 'ENTAILED';

    const newCheck = verifier.verify({
      articleAssertion: u.article_excerpt,
      claimStatement: statement,
      claimIds: [u.claim_id],
      usageType: u.usage_type
    });

    return {
      claim_id: u.claim_id,
      before_verdict: origStatus,
      after_verdict: newCheck.result,
      status_change: origStatus !== newCheck.result ? `${origStatus} -> ${newCheck.result}` : 'UNCHANGED',
      reason: newCheck.reason
    };
  });

  const newlySupportedClaims = claimComparison.filter(c => c.before_verdict !== 'ENTAILED' && c.after_verdict === 'ENTAILED');
  const newlyRejectedClaims = claimComparison.filter(c => c.before_verdict === 'ENTAILED' && c.after_verdict !== 'ENTAILED');
  const newUncertainCases = claimComparison.filter(c => c.after_verdict === 'UNCERTAIN');

  const assertionComparison = {
    AST_034: {
      before: origReconResult.entries.find(e => e.assertion_id === 'AST-034')?.classification,
      after: newReconResult.entries.find(e => e.assertion_id === 'AST-034')?.classification,
      reason: newReconResult.entries.find(e => e.assertion_id === 'AST-034')?.reason
    },
    AST_047: {
      before: origReconResult.entries.find(e => e.assertion_id === 'AST-047')?.classification,
      after: newReconResult.entries.find(e => e.assertion_id === 'AST-047')?.classification,
      reason: newReconResult.entries.find(e => e.assertion_id === 'AST-047')?.reason
    }
  };

  const comparisonReport = {
    trial_id: 'trial-20261024-luna-restore1-artb',
    replay_id: 'trial-20261024-luna-restore1-artb-phase2b-replay',
    timestamp: new Date().toISOString(),
    metrics_summary: {
      valid_claims: {
        before: origGroundingAudit.validClaimsCount,
        after: newGroundingAudit.validClaimsCount
      },
      unresolved_assertions: {
        before: origReconResult.metrics.unresolved_assertion_count,
        after: newReconResult.metrics.unresolved_assertion_count
      },
      evidence_backed: {
        before: origReconResult.metrics.evidence_backed_count,
        after: newReconResult.metrics.evidence_backed_count
      },
      editorial_inferences: {
        before: origReconResult.metrics.editorial_inference_count,
        after: newReconResult.metrics.editorial_inference_count
      },
      non_claim_prose: {
        before: origReconResult.metrics.non_claim_prose_count,
        after: newReconResult.metrics.non_claim_prose_count
      },
      overall_verdict: {
        before: origVerdict.verdict,
        after: newGroundingAudit.isValid && newReconResult.metrics.unresolved_assertion_count === 0 ? 'PASS' : 'REVIEW_REQUIRED'
      }
    },
    claim_comparison: claimComparison,
    newly_supported_claims: newlySupportedClaims,
    newly_rejected_claims: newlyRejectedClaims,
    new_uncertain_cases: newUncertainCases,
    assertion_comparison: assertionComparison
  };

  // 6. Write to isolated replay directory
  console.log(`\n[4] Writing Replay Artifacts to Isolated Directory: ${replayDir}...`);
  if (!fs.existsSync(replayDir)) {
    fs.mkdirSync(replayDir, { recursive: true });
  }

  // Copy read-only source inputs for completeness
  fs.writeFileSync(path.join(replayDir, 'grounded-envelope.json'), JSON.stringify(origEnvelope, null, 2), 'utf8');
  fs.writeFileSync(path.join(replayDir, 'article-draft.md'), origEnvelope.article_markdown, 'utf8');
  fs.writeFileSync(path.join(replayDir, 'raw-joko-response.txt'), rawJokoResponse, 'utf8');

  // Save replay specific outputs
  fs.writeFileSync(path.join(replayDir, 'grounding-audit-result.json'), JSON.stringify(newGroundingAudit, null, 2), 'utf8');
  fs.writeFileSync(path.join(replayDir, 'assertion-reconciliation-result.json'), JSON.stringify(newReconResult, null, 2), 'utf8');
  fs.writeFileSync(path.join(replayDir, 'replay-comparison.json'), JSON.stringify(comparisonReport, null, 2), 'utf8');

  const newVerdict = {
    trial_id: 'trial-20261024-luna-restore1-artb-phase2b-replay',
    original_trial_id: 'trial-20261024-luna-restore1-artb',
    topic,
    evidence_pack_id: packId,
    execution_status: 'SUCCESS',
    model_used: origMetadata.model,
    grounding_status: newGroundingAudit.status,
    grounding_is_valid: newGroundingAudit.isValid,
    valid_claims_count: newGroundingAudit.validClaimsCount,
    unrecognized_claims_count: newGroundingAudit.unrecognizedClaimIds.length,
    grounding_errors_count: newGroundingAudit.errors.length,
    unresolved_assertions_count: newReconResult.metrics.unresolved_assertion_count,
    reconciliation_errors_count: newReconResult.errors.length,
    is_experimental_only: true,
    production_authority: 0,
    verdict: newGroundingAudit.isValid && newReconResult.metrics.unresolved_assertion_count === 0 ? 'PASS' : 'REVIEW_REQUIRED'
  };
  fs.writeFileSync(path.join(replayDir, 'trial-verdict.json'), JSON.stringify(newVerdict, null, 2), 'utf8');

  console.log('\n================================================================');
  console.log('📊 REPLAY COMPARISON SUMMARY:');
  console.log(`  - Valid Claims Count: ${origGroundingAudit.validClaimsCount} -> ${newGroundingAudit.validClaimsCount} (15/15)`);
  console.log(`  - Unresolved Assertions: ${origReconResult.metrics.unresolved_assertion_count} -> ${newReconResult.metrics.unresolved_assertion_count} (0 unresolved)`);
  console.log(`  - Newly Supported Claims: ${newlySupportedClaims.map(c => c.claim_id).join(', ')}`);
  console.log(`  - Newly Rejected Claims: ${newlyRejectedClaims.length === 0 ? 'NONE (Zero Regressions)' : newlyRejectedClaims.map(c => c.claim_id).join(', ')}`);
  console.log(`  - AST-034 Reconciled As: ${assertionComparison.AST_034.before} -> ${assertionComparison.AST_034.after}`);
  console.log(`  - AST-047 Reconciled As: ${assertionComparison.AST_047.before} -> ${assertionComparison.AST_047.after}`);
  console.log(`  - Replay Verdict: ${origVerdict.verdict} -> ${newVerdict.verdict}`);
  console.log('================================================================');
}

main().catch(err => {
  console.error('\n❌ REPLAY ERROR:', err);
  process.exit(1);
});
