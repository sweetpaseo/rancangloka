import type { APIRoute } from 'astro';
import { saveRating } from '../../../../lib/media/image-lab-service.ts';
import type { ImageLabRating } from '../../../../lib/media/image-lab-types.ts';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      run_id,
      model_id,
      photorealism,
      technical_accuracy,
      prompt_adherence,
      material_realism,
      overall_editorial,
      notes
    } = body;

    if (!run_id || !model_id) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Parameter run_id dan model_id wajib disertakan.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const validateScore = (val: any, name: string) => {
      const num = Number(val);
      if (isNaN(num) || num < 1 || num > 5) {
        throw new Error(`Skor '${name}' harus berupa angka antara 1 dan 5.`);
      }
      return Math.round(num);
    };

    const rating: ImageLabRating = {
      photorealism: validateScore(photorealism ?? 3, 'Photorealism'),
      technical_accuracy: validateScore(technical_accuracy ?? 3, 'Technical Architectural Accuracy'),
      prompt_adherence: validateScore(prompt_adherence ?? 3, 'Prompt Adherence'),
      material_realism: validateScore(material_realism ?? 3, 'Material Realism'),
      overall_editorial: validateScore(overall_editorial ?? 3, 'Overall Editorial Quality'),
      notes: notes ? String(notes).trim() : undefined,
      rated_at: new Date().toISOString(),
      rated_by: (locals as any)?.authActor || 'admin_operator'
    };

    const saved = saveRating(run_id, model_id, rating);
    if (!saved) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Gagal menyimpan evaluasi ke storage.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        message: 'Evaluasi kualitas visual berhasil disimpan.',
        rating
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: err?.message || 'Gagal menyimpan evaluasi rating.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
