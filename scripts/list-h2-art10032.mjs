import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const rawOut = execSync('npx wrangler d1 execute DB --env staging --remote --json --command="SELECT content_md FROM articles WHERE id = 10032;"', { cwd: rootDir, encoding: 'utf8' });
const jsonStart = rawOut.indexOf('[');
const jsonEnd = rawOut.lastIndexOf(']');
const res = JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0]?.results[0];
const lines = res.content_md.split('\n');

console.log('ALL H2 LINES:');
lines.forEach((l, i) => {
  if (l.startsWith('## ')) console.log(`Line ${i}: ${l}`);
});
