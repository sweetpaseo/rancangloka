import {
  getGoogleAnalyticsResearchSignals,
  getGoogleResearchSignals,
} from './google.ts';
import { buildGoogleNewsSearchUrl, fetchGoogleNews, extractQuestionQueries } from './research.mjs';

const QUESTION_STOP_WORDS = new Set([
  'apa', 'apakah', 'bagaimana', 'dan', 'dari', 'di', 'ke', 'dengan',
  'untuk', 'yang', 'atau', 'pada', 'tentang', 'bagi',
]);

function normalizeWords(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .toLocaleLowerCase('id-ID')
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 2 && !QUESTION_STOP_WORDS.has(word));
}

function matchQueriesToTopic(topic, rows) {
  const wanted = normalizeWords(topic);
  if (!wanted.length) return [];
  const wantedSet = new Set(wanted);
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const queryWords = new Set(normalizeWords(row.query));
      const matched = [...wantedSet].filter((word) => queryWords.has(word)).length;
      return { row, matched };
    })
    .filter((item) => item.matched > 0)
    .sort((a, b) => b.matched - a.matched ||
      Number(b.row.impressions || 0) - Number(a.row.impressions || 0))
    .slice(0, 100)
    .map((item) => item.row);
}

function safeSourceError(error, fallback) {
  const code = String(error?.message || fallback);
  return /^[A-Z0-9_:-]{1,80}$/i.test(code) ? code : fallback;
}

export async function buildHermesGrowthResearchSignals(topic, db, env, options = {}) {
  const now = options.now || (() => new Date());
  const result = {
    status: 'success',
    topic,
    fetchedAt: now().toISOString(),
    questions: [],
    queries: [],
    analytics: null,
    news: [],
    trends: [],
    keywordIdeas: [],
    sourceStatus: {},
  };

  if (db) {
    try {
      const search = await (options.getGoogleResearchSignals || getGoogleResearchSignals)(db, env);
      const matchedQueries = matchQueriesToTopic(topic, search.queries);
      result.questions = extractQuestionQueries(matchedQueries, 50);
      result.queries = matchedQueries;
      result.sourceStatus.searchConsole = {
        status: 'ok',
        property: search.property,
        range: search.range,
        matchedQueries: matchedQueries.length,
        limitations: search.limitations,
      };
    } catch (error) {
      result.sourceStatus.searchConsole = {
        status: 'unavailable',
        code: safeSourceError(error, 'GSC_UNAVAILABLE'),
      };
    }

    try {
      const analytics = await (options.getGoogleAnalyticsResearchSignals || getGoogleAnalyticsResearchSignals)(db, env);
      result.analytics = analytics;
      const hasPartialErrors = Object.values(analytics.errors || {}).some(Boolean);
      result.sourceStatus.googleAnalytics = {
        status: hasPartialErrors ? 'partial' : analytics.summary ? 'ok' : 'no_data',
        property: analytics.property,
        range: analytics.range,
        scope: 'aggregate_property_context',
        errors: analytics.errors,
        limitations: analytics.limitations,
      };
    } catch (error) {
      result.sourceStatus.googleAnalytics = {
        status: 'unavailable',
        code: safeSourceError(error, 'GA4_UNAVAILABLE'),
      };
    }

    try {
      const observations = await db.prepare(
        'SELECT topic, region, interest_score, trend_direction, period_label, evidence_url, notes, captured_at FROM growth_trend_observations WHERE lower(topic) = lower(?) ORDER BY captured_at DESC LIMIT 20'
      ).bind(topic).all();
      result.trends = observations.results || [];
      result.sourceStatus.trends = {
        status: 'csv_and_manual_ready',
        apiStatus: 'GOOGLE_TRENDS_ALPHA_REQUIRED',
      };
    } catch {
      result.sourceStatus.trends = { status: 'schema_missing' };
    }

    try {
      const escapedTopic = topic.replace(/[%_]/g, '');
      const ideas = await db.prepare(
        'SELECT keyword, avg_monthly_searches, region, source, imported_at FROM growth_keyword_ideas WHERE lower(keyword) LIKE lower(?) ORDER BY imported_at DESC LIMIT 50'
      ).bind('%' + escapedTopic + '%').all();
      result.keywordIdeas = ideas.results || [];
      result.sourceStatus.keywordPlanner = { status: 'csv_import_ready' };
    } catch {
      result.sourceStatus.keywordPlanner = { status: 'schema_missing' };
    }
  } else {
    result.sourceStatus.searchConsole = { status: 'database_unavailable' };
    result.sourceStatus.googleAnalytics = { status: 'database_unavailable' };
    result.sourceStatus.trends = { status: 'database_unavailable' };
    result.sourceStatus.keywordPlanner = { status: 'database_unavailable' };
  }

  try {
    result.news = await (options.fetchGoogleNews || fetchGoogleNews)(topic, { region: 'ID', limit: 10 });
    result.sourceStatus.googleNews = {
      status: 'ok',
      type: 'RSS_FEED',
      caveat: 'Unpublished API contract; feed can change; verify article claims with the publisher.',
    };
  } catch (error) {
    result.sourceStatus.googleNews = {
      status: 'unavailable',
      code: safeSourceError(error, 'NEWS_UNAVAILABLE'),
      fallbackUrl: buildGoogleNewsSearchUrl(topic, 'ID'),
    };
  }

  return result;
}
