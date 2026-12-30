/**
 * RancangLoka — LokaBridge MCP Server Foundation (Thin Read-Only Adapter)
 * File: src/lib/bridge/lokabridge-mcp-server.ts
 *
 * Invariants:
 * 1. Read-Only Foundation: Exposes only read-only editorial context, article search, and cannibalization checks.
 * 2. Zero Publishing Authority: No tools exist to publish, delete, or bypass editorial gates.
 * 3. Optional Layer: ChatGPT Plus & LokaBridge extension do not depend on native MCP availability.
 * 4. Reuses Shared Gateway: Directly wraps `editorial-gateway-service.ts` functions.
 */

import {
  getEditorialContext,
  searchExistingArticles,
  checkKeywordCannibalization
} from './editorial-gateway-service.ts';

export const LOKABRIDGE_MCP_MANIFEST = {
  name: 'lokabridge-editorial-mcp',
  version: '1.0.0',
  description: 'Read-only editorial context and search gateway for RancangLoka',
  capabilities: {
    tools: {
      get_editorial_context: {
        description: 'Retrieve RancangLoka editorial standards, Conversational Editorial 2.1 voice guide, Golden Article #9993 benchmark, and visual guidelines.',
        parameters: { type: 'object', properties: {} }
      },
      search_articles: {
        description: 'Search existing RancangLoka articles by topic, keyword, or slug to prevent duplication.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search term or keyword to find existing articles' }
          },
          required: ['query']
        }
      },
      check_keyword_cannibalization: {
        description: 'Verify whether a proposed SEO focus keyword or slug is available or risks cannibalizing existing articles.',
        parameters: {
          type: 'object',
          properties: {
            focus_keyword: { type: 'string', description: 'Target primary SEO keyword' },
            slug: { type: 'string', description: 'Proposed URL slug candidate' }
          },
          required: ['focus_keyword']
        }
      }
    }
  }
};

/**
 * Dispatches MCP Tool Call deterministically
 */
export async function handleMcpToolCall(
  toolName: string,
  args: Record<string, any>,
  db?: any
): Promise<{ content: Array<{ type: 'text'; text: string }>; isError?: boolean }> {
  try {
    switch (toolName) {
      case 'get_editorial_context': {
        const ctx = getEditorialContext();
        return {
          content: [{ type: 'text', text: JSON.stringify(ctx, null, 2) }]
        };
      }

      case 'search_articles': {
        const query = String(args.query || '').trim();
        const results = await searchExistingArticles(db, query);
        return {
          content: [{ type: 'text', text: JSON.stringify(results, null, 2) }]
        };
      }

      case 'check_keyword_cannibalization': {
        const kw = String(args.focus_keyword || '').trim();
        const slug = String(args.slug || '').trim();
        const result = await checkKeywordCannibalization(db, kw, slug);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
        };
      }

      default:
        return {
          content: [{ type: 'text', text: `Unknown MCP tool: ${toolName}` }],
          isError: true
        };
    }
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: `MCP Execution Error: ${err.message}` }],
      isError: true
    };
  }
}
