import type { APIRoute } from 'astro';
import { getDb } from '../../../../lib/db.ts';
import { buildHermesGrowthResearchSignals } from '../../../../lib/growth/growth-research-service.ts';
import { growthBearerTokenMatches } from '../../../../lib/growth/internal-auth.mjs';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals, url }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const expected = String(env.HERMES_GROWTH_RESEARCH_TOKEN || '');
  if (!expected) {
    return Response.json(
      { status: 'error', code: 'INTERNAL_TOOL_NOT_CONFIGURED' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const authorization = request.headers.get('Authorization') || '';
  if (!(await growthBearerTokenMatches(authorization, expected))) {
    return Response.json(
      { status: 'error', code: 'UNAUTHORIZED' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const topic = String(url.searchParams.get('topic') || '').replace(/\\s+/g, ' ').trim().slice(0, 120);
  if (topic.length < 2) {
    return Response.json({ status: 'error', code: 'TOPIC_REQUIRED' }, { status: 400 });
  }
  const db = await getDb(locals);
  const result = await buildHermesGrowthResearchSignals(topic, db, env);
  return Response.json(result, {
    headers: { 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow' },
  });
};
