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
      execSync('node -e "setTimeout(()=>{}, 2000)"');
    }
  }
}

async function main() {
  console.log('Running orphan remediation simulation...');
  
  // Current active links
  const activeLinks = queryD1("SELECT id, source_article_id, target_article_id, relationship_type, placement_plane, status FROM article_internal_links WHERE status = 'ACTIVE';");
  console.log(`Current active links in production: ${activeLinks.length}`);
  activeLinks.forEach(l => console.log(`  [ID ${l.id}] ${l.source_article_id} -> ${l.target_article_id} (${l.relationship_type})`));

  // Current published articles
  const articles = queryD1("SELECT id, slug, title, status FROM articles WHERE status = 'published' ORDER BY id ASC;");
  console.log(`\nTotal published articles: ${articles.length}`);

  // Test current orphan status
  const currentInboundTargets = new Set(activeLinks.map(l => l.target_article_id));
  const currentOrphans = articles.filter(a => !currentInboundTargets.has(a.id));
  console.log(`Current orphans (${currentOrphans.length}):`);
  currentOrphans.forEach(o => console.log(`  - [ID ${o.id}] ${o.slug}`));

  // Proposed minimal remediation edges:
  // Edge 1: 5 -> 8 (RELATED_MATERIAL)
  // Edge 2: 8 -> 5 (RELATED_DECISION)
  // Edge 3: 6 -> 9 (RELATED_SYSTEM)
  // Edge 4: 9 -> 6 (RELATED_SYSTEM)
  const proposedEdges = [
    { source_article_id: 5, target_article_id: 8, relationship_type: 'RELATED_MATERIAL', placement_plane: 'PLANE_A_DYNAMIC' },
    { source_article_id: 8, target_article_id: 5, relationship_type: 'RELATED_DECISION', placement_plane: 'PLANE_A_DYNAMIC' },
    { source_article_id: 6, target_article_id: 9, relationship_type: 'RELATED_SYSTEM', placement_plane: 'PLANE_A_DYNAMIC' },
    { source_article_id: 9, target_article_id: 6, relationship_type: 'RELATED_SYSTEM', placement_plane: 'PLANE_A_DYNAMIC' }
  ];

  console.log('\n--- SIMULATING PROPOSED GRAPH ---');
  const simulatedLinks = [...activeLinks, ...proposedEdges];
  const simulatedInboundTargets = new Set(simulatedLinks.map(l => l.target_article_id));
  
  const simulatedOrphans = articles.filter(a => !simulatedInboundTargets.has(a.id));
  console.log(`Simulated orphans count: ${simulatedOrphans.length}`);
  
  const is5Orphan = simulatedOrphans.some(a => a.id === 5);
  const is6Orphan = simulatedOrphans.some(a => a.id === 6);
  console.log(`ARTICLE_5_ORPHAN_AFTER_PROPOSED_GRAPH = ${is5Orphan ? 'YES' : 'NO'}`);
  console.log(`ARTICLE_6_ORPHAN_AFTER_PROPOSED_GRAPH = ${is6Orphan ? 'YES' : 'NO'}`);

  // Check destination counts per article
  console.log('\n--- DESTINATION COUNTS PER ARTICLE IN PROPOSED GRAPH ---');
  for (const art of articles) {
    const outbound = simulatedLinks.filter(l => l.source_article_id === art.id);
    const inbound = simulatedLinks.filter(l => l.target_article_id === art.id);
    console.log(`[ID ${art.id}] ${art.slug}:`);
    console.log(`  Outbound (${outbound.length}): ${outbound.map(l => `-> ${l.target_article_id} (${l.relationship_type})`).join(', ')}`);
    console.log(`  Inbound (${inbound.length}): ${inbound.map(l => `<- ${l.source_article_id} (${l.relationship_type})`).join(', ')}`);
  }
}

main().catch(console.error);
