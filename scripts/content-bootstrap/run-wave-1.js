import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';

// Ensure standard reliable DNS resolvers for cross-border APIs (CrossRef, Wikipedia)
dns.setServers(['1.1.1.1', '8.8.8.8']);

import { generateDynamicVisitorPain } from '../../src/lib/article/visitor-pain.ts';
import { generateEditorialResearchQuestions } from '../../src/lib/editorial/research-questions.ts';
import { executeGeneralizedResearchJob } from '../../src/lib/editorial/irwan-research-runtime.ts';
import {
  auditEvidencePackProvenance,
  generateAuthorSafeClaims,
  evaluateHumanWritingQuality
} from '../../src/lib/article/human-quality.ts';
import { calculateSourceDiversity } from '../../src/lib/editorial/source-discovery.ts';
import { executeEditorialDraftJob } from '../../src/lib/editorial/editorial-runtime.ts';
import { EditorialLlmProvider } from '../../src/lib/editorial/editorial-llm-provider.ts';
import { buildArticleAssertionLedger, DeterministicSemanticVerifier } from '../../src/lib/editorial/claim-grounding.ts';
import { AssertionReconciliationEngine } from '../../src/lib/editorial/assertion-reconciliation.ts';

const WAVE_1_CANDIDATES = [
  {
    topicId: 'TOPIC_D_TILE_POPPING',
    title: 'Keramik Lantai Terangkat atau Popping: Analisis Pemuaian, Kualitas Perekat, dan Peran Movement Joint',
    family: 'problem_solver',
    category: 'Material & Konstruksi',
    focusKeyword: 'keramik lantai terangkat popping'
  },
  {
    topicId: 'TOPIC_H_LAMINATED_VS_TEMPERED',
    title: 'Kaca Laminated vs Tempered untuk Hunian: Perbandingan Karakteristik Keamanan, Kekuatan Benturan, dan Isolasi Suara',
    family: 'comparison',
    category: 'Material & Konstruksi',
    focusKeyword: 'kaca laminated vs tempered hunian'
  },
  {
    topicId: 'TOPIC_O_SHADING_SYSTEMS',
    title: 'Memilih Sistem Shading Luar untuk Mengurangi Panas Rumah Tropis: Overhang, Louver, Awning, atau Secondary Skin',
    family: 'system_decision',
    category: 'Arsitektur & Desain',
    focusKeyword: 'sistem shading luar rumah tropis'
  }
];

function resolveApiKey() {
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

  return { apiKey, providerName, modelName };
}

async function runCandidate(candidate, index) {
  const artNum = index + 1;
  const outDir = path.resolve(`./scripts/content-bootstrap/wave1/art${artNum}`);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  console.log(`\n======================================================================`);
  console.log(`RUNNING ARTICLE ${artNum}: "${candidate.title}"`);
  console.log(`Family: ${candidate.family} | Topic ID: ${candidate.topicId}`);
  console.log(`======================================================================\n`);

  const report = {
    articleNumber: artNum,
    topicId: candidate.topicId,
    topic: candidate.title,
    family: candidate.family,
    status: 'IN_PROGRESS',
    research: null,
    evidenceQuality: null,
    joko: null,
    assertionAccountability: null,
    rina: null,
    humanReviewPackage: null,
    publicationReadiness: null,
    blockReason: null
  };

  // Stage 1: Visitor Pain
  console.log(`[Stage 1] Generating Visitor Pain...`);
  const visitorPain = generateDynamicVisitorPain(candidate.title, candidate.family);
  fs.writeFileSync(path.join(outDir, 'visitor-pain.json'), JSON.stringify(visitorPain, null, 2), 'utf-8');

  // Stage 2: Research Questions
  console.log(`[Stage 2] Generating Research Questions...`);
  const researchQuestions = generateEditorialResearchQuestions(candidate.title, candidate.family);
  fs.writeFileSync(path.join(outDir, 'research-questions.json'), JSON.stringify(researchQuestions, null, 2), 'utf-8');

  // Stage 3: Irwan Research
  console.log(`[Stage 3] Executing Irwan Research Job...`);
  const researchInput = {
    taskId: `bootstrap_wave1_art${artNum}`,
    topic: candidate.title,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    editorialRequirements: [candidate.family]
  };

  let researchResult;
  try {
    researchResult = await executeGeneralizedResearchJob(researchInput, {
      executionType: 'REAL_RUNTIME_EXECUTION'
    });
  } catch (err) {
    console.error(`Research runtime error:`, err);
    report.status = 'RESEARCH_BLOCKED';
    report.blockReason = `Irwan research runtime error: ${err.message}`;
    return report;
  }

  const evidencePack = researchResult.evidencePack || {
    claim_inventory: [],
    evidence_passages: [],
    retrieved_documents: researchResult.retrievedDocuments || [],
    sources: []
  };

  const retrievedDocs = researchResult.retrievedDocuments || [];
  const discoveredCandidates = researchResult.discoveredSources || [];
  const lifecycleMetrics = researchResult.lifecycleMetrics || {
    discovered_candidates_count: discoveredCandidates.length,
    selected_for_retrieval_count: 0,
    retrieval_attempt_count: 0,
    retrieval_success_count: 0,
    retrieval_failure_count: 0,
    authentic_source_count: 0
  };

  const liveRetrievedCount = retrievedDocs.filter(d => d.source_origin === 'LIVE_RETRIEVAL' && d.retrieval_status === 'SOURCE_RETRIEVED_AND_VERIFIED').length;
  const verifiedCachedSnapshotCount = retrievedDocs.filter(d => d.source_origin === 'VERIFIED_CACHED_SNAPSHOT').length;
  const realAuthoritativeSourceCount = liveRetrievedCount + verifiedCachedSnapshotCount;

  report.research = {
    totalDiscovered: discoveredCandidates.length,
    selectedForRetrieval: lifecycleMetrics.selected_for_retrieval_count || 0,
    retrievalSuccess: lifecycleMetrics.retrieval_success_count || 0,
    authenticSources: realAuthoritativeSourceCount,
    totalPassages: evidencePack.evidence_passages?.length || 0,
    totalClaims: evidencePack.claim_inventory?.length || 0,
    retrievedDocs: retrievedDocs.map(d => ({
      title: d.title,
      publisher: d.publisher,
      url: d.url,
      source_origin: d.source_origin,
      status: d.retrieval_status
    }))
  };

  fs.writeFileSync(path.join(outDir, 'evidence-pack.json'), JSON.stringify(evidencePack, null, 2), 'utf-8');

  // Stage 4: Authenticity Gate
  console.log(`[Stage 4] Authenticity & Provenance Audit (Authentic: ${realAuthoritativeSourceCount})...`);
  const provenanceAudit = auditEvidencePackProvenance(evidencePack);
  if (!provenanceAudit.valid || realAuthoritativeSourceCount === 0) {
    console.log(`❌ Authenticity Gate Failed: ${realAuthoritativeSourceCount} authentic sources.`);
    report.status = 'RESEARCH_BLOCKED';
    report.blockReason = realAuthoritativeSourceCount === 0
      ? 'Nol sumber autentik riil ditemukan dari provider terbuka (CrossRef / Wikipedia / OA).'
      : `Pelanggaran rantai provenansi: ${provenanceAudit.unverified_claims?.join('; ') || 'Invalid provenance chain'}`;
    return report;
  }

  // Stage 5: Evidence Quality Gate & Author-Safe Claims
  console.log(`[Stage 5] Evaluating Author-Safe Claims...`);
  const authorSafeClaims = generateAuthorSafeClaims(evidencePack.claim_inventory || [], {
    evidencePassages: evidencePack.evidence_passages || [],
    executionType: 'REAL_RUNTIME_EXECUTION',
    retrievedDocuments: retrievedDocs
  });

  const safeCount = authorSafeClaims.filter(c => c.allowed_for_authoring).length;
  report.evidenceQuality = {
    totalClaims: evidencePack.claim_inventory?.length || 0,
    allowedForAuthoring: safeCount,
    blockedClaims: (authorSafeClaims.length || 0) - safeCount,
    safeClaims: authorSafeClaims.filter(c => c.allowed_for_authoring).map(c => ({
      id: c.claim_id,
      text: c.claim_text,
      role: c.claim_role
    }))
  };

  fs.writeFileSync(path.join(outDir, 'author-safe-claims.json'), JSON.stringify(authorSafeClaims, null, 2), 'utf-8');

  if (safeCount === 0) {
    console.log(`❌ Evidence Quality Gate Failed: 0 claims allowed for authoring.`);
    report.status = 'RESEARCH_BLOCKED';
    report.blockReason = `Nol klaim yang diizinkan untuk authoring setelah filter author-safe.`;
    return report;
  }

  // Stage 6: Joko Invocation
  console.log(`[Stage 6] Setting up Editorial LLM Provider & Invoking Joko...`);
  const { apiKey, providerName, modelName } = resolveApiKey();
  if (!apiKey) {
    console.log(`❌ Provider API Key not found.`);
    report.status = 'BLOCKED_BY_PROVIDER_CONFIG';
    report.blockReason = `API key provider tidak ditemukan di environment.`;
    return report;
  }

  const provider = new EditorialLlmProvider({
    provider: providerName,
    apiKey,
    model: modelName,
    timeoutMs: 120000,
    maxTokens: 8000,
    temperature: 0.2
  });

  const jokoVisitorContext = {
    primaryContextId: visitorPain.primary_context?.context_id || 'homeowner_diagnostic',
    primaryContextLabel: visitorPain.primary_context?.label || 'Diagnosis Masalah Rumah',
    primaryPainDimension: visitorPain.primary_context?.pain_dimension || 'durability_failure',
    secondaryContextIds: visitorPain.secondary_contexts?.map(c => c.context_id) || [],
    secondaryPainDimensions: visitorPain.secondary_contexts?.map(c => c.pain_dimension) || [],
    openingAngle: visitorPain.opening_angle,
    preferredSignature: visitorPain.narrative_signature,
    recentOpeningPatternsToAvoid: [
      'Banyak pemilik rumah mengira...',
      'Di era modern saat ini...',
      'Memilih material bukanlah hal yang mudah...'
    ]
  };

  let draftResult;
  try {
    draftResult = await executeEditorialDraftJob({
      taskId: `bootstrap_wave1_art${artNum}`,
      topic: candidate.title,
      requestedTitle: candidate.title,
      evidencePack,
      visitorContext: jokoVisitorContext,
      operatorAuth: {
        authorizedBy: 'Chief Editor Reviewer',
        timestamp: new Date().toISOString()
      }
    }, { providerInstance: provider });
  } catch (err) {
    console.error(`Joko execution error:`, err);
    report.status = 'DRAFT_GENERATION_FAILED';
    report.blockReason = `Joko LLM execution failed: ${err.message}`;
    return report;
  }

  const rawDraft = draftResult.finalDraft || draftResult.attempts?.[0]?.draftText || '';
  fs.writeFileSync(path.join(outDir, 'raw-draft.md'), rawDraft, 'utf-8');

  report.joko = {
    invoked: true,
    provider: providerName,
    model: modelName,
    status: draftResult.status,
    finalDecision: draftResult.finalDecision,
    attempts: draftResult.attempts?.length || 1,
    characterCount: rawDraft.length,
    wordCount: rawDraft.split(/\s+/).filter(Boolean).length
  };

  // Stage 7: Assertion Accountability & Semantic Grounding
  console.log(`[Stage 7] Building Assertion Ledger & Grounding...`);
  const assertionLedger = buildArticleAssertionLedger(rawDraft, {
    evidencePack,
    claimUsage: draftResult.draftEnvelope?.claim_usage || []
  });

  fs.writeFileSync(path.join(outDir, 'assertion-ledger.json'), JSON.stringify(assertionLedger, null, 2), 'utf-8');

  report.assertionAccountability = {
    totalAssertions: assertionLedger.total_assertions,
    accountedAssertions: assertionLedger.accounted_assertions,
    unaccountedAssertions: assertionLedger.unaccounted_assertions,
    reconciliationRatio: assertionLedger.reconciliation_ratio,
    pass: assertionLedger.unaccounted_assertions === 0
  };

  // Stage 8: Rina QA
  console.log(`[Stage 8] Running Rina Writing Quality Evaluation...`);
  const rinaResult = evaluateHumanWritingQuality(rawDraft, {
    evidencePack,
    intentProfile: draftResult.intentProfile
  });

  fs.writeFileSync(path.join(outDir, 'rina-qa.json'), JSON.stringify(rinaResult, null, 2), 'utf-8');

  report.rina = {
    decision: rinaResult.decision,
    humanVoiceScore: rinaResult.voice_score,
    passedChecks: rinaResult.passed_checks,
    failedChecks: rinaResult.failed_checks,
    slopDetected: rinaResult.slop_detected
  };

  // Stage 9: Human Review Package Assembly
  console.log(`[Stage 9] Assembling Human Review Package...`);
  const slug = candidate.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  const cleanDescription = rawDraft
    .slice(0, 300)
    .replace(/^#+\s+[^\n]+\n/g, '')
    .replace(/[#*_\n]/g, ' ')
    .trim()
    .slice(0, 160);

  const humanReviewPkg = {
    title: candidate.title,
    slug,
    category: candidate.category,
    focusKeyword: candidate.focusKeyword,
    metaTitle: `${candidate.title} | RancangLoka`,
    metaDescription: cleanDescription,
    readingTimeMinutes: Math.max(3, Math.ceil(rawDraft.split(/\s+/).length / 200)),
    recommendedInternalLinks: [
      { anchor: 'ventilasi silang', targetSlug: 'rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman' },
      { anchor: 'kusen aluminium vs upvc', targetSlug: 'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia' }
    ],
    markdownPath: path.join(outDir, 'raw-draft.md')
  };

  fs.writeFileSync(path.join(outDir, 'human-review-package.json'), JSON.stringify(humanReviewPkg, null, 2), 'utf-8');
  report.humanReviewPackage = humanReviewPkg;

  report.publicationReadiness = {
    status: 'READY_FOR_HUMAN_REVIEW',
    publicationStatus: 'DRAFT',
    requiresApproval: true
  };

  report.status = 'SUCCESS';
  return report;
}

async function main() {
  const waveReport = {
    startedAt: new Date().toISOString(),
    completedAt: null,
    totalAttempted: WAVE_1_CANDIDATES.length,
    articles: []
  };

  for (let i = 0; i < WAVE_1_CANDIDATES.length; i++) {
    const candidate = WAVE_1_CANDIDATES[i];
    const res = await runCandidate(candidate, i);
    waveReport.articles.push(res);
  }

  waveReport.completedAt = new Date().toISOString();
  fs.writeFileSync(
    path.resolve('./scripts/content-bootstrap/wave1/wave1-summary.json'),
    JSON.stringify(waveReport, null, 2),
    'utf-8'
  );

  console.log('\n=== WAVE 1 RUN COMPLETE ===');
  console.log(JSON.stringify(waveReport, null, 2));
}

main().catch(err => {
  console.error('Fatal error during Wave 1 run:', err);
  process.exit(1);
});
