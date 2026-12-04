# Hermes growth research tool adapter

This file is the bridge registration contract for the development endpoint. The hosted MCP bridge must be updated and restarted separately before Hermes can call it.

- Tool name: \`rancangloka_growth_research\`
- Input JSON Schema: \`{"type":"object","properties":{"topic":{"type":"string","minLength":2,"maxLength":120}},"required":["topic"],"additionalProperties":false}\`
- Description: Read-only RancangLoka research signals from Google Search Console, Google News RSS, imported Keyword Planner CSVs, and manually recorded Google Trends observations. Always preserve source labels and limitations.
- HTTP call: \`GET https://rancangloka.com/api/internal/v1/growth-research?topic=<URL-encoded topic>\`
- HTTP auth: \`Authorization: Bearer <HERMES_GROWTH_RESEARCH_TOKEN>\`
- Expected response: JSON with \`questions\`, \`queries\`, \`news\`, \`trends\`, \`keywordIdeas\`, and \`sourceStatus\`.
- Failures: \`401\` means token mismatch; \`503\` means endpoint secret is not configured; individual source errors appear in \`sourceStatus\`.

Keep the bearer token in the bridge's protected secret store and redact it from command output and logs. Do not add editorial mutation, publication, social posting, or Google Ads write operations to this tool.
