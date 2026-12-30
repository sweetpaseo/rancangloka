/**
 * RancangLoka — Synthetic Verification: Short-Paragraph Editorial QA Enforcement
 * Milestone: EDITORIAL_AUTONOMY_SHORT_PARAGRAPH_GATE_VERIFICATION
 * 
 * Verifies that the existing editorial pipeline deterministically:
 * 1. Blocks prose paragraphs exceeding 60 words via auditShortParagraphs.
 * 2. Blocks Rina Gate A Definition of Done via check A.6_JOKO_READABILITY.
 * 3. Flags discrepancies in TypeSafe JEV Quality Supervision via Rule ED-PARA-01.
 * 4. Passes clean, concise paragraphs <= 60 words without blocking.
 * 
 * Zero paid AI calls required. Uses deterministic contracts and local rules.
 */

import { auditShortParagraphs, auditAllReaderFacingContent } from '../src/lib/article/editorial-knowledge.ts';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';
import { runJevQualitySupervision } from '../src/lib/editorial/jev-quality-supervision.ts';

async function main() {
  console.log('=================================================================');
  console.log('🧪 SYNTHETIC VERIFICATION: SHORT-PARAGRAPH EDITORIAL QA ENFORCEMENT');
  console.log('=================================================================\n');

  const focusKeyword = 'waterproofing dak beton';
  const dummyTitle = 'Waterproofing Dak Beton Rumah: Panduan Lengkap Anti Bocor';

  // --------------------------------------------------------------------------
  // CASE 1: SYNTHETIC FAILING PARAGRAPH (>60 WORDS)
  // --------------------------------------------------------------------------
  const failingParagraph = 'Kebutuhan kemiringan permukaan slope screed tidak bisa dipukul rata dengan angka tunggal karena besar kelandaian yang tepat bergantung pada bentang struktur bangunan rumah, jarak dan kapasitas lubang pembuangan air hujan, serta rekomendasi teknis resmi dari produsen sistem kedap air yang diaplikasikan di lapangan. Ketika permukaan dak tidak memiliki kemiringan yang memadai atau plesterannya bergelombang, genangan air statis water ponding akan terbentuk setelah hujan reda dan menimbulkan tekanan hidrostatik terus-menerus yang perlahan meresap ke dalam pori-pori beton, memicu korosi pada tulangan besi, dan akhirnya merusak struktur pelat dari dalam secara fatal.';
  const failWordCount = failingParagraph.split(/\s+/).length;
  console.log(`[CASE 1: FAILING] Single narrative paragraph with ${failWordCount} words (>60 words limit):`);

  const failMd = `# ${dummyTitle}\n\nMemilih sistem **${focusKeyword}** yang tepat sangat penting bagi rumahmu.\n\n${failingParagraph}\n\nPilihlah sistem ${focusKeyword} yang tepat untuk rumahmu agar kamu tenang.`;

  const failShortPara = auditShortParagraphs(failMd);
  console.log(`  1. auditShortParagraphs: passed=${failShortPara.passed}, violations=${failShortPara.violatingParagraphsCount}`);

  const failDoD = evaluateArticleDoD({
    id: 99999,
    slug: 'test-failing-paragraph-slug',
    title: dummyTitle,
    description: 'Deskripsi panduan teknis waterproofing dak beton rumah untuk pengujian gate.',
    focus_keyword: focusKeyword,
    key_takeaways: JSON.stringify(['Takeaway 1', 'Takeaway 2']),
    content_md: failMd,
    content_html: '<p>test</p>',
    featured_image: '/media/articles/10018/cover.webp',
    image_alt: 'Alt cover',
    status: 'draft',
    manual_hold: 1,
    has_editorial_approval: false,
    enforce_sentence_keywords: true
  });

  const rinaCheckA6Fail = failDoD.gateA.checks.find(c => c.id === 'A.6_JOKO_READABILITY');
  console.log(`  2. Rina Gate A Status: ${failDoD.gateA.status} | A.6_JOKO_READABILITY: ${rinaCheckA6Fail?.status} ("${rinaCheckA6Fail?.message}")`);

  const failJev = await runJevQualitySupervision({
    articleId: 99999,
    slug: 'test-failing-paragraph-slug',
    candidateContent: failMd,
    focusKeyword: focusKeyword,
    nadiaResult: { decision: 'READER_VOICE_PASS', overallScore: 90 }
  });
  const jevParaViolationFail = failJev.violations.some(v => v.rule_id === 'ED-PARA-01');
  console.log(`  3. JEV Quality Supervision: decision=${failJev.supervision_decision}, independent_result=${failJev.independent_audit_result}, ED-PARA-01 violation=${jevParaViolationFail}`);

  // Assertions for Case 1
  if (failShortPara.passed !== false) throw new Error('Case 1 assertion failed: auditShortParagraphs did not fail!');
  if (rinaCheckA6Fail?.status !== 'BLOCKED') throw new Error('Case 1 assertion failed: Rina did not block A.6!');
  if (failJev.supervision_decision !== 'FLAG_DISCREPANCY' || !jevParaViolationFail) {
    throw new Error('Case 1 assertion failed: JEV did not flag ED-PARA-01 discrepancy!');
  }
  console.log('  >>> RESULT CASE 1: REJECTED & BLOCKED BY RINA & JEV (PASS)\n');

  // --------------------------------------------------------------------------
  // CASE 2: SYNTHETIC PASSING PARAGRAPHS (<=60 WORDS EACH)
  // --------------------------------------------------------------------------
  console.log('[CASE 2: PASSING] Split into two concise idea-focused paragraphs (35 words + 50 words):');
  const passingP1 = 'Kebutuhan kemiringan permukaan slope screed tidak bisa dipukul rata dengan angka tunggal. Besar kelandaian yang tepat bergantung pada bentang struktur, jarak dan kapasitas lubang pembuangan, serta rekomendasi teknis dari produsen sistem kedap air yang diaplikasikan.';
  const passingP2 = 'Ketika permukaan dak tidak memiliki kemiringan yang memadai atau plesterannya bergelombang, genangan air statis water ponding akan terbentuk setelah hujan reda. Genangan air yang tertahan lama ini menimbulkan tekanan hidrostatik terus-menerus yang perlahan meresap ke dalam pori-pori beton, memicu korosi pada tulangan besi, dan akhirnya merusak struktur pelat dari dalam.';
  console.log(`  P1: ${passingP1.split(/\s+/).length} words | P2: ${passingP2.split(/\s+/).length} words`);

  const passMd = `# ${dummyTitle}\n\nMemilih sistem **${focusKeyword}** yang tepat sangat penting bagi rumahmu.\n\n${passingP1}\n\n${passingP2}\n\nPilihlah sistem ${focusKeyword} yang tepat untuk rumahmu agar kamu tenang.`;

  const passShortPara = auditShortParagraphs(passMd);
  console.log(`  1. auditShortParagraphs: passed=${passShortPara.passed}, violations=${passShortPara.violatingParagraphsCount}`);

  const passDoD = evaluateArticleDoD({
    id: 99999,
    slug: 'test-passing-paragraph-slug',
    title: dummyTitle,
    description: 'Deskripsi panduan teknis waterproofing dak beton rumah untuk pengujian gate.',
    focus_keyword: focusKeyword,
    key_takeaways: JSON.stringify(['Takeaway 1', 'Takeaway 2']),
    content_md: passMd,
    content_html: '<p>test</p>',
    featured_image: '/media/articles/10018/cover.webp',
    image_alt: 'Alt cover',
    status: 'draft',
    manual_hold: 1,
    has_editorial_approval: false,
    enforce_sentence_keywords: true
  });

  const rinaCheckA6Pass = passDoD.gateA.checks.find(c => c.id === 'A.6_JOKO_READABILITY');
  console.log(`  2. Rina Gate A: A.6_JOKO_READABILITY: ${rinaCheckA6Pass?.status} ("${rinaCheckA6Pass?.message}")`);

  const passJev = await runJevQualitySupervision({
    articleId: 99999,
    slug: 'test-passing-paragraph-slug',
    candidateContent: passMd,
    focusKeyword: focusKeyword,
    nadiaResult: { decision: 'READER_VOICE_PASS', overallScore: 95 }
  });
  const jevParaViolationPass = passJev.violations.some(v => v.rule_id === 'ED-PARA-01');
  console.log(`  3. JEV Quality Supervision: decision=${passJev.supervision_decision}, independent_result=${passJev.independent_audit_result}, ED-PARA-01 violation=${jevParaViolationPass}`);

  // Assertions for Case 2
  if (passShortPara.passed !== true) throw new Error('Case 2 assertion failed: auditShortParagraphs did not pass!');
  if (rinaCheckA6Pass?.status !== 'PASS') throw new Error('Case 2 assertion failed: Rina did not pass A.6!');
  if (passJev.supervision_decision !== 'CONFIRM_PASS' || jevParaViolationPass) {
    throw new Error('Case 2 assertion failed: JEV did not confirm clean pass!');
  }
  console.log('  >>> RESULT CASE 2: CLEAN PASS BY RINA & JEV (PASS)\n');

  console.log('=================================================================');
  console.log('🎉 ALL SYNTHETIC CONTRACT ASSERTIONS PASSED WITH ZERO PAID API CALLS');
  console.log('=================================================================');
}

main().catch(err => {
  console.error('\n❌ FATAL TEST ERROR:', err);
  process.exit(1);
});
