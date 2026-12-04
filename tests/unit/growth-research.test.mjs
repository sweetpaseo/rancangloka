import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleNewsFeedUrl,
  buildGoogleTrendsExploreUrl,
  parseGoogleNewsRss,
  extractQuestionQueries,
  parseKeywordPlannerCsv,
  fetchGoogleNews,
} from '../../src/lib/growth/research.mjs';
import { growthBearerTokenMatches } from '../../src/lib/growth/internal-auth.mjs';

test('Google News URL encodes a topic and constrains region', () => {
  const url = new URL(buildGoogleNewsFeedUrl('plafon rumah tropis', 'ID'));
  assert.equal(url.hostname, 'news.google.com');
  assert.equal(url.searchParams.get('q'), 'plafon rumah tropis');
  assert.equal(url.searchParams.get('ceid'), 'ID:id');
  assert.throws(() => buildGoogleNewsFeedUrl('x', 'Indonesia'), /TOPIC_TOO_SHORT|REGION_INVALID/);
});
test('Trends URL is a Google Trends explore link for Indonesia', () => {
  const url = new URL(buildGoogleTrendsExploreUrl('ventilasi rumah'));
  assert.equal(url.hostname, 'trends.google.com');
  assert.equal(url.searchParams.get('geo'), 'ID');
  assert.equal(url.searchParams.get('q'), 'ventilasi rumah');
});
test('RSS parser extracts safe, attributed entries and skips unsafe links', () => {
  const rss = '<rss><channel><item><title><![CDATA[Kenapa rumah lembap &amp; panas?]]></title><link>https://publisher.example/a?x=1&amp;y=2</link><pubDate>Wed, 03 Dec 2026 08:00:00 GMT</pubDate><source>Publisher</source><description>Ringkasan &amp; detail</description></item><item><title>bad link</title><link>javascript:alert(1)</link></item></channel></rss>';
  const rows = parseGoogleNewsRss(rss);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Kenapa rumah lembap & panas?');
  assert.equal(rows[0].publisher, 'Publisher');
  assert.equal(rows[0].url, 'https://publisher.example/a?x=1&y=2');
  assert.equal(rows[0].source, 'google_news_rss');
});
test('RSS parser rejects non-feed and overlarge payloads', () => {
  assert.throws(() => parseGoogleNewsRss('hello'), /NEWS_FEED_INVALID/);
  assert.throws(() => parseGoogleNewsRss('<rss>' + 'x'.repeat(512001) + '</rss>'), /NEWS_FEED_TOO_LARGE/);
});
test('question extraction filters, deduplicates, and ranks actual GSC rows', () => {
  const rows = extractQuestionQueries([
    { query: 'apa itu plafon gypsum', impressions: 10, clicks: 1 },
    { query: 'Apa itu plafon gypsum', impressions: 19, clicks: 2 },
    { query: 'plafon gypsum murah', impressions: 500, clicks: 40 },
    { query: 'bagaimana memilih GRC?', impressions: 30, clicks: 3 },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].impressions, 30);
  assert.equal(rows[1].impressions, 19);
  assert.equal(rows[0].source, 'google_search_console');
});
test('Keyword Planner CSV parser handles quoted comma and monthly volume', () => {
  const rows = parseKeywordPlannerCsv('"Keyword","Avg. monthly searches"\r\n"gypsum, plafon","1,000"\r\nGRC,20');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].keyword, 'gypsum, plafon');
  assert.equal(rows[0].avgMonthlySearches, 1000);
  assert.throws(() => parseKeywordPlannerCsv('Competition,Value\r\nLow,1'), /KEYWORD_CSV_MISSING_KEYWORD_COLUMN/);
});
test('Google News fetch degrades via explicit HTTP error and forwards a bounded timeout signal', async () => {
  let called = false;
  await assert.rejects(fetchGoogleNews('rumah tropis', {
    timeoutMs: 1000,
    fetchImpl: async (url, options) => {
      called = true;
      assert.match(String(url), /^https:\/\/news\.google\.com\/rss/);
      assert.ok(options.signal);
      return new Response('unavailable', { status: 503 });
    },
  }), /NEWS_SOURCE_HTTP_503/);
  assert.equal(called, true);
});

test('Hermes bearer adapter accepts only exact configured token and rejects missing/malformed credentials', async () => {
  assert.equal(await growthBearerTokenMatches('Bearer local-test-token', 'local-test-token'), true);
  assert.equal(await growthBearerTokenMatches('bearer local-test-token', 'local-test-token'), true);
  assert.equal(await growthBearerTokenMatches('Bearer wrong-token', 'local-test-token'), false);
  assert.equal(await growthBearerTokenMatches('', 'local-test-token'), false);
  assert.equal(await growthBearerTokenMatches('Bearer local-test-token', ''), false);
});
