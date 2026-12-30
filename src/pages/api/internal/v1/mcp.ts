import type { APIRoute } from 'astro';
import { getDb, getAllArticles, getAllCategories } from '../../../../lib/db.ts';
import { authenticateDeviceRequest } from '../../../../lib/media/device-auth.ts';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, private',
  'X-Robots-Tag': 'noindex, nofollow'
};

function rpcResult(id: unknown, result: unknown) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: id ?? null, result }), {
    status: 200,
    headers: JSON_HEADERS
  });
}

function rpcError(id: unknown, code: number, message: string, status = 200) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }), {
    status,
    headers: JSON_HEADERS
  });
}

const TOOLS = [
  {
    name: 'get_published_articles',
    description: 'List recent published articles from RancangLoka D1 database.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max articles to return (1-50, default 10)' }
      }
    }
  },
  {
    name: 'get_categories',
    description: 'List all RancangLoka article categories.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  }
];

export const GET: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;
  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return rpcError(null, -32001, auth.error || 'Unauthorized', auth.statusCode || 401);
  }
  return new Response(
    JSON.stringify({
      name: 'rancangloka-mcp',
      version: '1.0.0',
      transport: 'http',
      status: 'ok'
    }),
    { status: 200, headers: JSON_HEADERS }
  );
};

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any)?.process?.env || {};
  const db = (await getDb(locals)) || env.DB || (locals as any)?.db;

  const auth = await authenticateDeviceRequest(request, db, env);
  if (!auth.authenticated) {
    return rpcError(null, -32001, auth.error || 'Unauthorized', auth.statusCode || 401);
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, 'Parse error: invalid JSON', 400);
  }

  const { id, method, params } = body || {};

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'rancangloka-mcp', version: '1.0.0' }
    });
  }

  if (method === 'notifications/initialized') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }

  if (method === 'tools/list') {
    return rpcResult(id, { tools: TOOLS });
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === 'get_published_articles') {
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 50);
      const articles = await getAllArticles(db, limit, 0, 'published');
      const summary = articles.map((a: any) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        category: a.category_name,
        published_at: a.published_at
      }));
      return rpcResult(id, {
        content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }]
      });
    }

    if (toolName === 'get_categories') {
      const categories = await getAllCategories(db);
      return rpcResult(id, {
        content: [{ type: 'text', text: JSON.stringify(categories, null, 2) }]
      });
    }

    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
};
