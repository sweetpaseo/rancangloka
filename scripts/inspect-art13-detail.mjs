import { execSync } from 'node:child_process';
import fs from 'node:fs';

const sql = `
PRAGMA table_info(articles);
SELECT id, slug, title, focus_keyword, featured_image, image_alt, status, manual_hold, length(content_md) as len_md, substr(content_md, 1, 1200) as start_md, substr(content_md, -1200) as end_md FROM articles WHERE id = 13;
SELECT * FROM article_media WHERE article_id = 13;
`;

fs.writeFileSync('scripts/tmp_art13.sql', sql);
try {
  const out = execSync('npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file=scripts/tmp_art13.sql', {
    shell: 'cmd.exe',
    encoding: 'utf-8'
  });
  console.log(out);
} catch (e) {
  console.error(e);
} finally {
  if (fs.existsSync('scripts/tmp_art13.sql')) {
    fs.unlinkSync('scripts/tmp_art13.sql');
  }
}
