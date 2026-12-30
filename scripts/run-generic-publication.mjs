#!/usr/bin/env node
/**
 * RancangLoka — Generic Autonomous Publication CLI Runner
 * Milestone: GENERIC-PUBLICATION-ENGINE-V1
 *
 * Usage:
 *   node scripts/run-generic-publication.mjs --article 10016 --owner-acc "Owner Publication ACC: Approved by Chief Editor"
 *   node scripts/run-generic-publication.mjs --article 10016 --dry-run
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeGenericPublication } from '../src/lib/publication/generic-publication-engine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
let articleNumber = 0;
let ownerAccProof = '';
let dryRun = false;
let skipCdpAudit = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--article' && args[i + 1]) {
    articleNumber = parseInt(args[++i], 10);
  } else if (args[i] === '--owner-acc' && args[i + 1]) {
    ownerAccProof = args[++i];
  } else if (args[i] === '--dry-run') {
    dryRun = true;
  } else if (args[i] === '--skip-cdp') {
    skipCdpAudit = true;
  }
}

if (!articleNumber) {
  console.error('ERROR: Missing required flag --article <number>');
  console.error('Usage: node scripts/run-generic-publication.mjs --article <number> [--owner-acc "<proof>"] [--dry-run]');
  process.exit(1);
}

if (dryRun && !ownerAccProof) {
  ownerAccProof = 'DRY_RUN_SIMULATION_ACC_CHECK';
}

console.log('================================================================');
console.log(`🚀 RANCANGLOKA — GENERIC PUBLICATION ENGINE: ARTICLE #${articleNumber}`);
console.log(`Mode: ${dryRun ? 'DRY-RUN (Zero Mutations)' : 'LIVE PRODUCTION MUTATION'}`);
console.log('================================================================\n');

executeGenericPublication({
  articleNumber,
  ownerAccProof,
  options: {
    rootDir,
    dryRun,
    skipCdpAudit
  }
})
  .then(res => {
    console.log('\n================================================================');
    console.log('🎉 PUBLICATION ENGINE EXECUTION FINISHED');
    console.log(`- Article ID    : #${res.articleNumber} (D1 ID: ${res.productionArticleId})`);
    console.log(`- Canonical URL : ${res.canonicalUrl}`);
    console.log(`- Plan ID       : ${res.publicationPlanId}`);
    console.log(`- Execution ID  : ${res.executionId}`);
    console.log(`- Receipt ID    : ${res.receiptId}`);
    console.log(`- Dry Run       : ${res.dryRun ? 'YES (No writes)' : 'NO (Live)'}`);
    console.log(`- Edge Status   : HTTP ${res.liveEdgeStatus}`);
    console.log(`- Media Promoted: ${res.promotedMediaCount}`);
    console.log('================================================================\n');
  })
  .catch(err => {
    console.error('\n❌ PUBLICATION ENGINE FAILED:');
    console.error(err.message || err);
    process.exit(1);
  });
