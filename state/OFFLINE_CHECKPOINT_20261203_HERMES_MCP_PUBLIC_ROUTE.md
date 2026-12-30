## MCP Hermes public endpoint verification - 2026-12-03 WIB

- Reused the existing Cloudflare Tunnel rancangloka-mcp-eu. Dashboard status: Healthy, 1 active replica, 1 route. The only route is mcp.rancangloka.com with path ^/mcp$ to http://127.0.0.1:8765; no Hermes Admin Console or other paths are routed.
- SumoPod service rancangloka-eu is active. The MCP bridge listens on port 8765 and cloudflared is running; both services use the existing s6 supervision/startup setup. Full SumoPod restart persistence was already verified in the earlier checkpoint; no new restart was triggered during this check.
- External Windows unauthenticated POST to https://mcp.rancangloka.com/mcp returned HTTP 401. The browser GET to /mcp returned unauthorized.
- Authenticated Windows Streamable HTTP handshake using the existing Codex Bearer environment binding: initialize HTTP 200, protocol 2025-03-26; tools/list HTTP 200 with 15 tools. Codex CLI 0.172.0 still shows the registered rancangloka-hermes endpoint and Bearer environment-variable binding. The prior app-server handshake result remains recorded above; no model inference was used.
- Python-urllib got Cloudflare Error 1010 only from a probe originating inside the SumoPod container. The external Windows client succeeded, so the Owner-approved scoped WAF exception was unnecessary and was not created. Bearer authentication and Cloudflare security settings remain unchanged.
- No new tunnel or paid service, no Admin Console exposure, no publication-system changes, and no inference.
- Hosted MCP file_write rejected updates to its HISTORY.md and shared-memory checkpoint paths; its state/ANTIGRAVITY_HANDOFF.md update succeeded. This local project checkpoint and the local HISTORY.md / ANTIGRAVITY_HANDOFF.md entries preserve the verified result.
