/**
 * Secure Credential Setup for a selected Hermes A2A peer identity
 * File: scripts/setup-a2a-credential.mjs
 * 
 * Invariants:
 * 1. Masked Input: Token is never echoed to terminal stdout.
 * 2. Secure Storage: Written to a peer-specific file under state/staging/secrets.
 * 3. Git-Ignored & Syncthing-Isolated: Covered by .gitignore (lines 37 & 38), outside shared-memory.
 * 4. Zero Secret Leaks: Never prints the token in cleartext; displays only length and short hash prefix.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const SECRETS_DIR = path.join(PROJECT_ROOT, 'state', 'staging', 'secrets');

/**
 * ---------------------------------------------------------------------------
 * Masking primitives (exported for focused unit tests).
 *
 * The historical bug: a single 'data' event can carry a whole clipboard paste
 * (many characters). The old loop treated the whole chunk as one character,
 * appended it verbatim, and printed a single '*'. Worse, readline was created
 * with an output stream, so the terminal itself echoed the pasted buffer.
 *
 * These helpers apply masking per character of every chunk so paste and typed
 * input behave identically.
 * ---------------------------------------------------------------------------
 */
export function createMaskState() {
  return { buffer: '' };
}

export function maskChunk(state, chunk, write, options = {}) {
  const allowNewline = options.allowNewline !== false;
  for (const ch of String(chunk)) {
    if (allowNewline && (ch === '\n' || ch === '\r' || ch === '\u0004')) {
      state.done = true;
      return { done: true };
    }
    if (ch === '\u0008' || ch === '\x7f') { // backspace
      if (state.buffer.length > 0) {
        state.buffer = state.buffer.slice(0, -1);
        write('\b \b');
      }
      continue;
    }
    if (ch === '\u0003') { // Ctrl+C
      state.aborted = true;
      write('\n[ABORTED]\n');
      return { done: true };
    }
    state.buffer += ch;
    write('*'); // one star per character, regardless of chunk size
  }
  return { done: false };
}

export function applyBackspace(state, write) {
  if (state.buffer.length > 0) {
    state.buffer = state.buffer.slice(0, -1);
    write('\b \b');
  }
}

function readPeerId(args = process.argv.slice(2)) {
  const index = args.indexOf('--peer');
  const peerId = index >= 0 ? args[index + 1] : 'gravy';
  if (!peerId || !/^[a-z][a-z0-9-]{0,31}$/.test(peerId)) {
    throw new Error('Invalid peer identity. Use a lowercase identifier such as codex or opencode.');
  }
  return peerId;
}

function promptMasked(query) {
  return new Promise((resolve) => {
    process.stdout.write(query);

    const stdin = process.stdin;

    // Non-interactive (piped/scripted) input: read the whole stream, no echo
    // risk because nothing is a terminal.
    if (!stdin.isTTY) {
      let data = '';
      stdin.setEncoding('utf8');
      stdin.on('data', (c) => { data += c; });
      stdin.on('end', () => resolve(data.replace(/[\r\n]+$/, '')));
      return;
    }

    // Interactive TTY. Do NOT create a readline.Interface bound to an output
    // stream: that causes the terminal to echo a clipboard paste verbatim.
    // Instead put the terminal in raw no-echo behaviour and mask every byte.
    const oldRaw = stdin.isRaw;
    if (stdin.setRawMode) stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const state = createMaskState();
    const write = (s) => process.stdout.write(s);

    const onData = (chunk) => {
      const res = maskChunk(state, chunk, write);
      if (state.aborted) {
        stdin.removeListener('data', onData);
        if (stdin.setRawMode) stdin.setRawMode(oldRaw);
        process.exit(1);
      }
      if (res.done) {
        stdin.removeListener('data', onData);
        if (stdin.setRawMode) stdin.setRawMode(oldRaw);
        stdin.pause();
        write('\n');
        resolve(state.buffer);
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  const peerId = readPeerId();
  const secretFile = path.join(SECRETS_DIR, `hermes-a2a-${peerId}.secret`);
  console.log('===========================================================');
  console.log(' RancangLoka & Hermes A2A — Secure Peer Credential Setup');
  console.log('===========================================================');
  console.log(`Peer identity: ${peerId}`);
  console.log(`Target location: state/staging/secrets/hermes-a2a-${peerId}.secret`);
  console.log('Security: Strictly local, gitignored, excluded from Syncthing.\n');

  const token = await promptMasked(`Enter ${peerId} Bearer Token (input is masked): `);
  const cleanToken = token.trim();

  if (!cleanToken) {
    console.error('\n[ERROR] Token cannot be empty. Setup aborted.');
    process.exit(1);
  }

  // Ensure secrets dir exists
  fs.mkdirSync(SECRETS_DIR, { recursive: true, mode: 0o700 });

  // Write file with restricted permissions (flag 'wx' = write-once; fails if it exists)
  fs.writeFileSync(secretFile, cleanToken, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
  if (process.platform === 'win32') {
    try {
      const account = `${process.env.USERDOMAIN || process.env.COMPUTERNAME}\\${process.env.USERNAME}`;
      // Least privilege:
      // - /inheritance:r removes inherited ACEs (no Authenticated Users / BUILTIN\Users).
      // - /grant:r replaces grants with owner-only FullControl. FullControl is required so
      //   the owner can delete/rotate the credential later (previously (R,W) caused an
      //   "Access denied" on removal). Write-once is still enforced by open flag 'wx'
      //   above, so the file cannot be silently overwritten by a fresh setup run.
      execFileSync('icacls.exe', [secretFile, '/inheritance:r', '/grant:r', `${account}:(F)`], { stdio: 'ignore' });
    } catch {
      fs.unlinkSync(secretFile);
      throw new Error('Could not apply a user-only Windows ACL; credential file removed.');
    }
  }

  console.log('\n[SUCCESS] Token securely saved.');
  console.log(`- Peer credential stored at: ${path.relative(PROJECT_ROOT, secretFile)}`);
  console.log('\nYou can now run the verification script:');
  console.log('  node scripts/test-hermes-a2a-client.mjs');
  console.log('===========================================================');
}

// Only run when executed directly, so the module can be imported by tests.
const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (invokedDirectly) {
  main().catch((err) => {
    console.error('\n[FATAL ERROR]', err.message);
    process.exit(1);
  });
}
