# RSRARE Wave 1 native acceptance checkpoint — 2026-12-03

Status: LOCAL_NATIVE_DUAL_MINHASH_PROBE_PASS / NOT_RELEASED

Candidate: scratch/rsrare-app-v2-20261203 (outside main repo).
Original DNA SHA256: 2B3742D83D042B8C0FEABE6DE05D3B1F0E6D245D40D7520BA430C1DF3624BA33, verified unchanged.
Rust V2 816 bytes, 64 KiB linear memory per instance. Default OFF, exact on opt-in, AsyncLocalStorage scopes for HTTP middleware and native scheduled handler. Separate SSR/native instances intentionally retained pending resource evidence.
Full Astro build PASS, 14.91s candidate and baseline. Official Wrangler 4.151.0 dry-run PASS both, compatibility 2024-11-01 nodejs_compat. Baseline 14324.14 KiB / gzip 2505.55 KiB; candidate 14330.28 KiB / gzip 2507.63 KiB. Gzip delta +2.08 KiB (+0.083%).
Integrated regression 155/155 OFF and 155/155 ON (not all cases execute MinHash), concurrent Node scopes 24/24; prior six fault tests PASS.
Official candidate Wrangler runtime local: admin/login HTTP 200, empty local D1 settings fallback, unknown cron safely ignored. Earlier custom esbuild runtime failed node:fs; official bundle resolves startup.
Local-only modified bundle probe rsrare-native-probe/worker.js: OFF -> ON -> OFF, both engine signature parity on 1000 synthetic tokens, both WASM initialized in ON, no fallback latch. This directly probes bundled functions; not proof of real middleware/cron publication MinHash execution. Probe must never ship. Initial probe used wrong getWorker signature then failed lazy SSR initialization; fixed by invoking existing admin/login handler before probe.
Evidence scripts: rsrare-wrangler-run.mjs, rsrare-native-probe.mjs, rsrare-test-scope.mjs, rsrare-regression-runner.mjs, rsrare-wrangler-candidate, rsrare-baseline/rsrare-wrangler-baseline.
Pending: native real call-path proof; pure Node CLI compatibility without custom WASM loader; actual CPU telemetry, baseline runtime comparison, packaging/CI, dashboard, staging acceptance and explicit release authority. No production deploy, D1/R2 mutation, paid inference or publishing. Feature freeze retained. Main source untouched; shared node_modules junction used.