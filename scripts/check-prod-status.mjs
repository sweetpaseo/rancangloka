import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const sql = `SELECT id, title, slug, status FROM articles WHERE id >= 18;`;
const temp = path.resolve(rootDir, 'scratch/chk_prod.sql');
fs.writeFileSync(temp, sql, 'utf8');

const out = execSync(`npx wrangler d1 execute DB --remote --file="${temp}"`, { cwd: rootDir, encoding: 'utf8' });
console.log(out);
