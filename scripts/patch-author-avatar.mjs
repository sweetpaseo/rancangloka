import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

// 1. admin preview
let prev = fs.readFileSync('src/pages/admin/preview/[slug].astro', 'utf8');
const unsplashPrev = "avatar={article.author_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}";
const replacementPrev = "avatar={(article.author_avatar && !article.author_avatar.includes('images.unsplash.com')) ? article.author_avatar : '/media/editorial/rancangloka-editorial-desk.svg'}";

if (prev.includes(unsplashPrev)) {
  prev = prev.replace(unsplashPrev, replacementPrev);
  fs.writeFileSync('src/pages/admin/preview/[slug].astro', prev, 'utf8');
  console.log('✅ Updated admin/preview/[slug].astro author avatar to internal SVG.');
}

// 2. public [slug].astro
let pub = fs.readFileSync('src/pages/[slug].astro', 'utf8');
const unsplashPub = "src={article.author_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'}";
const replacementPub = "src={(article.author_avatar && !article.author_avatar.includes('images.unsplash.com')) ? article.author_avatar : '/media/editorial/rancangloka-editorial-desk.svg'}";

if (pub.includes(unsplashPub)) {
  pub = pub.replace(unsplashPub, replacementPub);
  fs.writeFileSync('src/pages/[slug].astro', pub, 'utf8');
  console.log('✅ Updated [slug].astro author avatar to internal SVG.');
}

// 3. Update Local D1 SQLite
const dbPath = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite';
if (fs.existsSync(dbPath)) {
  const db = new DatabaseSync(dbPath);
  const updateStmt = db.prepare("UPDATE authors SET avatar = '/media/editorial/rancangloka-editorial-desk.svg' WHERE avatar LIKE '%unsplash%'");
  const res = updateStmt.run();
  console.log('✅ Updated authors in Local D1:', res.changes, 'rows.');
}
