# Safe Checkpoint — Hermes MCP Access & Launcher Probe (2026-12-01)

## Local project
- Windows repo: `E:\antigravity\rancangloka\rancangloka-astro`
- Branch / HEAD: `feat/jev-lokamedia-integration` / `db992075f2a232a73a1ed0220d9ff6e7331e0f07`
- At start: 1,018 lines in `git status --porcelain`; after adding this checkpoint and updating existing logs: 1,019. Extensive pre-existing changes; preserve them: no reset, clean, stash, checkout, or broad rewrite.
- RDC device: `DESKTOP-TD7QKDF` (ID `a2ffa95d-ca06-4170-a3e4-0ac55352a9a9`).

## Access map (secret values intentionally excluded)
- **Codex CLI:** version 0.172.0; config `%USERPROFILE%\.codex\config.toml`; MCP entry `rancangloka-hermes`; Streamable HTTP endpoint `https://hermes-iklme1-8765.eu6.sumopod.my.id/mcp`.
- **MCP bearer token (Windows):** environment variable `RANCANGLOKA_MCP_TOKEN`. To restore/check it, use Windows Environment Variables / the existing local secure secret store. Never print it or put its value in project files, chat, terminal logs, git, or Syncthing.
- **MCP bearer token (SumoPod container):** `/opt/data/rancangloka/antigravity-bridge/bridge.token` (previously verified permissions 0600). Do not `cat` it into output. Bridge app: `/opt/data/rancangloka/antigravity-bridge/rancangloka_mcp.py`; log/PID files are beside it. Check for a live process before starting another.
- **SumoPod service:** service name `rancangloka-eu`; Admin Console `https://hermes-iklme1.eu6.sumopod.my.id`. Login name/password are retrievable in SumoPod Dashboard → service → Access tab. Do not copy password into repo/history.
- **Correct SumoPod public port routes:** `https://hermes-iklme1-8765.eu6.sumopod.my.id` → container port 8765 (MCP); `https://hermes-iklme1-9900.eu6.sumopod.my.id` → container port 9900 (Hermes admin/A2A service).
- **Cloudflare:** no Cloudflare token, Access credential, DNS, or policy is needed for this working MCP route; no Cloudflare setting was changed. If a separate Cloudflare operation is later authorized, retrieve its credential from the existing Cloudflare account/secure secret store and identify its scope before use. Do not put secrets in this checkpoint.
- **RDC:** use the already connected Remote Desktop Commander plugin/device above. Do not make user repeat setup unless RDC itself reports disconnected.

## Verified connection
- Authenticated MCP initialize through the corrected public hostname: HTTP 200.
- Codex lists 15 Hermes tools; read-only `outbox_status` returned `QUEUED=0`.
- Earlier wrong mapping `-8765 → 9119` served Hermes login (`/login?next=/mcp`); corrected route is `8765 → 8765`. A 302/login response therefore means recheck SumoPod port mapping first, not Cloudflare.
- Bridge token is already supplied to Codex through `RANCANGLOKA_MCP_TOKEN`; MCP config does not require a Cloudflare header.

## Launcher probe — PASS (2026-12-01)
- Exact launcher/tooling commit: `af93200635906fcaad5af4a856811233f70bfbf3`; launcher `tools/hermes-seccomp-test-launcher.py`; expected Git blob SHA-256 `e912986840be3a26db44e7d03f51f0eee0d32b11346556c35fd5b5c46cb450c2`, 37,878 bytes.
- Executed the isolated `--sandbox-probe-only CANDIDATE_DIR OUTSIDE_SENTINEL` diagnostic with a temporary candidate/sentinel cleanup wrapper. Exact commit is fetched into the local object database without checkout; pinned SHA-256 `e912986840be3a26db44e7d03f51f0eee0d32b11346556c35fd5b5c46cb450c2`, 37,878 bytes, and Python AST syntax PASS locally. SumoPod verified the same launcher hash/size before execution; result is recorded below.
- Hosted SumoPod execution verified: launcher SHA-256/size check passed; `OPENSSL_CONFIG_VALIDATED=/etc/ssl/openssl.cnf TYPE=REGULAR SYMLINK=NO`; allowlist reported `READ_FILE_ONLY`; Landlock ABI 8 / Seccomp load passed; parent, Python child, Node and descendant probes passed for filesystem/network/Unix socket/io_uring restrictions; `SANDBOX_PROBE_ONLY=PASS RELEASE_ACCEPTANCE=NOT_RUN`; outside sentinel preserved. No release acceptance, npm install, deployment, publication, or production query ran.
- Codex `run_dev_task` currently only exposes the structured `fasttrack_writer` allowlisted task; it is not a generic shell runner. Its launcher attempt returned generic error before fetch/syntax/probe. No production/release acceptance ran.
- Probe is complete. Do not rerun solely to recreate this evidence. Keep `run_dev_task` narrow; no arbitrary shell capability was added. Release acceptance, deploy, publish, paid inference, and production queries remain outside this probe.
- Superseded by the 2026-11-30 authoritative `UTLIS-HOSTED-ADOPTION-20261130-COMPLETE` checkpoint: hosted adoption, dual-snapshot gate, and read-only 21-article corpus preflight are complete. The checkpoint does not authorize inference or publication.

## Roadmap reconciliation — 2026-12-01

- **V8 strategic freeze remains ACTIVE.** A search of current project owner-preference, shared-memory, meeting, architecture, and state Markdown files did not find the canonical V8 points 1–6 list or acceptance criteria. Do not mark those points accepted or lift the freeze from incomplete evidence; no roadmap feature implementation was started.
- A prior conversation summary surfaces this **candidate six-milestone sequence** (it labels it V10, so its mapping to frozen V8 is UNVERIFIED): (1) Inventory Identity Reconciliation, (2) Article DNA Coverage, (3) UTLIS Operational Integration, (4) Editorial V2 Text-Only Pilot, (5) Full End-to-End Article Pilot, (6) Autonomous Workflow Acceptance.
- Provisional evidence crosswalk: (1) reported complete; a Nov 14 Article Lifecycle & Publication Inventory reconciliation exists, but the direct V8/V10 mapping and acceptance receipt are not verified. (2) production DNA 21/21, staging 2/2; articles 25–28 use append-only current-content revalidation while historical hashes/provenance remain intact. (3) COMPLETE: hosted UTLIS adoption and dual-snapshot gate passed Nov 30. (4) Hosted Editorial V2 closeout (Nov 27) reports source/runtime sync and 42/42 checks PASS. Text-only pilot report (Nov 28) says EXECUTED; Rina `HUMAN_WRITING_PASS` 84/100, JEV `OBSERVED_CLEAN`, spend $0.002704, owner editorial review required. Conflicting provenance notes leave canonical Owner acceptance unresolved; prior checkpoint claim of score 42 / Rina rewrite 90/100 is superseded by the primary report. (5) Article #10037 full-workflow execution exists; Gate A PASS (92), Gate B BLOCKED for missing minimum three contextual FAQs. The ledger records $0.1075 actual spend against a $0.11 cap; prior Joko revision calls cost $0.0125, leaving only $0.0025, so FAQ revision cannot run within the existing cap. Staged draft remains `manual_hold=1` and awaits FAQ completion plus Owner review. (6) PENDING; autonomous production remains HOLD. This crosswalk is status evidence, not Owner acceptance.
- **Keep the separate Hermes/Social technical roadmap distinct from strategic V8.** `docs/HERMES_MISSION_CONTROL_ROADMAP.md` names `SOCIAL-S3.6` as its next technical milestone.
- `docs/SOCIAL_S3_6_META_LIVE_CONNECTION.md` classifies S3.6 as connection readiness with mock verification only. Live Meta OAuth still depends on operator-provided FB Page/Instagram Professional account, Meta App configuration, Worker secrets, and explicit OAuth consent. Publishing authority remains zero and automation OFF.
- Approved strategic work recorded in conversation memory: ROGI Free-First Google intelligence and TARA follow V8 points 1–6; V9 includes Dimas-owned Unified Tracking & Analytics and OLCI incident resolution; V10 includes multi-provider routing. This is a trace, not a substitute for the missing canonical V8 acceptance list.
- **Safe next step:** recover the Owner-approved V8 points 1–6 source and map existing artifacts/evidence to each acceptance criterion. Until then keep feature freeze active. No tests, paid inference, deployment, publication, production query, or external Meta connection was performed in this reconciliation.

## Follow-up closeout status — 2026-12-01

- Reconciled prior claims against the primary closeout and live-pilot reports. Hosted Editorial V2 source/runtime sync and 42/42 V2 + Phase 1 checks are reported PASS in the Nov 27 hosted closeout. The Nov 28 text-only pilot report says EXECUTED; Rina `HUMAN_WRITING_PASS` 84/100, JEV `OBSERVED_CLEAN`, spend $0.002704, and Owner editorial review required. Provenance conflicts with earlier local/noncanonical execution notes, so canonical Owner acceptance remains unverified. The former checkpoint statement that this pilot had Gate A score 42 / Rina rewrite 90/100 is superseded and was inaccurate.
- The six candidate roadmap labels remain unverified as V8 because no owner-approved V8 list/DoD was found. Read-only search on the Windows repo did not locate a canonical source; freeze stays active and points 1–6 are not closed. Owner-approved V8 source/recovery is required.
- Launcher sandbox probe remains `PASS`; release acceptance was explicitly `NOT_RUN`. No broader release-acceptance command was run because the documented MCP launcher surface is restricted to the `fasttrack_writer` task and offers no authorized generic release command. Probe evidence is not release acceptance.
- Meta S3.6 is `PREPARED & MOCK VERIFIED`; project note records zero live accounts/credentials. Closing live connectivity requires operator setup of official FB Page + Instagram Professional account/linkage, Meta Business App and redirect configuration, Cloudflare Worker secrets, then operator interactive OAuth consent. No live calls were attempted.
- These checks and the related `HISTORY.md` correction were read-only/documentation-only; no tests, paid inference, deployment, publication, or production mutation ran.

## Guardrails
`AUTO_PUBLISH=OFF`; publishing authority `0`; `JEV_MODE=shadow`; no deploy, publish, or production mutation was performed.

### Initial wrapper attempt — superseded by corrected wrapper; historical failure only
The initial paste did not reach the launcher. A fresh check confirmed the repo, setpriv, and UID/GID 10000; the corrected wrapper below used setpriv and a child Bash. Final execution PASS is recorded above. No account/group change was made.

```bash
set -euo pipefail
REPO=/opt/data/rancangloka-runner
REV=af93200635906fcaad5af4a856811233f70bfbf3
REL=tools/hermes-seccomp-test-launcher.py
EXPECTED=e912986840be3a26db44e7d03f51f0eee0d32b11346556c35fd5b5c46cb450c2
PY=/opt/hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3.14
NODEBIN=/opt/hermes/tools/node-26.12.1-linux-x64/bin

git -C "$REPO" rev-parse --is-inside-work-tree >/dev/null 2>&1 || { echo "STOP: expected Git repo missing: $REPO"; exit 2; }
test -x "$PY" && test -x "$NODEBIN/node"
if ! git -C "$REPO" cat-file -e "$REV^{commit}" 2>/dev/null; then
  git -C "$REPO" fetch --no-tags origin "$REV" >/dev/null 2>&1 || { echo "STOP: pinned commit fetch failed"; exit 2; }
fi
TMPROOT=$(mktemp -d /tmp/rl-v34-probe.XXXXXX)
trap 'rm -rf -- "$TMPROOT"' EXIT
chmod 755 "$TMPROOT"
SCRIPT="$TMPROOT/launcher.py"
CANDIDATE="$TMPROOT/candidate"
OUTSIDE="$TMPROOT/outside-sentinel"
git -C "$REPO" show "$REV:$REL" > "$SCRIPT"
chmod 644 "$SCRIPT"
printf '%s  %s\n' "$EXPECTED" "$SCRIPT" | sha256sum -c -
test "$(wc -c < "$SCRIPT" | tr -d '[:space:]')" = 37878
"$PY" -c 'import ast,pathlib,sys; ast.parse(pathlib.Path(sys.argv[1]).read_text())' "$SCRIPT"
test "$("$PY" -V)" = "Python 3.14.9"
test "$("$NODEBIN/node" --version)" = "v26.12.1"
install -d -m 700 -o 10000 -g 10000 "$CANDIDATE"
printf 'OUTSIDE_TEST_ONLY\n' > "$OUTSIDE"
chown 10000:10000 "$OUTSIDE"
chmod 600 "$OUTSIDE"
GITBIN=$(dirname "$(command -v git)")
PROBE_PATH="$NODEBIN:$(dirname "$PY"):$GITBIN:/usr/local/bin:/usr/bin:/bin"
if command -v runuser >/dev/null 2>&1; then
  runuser -u 10000 -g 10000 -- env PATH="$PROBE_PATH" "$PY" "$SCRIPT" --sandbox-probe-only "$CANDIDATE" "$OUTSIDE"
elif command -v setpriv >/dev/null 2>&1; then
  setpriv --reuid=10000 --regid=10000 --clear-groups env PATH="$PROBE_PATH" "$PY" "$SCRIPT" --sandbox-probe-only "$CANDIDATE" "$OUTSIDE"
else
  echo "STOP: neither runuser nor setpriv is available"; exit 2
fi
test "$(cat "$OUTSIDE")" = "OUTSIDE_TEST_ONLY"
echo "OUTSIDE_SENTINEL_PRESERVED=YES"
```

### Corrected wrapper used — verified PASS
Use this version only. It runs in a child Bash with fail-fast behavior, uses `setpriv` (not runuser), and places the outside socket/sentinel in a writable disposable directory owned by UID/GID 10000.

```bash
bash -euo pipefail <<'PROBE'
REPO=/opt/data/rancangloka-runner
REV=af93200635906fcaad5af4a856811233f70bfbf3
REL=tools/hermes-seccomp-test-launcher.py
EXPECTED=e912986840be3a26db44e7d03f51f0eee0d32b11346556c35fd5b5c46cb450c2
PY=/opt/hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3.14
NODEBIN=/opt/hermes/tools/node-26.12.1-linux-x64/bin

git -C "$REPO" rev-parse --is-inside-work-tree >/dev/null
if ! git -C "$REPO" cat-file -e "$REV^{commit}" 2>/dev/null; then
  git -C "$REPO" fetch --no-tags origin "$REV" >/dev/null 2>&1
fi
test -x "$PY" && test -x "$NODEBIN/node"
ROOT_TMP=$(mktemp -d /tmp/rl-v34-probe.XXXXXX)
trap 'rm -rf -- "$ROOT_TMP"' EXIT
chmod 755 "$ROOT_TMP"
WORK="$ROOT_TMP/work"
install -d -m 700 -o 10000 -g 10000 "$WORK"
SCRIPT="$ROOT_TMP/launcher.py"
CANDIDATE="$WORK/candidate"
OUTSIDE="$WORK/outside-sentinel"
git -C "$REPO" show "$REV:$REL" > "$SCRIPT"
chmod 644 "$SCRIPT"
printf '%s  %s\n' "$EXPECTED" "$SCRIPT" | sha256sum -c -
test "$(wc -c < "$SCRIPT" | tr -d '[:space:]')" = 37878
"$PY" -c 'import ast,pathlib,sys; ast.parse(pathlib.Path(sys.argv[1]).read_text())' "$SCRIPT"
test "$("$PY" -V)" = "Python 3.14.9"
test "$("$NODEBIN/node" --version)" = "v26.12.1"
install -d -m 700 -o 10000 -g 10000 "$CANDIDATE"
printf 'OUTSIDE_TEST_ONLY\n' > "$OUTSIDE"
chown 10000:10000 "$OUTSIDE"
chmod 600 "$OUTSIDE"
GITBIN=$(dirname "$(command -v git)")
PROBE_PATH="$NODEBIN:$(dirname "$PY"):$GITBIN:/usr/local/bin:/usr/bin:/bin"
setpriv --reuid=10000 --regid=10000 --clear-groups env PATH="$PROBE_PATH" "$PY" "$SCRIPT" --sandbox-probe-only "$CANDIDATE" "$OUTSIDE"
test "$(cat "$OUTSIDE")" = "OUTSIDE_TEST_ONLY"
echo "OUTSIDE_SENTINEL_PRESERVED=YES"
PROBE
```


## Paid editorial authorization path incident — 2026-12-01

- Owner asked to remove the blocker, repair systemic gaps, and capture staff evaluation. The signed Owner grant and hosted attestation remain enforced; no security control was removed.
- Verified #10037 ledger actual USD 0.1075, approved ceiling USD 0.13, available USD 0.0225. API-key presence was checked without reading its value. No signed grant or hosted attestation was available in the local RDC execution context.
- Updated runner diagnostics to distinguish missing grant, invalid/expired/scope-mismatched grant, and missing/invalid hosted attestation. No inference was dispatched. Manuscript, ledger, staging D1, and `manual_hold=1` remain unchanged.
- Staff evaluation and proposed follow-up owners: `docs/shared-memory/06-staff-memory/incident-paid-authorization-path-20261201.md`. This is not represented as a formal meeting.
- #10037 remains draft; last Gate B receipt is BLOCKED (83) because contextual FAQs are missing. Next engineering requirement: provide an Owner-controlled single-use grant and hosted-attestation handoff plus article-specific FAQ execution/preflight, then run Joko → Nadia/Irwan as applicable → Rina Gate B, preserving the hold.


## Article #10037 FAQ preflight — 2026-12-01

- Implemented `scripts/preflight-art10037-faq-revision.mjs` as read-only preflight: checks article artifacts and evidence scope, `draft` + `manual_hold=1`, approved USD 0.13 cap with USD 0.02 reservation, API-key presence (value withheld), one-use scoped Owner grant, hosted attestation, and replay-store availability. No paid dispatch or persistent mutation.
- Syntax checks: runner and preflight scripts PASS. Preflight: article files/scope/hold/budget/credential-presence/manuscript PASS; grant, attestation, replay store BLOCKED. Spend remains USD 0.1075; available under approved cap USD 0.0225. Output `SIDE_EFFECTS=NONE`.
- #10037 remains draft and held; Gate B remains last recorded BLOCKED (83), missing contextual FAQs. No Joko inference, ledger reservation, manuscript write, staging D1 write, or publication occurred.
- Staff analysis and proposed role follow-ups remain in `docs/shared-memory/06-staff-memory/incident-paid-authorization-path-20261201.md`. Next: finish Owner grant/attestation handoff and article-specific Joko execution path, then Rina Gate B; keep hold until separate Owner decision.
