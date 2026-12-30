import { getArticleReviewState } from '../src/lib/publication/editorial-review-service.ts';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const d1Path = path.resolve(__dirname, '../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');
const sqlite = new DatabaseSync(d1Path);

const db = {
  prepare: (query) => {
    const stmt = sqlite.prepare(query);
    return {
      bind: (...params) => ({
        first: async () => stmt.get(...params),
        all: async () => ({ results: stmt.all(...params) }),
        run: async () => stmt.run(...params)
      })
    };
  }
};

const state = await getArticleReviewState(db, 10000);
console.log('=== REVIEW STATE POST-CORRECTION ===');
console.log('Text Status:', state.text.status, '| Label:', state.text.statusLabel);
console.log('Text Approved By:', state.text.approved_by, '| At:', state.text.approved_at);
console.log('\nMedia Slots:');
for (const [k, s] of Object.entries(state.media_slots)) {
  console.log(`- [${k}] Status: ${s.status} (${s.statusLabel}) | Active Asset: ${s.active_asset?.asset_id} | Candidates: ${s.candidate_count}`);
}
console.log('\nOverall:');
console.log('can_publish:', state.overall.can_publish);
console.log('blockers:', state.overall.blockers);
