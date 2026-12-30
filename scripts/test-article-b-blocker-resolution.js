/**
 * RancangLoka — Article B Staff Review Blocker Resolution Test
 * Milestone: ARTICLE_B_STAFF_BLOCKER_RESOLUTION
 *
 * Invariants:
 * - Strictly local execution, zero paid LLM calls.
 * - Genuine invocation of Nadia Reader Voice Engine & Rina Human Writing Quality Engine.
 * - Zero mutation of historical evidence-pack.json or trial artifacts.
 * - Insertion/deletion-aware LCS diff instead of naive line-index comparison.
 * - Negative regression test for regulatory/standard provenance enforcement.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  evaluateReaderVoice
} from '../src/lib/editorial/nadia-reader-voice.ts';

import {
  evaluateHumanWritingQuality,
  auditEvidencePackProvenance,
  generateAuthorSafeClaims
} from '../src/lib/article/human-quality.ts';

import {
  DeterministicSemanticVerifier,
  validateClaimGrounding,
  locateArticleSpan,
  normalizeArticleText
} from '../src/lib/editorial/claim-grounding.ts';

import {
  AssertionReconciliationEngine
} from '../src/lib/editorial/assertion-reconciliation.ts';

import {
  compileEditorialBrief,
  resolveEvidencePackId
} from '../src/lib/editorial/editorial-planner.ts';

// LCS / Myers-style insertion-deletion aware diff
export function computeLcsDiff(aLines, bLines) {
  const m = aLines.length;
  const n = bLines.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (aLines[i] === bLines[j]) {
        dp[i + 1][j + 1] = dp[i][j] + 1;
      } else {
        dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }
  const diff = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && aLines[i - 1] === bLines[j - 1]) {
      diff.unshift({ type: 'UNCHANGED', lineA: i, lineB: j, text: aLines[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      diff.unshift({ type: 'INSERTION', lineB: j, text: bLines[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      diff.unshift({ type: 'DELETION', lineA: i, text: aLines[i - 1] });
      i--;
    }
  }
  return diff;
}

export function runResolutionSuite() {
  console.log('================================================================');
  console.log('🏛️ RANCANGLOKA — ARTICLE B STAFF BLOCKER RESOLUTION TEST');
  console.log('================================================================\n');

  const origPackPath = path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  const derivedPackPath = path.resolve('docs/editorial/article-b-owner-review/evidence-pack-corrected.json');
  const candidatePath = path.resolve('docs/editorial/article-b-owner-review/article-b-final-candidate.md');
  const readerV2Path = path.resolve('docs/editorial/article-b-owner-review/article-b-reader-v2.md');
  const origEnvelopePath = path.resolve('scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/grounded-envelope.json');

  const origPackRaw = fs.readFileSync(origPackPath);
  const derivedPackRaw = fs.readFileSync(derivedPackPath);
  const candidateRaw = fs.readFileSync(candidatePath);
  const readerV2Raw = fs.readFileSync(readerV2Path);
  const origEnvelopeRaw = fs.readFileSync(origEnvelopePath);

  const origPackHash = crypto.createHash('sha256').update(origPackRaw).digest('hex');
  const derivedPackHash = crypto.createHash('sha256').update(derivedPackRaw).digest('hex');
  const candidateHash = crypto.createHash('sha256').update(candidateRaw).digest('hex');
  const readerV2Hash = crypto.createHash('sha256').update(readerV2Raw).digest('hex');

  const origPack = JSON.parse(origPackRaw.toString('utf8'));
  const derivedPack = JSON.parse(derivedPackRaw.toString('utf8'));
  const candidateMd = candidateRaw.toString('utf8');
  const readerV2Md = readerV2Raw.toString('utf8');
  const origEnvelope = JSON.parse(origEnvelopeRaw.toString('utf8'));

  // 1. Audit Hashes
  console.log('[STAGE 1] On-Disk File Hashes:');
  console.log('  - Original Evidence Pack SHA-256:', origPackHash);
  console.log('  - Derived Evidence Pack SHA-256 :', derivedPackHash);
  console.log('  - Article B Candidate SHA-256   :', candidateHash);
  console.log('  - Article B Reader-V2 SHA-256   :', readerV2Hash);

  // 2. LCS Diff between Reader-V2 and Final Candidate
  console.log('\n[STAGE 2] Insertion/Deletion-Aware LCS Diff:');
  const lcsDiff = computeLcsDiff(readerV2Md.split('\n'), candidateMd.split('\n'));
  const diffChanges = lcsDiff.filter(d => d.type !== 'UNCHANGED');
  console.log(`  - Total substantive change chunks: ${diffChanges.length}`);
  diffChanges.forEach((c, idx) => {
    console.log(`    [${idx + 1}] ${c.type} at line ${c.lineA || c.lineB}: "${c.text.slice(0, 90)}..."`);
  });

  // 3. Provenance Audits
  console.log('\n[STAGE 3] Provenance Audits:');
  const origProvAudit = auditEvidencePackProvenance(origPack);
  const derivedProvAudit = auditEvidencePackProvenance(derivedPack);

  console.log('  - Original Pack Provenance Failure:', origProvAudit.requires_provenance_failure);
  console.log('    Reason count:', origProvAudit.audit_reasons.length);
  console.log('  - Derived Pack Provenance Failure :', derivedProvAudit.requires_provenance_failure);
  console.log('    Reason count:', derivedProvAudit.audit_reasons.length);
  if (derivedProvAudit.requires_provenance_failure) {
    throw new Error('Derived pack failed provenance audit unexpectedly!');
  }

  // 4. Negative Regression Test: Ensure improper universal classification still fails closed
  console.log('\n[STAGE 4] Negative Provenance Security Test:');
  const poisonPack = JSON.parse(JSON.stringify(derivedPack));
  // Re-poison CLM-025 to UNIVERSAL_PHYSICS
  const poisonedClaim = poisonPack.claim_inventory.find(c => c.claim_id === 'CLM-025');
  poisonedClaim.applicability = 'UNIVERSAL_PHYSICS';
  poisonedClaim.evidence_scope = {
    applicability_kind: 'STANDARD_SPECIFIC',
    standards: ['ASHRAE 90.1'],
    jurisdictions: ['United States'],
    scope_basis: 'US building energy standard ASHRAE 90.1'
  };
  const poisonAudit = auditEvidencePackProvenance(poisonPack);
  console.log('  - Poisoned Pack Provenance Failure:', poisonAudit.requires_provenance_failure);
  console.log('  - Poisoned Unverified Claim Code  :', poisonAudit.unverified_claims[0]);
  if (!poisonAudit.requires_provenance_failure || !poisonAudit.unverified_claims[0]?.includes('STANDARD_MISCLASSIFIED_AS_UNIVERSAL')) {
    throw new Error('Negative regression test failed: improper universal classification did not fail closed!');
  }
  console.log('  -> PASS: Fail-closed security invariant verified.');

  // 5. Rina Human Writing Quality Gate
  console.log('\n[STAGE 5] Rina Human Writing Quality Evaluation:');
  const rinaOriginalPackResult = evaluateHumanWritingQuality(candidateMd, {
    articleType: 'STANDARD_ARTICLE',
    evidencePack: origPack,
    targetAudience: 'HOMEOWNER',
    allowRelaxedOpening: true
  });
  const rinaDerivedPackResult = evaluateHumanWritingQuality(candidateMd, {
    articleType: 'STANDARD_ARTICLE',
    evidencePack: derivedPack,
    targetAudience: 'HOMEOWNER',
    allowRelaxedOpening: true
  });
  console.log('  - Original Pack Rina Score   :', rinaOriginalPackResult.total_score, 'Decision:', rinaOriginalPackResult.decision);
  console.log('  - Derived Pack Rina Score    :', rinaDerivedPackResult.total_score, 'Decision:', rinaDerivedPackResult.decision);
  console.log('  - Derived Pack Issues Count  :', rinaDerivedPackResult.issues.length);

  // 6. Claim Grounding & Assertion Reconciliation on Candidate
  console.log('\n[STAGE 6] Grounding & Assertion Reconciliation:');
  const topic = 'Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya';
  const stageAClaims = generateAuthorSafeClaims(derivedPack.claim_inventory, { topic });
  const brief = compileEditorialBrief({ topic, requestedTitle: topic, evidencePack: derivedPack, authorSafeClaims: stageAClaims });
  const verifier = new DeterministicSemanticVerifier();

  const claimUsage = [];
  for (const u of origEnvelope.claim_usage) {
    let excerpt = u.article_excerpt;
    if (u.claim_id === 'CLM-010') {
      excerpt = 'Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material selubung bangunan, sehingga profil yang menerus dari sisi luar ke dalam dapat membentuk jalur thermal bridge.';
    } else if (u.claim_id === 'CLM-038') {
      excerpt = 'Pada bukaan yang terpapar langsung, radiasi matahari merupakan salah satu beban panas terbesar yang masuk ke dalam bangunan melalui kaca.';
    }
    const spanLoc = locateArticleSpan(excerpt, candidateMd);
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

  const groundingAudit = validateClaimGrounding({
    article_title: origEnvelope.article_title,
    article_markdown: candidateMd,
    claim_usage: claimUsage
  }, derivedPack, stageAClaims, { evidencePackId: derivedPack.evidence_pack_id, editorialBrief: brief, verifier });

  console.log('  - Grounding Status           :', groundingAudit.status);
  console.log('  - Grounding Valid Claims     :', `${groundingAudit.validClaimsCount}/${groundingAudit.declaredClaimsCount}`);
  console.log('  - Grounding IsValid          :', groundingAudit.isValid);
  console.log('  - Grounding Errors           :', groundingAudit.errors.length === 0 ? 'None' : groundingAudit.errors);

  const reconEngine = new AssertionReconciliationEngine(verifier);
  const reconResult = reconEngine.reconcile({
    article_markdown: candidateMd,
    claim_usage: claimUsage,
    authorSafeClaims: stageAClaims,
    evidencePack: derivedPack,
    editorialBrief: brief
  });
  console.log('  - Total Reconciled Spans     :', reconResult.metrics.total_article_spans);
  console.log('  - Unresolved Assertion Count :', reconResult.metrics.unresolved_assertion_count);

  // 7. Nadia Reader Voice Analysis
  console.log('\n[STAGE 7] Nadia Reader Voice Analysis:');
  const nadiaResult = evaluateReaderVoice(candidateMd, { articleType: 'GUIDE' });
  console.log('  - Nadia Score                :', nadiaResult.overallScore);
  console.log('  - Nadia Decision             :', nadiaResult.decision);
  console.log('  - Nadia Revision Requests    :', nadiaResult.revisionRequests.length);
  nadiaResult.revisionRequests.forEach((req, idx) => {
    console.log(`    [${idx + 1}] [${req.section}] ${req.requestedImprovement}`);
  });

  return {
    origPackHash,
    derivedPackHash,
    candidateHash,
    readerV2Hash,
    diffChanges,
    origProvAudit,
    derivedProvAudit,
    rinaOriginalPackResult,
    rinaDerivedPackResult,
    groundingAudit,
    reconResult,
    nadiaResult
  };
}

// Auto-run if executed directly
if (process.argv[1] && process.argv[1].endsWith('test-article-b-blocker-resolution.js')) {
  runResolutionSuite();
}
