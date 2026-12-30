import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const dir = path.resolve(rootDir, 'public/media/articles/10028/derivatives');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.webp'));
console.log(`Uploading ${files.length} WebP files for Article #10028 to Staging R2...`);

for (const f of files) {
  const localFilePath = path.join(dir, f);
  const r2Key = `articles/10028/derivatives/${f}`;
  const cmd = `npx wrangler r2 object put "rancangloka-media-staging/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;
  process.stdout.write(`   [R2 Staging] ${r2Key}... `);
  execSync(cmd, { cwd: rootDir, stdio: 'pipe' });
  console.log('✓ OK');
}
console.log('All files uploaded to Staging R2 successfully!');
