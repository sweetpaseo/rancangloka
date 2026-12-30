# RancangLoka Safe Checkpoint — Hermes Isolated Launcher V3 (2026-11-29)

## Repository preservation
- Primary project: `E:\antigravity\rancangloka\rancangloka-astro`
- Branch / HEAD: `feat/jev-lokamedia-integration` / `db992075f2a232a73a1ed0220d9ff6e7331e0f07`.
- The primary worktree already contained extensive modified and untracked work before this checkpoint. No reset, clean, stash, or application-source edit was made for the launcher work. Preserve all existing changes.
- `HISTORY.md` was already modified before this checkpoint; this entry was inserted without replacing its existing contents.
- Isolated application release worktree remains clean at approved SHA `816ca52cb2196c5d9dc8f7e1da0dc5829d674061`.

## Hermes launcher safe point
- Tooling branch: `tools/hermes-seccomp-launcher`
- Latest remote commit: `7a9b515edde9624bac02fcc4346c746f87568c9a` (remote SHA verified).
- Only committed path: `tools/hermes-seccomp-test-launcher.py`.
- Launcher SHA-256: `33216295130d74155e865a2584793cb82e875a8d232213d7855f2b1b716b4314`; size: 24,796 bytes.
- V2 `NameError: make_candidate is not defined` root cause was a missing function declaration; V3 restores it. Manifest validation uses the pinned v2 manifest builder output and verifies membership, size, and SHA-256 against pinned Git blobs. Read-only mirror cleanup now handles Windows read-only files.
- Landlock, seccomp, network/io_uring denial, credential isolation, pinned SHA, and fail-closed security functions/constants were checked unchanged from V2.

## Validation evidence
- Python 3.14.5 syntax parse: PASS, exit 0.
- Ruff undefined-name/import checks (F821/F823/F401): PASS, exit 0.
- Internal function call-signature check: PASS, exit 0.
- Directory lifecycle and read-only cleanup fixtures: PASS, exit 0.
- Functional candidate preparation: PASS, exit 0. Pinned manifest included 8 suites and 2 fixtures; extracted bytes matched manifest records and pinned Git blobs. Cleanup removed the candidate and preserved an outside sentinel.
- Dependency-install path used a synthetic local npm lock fixture for this functional test; real `npm ci` was not run. Hosted portable suites were not run. No paid inference, deployment, hosted mutation, or production query was performed.

## Next safe action
Fetch the exact tooling commit in the hosted environment, verify launcher SHA-256, run hosted Python syntax validation, then execute the launcher against the isolated candidate. Keep the UTLIS in-flight preflight as a paid-pilot blocker. Do not alter the primary working tree or approved application release during hosted validation.