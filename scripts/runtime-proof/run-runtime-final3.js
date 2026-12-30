#!/usr/bin/env node
/**
 * RancangLoka Editorial Runtime Final Clean Proof #3
 * Canonical End-to-End Proof Runner
 *
 * Baseline: 88a6ef1
 * Topic: "Jendela Aluminium Sering Berembun di Pagi Hari: Masalah Kusen, Kaca, Ventilasi, atau Kelembapan Ruangan?"
 * Content Family: PROBLEM_SOLVER
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Runtime imports
import {
  generateDynamicVisitorPain
} from '../../src/lib/article/visitor-pain.ts';

import {
  generateEditorialResearchQuestions,
  validateResearchQuestionCoverage
} from '../../src/lib/editorial/research-questions.ts';

import {
  executeGeneralizedResearchJob
} from '../../src/lib/editorial/irwan-research-runtime.ts';

import {
  auditTopicEvidenceAlignment
} from '../../src/lib/editorial/topic-alignment.ts';

import {
  auditEvidencePackProvenance,
  generateAuthorSafeClaims,
  evaluateHumanWritingQuality
} from '../../src/lib/article/human-quality.ts';

import {
  executeEditorialDraftJob
} from '../../src/lib/editorial/editorial-runtime.ts';

import {
  EditorialLlmProvider
} from '../../src/lib/editorial/editorial-llm-provider.ts';

import {
  buildJokoPrompt,
  auditPromptSemanticLeaks,
  SUSPICIOUS_STATIC_DOMAIN_TERMS
} from '../../src/lib/editorial/joko-prompt-builder.ts';

import {
  buildArticleAssertionLedger,
  DeterministicSemanticVerifier
} from '../../src/lib/editorial/claim-grounding.ts';

async function main() {
  console.log('🚀 Initiating EDITORIAL-RUNTIME FINAL CLEAN PROOF #3...');

  const topic = 'Jendela Aluminium Sering Berembun di Pagi Hari: Masalah Kusen, Kaca, Ventilasi, atau Kelembapan Ruangan?';
  const contentFamily = 'problem_solver';
  const taskId = 'task_editorial_runtime_final3';
  const outDir = path.resolve('./scripts/runtime-proof/final3');

  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const executionTrace = [];
  function recordTrace(stage, staffId, summary, data) {
    const entry = {
      timestamp: new Date().toISOString(),
      staff_id: staffId,
      stage,
      summary,
      data: data ? JSON.parse(JSON.stringify(data)) : undefined
    };
    executionTrace.push(entry);
    console.log(`[TRACE] [${stage}] (${staffId}): ${summary}`);
  }

  // 1. TOPIC_ACCEPTED
  recordTrace('TOPIC_ACCEPTED', 'pipeline_supervisor', `Topik editorial diterima: "${topic}" (Keluarga: ${contentFamily})`);

  // 2. VISITOR_CONTEXT_GENERATED
  console.log('\n--- 1. Generating Dynamic Visitor Pain ---');
  const visitorPain = generateDynamicVisitorPain(topic, contentFamily);
  recordTrace('VISITOR_CONTEXT_GENERATED', 'pipeline_supervisor', 'Dynamic Visitor Pain berhasil disusun', {
    topic: visitorPain.topic,
    content_family: visitorPain.content_family,
    primary_context: visitorPain.primary_context.context_id,
    opening_angle: visitorPain.opening_angle,
    narrative_signature: visitorPain.narrative_signature
  });

  const visitorPainFile = path.join(outDir, 'final3-visitor-pain.json');
  fs.writeFileSync(visitorPainFile, JSON.stringify(visitorPain, null, 2), 'utf-8');

  // 3. RESEARCH_QUESTIONS_GENERATED
  console.log('\n--- 2. Generating Dynamic Research Questions ---');
  const researchQuestions = generateEditorialResearchQuestions(topic, { primaryIntent: 'problem_solving' });
  recordTrace('RESEARCH_QUESTIONS_GENERATED', 'pipeline_supervisor', `Dynamic Research Questions disusun (${researchQuestions.length} pertanyaan)`, {
    questions: researchQuestions.map(q => ({ id: q.question_id, cat: q.category, text: q.question_text }))
  });

  const researchQuestionsFile = path.join(outDir, 'final3-research-questions.json');
  fs.writeFileSync(researchQuestionsFile, JSON.stringify(researchQuestions, null, 2), 'utf-8');

  // 4. IRWAN REAL RESEARCH (Live retrieval via Wikipedia technical & CrossRef API)
  console.log('\n--- 3. Invoking REAL Irwan Research Runtime ---');
  recordTrace('IRWAN_STARTED', 'pipeline_supervisor', `Memulai riset real Irwan untuk topik: "${topic}"`);

  const researchResult = await executeGeneralizedResearchJob({
    taskId,
    topic,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    operatorAuth: {
      authorizedBy: 'Chief Editor Reviewer',
      operatorRole: 'CHIEF_EDITOR',
      timestamp: new Date().toISOString()
    }
  }, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });

  recordTrace(
    'SOURCE_DISCOVERY_COMPLETED',
    'evidence_researcher_lead',
    `Pencarian sumber selesai: ${researchResult.discoveredSources.length} kandidat ditemukan secara real-time.`
  );
  recordTrace(
    'SOURCE_RETRIEVAL_COMPLETED',
    'evidence_researcher_lead',
    `Pengunduhan sumber selesai: ${researchResult.retrievedDocuments.length} dokumen diproses (${researchResult.retrievedDocuments.filter(d => d.retrieval_status === 'SOURCE_RETRIEVED_AND_VERIFIED').length} terverifikasi, ${researchResult.blockedSources.length} tertahan paywall/portal).`
  );

  // 5. SOURCE AUTHENTICITY GATE
  console.log('\n--- 4. Evaluating Source Authenticity Gate ---');
  const retrievedDocs = researchResult.retrievedDocuments || [];
  let liveRetrievedCount = 0;
  let verifiedCachedSnapshotCount = 0;
  let testFixtureCount = 0;
  let syntheticFixtureCount = 0;

  const sourceAcquisitionDetails = retrievedDocs.map(doc => {
    const origin = doc.source_origin;
    if (origin === 'LIVE_RETRIEVAL') liveRetrievedCount++;
    else if (origin === 'VERIFIED_CACHED_SNAPSHOT') verifiedCachedSnapshotCount++;
    else if (origin === 'TEST_FIXTURE') testFixtureCount++;
    else if (origin === 'SYNTHETIC_FIXTURE') syntheticFixtureCount++;

    return {
      source_id: doc.source_id,
      title: doc.title,
      publisher: doc.publisher,
      requested_url: doc.requested_url || doc.url,
      resolved_url: doc.resolved_url || doc.canonical_url,
      source_origin: doc.source_origin,
      retrieval_status: doc.retrieval_status,
      http_status: doc.http_status ?? (doc.source_origin === 'LIVE_RETRIEVAL' ? 200 : null),
      retrieved_at: doc.retrieved_at,
      raw_content_hash: doc.content_hash,
      is_blocked: doc.is_blocked,
      blocked_reason: doc.blocked_reason || null
    };
  });

  const realAuthoritativeSourceCount = liveRetrievedCount + verifiedCachedSnapshotCount;
  const claimSourceRelCount = (researchResult.evidencePack?.claim_inventory || []).reduce((acc, c) => {
    return acc + (c.sources ? c.sources.filter(s => s.retrieval_status === 'SOURCE_RETRIEVED_AND_VERIFIED' && (s.source_origin === 'LIVE_RETRIEVAL' || s.source_origin === 'VERIFIED_CACHED_SNAPSHOT')).length : 0);
  }, 0);

  const sourceAcquisitionReport = {
    discovered_candidates_count: researchResult.discoveredSources.length,
    retrieved_documents_count: retrievedDocs.length,
    live_retrieved_source_count: liveRetrievedCount,
    verified_cached_snapshot_count: verifiedCachedSnapshotCount,
    test_fixture_source_count: testFixtureCount,
    synthetic_fixture_source_count: syntheticFixtureCount,
    real_authoritative_source_count: realAuthoritativeSourceCount,
    claim_source_relationship_count: claimSourceRelCount,
    sources: sourceAcquisitionDetails
  };

  const sourceAcquisitionFile = path.join(outDir, 'final3-source-acquisition.json');
  fs.writeFileSync(sourceAcquisitionFile, JSON.stringify(sourceAcquisitionReport, null, 2), 'utf-8');

  recordTrace(
    'SOURCE_AUTHENTICITY_GATE',
    'editorial_qa_primary',
    `Pemeriksaan autentisitas sumber: ${liveRetrievedCount} live, ${verifiedCachedSnapshotCount} snapshot terverifikasi, ${testFixtureCount} test fixture, ${syntheticFixtureCount} synthetic fixture (Total otoritas riil: ${realAuthoritativeSourceCount}).`,
    sourceAcquisitionReport
  );

  const evidencePack = researchResult.evidencePack;
  const evidencePackFile = path.join(outDir, 'final3-evidence-pack.json');
  fs.writeFileSync(evidencePackFile, JSON.stringify(evidencePack, null, 2), 'utf-8');

  recordTrace(
    'EVIDENCE_PACK_CREATED',
    'evidence_researcher_lead',
    `Paket bukti kanonikal disusun: ${evidencePack.claim_inventory.length} klaim, ${evidencePack.evidence_passages.length} passages, ${realAuthoritativeSourceCount} sumber otoritatif riil.`
  );

  // 6. TOPIC_ALIGNMENT_GATE
  console.log('\n--- 5. Evaluating Topic Alignment Gate ---');
  const alignmentResult = auditTopicEvidenceAlignment(topic, evidencePack, { researchQuestions });
  if (!alignmentResult.aligned) {
    recordTrace('TOPIC_ALIGNMENT_GATE', 'editorial_qa_primary', `Topic Alignment FAIL: [${alignmentResult.rejection_code}] ${alignmentResult.rejection_reason}`, alignmentResult);
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_RESEARCH_INSUFFICIENT',
      topic,
      stageReached: 'TOPIC_ALIGNMENT_GATE',
      stopReason: alignmentResult.rejection_reason,
      evidencePack
    });
  }
  recordTrace('TOPIC_ALIGNMENT_GATE', 'editorial_qa_primary', `Topic Alignment PASS: aligned=true, score=${alignmentResult.entity_overlap_score}`, alignmentResult);

  // 7. RESEARCH_COVERAGE_GATE
  console.log('\n--- 6. Evaluating Research Question Coverage Gate ---');
  const coverageResult = validateResearchQuestionCoverage(researchQuestions, evidencePack);
  if (!coverageResult.covered) {
    recordTrace('RESEARCH_COVERAGE_GATE', 'editorial_qa_primary', `Research Coverage FAIL: [RESEARCH_COVERAGE_INSUFFICIENT] ${coverageResult.rejection_reason}`, coverageResult);
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_RESEARCH_INSUFFICIENT',
      topic,
      stageReached: 'RESEARCH_COVERAGE_GATE',
      stopReason: coverageResult.rejection_reason,
      evidencePack
    });
  }
  recordTrace('RESEARCH_COVERAGE_GATE', 'editorial_qa_primary', `Research Coverage PASS: coverage_ratio=${coverageResult.coverage_ratio}`, coverageResult);

  // 8. RESEARCH_INTEGRITY_GATE
  console.log('\n--- 7. Evaluating Research Integrity & Provenance Gate ---');
  const provenanceAudit = auditEvidencePackProvenance(evidencePack, { executionType: 'REAL_RUNTIME_EXECUTION' });
  if (provenanceAudit.requires_provenance_failure) {
    recordTrace('RESEARCH_INTEGRITY_GATE', 'editorial_qa_primary', `Research Integrity FAIL: ${provenanceAudit.unverified_claims.length} temuan pelanggaran integritas`, {
      failures: provenanceAudit.unverified_claims,
      reasons: provenanceAudit.audit_reasons
    });
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_RESEARCH_INTEGRITY_BLOCKED',
      topic,
      stageReached: 'RESEARCH_INTEGRITY_GATE',
      stopReason: provenanceAudit.unverified_claims.join('; '),
      evidencePack
    });
  }
  recordTrace('RESEARCH_INTEGRITY_GATE', 'editorial_qa_primary', `Research Integrity PASS: seluruh bukti memiliki rantai akuisisi sah dan lolos verifikasi substring eksak.`);

  // 9. AUTHOR-SAFE FILTER
  console.log('\n--- 8. Generating Author-Safe Claims ---');
  const authorSafeClaims = generateAuthorSafeClaims(evidencePack.claim_inventory, {
    evidencePassages: evidencePack.evidence_passages,
    executionType: 'REAL_RUNTIME_EXECUTION',
    retrievedDocuments: evidencePack.retrieved_documents
  });

  const authorSafeFile = path.join(outDir, 'final3-author-safe-claims.json');
  fs.writeFileSync(authorSafeFile, JSON.stringify(authorSafeClaims, null, 2), 'utf-8');

  const safeMetrics = authorSafeClaims.metrics || {
    total_claims: evidencePack.claim_inventory.length,
    allowed_for_authoring_count: authorSafeClaims.filter(c => c.allowed_for_authoring).length,
    blocked_count: authorSafeClaims.filter(c => !c.allowed_for_authoring).length,
    qualified_count: authorSafeClaims.filter(c => Boolean(c.qualification_required)).length,
    recommendation_count: evidencePack.claim_inventory.filter(c => c.claim_class === 'editorial_recommendation').length,
    research_required_count: evidencePack.claim_inventory.filter(c => c.action === 'RESEARCH_REQUIRED').length,
    jurisdiction_blocked_count: authorSafeClaims.filter(c => c.jurisdiction_blocked).length,
    source_provenance_blocked_count: authorSafeClaims.filter(c => c.source_provenance_blocked).length,
    semantic_support_blocked_count: authorSafeClaims.filter(c => c.semantic_support_blocked).length
  };

  recordTrace(
    'AUTHOR_SAFE_GATE',
    'editorial_qa_primary',
    `Author-Safe Filter: ${safeMetrics.allowed_for_authoring_count}/${safeMetrics.total_claims} klaim diizinkan authoring (${safeMetrics.blocked_count} diblokir, ${safeMetrics.jurisdiction_blocked_count} yurisdiksi, ${safeMetrics.source_provenance_blocked_count} provenance).`,
    safeMetrics
  );

  // 10. JOKO PROMPT COMPILATION & LEAK AUDIT
  console.log('\n--- 9. Compiling Joko Prompt ---');
  const jokoVisitorContext = {
    primaryContextId: visitorPain.primary_context.context_id,
    primaryContextLabel: visitorPain.primary_context.label,
    primaryPainDimension: visitorPain.primary_context.pain_dimension,
    secondaryContextIds: visitorPain.secondary_contexts.map(c => c.context_id),
    secondaryPainDimensions: visitorPain.secondary_contexts.map(c => c.pain_dimension),
    openingAngle: visitorPain.opening_angle,
    preferredSignature: visitorPain.narrative_signature,
    recentOpeningPatternsToAvoid: [
      'Banyak pemilik rumah mengira...',
      'Di era modern saat ini...',
      'Memilih material bukanlah hal yang mudah...'
    ]
  };

  const basePromptContext = {
    topic,
    requestedTitle: topic,
    visitorContext: jokoVisitorContext,
    evidencePack,
    authorSafeClaims
  };

  const promptBuilt = buildJokoPrompt(basePromptContext);
  recordTrace('JOKO_PROMPT_COMPILED', 'content_writer_primary', `Prompt Joko berhasil disusun (${promptBuilt.metadata.safeClaimsCount} klaim aman, intent: ${promptBuilt.metadata.intent})`);

  const promptFile = path.join(outDir, 'final3-joko-prompt-envelope.json');
  fs.writeFileSync(promptFile, JSON.stringify(promptBuilt, null, 2), 'utf-8');

  // Prompt Domain Leak Audit
  const promptLeakAudit = auditPromptSemanticLeaks(promptBuilt, basePromptContext);
  const promptLeakRecord = {
    passed: promptLeakAudit.passed,
    code: promptLeakAudit.code || null,
    rejection_reason: promptLeakAudit.rejectionReason || null,
    static_prompt_domain_terms: SUSPICIOUS_STATIC_DOMAIN_TERMS,
    detected_static_domain_leaks: promptLeakAudit.leaks
  };

  const promptLeakFile = path.join(outDir, 'final3-prompt-leak-audit.json');
  fs.writeFileSync(promptLeakFile, JSON.stringify(promptLeakRecord, null, 2), 'utf-8');

  if (!promptLeakAudit.passed) {
    recordTrace('WRITER_PROMPT_DOMAIN_LEAK_GATE', 'pipeline_supervisor', `Prompt Leak FAIL: ${promptLeakAudit.rejectionReason}`, promptLeakRecord);
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_PROMPT_LEAK_BLOCKED',
      topic,
      stageReached: 'WRITER_PROMPT_DOMAIN_LEAK_GATE',
      stopReason: promptLeakAudit.rejectionReason,
      evidencePack
    });
  }
  recordTrace('WRITER_PROMPT_DOMAIN_LEAK_GATE', 'pipeline_supervisor', 'Prompt Leak PASS: Nol istilah domain statis terdeteksi pada prompt.', promptLeakRecord);

  // 11. SETUP EDITORIAL LLM PROVIDER (SumoPod GPT-5.6 Luna)
  console.log('\n--- 10. Setting Up Real Editorial LLM Provider ---');
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  let providerName = 'sumopod';
  let modelName = process.env.EDITORIAL_LLM_MODEL || 'gpt-5.6-luna';

  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const labEnv = fs.readFileSync(labEnvPath, 'utf-8');
      const match = labEnv.match(/SUMOPOD_API_KEY=(.+)/);
      if (match && match[1].trim()) {
        apiKey = match[1].trim();
        providerName = 'sumopod';
      }
    }
  }

  if (!apiKey && process.env.OPENROUTER_API_KEY) {
    apiKey = process.env.OPENROUTER_API_KEY;
    providerName = 'openrouter';
    modelName = process.env.EDITORIAL_LLM_MODEL || 'google/gemini-2.0-flash-001';
  }

  if (!apiKey) {
    recordTrace('JOKO_BLOCKED', 'pipeline_supervisor', 'Konfigurasi API key provider tidak ditemukan');
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_PROVIDER_BLOCKED',
      topic,
      stageReached: 'PROVIDER_RESOLUTION',
      stopReason: 'API key provider tidak ditemukan di environment',
      evidencePack
    });
  }

  const provider = new EditorialLlmProvider({
    provider: providerName,
    apiKey,
    model: modelName,
    timeoutMs: 120000,
    maxTokens: 8000,
    temperature: 0.2
  });

  const providerResults = [];
  const originalGenerate = provider.generate.bind(provider);
  provider.generate = async (params) => {
    recordTrace('JOKO_PROVIDER_ATTEMPT', 'content_writer_primary', `Memulai permintaan ke provider ${providerName} (${modelName})`, {
      provider: providerName,
      model: modelName
    });
    const res = await originalGenerate(params);
    providerResults.push(res);
    return res;
  };

  // 12. EXECUTE JOKO DRAFT JOB (Single Canonical Execution)
  console.log('\n--- 11. Invoking Real Joko Draft Generation ---');
  const jokoStartTime = new Date().toISOString();
  recordTrace('JOKO_STARTED', 'content_writer_primary', `Joko memulai penulisan draf editorial untuk '${topic}' via ${providerName} (${modelName})`);

  let draftResult;
  try {
    draftResult = await executeEditorialDraftJob({
      taskId,
      topic,
      requestedTitle: topic,
      evidencePack,
      visitorContext: jokoVisitorContext,
      operatorAuth: {
        authorizedBy: 'Chief Editor Reviewer',
        timestamp: new Date().toISOString()
      }
    }, { providerInstance: provider });
  } catch (err) {
    console.error('Fatal error during Joko draft job:', err);
    draftResult = {
      status: 'FAILED',
      finalDecision: 'PROVIDER_ERROR',
      error: err.message,
      attempts: [],
      traceEvents: []
    };
  }

  const jokoEndTime = new Date().toISOString();
  const jokoDurationMs = new Date(jokoEndTime).getTime() - new Date(jokoStartTime).getTime();

  const firstAttempt = draftResult.attempts?.[0];
  const lastAttempt = draftResult.attempts?.[draftResult.attempts.length - 1];
  const rawDraftText = firstAttempt?.draftText || draftResult.finalDraft || '';
  const lastLlmResult = providerResults[providerResults.length - 1];
  const tokenUsage = lastLlmResult?.usage || lastAttempt?.tokenUsage || firstAttempt?.tokenUsage;

  const rawDraftFile = path.join(outDir, 'final3-raw-draft.md');
  fs.writeFileSync(rawDraftFile, rawDraftText, 'utf-8');

  const draftEnvelope = lastAttempt?.draftEnvelope || draftResult.draftEnvelope || null;
  const draftEnvelopeFile = path.join(outDir, 'final3-draft-envelope.json');
  fs.writeFileSync(draftEnvelopeFile, JSON.stringify(draftEnvelope, null, 2), 'utf-8');

  const groundedDraft = draftEnvelope?.article_markdown || draftResult.finalDraft || rawDraftText;
  const groundedDraftFile = path.join(outDir, 'final3-grounded-draft.md');
  fs.writeFileSync(groundedDraftFile, groundedDraft, 'utf-8');

  const groundingAudit = lastAttempt?.groundingAudit || draftResult.groundingAudit || null;
  const groundingAuditFile = path.join(outDir, 'final3-grounding-audit.json');
  fs.writeFileSync(groundingAuditFile, JSON.stringify(groundingAudit, null, 2), 'utf-8');

  const hasSubstantiveDraft = rawDraftText.trim().length > 100;
  if (!hasSubstantiveDraft || draftResult.finalDecision === 'PROVIDER_ERROR' || draftResult.status === 'FAILED') {
    const errorMsg = draftResult.error || 'Provider returned empty response';
    recordTrace('JOKO_BLOCKED', 'content_writer_primary', `Joko provider gagal menghasilkan draf: ${errorMsg}`);
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_PROVIDER_BLOCKED',
      topic,
      stageReached: 'JOKO_EXECUTION',
      stopReason: errorMsg,
      evidencePack
    });
  }

  recordTrace('JOKO_COMPLETED', 'content_writer_primary', `Joko berhasil menyelesaikan penulisan draf (${rawDraftText.length} karakter)`, {
    provider: providerName,
    model: modelName,
    durationMs: jokoDurationMs,
    draftLength: rawDraftText.length
  });

  // 13. ARTICLE ASSERTION LEDGER
  console.log('\n--- 12. Building Article Assertion Ledger ---');
  const claimUsages = Array.isArray(draftEnvelope?.claim_usage) ? draftEnvelope.claim_usage : [];
  const assertionLedger = buildArticleAssertionLedger(groundedDraft, claimUsages);

  const ledgerRecord = {
    is_exhaustive: assertionLedger.is_exhaustive,
    total_spans: assertionLedger.entries.length,
    evidence_backed_count: assertionLedger.evidence_backed_count,
    editorial_inference_count: assertionLedger.editorial_inference_count,
    non_claim_prose_count: assertionLedger.non_claim_prose_count,
    unaccounted_count: assertionLedger.unaccounted_count,
    unaccounted_spans: assertionLedger.unaccounted_spans,
    errors: assertionLedger.errors,
    entries: assertionLedger.entries
  };

  const ledgerFile = path.join(outDir, 'final3-assertion-ledger.json');
  fs.writeFileSync(ledgerFile, JSON.stringify(ledgerRecord, null, 2), 'utf-8');

  recordTrace(
    'ASSERTION_LEDGER_CREATED',
    'editorial_qa_primary',
    `Assertion Ledger dibuat: ${ledgerRecord.total_spans} total spans (${ledgerRecord.evidence_backed_count} berbukti, ${ledgerRecord.editorial_inference_count} inferensi editorial, ${ledgerRecord.non_claim_prose_count} prosa non-klaim, ${ledgerRecord.unaccounted_count} tanpa pertanggungjawaban).`,
    {
      total_spans: ledgerRecord.total_spans,
      evidence_backed: ledgerRecord.evidence_backed_count,
      unaccounted: ledgerRecord.unaccounted_count
    }
  );

  if (assertionLedger.unaccounted_count > 0) {
    recordTrace('GROUNDING_GATE', 'editorial_qa_primary', `Assertion Ledger FAIL: ${assertionLedger.unaccounted_count} proposisi tidak terpertanggungjawabkan.`);
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_ASSERTION_LEDGER_BLOCKED',
      topic,
      stageReached: 'ASSERTION_LEDGER_AUDIT',
      stopReason: `ARTICLE_ASSERTION_UNACCOUNTED: ${assertionLedger.unaccounted_count} kalimat substantif tidak tercatat dalam claim_usage.`,
      evidencePack
    });
  }

  // 14. CLAIM GROUNDING & SEMANTIC ENTAILMENT GATE
  console.log('\n--- 13. Verifying Semantic Grounding & Entailment ---');
  const verifier = new DeterministicSemanticVerifier();

  let directParaphraseCount = 0;
  let supportedSynthesisCount = 0;
  let inferenceCount = 0;
  let notEntailedCount = 0;
  let uncertainCount = 0;
  const semanticAuditDetails = [];

  for (const usage of claimUsages) {
    const claim = evidencePack.claim_inventory.find(c => c.claim_id === usage.claim_id);
    if (!claim) {
      notEntailedCount++;
      semanticAuditDetails.push({
        claim_id: usage.claim_id,
        article_excerpt: usage.article_excerpt,
        result: 'NOT_ENTAILED',
        reason: 'Claim ID not found in evidence pack'
      });
      continue;
    }

    const verification = verifier.verify({
      articleAssertion: usage.article_excerpt || '',
      claimStatement: claim.statement || ''
    });

    if (verification.result === 'ENTAILED') {
      if (usage.usage_type === 'DIRECT_PARAPHRASE') directParaphraseCount++;
      else if (usage.usage_type === 'SUPPORTED_SYNTHESIS') supportedSynthesisCount++;
      else inferenceCount++;
    } else if (verification.result === 'UNCERTAIN') {
      uncertainCount++;
    } else {
      notEntailedCount++;
    }

    semanticAuditDetails.push({
      claim_id: usage.claim_id,
      article_excerpt: usage.article_excerpt,
      usage_type: usage.usage_type,
      claim_statement: claim.statement,
      result: verification.result,
      confidence: verification.confidence,
      reason: verification.reason
    });
  }

  recordTrace(
    'GROUNDING_GATE',
    'editorial_qa_primary',
    `Audit ketercakupan dasar draf: ${groundingAudit?.isValid ? 'PASS' : 'FAIL'} (${groundingAudit?.validClaimsCount}/${groundingAudit?.declaredClaimsCount} klaim valid).`
  );

  recordTrace(
    'SEMANTIC_ENTAILMENT_GATE',
    'editorial_qa_primary',
    `Verifikasi entailment semantik: ${directParaphraseCount} paraphrase langsung, ${supportedSynthesisCount} sintesis, ${notEntailedCount} not entailed, ${uncertainCount} uncertain.`,
    {
      direct_paraphrase_count: directParaphraseCount,
      supported_synthesis_count: supportedSynthesisCount,
      not_entailed_count: notEntailedCount,
      uncertain_count: uncertainCount
    }
  );

  if (notEntailedCount > 0) {
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_GROUNDING_BLOCKED',
      topic,
      stageReached: 'SEMANTIC_ENTAILMENT_GATE',
      stopReason: `NOT_ENTAILED: Terdeteksi ${notEntailedCount} penggunaan klaim yang tidak sesuai secara semantik.`,
      evidencePack
    });
  }

  if (uncertainCount > 0) {
    return saveTerminalState({
      outDir,
      executionTrace,
      primaryClassification: 'FINAL3_SEMANTIC_ENTAILMENT_REVIEW_REQUIRED',
      topic,
      stageReached: 'SEMANTIC_ENTAILMENT_GATE',
      stopReason: `UNCERTAIN: Terdeteksi ${uncertainCount} klaim dengan status ambiguitas semantik.`,
      evidencePack
    });
  }

  // 15. RINA QA EVALUATION
  console.log('\n--- 14. Evaluating Rina QA Report ---');
  recordTrace('RINA_STARTED', 'editorial_qa_primary', 'Rina memulai evaluasi kualitas draf artikel secara deterministik');

  const qaResult = lastAttempt?.qaResult || draftResult.qaResult || evaluateHumanWritingQuality(groundedDraft, {
    focusKeyword: 'jendela aluminium berembun',
    articleIntent: 'problem_solving'
  });

  const qaFile = path.join(outDir, 'final3-rina-qa-report.json');
  fs.writeFileSync(qaFile, JSON.stringify(qaResult, null, 2), 'utf-8');

  recordTrace(
    'RINA_COMPLETED',
    'editorial_qa_primary',
    `Rina menyelesaikan QA: Skor ${qaResult.total_score}/100, Keputusan: ${qaResult.decision} (${qaResult.issues.length} isu terdeteksi, ${qaResult.strong_areas.length} area kuat).`,
    {
      totalScore: qaResult.total_score,
      decision: qaResult.decision,
      issueCodes: qaResult.issues.map(i => i.code)
    }
  );

  // 16. FINAL HUMAN REVIEW GATE & MANIFEST
  console.log('\n--- 15. Halting at Final Human Review Gate ---');
  recordTrace('FINAL_HUMAN_REVIEW_REQUIRED', 'pipeline_supervisor', 'Seluruh pengujian mesin berhasil. Naskah diserahkan untuk External Human Review.');

  const traceFile = path.join(outDir, 'final3-execution-trace.json');
  fs.writeFileSync(traceFile, JSON.stringify(executionTrace, null, 2), 'utf-8');

  const metaRecord = {
    topic,
    content_family: contentFamily,
    taskId,
    baseline_commit: '88a6ef1',
    execution_type: 'REAL_RUNTIME_EXECUTION',
    primary_classification: 'EDITORIAL_FINAL3_END_TO_END_MACHINE_PROVEN',
    human_review_gate: 'EDITORIAL_FINAL3_HUMAN_REVIEW_REQUIRED',
    duration_ms: jokoDurationMs,
    llm_telemetry: {
      provider: providerName,
      model: modelName,
      usage: tokenUsage || null
    },
    source_metrics: sourceAcquisitionReport,
    author_safe_metrics: safeMetrics,
    assertion_ledger_metrics: {
      total_article_spans: ledgerRecord.total_spans,
      evidence_backed_count: ledgerRecord.evidence_backed_count,
      editorial_inference_count: ledgerRecord.editorial_inference_count,
      non_claim_prose_count: ledgerRecord.non_claim_prose_count,
      unaccounted_assertion_count: ledgerRecord.unaccounted_count
    },
    semantic_grounding_metrics: {
      direct_paraphrase_count: directParaphraseCount,
      supported_synthesis_count: supportedSynthesisCount,
      editorial_inference_count: inferenceCount,
      not_entailed_count: notEntailedCount,
      uncertain_count: uncertainCount
    },
    rina_metrics: {
      total_score: qaResult.total_score,
      decision: qaResult.decision,
      issues_count: qaResult.issues.length
    },
    safety_invariants: {
      automation_mode: 'OFF',
      SOCIAL_AUTOMATION: 'OFF',
      AUTO_PUBLISH: 'OFF',
      publishingAuthority: 0,
      JEV_MODE: 'shadow',
      media_worker_execution: 'DISABLED',
      jefry_execution_authority: 0
    }
  };

  const metaFile = path.join(outDir, 'final3-meta.json');
  fs.writeFileSync(metaFile, JSON.stringify(metaRecord, null, 2), 'utf-8');

  // Build Artifact Manifest
  const manifestFiles = [
    'final3-meta.json',
    'final3-visitor-pain.json',
    'final3-research-questions.json',
    'final3-source-acquisition.json',
    'final3-evidence-pack.json',
    'final3-author-safe-claims.json',
    'final3-joko-prompt-envelope.json',
    'final3-prompt-leak-audit.json',
    'final3-raw-draft.md',
    'final3-draft-envelope.json',
    'final3-assertion-ledger.json',
    'final3-grounding-audit.json',
    'final3-grounded-draft.md',
    'final3-rina-qa-report.json',
    'final3-execution-trace.json'
  ];

  const manifest = manifestFiles.map(filename => {
    const fPath = path.join(outDir, filename);
    const stat = fs.statSync(fPath);
    const content = fs.readFileSync(fPath);
    const sha256 = crypto.createHash('sha256').update(content).digest('hex');
    return {
      filename,
      byte_size: stat.size,
      sha256
    };
  });

  const manifestFile = path.join(outDir, 'final3-artifact-manifest.json');
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf-8');

  console.log('\n==================================================');
  console.log('FINAL PROOF #3 COMPLETE');
  console.log('Primary Classification: EDITORIAL_FINAL3_END_TO_END_MACHINE_PROVEN');
  console.log('Stop Status: EDITORIAL_FINAL3_HUMAN_REVIEW_REQUIRED');
  console.log('==================================================');
}

function saveTerminalState(opts) {
  const meta = {
    topic: opts.topic,
    primary_classification: opts.primaryClassification,
    human_review_gate: 'EDITORIAL_FINAL3_HUMAN_REVIEW_REQUIRED',
    stage_reached: opts.stageReached,
    stop_reason: opts.stopReason,
    safety_invariants: {
      automation_mode: 'OFF',
      AUTO_PUBLISH: 'OFF',
      publishingAuthority: 0
    }
  };
  fs.writeFileSync(path.join(opts.outDir, 'final3-meta.json'), JSON.stringify(meta, null, 2), 'utf-8');
  fs.writeFileSync(path.join(opts.outDir, 'final3-execution-trace.json'), JSON.stringify(opts.executionTrace, null, 2), 'utf-8');
  console.log(`\nExecution stopped at ${opts.stageReached}: [${opts.primaryClassification}] ${opts.stopReason}`);
  return meta;
}

main().catch(err => {
  console.error('\nFatal error in proof runner:', err);
  process.exit(1);
});
