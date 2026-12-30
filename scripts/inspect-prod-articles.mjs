import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const raw = execSync('npx wrangler d1 execute DB --remote --json --command="SELECT id, slug, status, published_at FROM articles ORDER BY id;"', { cwd: rootDir, encoding: 'utf8' });
const json = JSON.parse(raw.match(/\[.*\]/s)[0])[0].results;
console.log('Production Articles Count:', json.length);
json.forEach(a => console.log(`[${a.id}] ${a.slug} (${a.status}) - ${a.published_at}`));
