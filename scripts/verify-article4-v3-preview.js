import assert from 'node:assert/strict';
import { createAdminSessionToken } from '../src/lib/auth.ts';

async function verify() {
  console.log('Verifying Article 4 Live Preview on http://localhost:4321...');
  const token = await createAdminSessionToken();
  const url = 'http://localhost:4321/admin/preview/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis';
  
  const res = await fetch(url, {
    headers: { 'Cookie': `admin_session=${token}` }
  });

  assert.equal(res.status, 200, `Expected HTTP 200, got ${res.status}`);
  const html = await res.text();

  // 1. Title verification
  assert.ok(html.includes('[PREVIEW]'), 'Page title must contain [PREVIEW]');
  assert.ok(html.includes('Atap Metal vs Genteng Beton'), 'Page title must match article');

  // 2. LaTeX absence verification
  assert.equal(html.includes('\\text{'), false, 'HTML must not contain raw LaTeX \\text{}');
  assert.equal(html.includes('$0,77'), false, 'HTML must not contain raw LaTeX $0,77');
  assert.equal(html.includes('$\\approx'), false, 'HTML must not contain raw LaTeX $\\approx');

  // 3. Clean units verification
  assert.ok(html.includes('0,77 kN/m²'), 'HTML must contain clean unit 0,77 kN/m²');
  assert.ok(html.includes('78,5 kg/m²'), 'HTML must contain clean unit 78,5 kg/m²');

  // 4. Media figures presence
  // 4. Media figures presence
  assert.ok(html.includes('data-media-slot="inline_material_comparison_1"'), 'inline_material_comparison_1 must be rendered');
  assert.ok(html.includes('data-media-slot="inline_concept_diagram_1"'), 'inline_concept_diagram_1 must be rendered');

  // 5. Image sources verification
  assert.ok(html.includes('fccaddd7ec47b85d09aaf4a36e30b5d6e4c95ba3e00a8186160afcd85345b91e.jpg'), 'inline material comparison image must be present');
  assert.ok(html.includes('952893afd8ef6ff7963d7f95ce0529583aa429ce021e6553bba4c162f4cd27b4.png'), 'inline concept diagram image must be present');

  // 6. Prose magazine styling class verification
  assert.ok(html.includes('class="prose-magazine'), 'prose-magazine class must be rendered');

  console.log('✅ ALL ARTICLE 4 LIVE PREVIEW CHECKS PASSED!');
}

verify().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
