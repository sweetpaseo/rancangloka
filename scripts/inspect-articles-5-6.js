import { execSync } from 'node:child_process';

function queryD1(sql, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const cmd = `npx wrangler d1 execute rancangloka_db --remote --json --command "${sql.replace(/"/g, '\\"')}"`;
      const out = execSync(cmd, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
      const parsed = JSON.parse(out);
      if (parsed[0] && parsed[0].results) return parsed[0].results;
      if (parsed.error) throw new Error(parsed.error.text || JSON.stringify(parsed.error));
      return parsed;
    } catch (err) {
      if (attempt === retries) throw err;
      console.log(`Attempt ${attempt} failed (${err.message}). Retrying in 2s...`);
      execSync('node -e "setTimeout(()=>{}, 2000)"');
    }
  }
}

async function main() {
  console.log('Querying Article 5 & 6 details from production D1...');
  const art5 = queryD1("SELECT id, slug, title, category_id, focus_keyword, description, content_md FROM articles WHERE id = 5;")[0];
  const art6 = queryD1("SELECT id, slug, title, category_id, focus_keyword, description, content_md FROM articles WHERE id = 6;")[0];

  console.log('=== ARTICLE 5 ===');
  console.log('Title:', art5.title);
  console.log('Category ID:', art5.category_id);
  console.log('Focus Keyword:', art5.focus_keyword);
  console.log('Description:', art5.description);
  console.log('\nHeadings in Article 5:');
  const h5 = art5.content_md.split('\n').filter(line => line.startsWith('#'));
  console.log(h5.join('\n'));

  console.log('\n=== ARTICLE 5 DETAILED SECTIONS ===');
  const sec5 = art5.content_md.split('## ');
  for (const s of sec5) {
    const lines = s.split('\n');
    console.log(`[H2: ${lines[0]}]`);
    console.log(lines.slice(1, 6).join('\n'));
    console.log('---');
  }

  console.log('\n=== ARTICLE 6 DETAILED SECTIONS ===');
  const sec6 = art6.content_md.split('## ');
  for (const s of sec6) {
    const lines = s.split('\n');
    console.log(`[H2: ${lines[0]}]`);
    console.log(lines.slice(1, 6).join('\n'));
    console.log('---');
  }
}

main().catch(console.error);
