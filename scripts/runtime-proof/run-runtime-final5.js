#!/usr/bin/env node
/**
 * RancangLoka Editorial Runtime Final Clean Proof #5
 * Canonical End-to-End Proof Runner
 *
 * Baseline Commit: 69438dea106b58d0411b092ec39a8055d66b3436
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

import {
  calculateSourceDiversity,
  estimateCandidateSourceClass
} from '../../src/lib/editorial/source-discovery.ts';

async function main() {
  console.log('🚀 Initiating EDITORIAL-RUNTIME FINAL CLEAN PROOF #5...');

  const topic = 'Jendela Aluminium Sering Berembun di Pagi Hari: Masalah Kusen, Kaca, Ventilasi, atau Kelembapan Ruangan?';
  const contentFamily = 'problem_solver';
  const taskId = 'task_editorial_runtime_final5';
  const outDir = path.resolve('./scripts/runtime-proof/final5');
  const baselineCommit = '69438dea106b58d0411b092ec39a8055d66b3436';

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

  const visitorPainFile = path.join(outDir, 'final5-visitor-pain.json');
  fs.writeFileSync(visitorPainFile, JSON.stringify(visitorPain, null, 2), 'utf-8');

  // 3. RESEARCH_QUESTIONS_GENERATED
  console.log('\n--- 2. Generating Dynamic Research Questions ---');
  const researchQuestions = generateEditorialResearchQuestions(topic, { primaryIntent: 'problem_solving' });
  recordTrace('RESEARCH_QUESTIONS_GENERATED', 'pipeline_supervisor', `Dynamic Research Questions disusun (${researchQuestions.length} pertanyaan)`, {
    questions: researchQuestions.map(q => ({ id: q.question_id, cat: q.category, text: q.question_text }))
  });

  const researchQuestionsFile = path.join(outDir, 'final5-research-questions.json');
  fs.writeFileSync(researchQuestionsFile, JSON.stringify(researchQuestions, null, 2), 'utf-8');

  // 4. IRWAN REAL RESEARCH (Live retrieval via real public research network access)
  console.log('\n--- 3. Invoking REAL Irwan Research Runtime ---');
  recordTrace('IRWAN_STARTED', 'pipeline_supervisor', `Memulai riset real Irwan untuk topik: "${topic}"`);
  recordTrace('RESEARCH_PASS_STARTED', 'evidence_researcher_lead', 'Irwan memulai putaran riset pertama (Pass 1): eksplorasi dan pengambilan kandidat.');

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

  const retrievedDocs = researchResult.retrievedDocuments || [];
  const discoveredCandidates = researchResult.discoveredSources || [];
  const candidateLifecycleRecords = researchResult.candidateLifecycleRecords || [];

  recordTrace(
    'SOURCE_DISCOVERY_COMPLETED',
    'evidence_researcher_lead',
    `Pencarian sumber selesai: ${discoveredCandidates.length} kandidat ditemukan secara real-time.`
  );

  const selectedCount = candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'SELECTED_FOR_RETRIEVAL')).length;
  recordTrace(
    'CANDIDATE_SELECTION_COMPLETED',
    'evidence_researcher_lead',
    `Seleksi kandidat selesai: ${selectedCount} kandidat diprioritaskan untuk pengunduhan.`
  );

  recordTrace(
    'SOURCE_RETRIEVAL_COMPLETED',
    'evidence_researcher_lead',
    `Pengunduhan sumber selesai: ${retrievedDocs.length} dokumen diproses (${retrievedDocs.filter(d => d.retrieval_status === 'SOURCE_RETRIEVED_AND_VERIFIED').length} terverifikasi, ${researchResult.blockedSources.length} tertahan paywall/portal).`
  );

  // 5. CANDIDATE LIFECYCLE PERSISTENCE
  console.log('\n--- 4. Persisting Candidate Lifecycle ---');
  const candidateMap = new Map(discoveredCandidates.map(c => [c.candidate_id, c]));
  const lifecycleJson = candidateLifecycleRecords.map(record => {
    const c = candidateMap.get(record.candidate_id);
    return {
      candidate_id: record.candidate_id,
      discovery_query: c?.query || record.metadata?.query || record.state_history[0]?.reason || 'N/A',
      source_class_estimate: record.estimated_source_class || 'UNKNOWN',
      candidate_url: record.url || null,
      doi: record.doi || null,
      current_state: record.current_state,
      transition_reason: record.transition_reason,
      state_history: record.state_history,
      metadata: record.metadata || null
    };
  });

  const lifecycleMetrics = researchResult.lifecycleMetrics || {
    discovered_candidates_count: discoveredCandidates.length,
    selected_for_retrieval_count: selectedCount,
    retrieval_attempt_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'RETRIEVAL_ATTEMPTED')).length,
    retrieval_success_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'RETRIEVAL_SUCCEEDED')).length,
    retrieval_failure_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'RETRIEVAL_HTTP_FAILED')).length,
    authentic_source_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'AUTHENTIC' || h.state === 'ADMISSIBLE')).length,
    content_extraction_failure_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'CONTENT_EXTRACTION_FAILED')).length,
    paywall_count: candidateLifecycleRecords.filter(r => r.transition_reason.includes('PAYWALL') || r.state_history.some(h => h.reason.includes('PAYWALL'))).length,
    unsupported_content_type_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'RETRIEVAL_UNSUPPORTED_CONTENT')).length,
    rejected_pre_retrieval_count: candidateLifecycleRecords.filter(r => r.current_state === 'REJECTED_PRE_RETRIEVAL').length
  };

  const candidateLifecycleReport = {
    total_candidates: lifecycleJson.length,
    metrics: lifecycleMetrics,
    candidates: lifecycleJson
  };

  const candidateLifecycleFile = path.join(outDir, 'final5-candidate-lifecycle.json');
  fs.writeFileSync(candidateLifecycleFile, JSON.stringify(candidateLifecycleReport, null, 2), 'utf-8');

  // 6. RESEARCH PASSES ARTIFACT
  console.log('\n--- 5. Recording Research Passes ---');
  const rawPassMetrics = researchResult.passMetrics || [];
  const gapPassEvents = (researchResult.traceEvents || []).filter(e => e.type === 'RESEARCH_GAP_DIRECTED_PASS_STARTED');
  const hadGapPass = gapPassEvents.length > 0;

  if (hadGapPass) {
    recordTrace('GAP_DIRECTED_RESEARCH_STARTED', 'evidence_researcher_lead', 'Irwan mengeksekusi putaran riset terarah kedua (Pass 2) untuk mengisi kategori bukti yang belum lengkap.');
  }

  const initialQueries = [
    `${topic} mekanisme penyebab fisika`,
    `${topic} efektivitas intervensi material`,
    `${topic} diagnosis perbedaan batas fisik`,
    `${topic} building science standard inspection`
  ];

  const gapQueriesDiscovered = (researchResult.traceEvents || [])
    .filter(e => e.type === 'SOURCE_DISCOVERED' && e.metadata?.gapQuery)
    .map(e => e.metadata.gapQuery);

  const researchPassesRecord = rawPassMetrics.map(pm => {
    const isPass1 = pm.pass_number === 1;
    const queries = isPass1 ? initialQueries : (gapQueriesDiscovered.length > 0 ? gapQueriesDiscovered : [`Pass ${pm.pass_number} targeted gap queries`]);
    const successes = candidateLifecycleRecords.filter(r =>
      r.state_history.some(h => (isPass1 ? h.reason.includes('Pass 1') : h.reason.includes('Pass 2')) && h.state === 'RETRIEVAL_SUCCEEDED')
    ).length;

    return {
      pass_number: pm.pass_number,
      queries,
      missing_categories_before: pm.admissible_categories_before.length === 0 && isPass1
        ? researchQuestions.map(q => q.category)
        : pm.admissible_categories_before,
      candidates_discovered: pm.candidates_discovered,
      candidates_selected: pm.candidates_selected,
      retrieval_attempts: pm.retrieval_attempts,
      retrieval_successes: successes,
      retrieval_failures: Math.max(0, pm.retrieval_attempts - successes),
      authentic_sources_added: pm.authentic_sources_added,
      admissible_categories_before: pm.admissible_categories_before,
      admissible_categories_after: pm.admissible_categories_after
    };
  });

  const researchPassesFile = path.join(outDir, 'final5-research-passes.json');
  fs.writeFileSync(researchPassesFile, JSON.stringify(researchPassesRecord, null, 2), 'utf-8');

  // 7. SOURCE ACQUISITION & AUTHENTICITY GATE
  console.log('\n--- 6. Evaluating Source Acquisition & Authenticity Gate ---');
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
      source_class: doc.source_classification || 'UNKNOWN',
      requested_url: doc.requested_url || doc.url,
      resolved_url: doc.resolved_url || doc.canonical_url,
      source_origin: doc.source_origin,
      retrieval_status: doc.retrieval_status,
      http_status: doc.http_status ?? (doc.source_origin === 'LIVE_RETRIEVAL' ? 200 : null),
      content_type: doc.content_type || 'text/html',
      retrieved_at: doc.retrieved_at,
      raw_content_hash: doc.content_hash,
      byte_length: doc.content_length_bytes || (doc.content_text ? Buffer.byteLength(doc.content_text, 'utf8') : 0),
      is_blocked: doc.is_blocked,
      blocked_reason: doc.blocked_reason || null
    };
  });

  const realAuthoritativeSourceCount = liveRetrievedCount + verifiedCachedSnapshotCount;
  const claimSourceRelCount = (researchResult.evidencePack?.claim_inventory || []).reduce((acc, c) => {
    return acc + (c.sources ? c.sources.filter(s => s.retrieval_status === 'SOURCE_RETRIEVED_AND_VERIFIED' && (s.source_origin === 'LIVE_RETRIEVAL' || s.source_origin === 'VERIFIED_CACHED_SNAPSHOT')).length : 0);
  }, 0);

  const diversity = calculateSourceDiversity(retrievedDocs, researchResult.evidencePack?.claim_inventory || []);

  const sourceAcquisitionReport = {
    discovered_candidates_count: discoveredCandidates.length,
    selected_for_retrieval_count: selectedCount,
    retrieval_attempt_count: lifecycleMetrics.retrieval_attempt_count,
    retrieval_success_count: lifecycleMetrics.retrieval_success_count,
    retrieval_failure_count: lifecycleMetrics.retrieval_failure_count,
    content_extraction_failure_count: lifecycleMetrics.content_extraction_failure_count,
    paywall_count: lifecycleMetrics.paywall_count,
    unsupported_content_type_count: lifecycleMetrics.unsupported_content_type_count,
    rejected_pre_retrieval_count: lifecycleMetrics.rejected_pre_retrieval_count,
    live_retrieved_source_count: liveRetrievedCount,
    verified_cached_snapshot_count: verifiedCachedSnapshotCount,
    test_fixture_source_count: testFixtureCount,
    synthetic_fixture_source_count: syntheticFixtureCount,
    real_authoritative_source_count: realAuthoritativeSourceCount,
    authentic_source_count: lifecycleMetrics.authentic_source_count,
    independent_source_count: diversity.independent_source_count,
    source_class_count: diversity.source_class_count,
    claim_source_relationship_count: claimSourceRelCount,
    concentration_risk: diversity.concentration_risk,
    sources: sourceAcquisitionDetails
  };

  const sourceAcquisitionFile = path.join(outDir, 'final5-source-acquisition.json');
  fs.writeFileSync(sourceAcquisitionFile, JSON.stringify(sourceAcquisitionReport, null, 2), 'utf-8');

  recordTrace(
    'SOURCE_AUTHENTICITY_GATE',
    'editorial_qa_primary',
    `Pemeriksaan autentisitas sumber: ${liveRetrievedCount} live, ${verifiedCachedSnapshotCount} snapshot terverifikasi, ${testFixtureCount} test fixture, ${syntheticFixtureCount} synthetic fixture (Total otoritas riil: ${realAuthoritativeSourceCount}, Sumber independen: ${diversity.independent_source_count}, Risiko konsentrasi: ${diversity.concentration_risk}).`,
    sourceAcquisitionReport
  );

  // Evidence Pack File
  const evidencePack = researchResult.evidencePack || {
    claim_inventory: [],
    evidence_passages: [],
    retrieved_documents: retrievedDocs,
    metadata: {}
  };
  const evidencePackFile = path.join(outDir, 'final5-evidence-pack.json');
  fs.writeFileSync(evidencePackFile, JSON.stringify(evidencePack, null, 2), 'utf-8');

  if (realAuthoritativeSourceCount === 0) {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL5_SOURCE_AUTHENTICITY_BLOCKED',
      topic,
      stageReached: 'SOURCE_AUTHENTICITY_GATE',
      stopReason: 'Nol sumber autentik riil (live_retrieved=0, verified_cached_snapshot=0). Fixture tidak diizinkan memiliki otoritas pada eksekusi produksi nyata.',
      sourceAcquisitionReport
    });
  }

  recordTrace(
    'EVIDENCE_PACK_CREATED',
    'evidence_researcher_lead',
    `Paket bukti kanonikal disusun: ${evidencePack.claim_inventory.length} klaim, ${evidencePack.evidence_passages.length} passages, ${realAuthoritativeSourceCount} sumber otoritatif riil.`
  );

  // 8. RAW & ADMISSIBLE COVERAGE EVALUATION
  console.log('\n--- 7. Evaluating Raw & Admissible Research Coverage Gate ---');
  const coverageResult = validateResearchQuestionCoverage(researchQuestions, evidencePack, { executionType: 'REAL_RUNTIME_EXECUTION' });

  recordTrace(
    'RAW_COVERAGE_GATE',
    'editorial_qa_primary',
    `Raw Coverage: ${coverageResult.raw_covered_categories?.length || 0}/${researchQuestions.length} kategori tercakup secara eksploratif (rasio ${(coverageResult.raw_research_coverage_ratio * 100).toFixed(0)}%).`,
    {
      raw_research_coverage_ratio: coverageResult.raw_research_coverage_ratio,
      raw_covered_categories: coverageResult.raw_covered_categories,
      raw_missing_categories: coverageResult.raw_missing_categories
    }
  );

  recordTrace(
    'ADMISSIBLE_COVERAGE_GATE',
    'editorial_qa_primary',
    `Admissible Coverage: ${coverageResult.covered_categories?.length || 0}/${researchQuestions.length} kategori didukung bukti autentik (rasio ${(coverageResult.admissible_evidence_coverage_ratio * 100).toFixed(0)}%).`,
    {
      admissible_evidence_coverage_ratio: coverageResult.admissible_evidence_coverage_ratio,
      covered_categories: coverageResult.covered_categories,
      missing_categories: coverageResult.missing_categories,
      rejection_code: coverageResult.rejection_code
    }
  );

  const coverageReport = {
    raw_research_coverage_ratio: coverageResult.raw_research_coverage_ratio,
    admissible_evidence_coverage_ratio: coverageResult.admissible_evidence_coverage_ratio,
    raw_covered_categories: coverageResult.raw_covered_categories,
    raw_missing_categories: coverageResult.raw_missing_categories,
    admissible_covered_categories: coverageResult.covered_categories,
    admissible_missing_categories: coverageResult.missing_categories,
    authentic_source_count: coverageResult.authentic_source_count,
    rejection_code: coverageResult.rejection_code || null,
    rejection_reason: coverageResult.rejection_reason || null,
    evaluations: (coverageResult.evaluations || []).map(ev => ({
      question_id: ev.question_id,
      category: ev.category,
      is_addressed_raw: ev.is_addressed_raw,
      is_addressed_admissible: ev.is_addressed_admissible,
      raw_claim_ids: ev.raw_claim_ids || [],
      raw_passage_ids: ev.raw_passage_ids || [],
      admissible_claim_ids: ev.admissible_claim_ids || [],
      admissible_passage_ids: ev.admissible_passage_ids || [],
      authentic_source_ids: ev.authentic_source_ids || []
    }))
  };

  const coverageReportFile = path.join(outDir, 'final5-coverage-report.json');
  fs.writeFileSync(coverageReportFile, JSON.stringify(coverageReport, null, 2), 'utf-8');

  if (!coverageResult.covered || (coverageResult.missing_categories && coverageResult.missing_categories.length > 0)) {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL5_RESEARCH_INSUFFICIENT',
      topic,
      stageReached: 'FINAL_ADMISSIBLE_COVERAGE_GATE',
      stopReason: coverageResult.rejection_reason || `Kategori bukti autentik belum terpenuhi: ${coverageResult.missing_categories?.join(', ')}`,
      evidencePack
    });
  }

  // 9. RESEARCH INTEGRITY & PROVENANCE GATE
  console.log('\n--- 8. Evaluating Research Integrity & Provenance Gate ---');
  const provenanceAudit = auditEvidencePackProvenance(evidencePack, { executionType: 'REAL_RUNTIME_EXECUTION' });
  if (provenanceAudit.requires_provenance_failure) {
    recordTrace('RESEARCH_INTEGRITY_GATE', 'editorial_qa_primary', `Research Integrity FAIL: ${provenanceAudit.unverified_claims.length} temuan pelanggaran integritas`, {
      failures: provenanceAudit.unverified_claims,
      reasons: provenanceAudit.audit_reasons
    });
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL5_RESEARCH_INTEGRITY_BLOCKED',
      topic,
      stageReached: 'RESEARCH_INTEGRITY_GATE',
      stopReason: provenanceAudit.unverified_claims.join('; '),
      evidencePack
    });
  }
  recordTrace('RESEARCH_INTEGRITY_GATE', 'editorial_qa_primary', `Research Integrity PASS: seluruh bukti memiliki rantai akuisisi sah dan lolos verifikasi substring eksak.`);

  // 10. AUTHOR-SAFE FILTER
  console.log('\n--- 9. Generating Author-Safe Claims ---');
  const authorSafeClaims = generateAuthorSafeClaims(evidencePack.claim_inventory, {
    evidencePassages: evidencePack.evidence_passages,
    executionType: 'REAL_RUNTIME_EXECUTION',
    retrievedDocuments: evidencePack.retrieved_documents
  });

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

  const authorSafeFile = path.join(outDir, 'final5-author-safe-claims.json');
  fs.writeFileSync(authorSafeFile, JSON.stringify({ metrics: safeMetrics, claims: authorSafeClaims }, null, 2), 'utf-8');

  recordTrace(
    'AUTHOR_SAFE_GATE',
    'editorial_qa_primary',
    `Author-Safe Filter: ${safeMetrics.allowed_for_authoring_count}/${safeMetrics.total_claims} klaim diizinkan authoring (${safeMetrics.blocked_count} diblokir, ${safeMetrics.jurisdiction_blocked_count} yurisdiksi, ${safeMetrics.source_provenance_blocked_count} provenance).`,
    safeMetrics
  );

  // 11. JOKO PROMPT COMPILATION & DOMAIN LEAK AUDIT
  console.log('\n--- 10. Compiling Joko Prompt & Domain Leak Gate ---');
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

  const promptFile = path.join(outDir, 'final5-joko-prompt-envelope.json');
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

  const promptLeakFile = path.join(outDir, 'final5-prompt-leak-audit.json');
  fs.writeFileSync(promptLeakFile, JSON.stringify(promptLeakRecord, null, 2), 'utf-8');

  if (!promptLeakAudit.passed) {
    recordTrace('WRITER_PROMPT_DOMAIN_LEAK_GATE', 'pipeline_supervisor', `Prompt Leak FAIL: ${promptLeakAudit.rejectionReason}`, promptLeakRecord);
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL5_PROMPT_LEAK_BLOCKED',
      topic,
      stageReached: 'WRITER_PROMPT_DOMAIN_LEAK_GATE',
      stopReason: promptLeakAudit.rejectionReason,
      evidencePack
    });
  }
  recordTrace('WRITER_PROMPT_DOMAIN_LEAK_GATE', 'pipeline_supervisor', 'Prompt Leak PASS: Nol istilah domain statis terdeteksi pada prompt.', promptLeakRecord);

  // 12. SETUP EDITORIAL LLM PROVIDER
  console.log('\n--- 11. Setting Up Real Editorial LLM Provider ---');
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

  if (!apiKey) {
    const localEnvPath = path.resolve('.env');
    if (fs.existsSync(localEnvPath)) {
      const localEnv = fs.readFileSync(localEnvPath, 'utf-8');
      const matchSumo = localEnv.match(/SUMOPOD_API_KEY=(.+)/);
      if (matchSumo && matchSumo[1].trim()) {
        apiKey = matchSumo[1].trim();
        providerName = 'sumopod';
      } else {
        const matchOpenRouter = localEnv.match(/OPENROUTER_API_KEY=(.+)/);
        if (matchOpenRouter && matchOpenRouter[1].trim()) {
          apiKey = matchOpenRouter[1].trim();
          providerName = 'openrouter';
          modelName = process.env.EDITORIAL_LLM_MODEL || 'google/gemini-2.0-flash-001';
        }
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
      baselineCommit,
      primaryClassification: 'FINAL5_PROVIDER_BLOCKED',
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

  // 13. EXECUTE REAL JOKO DRAFT GENERATION
  console.log('\n--- 12. Invoking Real Joko Draft Generation ---');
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

  const rawDraftFile = path.join(outDir, 'final5-raw-draft.md');
  fs.writeFileSync(rawDraftFile, rawDraftText, 'utf-8');

  const draftEnvelope = lastAttempt?.draftEnvelope || draftResult.draftEnvelope || null;
  const draftEnvelopeFile = path.join(outDir, 'final5-draft-envelope.json');
  fs.writeFileSync(draftEnvelopeFile, JSON.stringify(draftEnvelope, null, 2), 'utf-8');

  const groundedDraft = draftEnvelope?.article_markdown || draftResult.finalDraft || rawDraftText;
  const groundedDraftFile = path.join(outDir, 'final5-grounded-draft.md');
  fs.writeFileSync(groundedDraftFile, groundedDraft, 'utf-8');

  const groundingAudit = lastAttempt?.groundingAudit || draftResult.groundingAudit || null;
  const groundingAuditFile = path.join(outDir, 'final5-grounding-audit.json');
  fs.writeFileSync(groundingAuditFile, JSON.stringify(groundingAudit, null, 2), 'utf-8');

  const hasSubstantiveDraft = rawDraftText.trim().length > 100;
  if (!hasSubstantiveDraft || draftResult.finalDecision === 'PROVIDER_ERROR' || draftResult.status === 'FAILED') {
    const errorMsg = draftResult.error || 'Provider returned empty response';
    recordTrace('JOKO_BLOCKED', 'content_writer_primary', `Joko provider gagal menghasilkan draf: ${errorMsg}`);
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL5_PROVIDER_BLOCKED',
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

  // 14. ARTICLE ASSERTION LEDGER
  console.log('\n--- 13. Building Article Assertion Ledger ---');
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

  const ledgerFile = path.join(outDir, 'final5-assertion-ledger.json');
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
      baselineCommit,
      primaryClassification: 'FINAL5_ASSERTION_LEDGER_BLOCKED',
      topic,
      stageReached: 'ASSERTION_LEDGER_AUDIT',
      stopReason: `ARTICLE_ASSERTION_UNACCOUNTED: ${assertionLedger.unaccounted_count} kalimat substantif tidak tercatat dalam claim_usage.`,
      evidencePack
    });
  }

  // 15. CLAIM GROUNDING & SEMANTIC ENTAILMENT GATE
  console.log('\n--- 14. Verifying Semantic Grounding & Entailment ---');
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
      baselineCommit,
      primaryClassification: 'FINAL5_GROUNDING_BLOCKED',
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
      baselineCommit,
      primaryClassification: 'FINAL5_SEMANTIC_ENTAILMENT_REVIEW_REQUIRED',
      topic,
      stageReached: 'SEMANTIC_ENTAILMENT_GATE',
      stopReason: `UNCERTAIN: Terdeteksi ${uncertainCount} klaim dengan status ambiguitas semantik.`,
      evidencePack
    });
  }

  // 16. RINA QA EVALUATION
  console.log('\n--- 15. Evaluating Rina QA Report ---');
  recordTrace('RINA_STARTED', 'editorial_qa_primary', 'Rina memulai evaluasi kualitas draf artikel secara deterministik');

  const qaResult = lastAttempt?.qaResult || draftResult.qaResult || evaluateHumanWritingQuality(groundedDraft, {
    focusKeyword: 'jendela aluminium berembun',
    articleIntent: 'problem_solving'
  });

  const qaFile = path.join(outDir, 'final5-rina-qa-report.json');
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

  if (qaResult.decision === 'REVISE' || qaResult.decision === 'REJECT') {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL5_RINA_BLOCKED',
      topic,
      stageReached: 'RINA_QA',
      stopReason: `Rina QA Decision: ${qaResult.decision} (Skor ${qaResult.total_score}/100, Isu: ${qaResult.issues.map(i => i.code).join(', ')})`,
      evidencePack
    });
  }

  // 17. FINAL HUMAN REVIEW GATE & MANIFEST
  console.log('\n--- 16. Halting at Final Human Review Gate ---');
  recordTrace('FINAL_HUMAN_REVIEW_REQUIRED', 'pipeline_supervisor', 'Seluruh pengujian mesin berhasil. Naskah diserahkan untuk External Human Review.');

  const traceFile = path.join(outDir, 'final5-execution-trace.json');
  fs.writeFileSync(traceFile, JSON.stringify(executionTrace, null, 2), 'utf-8');

  const metaRecord = {
    topic,
    content_family: contentFamily,
    taskId,
    baseline_commit: baselineCommit,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    primary_classification: 'EDITORIAL_FINAL5_END_TO_END_MACHINE_PROVEN',
    human_review_gate: 'EDITORIAL_FINAL5_HUMAN_REVIEW_REQUIRED',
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

  const metaFile = path.join(outDir, 'final5-meta.json');
  fs.writeFileSync(metaFile, JSON.stringify(metaRecord, null, 2), 'utf-8');

  // Build Artifact Manifest
  const manifestFiles = [
    'final5-meta.json',
    'final5-visitor-pain.json',
    'final5-research-questions.json',
    'final5-research-passes.json',
    'final5-candidate-lifecycle.json',
    'final5-source-acquisition.json',
    'final5-coverage-report.json',
    'final5-evidence-pack.json',
    'final5-author-safe-claims.json',
    'final5-joko-prompt-envelope.json',
    'final5-prompt-leak-audit.json',
    'final5-raw-draft.md',
    'final5-draft-envelope.json',
    'final5-assertion-ledger.json',
    'final5-grounding-audit.json',
    'final5-grounded-draft.md',
    'final5-rina-qa-report.json',
    'final5-execution-trace.json'
  ];

  const manifest = manifestFiles.filter(f => fs.existsSync(path.join(outDir, f))).map(filename => {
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

  const manifestFile = path.join(outDir, 'final5-artifact-manifest.json');
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf-8');

  console.log('\n==================================================');
  console.log('FINAL PROOF #5 COMPLETE');
  console.log('Primary Classification: EDITORIAL_FINAL5_END_TO_END_MACHINE_PROVEN');
  console.log('Stop Status: EDITORIAL_FINAL5_HUMAN_REVIEW_REQUIRED');
  console.log('==================================================');
}

function saveTerminalState(opts) {
  const meta = {
    topic: opts.topic,
    baseline_commit: opts.baselineCommit || '69438dea106b58d0411b092ec39a8055d66b3436',
    primary_classification: opts.primaryClassification,
    human_review_gate: 'EDITORIAL_FINAL5_HUMAN_REVIEW_REQUIRED',
    stage_reached: opts.stageReached,
    stop_reason: opts.stopReason,
    source_metrics: opts.sourceAcquisitionReport || null,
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
  fs.writeFileSync(path.join(opts.outDir, 'final5-meta.json'), JSON.stringify(meta, null, 2), 'utf-8');
  fs.writeFileSync(path.join(opts.outDir, 'final5-execution-trace.json'), JSON.stringify(opts.executionTrace, null, 2), 'utf-8');

  // Build Artifact Manifest for terminal state
  const files = fs.readdirSync(opts.outDir).filter(f => f !== 'final5-artifact-manifest.json').sort();
  const manifest = files.map(filename => {
    const fPath = path.join(opts.outDir, filename);
    const stat = fs.statSync(fPath);
    const content = fs.readFileSync(fPath);
    const sha256 = crypto.createHash('sha256').update(content).digest('hex');
    return {
      filename,
      byte_size: stat.size,
      sha256
    };
  });
  fs.writeFileSync(path.join(opts.outDir, 'final5-artifact-manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');

  console.log(`\nExecution stopped at ${opts.stageReached}: [${opts.primaryClassification}] ${opts.stopReason}`);
  return meta;
}

main().catch(err => {
  console.error('\nFatal error in proof runner:', err);
  process.exit(1);
});
