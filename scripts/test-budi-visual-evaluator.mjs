import assert from 'node:assert/strict';
import {
  buildBudiVisionPrompt,
  evaluateVisualBatchWithBudi
} from '../src/lib/editorial/budi-visual-evaluator.ts';

console.log('================================================================');
console.log('🧪 TESTING BUDI MULTIMODAL VISUAL EVALUATION (HERMES-BUDI-VISION-1)');
console.log('================================================================\n');

// Test 1: Prompt structure building
const prompt = buildBudiVisionPrompt({
  topic: 'Smart Lock Pintu Utama',
  articleSlug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
  items: [
    {
      slot_key: 'inline_1_mortise_cylinder',
      candidate_id: 'cand_10030_kling_inline1_mortise_v2',
      title: 'Inline 1: Escutcheon Luar Smart Lock',
      caption: 'Tampilan pelat luar smart lock pada pintu kayu.',
      alt_text: 'Pelat luar smart lock pada pintu kayu.',
      image_url_or_base64: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10030/derivatives/art10030_inline_1_mortise_cylinder_1200w.webp'
    }
  ]
});

assert.ok(prompt.systemPrompt.includes('Budi (media_director_primary)'));
assert.ok(prompt.systemPrompt.includes('Skala & Proporsi Nyata'));
assert.equal(prompt.userMessageParts.length, 2); // 1 text + 1 image_url
assert.equal(prompt.userMessageParts[0].type, 'text');
assert.equal(prompt.userMessageParts[1].type, 'image_url');
console.log('  ✅ PASS: Test 01: Multimodal prompt and message parts constructed accurately');

// Test 2: Fallback when Vision is unconfigured / unauthorized (Safety Invariant)
const fallbackResult = await evaluateVisualBatchWithBudi({
  topic: 'Smart Lock Pintu Utama',
  articleSlug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
  items: [
    {
      slot_key: 'inline_1_mortise_cylinder',
      candidate_id: 'cand_10030_kling_inline1_mortise_v2',
      title: 'Inline 1: Escutcheon Luar Smart Lock',
      caption: 'Tampilan pelat luar smart lock pada pintu kayu.',
      alt_text: 'Pelat luar smart lock pada pintu kayu.'
    }
  ],
  allowPaidVisionCall: false // Safety enforcement
});

assert.equal(fallbackResult.evaluation_mode, 'DETERMINISTIC_TEXT_FALLBACK');
assert.equal(fallbackResult.requires_human_review, true);
assert.equal(fallbackResult.overall_verdict, 'NEEDS_HUMAN_REVIEW');
assert.ok(fallbackResult.batch_notes.includes('Deterministic Text Fallback'));
console.log('  ✅ PASS: Test 02: Deterministic fallback cleanly enforced with transparent capability notice');

// Test 3: Simulated mock response parsing
const mockProvider = {
  generate: async () => ({
    success: true,
    content: JSON.stringify({
      overall_verdict: 'PASS',
      batch_notes: 'All images adhere to architectural proportions and realistic lighting.',
      items: [
        {
          slot_key: 'inline_1_mortise_cylinder',
          candidate_id: 'cand_10030_kling_inline1_mortise_v2',
          visual_relevance_score: 95,
          object_anatomy_score: 92,
          proportional_scale_score: 90,
          mechanical_accuracy_score: 92,
          spatial_grounding_score: 94,
          photographic_fidelity_score: 96,
          verdict: 'PASS',
          flaws_detected: []
        }
      ]
    })
  })
};

const mockResult = await evaluateVisualBatchWithBudi({
  topic: 'Smart Lock Pintu Utama',
  articleSlug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
  items: [
    {
      slot_key: 'inline_1_mortise_cylinder',
      candidate_id: 'cand_10030_kling_inline1_mortise_v2',
      title: 'Inline 1: Escutcheon Luar Smart Lock',
      caption: 'Tampilan pelat luar smart lock pada pintu kayu.',
      alt_text: 'Pelat luar smart lock pada pintu kayu.'
    }
  ],
  provider: mockProvider,
  allowPaidVisionCall: true
});

assert.equal(mockResult.evaluation_mode, 'GENUINE_MULTIMODAL_PIXEL_INSPECTION');
assert.equal(mockResult.overall_verdict, 'PASS');
assert.equal(mockResult.requires_human_review, false);
assert.equal(mockResult.item_scorecards[0].proportional_scale_score, 90);
console.log('  ✅ PASS: Test 03: Multimodal response successfully parsed with comprehensive scorecards');

console.log('\n================================================================');
console.log('🎉 ALL 3/3 BUDI VISUAL EVALUATOR TESTS PASSED!');
console.log('================================================================\n');
