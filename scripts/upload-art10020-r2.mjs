import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const BUCKET = 'rancangloka-media-staging';
const ARTICLE_NUMBER = 10020;
const DERIVATIVES_DIR = path.resolve(rootDir, `public/media/articles/${ARTICLE_NUMBER}/derivatives`);
const STAGING_HOST = 'https://rancangloka-staging.chandrajoyko.workers.dev';

async function main() {
  const files = fs.readdirSync(DERIVATIVES_DIR).filter(f => f.endsWith('.webp'));
  console.log(`Found ${files.length} WebP files to upload to R2 bucket '${BUCKET}'...`);

  for (const f of files) {
    const localFilePath = path.join(DERIVATIVES_DIR, f);
    const r2Key = `articles/${ARTICLE_NUMBER}/derivatives/${f}`;
    const uploadCmd = `npx wrangler r2 object put "${BUCKET}/${r2Key}" --file="${localFilePath}" --content-type="image/webp" --remote`;

    process.stdout.write(`   Uploading ${r2Key}... `);
    execSync(uploadCmd, { stdio: 'pipe', cwd: rootDir });
    console.log('✓ OK');
  }

  // Also verify HTTP 200 on live staging
  console.log('\nVerifying live staging URLs...');
  for (const f of files) {
    const url = `${STAGING_HOST}/media/articles/${ARTICLE_NUMBER}/derivatives/${f}`;
    const res = await fetch(url);
    console.log(`   ${f}: HTTP ${res.status} (Content-Type: ${res.headers.get('content-type')})`);
    if (res.status !== 200) {
      throw new Error(`Failed to verify image at ${url}: status ${res.status}`);
    }
  }
  console.log('\n✅ All 5 images verified live on staging R2 edge!');
}

main().catch(err => {
  console.error('Upload failed:', err);
  process.exit(1);
});
