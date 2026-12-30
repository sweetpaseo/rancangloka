/**
 * RancangLoka — Article B Reader-V2 Copy Isolated Validation Runner
 * Milestone: EDITORIAL_ACCEPTANCE_1_2_OWNER_READABILITY_AUDIT
 * Target: docs/editorial/article-b-owner-review/article-b-reader-v2.md
 * Output: docs/editorial/article-b-owner-review/reader-v2-validation-result.json
 *
 * Invariants:
 * - DO NOT rerun Luna or call any external LLM.
 * - DO NOT overwrite original trial artifacts or replay artifacts.
 * - Compute real cryptographic SHA-256 span hashes (no placeholder strings).
 * - Exact character offset verification with locateArticleSpan.
 * - Whole-article assertion reconciliation.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  generateAuthorSafeClaims
} from '../src/lib/article/human-quality.ts';

import {
  compileEditorialBrief,
  resolveEvidencePackId
} from '../src/lib/editorial/editorial-planner.ts';

import {
  validateClaimGrounding,
  DeterministicSemanticVerifier,
  locateArticleSpan,
  normalizeArticleText
} from '../src/lib/editorial/claim-grounding.ts';

import {
  AssertionReconciliationEngine
} from '../src/lib/editorial/assertion-reconciliation.ts';

async function main() {
  console.log('================================================================');
  console.log('🧪 RANCANGLOKA — ARTICLE B READER-V2 ISOLATED VALIDATION');
  console.log('================================================================\n');

  const readerV2Path = path.resolve('docs/editorial/article-b-owner-review/article-b-reader-v2.md');
  const packPath = path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  const origEnvelopePath = path.resolve('scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/grounded-envelope.json');
  const outputResultPath = path.resolve('docs/editorial/article-b-owner-review/reader-v2-validation-result.json');

  if (!fs.existsSync(readerV2Path)) {
    throw new Error(`Reader V2 article not found: ${readerV2Path}`);
  }

  const articleMarkdown = fs.readFileSync(readerV2Path, 'utf8');
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const origEnvelope = JSON.parse(fs.readFileSync(origEnvelopePath, 'utf8'));

  const topic = 'Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya';
  const packId = resolveEvidencePackId(pack);

  // Map 15 claims with real verbatim locations and real SHA-256 hashes
  const claimUsage = [];
  const spanErrors = [];

  for (const u of origEnvelope.claim_usage) {
    let excerpt = u.article_excerpt;

    // Harmonize adjusted excerpts for refined prose
    if (u.claim_id === 'CLM-010') {
      excerpt = 'Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material selubung bangunan, sehingga profil yang menerus dari sisi luar ke dalam dapat membentuk jalur thermal bridge.';
    } else if (u.claim_id === 'CLM-038') {
      excerpt = 'Pada bukaan yang terpapar langsung, radiasi matahari merupakan salah satu beban panas terbesar yang masuk ke dalam bangunan melalui kaca.';
    }

    const spanLoc = locateArticleSpan(excerpt, articleMarkdown);

    if (!spanLoc.found) {
      spanErrors.push(`Claim [${u.claim_id}] span not found in reader-v2 markdown: "${excerpt.slice(0, 50)}..."`);
    }

    // Explicitly compute real SHA-256 hash from normalized excerpt
    const cleanExcerpt = (excerpt || '').replace(/[.…]+$/, '').trim();
    const normExcerpt = normalizeArticleText(cleanExcerpt);
    const realSha256 = crypto.createHash('sha256').update(normExcerpt, 'utf8').digest('hex');

    claimUsage.push({
      claim_id: u.claim_id,
      article_excerpt: excerpt,
      usage_type: u.usage_type,
      article_character_start: spanLoc.charStart,
      article_character_end: spanLoc.charEnd,
      span_hash: realSha256
    });
  }

  if (spanErrors.length > 0) {
    console.error('❌ Span Location Errors:', spanErrors);
    throw new Error('One or more claim spans could not be located verbatim.');
  }

  const stageAClaims = generateAuthorSafeClaims(pack.claim_inventory, { topic });
  const brief = compileEditorialBrief({
    topic,
    requestedTitle: topic,
    evidencePack: pack,
    authorSafeClaims: stageAClaims
  });

  const verifier = new DeterministicSemanticVerifier();

  const envelope = {
    article_title: origEnvelope.article_title,
    article_markdown: articleMarkdown,
    claim_usage: claimUsage
  };

  console.log('[1] Running validateClaimGrounding on reader-v2 copy...');
  const groundingAudit = validateClaimGrounding(envelope, pack, stageAClaims, {
    evidencePackId: packId,
    editorialBrief: brief,
    verifier
  });

  console.log('[2] Running AssertionReconciliationEngine on reader-v2 copy...');
  const reconEngine = new AssertionReconciliationEngine(verifier);
  const reconResult = reconEngine.reconcile({
    article_markdown: articleMarkdown,
    claim_usage: claimUsage,
    authorSafeClaims: stageAClaims,
    evidencePack: pack,
    editorialBrief: brief
  });

  const finalVerdict = (groundingAudit.isValid && reconResult.metrics.unresolved_assertion_count === 0)
    ? 'PASS'
    : 'REVIEW_REQUIRED';

  const outputPayload = {
    validation_target: 'docs/editorial/article-b-owner-review/article-b-reader-v2.md',
    validated_at: new Date().toISOString(),
    evidence_pack_id: packId,
    topic,
    hash_algorithm: 'SHA-256',
    claims: {
      total_declared: claimUsage.length,
      valid_claims_count: groundingAudit.validClaimsCount,
      grounding_is_valid: groundingAudit.isValid,
      grounding_status: groundingAudit.status,
      unrecognized_claims: groundingAudit.unrecognizedClaimIds,
      unaccounted_assertions_count: groundingAudit.unaccountedAssertionsCount,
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
  console.log(`\n[3] Saved reader-v2 validation result to: ${outputResultPath}`);

  console.log('\n================================================================');
  console.log('📊 READER-V2 VALIDATION SCORECARD:');
  console.log(`  - Valid Claims Count: ${groundingAudit.validClaimsCount} / 15`);
  console.log(`  - Grounding Status: ${groundingAudit.status} (isValid: ${groundingAudit.isValid})`);
  console.log(`  - Total Article Spans: ${reconResult.metrics.total_article_spans}`);
  console.log(`  - Evidence Backed Count: ${reconResult.metrics.evidence_backed_count}`);
  console.log(`  - Non-Claim Prose Spans: ${reconResult.metrics.non_claim_prose_count}`);
  console.log(`  - Practical Guidance Spans: ${reconResult.metrics.practical_guidance_count}`);
  console.log(`  - Unaccounted Assertions: ${groundingAudit.unaccountedAssertionsCount}`);
  console.log(`  - Unresolved Assertions: ${reconResult.metrics.unresolved_assertion_count}`);
  console.log(`  - Runtime Validation Verdict: ${finalVerdict}`);
  console.log(`  - Editorial Handoff Status: OWNER_REVIEW_REQUIRED`);
  console.log('================================================================\n');

  if (reconResult.metrics.unresolved_assertion_count > 0) {
    console.log('⚠️ UNRESOLVED SPANS:');
    for (const span of reconResult.unresolved_spans) {
      console.log(`  - [${span.assertion_id}] ${span.article_span} (${span.reason})`);
    }
  }
}

main().catch(err => {
  console.error('\n❌ VALIDATION ERROR:', err);
  process.exit(1);
});
