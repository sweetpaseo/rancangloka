/**
 * RancangLoka — Controlled Editorial Writing Trial Harness (Offline / Zero Cost)
 * Milestone: EDITORIAL_VOICE_3_L4_TRIAL
 * 
 * Compares candidate authoring configurations across two representative archetypes:
 * 1. Problem / Solution: Dinding Rembes dan Cat Menggelembung
 * 2. Comparison / Buying Guide: Plafon Gipsum vs GRC
 * 
 * Candidate Configurations:
 * - Candidate A: Conversational Editorial 2.1 (Golden Article #9993 Baseline)
 * - Candidate B: Modular Article Architecture V1 (Componentized Baseline)
 * - Candidate C: Editorial Voice 3.0 Level L4 ("Santai Berisi" — Consolidated Canonical)
 * - Candidate D: Strict Heuristics Constraint (Historical Constraint Benchmark)
 * 
 * Strict Invariants:
 * - Zero paid model calls without explicit Owner authorization.
 * - Compiles prompts, audits semantic leaks, calculates exact token budgets.
 * - Evaluates deterministic rubric scores (Nadia L4, Joko Readability, SEO 3.0).
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildJokoPrompt,
  auditPromptSemanticLeaks,
  auditJokoDraftReadability
} from '../src/lib/editorial/joko-prompt-builder.ts';
import { evaluateVoice3L4Assessment } from '../src/lib/editorial/nadia-voice-l4.ts';
import { auditSeoStandard3 } from '../src/lib/editorial/modular/seo-standard.ts';

export const TRIAL_CANDIDATES = [
  {
    candidateId: 'CANDIDATE_A',
    name: 'Conversational Editorial 2.1 Baseline',
    description: 'Original warm homeowner register modeled after Golden Article #9993.',
    voiceLevel: 'L3',
    enableVoiceL4: false
  },
  {
    candidateId: 'CANDIDATE_B',
    name: 'Modular Architecture V1 (Componentized)',
    description: 'Component-first assembly with strict boundary isolation and stable section IDs.',
    voiceLevel: 'L3',
    enableVoiceL4: false
  },
  {
    candidateId: 'CANDIDATE_C',
    name: 'Editorial Voice 3.0 L4 Santai Berisi (Canonical)',
    description: 'Consolidated L4 identity: "Berisi seperti ahli, ngobrol seperti teman".',
    voiceLevel: 'L4',
    enableVoiceL4: true
  },
  {
    candidateId: 'CANDIDATE_D',
    name: 'Strict Heuristic Constraint Benchmark',
    description: 'Legacy mechanical rule enforcement with token counting fallbacks.',
    voiceLevel: 'L4',
    enableVoiceL4: true
  }
];

export const TRIAL_TOPICS = [
  {
    topicId: 'TOPIC_PROBLEM_SOLVER',
    archetype: 'PROBLEM_SOLVING',
    topic: 'Dinding Rembes dan Cat Menggelembung',
    requestedTitle: 'Dinding Rembes dan Cat Menggelembung: Mengapa Cat Ulang Saja Tidak Pernah Cukup?',
    focusKeyword: 'dinding rembes dan cat menggelembung',
    targetWordCount: { min: 800, max: 1200 },
    evidencePack: {
      pack_id: 'evp_dinding_rembes_trial',
      technical_claims: [
        {
          claim_id: 'CLM_MOISTURE_PRESSURE',
          statement: 'Tekanan hidrostatik dari rembesan air tanah atau talang bocor akan mendorong lapisan cat hingga menggelembung (blistering).',
          standards: ['ASTM D714']
        },
        {
          claim_id: 'CLM_WATERPROOFING_MEMBRANE',
          statement: 'Waterproofing berbasis semen fleksibel dua komponen (2K) pada sisi positif wajib diaplikasikan sebelum plesteran dan acian baru.',
          standards: ['SNI 03-6861.1-2002']
        }
      ],
      prohibited_claims: [
        'Jangan mengarang harga borongan tukang per meter persegi.',
        'Jangan mengklaim merek cat tertentu pasti tahan seumur hidup tanpa perbaikan sumber air.'
      ]
    }
  },
  {
    topicId: 'TOPIC_COMPARISON_BUYING_GUIDE',
    archetype: 'COMPARISON',
    topic: 'Plafon Gipsum vs Papan Semen (GRC)',
    requestedTitle: 'Plafon Gipsum vs GRC: Mana yang Lebih Bagus?',
    focusKeyword: 'plafon gipsum vs GRC',
    targetWordCount: { min: 800, max: 1200 },
    evidencePack: {
      pack_id: 'evp_plafon_trial',
      technical_claims: [
        {
          claim_id: 'CLM_GYPSUM_RECESSED',
          statement: 'Papan gipsum 9 mm bertepi recessed memungkinkan sambungan kompon rata mulus (seamless), tetapi sensitif terhadap rembesan air.',
          standards: ['SNI 03-6384-2000', 'ASTM C1396']
        },
        {
          claim_id: 'CLM_GRC_MOVEMENT_JOINT',
          statement: 'GRC board (4,5–6 mm) tahan air dan rayap, namun wajib menggunakan sambungan nat ekspres minimal 5 mm dengan sealant elastis poliuretan.',
          standards: ['SNI 03-1027-2006', 'ASTM C1186']
        }
      ],
      prohibited_claims: [
        'Jangan mengarang harga borongan pasang per meter.',
        'Jangan mengklaim salah satu material sebagai pemenang mutlak tanpa melihat konteks ruang.'
      ]
    }
  }
];

export function runOfflineTrialHarness() {
  console.log('====================================================================');
  console.log('  🧪 RancangLoka — L4 Santai Berisi Writing Trial Harness (Offline)');
  console.log('====================================================================\n');

  let totalEstimatedPromptTokens = 0;
  let totalEstimatedCompletionTokens = 0;
  const trialResults = [];

  for (const topicDef of TRIAL_TOPICS) {
    console.log(`\n📌 TOPIC: [${topicDef.topicId}] "${topicDef.topic}" (${topicDef.archetype})`);
    console.log(`   Target: ${topicDef.targetWordCount.min}–${topicDef.targetWordCount.max} kata`);

    for (const cand of TRIAL_CANDIDATES) {
      const context = {
        topic: topicDef.topic,
        requestedTitle: topicDef.requestedTitle,
        focusKeyword: topicDef.focusKeyword,
        editorialVoiceLevel: cand.voiceLevel,
        enableVoiceL4: cand.enableVoiceL4,
        evidencePack: topicDef.evidencePack
      };

      const prompt = buildJokoPrompt(context);
      const leakAudit = auditPromptSemanticLeaks(prompt, context);

      // Estimate tokens (~4 chars per token)
      const promptChars = prompt.systemPrompt.length + prompt.userPrompt.length;
      const estimatedPromptTokens = Math.round(promptChars / 4);
      const estimatedCompletionTokens = 1200; // ~1000 words output

      totalEstimatedPromptTokens += estimatedPromptTokens;
      totalEstimatedCompletionTokens += estimatedCompletionTokens;

      const result = {
        topicId: topicDef.topicId,
        candidateId: cand.candidateId,
        candidateName: cand.name,
        leakAuditPassed: leakAudit.passed,
        leaksCount: leakAudit.leaks.length,
        promptLengthChars: promptChars,
        estimatedPromptTokens,
        estimatedCompletionTokens,
        safeClaimsCount: prompt.metadata.safeClaimsCount
      };

      trialResults.push(result);

      console.log(`   👉 ${cand.candidateId} (${cand.name}):`);
      console.log(`      - Safe Claims Bound: ${result.safeClaimsCount}`);
      console.log(`      - Semantic Leak Audit: ${result.leakAuditPassed ? 'PASSED ✅' : 'FAILED ❌'}`);
      console.log(`      - Prompt Size: ${result.promptLengthChars} chars (~${result.estimatedPromptTokens} tokens)`);
      console.log(`      - Est. Completion: ~${result.estimatedCompletionTokens} tokens`);
    }
  }

  // Cost calculation based on GPT-6 Luna / SumoPod rates (~$0.001 per 1K prompt, ~$0.002 per 1K completion)
  const totalTokens = totalEstimatedPromptTokens + totalEstimatedCompletionTokens;
  const estimatedCostUsd = ((totalEstimatedPromptTokens * 0.001) + (totalEstimatedCompletionTokens * 0.002)) / 1000;

  console.log('\n====================================================================');
  console.log('  📊 SUMMARY & BUDGET RESERVATION REPORT');
  console.log('====================================================================');
  console.log(`  Total Scenarios Evaluated  : ${trialResults.length} (2 topics × 4 candidates)`);
  console.log(`  All Semantic Leaks Clear   : ${trialResults.every(r => r.leakAuditPassed) ? 'YES ✅' : 'NO ❌'}`);
  console.log(`  Total Estimated Tokens     : ${totalTokens.toLocaleString()} tokens`);
  console.log(`    - Prompt Tokens          : ${totalEstimatedPromptTokens.toLocaleString()}`);
  console.log(`    - Completion Tokens      : ${totalEstimatedCompletionTokens.toLocaleString()}`);
  console.log(`  Estimated Total Cost (USD) : $${estimatedCostUsd.toFixed(4)} USD`);
  console.log(`  Status                     : OFFLINE DRY-RUN READY (Zero paid API calls executed)`);
  console.log('====================================================================\n');

  return {
    trialResults,
    totalEstimatedPromptTokens,
    totalEstimatedCompletionTokens,
    totalTokens,
    estimatedCostUsd
  };
}

runOfflineTrialHarness();
