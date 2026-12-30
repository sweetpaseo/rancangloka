import { execSync } from 'child_process';
import fs from 'fs';

try {
  const query = `SELECT id, slug, title, focus_keyword, featured_image, image_alt, status, manual_hold, length(content_md) as len_md, substr(content_md, 1, 600) as head_md, substr(content_md, -600) as tail_md FROM articles WHERE id = 13;`;
  fs.writeFileSync('scripts/tmp-query.sql', query);

  const res = execSync('npx wrangler d1 execute rancangloka_staging_db --remote --file=scripts/tmp-query.sql --json', {
    shell: 'cmd.exe',
    encoding: 'utf-8'
  });

  const parsed = JSON.parse(res);
  console.log('Article #10014 row:', JSON.stringify(parsed[0]?.results, null, 2));
} catch (err) {
  console.error(err);
} finally {
  if (fs.existsSync('scripts/tmp-query.sql')) {
    fs.unlinkSync('scripts/tmp-query.sql');
  }
}
