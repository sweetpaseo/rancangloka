/**
 * CLI Auto-Linker for RancangLoka Semantic Internal Link Engine (INTERNAL-LINK-ENGINE-1)
 * Uses autoLinkArticlePlaneA() to wire bidirectional PLANE_A_DYNAMIC semantic links
 * for newly uploaded Gravy articles or across existing published/scheduled backlog.
 *
 * Usage:
 *   node scripts/auto-link-articles.mjs --slug <slug> [--dry-run]
 *   node scripts/auto-link-articles.mjs --id <id> [--dry-run]
 *   node scripts/auto-link-articles.mjs --all [--published-only] [--dry-run]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { autoLinkArticlePlaneA } from '../src/lib/internal-link/index.ts';

function parseArgs(argv) {
  const opts = {
    slug: null,
    id: null,
    all: false,
    publishedOnly: false,
    dryRun: false,
    verbose: false,
    minConfidence: 0.78,
    maxForward: 3,
    maxBacklinks: 3
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--slug') opts.slug = argv[++i];
    else if (a === '--id') opts.id = Number(argv[++i]);
    else if (a === '--all') opts.all = true;
    else if (a === '--published-only') opts.publishedOnly = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--verbose') opts.verbose = true;
    else if (a === '--min-confidence') opts.minConfidence = Number(argv[++i]);
    else if (a === '--max-forward') opts.maxForward = Number(argv[++i]);
    else if (a === '--max-backlinks') opts.maxBacklinks = Number(argv[++i]);
  }
  return opts;
}

function queryD1Json(sql) {
  const oneLineSql = sql.replace(/\s+/g, ' ').trim().replace(/"/g, '\\"');
  const raw = execSync(`npx wrangler d1 execute rancangloka_db --remote --command "${oneLineSql}" --json`, {
    cwd: process.cwd(),
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024
  });
  const jsonStart = raw.indexOf('[');
  if (jsonStart < 0) throw new Error(`Wrangler JSON output missing array: ${raw.slice(0, 200)}`);
  const parsed = JSON.parse(raw.slice(jsonStart));
  return parsed?.[0]?.results || [];
}

/**
 * In-memory D1 shim backed by live snapshot + collected INSERT statements so
 * batch auto-linking runs in one remote D1 transaction/file instead of N CLI spawns.
 */
function createSnapshotDb(articles, existingLinks) {
  const linkRows = [...existingLinks];
  const pendingInserts = [];
  let nextId = linkRows.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;

  return {
    pendingInserts,
    prepare(sql) {
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async all() {
          const norm = sql.replace(/\s+/g, ' ').trim();
          if (norm.includes('FROM articles')) {
            const excludeId = params[0];
            const includeScheduled = norm.includes("'scheduled'");
            const rows = articles.filter(
              (a) => a.id !== excludeId && (includeScheduled ? (a.status === 'published' || a.status === 'scheduled') : a.status === 'published')
            );
            return { results: rows };
          }
          if (norm.includes('FROM article_internal_links')) {
            const idA = params[0];
            const idB = params[1] ?? params[0];
            const rows = linkRows.filter(
              (l) => l.placement_plane === 'PLANE_A_DYNAMIC' && (l.source_article_id === idA || l.target_article_id === idB)
            );
            return { results: rows };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('INSERT INTO article_internal_links')) {
            const [
              source_article_id,
              target_article_id,
              relationship_type,
              reader_reason,
              placement_plane,
              anchor_text,
              confidence_score,
              status,
              source_content_hash
            ] = params;
            const dup = linkRows.some(
              (l) =>
                l.source_article_id === source_article_id &&
                l.target_article_id === target_article_id &&
                l.placement_plane === placement_plane
            );
            if (dup) {
              throw new Error('UNIQUE constraint failed');
            }
            const id = nextId++;
            const row = {
              id,
              source_article_id,
              target_article_id,
              relationship_type,
              reader_reason,
              placement_plane,
              anchor_text,
              confidence_score,
              status,
              source_content_hash
            };
            linkRows.push(row);
            pendingInserts.push(row);
            return { meta: { last_row_id: id, changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
      };
      return stmt;
    }
  };
}

const escSql = (s) => String(s ?? '').replace(/'/g, "''");

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.slug && !opts.id && !opts.all) {
    console.error('Usage: node scripts/auto-link-articles.mjs (--slug <slug> | --id <id> | --all) [--dry-run] [--published-only]');
    process.exit(1);
  }

  const articles = queryD1Json(`
    SELECT id, title, slug, focus_keyword, category_id, description, pillar_role, status, published_at
    FROM articles
    WHERE status IN ('published', 'scheduled', 'draft')
    ORDER BY id ASC
  `);

  const candidatePoolArticles = articles.filter((a) => a.status === 'published' || a.status === 'scheduled');

  const existingLinks = queryD1Json(`
    SELECT id, source_article_id, target_article_id, relationship_type, placement_plane, confidence_score, status
    FROM article_internal_links
    WHERE placement_plane = 'PLANE_A_DYNAMIC'
  `);

  let targets = [];
  if (opts.slug) {
    targets = articles.filter((a) => a.slug === opts.slug);
  } else if (opts.id) {
    targets = articles.filter((a) => a.id === opts.id);
  } else if (opts.all) {
    targets = opts.publishedOnly ? candidatePoolArticles.filter((a) => a.status === 'published') : candidatePoolArticles;
  }

  if (targets.length === 0) {
    console.error('No matching target articles found in D1.');
    process.exit(1);
  }

  const db = createSnapshotDb(candidatePoolArticles, existingLinks);
  let totalPlanned = 0;
  let totalQuarantinedSkipped = 0;
  let totalBelowThreshold = 0;

  for (const target of targets) {
    const res = await autoLinkArticlePlaneA(db, target, {
      minConfidence: opts.minConfidence,
      maxForward: opts.maxForward,
      maxBacklinks: opts.maxBacklinks,
      includeScheduled: !opts.publishedOnly,
      dryRun: false,
      reviewer: 'INTERNAL-LINK-AUTO'
    });
    totalPlanned += res.inserted;
    totalQuarantinedSkipped += res.quarantined_skipped;
    totalBelowThreshold += res.below_threshold;

    if (opts.verbose || !opts.all) {
      console.log(`[auto-link] #${target.id} (${target.status}) ${target.slug} -> +${res.inserted} links (existing skipped=${res.skipped_existing}, below=${res.below_threshold})`);
      for (const p of res.planned) {
        console.log(`   ${p.direction} ${p.source_article_id} -> ${p.target_article_id} [${p.relationship_type} score=${p.confidence_score}] ${p.reader_reason}`);
      }
    }
  }

  console.log(`Summary: targets=${targets.length}, new_links=${totalPlanned}, quarantined_skipped=${totalQuarantinedSkipped}, below_threshold=${totalBelowThreshold}, dryRun=${opts.dryRun}`);

  if (opts.dryRun || db.pendingInserts.length === 0) {
    return;
  }

  const stmts = db.pendingInserts.map((r) => `INSERT OR IGNORE INTO article_internal_links (
  source_article_id, target_article_id, relationship_type, reader_reason,
  placement_plane, anchor_text, confidence_score, status, source_content_hash,
  created_at, reviewed_at, reviewed_by
) VALUES (
  ${Number(r.source_article_id)},
  ${Number(r.target_article_id)},
  '${escSql(r.relationship_type)}',
  '${escSql(r.reader_reason)}',
  'PLANE_A_DYNAMIC',
  NULL,
  ${Number(r.confidence_score)},
  'ACTIVE',
  NULL,
  datetime('now'),
  datetime('now'),
  'INTERNAL-LINK-AUTO'
);`);

  const tmpBatch = path.join(os.tmpdir(), `rl_autolink_${Date.now()}.sql`);
  fs.writeFileSync(tmpBatch, stmts.join('\n'), 'utf8');
  try {
    execSync(`npx wrangler d1 execute rancangloka_db --remote --file="${tmpBatch}"`, {
      cwd: process.cwd(),
      stdio: 'inherit'
    });
    console.log(`COMMITTED ${db.pendingInserts.length} PLANE_A_DYNAMIC ACTIVE links to rancangloka_db.`);
  } finally {
    try { fs.unlinkSync(tmpBatch); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
