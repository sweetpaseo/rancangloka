const MAX_FEED_BYTES = 512_000;
const MAX_ITEMS = 30;

export function normalizeResearchTopic(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 120);
}
export function buildGoogleNewsFeedUrl(topic, region = 'ID') {
  const query = normalizeResearchTopic(topic);
  if (query.length < 2) throw new Error('TOPIC_TOO_SHORT');
  const code = String(region || 'ID').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) throw new Error('REGION_INVALID');
  const lang = code === 'ID' ? 'id' : 'en';
  const params = new URLSearchParams({ q: query, hl: lang, gl: code, ceid: code + ':' + lang });
  return 'https://news.google.com/rss/search?' + params.toString();
}
export function buildGoogleTrendsExploreUrl(topic, region = 'ID') {
  const query = normalizeResearchTopic(topic);
  if (query.length < 2) throw new Error('TOPIC_TOO_SHORT');
  const url = new URL('https://trends.google.com/trends/explore');
  url.searchParams.set('geo', String(region || 'ID').toUpperCase());
  url.searchParams.set('q', query);
  return url.toString();
}
function decodeEntities(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower === 'amp') return '&';
    if (lower === 'lt') return '<';
    if (lower === 'gt') return '>';
    if (lower === 'quot') return '"';
    if (lower === 'apos') return "'";
    const code = lower.startsWith('#x') ? parseInt(lower.slice(2), 16) : parseInt(lower.slice(1), 10);
    if (!Number.isFinite(code) || code < 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return '';
    try { return String.fromCodePoint(code); } catch { return ''; }
  });
}
function textContent(xml) {
  return decodeEntities(String(xml || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim());
}
function tag(item, name) {
  const match = item.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '\\s*>', 'i'));
  return match ? textContent(match[1]) : '';
}
export function parseGoogleNewsRss(xml, limit = MAX_ITEMS) {
  const source = String(xml || '');
  if (new TextEncoder().encode(source).byteLength > MAX_FEED_BYTES) throw new Error('NEWS_FEED_TOO_LARGE');
  if (!/<rss\b|<feed\b/i.test(source)) throw new Error('NEWS_FEED_INVALID');
  const items = [...source.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi)]
    .slice(0, Math.min(MAX_ITEMS, Math.max(1, limit)));
  const result = [];
  for (const match of items) {
    const body = match[2];
    const title = tag(body, 'title').slice(0, 300);
    const rawLink = tag(body, 'link') || (body.match(/<link\b[^>]*href=["']([^"']+)/i)?.[1] || '');
    let url;
    try {
      const candidate = new URL(decodeEntities(rawLink));
      if (!['https:', 'http:'].includes(candidate.protocol)) continue;
      url = candidate.toString();
    } catch { continue; }
    if (!title) continue;
    const rawDate = tag(body, 'pubDate') || tag(body, 'published') || tag(body, 'updated');
    const timestamp = rawDate ? Date.parse(rawDate) : NaN;
    result.push({
      title,
      url,
      publisher: (tag(body, 'source') || tag(body, 'author') || 'Google News').slice(0, 120),
      publishedAt: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null,
      snippet: tag(body, 'description').slice(0, 500),
      source: 'google_news_rss',
    });
  }
  return result;
}
export async function fetchGoogleNews(topic, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const controller = new AbortController();
  const timeoutMs = Math.min(15000, Math.max(1000, options.timeoutMs || 8000));
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(buildGoogleNewsFeedUrl(topic, options.region), {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml;q=0.9' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('NEWS_SOURCE_HTTP_' + response.status);
    return parseGoogleNewsRss(await response.text(), options.limit);
  } finally { clearTimeout(timer); }
}
export function extractQuestionQueries(rows, limit = 20) {
  const interrogative = /^(apa|apakah|bagaimana|kenapa|mengapa|kapan|di mana|dimana|berapa|bisakah|bolehkah|mana|siapa)\b/i;
  const unique = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const query = String(row?.query || '').replace(/\s+/g, ' ').trim();
    if (!query || query.length > 220 || (!interrogative.test(query) && !query.includes('?'))) continue;
    const key = query.toLocaleLowerCase('id-ID');
    const candidate = { query, clicks: Number(row.clicks) || 0, impressions: Number(row.impressions) || 0, source: 'google_search_console' };
    const old = unique.get(key);
    if (!old || candidate.impressions > old.impressions) unique.set(key, candidate);
  }
  return [...unique.values()].sort((a, b) => b.impressions - a.impressions).slice(0, Math.max(1, Math.min(100, limit)));
}
export function parseKeywordPlannerCsv(csv) {
  const lines = String(csv || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2 || lines.length > 5001) throw new Error('KEYWORD_CSV_INVALID');
  const parseRow = (line) => {
    const cells = []; let cell = ''; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' && line[i + 1] === '"' && quoted) { cell += '"'; i++; }
      else if (char === '"') quoted = !quoted;
      else if (char === ',' && !quoted) { cells.push(cell.trim()); cell = ''; }
      else cell += char;
    }
    cells.push(cell.trim());
    return cells;
  };
  const headers = parseRow(lines[0]).map((h) => h.toLowerCase().replace(/[\s_]+/g, ' ').trim());
  const keywordIndex = headers.findIndex((h) => ['keyword', 'search term', 'kata kunci'].includes(h));
  const volumeIndex = headers.findIndex((h) => /avg\. monthly searches|average monthly searches|rata-rata penelusuran bulanan/.test(h));
  if (keywordIndex < 0) throw new Error('KEYWORD_CSV_MISSING_KEYWORD_COLUMN');
  return lines.slice(1).map(parseRow).map((cells) => ({
    keyword: String(cells[keywordIndex] || '').slice(0, 220),
    avgMonthlySearches: volumeIndex >= 0 ? Number(String(cells[volumeIndex] || '').replace(/[^\d]/g, '')) || 0 : null,
    source: 'google_ads_keyword_planner_csv',
  })).filter((row) => row.keyword);
}
