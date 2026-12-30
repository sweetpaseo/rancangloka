import dns from 'node:dns';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import { generateDynamicVisitorPain } from '../../src/lib/article/visitor-pain.ts';
import { generateEditorialResearchQuestions, validateResearchQuestionCoverage } from '../../src/lib/editorial/research-questions.ts';
import { executeGeneralizedResearchJob } from '../../src/lib/editorial/irwan-research-runtime.ts';
import { auditEvidencePackProvenance, generateAuthorSafeClaims } from '../../src/lib/article/human-quality.ts';
import { auditTopicEvidenceAlignment } from '../../src/lib/editorial/topic-alignment.ts';

async function testProbe() {
  const topic = 'Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?';
  const family = 'problem_solver';

  const res = await executeGeneralizedResearchJob({
    taskId: 'probe_art_a_v2',
    topic,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    editorialRequirements: [family],
    searchQueries: [
      'window condensation surface temperature indoor humidity dew point',
      'Dew point',
      'Condensation'
    ]
  }, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });

  console.log('Retrieved docs:', res.retrievedDocuments?.length);
  for (const d of res.retrievedDocuments || []) {
    console.log(`- [${d.source_origin}] ${d.title} (${d.retrieval_status})`);
  }

  const rqs = generateEditorialResearchQuestions(topic);
  const cov = validateResearchQuestionCoverage(rqs, res.evidencePack, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });
  console.log('Coverage covered:', cov.covered);
  console.log('Covered categories:', cov.covered_categories);
  console.log('Missing categories:', cov.missing_categories);

  const alignment = auditTopicEvidenceAlignment(topic, res.evidencePack);
  console.log('Alignment aligned:', alignment.aligned);
  if (!alignment.aligned) {
    console.log('Rejection:', alignment.rejection_code, alignment.rejection_reason);
  }
}

testProbe().catch(console.error);
