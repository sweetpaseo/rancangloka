/**
 * RancangLoka — Hermes Master Autonomous Editorial Pipeline Runner
 * File: scripts/run-autonomous-editorial-pipeline.mjs
 *
 * Automates the complete editorial workflow across the entire Hermes staff roster:
 *   Maya (Topic & Reservation) -> SEON (Keyword & Cannibalization) -> Irwan (Evidence) ->
 *   Joko (L5 Authoring) -> Nadia (Voice & Storyboard) -> Budi (Kling Visuals) ->
 *   Rina (QA DoD) -> Jefry (JEV Supervision) -> Sari (D1 & Reader Preview)
 *
 * Strictly adheres to:
 * - Budget Cap: <= $0.18 per article (Approved Batch 01 Cap)
 * - Object-First Visual Policy v1.0
 * - AUTO_PUBLISH = OFF (Stops at 'draft' with manual_hold = 1)
 * - Zero unauthorized production mutations (Staging only)
 * - L5 Natural Conversational standard
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Load persistent environment variables safely
function loadPersistentEnv() {
  const envFiles = [
    path.join(rootDir, '.env'),
    path.join(rootDir, '.env.local'),
    path.join(rootDir, '.env.staging'),
    path.join(rootDir, '../.env')
  ];

  for (const f of envFiles) {
    if (fs.existsSync(f)) {
      try {
        const content = fs.readFileSync(f, 'utf8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const idx = trimmed.indexOf('=');
          if (idx !== -1) {
            const k = trimmed.slice(0, idx).trim();
            const v = trimmed.slice(idx + 1).trim().replace(/^["\x27]|["\x27]$/g, '');
            if (!process.env[k]) process.env[k] = v;
          }
        }
      } catch (_) {}
    }
  }
}
loadPersistentEnv();

async function main() {
  const { executeMasterAutonomousEditorialPipeline } = await import('../src/lib/editorial/master-editorial-orchestrator.ts');

  // Parse CLI arguments
  const args = process.argv.slice(2);
  let targetArticle = parseInt(process.env.HERMES_ARTICLE_ID || '10036', 10);
  let targetTopicId = process.env.HERMES_TOPIC_ID || 'TOPIC-DAY6-B';
  let isDryRun = false;
  let maxBudgetUsd = 0.1800;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--article' && args[i + 1]) {
      targetArticle = parseInt(args[++i], 10);
    } else if (args[i] === '--topic' && args[i + 1]) {
      targetTopicId = args[++i];
    } else if (args[i] === '--dry-run') {
      isDryRun = true;
    } else if (args[i] === '--budget' && args[i + 1]) {
      maxBudgetUsd = parseFloat(args[++i]);
    }
  }

  // Force L5 Natural Conversational
  process.env.HERMES_EDITORIAL_VOICE_LEVEL = 'L5';

  console.log('================================================================');
  console.log('🚀 RANCANGLOKA — HERMES MASTER AUTONOMOUS EDITORIAL PIPELINE');
  console.log('   Staff: Maya -> SEON -> Irwan -> Joko (L5) -> Nadia -> Budi -> Rina -> Jefry -> Sari');
  console.log(`   Target Article: #${targetArticle} | Topic: ${targetTopicId}`);
  console.log(`   Budget Cap: $${maxBudgetUsd.toFixed(4)} USD | Voice Level: L5 Natural Conversational`);
  console.log('   Mode: Controlled Automation (AUTO_PUBLISH = OFF, STAGING ONLY)');
  console.log('================================================================\n');

  // Verify essential API credentials
  if (!process.env.SUMOPOD_API_KEY && !isDryRun) {
    throw new Error('SUMOPOD_API_KEY is missing from environment. Real LLM authoring requires SumoPod GPT-6 Luna credentials.');
  }
  if (!process.env.KLING_API_KEY && !isDryRun) {
    throw new Error('KLING_API_KEY is missing from environment. Budi visual production requires Kling credentials.');
  }

  // Load evidence pack if present
  const packPath = path.resolve(rootDir, `storage/masters/art${targetArticle}/evidence_pack.json`);
  let evidencePack = null;
  if (fs.existsSync(packPath)) {
    try {
      evidencePack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
      console.log(`✅ Loaded verified evidence pack: ${packPath} (${evidencePack.author_safe_claims?.length || evidencePack.technical_claims?.length || 0} claims)`);
    } catch (e) {
      console.warn(`⚠️ Failed to parse evidence pack from ${packPath}:`, e.message);
    }
  }

  const jobId = `job_hermes_autonomous_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const input = {
    jobId,
    articleNumber: targetArticle,
    stagingArticleId: targetArticle,
    topic: evidencePack?.topic || 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU',
    requestedTitle: evidencePack?.topic || 'Cara Meredam Panas dan Suara Berisik Hujan pada Atap Spandek: Perbandingan Aluminium Foil, Glasswool, dan Insulasi Busa PU',
    canonicalSlug: evidencePack?.canonical_slug || 'cara-meredam-panas-dan-suara-hujan-atap-spandek',
    focusKeyword: evidencePack?.focus_keyword || 'meredam panas atap spandek',
    categoryId: evidencePack?.category_id || 6,
    evidencePack: evidencePack || undefined,
    options: {
      allowPaidLlm: true,
      allowPaidMedia: true,
      maxBudgetUsd,
      targetVisualCount: 4,
      stagingHost: 'https://rancangloka-staging.chandrajoyko.workers.dev',
      stagingBucket: 'rancangloka-media-staging',
      klingApiKey: process.env.KLING_API_KEY,
      sumopodApiKey: process.env.SUMOPOD_API_KEY,
      rootDir,
      dryRun: isDryRun
    }
  };

  const result = await executeMasterAutonomousEditorialPipeline(input);

  console.log('\n================================================================');
  console.log('📊 WORKFLOW TRANSITION AUDIT SUMMARY');
  console.log('================================================================');
  if (result.transitionAudit && result.transitionAudit.length > 0) {
    console.table(result.transitionAudit.map(t => ({
      Transition: `${t.from_staff.split(' ')[0]} -> ${t.to_staff.split(' ')[0]}`,
      Stage: t.stage_name,
      Before: t.status_before,
      After: t.status_after
    })));
  }

  console.log('\n================================================================');
  console.log('📋 STEP-BY-STEP EXECUTION LOG');
  console.log('================================================================');
  result.stepLogs.forEach((log, idx) => {
    const symbol = log.status === 'PASS' ? '✅' : log.status === 'WARN' ? '⚠️' : '❌';
    console.log(`${symbol} [${idx + 1}/${result.stepLogs.length}] [${log.staff}] ${log.step}: ${log.message}`);
  });

  console.log('\n================================================================');
  console.log('💰 COST ACCOUNTING');
  console.log('================================================================');
  console.log(`  LLM Authoring (SumoPod GPT-6 Luna) : $${result.costBreakdown.llmWriterCostUsd.toFixed(4)}`);
  console.log(`  Visual Production (Kling)          : $${result.costBreakdown.klingVisualCostUsd.toFixed(4)} (${result.costBreakdown.klingVisualUnitsSpent} units)`);
  console.log(`  Cloudflare R2 Staging Upload       : $${result.costBreakdown.r2UploadCostUsd.toFixed(4)}`);
  console.log(`  Cloudflare D1 Staging Queries      : $${result.costBreakdown.d1QueryCostUsd.toFixed(4)}`);
  console.log(`  -------------------------------------------------------------`);
  console.log(`  TOTAL JOB SPEND                    : $${result.totalCostUsd.toFixed(4)}`);
  console.log(`  OPERATIONAL BUDGET LIMIT           : $${maxBudgetUsd.toFixed(4)}`);
  console.log(`  BUDGET COMPLIANCE STATUS           : ${result.totalCostUsd <= maxBudgetUsd ? 'PASS (Under Budget)' : 'FAIL (Over Budget)'}`);

  // Synchronize Topic Registry in Staging D1 if run succeeded
  if (result.success && !isDryRun) {
    console.log('\n================================================================');
    console.log('🔄 SYNCHRONIZING TOPIC REGISTRY (STAGING D1)');
    console.log('================================================================');
    try {
      const syncSql = `
UPDATE editorial_topics
SET lifecycle_status = 'STAGED_IN_REVIEW',
    related_article_id = ${targetArticle},
    updated_at = CURRENT_TIMESTAMP
WHERE topic_id = '${targetTopicId}';

UPDATE topic_reservations
SET reservation_status = 'COMPLETED',
    updated_at = CURRENT_TIMESTAMP
WHERE topic_id = '${targetTopicId}'
  AND reservation_status = 'ACTIVE';

INSERT INTO topic_decision_history (
  decision_id, topic_id, previous_status, new_status, actor, reason, event_ref, task_id, override_flag, metadata_json
) VALUES (
  'tdec_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}',
  '${targetTopicId}', 'IN_WRITING', 'STAGED_IN_REVIEW', 'sari',
  'Autonomous pipeline completed: Article #${targetArticle} staged as draft with manual_hold=1',
  '${jobId}', 'task-hermes-day6-b-${targetArticle}', 0,
  '{"spend_usd":${result.totalCostUsd.toFixed(4)},"reader_preview_url":"${result.readerPreviewUrl}"}'
);
`;
      const tempSqlFile = path.resolve(rootDir, `storage/masters/art${targetArticle}/topic_sync.sql`);
      fs.writeFileSync(tempSqlFile, syncSql, 'utf8');

      execSync(`npx wrangler d1 execute DB --env staging --remote --file="${tempSqlFile}"`, {
        cwd: rootDir,
        stdio: 'pipe'
      });
      fs.unlinkSync(tempSqlFile);
      console.log(`✅ Topic Registry synchronized: ${targetTopicId} -> STAGED_IN_REVIEW, Reservation -> COMPLETED.`);
    } catch (syncErr) {
      console.warn(`⚠️ Topic Registry sync warning:`, syncErr.message);
    }
  }

  console.log('\n================================================================');
  console.log('🎯 STAGING READER PREVIEW');
  console.log('================================================================');
  console.log(`  Article Number : #${result.articleNumber}`);
  console.log(`  Staging ID     : ${result.stagingArticleId}`);
  console.log(`  Slug           : ${result.articleSlug}`);
  console.log(`  Status         : ${result.d1Status.toUpperCase()} (manual_hold = ${result.manualHold})`);
  console.log(`  Auto Publish   : ${result.autoPublish}`);
  console.log(`  Workflow Stage : ${result.workflowStage}`);
  console.log(`  Preview URL    : ${result.readerPreviewUrl}`);
  console.log('================================================================\n');

  // Save report to storage/masters and docs/
  const masterDir = path.resolve(rootDir, `storage/masters/art${targetArticle}`);
  if (!fs.existsSync(masterDir)) fs.mkdirSync(masterDir, { recursive: true });

  const reportPath = path.resolve(masterDir, 'production_receipt.json');
  fs.writeFileSync(reportPath, JSON.stringify(result, null, 2), 'utf8');
  console.log(`Saved production receipt to: ${reportPath}`);

  const docsReportPath = path.resolve(rootDir, `docs/HERMES_AUTONOMOUS_WORKFLOW_REPORT_ART${targetArticle}.json`);
  fs.writeFileSync(docsReportPath, JSON.stringify(result, null, 2), 'utf8');
  console.log(`Saved report ledger to: ${docsReportPath}`);

  // Copy to Artifacts directory
  const artifactsDir = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
  try {
    fs.writeFileSync(path.join(artifactsDir, `production_receipt_${targetArticle}.json`), JSON.stringify(result, null, 2), 'utf8');
    console.log(`Saved artifact receipt to: ${path.join(artifactsDir, `production_receipt_${targetArticle}.json`)}`);
  } catch (_) {}
}

main().catch(err => {
  console.error('\n❌ Autonomous pipeline runner failed:', err);
  process.exit(1);
});
