/**
 * scripts/verify-staging-d1-snapshots.mjs
 * Verify all 4 articles and their latest assembled snapshots in Staging D1 using --command.
 */

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function runCommandQuery(sql) {
  // Replace double quotes if any and run wrangler
  const cmd = `npx wrangler d1 execute DB --env staging --remote --json --command="${sql.replace(/"/g, '\\"')}"`;
  const rawOut = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error('No JSON output: ' + rawOut);
  }
  const parsed = JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1));
  return parsed[0]?.results || [];
}

console.log('Querying articles from Staging D1...');
const articles = runCommandQuery(`SELECT id, title, slug, status, manual_hold, manual_hold_reason, LENGTH(content_md) AS md_length, LENGTH(content_html) AS html_length, featured_image, image_alt FROM articles WHERE id IN (10030, 10031, 10032, 10033) ORDER BY id ASC;`);

console.log(`\n================================================================`);
console.log(`📋 STAGING D1 ARTICLES TABLE (${articles.length} records)`);
console.log(`================================================================`);
for (const r of articles) {
  console.log(`ID            : ${r.id}`);
  console.log(`Title         : ${r.title}`);
  console.log(`Slug          : ${r.slug}`);
  console.log(`Status        : ${r.status}`);
  console.log(`Manual Hold   : ${r.manual_hold} (${r.manual_hold_reason})`);
  console.log(`MD Length     : ${r.md_length} chars`);
  console.log(`HTML Length   : ${r.html_length} chars`);
  console.log(`Featured Image: ${r.featured_image}`);
  console.log(`Image Alt     : ${r.image_alt}`);
  console.log(`----------------------------------------------------------------`);
}

console.log('\nQuerying snapshots from Staging D1...');
const snapshots = runCommandQuery(`SELECT snapshot_id, article_id, snapshot_version, is_active, assembly_hash, LENGTH(assembled_md) AS assembled_md_length, LENGTH(assembled_html) AS assembled_html_length, visual_manifest_json, created_at FROM article_snapshots WHERE article_id IN (10030, 10031, 10032, 10033) ORDER BY article_id ASC, snapshot_version DESC;`);

console.log(`\n================================================================`);
console.log(`📸 STAGING D1 ARTICLE_SNAPSHOTS TABLE (${snapshots.length} records)`);
console.log(`================================================================`);
for (const s of snapshots) {
  console.log(`Article ID    : ${s.article_id} (Snapshot: ${s.snapshot_id}, Active: ${s.is_active})`);
  console.log(`Assembled MD  : ${s.assembled_md_length} chars | HTML: ${s.assembled_html_length} chars`);
  console.log(`Hash          : ${s.assembly_hash}`);
  try {
    const v = JSON.parse(s.visual_manifest_json || '{}');
    const items = v.items || v.slots || [];
    console.log(`Visual Items  : ${items.length} items`);
    for (const it of items) {
      console.log(`   * [${it.slot_key || it.slot_id || it.id}] ${it.storage_key || it.r2_key || it.url}`);
    }
  } catch (e) {
    console.log(`Visual Manifest parse error: ${e.message}`);
  }
  console.log(`----------------------------------------------------------------`);
}
