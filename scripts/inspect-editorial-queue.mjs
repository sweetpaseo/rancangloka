import { spawn } from 'node:child_process';
import { writeFileSync, unlinkSync } from 'node:fs';

const sql = `
SELECT id, slug, title, status, manual_hold, visual_manifest, featured_image, image_alt, focus_keyword, qa_score, qa_status, created_at, updated_at 
FROM articles 
ORDER BY id DESC 
LIMIT 10;
`;

writeFileSync('scripts/tmp_queue_query.sql', sql);

const proc = spawn('npx.cmd', ['wrangler', 'd1', 'execute', 'rancangloka_staging_db', '--remote', '--file=scripts/tmp_queue_query.sql', '--json'], {
  cwd: 'E:/antigravity/rancangloka/rancangloka-astro'
});

let stdout = '';
let stderr = '';

proc.stdout.on('data', d => stdout += d);
proc.stderr.on('data', d => stderr += d);

proc.on('close', code => {
  try { unlinkSync('scripts/tmp_queue_query.sql'); } catch {}
  if (code !== 0) {
    console.error('Error executing query:', stderr);
    process.exit(code);
  }
  try {
    const json = JSON.parse(stdout);
    const rows = json[0]?.results || [];
    console.log(JSON.stringify(rows, null, 2));
  } catch (e) {
    console.log(stdout);
  }
});
