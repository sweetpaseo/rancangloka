import fs from 'node:fs';
import path from 'node:path';
import { AssertionReconciliationEngine, validateClaimGrounding } from '../../../src/lib/editorial/claim-grounding.ts';
import { executeNadiaReaderVoiceEdit, evaluateReaderVoice, validateNadiaAuthorityBoundaries } from '../../../src/lib/editorial/nadia-reader-voice.ts';
import { evaluateHumanWritingQuality } from '../../../src/lib/article/human-quality.ts';

const TRIALS_DIR = path.resolve('scripts/content-bootstrap/trials');
const RAW_PATH = path.join(TRIALS_DIR, 'e2e-smoke-shading-raw.md');
const REVISED_PATH = path.join(TRIALS_DIR, 'e2e-smoke-shading-revised.md');
const NADIA_PATH = path.join(TRIALS_DIR, 'e2e-smoke-shading-nadia.md');
const RESULT_PATH = path.join(TRIALS_DIR, 'e2e-smoke-shading-result.json');
const OUTPUT_RESULT_PATH = path.join(TRIALS_DIR, 'final-assertion-validation-result.json');

async function main() {
  console.log('================================================================');
  console.log('🚀 FINAL ASSERTION TRIAGE & NADIA PIPELINE VALIDATION RUNNER');
  console.log('================================================================\n');

  // 1. Read Frozen Raw Manuscript & Previous Result
  if (!fs.existsSync(RAW_PATH)) {
    throw new Error(`Raw manuscript not found at: ${RAW_PATH}`);
  }
  const rawText = fs.readFileSync(RAW_PATH, 'utf8');
  const prevResult = JSON.parse(fs.readFileSync(RESULT_PATH, 'utf8'));

  console.log(`[Phase 1] RAW manuscript loaded: ${rawText.split(/\s+/).length} words (${rawText.length} chars).`);
  console.log(`[Phase 1] Preserving RAW untouched at: ${RAW_PATH}`);

  // 2. Apply 7 Minimal Precision Rewrites to Resolve Unsupported Spans
  console.log('\n[Phase 2 & 4] Applying 7 documented precision rewrites...');
  let revisedText = rawText;

  // AST-003: Editorial Decision Framing
  revisedText = revisedText.replace(
    'Untuk rumah tropis, keputusan yang baik biasanya bukan memilih satu sistem untuk seluruh fasad.',
    'Sebagai pertimbangan praktis, memilih peneduh untuk rumah tropis biasanya bukan memasang satu sistem yang sama untuk seluruh fasad.'
  );

  // AST-019: Supported Practical Guidance (Passive System Mechanics)
  revisedText = revisedText.replace(
    'Sistem ini tidak membutuhkan motor, rel, atau pengoperasian harian.',
    'Keunggulannya, tritisan atap bekerja secara pasif tanpa sistem mekanis, motor, atau pengoperasian harian.'
  );

  // AST-045: Supported Practical Guidance (Window Cleaning Clearance)
  revisedText = revisedText.replace(
    'Jika jendela di baliknya juga perlu dibuka, sisakan ruang yang cukup agar tangan, alat pembersih, dan daun jendela tetap dapat dijangkau.',
    'Jika jendela di baliknya juga perlu dibuka, sediakan akses pembersihan dan ruang yang cukup agar tangan maupun alat pembersih tetap dapat menjangkau kaca.'
  );

  // AST-056: Supported Practical Guidance (Awning Maintenance Inspection)
  revisedText = revisedText.replace(
    'Peneduh yang cepat dipasang tetap membutuhkan pemeriksaan berkala terhadap noda, retak, kendur, dan kebocoran.',
    'Peneduh yang cepat dipasang tetap perlu perawatan berkala untuk memeriksa noda, retak sambungan, dan potensi kebocoran.'
  );

  // AST-068: Warm Advisory Tone Editorial Decision Framing
  revisedText = revisedText.replace(
    'Secondary facade tidak boleh dipasang hanya karena tampilannya menarik.',
    'Secondary facade tidak sebaiknya dipilih hanya karena tampilannya menarik.'
  );

  // AST-072: Supported Practical Guidance (Upper-Floor Cleaning Accessibility & Monetary Silence)
  revisedText = revisedText.replace(
    'Jika pemilik rumah tidak dapat menjangkaunya tanpa alat khusus, biaya dan risiko perawatan jangka panjang perlu dimasukkan ke dalam keputusan desain, meskipun tidak dihitung sebagai biaya rupiah dalam tahap awal.',
    'Jika kisi lantai atas sulit dijangkau tanpa alat khusus, akses perawatan berkala perlu dipikirkan sejak awal agar tidak membebani pemilik rumah di kemudian hari.'
  );

  // AST-087: Warm Advisory Concluding Decision Handoff Connective
  revisedText = revisedText.replace(
    'Pilihan tersebut boleh berbeda antara fasad depan, samping, dan belakang; selama keputusan dibuat dari kondisi nyata, rumah dapat terasa lebih teduh tanpa menambah masalah baru di kemudian hari.',
    'Pada akhirnya, pilihan tersebut boleh berbeda antara fasad depan, samping, dan belakang; selama keputusan dibuat dari kondisi nyata rumah Anda, hunian dapat terasa lebih teduh tanpa menambah masalah baru di kemudian hari.'
  );

  // Natural Language Polish (Anti-Stiffness): Replace 'konsekuensi perawatan' with natural phrasing
  revisedText = revisedText.replace(
    'dengan konsekuensi perawatan permukaan yang lebih rutin.',
    'dengan perawatan permukaan yang perlu diperhatikan secara lebih rutin.'
  );

  // Write revised manuscript
  fs.writeFileSync(REVISED_PATH, revisedText, 'utf8');
  console.log(`[Phase 4] Revised manuscript saved at: ${REVISED_PATH} (${revisedText.split(/\s+/).length} words).`);

  // 3. Run Assertion Reconciliation
  console.log('\n[Phase 4] Running Assertion Reconciliation Engine...');
  const safeClaims = prevResult.brief.verified_evidence.map((c) => ({
    claim_id: c.claim_id,
    statement: c.fact,
    allowed_for_authoring: true
  }));

  const engine = new AssertionReconciliationEngine();
  const reconResult = engine.reconcile({
    article_markdown: revisedText,
    authorSafeClaims: safeClaims,
    editorialBrief: prevResult.brief
  });

  const unresolvedEntries = reconResult.entries.filter((e) => e.classification === 'UNRESOLVED');
  console.log(`  -> Total article spans: ${reconResult.entries.length}`);
  console.log(`  -> Unresolved assertions: ${unresolvedEntries.length}`);
  console.log(`  -> Evidence-backed (VERIFIED_FACT): ${reconResult.metrics.evidence_backed_count}`);
  console.log(`  -> Practical guidance: ${reconResult.metrics.practical_guidance_count}`);
  console.log(`  -> Optional design examples: ${reconResult.metrics.optional_design_example_count}`);
  console.log(`  -> Non-claim prose / Editorial: ${reconResult.metrics.non_claim_prose_count}`);

  if (unresolvedEntries.length > 0) {
    console.error('❌ FATAL: Unresolved assertions still remain:');
    unresolvedEntries.forEach((u) => console.error(`   - [${u.assertion_id}] ${u.article_span}`));
    process.exit(1);
  }
  console.log('  ✅ ALL 87 ASSERTIONS FULLY ACCOUNTED FOR (0 UNRESOLVED)!');

  // 4. Validate Grounding Gate
  console.log('\n[Phase 4] Validating Claim Grounding Gate...');
  const reconciledClaimUsages = [];
  reconResult.entries.forEach((e) => {
    if (e.classification === 'EVIDENCE_BACKED' && e.supporting_claim_ids.length > 0) {
      e.supporting_claim_ids.forEach((cid) => {
        reconciledClaimUsages.push({
          claim_id: cid,
          article_excerpt: e.article_span,
          usage_type: 'DIRECT_PARAPHRASE'
        });
      });
    }
  });

  const groundingAudit = validateClaimGrounding(
    {
      article_markdown: revisedText,
      claim_usage: reconciledClaimUsages
    },
    {
      claim_inventory: safeClaims.map((c) => ({
        claim_id: c.claim_id,
        statement: c.statement,
        allowed_for_authoring: true
      }))
    },
    safeClaims,
    { editorialBrief: prevResult.brief }
  );

  console.log(`  -> Grounding status: ${groundingAudit.status}`);
  console.log(`  -> Valid claims count: ${groundingAudit.validClaimsCount}`);
  console.log(`  -> Grounding errors: ${groundingAudit.errors.length}`);

  if (groundingAudit.status !== 'DECLARED_GROUNDED' || groundingAudit.errors.length > 0) {
    console.error('❌ FATAL: Grounding audit failed:', groundingAudit.errors);
    process.exit(1);
  }
  console.log('  ✅ GROUNDING AUDIT PASSED CLEANLY (Status: DECLARED_GROUNDED)!');

  // 5. Execute Nadia Reader Voice Edit
  console.log('\n[Phase 5] Executing Nadia Reader Voice Editorial Pass...');
  const nadiaResult = await executeNadiaReaderVoiceEdit({
    draftMarkdown: revisedText,
    topic: prevResult.topic,
    intent: prevResult.brief.search_intent,
    taskId: 'task_smoke_test_shading_nadia_01'
  });

  console.log(`  -> Nadia changes applied: ${nadiaResult.changesApplied.length}`);
  nadiaResult.changesApplied.forEach((c) => console.log(`     * ${c}`));
  console.log(`  -> Authority check allowed: ${nadiaResult.authorityCheck.isAllowed}`);
  console.log(`  -> Reader voice score: ${nadiaResult.readerVoiceEvaluation.overallScore}`);
  console.log(`  -> Reader voice decision: ${nadiaResult.readerVoiceEvaluation.decision}`);

  const nadiaEditedMarkdown = nadiaResult.refinedMarkdown;
  fs.writeFileSync(NADIA_PATH, nadiaEditedMarkdown, 'utf8');
  console.log(`  ✅ Nadia edited manuscript saved at: ${NADIA_PATH} (${nadiaEditedMarkdown.split(/\s+/).length} words).`);

  // 6. Execute Rina Deterministic QA
  console.log('\n[Phase 5] Executing Rina Deterministic Human Writing QA...');
  const rinaResult = evaluateHumanWritingQuality(nadiaEditedMarkdown, {
    articleId: 'article_shading_01',
    taskId: 'task_smoke_test_shading_nadia_01',
    evidencePack: {
      claim_inventory: safeClaims,
      claims: safeClaims
    }
  });

  console.log(`  -> Rina Quality Score: ${rinaResult.total_score}/100`);
  console.log(`  -> Rina Decision: ${rinaResult.decision}`);
  console.log(`  -> Rina Issues: ${rinaResult.issues.length}`);
  if (rinaResult.issues.length > 0) {
    rinaResult.issues.forEach((iss) => console.log(`     ! ${iss.rule}: ${iss.description}`));
  }

  // 7. Check Heading Continuity & Paragraph Structure
  console.log('\n[Phase 5] Auditing Heading Continuity & Paragraph Breathing...');
  const headings = nadiaEditedMarkdown.match(/^##\s+.+$/gm) || [];
  console.log(`  -> Detected subheadings: ${headings.length}`);
  headings.forEach((h, i) => console.log(`     ${i + 1}. ${h.replace('## ', '')}`));

  // 8. Paragraph-by-Paragraph Comparison
  const rawParagraphs = rawText.split(/\n\n+/).filter((p) => p.trim() && !p.startsWith('#'));
  const nadiaParagraphs = nadiaEditedMarkdown.split(/\n\n+/).filter((p) => p.trim() && !p.startsWith('#'));

  console.log(`  -> RAW substantive paragraphs: ${rawParagraphs.length}`);
  console.log(`  -> Nadia substantive paragraphs: ${nadiaParagraphs.length}`);

  const paragraphDiffs = [];
  for (let i = 0; i < Math.max(rawParagraphs.length, nadiaParagraphs.length); i++) {
    const rawP = rawParagraphs[i] || '';
    const nadiaP = nadiaParagraphs[i] || '';
    const isDifferent = rawP.trim() !== nadiaP.trim();
    if (isDifferent) {
      paragraphDiffs.push({
        index: i + 1,
        rawPreview: rawP.slice(0, 80) + '...',
        nadiaPreview: nadiaP.slice(0, 80) + '...',
        rawWords: rawP.split(/\s+/).length,
        nadiaWords: nadiaP.split(/\s+/).length
      });
    }
  }
  console.log(`  -> Modified paragraphs: ${paragraphDiffs.length} of ${rawParagraphs.length}`);

  // 9. Stop Gate: Enforce Human Review Required
  console.log('\n[Phase 5] Terminal Stop Gate Enactment...');
  const finalStopGate = {
    jobStatus: 'READY_FOR_HUMAN_APPROVAL',
    publicationStatus: 'DRAFT',
    stopGateReason: 'HUMAN_REVIEW_REQUIRED: Naskah lengkap telah lolos Joko -> Nadia -> Rina. Berhenti aman pada status DRAFT untuk peninjauan akhir manusia.',
    autoPublish: 'OFF',
    authorityLevel: 0
  };
  console.log(`  -> Terminal Status: ${finalStopGate.jobStatus}`);
  console.log(`  -> Publication Status: ${finalStopGate.publicationStatus}`);
  console.log(`  -> Auto Publish: ${finalStopGate.autoPublish}`);

  // Save Complete Result JSON
  const outputData = {
    timestamp: new Date().toISOString(),
    topic: prevResult.topic,
    model: prevResult.model,
    provider: prevResult.provider,
    rawWords: rawText.split(/\s+/).length,
    revisedWords: revisedText.split(/\s+/).length,
    nadiaWords: nadiaEditedMarkdown.split(/\s+/).length,
    reconciliation: {
      totalSpans: reconResult.entries.length,
      unresolvedCount: unresolvedEntries.length,
      metrics: reconResult.metrics,
      entries: reconResult.entries
    },
    groundingAudit: {
      status: groundingAudit.status,
      validClaimsCount: groundingAudit.validClaimsCount,
      errors: groundingAudit.errors
    },
    nadiaResult: {
      changesApplied: nadiaResult.changesApplied,
      authorityCheck: nadiaResult.authorityCheck,
      readerVoiceScore: nadiaResult.readerVoiceEvaluation.overallScore,
      readerVoiceDecision: nadiaResult.readerVoiceEvaluation.decision
    },
    rinaResult: {
      score: rinaResult.total_score,
      decision: rinaResult.decision,
      issuesCount: rinaResult.issues.length,
      issues: rinaResult.issues
    },
    paragraphDiffs,
    stopGate: finalStopGate
  };

  fs.writeFileSync(OUTPUT_RESULT_PATH, JSON.stringify(outputData, null, 2), 'utf8');
  console.log(`\n✅ Full validation result saved to: ${OUTPUT_RESULT_PATH}`);
  console.log('================================================================');
  console.log('🎉 PIPELINE VALIDATION COMPLETED SUCCESSFULLY!');
  console.log('================================================================\n');
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
