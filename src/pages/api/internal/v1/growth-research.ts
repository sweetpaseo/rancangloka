import type { APIRoute } from 'astro';
import { getDb } from '../../../../lib/db.ts';
import { getGoogleResearchSignals } from '../../../../lib/growth/google.ts';
import { fetchGoogleNews } from '../../../../lib/growth/research.mjs';
import { growthBearerTokenMatches } from '../../../../lib/growth/internal-auth.mjs';

export const prerender = false;
export const GET: APIRoute = async ({ request, locals, url }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const expected = String(env.HERMES_GROWTH_RESEARCH_TOKEN || '');
  if (!expected) return Response.json({ status: 'error', code: 'INTERNAL_TOOL_NOT_CONFIGURED' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const authorization = request.headers.get('Authorization') || '';
  if (!(await growthBearerTokenMatches(authorization, expected))) return Response.json({ status: 'error', code: 'UNAUTHORIZED' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const topic = String(url.searchParams.get('topic') || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (topic.length < 2) return Response.json({ status: 'error', code: 'TOPIC_REQUIRED' }, { status: 400 });
  const result: any = { status: 'success', topic, fetchedAt: new Date().toISOString(), questions: [], queries: [], news: [], trends: [], keywordIdeas: [], sourceStatus: {} };
  const db = await getDb(locals);
  if (db) {
    try {
      const signals = await getGoogleResearchSignals(db, env);
      result.questions = signals.questions; result.queries = signals.queries;
      result.sourceStatus.searchConsole = { status: 'ok', range: signals.range, limitations: signals.limitations };
    } catch (error: any) { result.sourceStatus.searchConsole = { status: 'unavailable', code: String(error?.message || 'GSC_UNAVAILABLE').slice(0, 80) }; }
    try {
      const trend = await db.prepare('SELECT topic, region, interest_score, trend_direction, period_label, evidence_url, notes, captured_at FROM growth_trend_observations WHERE lower(topic) = lower(?) ORDER BY captured_at DESC LIMIT 20').bind(topic).all();
      result.trends = trend.results || []; result.sourceStatus.trends = { status: 'manual_observations', apiStatus: 'GOOGLE_TRENDS_ALPHA_REQUIRED' };
    } catch { result.sourceStatus.trends = { status: 'schema_missing' }; }
    try {
      const ideas = await db.prepare('SELECT keyword, avg_monthly_searches, region, source, imported_at FROM growth_keyword_ideas WHERE lower(keyword) LIKE lower(?) ORDER BY imported_at DESC LIMIT 100').bind('%' + topic.replace(/[%_]/g, '') + '%').all();
      result.keywordIdeas = ideas.results || []; result.sourceStatus.keywordPlanner = { status: 'csv_import_ready' };
    } catch { result.sourceStatus.keywordPlanner = { status: 'schema_missing' }; }
  } else {
    result.sourceStatus.searchConsole = { status: 'database_unavailable' };
    result.sourceStatus.trends = { status: 'database_unavailable' };
    result.sourceStatus.keywordPlanner = { status: 'database_unavailable' };
  }
  try {
    result.news = await fetchGoogleNews(topic, { region: 'ID', limit: 20 });
    result.sourceStatus.googleNews = { status: 'ok', type: 'RSS_FEED', caveat: 'Unpublished API contract; feed can change.' };
  } catch (error: any) { result.sourceStatus.googleNews = { status: 'unavailable', code: String(error?.message || 'NEWS_UNAVAILABLE').slice(0, 80) }; }
  return Response.json(result, { headers: { 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow' } });
};
