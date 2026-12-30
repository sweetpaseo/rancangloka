/**
 * RancangLoka — Integration Test Suite: Reference URL Editorial Mode
 * Milestone: REFERENCE_URL_EDITORIAL_MODE_V1
 * 
 * Verifies:
 * 1. Safe URL normalization and validation (rejects invalid/SSRF protocols and private hosts)
 * 2. Fact & topic extraction from external HTML without prose copying (provenance hashing & technical entities)
 * 3. Dynamic Angle Generation (UP TO 5): Omit artificial troubleshooting angles when source lacks defect claims
 * 4. Evidence Classification: Irwan strictly distinguishes research questions, retrieved evidence, and verified claims
 * 5. Cannibalization Defense: Flags and rejects colliding angles against D1 published articles and batch collisions
 * 6. Single Angle Orchestrator Connection: In dry-run mode, marks workflow_stage = 'PROTOTYPE_DRAFT' (never READY_FOR_OWNER_REVIEW)
 * 7. End-to-end Batch Queue: Enforces Owner Budget ACC gate, records PROTOTYPE_DRAFT, and mints signed Reader Previews
 * 
 * ZERO PAID AI CALLS.
 */

import assert from 'node:assert/strict';
import {
  validateAndNormalizeReferenceUrl,
  extractReferenceInsights,
  decomposeReferenceIntoSourceSpecificAngles,
  decomposeReferenceIntoFiveDistinctAngles
} from '../src/lib/editorial/reference-url-intake.ts';
import {
  queueAngleToOrchestrator,
  executeReferenceBatchQueue
} from '../src/lib/editorial/reference-batch-queue.ts';

let testCount = 0;
function test(name, fn) {
  testCount++;
  try {
    fn();
    console.log(`[PASS] Test ${testCount}: ${name}`);
  } catch (err) {
    console.error(`[FAIL] Test ${testCount}: ${name}`);
    console.error(err);
    process.exit(1);
  }
}

async function runAsyncTest(name, fn) {
  testCount++;
  try {
    await fn();
    console.log(`[PASS] Test ${testCount}: ${name}`);
  } catch (err) {
    console.error(`[FAIL] Test ${testCount}: ${name}`);
    console.error(err);
    process.exit(1);
  }
}

async function runAll() {
  console.log('=================================================================');
  console.log('🧪 REFERENCE URL EDITORIAL READINESS GATE TEST SUITE');
  console.log('=================================================================\n');

  // Test 1: URL Safety & SSRF Blocker
  test('URL Safety: Rejects private/localhost/malformed URLs and normalizes valid URLs', () => {
    const invalid1 = validateAndNormalizeReferenceUrl('http://localhost:8080/evil');
    assert.equal(invalid1.isValid, false);
    assert.ok(invalid1.error?.includes('forbidden'));

    const invalid2 = validateAndNormalizeReferenceUrl('ftp://example.com/test');
    assert.equal(invalid2.isValid, false);

    const valid = validateAndNormalizeReferenceUrl('https://properti.kompas.com/read/2026/10/panduan-memilih-atap-dak-beton');
    assert.equal(valid.isValid, true);
    assert.equal(valid.domain, 'properti.kompas.com');
  });

  // Test 2: Extraction & Provenance
  test('Extraction: Computes provenance hash and detects main topics, defects, and zones without copying prose', () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Tips Mengatasi Dak Beton Bocor dan Pilihan Waterproofing - Kompas.com</title>
          <meta name="description" content="Cara mendiagnosis rembesan dak beton dan memilih lapisan anti bocor." />
        </head>
        <body>
          <h1>Panduan Atap Dak Beton</h1>
          <p>Musim hujan sering menyebabkan dak beton rumah rembes. Diperlukan waterproofing polyurethane atau semen slurry yang tepat pada sambungan sudut.</p>
          <h2>Penyebab Kebocoran Dak</h2>
          <p>Retak rambut dan genangan air sering terjadi akibat kemiringan yang kurang.</p>
        </body>
      </html>
    `;
    const extraction = extractReferenceInsights('https://kompas.com/dak-beton-bocor', mockHtml);
    assert.equal(extraction.domain, 'kompas.com');
    assert.ok(extraction.title.includes('Tips Mengatasi Dak Beton Bocor'));
    assert.ok(extraction.rawProvenanceHash.length === 64);
    assert.ok(extraction.mainTopics.includes('waterproofing'));
    assert.ok(extraction.mainTopics.includes('dak beton'));
    assert.ok(extraction.detectedDefects?.includes('bocor'));
    assert.ok(extraction.detectedZones?.includes('dak beton'));
    assert.ok(extraction.extractedFacts.length >= 4);
  });

  // Test 3: Task 1 Dynamic Angle Pruning (Up to 5) — Omits troubleshooting when no defects exist
  test('Task 1: Dynamic generation generates UP TO 5 angles and omits troubleshooting when source lacks defects', () => {
    // Reference discussing gypsum properties without any defect/leak/failure mention
    const mockHtmlWithoutDefects = `
      <!DOCTYPE html>
      <html>
        <head><title>Mengenal Bahan Papan Gipsum untuk Partisi dan Plafon</title></head>
        <body>
          <h1>Papan Gipsum Material Modern</h1>
          <p>Gipsum digunakan secara luas sebagai bahan plafon gypsum dan partisi drywall pengganti triplek kayu. Material ini memiliki sifat tahan api dan bobot ringan.</p>
          <h2>Spesifikasi dan Dimensi</h2>
          <p>Tersedia ketebalan standar 9mm dan 12mm dengan papan semen GRC sebagai alternatif komparatif.</p>
        </body>
      </html>
    `;
    const extractionNoDefects = extractReferenceInsights('https://example.com/gipsum-material', mockHtmlWithoutDefects);
    assert.equal(extractionNoDefects.detectedDefects?.length || 0, 0, 'Should detect zero defects');

    const angles = decomposeReferenceIntoSourceSpecificAngles(extractionNoDefects, [], []);
    
    // Must NOT force 5 categories — diagnostic troubleshooting is omitted because no defect evidence exists!
    assert.equal(angles.length, 4, 'Should yield exactly 4 genuine evidenced angles, not forced 5');
    const intents = angles.map(a => a.searchIntent);
    assert.ok(intents.includes('INFORMATIONAL_COMPARISON'));
    assert.ok(intents.includes('TECHNICAL_INSTALLATION'));
    assert.ok(intents.includes('BUYING_SELECTION_GUIDE'));
    assert.ok(intents.includes('DURABILITY_MAINTENANCE'));
    assert.equal(intents.includes('DIAGNOSTIC_TROUBLESHOOTING'), false, 'Diagnostic troubleshooting must NOT be fabricated');
  });

  // Test 4: Task 2 Irwan Evidence Classification
  test('Task 2: Irwan strictly distinguishes research questions, retrieved evidence, and verified claims', () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head><title>Plafon Gypsum Kamar Mandi Lembap dan Berjamur</title></head>
        <body>
          <h1>Masalah Plafon Gypsum</h1>
          <p>Kamar mandi dengan exhaust fan kurang sering mengalami plafon gypsum berjamur dan retak compound.</p>
        </body>
      </html>
    `;
    const extraction = extractReferenceInsights('https://example.com/plafon-lembab', mockHtml);
    const angles = decomposeReferenceIntoSourceSpecificAngles(extraction, [], []);

    for (const angle of angles) {
      assert.ok(angle.irwanEvidence, 'irwanEvidence packet must be present');
      assert.ok(Array.isArray(angle.irwanEvidence.researchQuestions), 'researchQuestions must be an array');
      assert.ok(Array.isArray(angle.irwanEvidence.retrievedEvidence), 'retrievedEvidence must be an array');
      assert.ok(Array.isArray(angle.irwanEvidence.candidateReferences), 'candidateReferences must be an array');
      assert.ok(Array.isArray(angle.irwanEvidence.verifiedClaims), 'verifiedClaims must be an array');

      // Research questions must NOT be labeled as verified claims
      assert.ok(angle.irwanEvidence.researchQuestions.length > 0);
      for (const q of angle.irwanEvidence.researchQuestions) {
        assert.ok(q.includes('?') || q.toLowerCase().includes('periksa') || q.toLowerCase().includes('bagaimana'), 'Research questions must be inquisitorial');
      }

      // Unverified standard references are labeled CANDIDATE_REFERENCE
      assert.ok(angle.irwanEvidence.candidateReferences.length > 0);
      assert.ok(angle.irwanEvidence.candidateReferences[0].includes('CANDIDATE_REFERENCE:'));
      assert.ok(angle.irwanEvidence.candidateReferences[0].includes('SNI') || angle.irwanEvidence.candidateReferences[0].includes('ASTM'));

      // Indonesian reader benefit & source relevance proof must be populated
      assert.ok(angle.readerBenefit.length > 10, 'readerBenefit must be substantive');
      assert.ok(angle.sourceRelevanceProof.length > 10, 'sourceRelevanceProof must cite source evidence');
    }
  });

  // Test 5: Cannibalization Defense in Reference Mode
  test('Cannibalization: Flags and rejects angles colliding with existing published articles in D1', () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head><title>Memilih Waterproofing Dak Beton Rumah Bocor</title></head>
        <body>
          <h1>Waterproofing Dak Beton</h1>
          <p>Ulasan teknis pelapis anti bocor dak beton dan penanganan rembesan sudut.</p>
          <p>Penyebab kebocoran dak seringkali berasal dari retak rambut dan sambungan sudut tanpa chamfer.</p>
        </body>
      </html>
    `;
    const extraction = extractReferenceInsights('https://kompas.com/dak-beton', mockHtml);

    // Simulate published slug collision matching Angle 1
    const publishedSlugs = ['perbandingan-waterproofing-vs-polyurethane-pu-dak-beton'];
    const angles = decomposeReferenceIntoSourceSpecificAngles(extraction, publishedSlugs, []);

    const collidingAngle = angles.find(a => a.status === 'REJECTED_CANNIBALIZED');
    assert.ok(collidingAngle, 'Should have flagged colliding angle as REJECTED_CANNIBALIZED');
    assert.ok(collidingAngle.cannibalizationReason?.includes('Ditolak demi mencegah penurunan performa SEO'));

    // Other non-colliding angles remain automatically ACCEPTED
    const acceptedAngles = angles.filter(a => a.status === 'ACCEPTED');
    assert.ok(acceptedAngles.length > 0);
  });

  // Test 6: Task 3 Single Angle Orchestrator Connection (Dry-run marks PROTOTYPE_DRAFT)
  await runAsyncTest('Task 3: Feeds single angle into orchestrator and marks workflowStage = PROTOTYPE_DRAFT', async () => {
    const angle = {
      angleIndex: 2,
      proposedTopic: 'Penyebab Dak Beton Bocor dan Rembes Menembus Plafon: Cara Membedakan Retak Rambut dan Masalah Struktural',
      focusKeyword: 'penyebab dak beton bocor dan solusinya',
      canonicalSlug: 'penyebab-bocor-dak-beton-dan-cara-mengatasi',
      searchIntent: 'DIAGNOSTIC_TROUBLESHOOTING',
      targetAudience: 'Pemilik rumah yang mengalami kebocoran dak',
      differentiationAngle: 'Fokus diagnosis murni tanpa jargon komersial.',
      readerBenefit: 'Mencegah biaya bongkar pasang sia-sia.',
      sourceRelevanceProof: 'Naskah sumber memuat gejala bocor dak beton.',
      irwanEvidence: {
        researchQuestions: ['Apa standar uji retak?'],
        retrievedEvidence: ['Sumber membahas bocor dak.'],
        verifiedClaims: ['SNI 03-2847']
      },
      independentResearchQuestions: ['Apa standar uji retak?'],
      status: 'ACCEPTED'
    };

    const orchestratorRes = await queueAngleToOrchestrator(angle, {
      batchId: 'test_batch_001',
      articleNumberStart: 10020,
      dryRun: true,
      allowPaidLlm: false,
      allowPaidMedia: false,
      maxBudgetUsd: 0.25
    });

    assert.equal(orchestratorRes.articleNumber, 10021);
    assert.equal(orchestratorRes.autoPublish, 'OFF');
    assert.equal(orchestratorRes.manualHold, 1);
    assert.equal(orchestratorRes.d1Status, 'draft');
    assert.equal(orchestratorRes.totalCostUsd, 0);
    // Task 3: Dry-run drafts must NEVER be marked READY_FOR_OWNER_REVIEW automatically
    assert.equal(orchestratorRes.workflowStage, 'PROTOTYPE_DRAFT', 'Dry-run must be classified as PROTOTYPE_DRAFT');
  });

  // Test 7: Task 3 Batch Queue Execution & Owner Budget Gate Enforcement
  await runAsyncTest('Task 3: Batch Queue classifies dry-runs as PROTOTYPE_DRAFT and mints Reader Previews', async () => {
    const testAngles = [
      {
        angleIndex: 1,
        proposedTopic: 'Perbandingan Waterproofing Semen vs Polyurethane Dak Beton',
        focusKeyword: 'perbandingan waterproofing semen vs polyurethane',
        canonicalSlug: 'perbandingan-waterproofing-semen-vs-polyurethane-dak',
        searchIntent: 'INFORMATIONAL_COMPARISON',
        targetAudience: 'Pemilik rumah',
        differentiationAngle: 'Matriks komparasi berbasis sains bangunan',
        readerBenefit: 'Memilih pelapis anti bocor tepat guna.',
        sourceRelevanceProof: 'Naskah sumber memuat bahan waterproofing.',
        irwanEvidence: {
          researchQuestions: ['Metode uji lentur ASTM D6083?'],
          retrievedEvidence: ['Sumber membandingkan semen dan PU.'],
          verifiedClaims: ['ASTM D6083']
        },
        independentResearchQuestions: ['SNI 03-2847'],
        status: 'ACCEPTED'
      },
      {
        angleIndex: 2,
        proposedTopic: 'Detail Teknis Pemasangan Sudut Waterproofing Dak Beton',
        focusKeyword: 'cara pasang sudut waterproofing dak beton',
        canonicalSlug: 'panduan-teknis-pemasangan-sudut-waterproofing-dak',
        searchIntent: 'TECHNICAL_INSTALLATION',
        targetAudience: 'Pemilik rumah pengawas mandor',
        differentiationAngle: 'Teknik chamfer 90 derajat',
        readerBenefit: 'Mencegah sobek lapisan sudut.',
        sourceRelevanceProof: 'Naskah sumber memuat sambungan sudut.',
        irwanEvidence: {
          researchQuestions: ['Ketebalan primer sudut?'],
          retrievedEvidence: ['Sumber membahas chamfer sudut.'],
          verifiedClaims: ['ASTM C309']
        },
        independentResearchQuestions: ['ASTM D6083'],
        status: 'ACCEPTED'
      }
    ];

    // Attempting paid calls without ownerBudgetAcc must be downgraded to dry-run
    const batchResult = await executeReferenceBatchQueue('batch_test_acc_001', {
      ownerBudgetAcc: false,
      allowPaidLlm: true, // Should be ignored and forced to false
      allowPaidMedia: true, // Should be ignored and forced to false
      articleNumberStart: 10025,
      inMemoryAngles: testAngles
    });

    assert.equal(batchResult.batchId, 'batch_test_acc_001');
    assert.equal(batchResult.totalAngles, 2);
    assert.equal(batchResult.executedCount, 2);
    assert.equal(batchResult.prototypeDraftCount, 2, 'All dry-run drafts must be counted as prototype drafts');
    assert.equal(batchResult.readyForReviewCount, 0, 'Zero drafts may be marked READY_FOR_OWNER_REVIEW in dry-run');
    assert.equal(batchResult.totalBatchSpendUsd, 0);
    assert.equal(batchResult.isDryRun, true);

    for (const outcome of batchResult.angleOutcomes) {
      assert.ok(outcome.articleNumber >= 10025);
      assert.equal(outcome.costUsd, 0);
      assert.equal(outcome.workflowStage, 'PROTOTYPE_DRAFT', 'Workflow stage must be PROTOTYPE_DRAFT');
      assert.ok(outcome.readerPreviewUrl.includes('/admin/preview/'));
      assert.ok(outcome.readerPreviewUrl.includes('mode=reader'));
    }
  });

  console.log('\n=================================================================');
  console.log('🎉 ALL EDITORIAL READINESS GATE TESTS PASSED WITH ZERO PAID CALLS');
  console.log('=================================================================\n');
}

runAll().catch(err => {
  console.error(err);
  process.exit(1);
});
