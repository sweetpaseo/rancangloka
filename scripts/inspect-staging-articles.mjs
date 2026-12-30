import { execSync } from 'node:child_process';
import fs from 'node:fs';

const query = "SELECT id, title, slug, status, manual_hold, focus_keyword, featured_image FROM articles ORDER BY id ASC;";
fs.writeFileSync('scripts/tmp-articles.sql', query);

try {
  const output = execSync('npx wrangler d1 execute rancangloka_staging_db --env staging --remote --file=scripts/tmp-articles.sql --json', {
    shell: 'cmd.exe',
    encoding: 'utf8'
  });
  
  // Find where the JSON starts
  const jsonStart = output.indexOf('[');
  if (jsonStart !== -1) {
    const jsonStr = output.slice(jsonStart);
    const parsed = JSON.parse(jsonStr);
    console.log('Full parsed structure:');
    for (let i = 0; i < parsed.length; i++) {
      console.log(`Index ${i} results count:`, parsed[i]?.results?.length);
      console.log(`Sample from Index ${i}:`, parsed[i]?.results?.slice(0, 3));
    }
  } else {
    console.log(output);
  }
} catch (e) {
  console.error(e);
} finally {
  if (fs.existsSync('scripts/tmp-articles.sql')) {
    fs.unlinkSync('scripts/tmp-articles.sql');
  }
}
