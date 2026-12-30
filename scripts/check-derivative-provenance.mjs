import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const localDir = path.resolve(rootDir, 'public/media/articles/10030/derivatives');
const files = fs.readdirSync(localDir);

console.log('Comparing local public files with staging served endpoints:\n');
for (const f of files) {
  if (!f.endsWith('_1200w.webp')) continue;
  const localBuf = fs.readFileSync(path.join(localDir, f));
  const localSha = crypto.createHash('sha256').update(localBuf).digest('hex');

  const res = await fetch(`https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10030/derivatives/${f}`);
  const remoteBuf = Buffer.from(await res.arrayBuffer());
  const remoteSha = crypto.createHash('sha256').update(remoteBuf).digest('hex');

  const match = localSha === remoteSha;
  console.log(`${f.padEnd(52)}: Local ${localBuf.length}b (${localSha.slice(0,8)}) == Remote ${remoteBuf.length}b (${remoteSha.slice(0,8)}) -> ${match ? '✅ MATCH' : '❌ MISMATCH'}`);
}
