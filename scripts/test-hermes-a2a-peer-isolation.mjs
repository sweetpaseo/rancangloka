import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { HermesA2AClient } from '../src/lib/a2a/hermes-a2a-client.ts';

// This is an isolated child process test. Sentinel values are fabricated test
// strings; no existing credential environment or secret file is read.
process.env.HERMES_A2A_TOKEN = 'legacy-gravy-test-sentinel';
delete process.env.HERMES_A2A_TOKEN_CODEX;
const absentCodex = new HermesA2AClient({
  peerId: 'codex',
  tokenFilePath: path.join(tmpdir(), 'rancangloka-codex-credential-does-not-exist')
});
assert.equal(absentCodex.hasToken(), false, 'Codex must never fall back to the shared legacy Gravy environment token');

process.env.HERMES_A2A_TOKEN_CODEX = 'codex-test-only-sentinel';
const codex = new HermesA2AClient({
  peerId: 'codex',
  tokenFilePath: path.join(tmpdir(), 'rancangloka-codex-credential-does-not-exist')
});
assert.equal(codex.hasToken(), true);
assert.equal(codex.getTokenMetadata().source, 'ENV:codex');
assert.throws(() => new HermesA2AClient({ peerId: '../gravy' }), /Invalid A2A peer profile/);
console.log('PASS: peer-specific credential selection isolates Codex from the legacy Gravy token source');
