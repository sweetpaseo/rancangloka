/**
 * RancangLoka — Hermes Master Autonomous Editorial Pipeline
 * Live Execution Runner for Pilot Article #10016
 *
 * Owner Authorization: APPROVED (MAXIMUM 40 KLING UNITS)
 * Mode: Controlled Automation / Live Execution
 * Target: READY_FOR_OWNER_PUBLICATION_REVIEW
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment variables
const envPath = path.resolve(rootDir, '.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

process.env.AUTHORIZE_PAID_EDITORIAL_LLM = 'true';

import {
  executeMasterAutonomousEditorialPipeline,
  TOPIC_10016_VERIFIED_EVIDENCE_PACK
} from '../src/lib/editorial/master-editorial-orchestrator.ts';

async function main() {
  console.log('=============================================================');
  console.log('  RancangLoka — Autonomous Editorial Pipeline Live Runner');
  console.log('  Article: #10016 (Staging ID: 16)');
  console.log('  Mode: Live Production Execution (Approved Budget: 40 Kling Units)');
  console.log('=============================================================\n');

  const jobId = `job_pilot_10016_live_${Date.now()}`;

  const startTime = Date.now();
  try {
    const result = await executeMasterAutonomousEditorialPipeline({
      jobId,
      articleNumber: 10016,
      stagingArticleId: 16,
      topic: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
      requestedTitle: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
      canonicalSlug: 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered',
      focusKeyword: 'kanopi alderon vs polikarbonat vs kaca tempered',
      evidencePack: TOPIC_10016_VERIFIED_EVIDENCE_PACK,
      options: {
        allowPaidLlm: true,
        allowPaidMedia: true,
        dryRun: false,
        maxBudgetUsd: 0.30,
        maxBudgetUnits: 40,
        rootDir,
        klingApiKey: process.env.KLING_API_KEY,
        sumopodApiKey: process.env.SUMOPOD_API_KEY
      }
    });

    const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n>>> Pipeline finished in ${elapsedSec} seconds with status: ${result.workflowStage}\n`);

    const resultPath = path.resolve(rootDir, 'scripts/pilot-10016-live-result.json');
    fs.writeFileSync(resultPath, JSON.stringify(result, null, 2), 'utf8');

    console.log('Result Summary:');
    console.log(`- Job ID: ${result.jobId}`);
    console.log(`- Workflow Stage: ${result.workflowStage}`);
    console.log(`- Article: #${result.articleNumber} (${result.articleTitle})`);
    console.log(`- Slug: ${result.articleSlug}`);
    console.log(`- D1 Status: ${result.d1Status} (manual_hold = ${result.manualHold})`);
    console.log(`- AUTO_PUBLISH: ${result.autoPublish}`);
    console.log(`- Kling Units Spent: ${result.costBreakdown.klingVisualUnitsSpent} / 40`);
    console.log(`- Total Cost USD: $${result.totalCostUsd.toFixed(4)} (Budget Cap: $0.30)`);
    console.log(`- Reader Preview URL: ${result.readerPreviewUrl}`);
    console.log(`\nDetailed logs written to: ${resultPath}`);

  } catch (err) {
    console.error('\n>>> PIPELINE EXECUTION FAILED:');
    console.error(err);
    process.exit(1);
  }
}

main();
