# Hermes growth research MCP

## Production connection

- Server name in the SumoPod Hermes default profile: rancangloka-growth-research
- Transport: HTTP (Streamable HTTP / JSON-RPC)
- Endpoint: https://rancangloka.com/api/internal/v1/growth-research/mcp
- Authentication: mandatory Authorization: Bearer ...
- Worker secret: HERMES_GROWTH_RESEARCH_TOKEN (Production only; never place its value in this document)
- Tool: rancangloka_growth_research
- Input: one required topic string, 2-120 characters; no additional properties.

## Protocol and behavior

The endpoint implements stateless MCP JSON-RPC over POST, including initialize (protocol version 2025-03-26), notifications/initialized, ping, tools/list, and tools/call. It caps request bodies at 16 KiB and returns private/no-store responses. Calls are read-only: they return topic-matched Search Console queries/questions, aggregate GA4 context, Google News RSS results, saved Trends observations, and imported Keyword Planner rows. It does not publish, mutate editorial content, post to social media, or perform Google Ads writes.

Missing or invalid Bearer authentication returns HTTP 401. A missing Worker secret fails closed with HTTP 503. Source availability is reported separately in sourceStatus.

## Verified 2026-12-05

- Production Worker version e69b06b8-2582-4736-a410-21bae1bf5a11.
- Hermes connection test lists rancangloka_growth_research.
- External client: initialize 200, initialized notification 202, tools/list 200 with one tool, and tools/call 200 with status success.
- Missing-token external request: HTTP 401.
- Live topic check: Search Console ok (one matching query), Google Analytics ok (aggregate analytics present), Trends manual_observations, Keyword Planner csv_import_ready, Google News unavailable during the test.

The previous REST GET adapter remains available at /api/internal/v1/growth-research?topic=... with the same Bearer requirement. Keep all bearer values in encrypted service secret storage and redact them from logs.
## 2026-12-05 - Hermes Gateway restart persistence

- Restarted the SumoPod Hermes Gateway after confirming zero active sessions. The Gateway briefly reported stopped during the restart, then returned to Running.
- The default-profile rancangloka-growth-research server remained enabled after restart. Re-running Test connection listed rancangloka_growth_research (one tool).
- The Gateway restart event log surfaced its recurring install-out-of-sync warning (pnpm missing or outdated); the service nevertheless returned to Running and the MCP connection test passed. Investigate before any future Hermes package rebuild or upgrade.


## 2026-12-05 research workflow follow-up

- Production Worker version `9adf8a4a-f92a-42c8-ac0f-6615c683d599` includes the latest admin and source-status updates. Hermes tool remains one read-only tool with mandatory Bearer authentication.
- Hermes payload exposes aggregate GA4 summary, top countries, devices, and source/medium when data exists. The data is property-level context and is not attributed to a specific topic or a named person. When the GA4 report has no rows, sourceStatus reports `no_data`.
- Trends status is `csv_and_manual_ready`; importing Google Trends CSV stores a bounded summary of actual values. Trends API status continues to identify alpha access as required.
- News RSS retries one transient failure; on current live worker calls, source status remains unavailable (`NEWS_TIMEOUT`). `sourceStatus.googleNews.fallbackUrl` points staff to a Google News browser search. Do not treat the fallback as machine-retrieved RSS evidence.
- Current live dashboard smoke: GSC `ok`; GA4 `no_data`; Trends `csv_and_manual_ready`; Keyword Planner `csv_import_ready`; News `NEWS_TIMEOUT`. Public home 200; missing Bearer MCP 401. Tests 20/20; build and Wrangler dry-run passed.


- Review PR #1 (open, unmerged): https://github.com/sweetpaseo/rancangloka/pull/1. Its first Cloudflare build snapshot omitted `npm run build`, so CI failed when Wrangler could not find `dist`; a repeat used the same snapshot. Current Worker settings show `npm run build` and `npx wrangler deploy`; confirm a fresh commit picks up these settings. Production deployment is already active and verified independently.
