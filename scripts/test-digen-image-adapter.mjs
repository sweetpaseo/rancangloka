import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && context.parentURL && !/\.(ts|js|mjs|json)$/.test(specifier)) {
      const url = new URL(specifier + '.ts', context.parentURL);
      if (fs.existsSync(url)) return next(url.href, context);
    }
    return next(specifier, context);
  }
});

const {
  DigenImageAdapter,
  extractGeneratedImagesFromPayload,
  parseSseEventsFromStreamText
} = await import('../src/lib/media/digen-image-adapter.ts');

// Minimal valid 1x1 PNG binary
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`PASS: ${name}`);
  passed++;
}

await test('parseSseEventsFromStreamText extracts sequence, status, and done', () => {
  const sse = [
    'event: step\ndata: {"type":"step","sequence":1,"task_id":"task_1"}\n\n',
    'event: done\ndata: {"type":"done","sequence":2,"done":true}\n\n'
  ].join('');
  const events = parseSseEventsFromStreamText(sse);
  assert.equal(events.length, 2);
  assert.equal(events[0].sequence, 1);
  assert.equal(events[0].data.task_id, 'task_1');
  assert.equal(events[1].event, 'done');
});

await test('extractGeneratedImagesFromPayload handles block URLs and markdown images', () => {
  const payload = [
    {
      role: 'assistant',
      blocks: [
        { type: 'text', content: 'Here is the image: ![result](https://cdn.example.com/out.jpg)' },
        { type: 'image', final_url: 'https://cdn.example.com/final.png', asset_type: 'image' }
      ]
    }
  ];
  const { urls } = extractGeneratedImagesFromPayload(payload);
  assert.ok(urls.includes('https://cdn.example.com/out.jpg'));
  assert.ok(urls.includes('https://cdn.example.com/final.png'));
});

await test('DigenImageAdapter executes full conversation -> SSE -> resume -> confirm -> image fetch cleanly', async () => {
  const calls = [];
  let chatStreamAttempts = 0;
  let confirmed = false;

  const mockFetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET', auth: init.headers?.Authorization });
    const u = String(url);

    if (u.endsWith('/conversations?workflow=skill_agent')) {
      return new Response(JSON.stringify({ conversation_id: 'conv_test_1', status: 'pending' }), { status: 201 });
    }
    if (u.endsWith('/chat')) {
      chatStreamAttempts++;
      const streamText = 'event: step\ndata: {"sequence":1,"phase":"plan"}\n\n';
      return new Response(streamText, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream', 'X-Task-Id': 'task_test_1' }
      });
    }
    if (u.includes('/chat/resume/task_test_1?after_sequence=1')) {
      const streamText = [
        'event: await_confirmation\ndata: {"sequence":2,"type":"await_confirmation","task_id":"task_test_1"}\n\n',
        'event: done\ndata: {"sequence":3,"type":"done","done":true}\n\n'
      ].join('');
      return new Response(streamText, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' }
      });
    }
    if (u.endsWith('/tasks/task_test_1/countdown')) {
      confirmed = true;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (u.includes('/conversations/conv_test_1/messages')) {
      return new Response(
        JSON.stringify({
          conversation_id: 'conv_test_1',
          messages: [
            { role: 'assistant', blocks: [{ type: 'image', image_url: 'https://cdn.example.com/generated.png' }] }
          ]
        }),
        { status: 200 }
      );
    }
    if (u.endsWith('/tasks/task_test_1')) {
      return new Response(JSON.stringify({ task_id: 'task_test_1', status: 'completed' }), { status: 200 });
    }
    if (u === 'https://cdn.example.com/generated.png') {
      return new Response(TINY_PNG, { status: 200, headers: { 'Content-Type': 'image/png' } });
    }
    throw new Error('Unexpected fetch URL: ' + u);
  };

  const adapter = new DigenImageAdapter({
    apiKey: 'digen_mock_secret_123',
    skillId: 42,
    skillName: 'image_gen',
    fetchFn: mockFetch
  });

  const res = await adapter.generate({
    request_id: 'req-1',
    prompt: 'Rumah tropis modern Indonesia',
    aspect_ratio: '16:9',
    purpose: 'unit_test'
  });

  assert.equal(chatStreamAttempts, 1);
  assert.equal(confirmed, true);
  assert.equal(res.provider, 'digen_ai');
  assert.equal(res.width, 1);
  assert.equal(res.height, 1);
  assert.equal(res.mime_type, 'image/png');
  assert.ok(calls.some((c) => c.auth === 'Bearer digen_mock_secret_123'));
});

await test('DigenImageAdapter fails closed without leaking API key on 401', async () => {
  const adapter = new DigenImageAdapter({
    apiKey: 'digen_super_secret_should_not_leak',
    fetchFn: async () => new Response(JSON.stringify({ error: 'Invalid API key' }), { status: 401 })
  });
  await assert.rejects(
    () => adapter.listSkills(),
    (err) => err.code === 'AUTH_ERROR' && !err.message.includes('digen_super_secret')
  );
});

await test('DigenImageAdapter exchanges s3:// uri + asset_id + providers via /assets/presigned-urls and reads credits_consumed', async () => {
  let presignBody = null;
  const mockFetch = async (url, init = {}) => {
    const u = String(url);
    if (u.endsWith('/conversations?workflow=skill_agent')) {
      return new Response(JSON.stringify({ conversation_id: 'conv_s3_1', status: 'pending' }), { status: 201 });
    }
    if (u.endsWith('/chat')) {
      return new Response('event: done\ndata: {"sequence":1,"type":"done","done":true}\n\n', {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream', 'X-Task-Id': 'task_s3_1' }
      });
    }
    if (u.includes('/conversations/conv_s3_1/messages')) {
      return new Response(
        JSON.stringify({
          conversation_id: 'conv_s3_1',
          messages: [
            {
              role: 'assistant',
              blocks: [
                {
                  type: 'image',
                  asset_id: 'image_abc999',
                  uri: 's3://digen-agent-prod-assets/1548333/images/2026-12-30/image_abc999.jpg',
                  providers: ['aws', 'wasabi'],
                  credits_consumed: '5'
                }
              ]
            }
          ]
        }),
        { status: 200 }
      );
    }
    if (u.endsWith('/tasks/task_s3_1')) {
      return new Response(JSON.stringify({ task_id: 'task_s3_1', status: 'completed' }), { status: 200 });
    }
    if (u.endsWith('/assets/presigned-urls')) {
      presignBody = JSON.parse(init.body);
      return new Response(
        JSON.stringify({
          results: [
            {
              asset_id: 'image_abc999',
              urls: { wasabi: 'https://s3.us-west-1.wasabisys.com/digen-agent-prod-assets/image_abc999.png?sig=1' }
            }
          ]
        }),
        { status: 200 }
      );
    }
    if (u.startsWith('https://s3.us-west-1.wasabisys.com/')) {
      return new Response(TINY_PNG, { status: 200, headers: { 'Content-Type': 'image/png' } });
    }
    throw new Error('Unexpected URL: ' + u);
  };

  const adapter = new DigenImageAdapter({
    apiKey: 'digen_mock_s3_key',
    skillId: 125864,
    skillName: 'gpt-image',
    fetchFn: mockFetch
  });
  const res = await adapter.generate({
    request_id: 'req-s3',
    prompt: 'Tropical living room',
    aspect_ratio: '16:9',
    purpose: 'unit_test'
  });
  assert.deepEqual(presignBody, {
    items: [
      {
        asset_id: 'image_abc999',
        uri: 's3://digen-agent-prod-assets/1548333/images/2026-12-30/image_abc999.jpg',
        providers: ['aws', 'wasabi']
      }
    ]
  });
  assert.equal(res.cost_metadata?.billed_units, 5);
  assert.equal(res.cost_metadata?.cost_status, 'ACTUAL_VERIFIED');
  assert.equal(res.mime_type, 'image/png');
});

await test('DigenImageAdapter auto-resolves known skillName from skillId alone and sums multi-block credits accurately', async () => {
  let capturedChatBody = null;
  const mockFetch = async (url, init = {}) => {
    const u = String(url);
    if (u.endsWith('/conversations?workflow=skill_agent')) {
      return new Response(JSON.stringify({ conversation_id: 'conv_pin_1', status: 'pending' }), { status: 201 });
    }
    if (u.endsWith('/chat')) {
      capturedChatBody = JSON.parse(init.body);
      return new Response('event: done\ndata: {"sequence":1,"type":"done","done":true}\n\n', {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream', 'X-Task-Id': 'task_pin_1' }
      });
    }
    if (u.includes('/conversations/conv_pin_1/messages')) {
      return new Response(
        JSON.stringify({
          conversation_id: 'conv_pin_1',
          messages: [
            {
              role: 'assistant',
              blocks: [
                { type: 'image', image_url: 'https://cdn.example.com/step1.png', asset_id: 'img_1', credits_consumed: '1' },
                { type: 'image', image_url: 'https://cdn.example.com/step2.png', asset_id: 'img_2', credits_consumed: '15' }
              ]
            }
          ]
        }),
        { status: 200 }
      );
    }
    if (u.endsWith('/tasks/task_pin_1')) {
      return new Response(JSON.stringify({ task_id: 'task_pin_1', status: 'completed' }), { status: 200 });
    }
    if (u.startsWith('https://cdn.example.com/')) {
      return new Response(TINY_PNG, { status: 200, headers: { 'Content-Type': 'image/png' } });
    }
    throw new Error('Unexpected URL: ' + u);
  };

  // Only skillId is provided, no skillName!
  const adapter = new DigenImageAdapter({
    apiKey: 'digen_mock_pin_key',
    skillId: 125601,
    fetchFn: mockFetch
  });

  const res = await adapter.generate({
    request_id: 'req-pin',
    prompt: 'Teras rumah tropis Indonesia',
    aspect_ratio: '16:9',
    purpose: 'unit_test'
  });

  const skillBlock = capturedChatBody.blocks.find((b) => b.type === 'skill');
  assert.deepEqual(skillBlock, { type: 'skill', skill_id: 125601, name: 'krea-2' });
  const textBlock = capturedChatBody.blocks.find((b) => b.type === 'text');
  assert.match(textBlock.content, /single-pass text-to-image/i);
  assert.equal(res.model, 'krea-2');
  assert.equal(res.cost_metadata?.billed_units, 16);
});

console.log(`\nALL ${passed} DIGEN ADAPTER TESTS PASSED!`);
