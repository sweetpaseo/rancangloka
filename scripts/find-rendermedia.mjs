import fs from 'node:fs';

const content = fs.readFileSync('src/pages/admin/preview/[slug].astro', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('renderMediaSlotAnchors') || l.includes('visual_manifest') || l.includes('loadArticleVisualManifest')) {
    console.log(`Line ${i+1}: ${l}`);
  }
});
