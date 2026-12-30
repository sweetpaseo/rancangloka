import type { APIRoute } from 'astro';
import { estimateModelCost, getLabModelInfo, SUPPORTED_LAB_MODELS } from '../../../../lib/media/image-lab-service.ts';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const { model_a, model_b, resolution = '2k', mode = 'single' } = body;

    if (!model_a) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Parameter model_a wajib disertakan.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const estA = estimateModelCost(model_a, resolution);
    let totalCost = estA.cost_usd;
    let estB = null;

    if (mode === 'comparison' && model_b) {
      estB = estimateModelCost(model_b, resolution);
      totalCost += estB.cost_usd;
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        mode,
        resolution,
        model_a: estA,
        model_b: estB,
        total_estimated_cost_usd: Number(totalCost.toFixed(4)),
        supported_models: SUPPORTED_LAB_MODELS
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: err?.message || 'Gagal menghitung estimasi biaya.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
