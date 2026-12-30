import type { APIRoute } from 'astro';
import { getDb } from '../../../../lib/db';
import {
  validateAndNormalizeReferenceUrl,
  extractReferenceInsights,
  decomposeReferenceIntoSourceSpecificAngles,
  type ProposedArticleAngle
} from '../../../../lib/editorial/reference-url-intake.ts';
import { executeReferenceBatchQueue } from '../../../../lib/editorial/reference-batch-queue.ts';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = await request.json();
    const action = body?.action || (body?.url ? 'analyze' : '');

    const db = await getDb(locals);

    // ACTION: QUEUE BATCH TO MASTER EDITORIAL ORCHESTRATOR
    if (action === 'queue_batch') {
      const batchId = body?.batchId;
      if (!batchId || typeof batchId !== 'string') {
        return new Response(JSON.stringify({ success: false, error: 'batchId wajib disertakan.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const executionResult = await executeReferenceBatchQueue(batchId, {
        db,
        env: (locals as any).runtime?.env,
        ownerBudgetAcc: Boolean(body?.ownerBudgetAcc),
        allowPaidLlm: Boolean(body?.allowPaidLlm),
        allowPaidMedia: Boolean(body?.allowPaidMedia),
        maxBudgetUsd: body?.maxBudgetUsd ?? 0.30
      });

      return new Response(JSON.stringify({
        success: true,
        ...executionResult
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // ACTION: ANALYZE REFERENCE URL
    const rawUrl = body?.url;
    if (!rawUrl || typeof rawUrl !== 'string') {
      return new Response(JSON.stringify({ success: false, error: 'URL referensi wajib diisi.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const norm = validateAndNormalizeReferenceUrl(rawUrl);
    if (!norm.isValid || !norm.normalizedUrl) {
      return new Response(JSON.stringify({ success: false, error: norm.error || 'URL tidak valid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 1. Fetch content from reference URL (safe timeout & headers)
    let fetchedHtml = '';
    try {
      const res = await fetch(norm.normalizedUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) RancangLokaEditorialBot/1.0',
          'Accept': 'text/html,application/xhtml+xml'
        },
        signal: AbortSignal.timeout(10000)
      });

      if (!res.ok) {
        return new Response(JSON.stringify({
          success: false,
          error: `SOURCE_UNAVAILABLE: External reference returned HTTP ${res.status} ${res.statusText}`
        }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      fetchedHtml = await res.text();
    } catch (fetchErr: any) {
      return new Response(JSON.stringify({
        success: false,
        error: `SOURCE_UNAVAILABLE: Failed to fetch reference URL (${fetchErr.message}). Never fabricate facts.`
      }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 2. Extract facts & topics without copying prose (fail-closed if insufficient or non-architectural)
    let extraction;
    try {
      extraction = extractReferenceInsights(norm.normalizedUrl, fetchedHtml);
    } catch (extractErr: any) {
      return new Response(JSON.stringify({
        success: false,
        error: extractErr.message || 'SOURCE_UNAVAILABLE: Unable to extract architectural topics from reference page.'
      }), {
        status: 422,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 3. Query existing published slugs and keywords from D1 to prevent cannibalization
    let publishedSlugs: string[] = [];
    let publishedKeywords: string[] = [];

    if (db) {
      try {
        const stmt = db.prepare('SELECT slug, focus_keyword FROM articles WHERE status = ? LIMIT 300;');
        const rows = await stmt.bind('published').all();
        if (rows && rows.results) {
          publishedSlugs = rows.results.map((r: any) => r.slug).filter(Boolean);
          publishedKeywords = rows.results.map((r: any) => r.focus_keyword).filter(Boolean);
        }
      } catch (dbErr) {
        console.warn('Could not query published articles from D1:', dbErr);
      }
    }

    // 4. SEON & Irwan: Decompose into source-specific search intents
    const proposedAngles = decomposeReferenceIntoSourceSpecificAngles(extraction, publishedSlugs, publishedKeywords);
    const acceptedAngles = proposedAngles.filter((a: ProposedArticleAngle) => a.status === 'ACCEPTED');

    // 5. Persist durable batch and angle records to D1
    const batchId = `batch_ref_${Date.now()}`;
    if (db) {
      try {
        await db.prepare(`
          INSERT INTO reference_intake_batches (
            id, source_url, source_title, source_summary, source_provenance_hash,
            domain, total_proposed_angles, accepted_angles_count, batch_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
        `).bind(
          batchId,
          norm.normalizedUrl,
          extraction.title,
          extraction.extractedFacts.join('; '),
          extraction.rawProvenanceHash,
          norm.domain || 'unknown',
          proposedAngles.length,
          acceptedAngles.length,
          'ANALYZED'
        ).run();

        for (const angle of proposedAngles) {
          const angleId = `${batchId}_a${angle.angleIndex}`;
          await db.prepare(`
            INSERT INTO reference_intake_angles (
              id, batch_id, angle_index, proposed_topic, focus_keyword, canonical_slug,
              search_intent, target_audience, differentiation_angle, status,
              cannibalization_reason, workflow_stage
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
          `).bind(
            angleId,
            batchId,
            angle.angleIndex,
            angle.proposedTopic,
            angle.focusKeyword,
            angle.canonicalSlug,
            angle.searchIntent,
            angle.targetAudience,
            angle.differentiationAngle,
            angle.status,
            angle.cannibalizationReason || null,
            'QUEUED'
          ).run();
        }
      } catch (persistErr) {
        console.warn('Failed to insert reference batch into D1:', persistErr);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      batchId,
      sourceUrl: norm.normalizedUrl,
      sourceTitle: extraction.title,
      domain: norm.domain,
      provenanceHash: extraction.rawProvenanceHash,
      totalProposed: proposedAngles.length,
      acceptedCount: acceptedAngles.length,
      extractedFacts: extraction.extractedFacts,
      angles: proposedAngles
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    return new Response(JSON.stringify({
      success: false,
      error: `Internal analysis error: ${err.message}`
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
