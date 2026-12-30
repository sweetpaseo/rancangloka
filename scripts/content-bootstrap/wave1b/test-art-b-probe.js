import dns from 'node:dns';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import { generateDynamicVisitorPain } from '../../src/lib/article/visitor-pain.ts';
import { generateEditorialResearchQuestions, validateResearchQuestionCoverage } from '../../src/lib/editorial/research-questions.ts';
import { executeGeneralizedResearchJob } from '../../src/lib/editorial/irwan-research-runtime.ts';
import { auditTopicEvidenceAlignment } from '../../src/lib/editorial/topic-alignment.ts';

async function testArticleB() {
  const topic = 'Memahami Thermal Bridge pada Kusen Aluminium: Mengapa Permukaan Kusen Bisa Terasa Sangat Panas atau Dingin?';
  const family = 'material_technical_guide';

  console.log('Testing Article B Research...');
  const res = await executeGeneralizedResearchJob({
    taskId: 'probe_art_b',
    topic,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    editorialRequirements: [family],
    searchQueries: [
      'aluminium frame thermal bridge thermal break condensation',
      'Thermal bridge',
      'Thermal break'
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

testArticleB().catch(console.error);
