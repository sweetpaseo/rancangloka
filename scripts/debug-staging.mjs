import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function queryD1(dbFlag, sql) {
  const cmd = `npx wrangler d1 execute ${dbFlag} --remote --command="${sql.replace(/"/g, '\\"')}" --json`;
  const out = execSync(cmd, { cwd: rootDir, encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 });
  const match = out.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (!match) throw new Error('No JSON output: ' + out);
  const parsed = JSON.parse(match[0]);
  return parsed[0]?.results || [];
}

const rows = queryD1('DB --env staging', 'SELECT id, slug, title, description, content_md, content_html, featured_image, image_alt, category_id, author_id, reading_time_minutes, key_takeaways, focus_keyword, content_hash FROM articles WHERE id = 10030;');
console.log('Fetched #10030:');
console.log('ID:', rows[0]?.id);
console.log('Slug:', rows[0]?.slug);
console.log('Featured Image:', rows[0]?.featured_image);
console.log('Content MD preview (first 100 chars):', rows[0]?.content_md?.slice(0, 100));
console.log('Content MD ending (last 300 chars):', rows[0]?.content_md?.slice(-300));
