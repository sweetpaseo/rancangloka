import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const staging = JSON.parse(fs.readFileSync(path.resolve(rootDir, 'storage/masters/audit_staging_articles_dump.json'), 'utf8'));
const prod = JSON.parse(fs.readFileSync(path.resolve(rootDir, 'storage/masters/audit_prod_articles_dump.json'), 'utf8'));

const prodPublished = prod.filter(p => p.status === 'published');
const prodDrafts = prod.filter(p => p.status !== 'published');

const stagingReady = staging.filter(s => [10019, 10020].includes(s.id));
const stagingStubs = staging.filter(s => [10021, 10022, 10023, 10025, 10026].includes(s.id));
const stagingLegacy = staging.filter(s => s.id >= 1 && s.id <= 10);
const stagingDropCeiling = staging.filter(s => s.id === 10027);

console.log('=== AUDIT SUMMARY ===');
console.log('Production Total Rows        :', prod.length);
console.log('Production Live Published     :', prodPublished.length);
console.log('Production Smoke / Draft Stubs:', prodDrafts.length);
console.log('Staging Total Rows           :', staging.length);
console.log('Staging Publication-Ready    :', stagingReady.length, '(IDs:', stagingReady.map(r => r.id).join(', '), ')');
console.log('Staging Incomplete Stubs     :', stagingStubs.length, '(IDs:', stagingStubs.map(r => r.id).join(', '), ')');
console.log('Staging Drop Ceiling Review  :', stagingDropCeiling.length, '(ID 10027)');
console.log('Staging Legacy Smoke Tests   :', stagingLegacy.length);

const calendarMd = fs.readFileSync(path.resolve(rootDir, 'docs/editorial/EDITORIAL_CALENDAR_V3_PILOT.md'), 'utf8');
const topicsMatches = [...calendarMd.matchAll(/#### Topik\s+(\d+)[^\n]*\n-\s+\*\*Judul:\*\*\s+([^\n]+)\n-\s+\*\*Slug:\*\*\s+`([^`]+)`/g)];
console.log('\nTotal Editorial Calendar V3 Pilot Topics:', topicsMatches.length);

const publishedSlugs = new Set(prodPublished.map(p => p.slug));
const readySlugs = new Set(stagingReady.map(r => r.slug));

const unprocessedCalendarTopics = [];
for (const m of topicsMatches) {
  const num = m[1];
  const title = m[2];
  const slug = m[3];
  const isPub = publishedSlugs.has(slug);
  const isReady = readySlugs.has(slug) || slug.includes('meja-dapur'); // Topic 16
  unprocessedCalendarTopics.push({
    topic_number: num,
    title,
    slug,
    status: isPub ? 'PUBLISHED' : (isReady ? 'READY_ON_STAGING' : 'UNPROCESSED_BACKLOG')
  });
}

console.log('Calendar Topic Status Breakdown:');
console.table(unprocessedCalendarTopics);
