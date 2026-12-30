import fs from 'node:fs';
import { resolveVisualPlacements } from '../src/lib/media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const md = fs.readFileSync('scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md', 'utf8');
const html = await renderArticleMarkdownSafely(md);

const manifest = {
  manifest_version: '1.0.0',
  article_id: 'JOB-02',
  article_slug: 'dinding-rembes',
  content_hash: 'c924dd1166cac901a50bd16f7c0126e39cb8d3b7c1a9d61458c6a0cc2736041c',
  visual_items: [
    {
      visual_id: 'vis-01',
      slot_key: 'inline_concept_diagram_1',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION',
      placement: {
        target_heading_text: '2. Memahami Kemungkinan Sumber Kelembapan Dinding',
        position: 'after_heading'
      },
      caption: 'Diagram 3 Jalur',
      alt_text: 'Diagram'
    },
    {
      visual_id: 'vis-02',
      slot_key: 'inline_detail_close_up_1',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION',
      placement: {
        target_heading_text: 'A. Kelembapan Naik dari Tanah (*Rising Damp* / Kapilaritas)',
        position: 'after_heading'
      },
      caption: 'Detail Rising Damp',
      alt_text: 'Foto makro'
    }
  ]
};

const res = resolveVisualPlacements(html, manifest, { isDev: true });
console.log('Placed count:', res.placedCount);
console.log('Warnings:', res.warnings);
if (res.placedCount === 2) {
  console.log('SUCCESS: Both anchors matched perfectly!');
}
