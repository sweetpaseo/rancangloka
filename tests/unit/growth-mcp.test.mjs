import test from 'node:test';
import assert from 'node:assert/strict';
import { handleGrowthResearchMcpRequest, GROWTH_RESEARCH_TOOL } from '../../src/lib/growth/mcp-research.mjs';

const endpoint = 'https://rancangloka.example/api/internal/v1/growth-research/mcp';
const token = 'local-test-token';
function request(body, authorization = 'Bearer ' + token) {
  return new Request(endpoint, {
    method: 'POST',
    headers: { Authorization: authorization, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
async function post(body, authorization, loadResearch = async (topic) => ({ status: 'success', topic })) {
  return handleGrowthResearchMcpRequest({
    request: request(body, authorization),
    expectedToken: token,
    loadResearch,
  });
}

test('MCP endpoint rejects missing configuration and unauthorized callers', async () => {
  const missing = await handleGrowthResearchMcpRequest({
    request: request({ jsonrpc: '2.0', id: 1, method: 'initialize' }, ''),
    expectedToken: '',
    loadResearch: async () => ({}),
  });
  assert.equal(missing.status, 503);
  assert.equal((await missing.json()).code, 'INTERNAL_TOOL_NOT_CONFIGURED');

  const denied = await handleGrowthResearchMcpRequest({
    request: request({ jsonrpc: '2.0', id: 1, method: 'initialize' }, 'Bearer wrong-token'),
    expectedToken: token,
    loadResearch: async () => ({}),
  });
  assert.equal(denied.status, 401);
  assert.equal((await denied.json()).code, 'UNAUTHORIZED');
});

test('MCP initialize negotiates a stateless tools-only server', async () => {
  const response = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.result.protocolVersion, '2025-03-26');
  assert.deepEqual(body.result.capabilities, { tools: { listChanged: false } });
  assert.equal(body.result.serverInfo.name, 'rancangloka-growth-research');
});

test('MCP tools/list exposes exactly one read-only research tool', async () => {
  const body = await (await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).json();
  assert.deepEqual(body.result.tools.map((tool) => tool.name), ['rancangloka_growth_research']);
  assert.equal(body.result.tools[0].inputSchema.additionalProperties, false);
  assert.deepEqual(body.result.tools[0].inputSchema.required, ['topic']);
});

test('MCP tools/call returns structured, source-labelled research data', async () => {
  let requestedTopic = '';
  const body = await (await post({
    jsonrpc: '2.0',
    id: 'call-1',
    method: 'tools/call',
    params: { name: GROWTH_RESEARCH_TOOL.name, arguments: { topic: 'plafon gypsum' } },
  }, undefined, async (topic) => {
    requestedTopic = topic;
    return { status: 'success', topic, sourceStatus: { searchConsole: { status: 'ok' }, googleAnalytics: { status: 'ok' } } };
  })).json();
  assert.equal(requestedTopic, 'plafon gypsum');
  assert.equal(body.result.structuredContent.topic, 'plafon gypsum');
  assert.equal(body.result.isError, false);
  assert.match(body.result.content[0].text, /googleAnalytics/);
});

test('MCP rejects malformed topics, unknown methods, and unknown tools safely', async () => {
  const invalid = await (await post({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: GROWTH_RESEARCH_TOOL.name, arguments: { topic: 'x' } },
  })).json();
  assert.equal(invalid.error.code, -32602);

  const unknownMethod = await (await post({ jsonrpc: '2.0', id: 4, method: 'resources/list' })).json();
  assert.equal(unknownMethod.error.code, -32601);

  const unknownTool = await (await post({
    jsonrpc: '2.0', id: 5, method: 'tools/call',
    params: { name: 'other', arguments: { topic: 'plafon gypsum' } },
  })).json();
  assert.equal(unknownTool.error.code, -32602);
});

test('MCP accepts initialization notifications without a result body', async () => {
  const response = await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.equal(response.status, 202);
  assert.equal(await response.text(), '');
});
