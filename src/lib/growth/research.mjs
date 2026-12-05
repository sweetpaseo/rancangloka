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
export function buildGoogleNewsSearchUrl(topic, region = 'ID') {
  const query = normalizeResearchTopic(topic);
  if (query.length < 2) throw new Error('TOPIC_TOO_SHORT');
  const code = String(region || 'ID').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) throw new Error('REGION_INVALID');
  const lang = code === 'ID' ? 'id' : 'en';
  const url = new URL('https://news.google.com/search');
  url.searchParams.set('q', query);
  url.searchParams.set('hl', lang);
  url.searchParams.set('gl', code);
  url.searchParams.set('ceid', code + ':' + lang);
  return url.toString();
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
  const url = buildGoogleNewsFeedUrl(topic, options.region);
  const timeoutMs = Math.min(15000, Math.max(1000, options.timeoutMs || 8000));
  const retries = Math.min(1, Math.max(0, Number.isInteger(options.retries) ? options.retries : 1));
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/rss+xml, application/xml, text/xml;q=0.9' },
        signal: controller.signal,
      });
      if (!response.ok) {
        const error = new Error('NEWS_SOURCE_HTTP_' + response.status);
        if (![429, 502, 503, 504].includes(response.status) || attempt === retries) throw error;
        lastError = error;
      } else return parseGoogleNewsRss(await response.text(), options.limit);
    } catch (error) {
      if (error?.name === 'AbortError') lastError = new Error('NEWS_TIMEOUT');
      else lastError = error;
      const transient = lastError?.message === 'NEWS_TIMEOUT' || /^NEWS_SOURCE_HTTP_(429|502|503|504)$/.test(lastError?.message || '');
      if (!transient || attempt === retries) throw lastError;
    } finally { clearTimeout(timer); }
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }
  throw lastError || new Error('NEWS_SOURCE_UNAVAILABLE');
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
function parseCsvRows(csv, maxRows = 5001) {
  const text = String(csv || '').replace(/^\uFEFF/, '');
  if (new TextEncoder().encode(text).byteLength > 2_000_000) throw new Error('CSV_TOO_LARGE');
  const rows = []; let row = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim()); cell = '';
      if (row.some((part) => part)) rows.push(row);
      row = [];
      if (rows.length > maxRows) throw new Error('CSV_TOO_MANY_ROWS');
    } else cell += char;
  }
  if (quoted) throw new Error('CSV_UNCLOSED_QUOTE');
  row.push(cell.trim()); if (row.some((part) => part)) rows.push(row);
  if (rows.length > maxRows) throw new Error('CSV_TOO_MANY_ROWS');
  return rows;
}
function parseSearchVolume(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  if (/^<\s*1$/.test(text)) return 0;
  if (!/^[\d\s,.]+$/.test(text)) return null; // ranges such as 100-1K are not exact counts
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) : null;
}
export function parseKeywordPlannerCsv(csv) {
  const rows = parseCsvRows(csv, 5001);
  if (rows.length < 2) throw new Error('KEYWORD_CSV_INVALID');
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[\s_]+/g, ' ').trim());
  const keywordIndex = headers.findIndex((h) => ['keyword', 'search term', 'kata kunci'].includes(h));
  const volumeIndex = headers.findIndex((h) => /avg\. monthly searches|average monthly searches|rata-rata penelusuran bulanan/.test(h));
  if (keywordIndex < 0) throw new Error('KEYWORD_CSV_MISSING_KEYWORD_COLUMN');
  const unique = new Map();
  for (const cells of rows.slice(1)) {
    const keyword = String(cells[keywordIndex] || '').replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!keyword) continue;
    const key = keyword.toLocaleLowerCase('id-ID');
    const volume = volumeIndex >= 0 ? parseSearchVolume(cells[volumeIndex]) : null;
    const previous = unique.get(key);
    if (!previous || (volume !== null && (previous.avgMonthlySearches === null || volume > previous.avgMonthlySearches))) {
      unique.set(key, { keyword, avgMonthlySearches: volume, source: 'google_ads_keyword_planner_csv' });
    }
  }
  return [...unique.values()];
}
export function parseGoogleTrendsCsv(csv, topic) {
  const label = normalizeResearchTopic(topic);
  if (label.length < 2) throw new Error('TOPIC_TOO_SHORT');
  const rows = parseCsvRows(csv, 5002);
  const headerIndex = rows.findIndex((row) => /^(week|date|day|month|year)$/i.test(String(row[0] || '').trim()) && row.length >= 2);
  if (headerIndex < 0) throw new Error('TRENDS_CSV_HEADER_INVALID');
  const points = [];
  for (const row of rows.slice(headerIndex + 1)) {
    const date = String(row[0] || '').trim();
    const raw = String(row[1] || '').trim();
    if (!date || !raw || !/^\d{4}[-/]\d{1,2}([-/]\d{1,2})?$/.test(date)) continue;
    const score = raw === '<1' ? 0 : (/^\d{1,3}$/.test(raw) ? Number(raw) : NaN);
    if (!Number.isInteger(score) || score < 0 || score > 100) continue;
    points.push({ date, score });
  }
  if (points.length < 2) throw new Error('TRENDS_CSV_DATA_INSUFFICIENT');
  const first = points[0].score; const last = points[points.length - 1].score;
  const direction = last - first >= 3 ? 'RISING' : first - last >= 3 ? 'FALLING' : 'STABLE';
  return {
    topic: label,
    period: points[0].date + ' to ' + points[points.length - 1].date,
    interestScore: last,
    direction,
    points: points.length,
    firstScore: first,
    lastScore: last,
    evidenceUrl: buildGoogleTrendsExploreUrl(label, 'ID'),
  };
}
