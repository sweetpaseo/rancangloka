import { execSync } from 'node:child_process';
import fs from 'node:fs';

const getArticle = (id) => {
  const cmd = `npx wrangler d1 execute rancangloka_staging_db --env staging --remote --command="SELECT id, slug, title, focus_keyword, featured_image, image_alt, status, manual_hold, content_md FROM articles WHERE id = ${id}" --json`;
  const out = execSync(cmd, { shell: 'cmd.exe', encoding: 'utf-8' });
  const jsonStart = out.indexOf('[');
  return JSON.parse(out.slice(jsonStart))[0].results[0];
};

const art11 = getArticle(11);
const art13 = getArticle(13);

fs.writeFileSync('scripts/tmp-art11.json', JSON.stringify(art11, null, 2));
fs.writeFileSync('scripts/tmp-art13.json', JSON.stringify(art13, null, 2));

console.log('Art 11:', {
  id: art11.id,
  title: art11.title,
  slug: art11.slug,
  kw: art11.focus_keyword,
  has_img: !!art11.featured_image,
  len: art11.content_md.length
});

console.log('Art 13:', {
  id: art13.id,
  title: art13.title,
  slug: art13.slug,
  kw: art13.focus_keyword,
  has_img: !!art13.featured_image,
  len: art13.content_md.length
});
