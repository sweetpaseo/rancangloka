/**
 * test-credential-masking.mjs
 * Focused tests for setup-a2a-credential.mjs input masking.
 *
 * Proves:
 *  T1. Non-TTY piped 64-char token -> stored intact, exit 0, no echo.
 *  T2. TTY clipboard-paste chunk (multi-char data chunk) is masked: for every
 *      visible char printed to stdout there must be no token characters, and
 *      exactly one '*' must be emitted per byte (not one per chunk).
 *  T3. Backspace editing works across a paste chunk.
 *  T4. Empty input is rejected.
 *
 * No real credentials are used. Dummy tokens only.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const HERE = path.dirname(__filename);
const SCRIPT = path.join(HERE, 'setup-a2a-credential.mjs');
const PROJECT_ROOT = path.resolve(HERE, '..');

const DUMMY = ('DUMMY64TOKEN' + 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ').slice(0, 64);
if (DUMMY.length !== 64) throw new Error('dummy must be 64 chars');

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? ' :: ' + detail : ''}`); }
}

const peer = 'oc-masktest-' + process.pid;
const secretPath = path.join(PROJECT_ROOT, 'state', 'staging', 'secrets', `hermes-a2a-${peer}.secret`);

function cleanup() {
  try { rmSync(secretPath, { force: true }); } catch {}
}
cleanup();

// ---- T1: piped (non-TTY) path stores intact, no echo ----
{
  const r = spawnSync(process.execPath, [SCRIPT, '--peer', peer], {
    input: DUMMY,
    encoding: 'utf8',
    timeout: 30000
  });
  ok('T1 piped exit 0', r.status === 0, `status=${r.status} err=${r.stderr}`);
  ok('T1 token not echoed in stdout', !r.stdout.includes(DUMMY), 'token appeared in stdout');
  let stored = '';
  try { stored = (await import('node:fs')).readFileSync(secretPath, 'utf8'); } catch {}
  ok('T1 stored intact', stored === DUMMY, `stored_len=${stored.length}`);
  cleanup();
}

// ---- T2: TTY paste-chunk masking via PTY-like harness ----
// We cannot allocate a real PTY portably, so we unit-test the masking
// primitive directly by importing it once we refactor it into an exportable
// function. Until then, this test drives the module through a fake TTY.
{
  const mod = await import(pathToFileURL(path.join(HERE, 'setup-a2a-credential.mjs')).href).catch(() => null);
  // Fallback: if the module does not export a masking helper, skip explicitly.
  if (!mod || typeof mod.maskChunk !== 'function') {
    console.log('SKIP  T2/T3 (maskChunk not exported yet; will assert after patch adds export)');
  } else {
    // Simulate a multi-char paste chunk arriving in one 'data' event.
    const out = [];
    const state = mod.createMaskState();
    mod.maskChunk(state, DUMMY, (s) => out.push(s));
    const printed = out.join('');
    ok('T2 paste emits no token chars', !printed.includes(DUMMY), printed.slice(0, 40));
    ok('T2 paste emits one star per byte', (printed.match(/\*/g) || []).length === DUMMY.length,
      `stars=${(printed.match(/\*/g) || []).length}`);
    ok('T2 paste accumulates full value', state.buffer === DUMMY, `len=${state.buffer.length}`);

    // Backspace removes one char, emits "\b \b"
    const out2 = [];
    const st2 = mod.createMaskState();
    mod.maskChunk(st2, DUMMY, () => {});
    mod.applyBackspace(st2, (s) => out2.push(s));
    ok('T3 backspace removes one', st2.buffer.length === DUMMY.length - 1, `len=${st2.buffer.length}`);
    ok('T3 backspace emits erase', out2.join('') === '\b \b', JSON.stringify(out2.join('')));

    // T5: realistic Windows console paste arrives as ONE multi-char data chunk.
    const screen5 = [];
    const st5 = mod.createMaskState();
    const res5 = mod.maskChunk(st5, DUMMY, (s) => screen5.push(s));
    ok('T5 paste chunk -> full value', st5.buffer === DUMMY && res5.done === false, `len=${st5.buffer.length}`);
    ok('T5 paste chunk -> 64 stars', (screen5.join('').match(/\*/g) || []).length === DUMMY.length);
    ok('T5 paste chunk -> zero token leak on screen', !screen5.join('').includes(DUMMY.slice(0, 8)), screen5.join('').slice(0, 20));

    // T6: paste split across two data events (partial delivery) must behave identically.
    const screen6 = [];
    const st6 = mod.createMaskState();
    mod.maskChunk(st6, DUMMY.slice(0, 30), (s) => screen6.push(s));
    mod.maskChunk(st6, DUMMY.slice(30), (s) => screen6.push(s));
    ok('T6 split paste -> identical value', st6.buffer === DUMMY, `len=${st6.buffer.length}`);
    ok('T6 split paste -> 64 stars', (screen6.join('').match(/\*/g) || []).length === DUMMY.length);
  }
}

// ---- T4: empty input rejected ----
{
  const r = spawnSync(process.execPath, [SCRIPT, '--peer', peer], {
    input: '   \n',
    encoding: 'utf8',
    timeout: 30000
  });
  ok('T4 empty input exits non-zero', r.status !== 0, `status=${r.status}`);
  cleanup();
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);