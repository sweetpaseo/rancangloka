import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function parseWranglerJson(output) {
  const match = output.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (!match) throw new Error('No JSON array found in wrangler output');
  return JSON.parse(match[0]);
}

try {
  console.log('Querying staging DB...');
  const stagingCmd = `npx wrangler d1 execute DB --env staging --remote --command "SELECT id, title, slug, status, manual_hold, published_at, created_at, category_id, length(content_md) as md_len FROM articles ORDER BY id;" --json`;
  const stagingOutput = execSync(stagingCmd, { cwd: rootDir, encoding: 'utf8' });
  const stagingParsed = parseWranglerJson(stagingOutput);
  const stagingRows = stagingParsed[0]?.results || [];
  console.log('Total staging articles found:', stagingRows.length);
  fs.writeFileSync(path.resolve(rootDir, 'storage/masters/audit_staging_articles_dump.json'), JSON.stringify(stagingRows, null, 2), 'utf8');

  console.log('Querying production DB...');
  const prodCmd = `npx wrangler d1 execute DB --remote --command "SELECT id, title, slug, status, manual_hold, published_at, created_at, category_id, length(content_md) as md_len FROM articles ORDER BY id;" --json`;
  const prodOutput = execSync(prodCmd, { cwd: rootDir, encoding: 'utf8' });
  const prodParsed = parseWranglerJson(prodOutput);
  const prodRows = prodParsed[0]?.results || [];
  console.log('Total production articles found:', prodRows.length);
  fs.writeFileSync(path.resolve(rootDir, 'storage/masters/audit_prod_articles_dump.json'), JSON.stringify(prodRows, null, 2), 'utf8');

} catch (err) {
  console.error('Audit query failed:', err.message);
}
