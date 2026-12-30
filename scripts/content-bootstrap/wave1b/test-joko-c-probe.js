import dns from 'node:dns';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import fs from 'node:fs';
import path from 'node:path';

import { generateDynamicVisitorPain } from '../../src/lib/article/visitor-pain.ts';
import { executeGeneralizedResearchJob } from '../../src/lib/editorial/irwan-research-runtime.ts';
import { executeEditorialDraftJob } from '../../src/lib/editorial/editorial-runtime.ts';
import { EditorialLlmProvider } from '../../src/lib/editorial/editorial-llm-provider.ts';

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

async function testJokoC() {
  const topic = 'Memilih Sistem Shading Luar untuk Rumah Tropis: Overhang, Louver, Awning, atau Secondary Facade?';
  const family = 'system_decision';

  console.log('--- STAGE 1 & 2: Visitor Pain & Research ---');
  const vp = generateDynamicVisitorPain(topic, family);
  const primaryContext = vp.candidate_contexts?.[0] || {
    context_id: 'homeowner_system_decision',
    label: 'Pemilihan Shading Luar Tropis',
    pain_dimension: 'DECISION_UNCERTAINTY'
  };

  const researchRes = await executeGeneralizedResearchJob({
    taskId: 'probe_art_c_joko',
    topic,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    editorialRequirements: [family],
    searchQueries: [
      'external solar shading tropical building envelope heat gain',
      'Solar shading',
      'Brise soleil'
    ]
  }, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });

  const evidencePack = researchRes.evidencePack;
  console.log('Real authentic sources:', researchRes.retrievedDocuments?.length);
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
    openingAngle: 'DECISION_TRADE_OFF',
    preferredSignature: 'PHENOMENON > COMPONENT_FORK > VERIFIED_ACTION',
    recentOpeningPatternsToAvoid: [
      'Banyak pemilik rumah mengira...',
      'Di era modern saat ini...',
      'Memilih material bukanlah hal yang mudah...'
    ]
  };

  console.log('--- STAGE 3: Joko LLM Invocation ---');
  const draftResult = await executeEditorialDraftJob({
    taskId: 'probe_art_c_joko',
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
}

testJokoC().catch(console.error);
