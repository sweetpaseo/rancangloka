import { growthBearerTokenMatches } from './internal-auth.mjs';

export const GROWTH_RESEARCH_TOOL = Object.freeze({
  name: 'rancangloka_growth_research',
  description: 'Read-only research signals for an RancangLoka topic. Combines topic-matched Google Search Console queries, aggregate Google Analytics 4 context, Google News RSS discovery, imported Keyword Planner rows, and manually recorded Google Trends observations. Preserve source labels, date ranges, and limitations; these signals are not evidence for factual article claims.',
  inputSchema: {
    type: 'object',
    properties: {
      topic: { type: 'string', minLength: 2, maxLength: 120 },
    },
    required: ['topic'],
    additionalProperties: false,
  },
});

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, private',
  'X-Robots-Tag': 'noindex, nofollow',
};

function response(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, ...extraHeaders } });
}

function rpcError(id, code, message) {
  return response({ jsonrpc: '2.0', id, error: { code, message } });
}

function validId(id) {
  return id === null || typeof id === 'string' || (typeof id === 'number' && Number.isFinite(id));
}

function safeResearchError(error) {
  const candidate = String(error?.message || 'RESEARCH_SOURCE_UNAVAILABLE');
  return /^[A-Z0-9_:-]{1,80}$/i.test(candidate) ? candidate : 'RESEARCH_SOURCE_UNAVAILABLE';
}

export async function handleGrowthResearchMcpRequest({ request, expectedToken, loadResearch }) {
  if (!expectedToken) return response({ status: 'error', code: 'INTERNAL_TOOL_NOT_CONFIGURED' }, 503);
  const authorization = request.headers.get('Authorization') || '';
  if (!(await growthBearerTokenMatches(authorization, expectedToken))) {
    return response({ status: 'error', code: 'UNAUTHORIZED' }, 401);
  }
  if (request.method !== 'POST') return response({ status: 'error', code: 'METHOD_NOT_ALLOWED' }, 405, { Allow: 'POST' });

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return response({ status: 'error', code: 'JSON_REQUIRED' }, 415);
  }
  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > 16_384) return response({ status: 'error', code: 'REQUEST_TOO_LARGE' }, 413);

  let message;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 16_384) {
      return response({ status: 'error', code: 'REQUEST_TOO_LARGE' }, 413);
    }
    message = JSON.parse(raw);
  } catch {
    return response({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }

  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return response({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } }, 400);
  }

  if (message.method.startsWith('notifications/')) {
    return new Response(null, { status: 202, headers });
  }
  if (!Object.prototype.hasOwnProperty.call(message, 'id') || !validId(message.id)) {
    return response({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } }, 400);
  }

  if (message.method === 'initialize') {
    return response({
      jsonrpc: '2.0',
      id: message.id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'rancangloka-growth-research', version: '1.0.0' },
      },
    });
  }

  if (message.method === 'ping') {
    return response({ jsonrpc: '2.0', id: message.id, result: {} });
  }

  if (message.method === 'tools/list') {
    return response({ jsonrpc: '2.0', id: message.id, result: { tools: [GROWTH_RESEARCH_TOOL] } });
  }

  if (message.method === 'tools/call') {
    const params = message.params || {};
    if (params.name !== GROWTH_RESEARCH_TOOL.name) {
      return rpcError(message.id, -32602, 'Unknown tool');
    }
    const args = params.arguments || {};
    const topic = typeof args.topic === 'string' ? args.topic.replace(/\\s+/g, ' ').trim() : '';
    if (Object.keys(args).some((key) => key !== 'topic') || topic.length < 2 || topic.length > 120) {
      return rpcError(message.id, -32602, 'Invalid tool arguments');
    }
    try {
      const result = await loadResearch(topic);
      return response({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result) }],
          structuredContent: result,
          isError: false,
        },
      });
    } catch (error) {
      return response({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', code: safeResearchError(error) }) }],
          isError: true,
        },
      });
    }
  }

  return rpcError(message.id, -32601, 'Method not found');
}
