/**
 * RancangLoka — IndexNow Notification Helper
 *
 * Pings api.indexnow.org when articles become publicly visible
 * (scheduled auto-promotion, manual admin publish, or publisher-service).
 * Non-blocking and fail-safe: failures are logged and never abort publication.
 */

export const INDEXNOW_KEY = '7f3c9a2e8b414d6fa10c5e92b8d4713a';
export const INDEXNOW_HOST = 'rancangloka.com';
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface IndexNowNotifyOptions {
  fetchFn?: typeof fetch;
  ctx?: { waitUntil?: (promise: Promise<any>) => void };
}

export interface IndexNowNotifyResult {
  ok: boolean;
  submitted: number;
  status?: number;
  skipped?: boolean;
  error?: string;
}

/**
 * Normalizes article slugs into deduplicated canonical URLs and builds
 * the IndexNow JSON payload (capped at 10,000 URLs per protocol spec).
 */
export function buildIndexNowPayload(slugs: string[]): IndexNowPayload {
  const uniqueUrls = Array.from(
    new Set(
      slugs
        .map(s => String(s || '').trim().replace(/^\/+|\/+$/g, ''))
        .filter(Boolean)
        .map(slug => `https://${INDEXNOW_HOST}/${slug}`)
    )
  ).slice(0, 10000);

  return {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: INDEXNOW_KEY_LOCATION,
    urlList: uniqueUrls
  };
}

/**
 * Submits newly published article URLs to IndexNow without throwing.
 * Uses ctx.waitUntil when available so caller latency is unaffected.
 */
export async function notifyIndexNow(
  slugs: string[],
  options?: IndexNowNotifyOptions
): Promise<IndexNowNotifyResult> {
  const payload = buildIndexNowPayload(slugs);
  if (payload.urlList.length === 0) {
    return { ok: true, submitted: 0, skipped: true };
  }

  const fetchImpl = options?.fetchFn ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl) {
    return { ok: false, submitted: 0, error: 'FETCH_UNAVAILABLE' };
  }

  const work = (async (): Promise<IndexNowNotifyResult> => {
    try {
      const init: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload)
      };
      if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        init.signal = AbortSignal.timeout(4000);
      }
      const res = await fetchImpl(INDEXNOW_ENDPOINT, init);
      if (!res.ok) {
        console.warn(
          JSON.stringify({
            event: 'INDEXNOW_PING_NON_OK',
            status: res.status,
            submitted: payload.urlList.length
          })
        );
      }
      return {
        ok: res.ok,
        submitted: payload.urlList.length,
        status: res.status
      };
    } catch (err: any) {
      const message = err?.message || String(err);
      console.warn(
        JSON.stringify({
          event: 'INDEXNOW_PING_FAILED',
          submitted: payload.urlList.length,
          error: message
        })
      );
      return {
        ok: false,
        submitted: 0,
        error: message
      };
    }
  })();

  if (options?.ctx && typeof options.ctx.waitUntil === 'function') {
    options.ctx.waitUntil(work);
    return { ok: true, submitted: payload.urlList.length };
  }

  return work;
}
