# RancangLoka Safe Checkpoint — Hermes Isolated Launcher V3.4 (2026-11-29)

## Repository preservation
- Primary repository: `E:\antigravity\rancangloka\rancangloka-astro`.
- Branch / HEAD at checkpoint: `feat/jev-lokamedia-integration` / `db992075f2a232a73a1ed0220d9ff6e7331e0f07`.
- The primary worktree already contains extensive modified and untracked editorial work. This launcher task did not edit application source, run cleanup/reset/stash, or change hosted Hermes configuration.
- `HISTORY.md` already contained uncommitted changes. This checkpoint appends one entry and preserves every prior byte.
- Isolated release worktree is at approved application SHA `816ca52cb2196c5d9dc8f7e1da0dc5829d674061`; its existing untracked `state/hosted-release-staging/` directory is preserved.

## Launcher V3.4 safe point
- Tooling branch: `tools/hermes-seccomp-launcher`.
- Latest remote commit: `af93200635906fcaad5af4a856811233f70bfbf3`; remote SHA verified.
- Commit scope: only `tools/hermes-seccomp-test-launcher.py`.
- Committed Git blob SHA-256: `e912986840be3a26db44e7d03f51f0eee0d32b11346556c35fd5b5c46cb450c2`, 37,878 bytes. Windows CRLF working copy: 38,610 bytes.
- V3.4 validates `/etc/ssl/openssl.cnf` as the canonical regular file, rejects symlinks, grants READ_FILE to that file only, and grants EXECUTE-only traversal on `/etc` and `/etc/ssl` (no directory listing or broad file access).
- Added `--sandbox-probe-only CANDIDATE_DIR OUTSIDE_SENTINEL`. It uses the same Landlock/Seccomp and parent/descendant probes; it performs no Git extraction or npm installation and reports `RELEASE_ACCEPTANCE=NOT_RUN`.
- V3.3 exact AF_UNIX stream+CLOEXEC socketpair allowance and network, external Unix socket, outside-file, and io_uring denials are retained.

## Local validation evidence
- Python syntax, generated Node probe syntax, call signatures, Ruff F821/F823/F401, socketpair argument fixture, OpenSSL path/type/symlink fixture, Landlock scope fixture, and diagnostic-mode scope fixture: PASS, exit 0.
- Directory lifecycle/cleanup and pinned runtime-path fixtures: PASS, exit 0.
- Candidate preparation: PASS, exit 0; pinned manifest membership 8 suites + 2 fixtures, extracted file integrity 10/10. npm path used a synthetic interceptor in this local functional fixture.
- No Linux Landlock/Seccomp runtime execution was possible locally; no claim that V3.4 hosted probe passed is made.
- No paid inference, deployment, production query, or hosted mutation was performed.

## Next safe action
Fetch the exact tooling commit in Hermes EU, verify the committed blob SHA-256 and size, run Python syntax validation, then run `--sandbox-probe-only` with the existing temp candidate/sentinel cleanup wrapper. Confirm `OPENSSL_CONFIG_VALIDATED=/etc/ssl/openssl.cnf` and `SANDBOX_PROBE_ONLY=PASS RELEASE_ACCEPTANCE=NOT_RUN`. Do not run release acceptance until this diagnostic passes. Keep the UTLIS in-flight preflight as a paid-pilot blocker.