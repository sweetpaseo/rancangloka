import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../../lib/auth.ts';
import { getDb } from '../../../../lib/db.ts';
import { getGoogleAnalyticsResearchSignals, getGoogleResearchSignals } from '../../../../lib/growth/google.ts';
import { buildGoogleNewsSearchUrl, fetchGoogleNews } from '../../../../lib/growth/research.mjs';

export const prerender = false;
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow' },
});
export const GET: APIRoute = async ({ request, cookies, locals, url }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) return json({ error: 'UNAUTHORIZED' }, 401);
  const topic = String(url.searchParams.get('topic') || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const db = await getDb(locals);
  const result: any = { topic, fetchedAt: new Date().toISOString(), sources: {}, questions: [], queries: [], news: [], trends: [], keywordIdeas: [] };
  if (topic.length >= 2) {
    try {
      result.news = await fetchGoogleNews(topic, { region: 'ID', limit: 20 });
      result.sources.googleNews = { status: 'ok', type: 'RSS_FEED', note: 'Feed penemuan berita; periksa artikel penerbit asal.' };
    } catch (error: any) {
      result.sources.googleNews = { status: 'unavailable', code: String(error?.message || 'NEWS_SOURCE_UNAVAILABLE').slice(0, 80), fallbackUrl: buildGoogleNewsSearchUrl(topic, 'ID') };
    }
  } else result.sources.googleNews = { status: 'waiting_for_topic' };
  if (db) {
    try {
      const signals = await getGoogleResearchSignals(db, env);
      result.questions = signals.questions;
      result.queries = signals.queries;
      result.gsc = { source: signals.source, property: signals.property, range: signals.range, fetchedAt: signals.fetchedAt, limitations: signals.limitations };
      result.sources.searchConsole = { status: 'ok' };
    } catch (error: any) {
      result.sources.searchConsole = { status: 'unavailable', code: String(error?.message || 'GOOGLE_SEARCH_CONSOLE_UNAVAILABLE').slice(0, 80) };
    }
    try {
      result.analytics = await getGoogleAnalyticsResearchSignals(db, env);
      const partial = Object.values(result.analytics.errors || {}).some(Boolean);
      result.sources.googleAnalytics = {
        status: partial ? 'partial' : result.analytics.summary ? 'ok' : 'no_data',
        range: result.analytics.range,
        scope: 'aggregate_property_context',
        limitations: result.analytics.limitations,
        errors: result.analytics.errors,
      };
    } catch (error: any) {
      result.sources.googleAnalytics = { status: 'unavailable', code: String(error?.message || 'GOOGLE_ANALYTICS_UNAVAILABLE').slice(0, 80) };
    }
    try {
      const rows = await db.prepare('SELECT observation_id, topic, region, interest_score, trend_direction, period_label, evidence_url, notes, captured_at FROM growth_trend_observations ORDER BY captured_at DESC LIMIT 50').all();
      result.trends = rows.results || [];
      result.sources.trends = { status: 'csv_and_manual_ready', apiAccess: 'GOOGLE_TRENDS_ALPHA_REQUIRED' };
    } catch {
      result.sources.trends = { status: 'schema_missing' };
    }
    try {
      const rows = await db.prepare('SELECT keyword, avg_monthly_searches, region, source, imported_at FROM growth_keyword_ideas ORDER BY imported_at DESC, avg_monthly_searches DESC LIMIT 100').all();
      result.keywordIdeas = rows.results || [];
      result.sources.keywordPlanner = { status: 'csv_import_ready' };
    } catch {
      result.sources.keywordPlanner = { status: 'schema_missing' };
    }
  } else {
    result.sources.searchConsole = { status: 'database_unavailable' };
    result.sources.googleAnalytics = { status: 'database_unavailable' };
    result.sources.trends = { status: 'database_unavailable' };
    result.sources.keywordPlanner = { status: 'database_unavailable' };
  }
  return json(result);
};
