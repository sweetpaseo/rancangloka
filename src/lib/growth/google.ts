import {
  buildAuthenticatedContext,
  decryptToken,
  encryptToken,
} from '../social/vault/crypto.ts';
import { extractQuestionQueries } from './research.mjs';

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
] as const;

const CONNECTION_ID = 'rancangloka-google-growth';
const CREDENTIAL_ID = 'google-growth-refresh-v1';
const KEY_VERSION = 'GOOGLE_GROWTH_KEK_V1';
const STATE_COOKIE = 'rl_google_growth_oauth_state';
const CACHE_TTL_MS = 10 * 60 * 1000;
const reportCache = new Map<string, { expiresAt: number; report: GoogleGrowthReport }>();
let accessTokenCache: { expiresAt: number; token: string } | null = null;

type Env = {
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_GROWTH_KEK?: string;
};
type GoogleConnectionRow = {
  connection_id: string;
  encrypted_refresh_token: string;
  refresh_token_nonce: string;
  encryption_key_version: string;
  scopes_json: string;
  gsc_site_url: string | null;
  ga4_property_id: string | null;
  created_at: string;
  updated_at: string;
};
export type GoogleGrowthReport = {
  startDate: string;
  endDate: string;
  search: { clicks: number; impressions: number; ctr: number; position: number } | null;
  analytics: { users: number; sessions: number; views: number; engagementRate: number } | null;
  searchError: string;
  analyticsError: string;
  topQueries: Array<{ query: string; clicks: number; impressions: number }>;
  topPages: Array<{ page: string; clicks: number; impressions: number }>;
  campaigns: Array<{ sourceMedium: string; campaign: string; sessions: number; users: number }>;
};

export function getGoogleStateCookieName() { return STATE_COOKIE; }
export function googleOAuthConfigured(env: Env) {
  return Boolean(env?.GOOGLE_OAUTH_CLIENT_ID && env?.GOOGLE_OAUTH_CLIENT_SECRET && env?.GOOGLE_GROWTH_KEK);
}
function tokenAad() {
  return buildAuthenticatedContext(CREDENTIAL_ID, CONNECTION_ID, 'GOOGLE', 'OAUTH', KEY_VERSION, 'refresh_token');
}
function randomBase64Url(bytesCount = 32) {
  const bytes = new Uint8Array(bytesCount);
  globalThis.crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
export function createGoogleOAuthState() { return randomBase64Url(); }
export function buildGoogleAuthorizationUrl(origin: string, state: string, env: Env) {
  if (!env?.GOOGLE_OAUTH_CLIENT_ID) throw new Error('GOOGLE_OAUTH_NOT_CONFIGURED');
  const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorize.searchParams.set('client_id', env.GOOGLE_OAUTH_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', new URL('/admin/google/callback', origin).toString());
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', GOOGLE_SCOPES.join(' '));
  authorize.searchParams.set('access_type', 'offline');
  authorize.searchParams.set('include_granted_scopes', 'true');
  authorize.searchParams.set('prompt', 'consent');
  authorize.searchParams.set('state', state);
  return authorize.toString();
}
function safeErrorCode(value: unknown) {
  return typeof value === 'string' && /^[A-Z0-9_:-]{1,80}$/i.test(value) ? value : 'GOOGLE_API_ERROR';
}
async function parseJson(response: Response): Promise<any> {
  try { return await response.json(); } catch { return {}; }
}
async function exchangeToken(form: URLSearchParams) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  const body = await parseJson(response);
  if (!response.ok) {
    const code = safeErrorCode(body?.error);
    throw new Error(code === 'invalid_grant' ? 'GOOGLE_REAUTH_REQUIRED' : 'GOOGLE_TOKEN_EXCHANGE_FAILED');
  }
  return body;
}
export async function finishGoogleAuthorization(db: any, env: Env, code: string, origin: string) {
  if (!googleOAuthConfigured(env)) throw new Error('GOOGLE_OAUTH_NOT_CONFIGURED');
  const form = new URLSearchParams({
    code,
    client_id: env.GOOGLE_OAUTH_CLIENT_ID!,
    client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET!,
    redirect_uri: new URL('/admin/google/callback', origin).toString(),
    grant_type: 'authorization_code',
  });
  const tokens = await exchangeToken(form);
  const scopes = String(tokens.scope || '').split(/\s+/).filter(Boolean);
  if (!GOOGLE_SCOPES.every((scope) => scopes.includes(scope))) throw new Error('GOOGLE_REQUIRED_SCOPE_MISSING');

  let refreshToken = typeof tokens.refresh_token === 'string' ? tokens.refresh_token : '';
  if (!refreshToken) {
    const existing = await getConnectionRow(db);
    if (existing) refreshToken = await decryptToken(
      existing.encrypted_refresh_token, existing.refresh_token_nonce, env.GOOGLE_GROWTH_KEK!, tokenAad()
    );
  }
  if (!refreshToken) throw new Error('GOOGLE_REFRESH_TOKEN_MISSING');

  const encrypted = await encryptToken(refreshToken, env.GOOGLE_GROWTH_KEK!, tokenAad());
  const now = new Date().toISOString();
  await db.prepare(
    'INSERT INTO google_growth_connections (connection_id, encrypted_refresh_token, refresh_token_nonce, encryption_key_version, scopes_json, gsc_site_url, ga4_property_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?) ON CONFLICT(connection_id) DO UPDATE SET encrypted_refresh_token = excluded.encrypted_refresh_token, refresh_token_nonce = excluded.refresh_token_nonce, encryption_key_version = excluded.encryption_key_version, scopes_json = excluded.scopes_json, updated_at = excluded.updated_at'
  ).bind(CONNECTION_ID, encrypted.ciphertext, encrypted.nonce, KEY_VERSION, JSON.stringify(scopes), now, now).run();
  accessTokenCache = null;
}
async function getConnectionRow(db: any): Promise<GoogleConnectionRow | null> {
  if (!db?.prepare) return null;
  return await db.prepare(
    'SELECT connection_id, encrypted_refresh_token, refresh_token_nonce, encryption_key_version, scopes_json, gsc_site_url, ga4_property_id, created_at, updated_at FROM google_growth_connections WHERE connection_id = ? LIMIT 1'
  ).bind(CONNECTION_ID).first() as GoogleConnectionRow | null;
}
export async function getGoogleConnectionStatus(db: any) {
  try {
    const row = await getConnectionRow(db);
    if (!row) return { schemaReady: true, connected: false, siteUrl: '', ga4PropertyId: '', scopes: [], updatedAt: '' };
    let scopes: string[] = [];
    try { scopes = JSON.parse(row.scopes_json || '[]'); } catch { scopes = []; }
    return {
      schemaReady: true, connected: true,
      siteUrl: row.gsc_site_url || '', ga4PropertyId: row.ga4_property_id || '',
      scopes, updatedAt: row.updated_at,
    };
  } catch {
    return { schemaReady: false, connected: false, siteUrl: '', ga4PropertyId: '', scopes: [], updatedAt: '' };
  }
}
async function getGoogleAccessToken(db: any, env: Env): Promise<string> {
  if (!googleOAuthConfigured(env)) throw new Error('GOOGLE_OAUTH_NOT_CONFIGURED');
  if (accessTokenCache && accessTokenCache.expiresAt > Date.now()) return accessTokenCache.token;
  const row = await getConnectionRow(db);
  if (!row) throw new Error('GOOGLE_NOT_CONNECTED');
  if (row.encryption_key_version !== KEY_VERSION) throw new Error('GOOGLE_ENCRYPTION_KEY_VERSION_UNSUPPORTED');
  const refreshToken = await decryptToken(
    row.encrypted_refresh_token, row.refresh_token_nonce, env.GOOGLE_GROWTH_KEK!, tokenAad()
  );
  const tokens = await exchangeToken(new URLSearchParams({
    client_id: env.GOOGLE_OAUTH_CLIENT_ID!,
    client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET!,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  }));
  if (!tokens.access_token) throw new Error('GOOGLE_ACCESS_TOKEN_MISSING');
  accessTokenCache = { token: tokens.access_token as string, expiresAt: Date.now() + 45 * 60 * 1000 };
  return accessTokenCache.token;
}
async function googleApiJson(accessToken: string, url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      Authorization: 'Bearer ' + accessToken,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const body = await parseJson(response);
  if (!response.ok) throw new Error('GOOGLE_API_HTTP_' + response.status);
  return body;
}
export async function listGoogleProperties(db: any, env: Env) {
  const accessToken = await getGoogleAccessToken(db, env);
  const [sitesResult, accountsResult] = await Promise.allSettled([
    googleApiJson(accessToken, 'https://www.googleapis.com/webmasters/v3/sites'),
    googleApiJson(accessToken, 'https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200'),
  ]);
  const resultError = (result: PromiseSettledResult<any>) => result.status === 'rejected'
    ? safeErrorCode(result.reason?.message)
    : '';
  const sites = sitesResult.status === 'fulfilled' ? sitesResult.value : {};
  const accounts = accountsResult.status === 'fulfilled' ? accountsResult.value : {};
  const gscSites = Array.isArray(sites.siteEntry) ? sites.siteEntry.map((entry: any) => ({
    siteUrl: String(entry.siteUrl || ''), permissionLevel: String(entry.permissionLevel || ''),
  })).filter((entry: any) => isRancangLokaSite(entry.siteUrl)) : [];
  const ga4Properties: Array<{ propertyId: string; displayName: string; accountName: string }> = [];
  for (const account of Array.isArray(accounts.accountSummaries) ? accounts.accountSummaries : []) {
    for (const property of Array.isArray(account.propertySummaries) ? account.propertySummaries : []) {
      const propertyId = String(property.property || '').replace(/^properties\//, '');
      if (/^\d{4,20}$/.test(propertyId)) ga4Properties.push({
        propertyId, displayName: String(property.displayName || propertyId).slice(0, 120),
        accountName: String(account.displayName || '').slice(0, 120),
      });
    }
  }
  return {
    gscSites,
    ga4Properties,
    gscError: resultError(sitesResult),
    ga4Error: resultError(accountsResult),
  };
}
function isRancangLokaSite(siteUrl: string) {
  if (siteUrl === 'sc-domain:rancangloka.com') return true;
  try {
    const parsed = new URL(siteUrl);
    return parsed.protocol === 'https:' &&
      (parsed.hostname === 'rancangloka.com' || parsed.hostname === 'www.rancangloka.com');
  } catch { return false; }
}
export async function saveGoogleProperties(db: any, env: Env, siteUrlInput: string, ga4PropertyIdInput: string) {
  const siteUrl = siteUrlInput.trim();
  const ga4PropertyId = ga4PropertyIdInput.trim();
  if ((!siteUrl && !ga4PropertyId) ||
      (siteUrl && !isRancangLokaSite(siteUrl)) ||
      (ga4PropertyId && !/^\d{4,20}$/.test(ga4PropertyId))) {
    throw new Error('GOOGLE_PROPERTY_SELECTION_INVALID');
  }
  const available = await listGoogleProperties(db, env);
  if (siteUrl) {
    if (available.gscError) throw new Error(available.gscError);
    if (!available.gscSites.some((site: { siteUrl: string; permissionLevel: string }) => site.siteUrl === siteUrl)) {
      throw new Error('GOOGLE_SEARCH_CONSOLE_PROPERTY_NOT_ACCESSIBLE');
    }
  }
  if (ga4PropertyId) {
    if (available.ga4Error) throw new Error(available.ga4Error);
    if (!available.ga4Properties.some((property) => property.propertyId === ga4PropertyId)) {
      throw new Error('GOOGLE_ANALYTICS_PROPERTY_NOT_ACCESSIBLE');
    }
  }
  const current = await getConnectionRow(db);
  const nextSiteUrl = siteUrl || current?.gsc_site_url || null;
  const nextGa4PropertyId = ga4PropertyId || current?.ga4_property_id || null;
  await db.prepare(
    'UPDATE google_growth_connections SET gsc_site_url = ?, ga4_property_id = ?, updated_at = ? WHERE connection_id = ?'
  ).bind(nextSiteUrl, nextGa4PropertyId, new Date().toISOString(), CONNECTION_ID).run();
}
function getDateWindow() {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 27);
  const toIso = (date: Date) => date.toISOString().slice(0, 10);
  return { startDate: toIso(start), endDate: toIso(end) };
}
async function searchConsoleQuery(accessToken: string, siteUrl: string, body: any) {
  const endpoint = 'https://www.googleapis.com/webmasters/v3/sites/' +
    encodeURIComponent(siteUrl) + '/searchAnalytics/query';
  return await googleApiJson(accessToken, endpoint, { method: 'POST', body: JSON.stringify(body) });
}
async function analyticsReport(accessToken: string, propertyId: string, body: any) {
  const endpoint = 'https://analyticsdata.googleapis.com/v1beta/properties/' +
    encodeURIComponent(propertyId) + ':runReport';
  return await googleApiJson(accessToken, endpoint, { method: 'POST', body: JSON.stringify(body) });
}
function metric(row: any, index: number) {
  const value = Number(row?.metricValues?.[index]?.value || 0);
  return Number.isFinite(value) ? value : 0;
}
export async function getGoogleGrowthReport(db: any, env: Env): Promise<GoogleGrowthReport> {
  const connection = await getConnectionRow(db);
  const siteUrl = connection?.gsc_site_url || '';
  const propertyId = connection?.ga4_property_id || '';
  if (!siteUrl && !propertyId) throw new Error('GOOGLE_PROPERTIES_NOT_CONFIGURED');
  const window = getDateWindow();
  const cacheKey = siteUrl + ':' + propertyId + ':' + window.startDate + ':' + window.endDate;
  const cached = reportCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.report;
  const accessToken = await getGoogleAccessToken(db, env);

  let searchSummary: any = null;
  let queries: any = { rows: [] };
  let pages: any = { rows: [] };
  let analyticsSummary: any = null;
  let campaigns: any = { rows: [] };
  let searchError = '';
  let analyticsError = '';

  if (siteUrl) {
    try {
      [searchSummary, queries, pages] = await Promise.all([
        searchConsoleQuery(accessToken, siteUrl, { startDate: window.startDate, endDate: window.endDate, rowLimit: 1 }),
        searchConsoleQuery(accessToken, siteUrl, { startDate: window.startDate, endDate: window.endDate, dimensions: ['query'], rowLimit: 10 }),
        searchConsoleQuery(accessToken, siteUrl, { startDate: window.startDate, endDate: window.endDate, dimensions: ['page'], rowLimit: 10 }),
      ]);
    } catch (error: any) {
      searchError = safeErrorCode(error?.message);
    }
  }

  if (propertyId) {
    try {
      [analyticsSummary, campaigns] = await Promise.all([
        analyticsReport(accessToken, propertyId, {
          dateRanges: [{ startDate: window.startDate, endDate: window.endDate }],
          metrics: [{ name: 'totalUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }, { name: 'engagementRate' }],
        }),
        analyticsReport(accessToken, propertyId, {
          dateRanges: [{ startDate: window.startDate, endDate: window.endDate }],
          dimensions: [{ name: 'sessionSourceMedium' }, { name: 'sessionCampaignName' }],
          metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 15,
        }),
      ]);
    } catch (error: any) {
      analyticsError = safeErrorCode(error?.message);
    }
  }

  if (!searchSummary && !analyticsSummary) {
    throw new Error(searchError || analyticsError || 'GOOGLE_REPORT_UNAVAILABLE');
  }
  const summary = searchSummary?.rows?.[0] || {};
  const report: GoogleGrowthReport = {
    ...window,
    search: searchSummary ? {
      clicks: Number(summary.clicks || 0), impressions: Number(summary.impressions || 0),
      ctr: Number(summary.ctr || 0), position: Number(summary.position || 0),
    } : null,
    analytics: analyticsSummary ? {
      users: metric(analyticsSummary.rows?.[0], 0), sessions: metric(analyticsSummary.rows?.[0], 1),
      views: metric(analyticsSummary.rows?.[0], 2), engagementRate: metric(analyticsSummary.rows?.[0], 3),
    } : null,
    searchError,
    analyticsError,
    topQueries: (queries.rows || []).map((row: any) => ({
      query: String(row.keys?.[0] || ''), clicks: Number(row.clicks || 0), impressions: Number(row.impressions || 0),
    })),
    topPages: (pages.rows || []).map((row: any) => ({
      page: String(row.keys?.[0] || ''), clicks: Number(row.clicks || 0), impressions: Number(row.impressions || 0),
    })),
    campaigns: (campaigns.rows || []).map((row: any) => ({
      sourceMedium: String(row.dimensionValues?.[0]?.value || ''),
      campaign: String(row.dimensionValues?.[1]?.value || ''),
      sessions: metric(row, 0), users: metric(row, 1),
    })),
  };
  reportCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, report });
  return report;
}
export async function getGoogleResearchSignals(db: any, env: Env) {
  const connection = await getConnectionRow(db);
  if (!connection?.gsc_site_url) throw new Error('GOOGLE_SEARCH_CONSOLE_PROPERTY_NOT_CONFIGURED');
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 89);
  const toIso = (date: Date) => date.toISOString().slice(0, 10);
  const range = { startDate: toIso(start), endDate: toIso(end) };
  const accessToken = await getGoogleAccessToken(db, env);
  const response = await searchConsoleQuery(accessToken, connection.gsc_site_url, {
    ...range, type: 'web', dimensions: ['query'], rowLimit: 1000, dataState: 'final',
  });
  const queries = (Array.isArray(response.rows) ? response.rows : []).map((row: any) => ({
    query: String(row.keys?.[0] || '').slice(0, 220),
    clicks: Number(row.clicks || 0),
    impressions: Number(row.impressions || 0),
    ctr: Number(row.ctr || 0),
    position: Number(row.position || 0),
  })).filter((row: any) => row.query);
  return {
    source: 'google_search_console',
    property: connection.gsc_site_url,
    range,
    fetchedAt: new Date().toISOString(),
    questions: extractQuestionQueries(queries, 50),
    queries: queries.slice(0, 250),
    limitations: ['Data hanya untuk properti RancangLoka yang terverifikasi.', 'Google Search Console dapat membatasi baris kueri dan tidak mewakili seluruh pencarian publik.'],
  };
}

export async function disconnectGoogleGrowth(db: any, env: Env) {
  let revocationSucceeded = false;
  try {
    const row = await getConnectionRow(db);
    if (row && env?.GOOGLE_GROWTH_KEK) {
      const refreshToken = await decryptToken(
        row.encrypted_refresh_token, row.refresh_token_nonce, env.GOOGLE_GROWTH_KEK, tokenAad()
      );
      const response = await fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token: refreshToken }),
      });
      revocationSucceeded = response.ok;
    }
  } catch {
    // Remove the local credential regardless; Google revocation can be retried in account security.
  }
  await db.prepare('DELETE FROM google_growth_connections WHERE connection_id = ?').bind(CONNECTION_ID).run();
  reportCache.clear();
  accessTokenCache = null;
  return { revocationSucceeded };
}


const analyticsResearchCache = new Map<string, { expiresAt: number; result: any }>();

export async function getGoogleAnalyticsResearchSignals(db: any, env: Env) {
  const connection = await getConnectionRow(db);
  if (!connection?.ga4_property_id) throw new Error('GOOGLE_ANALYTICS_PROPERTY_NOT_CONFIGURED');

  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 89);
  const toIso = (date: Date) => date.toISOString().slice(0, 10);
  const range = { startDate: toIso(start), endDate: toIso(end) };
  const cacheKey = connection.ga4_property_id + ':' + range.startDate + ':' + range.endDate;
  const cached = analyticsResearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.result;

  const accessToken = await getGoogleAccessToken(db, env);
  const base = { dateRanges: [range] };
  const calls = await Promise.allSettled([
    analyticsReport(accessToken, connection.ga4_property_id, {
      ...base,
      metrics: [
        { name: 'totalUsers' },
        { name: 'sessions' },
        { name: 'engagedSessions' },
        { name: 'screenPageViews' },
        { name: 'engagementRate' },
      ],
    }),
    analyticsReport(accessToken, connection.ga4_property_id, {
      ...base,
      dimensions: [{ name: 'country' }],
      metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    }),
    analyticsReport(accessToken, connection.ga4_property_id, {
      ...base,
      dimensions: [{ name: 'deviceCategory' }],
      metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    }),
    analyticsReport(accessToken, connection.ga4_property_id, {
      ...base,
      dimensions: [{ name: 'sessionSourceMedium' }],
      metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    }),
  ]);

  const errors: Record<string, string> = {};
  const resultAt = (index: number, key: string) => {
    const outcome = calls[index];
    if (outcome.status === 'fulfilled') return outcome.value;
    errors[key] = safeErrorCode((outcome as PromiseRejectedResult).reason?.message);
    return null;
  };
  const summaryReport = resultAt(0, 'summary');
  const countryReport = resultAt(1, 'countries');
  const deviceReport = resultAt(2, 'devices');
  const sourceReport = resultAt(3, 'sources');

  if (!summaryReport && !countryReport && !deviceReport && !sourceReport) {
    throw new Error(errors.summary || errors.countries || errors.devices || errors.sources || 'GOOGLE_ANALYTICS_REPORT_UNAVAILABLE');
  }
  const rows = (report: any, keyIndex = 0) => (Array.isArray(report?.rows) ? report.rows : []).map((row: any) => ({
    value: String(row.dimensionValues?.[keyIndex]?.value || ''),
    sessions: metric(row, 0),
    users: metric(row, 1),
  })).filter((row: any) => row.value);

  const summaryRow = summaryReport?.rows?.[0];
  const result = {
    source: 'google_analytics_4',
    property: connection.ga4_property_id,
    range,
    fetchedAt: new Date().toISOString(),
    aggregation: 'PROPERTY_LEVEL_TOTALS_AND_TOP_DIMENSIONS',
    summary: summaryRow ? {
      users: metric(summaryRow, 0),
      sessions: metric(summaryRow, 1),
      engagedSessions: metric(summaryRow, 2),
      views: metric(summaryRow, 3),
      engagementRate: metric(summaryRow, 4),
    } : null,
    countries: rows(countryReport),
    devices: rows(deviceReport),
    sourceMediums: rows(sourceReport),
    errors,
    limitations: [
      'GA4 values are aggregate property-level reports for RancangLoka, not individual visitor records.',
      'Country, device, and source/medium values describe the property reporting window and are not automatically attributed to this topic.',
    ],
  };
  analyticsResearchCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, result });
  return result;
}
