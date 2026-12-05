import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../../lib/auth.ts';
import { getDb } from '../../../../lib/db.ts';
import { buildGoogleTrendsExploreUrl, parseGoogleTrendsCsv } from '../../../../lib/growth/research.mjs';

export const prerender = false;
export const POST: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) return new Response('Unauthorized', { status: 401 });
  if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });
  let form: FormData;
  try { form = await request.formData(); } catch { return context.redirect('/admin/research?error=invalid_trend', 303); }
  const trendsCsv = form.get('trendsCsv');
  if (trendsCsv instanceof File && trendsCsv.size > 0) {
    const topicForCsv = String(form.get('topic') || '').trim().slice(0, 120);
    if (trendsCsv.size > 2_000_000) return context.redirect('/admin/research?error=invalid_trend_csv', 303);
    let summary;
    try { summary = parseGoogleTrendsCsv(await trendsCsv.text(), topicForCsv); }
    catch { return context.redirect('/admin/research?error=invalid_trend_csv', 303); }
    const db = await getDb(locals);
    if (!db) return context.redirect('/admin/research?error=database_unavailable', 303);
    try {
      const notes = 'Impor CSV Google Trends; ' + summary.points + ' titik; skor awal ' + summary.firstScore + ', skor akhir ' + summary.lastScore + '.';
      await db.prepare('INSERT INTO growth_trend_observations (observation_id, topic, region, interest_score, trend_direction, period_label, evidence_url, notes, captured_at, captured_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind('trend_' + crypto.randomUUID(), summary.topic, 'ID', summary.interestScore, summary.direction, summary.period, summary.evidenceUrl, notes, new Date().toISOString(), 'admin').run();
      return context.redirect('/admin/research?topic=' + encodeURIComponent(summary.topic) + '&trends_imported=1', 303);
    } catch {
      return context.redirect('/admin/research?error=schema_missing', 303);
    }
  }
  const topic = String(form.get('topic') || '').trim().slice(0, 120);
  const period = String(form.get('period') || '').trim().slice(0, 80);
  const direction = String(form.get('direction') || 'UNASSESSED');
  const rawScore = String(form.get('score') || '').trim();
  const score = rawScore ? Number(rawScore) : null;
  const notes = String(form.get('notes') || '').trim().slice(0, 800);
  if (topic.length < 2 || !period || !['RISING', 'STABLE', 'FALLING', 'UNASSESSED'].includes(direction) ||
      (score !== null && (!Number.isInteger(score) || score < 0 || score > 100))) {
    return context.redirect('/admin/research?error=invalid_trend', 303);
  }
  const db = await getDb(locals);
  if (!db) return context.redirect('/admin/research?error=database_unavailable', 303);
  try {
    await db.prepare('INSERT INTO growth_trend_observations (observation_id, topic, region, interest_score, trend_direction, period_label, evidence_url, notes, captured_at, captured_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind('trend_' + crypto.randomUUID(), topic, 'ID', score, direction, period, buildGoogleTrendsExploreUrl(topic, 'ID'), notes || null, new Date().toISOString(), 'admin').run();
    return context.redirect('/admin/research?topic=' + encodeURIComponent(topic) + '&trend=saved', 303);
  } catch {
    return context.redirect('/admin/research?error=schema_missing', 303);
  }
};
