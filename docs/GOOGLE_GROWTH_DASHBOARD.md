# Google Growth Dashboard — Operator Setup

Status as of 2026-12-03: implementation is on development branch `feat/google-growth-dashboard-20261203`. Production is unchanged. The Astro build completed successfully (exit code 0). No Google account has been connected yet.

## Included

- Admin menu group **Pertumbuhan** with **Analitik & Google** and **Distribusi & UTM**.
- Read-only Google Search Console and GA4 integration.
- 28-day search and analytics reporting using properties the signed-in Google account can access.
- Manual UTM campaign-link builder. It saves tracking links for an operator to share; it does not post or publish.
- Migration `0043_google_growth_integrations.sql` for encrypted Google credentials and campaign links.

## Google Cloud setup required

1. In a Google Cloud project, enable Search Console API, Google Analytics Admin API, and Google Analytics Data API.
2. Create an OAuth 2.0 **Web application** client. Add this exact authorized redirect URI:
   `https://rancangloka.com/admin/google/callback`
3. Configure Cloudflare Worker secrets (never commit their values):
   - `GOOGLE_OAUTH_CLIENT_ID`
   - `GOOGLE_OAUTH_CLIENT_SECRET`
   - `GOOGLE_GROWTH_KEK` — independent random 32-byte key, encoded as 64 hexadecimal characters.
4. Review and apply migration `0043_google_growth_integrations.sql` to the intended D1 database as a separately approved deployment operation.
5. Once the code and secrets are deployed, an administrator opens **Admin → Pertumbuhan → Analitik & Google**, chooses **Hubungkan Google**, and grants the requested read-only scopes. Then select the Search Console site and GA4 property.

The OAuth scopes requested are `webmasters.readonly` and `analytics.readonly`. Google account consent and selecting the right properties are required before reports can show real data. If no accessible property is returned, check account access and property permissions; the dashboard must not substitute demo metrics.

## Safety and boundaries

- Google connection is read-only. No Search Console edits, GA4 administration, or content publication is performed.
- Refresh tokens are encrypted with AES-GCM before storage; the key is provided through Worker secrets. Do not print, log, or paste secret values into chat or source control.
- Campaign creation validates the RancangLoka HTTPS host and records links as manually shareable. There is no autopost or automatic publishing.
- OAuth connection, D1 migration, secret configuration, and production deployment have not been executed in this development task.
- Google Trends and Keyword Planner are not part of this initial integration.


## Riset topik dan akses Hermes (2026-12-03)

Menu **Admin → Pertumbuhan → Riset Topik & Keyword** menggabungkan:
- **Google News RSS** per topik, dengan judul/penerbit/tanggal/tautan; ini feed publik yang tidak punya kontrak API resmi terdokumentasi, jadi bersifat best-effort dan bukan sumber final untuk fakta.
- **Search Console query mining** selama 90 hari (berhenti 3 hari sebelum hari ini agar menghindari data paling baru yang belum final); pertanyaan Indonesia dikenali dari pola kueri, tanpa scraping halaman hasil Google.
- **Google Trends**: API resminya masih alpha dan perlu akses Google. Sampai akses itu diberikan, operator membuka Trends dan menyimpan pengamatan manual yang diberi label jelas.
- **Keyword Planner**: impor CSV hasil ekspor Google Ads Keyword Planner. Tidak ada OAuth Ads, iklan, atau scope tulis yang diminta.

### Hermes read-only adapter

The source adds \`GET /api/internal/v1/growth-research?topic=<encoded-topic>\`. It requires a separate Cloudflare secret named \`HERMES_GROWTH_RESEARCH_TOKEN\` in an Authorization Bearer header. It returns JSON for Search Console questions/queries, Google News, imported Keyword Planner rows, manual Trends observations, and per-source statuses. It is read-only; it does not change editorial records, publication, or social scheduling.

The current branch contains this HTTP adapter, not an installation into the hosted SumoPod MCP bridge. To expose a Hermes tool, register a bridge tool named \`rancangloka_growth_research\` with one string argument \`topic\`; the handler calls the endpoint using the secret from the bridge's secret store. Never put the token into the tool manifest, UI, or logs. Endpoint secret setup, bridge registration, D1 migration, OAuth consent, and production deployment remain release/configuration actions.

## Verification

- \`node --test tests/unit/growth-*.test.mjs\`: 8 passed, 0 failed. Covers RSS/URL validation, safe links, question extraction, CSV import parsing, and SQL migration constraints.
- \`npm run build\`: passed, exit code 0.
- Live Google News RSS smoke: returned five entries, with source label \`google_news_rss\`; no article text was emitted in the test output.
- \`wrangler d1 migrations apply --local\` could not start the local Workerd runtime because the installed Wrangler/Workerd reports unsupported compatibility flag \`enhanced_error_serialization\`. The migration SQL was independently executed against in-memory SQLite and its tables/constraints passed.
- Google OAuth/GA4/GSC live calls and the Hermes bridge tool call are not verified until credentials/secrets are configured and the endpoint is deployed.


## 2026-12-04 — Google OAuth/Worker configuration update

- Owner approved a dedicated free/no-billing Google Cloud project and read-only OAuth setup. Project **RancangLoka Google Growth** was created with no billing account. Search Console API, Google Analytics Admin API, and Google Analytics Data API are enabled.
- OAuth consent configuration was created in **Testing** mode with the owner as the only test user. A Web application OAuth client uses the exact callback `https://rancangloka.com/admin/google/callback`. The scopes implemented in the branch remain read-only: Search Console `webmasters.readonly` and GA4 `analytics.readonly`. End-user Google consent and property selection have not yet run.
- After owner approval, production Worker `rancangloka` received encrypted secrets `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, and `GOOGLE_GROWTH_KEK`. Cloudflare showed the new version at **100% Ready**. Secret values were not recorded in files or output.
- External smoke: homepage and Worker root return HTTP 200; known admin settings endpoint returns 401 without a session. Growth admin and Hermes research endpoints returned HTTP 500, as did a deliberately nonexistent API path. This confirms the public error behavior but does **not** validate Google API access; the feature route/code is not yet proven present in production.
- Feature implementation remains on development branch `feat/google-growth-dashboard-20261203`, HEAD `db992075f2a232a73a1ed0220d9ff6e7331e0f07`. No code release and no D1 migration were performed. Migration `0043_google_growth_integrations.sql` remains unapplied. The dashboard, external OAuth callback, and Search Console/GA4 calls therefore remain unverified end-to-end.
- Remaining release gates: review and approve feature code release; separately approve/apply migration 0043; deploy the feature; then run owner consent, select GSC/GA4 properties, and verify real read-only reports. Hermes MCP bridge registration remains separate; its bearer token is not configured or transmitted. No billing, paid inference, content publishing, or publication-system change occurred.


- Credential hygiene: the initial temporary OAuth client was deleted and replaced before the production secret deployment. Only the replacement client is active; no credential values were written to the repository.
