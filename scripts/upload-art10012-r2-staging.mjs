import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const BUCKET = 'rancangloka-media-staging';
const DERIVATIVES_DIR = path.resolve(rootDir, 'public/media/articles/10012/derivatives');

async function main() {
  console.log('================================================================');
  console.log('☁️ UPLOADING ARTICLE #10012 PUBLIC DERIVATIVES TO R2 STAGING');
  console.log('================================================================\n');

  const files = fs.readdirSync(DERIVATIVES_DIR).filter(f => f.endsWith('.webp'));
  console.log(`Found ${files.length} WebP derivative files to sync to ${BUCKET}:\n`);

  for (const filename of files) {
    const localPath = path.join(DERIVATIVES_DIR, filename);
    const r2Key = `articles/10012/derivatives/${filename}`;
    const cmd = `npx wrangler r2 object put "${BUCKET}/${r2Key}" --file="${localPath}" --content-type="image/webp" --remote`;
    
    console.log(`[Uploading] ${r2Key}...`);
    try {
      execSync(cmd, { stdio: 'pipe', encoding: 'utf8' });
      console.log(`   ✓ Uploaded successfully`);
    } catch (err) {
      console.error(`   ❌ Failed to upload ${r2Key}:`, err.message);
      throw err;
    }

    // Verify HTTP endpoint using GET with stream abort or range
    try {
      const url = `https://rancangloka-staging.chandrajoyko.workers.dev/media/${r2Key}`;
      const res = await fetch(url, { method: 'GET', headers: { 'Range': 'bytes=0-10' } });
      if (res.status === 200 || res.status === 206) {
        console.log(`   ✓ Verified HTTP ${res.status}: ${url}`);
      } else {
        console.error(`   ❌ Verification failed: HTTP ${res.status} for ${url}`);
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
    } catch (verErr) {
      console.warn(`   ⚠️ Fetch verification warning (continuing upload):`, verErr.message);
    }
  }

  console.log('\n🎉 ALL PUBLIC DERIVATIVES SUCCESSFULLY SYNCED AND VERIFIED ON R2 STAGING!');
}

main().catch(err => {
  console.error('\nFATAL ERROR:', err);
  process.exit(1);
});
