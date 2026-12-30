/**
 * RancangLoka — Regression Test Suite: Object-First Editorial Visuals Policy v1.0
 * File: scripts/test-object-first-visual-policy.mjs
 *
 * Verifies end-to-end integration across all roles:
 * - Budi: Prompt compiling & anti-infographic negative defaults.
 * - Joko & Nadia: Visual briefs and storyboards default to physical objects.
 * - Rina: Photo-First QA gate and Multi-Agent Visual Quality Reviewer.
 * - Jefry: Independent editorial supervision (ED-VISUAL-01).
 * - Sari: Article Definition of Done Gate B enforcement.
 * - Runtime Verification: Evaluates Article #10013 approved candidate.
 *
 * ZERO PAID API CALLS ($0.00 / 0 units).
 */

import assert from 'node:assert/strict';
import {
  OBJECT_FIRST_POLICY_VERSION,
  FORBIDDEN_VISUAL_STYLES,
  CANONICAL_OBJECT_FIRST_NEGATIVES,
  CANONICAL_OBJECT_FIRST_POSITIVE_DIRECTION,
  compileObjectFirstPromptTokens,
  detectForbiddenVisualStyles,
  evaluateObjectFirstPolicyGate
} from '../src/lib/editorial/object-first-visual-policy.ts';

import {
  buildDeepPromptV2,
  CANONICAL_NEGATIVE_CONSTRAINTS
} from '../src/lib/editorial/budi-prompt-engine.ts';

import {
  evaluatePhotoFirstQualityGate
} from '../src/lib/editorial/photo-quality-gate.ts';

import {
  evaluateVisualCandidate
} from '../src/lib/editorial/visual-quality-reviewer.ts';

import {
  evaluateVisualSemanticGate
} from '../src/lib/editorial/visual-semantic-gate.ts';

import {
  generateEditorialVisualBriefs,
  evaluateVisualBriefObjectFirstCompliance
} from '../src/lib/editorial/visual-brief.ts';

import {
  evaluateIndependentEditorialRules
} from '../src/lib/editorial/jev-quality-supervision.ts';

import {
  evaluateArticleDoD
} from '../src/lib/editorial/article-definition-of-done.ts';

let passedTests = 0;
let totalTests = 0;

function it(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✓ [TEST ${totalTests}] ${name}`);
  } catch (err) {
    console.error(`  ✗ [TEST ${totalTests}] ${name}`);
    console.error(`    Error: ${err.message}`);
    throw err;
  }
}

async function runTests() {
  console.log('================================================================');
  console.log(`🏛️ RANCANGLOKA REGRESSION SUITE: OBJECT-FIRST EDITORIAL VISUALS (${OBJECT_FIRST_POLICY_VERSION})`);
  console.log('================================================================\n');

  // TEST 1: Policy token compilation for comparison
  it('compileObjectFirstPromptTokens enforces macro physical photography for material comparisons', () => {
    const res = compileObjectFirstPromptTokens({
      topic_type: 'material_comparison',
      subject_a: 'SPC',
      subject_b: 'Vinyl LVP'
    });
    assert.equal(res.is_infographic_forbidden, true);
    assert.equal(res.is_owner_authorized_override, false);
    assert.ok(res.positive_tokens.includes('luxury editorial macro-style photograph'));
    assert.ok(res.positive_tokens.includes('arranged side by side'));
    assert.ok(res.negative_tokens.includes('infographic'));
    assert.ok(res.negative_tokens.includes('comparison table'));
    assert.ok(res.negative_tokens.includes('presentation slide'));
  });

  // TEST 2: Policy detection of forbidden visual styles
  it('detectForbiddenVisualStyles correctly flags infographics and comparison tables in text', () => {
    const badText1 = 'An infographic comparison table of SPC vs Vinyl LVP with callout arrows';
    const badRes1 = detectForbiddenVisualStyles(badText1);
    assert.equal(badRes1.hasForbiddenStyles, true);
    assert.ok(badRes1.detectedViolations.length >= 2);

    const goodText = 'Photorealistic editorial still-life of two real flooring planks on concrete floor in morning daylight';
    const goodRes = detectForbiddenVisualStyles(goodText);
    assert.equal(goodRes.hasForbiddenStyles, false);
  });

  // TEST 3: Budi Prompt Engine defaults to Object-First for material comparisons
  it('Budi buildDeepPromptV2 compiles physical sample photography prompt for SPC vs Vinyl without infographics', () => {
    const promptSpec = buildDeepPromptV2(
      {
        slot_key: 'inline_1_material',
        main_problem: 'Perbedaan material lantai SPC vs vinyl LVP',
        visual_solution_idea: 'Foto close up sampel material berdampingan',
        reader_takeaway: 'Memahami perbedaan fisik ketebalan dan profil inti',
        primary_elements_and_relations: 'Dua sampel material tergeletak di meja',
        camera_and_context: 'Eye-level macro photography',
        errors_to_avoid: ['infographic', 'table'],
        required_visual_evidence: ['Tampak ketebalan', 'Tekstur kayu matte'],
        visual_media_type: 'MATERIAL_COMPARISON',
        caption_intent: 'Foto still life perbandingan sampel fisik',
        draft_alt_text: 'Dua sampel lantai SPC dan Vinyl',
        non_duplicate_justification: 'Fokus pada material fisik'
      },
      {
        article_slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah'
      }
    );

    assert.ok(promptSpec.compiled_prompt.includes('Close-up still-life photograph of two genuine flooring material samples'));
    assert.ok(promptSpec.compiled_prompt.includes('placed side by side'));
    assert.ok(promptSpec.negative_prompt.includes('infographic'));
    assert.ok(promptSpec.negative_prompt.includes('comparison table'));
    assert.ok(promptSpec.negative_prompt.includes('presentation slide'));
    assert.ok(!promptSpec.compiled_prompt.includes('infographic comparison table'));
  });

  // TEST 4: Budi unlocks schematic mode ONLY when owner authorization token is present
  it('Budi buildDeepPromptV2 unlocks technical schematic when valid owner authorization token is provided', () => {
    const promptSpec = buildDeepPromptV2(
      {
        slot_key: 'inline_1_material',
        main_problem: 'Perbedaan material lantai SPC vs vinyl LVP',
        visual_solution_idea: 'Skema teknis potongan melintang',
        reader_takeaway: 'Memahami lapisan inti',
        primary_elements_and_relations: 'Diagram potongan melintang',
        camera_and_context: 'Flat technical elevation',
        errors_to_avoid: [],
        required_visual_evidence: ['Lapisan', 'Anotasi'],
        visual_media_type: 'MATERIAL_COMPARISON',
        caption_intent: 'Skema ilustratif potongan',
        draft_alt_text: 'Skema potongan',
        non_duplicate_justification: 'Detail lapisan',
        allow_infographic_override: true,
        owner_authorization_token: 'OWNER_AUTH_20261122_SCHEMATIC'
      },
      {
        article_slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah'
      }
    );

    assert.ok(promptSpec.compiled_prompt.includes('Technical architectural comparison schematic'));
  });

  // TEST 5: Rina Photo-First Quality Gate evaluates object_first_editorial
  it('Rina evaluatePhotoFirstQualityGate rejects candidate with infographic styling without override', () => {
    const result = evaluatePhotoFirstQualityGate({
      candidate_id: 'cand_bad_infographic_01',
      slot_key: 'inline_1_material',
      photo_role: 'relevant_detail',
      target_heading: 'Mengenal Perbedaan Inti',
      caption: 'Infographic comparison table of SPC vs Vinyl',
      alt_text: 'Infographic table',
      house_profile: {},
      prompt: 'High-res infographic comparison table showing SPC vs Vinyl specs with callout arrows',
      negative_prompt: 'blurry, watermark', // missing anti-infographic negatives!
      observed: {
        is_diagram_or_vector: true,
        has_text_or_watermark: false,
        has_currency_or_price: false,
        has_cgi_plastic_gloss: false,
        has_ai_deformities: false,
        cabinet_material_matches_profile: true,
        countertop_material_matches_profile: true,
        wall_color_matches_profile: true,
        fixed_landmarks_preserved: true,
        structural_plausibility_ok: true,
        shot_scope: 'CLOSE_DETAIL',
        reference_conditioning_verified: true
      }
    });

    assert.equal(result.gates.object_first_editorial.status, 'FAIL');
    assert.equal(result.overall_verdict, 'REJECTED');
    assert.ok(result.rejection_reasons.some(r => r.includes('[OBJECT_FIRST_FAIL]')));
  });

  // TEST 6: Rina Photo-First Quality Gate passes valid photorealistic material still-life
  it('Rina evaluatePhotoFirstQualityGate passes clean photorealistic material still-life', () => {
    const result = evaluatePhotoFirstQualityGate({
      candidate_id: 'cand_good_macro_01',
      slot_key: 'inline_1_material',
      photo_role: 'relevant_detail',
      target_heading: 'Mengenal Perbedaan Inti',
      caption: 'Foto perbandingan sampel fisik lantai SPC dan vinyl LVP yang diletakkan berdampingan.',
      alt_text: 'Dua sampel fisik material lantai di atas permukaan netral dalam pencahayaan alami.',
      house_profile: {},
      prompt: 'Macro photograph of two flooring samples side by side on concrete in soft window daylight',
      negative_prompt: 'infographic, comparison table, presentation slide, CGI, cartoon',
      observed: {
        is_diagram_or_vector: false,
        has_text_or_watermark: false,
        has_currency_or_price: false,
        has_cgi_plastic_gloss: false,
        has_ai_deformities: false,
        cabinet_material_matches_profile: true,
        countertop_material_matches_profile: true,
        wall_color_matches_profile: true,
        fixed_landmarks_preserved: true,
        structural_plausibility_ok: true,
        shot_scope: 'CLOSE_DETAIL',
        reference_conditioning_verified: true
      }
    });

    assert.equal(result.gates.object_first_editorial.status, 'PASS');
    assert.equal(result.gates.object_first_editorial.score, 100);
  });

  // TEST 7: Rina Multi-Agent Visual Quality Reviewer penalizes forbidden styles
  it('Rina evaluateVisualCandidate sets COMMERCIAL_BROCHURE and FAIL for infographic styling', () => {
    const scorecard = evaluateVisualCandidate({
      candidate_id: 'cand_test_infographic_01',
      slot_key: 'inline_1_material',
      model: 'seedream-pro',
      cost_usd: 0.0675,
      contract: {
        slot_key: 'inline_1_material',
        main_problem: 'Perbedaan material',
        required_visual_evidence: ['Tampak ketebalan']
      },
      signals: {
        caption: 'Tabel infografis perbandingan SPC dan Vinyl',
        prompt: 'Infographic comparison table with labels and arrows',
        negative_prompt: 'blurry',
        is_photorealistic: false,
        is_buildable: true
      }
    });

    assert.equal(scorecard.rina_review.verdict, 'FAIL');
    assert.equal(scorecard.rina_review.editorial_dignity, 'COMMERCIAL_BROCHURE');
    assert.equal(scorecard.gate_verdict, 'REJECTED');
    assert.ok(scorecard.hard_reject_reasons.some(r => r.includes('[RINA] Gambar melanggar kebijakan Object-First Editorial')));
  });

  // TEST 8: Visual Semantic Gate flags forbidden styles in manifest
  it('evaluateVisualSemanticGate fails object alignment when manifest visual item has infographic keywords without override', () => {
    const manifest = {
      manifest_version: '3.2.0',
      article_id: '12',
      article_slug: 'spc-vs-vinyl',
      featured: { src: '/img.jpg', alt: 'Alt', caption: 'Cap' },
      visual_items: [
        {
          visual_id: 'bad_item_1',
          slot_key: 'inline_1',
          media_type: 'photograph',
          priority: 'essential',
          placement: { target_heading_text: 'Perbedaan Inti', position: 'after_heading' },
          visual_purpose: 'Menampilkan infographic comparison table of spc vs vinyl',
          caption: 'Infographic comparison table',
          alt_text: 'Tabel perbandingan',
          storage_key: '/img.jpg'
        }
      ]
    };

    const res = evaluateVisualSemanticGate(manifest, '## Perbedaan Inti\n\nIsi paragraf...');
    assert.equal(res.passed, false);
    assert.equal(res.checks.object_alignment.passed, false);
    assert.ok(res.violations.some(v => v.includes('melanggar kebijakan Object-First Editorial')));
  });

  // TEST 9: Joko Visual Brief defaults to physical sample photography for comparisons
  it('Joko generateEditorialVisualBriefs produces physical still-life visual briefs for comparisons', () => {
    const briefs = generateEditorialVisualBriefs({
      article_slug: 'spc-vs-vinyl',
      title: 'Perbedaan Lantai SPC vs Vinyl (LVP)',
      content: '## Perbandingan Fisik\n\nPembahasan perbandingan...',
      isExplicitlyRequested: true
    });

    assert.ok(briefs.length > 0);
    const compBrief = briefs.find(b => b.visual_class === 'COMPARATIVE_VISUAL');
    assert.ok(compBrief);
    assert.ok(compBrief.visual_goal.includes('fotografi still-life editorial makro'));
    assert.ok(compBrief.caption_intent.includes('perbandingan sampel fisik'));

    const compliance = evaluateVisualBriefObjectFirstCompliance(compBrief);
    assert.equal(compliance.compliant, true);
  });

  // TEST 10: Jefry Supervision flags ED-VISUAL-01 discrepancy when forbidden styles are found
  it('Jefry evaluateIndependentEditorialRules flags ED-VISUAL-01 for forbidden infographic prose/caption', () => {
    const markdown = `# Judul Artikel
## Pembahasan
Berikut adalah infographic comparison table yang membandingkan kedua material dengan callout arrows.`;

    const audit = evaluateIndependentEditorialRules(markdown, { focusKeyword: 'perbandingan lantai' });
    assert.equal(audit.status, 'VIOLATIONS_FOUND');
    const visualViolation = audit.violations.find(v => v.rule_id === 'ED-VISUAL-01');
    assert.ok(visualViolation);
    assert.equal(visualViolation.problem_type, 'FORBIDDEN_INFOGRAPHIC_STYLE');
  });

  // TEST 11: Sari Article Definition of Done Gate B enforces Object-First policy
  it('Sari evaluateArticleDoD Gate B blocks publication if visual manifest contains unauthorized infographics', () => {
    const articleInput = {
      id: 12,
      slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
      title: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
      description: 'Panduan lengkap komparasi lantai SPC vs vinyl LVP untuk hunian tropis.',
      content_md: `# Judul\n\n## Subbab 1\n\nIsi...\n\n## Subbab 2\n\nIsi...`,
      featured_image: '/media/articles/10013/derivatives/cover.webp',
      approved_photos: {
        cover_approved: true,
        inline_approved_count: 2,
        total_inline_slots: 2
      },
      faqs: [{ q: '1', a: '1' }, { q: '2', a: '2' }, { q: '3', a: '3' }],
      key_takeaways: ['Satu', 'Dua', 'Tiga'],
      visual_manifest: {
        visual_items: [
          {
            visual_id: 'cand_bad_table',
            caption: 'Infographic comparison table for flooring options',
            alt_text: 'Table comparison'
          }
        ]
      }
    };

    const dodRes = evaluateArticleDoD(articleInput);
    const gateBCheck = dodRes.gateB.checks.find(c => c.id === 'B.6_OBJECT_FIRST_VISUAL_POLICY');
    assert.ok(gateBCheck);
    assert.equal(gateBCheck.status, 'BLOCKED');
    assert.equal(dodRes.gateB.status, 'BLOCKED');
    assert.ok(dodRes.gateB.blockingReasons.some(r => r.includes('OBJECT_FIRST_VIOLATION')));
  });

  // TEST 12: Runtime Verification for Article #10013 approved material photography candidate
  it('Runtime Verification: Article #10013 approved macro material photo complies with all Object-First gates', () => {
    const candidateInput = {
      candidate_id: 'spc_vs_lvp_editorial_comparison_1795307574669',
      slot_key: 'inline_1_material',
      photo_role: 'relevant_detail',
      target_heading: 'Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel',
      caption: 'Close-up still life sampel lantai SPC dan Vinyl LVP berdampingan di atas permukaan netral.',
      alt_text: 'Dua sampel fisik lantai SPC dan vinyl LVP diletakkan berdampingan memperlihatkan profil potongan kaku dan fleksibel.',
      house_profile: {},
      prompt: 'A close-up still-life of two flooring samples placed side by side on a clean neutral surface in soft natural daylight. One sample clearly reads as SPC: thicker, denser, rigid-core construction with a firm straight profile. The other sample clearly reads as vinyl LVP: thinner, more flexible.',
      negative_prompt: CANONICAL_OBJECT_FIRST_NEGATIVES.join(', '),
      observed: {
        is_diagram_or_vector: false,
        has_text_or_watermark: false,
        has_currency_or_price: false,
        has_cgi_plastic_gloss: false,
        has_ai_deformities: false,
        cabinet_material_matches_profile: true,
        countertop_material_matches_profile: true,
        wall_color_matches_profile: true,
        fixed_landmarks_preserved: true,
        structural_plausibility_ok: true,
        shot_scope: 'CLOSE_DETAIL',
        reference_conditioning_verified: true
      }
    };

    const gateRes = evaluatePhotoFirstQualityGate(candidateInput);
    assert.equal(gateRes.gates.object_first_editorial.status, 'PASS');
    assert.equal(gateRes.gates.object_first_editorial.score, 100);
    assert.equal(gateRes.gates.object_first_editorial.violations.length, 0);
  });

  console.log(`\n================================================================`);
  console.log(`🎉 ALL ${passedTests}/${totalTests} TESTS PASSED SUCCESSFULLY!`);
  console.log(`================================================================\n`);
}

runTests().catch(e => {
  console.error('\n❌ TEST SUITE FAILED:', e);
  process.exit(1);
});
