import type { APIContext, APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../lib/auth.ts';
import { getDb } from '../../../lib/db.ts';

export const prerender = false;

const SOURCES: Record<string, string> = {
  facebook: 'social',
  instagram: 'social',
  pinterest: 'social',
  threads: 'social',
  tiktok: 'social',
  newsletter: 'email',
  whatsapp: 'messaging',
};

function redirect(context: APIContext, code: string, status: 301 | 302 | 303 | 307 | 308 = 303) {
  return context.redirect('/admin/distribution?error=' + encodeURIComponent(code), status);
}
export const POST: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) return new Response('Unauthorized', { status: 401 });
  if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });

  let form: FormData;
  try { form = await request.formData(); } catch { return redirect(context, 'invalid_campaign'); }
  const campaignName = String(form.get('campaignName') || '').trim();
  const source = String(form.get('source') || '');
  const utmCampaign = String(form.get('utmCampaign') || '').trim().toLowerCase();
  const utmContent = String(form.get('utmContent') || '').trim().toLowerCase();
  const rawTarget = String(form.get('targetPath') || '').trim();

  if (!campaignName || campaignName.length > 100 || !/^[a-z0-9._-]{2,100}$/.test(utmCampaign) ||
      (utmContent && !/^[a-z0-9._-]{1,100}$/.test(utmContent)) || !SOURCES[source]) {
    return redirect(context, 'invalid_campaign');
  }
  if (!rawTarget.startsWith('/') || rawTarget.startsWith('//')) return redirect(context, 'invalid_target');

  let target: URL;
  try {
    target = new URL(rawTarget, 'https://rancangloka.com');
    if (target.protocol !== 'https:' || target.hostname !== 'rancangloka.com' || target.username || target.password) {
      return redirect(context, 'invalid_target');
    }
  } catch {
    return redirect(context, 'invalid_target');
  }
  const targetPath = target.pathname + target.search;
  const db = await getDb(locals);
  if (!db) return redirect(context, 'schema_missing');

  try {
    await db.prepare(
      'INSERT INTO growth_campaign_links (campaign_id, campaign_name, target_path, utm_source, utm_medium, utm_campaign, utm_content, created_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      'gcmp_' + globalThis.crypto.randomUUID(),
      campaignName,
      targetPath,
      source,
      SOURCES[source],
      utmCampaign,
      utmContent || null,
      new Date().toISOString(),
      'DRAFT'
    ).run();
    return context.redirect('/admin/distribution?created=1', 303);
  } catch {
    return redirect(context, 'schema_missing');
  }
};
