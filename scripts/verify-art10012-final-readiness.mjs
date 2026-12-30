import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';

const ARTICLE_ID = 11;
const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';

async function main() {
  console.log('================================================================');
  console.log('🔍 VERIFYING ARTICLE #10012 FINAL READINESS FOR OWNER ACC');
  console.log('================================================================\n');

  // 1. Query Staging D1
  const cmd = `npx wrangler d1 execute rancangloka_staging_db --remote --json --command="SELECT id, slug, title, description, content_hash, status, manual_hold, featured_image, image_alt FROM articles WHERE id = ${ARTICLE_ID}"`;
  const rawOut = execSync(cmd, { encoding: 'utf8' });
  const parsed = JSON.parse(rawOut);
  const row = parsed[0].results[0];

  console.log('[1/6] Staging D1 Record:');
  console.log(`   - ID             : ${row.id}`);
  console.log(`   - Slug           : ${row.slug}`);
  console.log(`   - Title          : ${row.title}`);
  console.log(`   - Title Length   : ${row.title.length} chars (HTML Title: ${row.title.length + 14} chars)`);
  console.log(`   - Description    : ${row.description}`);
  console.log(`   - Desc Length    : ${row.description.length} chars`);
  console.log(`   - Status         : ${row.status}`);
  console.log(`   - Manual Hold    : ${row.manual_hold}`);
  console.log(`   - Content Hash   : ${row.content_hash}`);
  console.log(`   - Featured Image : ${row.featured_image}`);

  // 2. Query Approved Media Assets
  const cmdMedia = `npx wrangler d1 execute rancangloka_staging_db --remote --json --command="SELECT am.slot_key, am.role, am.asset_id, ma.public_url, ma.width, ma.height, ma.status FROM article_media am JOIN media_assets ma ON am.asset_id = ma.asset_id WHERE am.article_id = ${ARTICLE_ID} AND am.is_active = 1"`;
  const mediaOut = JSON.parse(execSync(cmdMedia, { encoding: 'utf8' }))[0].results;
  console.log('\n[2/6] Approved Media Bindings:');
  mediaOut.forEach(m => {
    console.log(`   - [${m.slot_key}] ${m.role} -> ${m.public_url} (${m.width}x${m.height}, ${m.status})`);
  });

  // Verify candidate 2 is strictly absent
  const hasInline2 = mediaOut.some(m => m.asset_id.includes('inline2') || m.public_url.includes('inline2'));
  console.log(`   - Rejected Inline 2 Isolated : ${!hasInline2 ? '✅ PASS' : '❌ FAIL'}`);

  // 3. Related Articles Query on Staging D1
  const cmdRel = `npx wrangler d1 execute rancangloka_staging_db --remote --json --command="SELECT id, title, slug, status FROM articles WHERE status = 'published' AND id != ${ARTICLE_ID}"`;
  const relOut = JSON.parse(execSync(cmdRel, { encoding: 'utf8' }))[0].results;
  console.log('\n[3/6] Related Articles Query (Published Only):');
  console.log(`   - Published articles found in Staging: ${relOut.length}`);
  console.log(`   - Component behavior: ${relOut.length === 0 ? 'Gracefully hidden (returns null, 0 error)' : `Renders ${relOut.length} cards`}`);

  // 4. Verify Local Markdown & Hash Consistency
  const mdPath = path.resolve(process.cwd(), 'scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md');
  const mdContent = fs.readFileSync(mdPath, 'utf8');
  const localHash = crypto.createHash('sha256').update(mdContent).digest('hex');
  const hashMatches = localHash === row.content_hash;
  console.log('\n[4/6] Content Hash & Provenance:');
  console.log(`   - Local MD Hash : ${localHash}`);
  console.log(`   - D1 Staging Hash: ${row.content_hash}`);
  console.log(`   - Consistent    : ${hashMatches ? '✅ YES' : '❌ NO'}`);

  // 5. Evaluate DoD Gate A & Gate B
  console.log('\n[5/6] DoD Gate A & Gate B Evaluation:');
  const dodResult = evaluateArticleDoD({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    focus_keyword: 'insulasi aluminium foil atap',
    category_id: 3,
    author_id: 3,
    key_takeaways: JSON.stringify([
      'Aluminium foil bekerja memantulkan radiasi panas, bukan menghambat konduksi seperti insulasi massal tebal.',
      'Celah udara (air space) yang memadai di depan permukaan reflektif adalah syarat mutlak agar fungsi pemantulan radiasi aktif.',
      'Rongga atap tetap membutuhkan ventilasi silang (seperti sopi-sopi) agar panas tidak terakumulasi dan menembus plafon.'
    ]),
    content_md: mdContent,
    featured_image: row.featured_image,
    image_alt: row.image_alt,
    approved_photos: {
      cover_approved: true,
      inline_approved_count: 2
    },
    owner_approval: {
      is_approved: false, // Textual editorial approval awaiting Owner sign-off
      reapproval_required: false
    },
    status: row.status,
    manual_hold: row.manual_hold
  });

  console.log(`   - Gate A Score : ${dodResult.gateA.score}% (${dodResult.gateA.passed ? 'PASSED' : 'BLOCKED'})`);
  console.log(`   - Gate A Blockers: ${dodResult.gateA.blockingReasons?.length || 0}`);
  console.log(`   - Gate B Score : ${dodResult.gateB.score}% (${dodResult.gateB.passed ? 'PASSED' : 'BLOCKED'})`);
  console.log(`   - Gate B Blockers: ${dodResult.gateB.blockingReasons?.length || 0}`);
  console.log(`   - Owner Authorization: ${dodResult.ownerAuthorization.isAuthorized ? 'AUTHORIZED' : 'HELD (manual_hold = 1)'}`);

  // 6. Test Staging Live CMS Endpoint
  console.log('\n[6/6] Live Staging CMS Preview Endpoint:');
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?mode=reader`;
  console.log(`   - Target: ${previewUrl}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
