/**
 * scripts/reconcile-staging-d1.mjs
 * Generates and applies idempotent UTLIS-V1 reconciliation SQL to remote Staging D1.
 * Strictly targets Staging D1 (DB 9e889739-0488-4667-8de8-5a731a0ae5b0).
 * ZERO mutations to Production.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { APPROVED_EDITORIAL_BACKLOG } from '../src/lib/editorial/content-strategy-center.ts';
import { isTestFixtureTitleOrSlug } from '../src/lib/editorial/topic-registry-service.ts';
import { slugifyText } from '../src/lib/seo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function sqlEscape(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function main() {
  console.log('🔄 Preparing Remote Staging D1 UTLIS-V1 Reconciliation SQL...\n');

  const prodFile = path.join(rootDir, 'state/staging/prod_live_inventory_readonly_20261126.json');
  const stagingFile = path.join(rootDir, 'state/staging/staging_live_inventory_backup_20261126.json');

  const rawProd = JSON.parse(fs.readFileSync(prodFile, 'utf8'));
  const rawStaging = JSON.parse(fs.readFileSync(stagingFile, 'utf8'));

  const prodArticles = Array.isArray(rawProd) && rawProd[0]?.results ? rawProd[0].results : rawProd;
  const stagingArticles = Array.isArray(rawStaging) && rawStaging[0]?.results ? rawStaging[0].results : rawStaging;

  console.log(`Loaded ${prodArticles.length} production articles (read-only snapshot)`);
  console.log(`Loaded ${stagingArticles.length} staging articles (staging snapshot)`);

  const statements = [];
  statements.push('-- UTLIS-V1 Staging Reconciliation Migration');
  statements.push('-- Target: Staging D1 (9e889739-0488-4667-8de8-5a731a0ae5b0)');
  statements.push('-- Generated at: ' + new Date().toISOString() + '\n');

  // 1. Map articles by canonical slug
  const bySlug = new Map();
  for (const a of prodArticles) {
    const s = slugifyText(a.slug || a.title);
    const existing = bySlug.get(s) || {};
    existing.prod = a;
    bySlug.set(s, existing);
  }

  for (const a of stagingArticles) {
    const s = slugifyText(a.slug || a.title);
    const existing = bySlug.get(s) || {};
    existing.staging = a;
    bySlug.set(s, existing);
  }

  // Track seen (canonical_topic_key, angle_key) pairs to guarantee unique constraint
  const seenTopicAngles = new Set();
  const nowIso = new Date().toISOString();
  let fixtureCount = 0;

  // Map staging ID and prod ID to topic_id
  const stagingIdToTopicId = new Map();
  const prodIdToTopicId = new Map();

  // Process articles from existing corpus
  for (const [slug, pair] of bySlug.entries()) {
    const primary = pair.prod || pair.staging;
    const isFixture = isTestFixtureTitleOrSlug(primary.title, slug) ? 1 : 0;
    if (isFixture) fixtureCount++;

    const uid = `artuid_${crypto.createHash('sha256').update(slug).digest('hex').slice(0, 16)}`;
    const matchedBacklog = APPROVED_EDITORIAL_BACKLOG.find((b) => slugifyText(b.slug || b.title) === slug);
    const topicId = matchedBacklog?.topicId || `TOPIC-ART-${primary.id}`;
    
    if (pair.staging?.id) stagingIdToTopicId.set(pair.staging.id, topicId);
    if (pair.prod?.id) prodIdToTopicId.set(pair.prod.id, topicId);
    
    let canonicalKey = slugifyText(primary.focus_keyword || slug);
    if (!canonicalKey) canonicalKey = slug;

    let angleKey = matchedBacklog?.topicId === 'TOPIC-DAY4-A' ? 'primary' : 'primary';
    let pairKey = `${canonicalKey}:::${angleKey}`;
    if (seenTopicAngles.has(pairKey)) {
      angleKey = `art_${primary.id}`;
      pairKey = `${canonicalKey}:::${angleKey}`;
    }
    seenTopicAngles.add(pairKey);

    let articleStatus = 'draft';
    let lifecycleStatus = 'EDITORIAL_REVIEW';
    let envScope = 'staging';

    if (pair.prod?.status === 'published') {
      articleStatus = 'published';
      lifecycleStatus = 'PUBLISHED';
      envScope = 'production';
    } else if (pair.staging) {
      articleStatus = 'staged';
      lifecycleStatus = 'STAGED_IN_REVIEW';
      envScope = 'staging';
    }

    if (topicId === 'TOPIC-DAY4-A') {
      lifecycleStatus = 'STAGED_IN_REVIEW';
    }

    if (isFixture) {
      envScope = 'fixture';
    }

    const syncStatus = pair.prod && pair.staging
      ? 'SYNCED'
      : pair.prod
      ? 'PRODUCTION_ONLY'
      : 'STAGING_ONLY';

    const pubUrl = pair.prod?.status === 'published' ? `https://rancangloka.com/${slug}` : null;

    // Insert or update editorial_topics
    statements.push(`
INSERT INTO editorial_topics (
  topic_id, canonical_topic_key, angle_key, angle_index, category_id,
  topic_family, candidate_title, canonical_slug, focus_keyword,
  supporting_keywords_json, search_intent, content_angle, seasonality,
  estimated_word_count, discovery_source, proposing_staff,
  epis_score, priority_rank, lifecycle_status,
  related_article_id, canonical_article_uid, published_url,
  environment_scope, is_test_fixture, decision_summary, updated_at
) VALUES (
  ${sqlEscape(topicId)}, ${sqlEscape(canonicalKey)}, ${sqlEscape(angleKey)}, 1, ${sqlEscape(primary.category_id || 1)},
  ${sqlEscape(matchedBacklog?.topicFamily || null)}, ${sqlEscape(primary.title)}, ${sqlEscape(slug)}, ${sqlEscape(primary.focus_keyword || slug.replace(/-/g, ' '))},
  '[]', 'Informational', 'Panduan Praktis Rumah Tropis', 'EVERGREEN',
  1350, ${sqlEscape(matchedBacklog ? 'MAYA_STRATEGY' : 'EXISTING_CORPUS_RECONCILIATION')}, 'maya',
  ${matchedBacklog?.topicId === 'TOPIC-DAY4-LIFESTYLE' ? 94 : 50}, 1, ${sqlEscape(lifecycleStatus)},
  ${sqlEscape(pair.staging?.id ?? pair.prod?.id ?? null)}, ${sqlEscape(uid)}, ${sqlEscape(pubUrl)},
  ${sqlEscape(envScope)}, ${isFixture}, 'Reconciled from corpus snapshot', CURRENT_TIMESTAMP
) ON CONFLICT(topic_id) DO UPDATE SET
  category_id = excluded.category_id,
  canonical_topic_key = excluded.canonical_topic_key,
  angle_key = excluded.angle_key,
  candidate_title = excluded.candidate_title,
  canonical_slug = excluded.canonical_slug,
  focus_keyword = excluded.focus_keyword,
  lifecycle_status = excluded.lifecycle_status,
  related_article_id = excluded.related_article_id,
  canonical_article_uid = excluded.canonical_article_uid,
  published_url = excluded.published_url,
  environment_scope = excluded.environment_scope,
  is_test_fixture = excluded.is_test_fixture,
  updated_at = CURRENT_TIMESTAMP;
`);

    // Insert or update global_article_identity_map
    statements.push(`
INSERT INTO global_article_identity_map (
  canonical_article_uid, topic_id, angle_key, canonical_slug, title,
  focus_keyword, category_id, topic_family, staging_article_id,
  production_article_id, published_url, article_status, is_test_fixture,
  environment_freshness_at, sync_status, lineage_proof_json, updated_at
) VALUES (
  ${sqlEscape(uid)}, ${sqlEscape(topicId)}, ${sqlEscape(angleKey)}, ${sqlEscape(slug)}, ${sqlEscape(primary.title)},
  ${sqlEscape(primary.focus_keyword || null)}, ${sqlEscape(primary.category_id || 1)}, ${sqlEscape(matchedBacklog?.topicFamily || null)},
  ${sqlEscape(pair.staging?.id ?? null)}, ${sqlEscape(pair.prod?.id ?? null)}, ${sqlEscape(pubUrl)},
  ${sqlEscape(articleStatus)}, ${isFixture}, ${sqlEscape(nowIso)}, ${sqlEscape(syncStatus)},
  ${sqlEscape(JSON.stringify({ reconciled_by: 'utlis_reconciler', staging_id: pair.staging?.id ?? null, prod_id: pair.prod?.id ?? null }))}, CURRENT_TIMESTAMP
) ON CONFLICT(canonical_slug) DO UPDATE SET
  topic_id = COALESCE(excluded.topic_id, global_article_identity_map.topic_id),
  staging_article_id = COALESCE(excluded.staging_article_id, global_article_identity_map.staging_article_id),
  production_article_id = COALESCE(excluded.production_article_id, global_article_identity_map.production_article_id),
  published_url = COALESCE(excluded.published_url, global_article_identity_map.published_url),
  article_status = excluded.article_status,
  environment_freshness_at = excluded.environment_freshness_at,
  sync_status = excluded.sync_status,
  lineage_proof_json = excluded.lineage_proof_json,
  updated_at = CURRENT_TIMESTAMP;
`);
  }

  // 2. Insert Backlog Topics that are NOT yet existing articles (TOPIC-DAY4-LIFESTYLE, TOPIC-DAY6-A)
  for (const b of APPROVED_EDITORIAL_BACKLOG) {
    const slug = slugifyText(b.slug || b.title);
    if (bySlug.has(slug)) {
      continue; // Already processed above with accurate article binding
    }

    let canonicalKey = slugifyText(b.focusKeyword || b.title);
    let angleKey = 'primary';
    let status = 'READY_FOR_RESEARCH';
    let decisionReason = 'Strategic candidate approved in backlog';

    if (b.topicId === 'TOPIC-DAY6-A') {
      status = 'BLOCKED';
      angleKey = 'duplicate_hold';
      decisionReason = 'Konflik duplikasi semantik/keyword dengan artikel ventilasi silang existing (Prod ID #6: Rekayasa Ventilasi Silang Alami)';
    } else if (b.topicId === 'TOPIC-DAY4-LIFESTYLE') {
      status = 'PRIORITIZED';
      angleKey = 'primary';
      decisionReason = 'Prioritas darurat kategori Gaya Hidup & Hunian (0 live articles, EPIS 94.0)';
    }

    let pairKey = `${canonicalKey}:::${angleKey}`;
    if (seenTopicAngles.has(pairKey)) {
      angleKey = `cand_${b.topicId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    }
    seenTopicAngles.add(`${canonicalKey}:::${angleKey}`);

    statements.push(`
INSERT INTO editorial_topics (
  topic_id, canonical_topic_key, angle_key, angle_index, category_id,
  topic_family, candidate_title, canonical_slug, focus_keyword,
  supporting_keywords_json, search_intent, content_angle, seasonality,
  estimated_word_count, discovery_source, proposing_staff,
  epis_score, priority_rank, lifecycle_status,
  environment_scope, is_test_fixture, decision_summary, updated_at
) VALUES (
  ${sqlEscape(b.topicId)}, ${sqlEscape(canonicalKey)}, ${sqlEscape(angleKey)}, 1, ${sqlEscape(b.categoryId)},
  ${sqlEscape(b.topicFamily || null)}, ${sqlEscape(b.title)}, ${sqlEscape(slug)}, ${sqlEscape(b.focusKeyword)},
  '[]', ${sqlEscape(b.intentType || 'Informational')}, ${sqlEscape(b.archetype || 'Panduan Praktis')}, ${sqlEscape(b.seasonality || 'EVERGREEN')},
  ${sqlEscape(b.estimatedWordCount || 1350)}, 'MAYA_STRATEGY', 'maya',
  ${b.topicId === 'TOPIC-DAY4-LIFESTYLE' ? 94 : 60}, 1, ${sqlEscape(status)},
  'staging', 0, ${sqlEscape(decisionReason)}, CURRENT_TIMESTAMP
) ON CONFLICT(topic_id) DO UPDATE SET
  category_id = excluded.category_id,
  canonical_topic_key = excluded.canonical_topic_key,
  angle_key = excluded.angle_key,
  candidate_title = excluded.candidate_title,
  canonical_slug = excluded.canonical_slug,
  focus_keyword = excluded.focus_keyword,
  lifecycle_status = excluded.lifecycle_status,
  epis_score = excluded.epis_score,
  decision_summary = excluded.decision_summary,
  updated_at = CURRENT_TIMESTAMP;

INSERT INTO topic_decision_history (
  decision_id, topic_id, previous_status, new_status, actor, reason, override_flag, metadata_json
) VALUES (
  ${sqlEscape('tdec_' + Date.now().toString(36) + '_' + crypto.randomBytes(4).toString('hex'))},
  ${sqlEscape(b.topicId)}, NULL, ${sqlEscape(status)}, 'maya', ${sqlEscape(decisionReason)}, 0,
  ${sqlEscape(JSON.stringify({ source: 'UTLIS-V1 Reconciliation' }))}
);
`);
  }

  // 3. Index Research Evidence Packs
  const packDirs = [
    { artId: 10034, domain: 'EXTERIOR_PERMEABLE_DRAINAGE', keywords: 'patio kerikil, geotekstil, resapan air hujan, sni 03-2453-2002' },
    { artId: 10033, domain: 'FURNITURE_STRUCTURE', keywords: 'sofa ruang keluarga, busa densitas tinggi, kayu solid' },
    { artId: 10032, domain: 'INTERIOR_FINISH', keywords: 'color drenching, cat dinding, plafon' },
    { artId: 10031, domain: 'LIGHTING_DESIGN', keywords: 'layering pencahayaan, ambient task accent' },
    { artId: 10030, domain: 'HOME_SECURITY', keywords: 'smart lock pintu depan, silinder mekanis' },
    { artId: 10029, domain: 'KITCHEN_RENOVATION', keywords: 'renovasi kabinet dapur, hpl, engsel soft close' },
    { artId: 10028, domain: 'INTERIOR_STYLE', keywords: 'desain interior japandi, wabi sabi, hygge' },
    { artId: 10020, domain: 'COUNTERTOP_MATERIAL', keywords: 'meja dapur granit marmer quartz' }
  ];

  for (const pd of packDirs) {
    const epPath = path.join(rootDir, `storage/masters/art${pd.artId}/evidence_pack.json`);
    if (fs.existsSync(epPath)) {
      try {
        const epData = JSON.parse(fs.readFileSync(epPath, 'utf8'));
        const researchId = `RES-${pd.artId}-${slugifyText(pd.domain).slice(0, 16).toUpperCase()}`;
        const relPath = `storage/masters/art${pd.artId}/evidence_pack.json`;
        const claims = (epData.claim_inventory || epData.author_safe_claims || []).slice(0, 15);
        const sources = (epData.primary_sources || []).slice(0, 10);
        const boundTopicId = stagingIdToTopicId.get(pd.artId) || prodIdToTopicId.get(pd.artId) || (pd.artId === 10034 ? 'TOPIC-DAY4-A' : `TOPIC-ART-${pd.artId}`);

        statements.push(`
INSERT INTO research_evidence_packs (
  research_id, topic_id, research_domain, topic_keywords,
  evidence_claims_json, source_references_json, document_editions_json,
  section_references_json, source_provenance, verified_at,
  freshness_expires_at, freshness_status, artifact_reference,
  reuse_count, reuse_history_json, updated_at
) VALUES (
  ${sqlEscape(researchId)}, ${sqlEscape(boundTopicId)}, ${sqlEscape(pd.domain)}, ${sqlEscape(pd.keywords)},
  ${sqlEscape(JSON.stringify(claims))}, ${sqlEscape(JSON.stringify(sources))}, '[]', '[]',
  'VERIFIED_PRIMARY', ${sqlEscape(nowIso)}, ${sqlEscape(new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString())},
  'FRESH', ${sqlEscape(relPath)}, 0, '[]', CURRENT_TIMESTAMP
) ON CONFLICT(research_id) DO UPDATE SET
  topic_id = excluded.topic_id,
  research_domain = excluded.research_domain,
  topic_keywords = excluded.topic_keywords,
  evidence_claims_json = excluded.evidence_claims_json,
  source_references_json = excluded.source_references_json,
  artifact_reference = excluded.artifact_reference,
  freshness_status = excluded.freshness_status,
  updated_at = CURRENT_TIMESTAMP;
`);
      } catch (err) {
        console.warn(`Could not parse evidence pack for art${pd.artId}:`, err.message);
      }
    }
  }

  const outSqlPath = path.join(rootDir, 'state/staging/reconcile_staging_d1.sql');
  fs.writeFileSync(outSqlPath, statements.join('\n'), 'utf8');
  console.log(`Generated SQL file at: ${outSqlPath}`);
  console.log(`Total Statements: ${statements.length}`);
  console.log(`Unique (topic_key, angle_key) registered: ${seenTopicAngles.size}`);
  console.log(`Fixtures identified & isolated: ${fixtureCount}`);
}

main().catch((err) => {
  console.error('Failed to prepare reconciliation SQL:', err);
  process.exit(1);
});
