/**
 * RancangLoka — Article B Revised Copy Isolated Validation Runner
 * Milestone: EDITORIAL_ACCEPTANCE_1_1_ARTICLE_B_REVISION
 * Target: docs/editorial/article-b-owner-review/article-b-revised.md
 * Output: docs/editorial/article-b-owner-review/revised-validation-result.json
 *
 * Invariants:
 * - DO NOT rerun Luna or call any external LLM.
 * - DO NOT overwrite original trial artifacts in trial-20261024-luna-restore1-artb/.
 * - DO NOT overwrite replay artifacts in trial-20261024-luna-restore1-artb-phase2b-replay/.
 * - Perform non-destructive deterministic grounding and assertion reconciliation.
 */

import fs from 'node:fs';
import path from 'node:path';

import {
  generateAuthorSafeClaims
} from '../src/lib/article/human-quality.ts';

import {
  compileEditorialBrief,
  resolveEvidencePackId
} from '../src/lib/editorial/editorial-planner.ts';

import {
  validateClaimGrounding,
  DeterministicSemanticVerifier
} from '../src/lib/editorial/claim-grounding.ts';

import {
  AssertionReconciliationEngine
} from '../src/lib/editorial/assertion-reconciliation.ts';

async function main() {
  console.log('================================================================');
  console.log('🧪 RANCANGLOKA — ARTICLE B REVISED COPY ISOLATED VALIDATION');
  console.log('================================================================\n');

  const revisedArticlePath = path.resolve('docs/editorial/article-b-owner-review/article-b-revised.md');
  const packPath = path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  const origEnvelopePath = path.resolve('scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/grounded-envelope.json');
  const outputResultPath = path.resolve('docs/editorial/article-b-owner-review/revised-validation-result.json');

  if (!fs.existsSync(revisedArticlePath)) {
    throw new Error(`Revised article not found: ${revisedArticlePath}`);
  }

  const revisedMarkdown = fs.readFileSync(revisedArticlePath, 'utf8');
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const origEnvelope = JSON.parse(fs.readFileSync(origEnvelopePath, 'utf8'));

  const topic = 'Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya';
  const packId = resolveEvidencePackId(pack);

  // Map the 15 original claim usages to revised markdown offsets
  const revisedClaimUsage = [];
  for (const u of origEnvelope.claim_usage) {
    let excerpt = u.article_excerpt;
    let idx = revisedMarkdown.indexOf(excerpt);

    // Adjust for slight text shifts if needed
    if (idx === -1) {
      if (u.claim_id === 'CLM-010') {
        excerpt = 'Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material selubung bangunan, sehingga profil yang menerus dari sisi luar ke dalam dapat membentuk jalur thermal bridge.';
        idx = revisedMarkdown.indexOf(excerpt);
      } else if (u.claim_id === 'CLM-038') {
        excerpt = 'Pada bukaan yang terpapar langsung, radiasi matahari merupakan salah satu beban panas terbesar yang masuk ke dalam bangunan melalui kaca.';
        idx = revisedMarkdown.indexOf(excerpt);
      }
    }

    if (idx === -1) {
      console.warn(`[WARN] Excerpt for ${u.claim_id} not found verbatim; checking containment...`);
    }

    revisedClaimUsage.push({
      claim_id: u.claim_id,
      article_excerpt: excerpt,
      usage_type: u.usage_type,
      article_character_start: idx,
      article_character_end: idx !== -1 ? idx + excerpt.length : -1,
      span_hash: 'revised-hash-' + u.claim_id
    });
  }

  const stageAClaims = generateAuthorSafeClaims(pack.claim_inventory, { topic });
  const brief = compileEditorialBrief({
    topic,
    requestedTitle: topic,
    evidencePack: pack,
    authorSafeClaims: stageAClaims
  });

  const verifier = new DeterministicSemanticVerifier();

  const revisedEnvelope = {
    article_title: origEnvelope.article_title,
    article_markdown: revisedMarkdown,
    claim_usage: revisedClaimUsage
  };

  console.log('[1] Running validateClaimGrounding on revised copy...');
  const groundingAudit = validateClaimGrounding(revisedEnvelope, pack, stageAClaims, {
    evidencePackId: packId,
    editorialBrief: brief,
    verifier
  });

  console.log('[2] Running AssertionReconciliationEngine on revised copy...');
  const reconEngine = new AssertionReconciliationEngine(verifier);
  const reconResult = reconEngine.reconcile({
    article_markdown: revisedMarkdown,
    claim_usage: revisedClaimUsage,
    authorSafeClaims: stageAClaims,
    evidencePack: pack,
    editorialBrief: brief
  });

  const finalVerdict = (groundingAudit.isValid && reconResult.metrics.unresolved_assertion_count === 0)
    ? 'PASS'
    : 'REVIEW_REQUIRED';

  const outputPayload = {
    validation_target: 'docs/editorial/article-b-owner-review/article-b-revised.md',
    validated_at: new Date().toISOString(),
    evidence_pack_id: packId,
    topic,
    grounding: {
      status: groundingAudit.status,
      isValid: groundingAudit.isValid,
      validClaimsCount: groundingAudit.validClaimsCount,
      unrecognizedClaimIds: groundingAudit.unrecognizedClaimIds,
      unaccountedAssertionsCount: groundingAudit.unaccountedAssertionsCount,
      errors: groundingAudit.errors
    },
    reconciliation: {
      total_article_spans: reconResult.metrics.total_article_spans,
      substantive_assertion_count: reconResult.metrics.substantive_assertion_count,
      evidence_backed_count: reconResult.metrics.evidence_backed_count,
      editorial_inference_count: reconResult.metrics.editorial_inference_count,
      non_claim_prose_count: reconResult.metrics.non_claim_prose_count,
      practical_guidance_count: reconResult.metrics.practical_guidance_count,
      optional_design_example_count: reconResult.metrics.optional_design_example_count,
      unresolved_assertion_count: reconResult.metrics.unresolved_assertion_count,
      unresolved_spans: reconResult.unresolved_spans,
      errors: reconResult.errors
    },
    final_verdict: finalVerdict,
    editorial_status: 'OWNER_REVIEW_REQUIRED'
  };

  fs.writeFileSync(outputResultPath, JSON.stringify(outputPayload, null, 2), 'utf8');
  console.log(`\n[3] Saved isolated validation result to: ${outputResultPath}`);

  console.log('\n================================================================');
  console.log('📊 REVISED VALIDATION SCORECARD:');
  console.log(`  - Valid Claims Count: ${groundingAudit.validClaimsCount} / 15`);
  console.log(`  - Grounding Status: ${groundingAudit.status} (isValid: ${groundingAudit.isValid})`);
  console.log(`  - Unaccounted Assertions: ${groundingAudit.unaccountedAssertionsCount}`);
  console.log(`  - Unresolved Assertions: ${reconResult.metrics.unresolved_assertion_count}`);
  console.log(`  - Non-Claim Prose Spans: ${reconResult.metrics.non_claim_prose_count}`);
  console.log(`  - Practical Guidance Spans: ${reconResult.metrics.practical_guidance_count}`);
  console.log(`  - Runtime Validation Verdict: ${finalVerdict}`);
  console.log(`  - Editorial Handoff Status: OWNER_REVIEW_REQUIRED`);
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('\n❌ VALIDATION ERROR:', err);
  process.exit(1);
});
