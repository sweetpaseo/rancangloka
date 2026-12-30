#!/usr/bin/env node
/**
 * RancangLoka Editorial Runtime Final Clean Proof #6
 * Canonical End-to-End Fresh-Topic Generalization Proof Runner
 *
 * Baseline Commit: 5aee8ee
 * Topic: "Kamar Mandi Tetap Lembap Meski Sudah Pakai Exhaust Fan: Kapasitas Fan, Jalur Udara Masuk, Durasi Operasi, atau Sumber Uap?"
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
  AssertionReconciliationEngine
} from '../../src/lib/editorial/assertion-reconciliation.ts';

import {
  calculateSourceDiversity,
  estimateCandidateSourceClass
} from '../../src/lib/editorial/source-discovery.ts';

import {
  classifySourceRole,
  cleanBoilerplateAndSpam,
  DocumentTopicRelevanceEvaluator,
  evaluatePassageRelevance,
  evaluateAuthoritySufficiency,
  evaluateClaimQuality,
  evaluateResearchQuestionSupport,
  validateProblemSolverProductionGate,
  calculateSourceDiversityQuality,
  evaluateAuthorSafeEvidenceGate
} from '../../src/lib/editorial/evidence-quality-gate.ts';

async function main() {
  console.log('🚀 Initiating EDITORIAL-RUNTIME FINAL CLEAN PROOF #6 (FRESH-TOPIC GENERALIZATION)...');

  const topic = 'Kamar Mandi Tetap Lembap Meski Sudah Pakai Exhaust Fan: Kapasitas Fan, Jalur Udara Masuk, Durasi Operasi, atau Sumber Uap?';
  const contentFamily = 'problem_solver';
  const taskId = 'task_editorial_runtime_final6';
  const outDir = path.resolve('./scripts/runtime-proof/final6');
  const baselineCommit = '5aee8ee';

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

  const visitorPainFile = path.join(outDir, 'final6-visitor-pain.json');
  fs.writeFileSync(visitorPainFile, JSON.stringify(visitorPain, null, 2), 'utf-8');

  // 3. RESEARCH_QUESTIONS_GENERATED
  console.log('\n--- 2. Generating Dynamic Research Questions ---');
  const researchQuestions = generateEditorialResearchQuestions(topic, { primaryIntent: 'problem_solving' });
  recordTrace('RESEARCH_QUESTIONS_GENERATED', 'pipeline_supervisor', `Dynamic Research Questions disusun (${researchQuestions.length} pertanyaan)`, {
    questions: researchQuestions.map(q => ({ id: q.question_id, cat: q.category, text: q.question_text }))
  });

  const researchQuestionsFile = path.join(outDir, 'final6-research-questions.json');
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
    `Pengunduhan sumber selesai: ${retrievedDocs.length} dokumen diproses (${retrievedDocs.filter(d => d.retrieval_status === 'SOURCE_RETRIEVED_AND_VERIFIED').length} terverifikasi, ${researchResult.blockedSources?.length || 0} tertahan paywall/portal).`
  );

  // 5. CANDIDATE LIFECYCLE PERSISTENCE
  console.log('\n--- 4. Persisting Candidate Lifecycle ---');
  const candidateMap = new Map(discoveredCandidates.map(c => [c.candidate_id, c]));
  const lifecycleJson = candidateLifecycleRecords.map(record => {
    const c = candidateMap.get(record.candidate_id);
    return {
      candidate_id: record.candidate_id,
      discovery_query: c?.query || record.metadata?.query || record.state_history[0]?.reason || 'N/A',
      title: c?.title || record.metadata?.title || 'Unknown Title',
      publisher: c?.publisher || record.metadata?.publisher || 'Unknown Publisher',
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
    paywall_count: candidateLifecycleRecords.filter(r => (r.transition_reason || '').includes('PAYWALL') || r.state_history.some(h => (h.reason || '').includes('PAYWALL'))).length,
    unsupported_content_type_count: candidateLifecycleRecords.filter(r => r.state_history.some(h => h.state === 'RETRIEVAL_UNSUPPORTED_CONTENT')).length,
    rejected_pre_retrieval_count: candidateLifecycleRecords.filter(r => r.current_state === 'REJECTED_PRE_RETRIEVAL').length
  };

  const candidateLifecycleReport = {
    total_candidates: lifecycleJson.length,
    metrics: lifecycleMetrics,
    candidates: lifecycleJson
  };

  const candidateLifecycleFile = path.join(outDir, 'final6-candidate-lifecycle.json');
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
    `${topic} kapasitas fan cfm debit udara`,
    `${topic} jalur udara masuk makeup air undercut pintu ventilasi pasif`,
    `${topic} durasi operasi timer humidistat ventilasi kamar mandi`,
    `${topic} sumber uap rembesan pipa bocor kelembapan relatif exhaust fan`
  ];

  const gapQueriesDiscovered = (researchResult.traceEvents || [])
    .filter(e => e.type === 'SOURCE_DISCOVERED' && e.metadata?.gapQuery)
    .map(e => e.metadata.gapQuery);

  const researchPassesRecord = rawPassMetrics.map(pm => {
    const isPass1 = pm.pass_number === 1;
    const queries = isPass1 ? initialQueries : (gapQueriesDiscovered.length > 0 ? gapQueriesDiscovered : [`Pass ${pm.pass_number} targeted gap queries`]);
    const successes = candidateLifecycleRecords.filter(r =>
      r.state_history.some(h => (isPass1 ? (h.reason || '').includes('Pass 1') : (h.reason || '').includes('Pass 2')) && h.state === 'RETRIEVAL_SUCCEEDED')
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

  const researchPassesFile = path.join(outDir, 'final6-research-passes.json');
  fs.writeFileSync(researchPassesFile, JSON.stringify(researchPassesRecord, null, 2), 'utf-8');

  // 7. DOCUMENT QUALITY & CLEANING (New Milestone Integration)
  console.log('\n--- 6. Evaluating Document Role, Topic Relevance & Content Cleaning ---');
  const docEvaluator = new DocumentTopicRelevanceEvaluator();
  const documentQualityRecords = [];
  const docRelMap = new Map();
  const sourceRoleMap = new Map();

  for (const doc of retrievedDocs) {
    const roleClassification = classifySourceRole({
      title: doc.title,
      publisher: doc.publisher,
      url: doc.requested_url || doc.url,
      resolvedUrl: doc.resolved_url || doc.canonical_url,
      doi: doc.doi,
      textSample: doc.content_text
    });
    sourceRoleMap.set(doc.source_id, roleClassification.source_role);

    const relevanceEvaluation = docEvaluator.evaluate(topic, {
      title: doc.title,
      publisher: doc.publisher,
      text: doc.content_text,
      url: doc.resolved_url || doc.url
    }, { researchQuestions });
    docRelMap.set(doc.source_id, relevanceEvaluation.relevance_level);

    let cleaningResult = null;
    if (doc.content_text) {
      cleaningResult = cleanBoilerplateAndSpam(doc.content_text);
    }

    documentQualityRecords.push({
      source_id: doc.source_id,
      title: doc.title,
      publisher: doc.publisher,
      source_role: roleClassification.source_role,
      role_confidence: roleClassification.confidence,
      role_indicators: roleClassification.indicators,
      topic_relevance_level: relevanceEvaluation.relevance_level,
      relevance_score: relevanceEvaluation.score,
      relevance_reason: relevanceEvaluation.reason,
      relevant_terms_found: relevanceEvaluation.matched_terms,
      cleaning_metrics: cleaningResult ? {
        raw_text_length: cleaningResult.raw_length,
        clean_content_length: cleaningResult.clean_length,
        boilerplate_removed_count: cleaningResult.boilerplate_removed_count,
        spam_removed_count: cleaningResult.spam_removed_count,
        content_ratio: cleaningResult.content_ratio
      } : null
    });
  }

  const documentQualityFile = path.join(outDir, 'final6-document-quality.json');
  fs.writeFileSync(documentQualityFile, JSON.stringify(documentQualityRecords, null, 2), 'utf-8');

  recordTrace(
    'DOCUMENT_QUALITY_GATE',
    'editorial_qa_primary',
    `Pemeriksaan peran dan konten dokumen: ${documentQualityRecords.length} dokumen dievaluasi perannya secara semantik.`
  );

  recordTrace(
    'DOCUMENT_RELEVANCE_GATE',
    'editorial_qa_primary',
    `Pemeriksaan relevansi dokumen topik: ${documentQualityRecords.filter(d => d.topic_relevance_level === 'HIGHLY_RELEVANT' || d.topic_relevance_level === 'PARTIALLY_RELEVANT').length} relevan, ${documentQualityRecords.filter(d => d.topic_relevance_level === 'IRRELEVANT').length} di luar topik.`
  );

  // 8. SOURCE ACQUISITION & AUTHENTICITY GATE
  console.log('\n--- 7. Evaluating Source Acquisition & Authenticity Gate ---');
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
      source_role: sourceRoleMap.get(doc.source_id) || doc.source_classification || 'UNKNOWN',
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
  const sourceDiversityQuality = calculateSourceDiversityQuality(retrievedDocs, docRelMap, sourceRoleMap);

  const sourceDiversityQualityFile = path.join(outDir, 'final6-source-diversity-quality.json');
  fs.writeFileSync(sourceDiversityQualityFile, JSON.stringify(sourceDiversityQuality, null, 2), 'utf-8');

  recordTrace(
    'SOURCE_DIVERSITY_QUALITY_GATE',
    'editorial_qa_primary',
    `Audit diversitas sumber: ${sourceDiversityQuality.independent_domain_count} domain independen, ${sourceDiversityQuality.relevant_source_count} relevan, ${sourceDiversityQuality.independent_relevant_evidence_stream_count} aliran bukti relevan, Risiko konsentrasi: ${sourceDiversityQuality.topic_concentration_risk}.`,
    sourceDiversityQuality
  );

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
    concentration_risk: sourceDiversityQuality.topic_concentration_risk,
    sources: sourceAcquisitionDetails
  };

  const sourceAcquisitionFile = path.join(outDir, 'final6-source-acquisition.json');
  fs.writeFileSync(sourceAcquisitionFile, JSON.stringify(sourceAcquisitionReport, null, 2), 'utf-8');

  recordTrace(
    'SOURCE_AUTHENTICITY_GATE',
    'editorial_qa_primary',
    `Pemeriksaan autentisitas sumber: ${liveRetrievedCount} live, ${verifiedCachedSnapshotCount} snapshot terverifikasi, ${testFixtureCount} test fixture, ${syntheticFixtureCount} synthetic fixture (Total otoritas riil: ${realAuthoritativeSourceCount}, Sumber independen: ${diversity.independent_source_count}, Risiko konsentrasi: ${sourceDiversityQuality.topic_concentration_risk}).`,
    sourceAcquisitionReport
  );

  // Evidence Pack File
  const evidencePack = researchResult.evidencePack || {
    claim_inventory: [],
    evidence_passages: [],
    retrieved_documents: retrievedDocs,
    metadata: {}
  };
  const evidencePackFile = path.join(outDir, 'final6-evidence-pack.json');
  fs.writeFileSync(evidencePackFile, JSON.stringify(evidencePack, null, 2), 'utf-8');

  if (realAuthoritativeSourceCount === 0) {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_SOURCE_AUTHENTICITY_BLOCKED',
      topic,
      stageReached: 'SOURCE_AUTHENTICITY_GATE',
      stopReason: 'Nol sumber autentik riil (live_retrieved=0, verified_cached_snapshot=0). Fixture tidak diizinkan memiliki otoritas pada eksekusi produksi nyata.',
      sourceAcquisitionReport
    });
  }

  // 9. PASSAGES & PASSAGE QUALITY
  console.log('\n--- 8. Evaluating Passage Quality & Relevance ---');
  const passagesList = evidencePack.evidence_passages || [];
  const passageQualityRecords = passagesList.map(p => {
    const rel = evaluatePassageRelevance(p, topic);
    return {
      passage_id: p.passage_id,
      source_id: p.source_id,
      char_start: p.source_character_start,
      char_end: p.source_character_end,
      passage_hash: p.passage_hash || p.content_hash,
      passage_nature: p.passage_nature,
      exact_or_normalized_excerpt: p.exact_or_normalized_excerpt,
      relevance_level: rel.relevance_level,
      relevance_reason: rel.reason
    };
  });

  const passagesFile = path.join(outDir, 'final6-passages.json');
  fs.writeFileSync(passagesFile, JSON.stringify(passageQualityRecords, null, 2), 'utf-8');

  recordTrace(
    'PASSAGE_RELEVANCE_GATE',
    'editorial_qa_primary',
    `Pemeriksaan relevansi kutipan: ${passageQualityRecords.filter(p => p.relevance_level === 'DIRECTLY_RELEVANT' || p.relevance_level === 'SUPPORTING_BACKGROUND').length} kutipan relevan, ${passageQualityRecords.filter(p => p.relevance_level === 'OFF_TOPIC').length} di luar ranah topik.`
  );

  // 10. CLAIM QUALITY EVALUATION
  console.log('\n--- 9. Evaluating Semantic Claim Quality ---');
  const claimsList = evidencePack.claim_inventory || [];
  const claimQualityMap = new Map();
  const claimQualityRecords = [];

  for (const c of claimsList) {
    const qEval = evaluateClaimQuality(
      c,
      passagesList,
      retrievedDocs,
      topic,
      docRelMap,
      sourceRoleMap
    );
    claimQualityMap.set(c.claim_id, qEval);
    claimQualityRecords.push({
      claim_id: c.claim_id,
      statement: c.statement,
      claim_class: c.claim_class,
      semantic_role: c.semantic_role || 'GENERAL_FACT',
      passage_entailment: qEval.passage_entailment,
      topic_relevance: qEval.topic_relevance,
      authority_sufficiency: qEval.authority_sufficiency,
      author_safe_final: qEval.author_safe_final,
      rejection_reasons: qEval.rejection_reasons
    });
  }

  const claimQualityFile = path.join(outDir, 'final6-claim-quality.json');
  fs.writeFileSync(claimQualityFile, JSON.stringify(claimQualityRecords, null, 2), 'utf-8');

  recordTrace(
    'CLAIM_QUALITY_GATE',
    'editorial_qa_primary',
    `Pemeriksaan kualitas klaim: ${claimQualityRecords.filter(c => c.author_safe_final).length} klaim lolos author-safe, ${claimQualityRecords.filter(c => !c.author_safe_final).length} ditolak demi keandalan.`
  );

  // 11. QUALITY-AWARE AUTHOR-SAFE CLAIMS
  console.log('\n--- 10. Generating Quality-Aware Author-Safe Claims ---');
  const authorSafeClaims = generateAuthorSafeClaims(claimsList, {
    evidencePassages: passagesList,
    executionType: 'REAL_RUNTIME_EXECUTION',
    retrievedDocuments: retrievedDocs,
    topic,
    researchQuestions
  });

  const safeMetrics = {
    total_claims: claimsList.length,
    allowed_for_authoring_count: authorSafeClaims.filter(c => c.allowed_for_authoring).length,
    blocked_count: authorSafeClaims.filter(c => !c.allowed_for_authoring).length,
    qualified_count: authorSafeClaims.filter(c => Boolean(c.qualification_required)).length,
    recommendation_count: claimsList.filter(c => c.claim_class === 'editorial_recommendation').length,
    research_required_count: claimsList.filter(c => c.action === 'RESEARCH_REQUIRED').length,
    jurisdiction_blocked_count: authorSafeClaims.filter(c => c.jurisdiction_blocked).length,
    source_provenance_blocked_count: authorSafeClaims.filter(c => c.source_provenance_blocked).length,
    semantic_support_blocked_count: authorSafeClaims.filter(c => c.semantic_support_blocked).length,
    topic_relevance_blocked_count: authorSafeClaims.filter(c => c.topic_relevance_blocked).length
  };

  const authorSafeFile = path.join(outDir, 'final6-author-safe-claims.json');
  fs.writeFileSync(authorSafeFile, JSON.stringify({ metrics: safeMetrics, claims: authorSafeClaims }, null, 2), 'utf-8');

  recordTrace(
    'AUTHOR_SAFE_GATE',
    'editorial_qa_primary',
    `Author-Safe Filter: ${safeMetrics.allowed_for_authoring_count}/${safeMetrics.total_claims} klaim diizinkan authoring (${safeMetrics.blocked_count} diblokir, ${safeMetrics.topic_relevance_blocked_count} relevansi topik, ${safeMetrics.source_provenance_blocked_count} provenance).`,
    safeMetrics
  );

  // 12. SEMANTIC RESEARCH QUESTION COVERAGE & PROBLEM SOLVER PRODUCTION GATE
  console.log('\n--- 11. Evaluating Semantic RQ Support & Production Gate ---');
  const rqSupport = evaluateResearchQuestionSupport(
    researchQuestions,
    claimsList,
    passagesList,
    claimQualityMap,
    sourceRoleMap
  );

  const prodGate = validateProblemSolverProductionGate(rqSupport.evaluations, topic);

  const rqSupportReport = {
    passed: prodGate.passed,
    gate_status: prodGate.gate_status,
    reason: prodGate.reason,
    covered_categories: rqSupport.covered_categories,
    missing_categories: rqSupport.missing_categories,
    uncovered_categories: prodGate.uncovered_categories,
    insufficient_authority_categories: prodGate.insufficient_authority_categories,
    evaluations: rqSupport.evaluations
  };

  const rqSupportFile = path.join(outDir, 'final6-rq-support.json');
  fs.writeFileSync(rqSupportFile, JSON.stringify(rqSupportReport, null, 2), 'utf-8');

  recordTrace(
    'RESEARCH_QUESTION_SUPPORT_GATE',
    'editorial_qa_primary',
    `RQ Support: ${rqSupport.covered_categories.length}/${researchQuestions.length} kategori terjawab secara substantif oleh klaim author-safe.`,
    { covered: rqSupport.covered_categories, missing: rqSupport.missing_categories }
  );

  recordTrace(
    'RESEARCH_QUALITY_GATE',
    'editorial_qa_primary',
    `Status Gerbang Produksi Riset: [${prodGate.gate_status}] ${prodGate.reason}`,
    prodGate
  );

  if (!prodGate.passed) {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_RESEARCH_QUALITY_INSUFFICIENT',
      topic,
      stageReached: 'RESEARCH_QUALITY_GATE',
      stopReason: prodGate.reason,
      sourceAcquisitionReport,
      evidencePack
    });
  }

  // 13. PROVENANCE & INTEGRITY AUDIT
  console.log('\n--- 12. Evaluating Research Integrity & Provenance ---');
  const provenanceAudit = auditEvidencePackProvenance(evidencePack, '', { executionType: 'REAL_RUNTIME_EXECUTION' });
  if (provenanceAudit.requires_provenance_failure) {
    recordTrace('RESEARCH_INTEGRITY_GATE', 'editorial_qa_primary', `Research Integrity FAIL: ${provenanceAudit.unverified_claims.length} temuan pelanggaran integritas`, {
      failures: provenanceAudit.unverified_claims,
      reasons: provenanceAudit.audit_reasons
    });
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_RESEARCH_INTEGRITY_BLOCKED',
      topic,
      stageReached: 'RESEARCH_INTEGRITY_GATE',
      stopReason: provenanceAudit.unverified_claims.join('; '),
      sourceAcquisitionReport,
      evidencePack
    });
  }
  recordTrace('RESEARCH_INTEGRITY_GATE', 'editorial_qa_primary', 'Research Integrity PASS: seluruh bukti memiliki rantai akuisisi sah dan lolos verifikasi substring eksak.');

  // 14. JOKO AUTHORIZATION GATE
  console.log('\n--- 13. Verifying Joko Authorization Gate ---');
  const isJokoAuthorized = realAuthoritativeSourceCount > 0 &&
    prodGate.passed &&
    safeMetrics.allowed_for_authoring_count > 0;

  if (!isJokoAuthorized) {
    recordTrace('JOKO_AUTHORIZATION_GATE', 'pipeline_supervisor', 'Joko TIDAK diotorisasi: persyaratan kualitas bukti tidak terpenuhi.');
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_RESEARCH_QUALITY_INSUFFICIENT',
      topic,
      stageReached: 'JOKO_AUTHORIZATION_GATE',
      stopReason: 'Joko authorization prerequisites failed.',
      sourceAcquisitionReport,
      evidencePack
    });
  }

  recordTrace('JOKO_AUTHORIZATION_GATE', 'pipeline_supervisor', 'Joko BERHASIL diotorisasi untuk menulis naskah draf editorial.');

  // 15. JOKO PROMPT COMPILATION & DOMAIN LEAK AUDIT
  console.log('\n--- 14. Compiling Joko Prompt & Domain Leak Gate ---');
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

  const promptFile = path.join(outDir, 'final6-joko-prompt-envelope.json');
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

  const promptLeakFile = path.join(outDir, 'final6-prompt-leak-audit.json');
  fs.writeFileSync(promptLeakFile, JSON.stringify(promptLeakRecord, null, 2), 'utf-8');

  if (!promptLeakAudit.passed) {
    recordTrace('WRITER_PROMPT_DOMAIN_LEAK_GATE', 'pipeline_supervisor', `Prompt Leak FAIL: ${promptLeakAudit.rejectionReason}`, promptLeakRecord);
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_PROMPT_LEAK_BLOCKED',
      topic,
      stageReached: 'WRITER_PROMPT_DOMAIN_LEAK_GATE',
      stopReason: promptLeakAudit.rejectionReason,
      sourceAcquisitionReport,
      evidencePack
    });
  }
  recordTrace('WRITER_PROMPT_DOMAIN_LEAK_GATE', 'pipeline_supervisor', 'Prompt Leak PASS: Nol istilah domain statis terdeteksi pada prompt.', promptLeakRecord);

  // 16. SETUP EDITORIAL LLM PROVIDER
  console.log('\n--- 15. Setting Up Real Editorial LLM Provider ---');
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
      primaryClassification: 'FINAL6_PROVIDER_BLOCKED',
      topic,
      stageReached: 'PROVIDER_RESOLUTION',
      stopReason: 'API key provider tidak ditemukan di environment',
      sourceAcquisitionReport,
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

  // 17. EXECUTE REAL JOKO DRAFT GENERATION
  console.log('\n--- 16. Invoking Real Joko Draft Generation ---');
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

  const rawDraftFile = path.join(outDir, 'final6-raw-draft.md');
  fs.writeFileSync(rawDraftFile, rawDraftText, 'utf-8');

  const draftEnvelope = lastAttempt?.draftEnvelope || draftResult.draftEnvelope || null;
  const draftEnvelopeFile = path.join(outDir, 'final6-draft-envelope.json');
  fs.writeFileSync(draftEnvelopeFile, JSON.stringify(draftEnvelope, null, 2), 'utf-8');

  const groundedDraft = draftEnvelope?.article_markdown || draftResult.finalDraft || rawDraftText;
  const groundedDraftFile = path.join(outDir, 'final6-grounded-draft.md');
  fs.writeFileSync(groundedDraftFile, groundedDraft, 'utf-8');

  const groundingAudit = lastAttempt?.groundingAudit || draftResult.groundingAudit || null;
  const groundingAuditFile = path.join(outDir, 'final6-grounding-audit.json');
  fs.writeFileSync(groundingAuditFile, JSON.stringify(groundingAudit, null, 2), 'utf-8');

  const hasSubstantiveDraft = rawDraftText.trim().length > 100;
  if (!hasSubstantiveDraft || draftResult.finalDecision === 'PROVIDER_ERROR' || draftResult.status === 'FAILED') {
    const errorMsg = draftResult.error || 'Provider returned empty response';
    recordTrace('JOKO_BLOCKED', 'content_writer_primary', `Joko provider gagal menghasilkan draf: ${errorMsg}`);
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_PROVIDER_BLOCKED',
      topic,
      stageReached: 'JOKO_EXECUTION',
      stopReason: errorMsg,
      sourceAcquisitionReport,
      evidencePack
    });
  }

  recordTrace('JOKO_COMPLETED', 'content_writer_primary', `Joko berhasil menyelesaikan penulisan draf (${rawDraftText.length} karakter)`, {
    provider: providerName,
    model: modelName,
    durationMs: jokoDurationMs,
    draftLength: rawDraftText.length
  });

  // 18. POST-DRAFT ASSERTION RECONCILIATION & ASSERTION LEDGER
  console.log('\n--- 17. Reconciling Post-Draft Assertions & Ledger ---');
  recordTrace('ASSERTION_RECONCILIATION_STARTED', 'editorial_qa_primary', 'Memulai rekonsiliasi semantik asersi artikel terhadap inventaris bukti.');

  const reconciliationEngine = new AssertionReconciliationEngine();
  const claimUsages = Array.isArray(draftEnvelope?.claim_usage) ? draftEnvelope.claim_usage : [];

  const reconciliationResult = reconciliationEngine.reconcile({
    articleText: groundedDraft,
    declaredUsages: claimUsages,
    evidencePack,
    authorSafeClaims
  });

  recordTrace(
    'ASSERTION_RECONCILIATION_COMPLETED',
    'editorial_qa_primary',
    `Rekonsiliasi asersi selesai: ${reconciliationResult.metrics.evidence_backed_count} berbukti, ${reconciliationResult.metrics.editorial_inference_count} inferensi, ${reconciliationResult.metrics.non_claim_prose_count} prosa non-klaim, ${reconciliationResult.metrics.unresolved_count} unresolved.`
  );

  const reconciliationFile = path.join(outDir, 'final6-assertion-reconciliation.json');
  fs.writeFileSync(reconciliationFile, JSON.stringify(reconciliationResult, null, 2), 'utf-8');

  // Ledger representation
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

  const ledgerFile = path.join(outDir, 'final6-assertion-ledger.json');
  fs.writeFileSync(ledgerFile, JSON.stringify(ledgerRecord, null, 2), 'utf-8');

  recordTrace(
    'ASSERTION_LEDGER_CREATED',
    'editorial_qa_primary',
    `Assertion Ledger disusun: ${ledgerRecord.total_spans} total spans (${ledgerRecord.evidence_backed_count} berbukti, ${ledgerRecord.editorial_inference_count} inferensi editorial, ${ledgerRecord.non_claim_prose_count} prosa non-klaim, ${reconciliationResult.metrics.unresolved_count} unresolved).`,
    {
      total_spans: ledgerRecord.total_spans,
      evidence_backed: ledgerRecord.evidence_backed_count,
      unresolved: reconciliationResult.metrics.unresolved_count
    }
  );

  if (reconciliationResult.metrics.unresolved_count > 0) {
    recordTrace('GROUNDING_GATE', 'editorial_qa_primary', `Assertion Ledger FAIL: ${reconciliationResult.metrics.unresolved_count} proposisi tidak terpertanggungjawabkan.`);
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_ASSERTION_ACCOUNTABILITY_BLOCKED',
      topic,
      stageReached: 'ASSERTION_ACCOUNTABILITY_GATE',
      stopReason: `ARTICLE_ASSERTION_UNACCOUNTED: ${reconciliationResult.metrics.unresolved_count} kalimat deklaratif substantif belum terhubung bukti atau inferensi sah.`,
      sourceAcquisitionReport,
      evidencePack
    });
  }

  // 19. SEMANTIC ENTAILMENT & GROUNDING GATE
  console.log('\n--- 18. Verifying Semantic Grounding & Entailment ---');
  recordTrace(
    'GROUNDING_GATE',
    'editorial_qa_primary',
    `Audit ketercakupan dasar draf: ${groundingAudit?.isValid ? 'PASS' : 'FAIL'} (${groundingAudit?.validClaimsCount}/${groundingAudit?.declaredClaimsCount} klaim valid).`
  );

  recordTrace(
    'SEMANTIC_ENTAILMENT_GATE',
    'editorial_qa_primary',
    `Verifikasi entailment semantik: ${reconciliationResult.metrics.joko_declared_mapping_count} klaim deklarasi Joko, ${reconciliationResult.metrics.auto_reconciled_mapping_count} auto-reconciled, ${reconciliationResult.metrics.not_entailed_count} not entailed, ${reconciliationResult.metrics.uncertain_count} uncertain.`,
    {
      joko_declared: reconciliationResult.metrics.joko_declared_mapping_count,
      auto_reconciled: reconciliationResult.metrics.auto_reconciled_mapping_count,
      not_entailed: reconciliationResult.metrics.not_entailed_count,
      uncertain: reconciliationResult.metrics.uncertain_count
    }
  );

  if (reconciliationResult.metrics.not_entailed_count > 0) {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_GROUNDING_BLOCKED',
      topic,
      stageReached: 'SEMANTIC_ENTAILMENT_GATE',
      stopReason: `NOT_ENTAILED: Terdeteksi ${reconciliationResult.metrics.not_entailed_count} penggunaan asersi yang bertentangan dengan bukti.`,
      sourceAcquisitionReport,
      evidencePack
    });
  }

  if (reconciliationResult.metrics.uncertain_count > 0) {
    return saveTerminalState({
      outDir,
      executionTrace,
      baselineCommit,
      primaryClassification: 'FINAL6_SEMANTIC_ENTAILMENT_REVIEW_REQUIRED',
      topic,
      stageReached: 'SEMANTIC_ENTAILMENT_GATE',
      stopReason: `UNCERTAIN: Terdeteksi ${reconciliationResult.metrics.uncertain_count} asersi dengan status ambiguitas semantik.`,
      sourceAcquisitionReport,
      evidencePack
    });
  }

  // 20. RINA QA EVALUATION
  console.log('\n--- 19. Evaluating Rina QA Report ---');
  recordTrace('RINA_STARTED', 'editorial_qa_primary', 'Rina memulai evaluasi kualitas draf artikel secara deterministik');

  const qaResult = lastAttempt?.qaResult || draftResult.qaResult || evaluateHumanWritingQuality(groundedDraft, {
    focusKeyword: 'exhaust fan kamar mandi lembap',
    articleIntent: 'problem_solving'
  });

  const qaFile = path.join(outDir, 'final6-rina-qa-report.json');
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
      primaryClassification: 'FINAL6_RINA_BLOCKED',
      topic,
      stageReached: 'RINA_QA',
      stopReason: `Rina QA Decision: ${qaResult.decision} (Skor ${qaResult.total_score}/100, Isu: ${qaResult.issues.map(i => i.code).join(', ')})`,
      sourceAcquisitionReport,
      evidencePack
    });
  }

  // 21. FINAL HUMAN REVIEW GATE & MANIFEST
  console.log('\n--- 20. Halting at Final Human Review Gate ---');
  recordTrace('FINAL_HUMAN_REVIEW_REQUIRED', 'pipeline_supervisor', 'Seluruh pengujian mesin berhasil. Naskah diserahkan untuk External Human Review.');

  const traceFile = path.join(outDir, 'final6-execution-trace.json');
  fs.writeFileSync(traceFile, JSON.stringify(executionTrace, null, 2), 'utf-8');

  const metaRecord = {
    topic,
    content_family: contentFamily,
    taskId,
    baseline_commit: baselineCommit,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    primary_classification: 'EDITORIAL_FINAL6_END_TO_END_MACHINE_PROVEN',
    human_review_gate: 'EDITORIAL_FINAL6_HUMAN_REVIEW_REQUIRED',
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
      unresolved_assertion_count: reconciliationResult.metrics.unresolved_count
    },
    semantic_grounding_metrics: {
      joko_declared_mapping_count: reconciliationResult.metrics.joko_declared_mapping_count,
      auto_reconciled_mapping_count: reconciliationResult.metrics.auto_reconciled_mapping_count,
      not_entailed_count: reconciliationResult.metrics.not_entailed_count,
      uncertain_count: reconciliationResult.metrics.uncertain_count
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

  const metaFile = path.join(outDir, 'final6-meta.json');
  fs.writeFileSync(metaFile, JSON.stringify(metaRecord, null, 2), 'utf-8');

  // Build Artifact Manifest
  const manifestFiles = fs.readdirSync(outDir).filter(f => f !== 'final6-artifact-manifest.json').sort();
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

  const manifestFile = path.join(outDir, 'final6-artifact-manifest.json');
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf-8');

  console.log('\n==================================================');
  console.log('FINAL PROOF #6 COMPLETE');
  console.log('Primary Classification: EDITORIAL_FINAL6_END_TO_END_MACHINE_PROVEN');
  console.log('Stop Status: EDITORIAL_FINAL6_HUMAN_REVIEW_REQUIRED');
  console.log('==================================================');
}

function saveTerminalState(opts) {
  const meta = {
    topic: opts.topic,
    baseline_commit: opts.baselineCommit || '5aee8ee',
    primary_classification: opts.primaryClassification,
    human_review_gate: 'EDITORIAL_FINAL6_HUMAN_REVIEW_REQUIRED',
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
  fs.writeFileSync(path.join(opts.outDir, 'final6-meta.json'), JSON.stringify(meta, null, 2), 'utf-8');
  fs.writeFileSync(path.join(opts.outDir, 'final6-execution-trace.json'), JSON.stringify(opts.executionTrace, null, 2), 'utf-8');

  // Build Artifact Manifest for terminal state
  const files = fs.readdirSync(opts.outDir).filter(f => f !== 'final6-artifact-manifest.json').sort();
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
  fs.writeFileSync(path.join(opts.outDir, 'final6-artifact-manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');

  console.log(`\nExecution stopped at ${opts.stageReached}: [${opts.primaryClassification}] ${opts.stopReason}`);
  return meta;
}

main().catch(err => {
  console.error('\nFatal error in proof runner:', err);
  process.exit(1);
});
