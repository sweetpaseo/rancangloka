// execute-article4-safe-lease-recovery.js
// Controlled recovery script for Article 4 expired lease on local Miniflare D1
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, statSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  recoverExpiredLease,
  transitionMediaJob,
  getMediaJobById,
  appendMediaJobEvent,
  JOB_STATUS_QUEUED
} from '../src/lib/media/jobs-service.ts';

const DB_PATH = resolve(
  process.cwd(),
  '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite'
);

const TARGET_JOB_ID = 'mjob_art4_inline_material_comparison';

function asD1(rawDb) {
  return {
    raw: rawDb,
    prepare(sql) {
      const stmt = rawDb.prepare(sql);
      let values = [];
      return {
        bind(...args) {
          values = args;
          return this;
        },
        first() {
          return stmt.get(...values) || null;
        },
        all() {
          return { results: stmt.all(...values) };
        },
        run() {
          return stmt.run(...values);
        }
      };
    }
  };
}

async function main() {
  console.log('======================================================================');
  console.log('ARTICLE 4 SAFE LEASE RECOVERY (LOCAL MINIFLARE D1)');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Target DB:', DB_PATH);
  console.log('======================================================================\n');

  if (!existsSync(DB_PATH)) {
    throw new Error(`Local D1 SQLite database not found at: ${DB_PATH}`);
  }

  // Step 1: Open DB and perform checkpoint
  console.log('--- Step 1: SQLite Safe Checkpoint & Backup ---');
  const db = new DatabaseSync(DB_PATH);
  const checkpointResult = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
  console.log('WAL Checkpoint result:', checkpointResult);

  const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `${DB_PATH}.backup_pre_art4_recovery_${timestampStr}`;
  copyFileSync(DB_PATH, backupPath);

  const origStat = statSync(DB_PATH);
  const backupStat = statSync(backupPath);
  console.log(`Backup created at: ${backupPath}`);
  console.log(`Original size: ${origStat.size} bytes | Backup size: ${backupStat.size} bytes`);
  if (origStat.size !== backupStat.size) {
    throw new Error('Backup size mismatch!');
  }

  // Step 2: Inspect pre-recovery state
  console.log('\n--- Step 2: Pre-Recovery Job State Verification ---');
  const d1 = asD1(db);
  const preJob = await getMediaJobById(d1, TARGET_JOB_ID);
  if (!preJob) {
    throw new Error(`Target job not found: ${TARGET_JOB_ID}`);
  }
  console.log('Pre-recovery state:', {
    job_id: preJob.job_id,
    article_id: preJob.article_id,
    article_slug: preJob.article_slug,
    role: preJob.role,
    slot_key: preJob.slot_key,
    status: preJob.status,
    lease_owner: preJob.lease_owner,
    lease_expires_at: preJob.lease_expires_at,
    job_revision: preJob.job_revision,
    attempt: preJob.attempt
  });

  // Snapshot all other jobs to guarantee zero corruption of other jobs
  const otherJobsBefore = db.prepare('SELECT job_id, status, lease_owner, job_revision FROM media_jobs WHERE job_id != ?').all(TARGET_JOB_ID);

  // Step 3 & 4: Execute official recoverExpiredLease() and transition to QUEUED
  let queuedJob;
  if (preJob.status === 'LEASED') {
    console.log('\n--- Step 3: Official recoverExpiredLease() ---');
    const now = new Date();
    const recoveredJob = await recoverExpiredLease(d1, TARGET_JOB_ID, now);
    console.log('Intermediate recovered state:', {
      job_id: recoveredJob.job_id,
      status: recoveredJob.status,
      lease_owner: recoveredJob.lease_owner,
      lease_expires_at: recoveredJob.lease_expires_at,
      job_revision: recoveredJob.job_revision
    });

    if (recoveredJob.status !== 'RECOVERING') {
      throw new Error(`Expected status RECOVERING, got: ${recoveredJob.status}`);
    }

    console.log('\n--- Step 4: Official Transition to QUEUED ---');
    queuedJob = await transitionMediaJob(d1, TARGET_JOB_ID, JOB_STATUS_QUEUED);
    await appendMediaJobEvent(d1, {
      job_id: TARGET_JOB_ID,
      event_type: 'JOB_PROGRESS',
      stage: JOB_STATUS_QUEUED,
      attempt: Number(queuedJob.attempt || 0),
      safe_payload: { reason: 'OFFICIAL_LEASE_RECOVERY_RETURN_TO_QUEUED' }
    });
  } else if (preJob.status === 'QUEUED') {
    console.log('\n--- Step 3 & 4: Already Recovered to QUEUED ---');
    queuedJob = preJob;
    const existingProgress = db.prepare("SELECT * FROM media_job_events WHERE job_id = ? AND event_type = 'JOB_PROGRESS' AND stage = 'QUEUED'").get(TARGET_JOB_ID);
    if (!existingProgress) {
      await appendMediaJobEvent(d1, {
        job_id: TARGET_JOB_ID,
        event_type: 'JOB_PROGRESS',
        stage: JOB_STATUS_QUEUED,
        attempt: Number(queuedJob.attempt || 0),
        safe_payload: { reason: 'OFFICIAL_LEASE_RECOVERY_RETURN_TO_QUEUED' }
      });
    }
  } else {
    throw new Error(`Unexpected job status: ${preJob.status}`);
  }

  console.log('Post-recovery queued state:', {
    job_id: queuedJob.job_id,
    status: queuedJob.status,
    lease_owner: queuedJob.lease_owner,
    lease_expires_at: queuedJob.lease_expires_at,
    job_revision: queuedJob.job_revision,
    attempt: queuedJob.attempt
  });

  // Step 5: Post-mutation invariant checks
  console.log('\n--- Step 5: Invariant & Isolation Verification ---');
  const otherJobsAfter = db.prepare('SELECT job_id, status, lease_owner, job_revision FROM media_jobs WHERE job_id != ?').all(TARGET_JOB_ID);
  if (JSON.stringify(otherJobsBefore) !== JSON.stringify(otherJobsAfter)) {
    throw new Error('ISOLATION VIOLATION: Another job in media_jobs was modified!');
  }
  console.log(`Isolation check passed: ${otherJobsAfter.length} other jobs verified completely unchanged.`);

  // Verify events
  const events = db.prepare('SELECT event_id, event_type, stage, safe_payload_json, created_at FROM media_job_events WHERE job_id = ? ORDER BY created_at ASC').all(TARGET_JOB_ID);
  console.log(`Events recorded for ${TARGET_JOB_ID}:`, events);

  db.close();

  console.log('\n======================================================================');
  console.log('RECOVERY EXECUTION COMPLETED SUCCESSFULLY');
  console.log('Article 4 is now QUEUED, unleased, and eligible for fresh operator lease acquisition.');
  console.log('======================================================================');
}

main().catch((err) => {
  console.error('\nFATAL ERROR DURING RECOVERY:', err);
  process.exit(1);
});
