import type { APIRoute } from 'astro';
import { loadImageLabRuns } from '../../../../lib/media/image-lab-service.ts';

export const GET: APIRoute = async ({ url }) => {
  try {
    const limitParam = url.searchParams.get('limit');
    const limit = limitParam ? Math.min(100, Math.max(1, parseInt(limitParam, 10))) : 20;

    const runs = loadImageLabRuns();
    const sliced = runs.slice(0, limit);

    return new Response(
      JSON.stringify({
        status: 'success',
        total: runs.length,
        runs: sliced
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: err?.message || 'Gagal memuat histori Image Lab.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
