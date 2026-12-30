import dns from 'node:dns';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import { executeGeneralizedResearchJob } from '../../src/lib/editorial/irwan-research-runtime.ts';
import { validateResearchQuestionCoverage, generateEditorialResearchQuestions } from '../../src/lib/editorial/research-questions.ts';

async function testTrace() {
  const topic = 'Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?';
  const family = 'problem_solver';

  const res = await executeGeneralizedResearchJob({
    taskId: 'probe_trace_a',
    topic,
    execution_type: 'REAL_RUNTIME_EXECUTION',
    editorialRequirements: [family]
  }, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });

  console.log('Trace events count:', res.traceEvents?.length);
  for (const ev of res.traceEvents || []) {
    console.log(`- [${ev.type}] ${ev.summary}`);
  }

  const rqs = generateEditorialResearchQuestions(topic);
  const cov = validateResearchQuestionCoverage(rqs, res.evidencePack, {
    executionType: 'REAL_RUNTIME_EXECUTION'
  });
  console.log('Final coverage covered:', cov.covered);
  console.log('Missing categories:', cov.missing_categories);
  for (const q of cov.question_evaluations) {
    console.log(`  ${q.question_id} (${q.category}): addressed=${q.is_addressed}, claims=${q.admissible_claim_ids?.length}`);
  }
}

testTrace().catch(console.error);
