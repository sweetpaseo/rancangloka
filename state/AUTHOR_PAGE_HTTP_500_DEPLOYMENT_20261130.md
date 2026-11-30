# Author hotfix deployment record — 2026-11-30

- Staging Worker version `a56b0295-1c25-460e-a835-5876212f6854` passed all 8 author-route checks.
- Production Worker version `19f592c9-98e2-443f-8089-4c61d30b9f46` initially deployed the author fix but used compatibility date `2024-09-23` and omitted the prior `AUTO_PUBLISH=false` variable because Wrangler's default deployment replaces configured variables.
- Corrective production version `7a00b22b-0d4b-44c7-8f44-51591a80d247` restored the pre-hotfix compatibility date `2024-11-01`, restored `AUTO_PUBLISH=false`, and retained other variables using Wrangler `--keep-vars`.
- Live verification after correction: all 8 production author checks passed (canonical/legacy paths, with/without UTM, canonical URLs, entity-appropriate JSON-LD, and article links); home and admin login surface returned HTTP 200. JEV remains `shadow`; all four Cron Triggers are present.
- Source configuration now matches the verified production compatibility date, and the existing `npm run deploy` command includes `--keep-vars` to prevent silent removal of dashboard variables. Secrets were not read or changed.
