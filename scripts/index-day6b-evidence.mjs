import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const packPath = path.join(rootDir, 'storage/masters/art10036/evidence_pack.json');
const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));

const researchId = pack.evidence_pack_id || 'RES-10036-ROOF-INSULATION';
const topicId = 'TOPIC-DAY6-B';
const canonicalArticleUid = 'artuid_5363653692cfc978';
const researchDomain = 'thermal_acoustic_insulation';
const topicKeywords = JSON.stringify([
  'meredam panas atap spandek',
  'atap spandek',
  'aluminium foil',
  'glasswool',
  'busa PU',
  'insulasi atap'
]);

const evidenceClaimsJson = JSON.stringify(pack.technical_claims);
const sourceReferencesJson = JSON.stringify(pack.sources);
const documentEditionsJson = JSON.stringify(['SNI 03-6389-2000', 'ASHRAE Handbook of Fundamentals']);
const sectionReferencesJson = JSON.stringify(['Insulasi Bangunan Tropis & Akustik Atap']);
const artifactRef = 'storage/masters/art10036/evidence_pack.json';
const reuseHistoryJson = JSON.stringify(['task-hermes-day6-b-10036']);

// Escape single quotes for SQL insertion
function esc(str) {
  return str.replace(/'/g, "''");
}

const sql = `
INSERT INTO research_evidence_packs (
  research_id,
  topic_id,
  canonical_article_uid,
  research_domain,
  topic_keywords,
  evidence_claims_json,
  source_references_json,
  document_editions_json,
  section_references_json,
  source_provenance,
  verified_at,
  freshness_expires_at,
  freshness_status,
  artifact_reference,
  reuse_count,
  reuse_history_json,
  created_at,
  updated_at
) VALUES (
  '${esc(researchId)}',
  '${esc(topicId)}',
  '${esc(canonicalArticleUid)}',
  '${esc(researchDomain)}',
  '${esc(topicKeywords)}',
  '${esc(evidenceClaimsJson)}',
  '${esc(sourceReferencesJson)}',
  '${esc(documentEditionsJson)}',
  '${esc(sectionReferencesJson)}',
  'VERIFIED_PRIMARY',
  CURRENT_TIMESTAMP,
  datetime('now', '+180 days'),
  'FRESH',
  '${esc(artifactRef)}',
  1,
  '${esc(reuseHistoryJson)}',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
) ON CONFLICT(research_id) DO UPDATE SET
  evidence_claims_json = excluded.evidence_claims_json,
  source_references_json = excluded.source_references_json,
  artifact_reference = excluded.artifact_reference,
  reuse_count = research_evidence_packs.reuse_count + 1,
  updated_at = CURRENT_TIMESTAMP;
`;

const tempSql = path.join(rootDir, 'scripts/temp_index_pack.sql');
fs.writeFileSync(tempSql, sql, 'utf8');

console.log('Indexing evidence pack to Staging D1...');
try {
  const out = execFileSync('npx', [
    'wrangler', 'd1', 'execute', 'DB',
    '--env', 'staging', '--remote',
    `--file=${tempSql}`
  ], { encoding: 'utf8', shell: true });

  console.log(out.trim());
  console.log('✅ Evidence pack indexed to Staging D1 successfully!');
} finally {
  if (fs.existsSync(tempSql)) {
    fs.unlinkSync(tempSql);
  }
}
