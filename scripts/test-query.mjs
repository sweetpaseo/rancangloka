import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const cmd = `npx wrangler d1 execute DB --env staging --remote --command="SELECT id, slug, title, length(content_md) as len_md, length(content_html) as len_html FROM articles WHERE id IN (10019, 10020);" --json`;
console.log('Running cmd:', cmd);
const out = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
const match = out.match(/\[\s*\{[\s\S]*\}\s*\]/);
if (match) {
  const parsed = JSON.parse(match[0]);
  console.log('Parsed results:', JSON.stringify(parsed[0].results, null, 2));
} else {
  console.log('No JSON match!');
}
