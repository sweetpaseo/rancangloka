import dns from 'node:dns';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import fs from 'node:fs';
import path from 'node:path';

import { generateDynamicVisitorPain } from '../../src/lib/article/visitor-pain.ts';
import { generateEditorialResearchQuestions } from '../../src/lib/editorial/research-questions.ts';
import { executeGeneralizedResearchJob } from '../../src/lib/editorial/irwan-research-runtime.ts';
import {
  auditEvidencePackProvenance,
  generateAuthorSafeClaims,
  evaluateHumanWritingQuality
} from '../../src/lib/article/human-quality.ts';
import { executeEditorialDraftJob } from '../../src/lib/editorial/editorial-runtime.ts';
import { EditorialLlmProvider } from '../../src/lib/editorial/editorial-llm-provider.ts';
import { buildArticleAssertionLedger } from '../../src/lib/editorial/claim-grounding.ts';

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

async function testJoko() {
  const topic = 'Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?';
  const family = 'problem_solver';

  console.log('--- STAGE 1 & 2: Visitor Pain & Research ---');
  const vp = generateDynamicVisitorPain(topic, family);
  const primaryContext = vp.candidate_contexts?.[0] || {
    context_id: 'homeowner_diagnostic',
    label: 'Diagnosis Embun Kaca Jendela',
    pain_dimension: 'DIAGNOSTIC_UNCERTAINTY'
  };

  const researchRes = await executeGeneralizedResearchJob({
    taskId: 'probe_art_a_joko',
    topic,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    editorialRequirements: [family],
    searchQueries: [
      'window condensation dew point indoor humidity',
      'Insulated glazing',
      'Dew point'
    ]
  }, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });

  const evidencePack = researchRes.evidencePack;
  const realAuth = researchRes.retrievedDocuments?.filter(d => 
    !d.is_blocked && (d.source_origin === 'LIVE_RETRIEVAL' || d.source_origin === 'VERIFIED_CACHED_SNAPSHOT')
  ).length || 0;

  console.log('Real authentic sources:', realAuth);
  console.log('Claims:', evidencePack.claim_inventory?.length);

  const { apiKey, providerName, modelName } = resolveApiKey();
  console.log('Provider:', providerName, 'Model:', modelName);

  const provider = new EditorialLlmProvider({
    provider: providerName,
    apiKey,
    model: modelName,
    timeoutMs: 180000,
    maxTokens: 8000,
    temperature: 0.2
  });

  const jokoVisitorContext = {
    primaryContextId: primaryContext.context_id,
    primaryContextLabel: primaryContext.label,
    primaryPainDimension: primaryContext.pain_dimension,
    secondaryContextIds: [],
    secondaryPainDimensions: [],
    openingAngle: 'DIAGNOSTIC_PUZZLE',
    preferredSignature: 'PHENOMENON > COMPONENT_FORK > VERIFIED_ACTION',
    recentOpeningPatternsToAvoid: [
      'Banyak pemilik rumah mengira...',
      'Di era modern saat ini...',
      'Memilih material bukanlah hal yang mudah...'
    ]
  };

  console.log('--- STAGE 3: Joko LLM Invocation ---');
  const draftResult = await executeEditorialDraftJob({
    taskId: 'probe_art_a_joko',
    topic,
    requestedTitle: topic,
    evidencePack,
    visitorContext: jokoVisitorContext,
    operatorAuth: {
      authorizedBy: 'Chief Editor Reviewer',
      timestamp: new Date().toISOString()
    }
  }, { providerInstance: provider });

  console.log('Draft Result Status:', draftResult.status);
  console.log('Final Decision:', draftResult.finalDecision);
  console.log('Draft error:', draftResult.error);
  for (const ev of draftResult.traceEvents || []) {
    console.log(`- [${ev.type}] ${ev.summary}`);
    if (ev.metadata) console.log('  Meta:', JSON.stringify(ev.metadata));
  }
  console.log('Draft text length:', draftResult.finalDraft?.length);

  const rawDraft = draftResult.finalDraft || '';

  console.log('--- STAGE 4: Assertion Accountability ---');
  const ledger = buildArticleAssertionLedger(rawDraft, {
    evidencePack,
    claimUsage: draftResult.draftEnvelope?.claim_usage || []
  });
  console.log('Total assertions:', ledger.total_assertions);
  console.log('Accounted:', ledger.accounted_assertions);
  console.log('Unaccounted:', ledger.unaccounted_assertions);
  console.log('Reconciliation ratio:', ledger.reconciliation_ratio);

  console.log('--- STAGE 5: Rina QA ---');
  const rina = evaluateHumanWritingQuality(rawDraft, {
    evidencePack
  });
  console.log('Rina decision:', rina.decision);
  console.log('Rina score:', rina.voice_score);
  console.log('Passed checks:', rina.passed_checks);
  console.log('Failed checks:', rina.failed_checks);
}

testJoko().catch(console.error);
