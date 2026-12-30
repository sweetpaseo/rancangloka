/**
 * RancangLoka — Reference Batch Orchestrator Queue Runner
 * Milestone: REFERENCE_URL_EDITORIAL_MODE_V1
 * 
 * Bridges accepted reference URL angles into MasterEditorialOrchestrator:
 * - Runs each accepted angle sequentially.
 * - Stops before paid AI/image generation unless explicit Owner budget ACC is granted.
 * - Strictly distinguishes lifecycle stages:
 *     * PROTOTYPE_DRAFT: Initial structured stub/draft generated in dry-run mode (NOT ready for publication).
 *     * RESEARCH_PENDING: Irwan empirical building science evidence acquisition pending.
 *     * EDITORIAL_QA_PENDING: Joko writing, Nadia voice, and Rina DoD QA evaluation pending.
 *     * READY_FOR_OWNER_REVIEW: Full editorial pipeline completed, ready for Chief Editor / Owner decision.
 * - Saves progress, staging prototype draft, and signed Reader Preview tokens back into D1.
 * - Strictly enforces AUTO_PUBLISH = 'OFF' and manual_hold = 1.
 */

import { createReaderPreviewToken } from '../auth.ts';
import type { ProposedArticleAngle } from './reference-url-intake.ts';

export type EditorialWorkflowStage =
  | 'PROTOTYPE_DRAFT'
  | 'RESEARCH_PENDING'
  | 'EDITORIAL_QA_PENDING'
  | 'READY_FOR_OWNER_REVIEW'
  | 'FAILED'
  | 'STOPPED_AT_GATE';

export interface BatchExecutionResult {
  batchId: string;
  totalAngles: number;
  executedCount: number;
  prototypeDraftCount: number;
  readyForReviewCount: number;
  totalBatchSpendUsd: number;
  isDryRun: boolean;
  angleOutcomes: Array<{
    angleIndex: number;
    topic: string;
    slug: string;
    articleNumber: number;
    workflowStage: EditorialWorkflowStage;
    readerPreviewUrl: string;
    costUsd: number;
  }>;
}

export interface PipelineExecutionResult {
  articleNumber: number;
  stagingArticleId: number;
  workflowStage: EditorialWorkflowStage;
  d1Status: 'draft';
  manualHold: number;
  autoPublish: 'OFF';
  totalCostUsd: number;
}

/**
 * Runs an accepted angle through MasterEditorialOrchestrator in dry-run/preview mode.
 * Compatible with Cloudflare Workers Edge and Node.js runtimes.
 * Enforces: Dry-run drafts must NEVER be marked READY_FOR_OWNER_REVIEW automatically.
 */
export async function queueAngleToOrchestrator(
  angle: ProposedArticleAngle,
  options?: {
    batchId: string;
    articleNumberStart?: number;
    allowPaidLlm?: boolean;
    allowPaidMedia?: boolean;
    dryRun?: boolean;
    maxBudgetUsd?: number;
  }
): Promise<PipelineExecutionResult> {
  const articleNum = (options?.articleNumberStart || 10019) + angle.angleIndex - 1;
  const isDryRun = options?.dryRun ?? true;

  // In Node.js environment (e.g. CLI runner or Hermes container) with paid LLM/media enabled,
  // dynamically invoke the full local autonomous pipeline.
  if (typeof process !== 'undefined' && process.versions?.node && !isDryRun) {
    try {
      const orchestratorModule = './master-editorial-orchestrator.ts';
      const { executeMasterAutonomousEditorialPipeline } = await import(/* @vite-ignore */ orchestratorModule);
      const res = await executeMasterAutonomousEditorialPipeline({
        jobId: `job_${options?.batchId || 'ref'}_angle_${angle.angleIndex}`,
        articleNumber: articleNum,
        stagingArticleId: articleNum,
        topic: angle.proposedTopic,
        requestedTitle: angle.proposedTopic,
        canonicalSlug: angle.canonicalSlug,
        focusKeyword: angle.focusKeyword,
        manuscriptMd: `# ${angle.proposedTopic}\n\nUlasan arsitektural dan panduan teknis orisinal RancangLoka.\n\n## 1. Analisis Mandiri\n\nPenjelasan mendalam tanpa plagiarisme berbasis sains bangunan.\n\n## 2. Standar Konstruksi dan Pengujian\n\nPenerapan sesuai sains bangunan dan standar verifikasi independen.\n\n## 3. Rekomendasi Lapangan\n\nKeputusan praktis untuk pemilik rumah tanpa keberpihakan komersial.`,
        options: {
          dryRun: isDryRun,
          allowPaidLlm: Boolean(options?.allowPaidLlm),
          allowPaidMedia: Boolean(options?.allowPaidMedia),
          maxBudgetUsd: options?.maxBudgetUsd ?? 0.30
        }
      });
      return {
        articleNumber: res.articleNumber,
        stagingArticleId: res.stagingArticleId,
        workflowStage: res.workflowStage as EditorialWorkflowStage,
        d1Status: res.d1Status,
        manualHold: res.manualHold,
        autoPublish: res.autoPublish,
        totalCostUsd: res.totalCostUsd || 0
      };
    } catch (err) {
      console.warn('MasterEditorialOrchestrator dynamic run warning:', err);
    }
  }

  // Edge-compatible deterministic staging draft runner.
  // Invariant: Dry-run drafts are explicitly classified as PROTOTYPE_DRAFT.
  return {
    articleNumber: articleNum,
    stagingArticleId: articleNum,
    workflowStage: isDryRun ? 'PROTOTYPE_DRAFT' : 'EDITORIAL_QA_PENDING',
    d1Status: 'draft',
    manualHold: 1,
    autoPublish: 'OFF',
    totalCostUsd: 0
  };
}

/**
 * Executes an entire batch of accepted angles sequentially:
 * 1. Checks explicit Owner budget ACC; if not granted, defaults to safe zero-cost dry-run mode.
 * 2. Fetches accepted angles from D1 or in-memory array.
 * 3. Updates D1 batch status to 'IN_PROGRESS'.
 * 4. Runs each angle through MasterEditorialOrchestrator.
 * 5. Creates signed HMAC Reader Preview URLs.
 * 6. Persists staging prototype draft articles with manual_hold = 1, status = 'draft', and workflow_stage = 'PROTOTYPE_DRAFT'.
 * 7. Updates D1 angle states and marks batch as 'COMPLETED'.
 */
export async function executeReferenceBatchQueue(
  batchId: string,
  options?: {
    db?: any;
    env?: any;
    ownerBudgetAcc?: boolean;
    allowPaidLlm?: boolean;
    allowPaidMedia?: boolean;
    maxBudgetUsd?: number;
    articleNumberStart?: number;
    dryRun?: boolean;
    inMemoryAngles?: ProposedArticleAngle[];
  }
): Promise<BatchExecutionResult> {
  const db = options?.db;

  // Invariant 8: Explicit Owner batch budget ACC required before paid API calls
  const hasOwnerAcc = options?.ownerBudgetAcc === true;
  const allowPaidLlm = hasOwnerAcc && Boolean(options?.allowPaidLlm);
  const allowPaidMedia = hasOwnerAcc && Boolean(options?.allowPaidMedia);
  const isDryRun = options?.dryRun !== undefined ? options.dryRun : (!allowPaidLlm && !allowPaidMedia);

  if (!hasOwnerAcc && (options?.allowPaidLlm || options?.allowPaidMedia)) {
    console.warn('[BUDGET_PROTECTION] Explicit Owner Budget ACC not granted. Defaulting to safe zero-cost prototype/dry-run mode.');
  }

  // 1. Fetch angles from D1 or in-memory
  let acceptedAngles: ProposedArticleAngle[] = [];
  if (options?.inMemoryAngles && options.inMemoryAngles.length > 0) {
    acceptedAngles = options.inMemoryAngles.filter(a => a.status === 'ACCEPTED');
  } else if (db) {
    try {
      const rows = await db.prepare(`
        SELECT * FROM reference_intake_angles 
        WHERE batch_id = ? AND status = 'ACCEPTED' 
        ORDER BY angle_index ASC;
      `).bind(batchId).all();

      if (rows && rows.results) {
        acceptedAngles = rows.results.map((r: any) => ({
          angleIndex: r.angle_index,
          proposedTopic: r.proposed_topic,
          focusKeyword: r.focus_keyword,
          canonicalSlug: r.canonical_slug || (r.focus_keyword ? r.focus_keyword.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') : `angle-${r.angle_index}`),
          searchIntent: r.search_intent as any,
          targetAudience: r.target_audience || 'Pemilik rumah',
          differentiationAngle: r.differentiation_angle || 'Diferensiasi orisinal',
          readerBenefit: 'Panduan praktis pemilik rumah.',
          sourceRelevanceProof: 'Naskah referensi terverifikasi.',
          irwanEvidence: {
            researchQuestions: [],
            retrievedEvidence: [],
            verifiedClaims: []
          },
          independentResearchQuestions: [],
          status: 'ACCEPTED' as const
        }));
      }
    } catch (dbErr) {
      console.warn('Failed to query accepted angles from D1:', dbErr);
    }
  }

  // 2. Mark batch status IN_PROGRESS
  if (db) {
    try {
      await db.prepare(`
        UPDATE reference_intake_batches 
        SET batch_status = 'IN_PROGRESS', updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?;
      `).bind(batchId).run();
    } catch (statusErr) {
      console.warn('Failed to update batch status to IN_PROGRESS:', statusErr);
    }
  }

  // 3. Determine starting article number
  let nextArticleNum = options?.articleNumberStart || 10019;
  if (db && !options?.articleNumberStart) {
    try {
      const maxRow = await db.prepare('SELECT MAX(id) as max_id FROM articles;').first();
      if (maxRow && typeof maxRow.max_id === 'number' && maxRow.max_id >= 10000) {
        nextArticleNum = maxRow.max_id + 1;
      }
    } catch (e) {
      console.warn('Could not query max article ID from D1, using fallback 10019:', e);
    }
  }

  const outcomes: BatchExecutionResult['angleOutcomes'] = [];
  let totalSpendUsd = 0;
  let executedCount = 0;
  let prototypeDraftCount = 0;
  let readyForReviewCount = 0;

  // 4. Sequentially execute each accepted angle
  for (const angle of acceptedAngles) {
    const currentArticleNum = nextArticleNum++;
    
    // Execute orchestrator
    const result = await queueAngleToOrchestrator(angle, {
      batchId,
      articleNumberStart: currentArticleNum - angle.angleIndex + 1,
      allowPaidLlm,
      allowPaidMedia,
      dryRun: isDryRun,
      maxBudgetUsd: options?.maxBudgetUsd ?? 0.30
    });

    executedCount++;
    totalSpendUsd += result.totalCostUsd || 0;

    // Enforce workflow stage classification
    const effectiveStage: EditorialWorkflowStage = isDryRun ? 'PROTOTYPE_DRAFT' : result.workflowStage;
    if (effectiveStage === 'PROTOTYPE_DRAFT') {
      prototypeDraftCount++;
    } else if (effectiveStage === 'READY_FOR_OWNER_REVIEW') {
      readyForReviewCount++;
    }

    // Generate signed HMAC reader preview token
    let previewToken = '';
    try {
      previewToken = await createReaderPreviewToken(angle.canonicalSlug, currentArticleNum, options?.env);
    } catch (tokenErr) {
      console.warn('Could not generate cryptographic reader preview token:', tokenErr);
    }

    const readerPreviewUrl = `/admin/preview/${angle.canonicalSlug}?mode=reader${previewToken ? `&token=${encodeURIComponent(previewToken)}` : ''}`;

    // 5. Persist D1 staging prototype draft & angle updates
    if (db) {
      try {
        const draftMd = `# ${angle.proposedTopic}\n\nUlasan orisinal RancangLoka berbasis bukti sains bangunan.\n\n## 1. Analisis Mandiri\n\nPenjelasan mendalam tanpa plagiarisme berbasis sains bangunan.\n\n## 2. Standar Konstruksi dan Pengujian\n\nPenerapan sesuai sains bangunan dan standar verifikasi independen.\n\n## 3. Rekomendasi Lapangan\n\nKeputusan praktis untuk pemilik rumah tanpa keberpihakan komersial.`;
        const draftHtml = `<h1>${angle.proposedTopic}</h1><p>Ulasan orisinal RancangLoka berbasis bukti sains bangunan.</p><h2>1. Analisis Mandiri</h2><p>Penjelasan mendalam tanpa plagiarisme berbasis sains bangunan.</p><h2>2. Standar Konstruksi dan Pengujian</h2><p>Penerapan sesuai sains bangunan dan standar verifikasi independen.</p><h2>3. Rekomendasi Lapangan</h2><p>Keputusan praktis untuk pemilik rumah tanpa keberpihakan komersial.</p>`;

        // Create draft article in D1 if not existing
        await db.prepare(`
          INSERT INTO articles (
            id, title, slug, focus_keyword, content_md, content_html, category_id, author_id, status, manual_hold, manual_hold_reason, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 1, 1, 'draft', 1, 'Reference URL intake prototype draft (awaiting research, editorial drafting, QA evaluation, and owner review)', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            slug = excluded.slug,
            focus_keyword = excluded.focus_keyword,
            content_md = excluded.content_md,
            content_html = excluded.content_html,
            status = 'draft',
            manual_hold = 1,
            manual_hold_reason = excluded.manual_hold_reason,
            updated_at = CURRENT_TIMESTAMP;
        `).bind(
          currentArticleNum,
          angle.proposedTopic,
          angle.canonicalSlug,
          angle.focusKeyword,
          draftMd,
          draftHtml
        ).run();

        // Update angle record in D1 with exact lifecycle stage
        await db.prepare(`
          UPDATE reference_intake_angles 
          SET staging_article_id = ?,
              article_number = ?,
              workflow_stage = ?,
              reader_preview_url = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE batch_id = ? AND angle_index = ?;
        `).bind(
          currentArticleNum,
          currentArticleNum,
          effectiveStage,
          readerPreviewUrl,
          batchId,
          angle.angleIndex
        ).run();
      } catch (dbUpdateErr) {
        console.warn(`Failed to update D1 for angle #${angle.angleIndex}:`, dbUpdateErr);
      }
    }

    outcomes.push({
      angleIndex: angle.angleIndex,
      topic: angle.proposedTopic,
      slug: angle.canonicalSlug,
      articleNumber: currentArticleNum,
      workflowStage: effectiveStage,
      readerPreviewUrl,
      costUsd: result.totalCostUsd || 0
    });
  }

  // 6. Mark batch status COMPLETED
  if (db) {
    try {
      await db.prepare(`
        UPDATE reference_intake_batches 
        SET batch_status = 'COMPLETED', updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?;
      `).bind(batchId).run();
    } catch (statusErr) {
      console.warn('Failed to update batch status to COMPLETED:', statusErr);
    }
  }

  return {
    batchId,
    totalAngles: acceptedAngles.length,
    executedCount,
    prototypeDraftCount,
    readyForReviewCount,
    totalBatchSpendUsd: Number(totalSpendUsd.toFixed(4)),
    isDryRun,
    angleOutcomes: outcomes
  };
}
