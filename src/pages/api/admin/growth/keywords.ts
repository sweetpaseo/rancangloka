import type { APIRoute } from 'astro';
import { isValidAdminSession, getAdminSessionFromRequest } from '../../../../lib/auth.ts';
import { getDb } from '../../../../lib/db.ts';
import { parseKeywordPlannerCsv } from '../../../../lib/growth/research.mjs';

export const prerender = false;
export const POST: APIRoute = async (context) => {
  const { request, cookies, locals, url } = context;
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const token = cookies.get('admin_session')?.value || getAdminSessionFromRequest(request);
  if (!(await isValidAdminSession(token, env))) return new Response('Unauthorized', { status: 401 });
  if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });
  let form: FormData;
  try { form = await request.formData(); } catch { return context.redirect('/admin/research?error=invalid_csv', 303); }
  const file = form.get('keywordCsv');
  if (!(file instanceof File) || file.size < 1 || file.size > 2_000_000) return context.redirect('/admin/research?error=invalid_csv', 303);
  let rows;
  try { rows = parseKeywordPlannerCsv(await file.text()); } catch { return context.redirect('/admin/research?error=invalid_csv', 303); }
  if (!rows.length) return context.redirect('/admin/research?error=empty_csv', 303);
  const db = await getDb(locals);
  if (!db) return context.redirect('/admin/research?error=database_unavailable', 303);
  try {
    const stamp = new Date().toISOString();
    let inserted = 0;
    for (let start = 0; start < rows.length; start += 100) {
      const statements = rows.slice(start, start + 100).map((row) =>
        db.prepare('INSERT INTO growth_keyword_ideas (idea_id, keyword, avg_monthly_searches, region, source, imported_at, imported_by) SELECT ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM growth_keyword_ideas WHERE lower(keyword) = lower(?) AND region = ?)')
          .bind('kw_' + crypto.randomUUID(), row.keyword, row.avgMonthlySearches, 'ID', row.source, stamp, 'admin', row.keyword, 'ID'));
      const results = await db.batch(statements);
      inserted += (results || []).reduce((sum, item) => sum + Number(item?.meta?.changes || 0), 0);
    }
    const duplicates = Math.max(0, rows.length - inserted);
    return context.redirect('/admin/research?keywords=' + inserted + '&keyword_duplicates=' + duplicates, 303);
  } catch {
    return context.redirect('/admin/research?error=schema_missing', 303);
  }
};
