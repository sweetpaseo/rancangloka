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
const s5Idx = lines.findIndex(l => l.includes('Langkah awal mencoba tanpa risiko'));
const s6Idx = lines.findIndex(l => l.includes('Kesimpulan'));

console.log('====================================');
console.log('SECTION 5:');
console.log('====================================');
console.log(lines.slice(s5Idx, s6Idx).join('\n'));

console.log('====================================');
console.log('SECTION 6:');
console.log('====================================');
console.log(lines.slice(s6Idx).join('\n'));
