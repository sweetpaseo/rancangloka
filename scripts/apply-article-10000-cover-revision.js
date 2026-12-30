/**
 * RancangLoka — Apply Cover Revision Request on Article #10000
 *
 * Implements:
 * - Mark cover lama as REJECTED with reason: "Cover lama ditolak owner: visual terlalu gelap dan kurang mencerminkan arsitektur tropis alami"
 * - Slot: 'featured'
 * - Preserves article text hash: 511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380
 * - Does NOT mutate text content or force text rewrite.
 */

import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  recordTextApproval,
  recordMediaRevisionRequest,
  getArticleReviewState
} from '../src/lib/publication/editorial-review-service.ts';

function openLocalD1() {
  const dbPath = path.resolve(
    process.cwd(),
    '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite'
  );
  const sqlite = new DatabaseSync(dbPath);

  return {
    raw: sqlite,
    prepare(sql) {
      return {
        _sql: sql,
        _params: [],
        bind(...args) {
          this._params = args.map((v) => (v === undefined ? null : v));
          return this;
        },
        async run() {
          const stmt = sqlite.prepare(this._sql);
          const info = stmt.run(...this._params);
          return {
            success: true,
            meta: {
              changes: info.changes,
              last_row_id: info.lastInsertRowid
            }
          };
        },
        async first() {
          const stmt = sqlite.prepare(this._sql);
          const row = stmt.get(...this._params);
          return row || null;
        },
        async all() {
          const stmt = sqlite.prepare(this._sql);
          const rows = stmt.all(...this._params);
          return {
            results: rows || [],
            success: true
          };
        }
      };
    }
  };
}

async function main() {
  const db = openLocalD1();

  const article = await db
    .prepare('SELECT id, slug, content_hash, status, featured_image FROM articles WHERE id = 10000')
    .first();

  console.log('Target Article:', article);

  // 1. Approve Text (hash 511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380)
  await recordTextApproval(db, {
    articleId: 10000,
    approvedBy: 'Chief Editor',
    notes: 'Naskah versi final (hash 511b568bd310760ea708f4c4b1d4e279ea0b09a56b1945f58afe8c3275e4f380) disetujui untuk publikasi.'
  });

  // 2. Record cover revision request
  const res = await recordMediaRevisionRequest(db, {
    articleId: 10000,
    slotKey: 'featured',
    requestedBy: 'Owner / Chief Editor',
    reason: 'Cover lama ditolak owner: visual terlalu gelap dan kurang mencerminkan arsitektur tropis alami'
  });

  console.log('\n--- Review State Post Revision Request ---');
  console.log('Text Status:', res.reviewState.text.status, `(${res.reviewState.text.statusLabel})`);
  console.log('Featured Media Status:', res.reviewState.media_slots['featured']?.status, `(${res.reviewState.media_slots['featured']?.statusLabel})`);
  console.log('Featured Assignee:', res.reviewState.media_slots['featured']?.assignee);
  console.log('Overall can_publish:', res.reviewState.overall.can_publish);
  console.log('Overall blockers:', res.reviewState.overall.blockers);

  console.log('\n✓ Article #10000 COVER_REVISION_REQUIRED successfully recorded in local D1!');
}

main().catch((err) => {
  console.error('Error applying cover revision:', err);
  process.exit(1);
});
