# Checkpoint: Codex to Hermes MCP Connected (2026-11-30)

## Connection
- Codex CLI 0.172.0 on the owner's Windows PC; MCP entry name: `rancangloka-hermes`.
- Transport: Streamable HTTP.
- Endpoint: `https://hermes-iklme1-8765.eu6.sumopod.my.id/mcp`.
- Bridge bearer credential remains in Windows environment variable `RANCANGLOKA_MCP_TOKEN`; secret value is intentionally not recorded.

## SumoPod port routing
- Public hostname ending in `-8765` must map to container port `8765`.
- Admin Console hostname ending in `-9900` remains mapped to container port `9900`.
- A previous mapping of the public `-8765` hostname to internal port `9119` routed requests to the Hermes Agent login page instead of the MCP bridge.

## Verification
- Authenticated MCP `initialize` from the Windows PC: HTTP 200.
- Codex CLI discovery: connected; 15 Hermes tools discovered.
- Read-only MCP call `outbox_status` completed and returned `QUEUED=0`; no changes.
- The V3.4 sandbox probe attempt through `run_dev_task` returned a generic execution error. Read-only schema confirms `run_dev_task` is allowlisted and documents only the structured `fasttrack_writer` task; this launcher probe is outside its current contract. No fetch, syntax check, or sandbox probe ran; `RELEASE_ACCEPTANCE=NOT_RUN`.

## Resume
Use the existing Codex MCP entry through RDC. Preserve RancangLoka release gates: AUTO_PUBLISH remains OFF, publishing authority remains 0, and production operations require their existing authorization.
