import { execSync } from 'node:child_process';
import { discoverBidirectionalCandidates } from '../src/lib/internal-link/service.ts';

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
  console.log('Fetching all published articles from production D1...');
  const articles = queryD1("SELECT id, slug, title, category_id, focus_keyword, description, content_md, content_html, pillar_role, parent_pillar_id FROM articles WHERE status = 'published' ORDER BY id ASC;");
  
  console.log(`Fetched ${articles.length} published articles.`);
  articles.forEach(a => console.log(`  - [ID ${a.id}] ${a.slug}`));

  const art5 = articles.find(a => a.id === 5);
  const art6 = articles.find(a => a.id === 6);

  console.log('\n================================================================');
  console.log('1. RUNNING GENERIC DISCOVERY ENGINE FOR ARTICLE 5');
  console.log('================================================================');
  const candidates5 = await discoverBidirectionalCandidates(null, art5, articles);
  console.log(`Found ${candidates5.length} candidate edges for Article 5:`);
  candidates5.forEach(c => {
    const src = articles.find(a => a.id === c.source_article_id);
    const tgt = articles.find(a => a.id === c.target_article_id);
    console.log(`\n  [${c.direction}] ID ${c.source_article_id} (${src.slug}) -> ID ${c.target_article_id} (${tgt.slug})`);
    console.log(`    Type: ${c.relationship_type}`);
    console.log(`    Confidence: ${c.confidence_score}`);
    console.log(`    Reason: ${c.reader_reason}`);
    console.log(`    Rationale: ${c.match_rationale}`);
  });

  console.log('\n================================================================');
  console.log('2. RUNNING GENERIC DISCOVERY ENGINE FOR ARTICLE 6');
  console.log('================================================================');
  const candidates6 = await discoverBidirectionalCandidates(null, art6, articles);
  console.log(`Found ${candidates6.length} candidate edges for Article 6:`);
  candidates6.forEach(c => {
    const src = articles.find(a => a.id === c.source_article_id);
    const tgt = articles.find(a => a.id === c.target_article_id);
    console.log(`\n  [${c.direction}] ID ${c.source_article_id} (${src.slug}) -> ID ${c.target_article_id} (${tgt.slug})`);
    console.log(`    Type: ${c.relationship_type}`);
    console.log(`    Confidence: ${c.confidence_score}`);
    console.log(`    Reason: ${c.reader_reason}`);
    console.log(`    Rationale: ${c.match_rationale}`);
  });
}

main().catch(console.error);
