import type { APIRoute } from 'astro';
import {
  executeSingleModelLab,
  estimateModelCost,
  getLabModelInfo,
  saveImageLabRun
} from '../../../../lib/media/image-lab-service.ts';
import type { LabModelId, ImageLabRunRecord, ImageLabResultItem } from '../../../../lib/media/image-lab-types.ts';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      prompt,
      negative_prompt,
      model_a,
      model_b,
      aspect_ratio = '16:9',
      resolution = '2k',
      mode = 'single',
      confirmed = false,
      dry_run = false
    } = body;

    // 1. Validation: Prompt
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 5) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Prompt arsitektur wajib diisi minimal 5 karakter.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Validation: Model Selection
    if (!model_a) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Model A wajib dipilih.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (mode === 'comparison' && !model_b) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Mode komparasi membutuhkan Model B.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2.1 Model Availability Gate (Strictly blocks unsupported models like Kling 4.0 in live mode)
    const infoA = getLabModelInfo(model_a);
    if (!dry_run && !infoA.isAvailable) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: `Model A (${infoA.name}) saat ini tidak dapat dieksekusi: ${infoA.availabilityStatus}. Silakan pilih model yang aktif seperti Kling Image 3.0 atau Seedream 5.0 Pro.`
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (mode === 'comparison' && model_b) {
      const infoB = getLabModelInfo(model_b);
      if (!dry_run && !infoB.isAvailable) {
        return new Response(
          JSON.stringify({
            status: 'error',
            message: `Model B (${infoB.name}) saat ini tidak dapat dieksekusi: ${infoB.availabilityStatus}. Silakan pilih model yang aktif seperti Kling Image 3.0 atau Seedream 5.0 Pro.`
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 3. Validation: Cost Calculation & Mandatory Owner Confirmation
    const estA = estimateModelCost(model_a, resolution);
    let totalEstimatedCost = estA.cost_usd;
    if (mode === 'comparison' && model_b) {
      const estB = estimateModelCost(model_b, resolution);
      totalEstimatedCost += estB.cost_usd;
    }

    if (!confirmed && !dry_run) {
      return new Response(
        JSON.stringify({
          status: 'confirmation_required',
          message: `Konfirmasi Owner diperlukan: Generasi ini akan memakan estimasi biaya $${totalEstimatedCost.toFixed(4)} USD.`,
          estimated_cost_usd: totalEstimatedCost,
          models: [model_a, mode === 'comparison' ? model_b : null].filter(Boolean)
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Runtime Environment and R2 Bucket
    const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env;
    const r2Bucket = env?.MEDIA_BUCKET;

    const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const results: ImageLabResultItem[] = [];

    // 5. Execution: Model A
    const resA = await executeSingleModelLab({
      modelId: model_a as LabModelId,
      prompt: prompt.trim(),
      negativePrompt: negative_prompt ? String(negative_prompt).trim() : undefined,
      aspectRatio: aspect_ratio,
      resolution,
      runId,
      isDryRun: Boolean(dry_run),
      env,
      r2Bucket
    });
    results.push(resA);

    // 6. Execution: Model B (if comparison)
    if (mode === 'comparison' && model_b) {
      const resB = await executeSingleModelLab({
        modelId: model_b as LabModelId,
        prompt: prompt.trim(),
        negativePrompt: negative_prompt ? String(negative_prompt).trim() : undefined,
        aspectRatio: aspect_ratio,
        resolution,
        runId,
        isDryRun: Boolean(dry_run),
        env,
        r2Bucket
      });
      results.push(resB);
    }

    const actualTotalCost = results.reduce((acc, curr) => acc + (curr.cost_usd || 0), 0);

    // 7. Persist Run Record
    const runRecord: ImageLabRunRecord = {
      run_id: runId,
      created_at: new Date().toISOString(),
      prompt: prompt.trim(),
      negative_prompt: negative_prompt ? String(negative_prompt).trim() : undefined,
      aspect_ratio,
      resolution,
      mode: mode === 'comparison' ? 'comparison' : 'single',
      is_dry_run: Boolean(dry_run),
      total_cost_usd: Number(actualTotalCost.toFixed(4)),
      results
    };

    saveImageLabRun(runRecord);

    return new Response(
      JSON.stringify({
        status: 'success',
        run_id: runId,
        is_dry_run: Boolean(dry_run),
        total_cost_usd: Number(actualTotalCost.toFixed(4)),
        results
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[ImageLab API] Generation failed:', err);
    return new Response(
      JSON.stringify({
        status: 'error',
        message: err?.message || 'Terjadi kesalahan sistem saat mengeksekusi generasi Image Lab.'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
