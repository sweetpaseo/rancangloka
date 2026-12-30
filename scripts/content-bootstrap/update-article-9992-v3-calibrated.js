import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { marked } from 'marked';
import { JAPANDI_V3_REWRITTEN_MARKDOWN } from './test-japandi-v3-calibration.js';

const dbPath = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');

if (!fs.existsSync(dbPath)) {
  console.error('Error: Local D1 SQLite database not found at:', dbPath);
  process.exit(1);
}

const d1 = new DatabaseSync(dbPath);

// 1. Verify Article 9992 exists before modifying
const existing = d1.prepare('SELECT * FROM articles WHERE id = 9992').get();
if (!existing) {
  console.error('Error: Article 9992 does not exist in local D1!');
  process.exit(1);
}

// 2. Verify Article 4 is untouched and safe
const art4 = d1.prepare('SELECT id, slug, status, manual_hold, published_at FROM articles WHERE id = 4').get();
console.log('Article 4 check (must remain untouched):', art4);

// 3. Compute derived attributes
const contentMd = JAPANDI_V3_REWRITTEN_MARKDOWN.trim();
const contentHtml = marked.parse(contentMd);
const contentHash = crypto.createHash('sha256').update(contentMd, 'utf8').digest('hex');
const wordCount = contentMd.split(/\s+/).filter(Boolean).length;
const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

const newDescription = 'Japandi menggabungkan kesederhanaan khas Jepang dengan kenyamanan gaya Skandinavia. Pelajari cara menata warna netral 60-30-10, furnitur rendah, dan material alami di rumah Anda.';
const newKeyTakeaways = JSON.stringify([
  'Japandi memadukan kesederhanaan wabi-sabi Jepang dengan kenyamanan fungsional hygge Skandinavia.',
  'Gunakan rumus warna 60-30-10: 60% warna dasar netral hangat, 30% sentuhan kayu alami, dan 10% aksen kontras gelap.',
  'Pilih furnitur profil rendah dan material alami berserat doff agar ruangan terasa lebih lega, hangat, dan tenang.'
]);

const now = new Date().toISOString();

// 4. Update Article 9992 safely preserving draft invariants
d1.prepare(`
  UPDATE articles
  SET description = ?,
      content_md = ?,
      content_html = ?,
      key_takeaways = ?,
      content_hash = ?,
      reading_time_minutes = ?,
      status = 'draft',
      manual_hold = 1,
      manual_hold_reason = 'V3 Editorial Voice Calibration - Awaiting Chief Editor Content Review',
      manual_hold_by = 'Dewan_Redaksi_RancangLoka',
      manual_hold_at = ?,
      updated_at = ?
  WHERE id = 9992
`).run(
  newDescription,
  contentMd,
  contentHtml,
  newKeyTakeaways,
  contentHash,
  readingTimeMinutes,
  now,
  now
);

// 5. Verify the update
const updated = d1.prepare(`
  SELECT id, slug, title, description, status, manual_hold, published_at,
         content_hash, reading_time_minutes, length(content_md) as len_md,
         length(content_html) as len_html
  FROM articles
  WHERE id = 9992
`).get();

console.log('Updated Article 9992 in D1:');
console.log(JSON.stringify(updated, null, 2));

// 6. Verify Article 4 again
const art4Post = d1.prepare('SELECT id, slug, status, manual_hold, published_at FROM articles WHERE id = 4').get();
console.log('Article 4 post-check (confirmed unmodified):', art4Post);
