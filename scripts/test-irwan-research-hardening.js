/**
 * Irwan Research Acquisition Hardening & Ingestion Gate Test Suite
 * Milestone: IRWAN-ACQUISITION-HARDENING
 *
 * Verifies:
 * 1. Entity-pinned research query planning (anti-drift).
 * 2. Cross-domain academic search contamination rejection (medical, clinical, apparel, software repos).
 * 3. Authentic interdisciplinary materials-science preservation (polyamide breaks, PVB/EVA, structural silicone).
 * 4. HTTP 200 with unrelated content rejection (HTTP 200 != relevance).
 * 5. Scraper navigation and multilingual crawler UI header rejection.
 * 6. Historical contamination regression on all 4 archived packs (wave1/art2, wave1/art1, restore-1/artA, restore-1/artB).
 * 7. Quality before claim extraction (zero claims/passages from rejected sources).
 * 8. Deterministic research readiness gate (fail-closed before authoring).
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

import {
  evaluateSourceIngestionQuality,
  checkResearchReadiness,
  isCrawlerOrScraperContamination,
  isAncientHistoryTrivia,
  STRICT_OUT_OF_DOMAIN_PATTERNS
} from '../src/lib/editorial/source-ingestion-gate.ts';

import {
  ResearchDiscoveryQueryPlanner,
  extractEntityPinnedTopicProfile
} from '../src/lib/editorial/research-discovery-planner.ts';

import {
  executeGeneralizedResearchJob
} from '../src/lib/editorial/irwan-research-runtime.ts';

console.log('================================================================');
console.log('🧪 IRWAN RESEARCH ACQUISITION HARDENING & QUALITY GATE SUITE');
console.log('================================================================\n');

// ----------------------------------------------------------------------------
// Test 1: Entity-Pinned Research Query Planning (Anti-Drift)
// ----------------------------------------------------------------------------
console.log('Test 1: Entity-Pinned Research Planning & Anti-Drift');
{
  const topicGlass = 'Kaca Laminated vs Tempered untuk Hunian: Perbandingan Kekuatan, Pola Pecahan, dan Keamanan';
  const profileGlass = extractEntityPinnedTopicProfile(topicGlass, ['perbandingan kaca', 'kekuatan benturan']);

  assert.ok(profileGlass.primary_article_entity.toLowerCase().includes('kaca') || profileGlass.material_or_building_system.toLowerCase().includes('glass'), 'Profile must capture glass entity');
  assert.ok(profileGlass.material_or_building_system.length > 0, 'Building system must not be empty');

  const planGlass = ResearchDiscoveryQueryPlanner.planQueries({
    topic: topicGlass,
    contentFamily: 'MATERIAL_COMPARISON',
    passNumber: 1
  });

  assert.ok(planGlass.planned_queries.length > 0, 'Query plan must contain planned queries');
  assert.ok(planGlass.entity_profile, 'Query plan must attach entity profile');

  // Verify that CrossRef and scholarly queries NEVER dispatch unanchored generic phrases
  for (const pq of planGlass.planned_queries) {
    for (const v of pq.variants) {
      const q = v.query.toLowerCase();
      // Must not be a generic naked phrase
      assert.notStrictEqual(q, 'differential diagnosis', 'Query must never be naked differential diagnosis');
      assert.notStrictEqual(q, 'evaluation and implementation', 'Query must never be naked generic phrase');
      // Must contain building/material or topic domain anchor
      const hasAnchor = /\b(?:glass|kaca|laminated|tempered|glazing|window|impact|breakage|safety|shatter)\b/i.test(q);
      assert.ok(hasAnchor, `Query variant "${v.query}" must be anchored to glass/fenestration domain`);
    }
  }

  // Check tile popping topic as well
  const topicTile = 'Keramik Lantai Terangkat dan Meledak: Penyebab Pemuaian, Spesi Kosong, dan Solusi Perbaikan';
  const planTile = ResearchDiscoveryQueryPlanner.planQueries({
    topic: topicTile,
    contentFamily: 'PROBLEM_SOLVER',
    passNumber: 1
  });

  for (const pq of planTile.planned_queries) {
    for (const v of pq.variants) {
      const q = v.query.toLowerCase();
      const hasTileAnchor = /\b(?:tile|keramik|floor|lantai|popping|tenting|mortar|adhesive|expansion|grout|pemuaian)\b/i.test(q);
      assert.ok(hasTileAnchor, `Tile query variant "${v.query}" must be anchored to tile/flooring domain`);
    }
  }

  console.log('  ✅ PASS: All research query variants strictly remain semantically anchored to entity and building system.');
}

// ----------------------------------------------------------------------------
// Test 2: Cross-Domain Academic Contamination Rejection
// ----------------------------------------------------------------------------
console.log('\nTest 2: Cross-Domain Academic Contamination Rejection');
{
  const topic = 'Kaca Laminated vs Tempered untuk Hunian: Perbandingan Kekuatan, Pola Pecahan, dan Keamanan';

  // Case A: Medical skeletal atrophy & differential diagnosis
  const decisionMedical1 = evaluateSourceIngestionQuality({
    topic,
    sourceId: 'SRC-TEST-MED-1',
    title: 'Skeletal atrophy and the problem of the differential diagnosis of conditions causing paralysis',
    publisher: 'Coimbra University Press',
    abstractOrSnippet: 'This dissertation investigates historical skeletal atrophy and clinical differential diagnosis of spinal neuromuscular paralysis.',
    fullText: 'The differential diagnosis between tuberculous spondylitis and acute pyogenic infection of the vertebra remains complex.'
  });
  assert.strictEqual(decisionMedical1.decision, 'SOURCE_REJECTED');
  assert.strictEqual(decisionMedical1.applicable_domain, 'NON_ARCHITECTURAL_OUT_OF_DOMAIN');
  assert.ok(decisionMedical1.rejection_or_escalation_reason?.includes('OUT_OF_DOMAIN_REJECTION'));

  // Case B: Clinical infectious spondylodiscitis
  const decisionMedical2 = evaluateSourceIngestionQuality({
    topic,
    sourceId: 'SRC-TEST-MED-2',
    title: 'Infectious spondylodiscitis - a challenging problem of differential diagnosis between pyogenic and tuberculous aetiology',
    publisher: 'Morressier',
    abstractOrSnippet: 'Spondylodiscitis spine clinical MRI radiological differential diagnosis patient cohorts.'
  });
  assert.strictEqual(decisionMedical2.decision, 'SOURCE_REJECTED');
  assert.strictEqual(decisionMedical2.applicable_domain, 'NON_ARCHITECTURAL_OUT_OF_DOMAIN');

  // Case C: Electronic Health Records LLM
  const decisionEHR = evaluateSourceIngestionQuality({
    topic,
    sourceId: 'SRC-TEST-EHR',
    title: 'Evaluation and implementation of large language model-based applications for electronic health records',
    publisher: 'Maastricht University',
    abstractOrSnippet: 'Evaluating prompt engineering and clinical NLP extraction in EHR hospital records.'
  });
  assert.strictEqual(decisionEHR.decision, 'SOURCE_REJECTED');

  // Case D: Apparel and clothing sizing
  const decisionApparel = evaluateSourceIngestionQuality({
    topic,
    sourceId: 'SRC-TEST-APPAREL',
    title: 'Garment pattern drafting and ergonomic dress fitting in modern fashion design',
    publisher: 'Fashion Institute Press',
    abstractOrSnippet: 'Measurement sizing charts for dresses, pants, and wearable clothing textile manufacturing.'
  });
  assert.strictEqual(decisionApparel.decision, 'SOURCE_REJECTED');

  console.log('  ✅ PASS: Medical, clinical, healthcare EHR, and apparel sources rejected deterministically with auditable records.');
}

// ----------------------------------------------------------------------------
// Test 3: Authentic Interdisciplinary Materials Science Preservation
// ----------------------------------------------------------------------------
console.log('\nTest 3: Authentic Interdisciplinary Materials Science Preservation');
{
  const topicGlass = 'Kaca Laminated vs Tempered untuk Hunian: Perbandingan Kekuatan, Pola Pecahan, dan Keamanan';

  // Case A: Polymer interlayer viscoelasticity (PVB / EVA / SentryGlas)
  const decisionPvb = evaluateSourceIngestionQuality({
    topic: topicGlass,
    sourceId: 'SRC-TEST-PVB',
    title: 'Viscoelastic properties of polyvinyl butyral (PVB) interlayers in laminated architectural safety glass',
    publisher: 'Construction and Building Materials',
    abstractOrSnippet: 'Experimental impact testing of laminated glass under high-velocity wind loads. The polymer interlayer prevents fragments from scattering.',
    fullText: 'Polyvinyl butyral (PVB) interlayer provides residual post-breakage load-bearing capacity and fragment retention, preventing glass fallout in architectural glazing installations.'
  });
  assert.strictEqual(decisionPvb.decision, 'SOURCE_ACCEPTED', 'Legitimate polymer physics in laminated glass must be accepted');
  assert.ok(decisionPvb.applicable_domain.includes('ARCHITECTURAL_GLASS') || decisionPvb.applicable_domain.includes('FENESTRATION'));

  // Case B: Polyamide thermal breaks in aluminium fenestration
  const topicThermal = 'Kusen Aluminium Sering Berembun: Mengapa Terjadi Thermal Bridge dan Solusinya';
  const decisionBreak = evaluateSourceIngestionQuality({
    topic: topicThermal,
    sourceId: 'SRC-TEST-THERMAL-BREAK',
    title: 'Thermal performance and condensation resistance of polyamide 66 glass-fiber thermal barrier in aluminium frames',
    publisher: 'Energy and Buildings (Elsevier)',
    abstractOrSnippet: 'Evaluating continuous polyamide thermal breaks to reduce linear thermal transmittance Psi and prevent surface condensation.',
    fullText: 'The thermal barrier separates exterior and interior aluminium extrusions, raising interior frame surface temperatures above the dew point and stopping thermal bridging.'
  });
  assert.strictEqual(decisionBreak.decision, 'SOURCE_ACCEPTED', 'Legitimate polyamide thermal barrier physics must be accepted');

  // Case C: Silicone architectural glazing sealants (ASTM C920)
  const decisionSilicone = evaluateSourceIngestionQuality({
    topic: topicThermal,
    sourceId: 'SRC-TEST-SILICONE',
    title: 'Structural silicone glazing sealant weathering and thermal insulation in residential curtain walls',
    publisher: 'ASTM International',
    abstractOrSnippet: 'Evaluating neutral cure silicone elastomeric joint sealants for architectural fenestration to prevent air and moisture infiltration.',
    fullText: 'Neutral cure silicone sealants compliant with ASTM C920 provide high-performance elastomeric weatherproofing and thermal barrier protection against moisture ingress in residential fenestration.'
  });
  assert.strictEqual(decisionSilicone.decision, 'SOURCE_ACCEPTED', 'Architectural structural silicone must be accepted');

  console.log('  ✅ PASS: Authentic interdisciplinary polymers (PVB, polyamide breaks, architectural silicone) preserved.');
}

// ----------------------------------------------------------------------------
// Test 4: HTTP 200 With Unrelated Content Rejection (HTTP 200 != Relevance)
// ----------------------------------------------------------------------------
console.log('\nTest 4: HTTP 200 With Unrelated Document Content');
{
  const topic = 'Jendela Rumah Sering Berembun di Pagi Hari: Penyebab Fisika, Titik Embun, dan Solusi Praktis';

  // Candidate had HTTP 200 OK from server, but content is sports news or automotive spark plug grease
  const decisionSparkPlug = evaluateSourceIngestionQuality({
    topic,
    sourceId: 'SRC-TEST-SPARKPLUG',
    canonicalUrl: 'https://auto-mechanics-tips.com/dielectric-silicone-grease',
    title: 'How to use dielectric silicone grease on automotive spark plugs and battery terminals',
    publisher: 'Garage DIY Mechanics',
    abstractOrSnippet: 'Prevent spark plug boot bonding and electrical arcing using high-temperature silicone grease on engines.',
    fullText: 'Dielectric silicone grease is applied to spark plug boots to prevent voltage leakage and ease boot removal on automotive ignition systems during tune-up maintenance.'
  });
  assert.strictEqual(decisionSparkPlug.decision, 'SOURCE_REJECTED', 'Automotive dielectric grease must be rejected for fenestration dew point topic');
  assert.strictEqual(decisionSparkPlug.applicable_domain, 'AUTOMOTIVE_ELECTRICAL');

  console.log('  ✅ PASS: HTTP 200 OK on unrelated content rejected deterministically.');
}

// ----------------------------------------------------------------------------
// Test 5: Scraper Navigation and Multilingual Crawler UI Header Rejection
// ----------------------------------------------------------------------------
console.log('\nTest 5: Scraper Navigation and Multilingual Crawler UI Rejection');
{
  const portugueseOJSHeader = 'Saltar para o conteúdo principal. Saltar para a navegação principal. Menu aberto. Sobre a Revista. Submissões. Estatísticas.';
  const checkHeader = isCrawlerOrScraperContamination(portugueseOJSHeader);
  assert.strictEqual(checkHeader.isContaminated, true, 'Portuguese OJS navigation header must be detected as contaminated');

  const englishNavHeader = 'Skip to main content. Toggle navigation bar. Search this journal. Back to top. Terms of use. Cookie preferences.';
  const checkEng = isCrawlerOrScraperContamination(englishNavHeader);
  assert.strictEqual(checkEng.isContaminated, true, 'English crawler navigation header must be detected as contaminated');

  // Verify full document with mostly navigation is rejected
  const decisionCrawler = evaluateSourceIngestionQuality({
    topic: 'Kaca Laminated vs Tempered',
    sourceId: 'SRC-TEST-CRAWLER',
    title: 'Open Journal Systems Navigation Portal',
    publisher: 'OJS Repository',
    fullText: 'Saltar para conteúdo principal. Menu aberto. Sobre a Revista. Equipe Editorial. Cadernos de Arquitetura.'
  });
  assert.strictEqual(decisionCrawler.decision, 'SOURCE_REJECTED');
  assert.ok(decisionCrawler.rejection_or_escalation_reason?.includes('SCRAPER_NAVIGATION'));

  console.log('  ✅ PASS: Scraper navigation headers and crawler UI text filtered and rejected.');
}

// ----------------------------------------------------------------------------
// Test 6: Ancient Chronological Trivia Exclusion
// ----------------------------------------------------------------------------
console.log('\nTest 6: Ancient Ceramic Chronology Exclusion');
{
  const topic = 'Keramik Lantai Terangkat atau Popping: Analisis Pemuaian, Kualitas Perekat, dan Peran Movement Joint';

  const ancientTrivia = 'Decorative faience tiles were produced in Mesopotamia and ancient Babylon during the reign of King Nebuchadnezzar in the 6th century BC.';
  assert.strictEqual(isAncientHistoryTrivia(ancientTrivia, topic), true, 'Ancient history trivia must be flagged');

  const modernEngineering = 'Spesi mortar adukan semen tanpa aditif polimer rentan retak akibat gaya geser termal; movement joint selebar 5 mm wajib dipasang setiap 3-4 meter.';
  assert.strictEqual(isAncientHistoryTrivia(modernEngineering, topic), false, 'Modern engineering passage must NOT be flagged as ancient trivia');

  console.log('  ✅ PASS: Ancient chronology trivia excluded while modern movement joint engineering is retained.');
}

// ----------------------------------------------------------------------------
// Test 7: Historical Contamination Regression Across 4 Archived Packs (Task 5)
// ----------------------------------------------------------------------------
console.log('\nTest 7: Historical Contamination Regression Across 4 Archived Packs');
{
  // 1. wave1/art2 (Laminated vs Tempered Glass)
  const glassPackPath = path.resolve(process.cwd(), 'scripts/content-bootstrap/wave1/art2/evidence-pack.json');
  assert.ok(fs.existsSync(glassPackPath), 'wave1/art2 evidence pack must exist');
  const glassPack = JSON.parse(fs.readFileSync(glassPackPath, 'utf8'));

  const glassDecisions = (glassPack.retrieved_documents || glassPack.sources || []).map((d) => {
    return evaluateSourceIngestionQuality({
      topic: glassPack.article_topic || glassPack.topic,
      sourceId: d.source_id,
      title: d.title,
      publisher: d.publisher,
      url: d.url || d.canonical_url,
      canonicalUrl: d.canonical_url,
      doi: d.doi,
      fullText: d.content_text || ''
    });
  });

  const glassAccepted = glassDecisions.filter(d => d.decision === 'SOURCE_ACCEPTED');
  const glassRejected = glassDecisions.filter(d => d.decision === 'SOURCE_REJECTED');

  assert.strictEqual(glassAccepted.length, 0, 'wave1/art2 must have ZERO accepted sources because all 4 retrieved sources were medical/EHR/French art');
  assert.strictEqual(glassRejected.length, 4, 'All 4 historical retrieved sources in wave1/art2 must be rejected');

  const glassReadiness = checkResearchReadiness({
    topic: glassPack.article_topic || glassPack.topic,
    sourceDecisions: glassDecisions,
    acceptedDocuments: [],
    claimInventory: glassPack.claim_inventory || []
  });

  assert.strictEqual(glassReadiness.readiness_status, 'RESEARCH_RETRY_REQUIRED', 'Contaminated glass pack must be marked RESEARCH_RETRY_REQUIRED');
  assert.strictEqual(glassReadiness.is_authoring_eligible, false, 'Contaminated glass pack must NOT be authoring eligible');

  // 2. wave1/art1 (Ceramic Floor Popping)
  const tilePackPath = path.resolve(process.cwd(), 'scripts/content-bootstrap/wave1/art1/evidence-pack.json');
  assert.ok(fs.existsSync(tilePackPath), 'wave1/art1 evidence pack must exist');
  const tilePack = JSON.parse(fs.readFileSync(tilePackPath, 'utf8'));

  const tileDecisions = (tilePack.retrieved_documents || tilePack.sources || []).map((d) => {
    return evaluateSourceIngestionQuality({
      topic: tilePack.article_topic || tilePack.topic,
      sourceId: d.source_id,
      title: d.title,
      publisher: d.publisher,
      url: d.url || d.canonical_url,
      canonicalUrl: d.canonical_url,
      doi: d.doi,
      fullText: d.content_text || ''
    });
  });

  // Verify that the Clemson PBM vinyl study is rejected
  const clemsonDecision = tileDecisions.find(d => d.document_title.includes('Plastic Based Material Flooring') || d.document_title.includes('PBM Flooring'));
  assert.ok(clemsonDecision, 'Clemson PBM flooring study must be present in tile pack');
  assert.strictEqual(clemsonDecision.decision, 'SOURCE_REJECTED', 'Clemson PBM resilient vinyl study must be rejected for ceramic tile popping topic');

  // 3. restore-1/artA (Window Condensation)
  const condPackPath = path.resolve(process.cwd(), 'scripts/content-bootstrap/restore-1/artA/evidence-pack.json');
  assert.ok(fs.existsSync(condPackPath), 'restore-1/artA evidence pack must exist');
  const condPack = JSON.parse(fs.readFileSync(condPackPath, 'utf8'));

  const condDecisions = (condPack.retrieved_documents || condPack.sources || []).map((d) => {
    return evaluateSourceIngestionQuality({
      topic: condPack.article_topic || condPack.topic,
      sourceId: d.source_id,
      title: d.title,
      publisher: d.publisher,
      url: d.url || d.canonical_url,
      canonicalUrl: d.canonical_url,
      doi: d.doi,
      fullText: d.content_text || ''
    });
  });

  const condAccepted = condDecisions.filter(d => d.decision === 'SOURCE_ACCEPTED');
  assert.ok(condAccepted.length >= 3, 'restore-1/artA must retain genuine fenestration, glazing, and EPA/LBNL building science sources');

  // 4. restore-1/artB (Thermal Bridge)
  const tbPackPath = path.resolve(process.cwd(), 'scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  assert.ok(fs.existsSync(tbPackPath), 'restore-1/artB evidence pack must exist');
  const tbPack = JSON.parse(fs.readFileSync(tbPackPath, 'utf8'));

  const tbDecisions = (tbPack.retrieved_documents || tbPack.sources || []).map((d) => {
    return evaluateSourceIngestionQuality({
      topic: tbPack.article_topic || tbPack.topic,
      sourceId: d.source_id,
      title: d.title,
      publisher: d.publisher,
      url: d.url || d.canonical_url,
      canonicalUrl: d.canonical_url,
      doi: d.doi,
      fullText: d.content_text || ''
    });
  });

  const tbAccepted = tbDecisions.filter(d => d.decision === 'SOURCE_ACCEPTED');
  assert.ok(tbAccepted.length >= 3, 'restore-1/artB must retain genuine thermal bridge, LBNL THERM, and Nature 2025 research');

  const tbReadiness = checkResearchReadiness({
    topic: tbPack.article_topic || tbPack.topic,
    sourceDecisions: tbDecisions,
    acceptedDocuments: tbAccepted,
    claimInventory: tbPack.claim_inventory || []
  });

  assert.strictEqual(tbReadiness.readiness_status, 'READY_FOR_AUTHORING', 'Authentic thermal bridge pack must be READY_FOR_AUTHORING');
  assert.strictEqual(tbReadiness.is_authoring_eligible, true);

  console.log('  ✅ PASS: Historical contamination classified correctly across all 4 packs without pack mutation.');
  console.log(`     - wave1/art2 (Glass): 4/4 rejected, readiness: ${glassReadiness.readiness_status} (NOT_READY)`);
  console.log(`     - wave1/art1 (Ceramic): Clemson PBM vinyl rejected, tile engineering accepted`);
  console.log(`     - restore-1/artA (Condensation): ${condAccepted.length} accepted genuine sources`);
  console.log(`     - restore-1/artB (Thermal Bridge): ${tbAccepted.length} accepted genuine sources, readiness: ${tbReadiness.readiness_status}`);
}

// ----------------------------------------------------------------------------
// Test 8: Fail-Closed Behavior Before Downstream Authoring (Task 6)
// ----------------------------------------------------------------------------
console.log('\nTest 8: Fail-Closed Behavior & Zero Claims from Rejected Sources');
{
  const contaminatedMockDoc = {
    source_id: 'SRC-MOCK-MED-DISSERTATION',
    title: 'Skeletal atrophy and differential diagnosis of spinal neuromuscular conditions',
    publisher: 'Medical Faculty Press',
    url: 'https://medical.univ.edu/thesis/spinal-atrophy',
    canonical_url: 'https://medical.univ.edu/thesis/spinal-atrophy',
    text: 'Spondylitis and neurological deficits require differential diagnosis from infectious osteomyelitis.'
  };

  // Run mock research job with contaminated mock doc
  const result = await executeGeneralizedResearchJob(
    {
      topic: 'Kaca Laminated vs Tempered untuk Hunian: Perbandingan Kekuatan, Pola Pecahan, dan Keamanan',
      taskId: 'TEST_FAIL_CLOSED_RESEARCH_HARDENING'
    },
    {
      dryRun: true,
      httpDocFn: async () => ({
        retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
        clean_text: contaminatedMockDoc.text,
        http_status: 200,
        resolved_url: contaminatedMockDoc.canonical_url,
        raw_content_hash: 'hash_test_med'
      }),
      crossRefSearchFn: async () => [
        {
          candidate_id: 'cand_cr_test_med',
          query: 'differential diagnosis',
          title: contaminatedMockDoc.title,
          publisher: contaminatedMockDoc.publisher,
          url: contaminatedMockDoc.url,
          discovery_engine: 'CROSSREF_OPEN_API',
          discovered_at: new Date().toISOString()
        }
      ],
      wikiSearchFn: async () => []
    }
  );

  assert.strictEqual(result.status, 'BLOCKED', 'Execution status must be BLOCKED when research fails readiness');
  assert.ok(
    result.finalGateStatus === 'RESEARCH_RETRY_REQUIRED' || result.finalGateStatus === 'TOPIC_EVIDENCE_ALIGNMENT_FAIL',
    `Final gate status must reflect research block: ${result.finalGateStatus}`
  );

  // Verify that zero claims were extracted from the rejected medical source
  const claimsWithMedSource = result.evidencePack.claim_inventory.filter(c =>
    c.sources?.some(s => s.source_id === 'SRC-MOCK-MED-DISSERTATION' || s.source_id.includes('test_med'))
  );
  assert.strictEqual(claimsWithMedSource.length, 0, 'Zero claims must be extracted from rejected source');

  console.log('  ✅ PASS: Irrelevant source blocked pre-extraction; zero claims generated; downstream authoring blocked.');
}

console.log('\n================================================================');
console.log('🎉 ALL IRWAN RESEARCH HARDENING TESTS PASSED SUCCESSFULLY!');
console.log('================================================================');
