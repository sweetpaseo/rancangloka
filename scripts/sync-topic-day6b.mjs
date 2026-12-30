import { execSync } from 'node:child_process';
import fs from 'node:fs';

const targetTopicId = 'TOPIC-DAY6-B';
const targetArticle = 10036;
const previewUrl = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/cara-meredam-panas-dan-suara-hujan-atap-spandek?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoiY2FyYS1tZXJlZGFtLXBhbmFzLWRhbi1zdWFyYS1odWphbi1hdGFwLXNwYW5kZWsiLCJhcnRpY2xlX2lkIjoxMDAzNiwiaWF0IjoxNzk1NjY2MDkxLCJleHAiOjE3OTU3NTI0OTEsInNjb3BlIjoicmVhZF9vbmx5In0.Tf65r8Nt02GZNuFTU_VBOKHakOe7lW7_f-TM-LHAA9E';

const sql = `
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
  'tdec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}',
  '${targetTopicId}', 'IN_WRITING', 'STAGED_IN_REVIEW', 'sari',
  'Autonomous pipeline completed: Article #${targetArticle} staged as draft with manual_hold=1',
  'job_hermes_autonomous_10036', 'task-hermes-day6-b-${targetArticle}', 0,
  '{"spend_usd":0.1525,"reader_preview_url":"${previewUrl}"}'
);
`;

fs.writeFileSync('scratch/topic_sync_final.sql', sql, 'utf8');
const cmd = 'npx wrangler d1 execute DB --env staging --remote --file="scratch/topic_sync_final.sql"';
for (let i = 1; i <= 3; i++) {
  try {
    console.log(`Attempt ${i} to sync topic registry...`);
    const out = execSync(cmd, { encoding: 'utf8' });
    console.log('Output:', out);
    break;
  } catch (e) {
    console.warn(`Sync failed on attempt ${i}:`, e.message);
    if (i < 3) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 * i);
    }
  }
}
