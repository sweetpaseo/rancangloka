import type { APIRoute } from 'astro';
import { getDb } from '../../../../../lib/db.ts';
import { buildHermesGrowthResearchSignals } from '../../../../../lib/growth/growth-research-service.ts';
import { handleGrowthResearchMcpRequest } from '../../../../../lib/growth/mcp-research.mjs';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const db = await getDb(locals);
  return handleGrowthResearchMcpRequest({
    request,
    expectedToken: String(env.HERMES_GROWTH_RESEARCH_TOKEN || ''),
    loadResearch: (topic: string) => buildHermesGrowthResearchSignals(topic, db, env),
  });
};
