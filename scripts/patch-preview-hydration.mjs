import fs from 'node:fs';

const filePath = 'src/pages/admin/preview/[slug].astro';
let content = fs.readFileSync(filePath, 'utf8');

const target = `  } else if (!article.visual_manifest) {
    const devFixture = await getDevLocalBatch1Article(slug || '');
    if (devFixture?.visual_manifest) {
      article.visual_manifest = devFixture.visual_manifest;
    }
  }`;

const replacement = `  } else {
    const devFixture = await getDevLocalBatch1Article(slug || '');
    if (devFixture) {
      if (!article.visual_manifest && devFixture.visual_manifest) {
        article.visual_manifest = devFixture.visual_manifest;
      }
      if (!article.featured_image && devFixture.featured_image) {
        article.featured_image = devFixture.featured_image;
        article.image_alt = devFixture.image_alt || article.image_alt;
      }
    }
  }`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Successfully replaced target in [slug].astro');
} else {
  const targetCRLF = target.replace(/\n/g, '\r\n');
  const replacementCRLF = replacement.replace(/\n/g, '\r\n');
  if (content.includes(targetCRLF)) {
    content = content.replace(targetCRLF, replacementCRLF);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Successfully replaced CRLF target in [slug].astro');
  } else {
    console.error('Target not found in [slug].astro');
  }
}
