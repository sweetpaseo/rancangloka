#!/usr/bin/env node
/**
 * Read-only preflight for the specifically authorized Article #10037 FAQ revision.
 * This command never dispatches inference and never mutates the article, ledger,
 * staging database, or single-use authorization replay store.
 *
 * Run with the project Node runtime that supports TypeScript stripping:
 *   node --experimental-strip-types scripts/preflight-art10037-faq-revision.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const articleDir = path.join(rootDir, 'storage', 'masters', 'art10037');
const paths = {
  manuscript: path.join(articleDir, 'manuscript_art10037.md'),
  evidence: path.join(articleDir, 'evidence_pack.json'),
  ledger: path.join(articleDir, 'spending_ledger.json'),
  workflow: path.join(rootDir, 'docs', 'HERMES_AUTONOMOUS_WORKFLOW_REPORT_ART10037.json')
};
const APPROVED_TOTAL_CAP_USD = 0.13;
const REVISION_RESERVATION_USD = 0.02;
const MODEL = 'gpt-6-luna';
const OPERATION = 'editorial.v2.targeted-section-revision';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function report(name, status, detail) {
  console.log(`[${status}] ${name}: ${detail}`);
}

async function main() {
  // Importing the runner loads its protected persistent environment, but does
  // not execute its full article-generation workflow when imported.
  const runner = await import('./hermes-eu-autonomous-runner.mjs');
  const { verifyPaidExecutionAuthorization } = await import('../src/lib/editorial/paid-execution-authorization.ts');
  const checks = [];

  const check = (name, ok, detail) => {
    checks.push(Boolean(ok));
    report(name, ok ? 'PASS' : 'BLOCKED', detail);
  };

  const requiredFiles = Object.entries(paths).map(([name, filePath]) => [name, fs.existsSync(filePath)]);
  const filesPresent = requiredFiles.every(([, exists]) => exists);
  check('Article workspace', filesPresent, requiredFiles.map(([name, exists]) => `${name}=${exists ? 'present' : 'missing'}`).join(', '));

  let evidence = null;
  let ledger = null;
  let workflow = null;
  try { evidence = readJson(paths.evidence); } catch {}
  try { ledger = readJson(paths.ledger); } catch {}
  try { workflow = readJson(paths.workflow); } catch {}

  let manuscriptReadable = false;
  try {
    fs.accessSync(paths.manuscript, fs.constants.R_OK);
    manuscriptReadable = fs.readFileSync(paths.manuscript, 'utf8').trim().length > 0;
  } catch {}
  const topic = String(evidence?.topic || '');
  const focusKeyword = String(evidence?.focus_keyword || '');
  check('Evidence scope', Boolean(topic && focusKeyword), topic && focusKeyword
    ? `article #10037 topic and focus keyword loaded (${focusKeyword})`
    : 'evidence pack is unreadable or missing required topic/focus keyword');

  const stagingDraft = workflow?.articleNumber === 10037 &&
    workflow?.d1Status === 'draft' &&
    Number(workflow?.manualHold) === 1;
  check('Staging safety state', stagingDraft, stagingDraft
    ? 'article #10037 remains draft with manual_hold=1'
    : 'expected report state article #10037, d1Status=draft, manualHold=1');

  const actual = Number(ledger?.actualSpentUsd);
  const reserved = Number(ledger?.reservedUsd);
  const ledgerValid = Number.isFinite(actual) && Number.isFinite(reserved);
  const headroom = ledgerValid ? APPROVED_TOTAL_CAP_USD - actual - reserved : Number.NEGATIVE_INFINITY;
  const reservationFits = ledgerValid && headroom + 1e-9 >= REVISION_RESERVATION_USD;
  check('Budget headroom', reservationFits, ledgerValid
    ? `actual=$${actual.toFixed(4)}, reserved=$${reserved.toFixed(4)}, approved-cap=$${APPROVED_TOTAL_CAP_USD.toFixed(4)}, required-reservation=$${REVISION_RESERVATION_USD.toFixed(4)}, available=$${Math.max(0, headroom).toFixed(4)}`
    : 'ledger unreadable or contains invalid actual/reserved amounts');

  const apiKeyPresent = Boolean(process.env.SUMOPOD_API_KEY);
  check('SumoPod credential', apiKeyPresent, apiKeyPresent ? 'configured; value withheld' : 'SUMOPOD_API_KEY is not configured');

  let grant = null;
  if (topic && focusKeyword) {
    grant = verifyPaidExecutionAuthorization(process.env.EDITORIAL_PAID_AUTHORIZATION, {
      operation: OPERATION,
      model: MODEL,
      topic,
      focusKeyword
    });
  }
  const grantReady = Boolean(grant && grant.budgetUsd <= REVISION_RESERVATION_USD);
  check('Owner grant', grantReady, grantReady
    ? `valid single-dispatch grant for ${OPERATION}/${MODEL}, scoped to #10037, budget <= $${REVISION_RESERVATION_USD.toFixed(2)}`
    : process.env.EDITORIAL_PAID_AUTHORIZATION
      ? 'present but invalid, expired, unavailable trust anchor, wrong scope, or budget exceeds $0.02'
      : 'EDITORIAL_PAID_AUTHORIZATION is missing');

  const attestationReady = Boolean(runner.verifyHostedAttestation?.(process.env.HERMES_HOST_ATTESTATION));
  check('Hosted attestation', attestationReady, attestationReady
    ? 'valid attestation for the hosted Hermes audience'
    : process.env.HERMES_HOST_ATTESTATION
      ? 'present but invalid, expired, or unavailable trust anchor'
      : 'HERMES_HOST_ATTESTATION is missing');

  const replayDir = process.env.RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR;
  let replayReady = false;
  if (replayDir) {
    try {
      replayReady = fs.statSync(replayDir).isDirectory();
      if (replayReady) fs.accessSync(replayDir, fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK);
    } catch {
      replayReady = false;
    }
  }
  check('Single-use replay store', replayReady, replayReady
    ? 'directory exists and is readable/writable; preflight did not write to it'
    : replayDir ? 'configured path is missing, not a directory, or lacks required access' : 'RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR is missing');

  // Confirm local article artifacts are readable without displaying manuscript content.
  check('Manuscript readability', manuscriptReadable, manuscriptReadable
    ? 'article manuscript is present and readable'
    : 'article manuscript is missing or unreadable');

  const ready = checks.length > 0 && checks.every(Boolean);
  console.log(`PREFLIGHT_RESULT=${ready ? 'READY_FOR_SINGLE_AUTHORIZED_DISPATCH' : 'BLOCKED'}`);
  console.log('SIDE_EFFECTS=NONE');
  process.exitCode = ready ? 0 : 2;
}

main().catch(() => {
  // Do not print environment variables, token contents, or provider response data.
  console.error('PREFLIGHT_RESULT=BLOCKED');
  console.error('CAUSE=preflight could not load required project modules or files');
  console.error('SIDE_EFFECTS=NONE');
  process.exitCode = 2;
});
