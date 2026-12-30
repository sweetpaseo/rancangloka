/**
 * scripts/investigate-art10030-remediation.mjs
 * Complete forensic investigation into Article #10030 visuals and remediation integrity.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const masterDir = path.resolve(rootDir, 'storage/masters/art10030');
const STAGING_ORIGIN = 'https://rancangloka-staging.chandrajoyko.workers.dev';

console.log('================================================================');
console.log('🔍 FORENSIC INVESTIGATION: ARTICLE #10030 VISUAL REMEDIATION');
console.log('================================================================\n');

// 1. Check Master PNG Files
console.log('--- 1. MASTER PNG FILES IN storage/masters/art10030 ---');
const pngFiles = fs.readdirSync(masterDir).filter(f => f.endsWith('.png'));
const masterHashes = {};
for (const f of pngFiles) {
  const p = path.join(masterDir, f);
  const buf = fs.readFileSync(p);
  const stat = fs.statSync(p);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  masterHashes[f] = sha;
  console.log(`* ${f.padEnd(42)}: ${stat.size.toString().padStart(8)} bytes | mtime: ${stat.mtime.toISOString()} | SHA-256: ${sha.slice(0, 16)}...`);
}

// Compare inline1 original vs v2
console.log('\n--- 2. COMPARING INLINE 1 & INLINE 3 (ORIGINAL VS V2) ---');
console.log(`inline1 original == v2? : ${masterHashes['cand_10030_kling_inline1_mortise.png'] === masterHashes['cand_10030_kling_inline1_mortise_v2.png'] ? '⚠️ IDENTICAL HASH' : '✅ DIFFERENT (New binary generated)'}`);
console.log(`inline3 original == v2? : ${masterHashes['cand_10030_kling_inline3_battery.png'] === masterHashes['cand_10030_kling_inline3_battery_v2.png'] ? '⚠️ IDENTICAL HASH' : '✅ DIFFERENT (New binary generated)'}`);

// 2. Fetch actual derivatives currently served by staging worker
console.log('\n--- 3. CHECKING DERIVATIVES SERVED ON STAGING ENDPOINTS ---');
const derivativesToCheck = [
  'art10030_cover_hero_1200w.webp',
  'art10030_inline_1_mortise_cylinder_1200w.webp',
  'art10030_inline_2_biometric_sensor_1200w.webp',
  'art10030_inline_3_battery_emergency_port_1200w.webp',
  'art10030_inline_4_door_weather_protection_1200w.webp'
];

for (const d of derivativesToCheck) {
  const url = `${STAGING_ORIGIN}/media/articles/10030/derivatives/${d}`;
  try {
    const res = await fetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    const etag = res.headers.get('etag');
    const lastMod = res.headers.get('last-modified');
    const cfCache = res.headers.get('cf-cache-status');
    console.log(`* ${d.padEnd(50)}: ${res.status} | ${buf.length.toString().padStart(7)} bytes | SHA: ${sha.slice(0, 16)}... | CF-Cache: ${cfCache || 'none'} | ETag: ${etag || 'none'}`);
  } catch (e) {
    console.log(`* ${d}: ERR ${e.message}`);
  }
}

// 3. Check Staging D1 Record for #10030
console.log('\n--- 4. STAGING D1 CONTENT CHECK FOR #10030 ---');
function runD1Query(sql) {
  const cmd = `npx wrangler d1 execute DB --env staging --remote --json --command="${sql.replace(/"/g, '\\"')}"`;
  const rawOut = execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  const jsonStart = rawOut.indexOf('[');
  const jsonEnd = rawOut.lastIndexOf(']');
  if (jsonStart === -1 || jsonEnd === -1) throw new Error('No JSON output: ' + rawOut);
  return JSON.parse(rawOut.slice(jsonStart, jsonEnd + 1))[0]?.results || [];
}

const d1Rows = runD1Query(`SELECT id, title, slug, status, manual_hold, manual_hold_reason, featured_image, image_alt, content_html FROM articles WHERE id = 10030;`);
const row = d1Rows[0];
if (row) {
  console.log(`ID            : ${row.id}`);
  console.log(`Title         : ${row.title}`);
  console.log(`Featured Image: ${row.featured_image}`);
  console.log(`Hold Reason   : ${row.manual_hold_reason}`);
  
  // Extract all img tags from content_html
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*alt=["']([^"']*)["'][^>]*>/gi;
  let m;
  console.log('\nImages bound in content_html:');
  while ((m = imgRegex.exec(row.content_html)) !== null) {
    console.log(`   * src: ${m[1]}`);
    console.log(`     alt: ${m[2].slice(0, 80)}...`);
  }
}

// 4. Inspect Prompts used for Original vs V2
console.log('\n--- 5. PROMPT ANALYSIS: ORIGINAL VS V2 ---');
console.log('Inspecting prompts in scripts/remediate-article-10030-visuals.mjs vs execute-article-10030-pipeline.mjs:');
const remScript = fs.readFileSync(path.resolve(rootDir, 'scripts/remediate-article-10030-visuals.mjs'), 'utf8');
const execScript = fs.readFileSync(path.resolve(rootDir, 'scripts/execute-article-10030-pipeline.mjs'), 'utf8');

function extractPrompt(content, slotKey) {
  const idx = content.indexOf(`slot_key: '${slotKey}'`);
  if (idx === -1) return 'NOT FOUND';
  const promptIdx = content.indexOf('prompt:', idx);
  if (promptIdx === -1) return 'NO PROMPT';
  const startQuote = content.indexOf('`', promptIdx);
  const endQuote = content.indexOf('`', startQuote + 1);
  return content.slice(startQuote + 1, endQuote).trim();
}

console.log('\n[COVER HERO - ORIGINAL]:');
console.log(extractPrompt(execScript, 'cover_hero'));

console.log('\n[INLINE 1 - ORIGINAL]:');
console.log(extractPrompt(execScript, 'inline_1_mortise_cylinder'));

console.log('\n[INLINE 1 - V2 REMEDIATED]:');
console.log(extractPrompt(remScript, 'inline_1_mortise_cylinder'));

console.log('\n[INLINE 3 - ORIGINAL]:');
console.log(extractPrompt(execScript, 'inline_3_battery_emergency_port'));

console.log('\n[INLINE 3 - V2 REMEDIATED]:');
console.log(extractPrompt(remScript, 'inline_3_battery_emergency_port'));
