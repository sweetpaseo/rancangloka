# RancangLoka Checkpoint — Author Page HTTP 500 Hotfix

- **Checkpoint ID:** `AUTHOR-PAGE-HTTP-500-HOTFIX-20261130`
- **Timestamp:** `2026-11-30T01:42:59Z`
- **Worktree:** `E:\antigravity\rancangloka\release-worktrees\utlis-schema-gap-20261129`
- **Branch / baseline:** `remediation/utlis-schema-gap-20261129` / `816ca52cb2196c5d9dc8f7e1da0dc5829d674061`
- **Safety:** Feature freeze active. No production or staging deployment; no D1 writes; no publication or paid inference. Existing UTLIS changes remain untouched.

## Findings

- Production GETs for `/author/rancangloka-editorial-desk` with and without UTM and for `/author/dewan-redaksi-spasial` and `/author/tim-riset-materialitas` returned HTTP 500.
- The production Worker error tail recorded `TypeError: Cannot read properties of undefined (reading 'fetch')` in the generated Astro SSR adapter, invoked by `src/worker.ts`. The source tree had no public `src/pages/author/[slug].astro` route although article pages emit `/author/{slug}` links. Homepage, static editorial page, published article and search API returned HTTP 200 in the same verification window. This localizes the failure to author-route dispatch; direct D1 author queries succeed.
- Read-only author/article counts: production has 3 author rows and 21 published article associations (15, 0, 6); staging has 2 author rows and 2 published associations (2, 0). No identity, association or content data was changed.

## Local remediation

- Added `src/pages/author/[slug].astro`: public author profile and published article list using existing DB helpers and public discoverability filtering; canonical URL preserves the requested path while dropping query parameters; `ProfilePage` / `Person` structured data included.
- Updated `src/lib/authors.ts` to resolve legacy/name-derived slugs, including punctuation-bearing author names, to existing author rows. Added regression coverage in `scripts/test-author-regression.js`.
- Local Astro dev smoke checks: Editorial Desk and Research Desk aliases/canonical slugs, with and without UTM, returned HTTP 200 and emitted the expected canonical URL and Person data. Local Dimas mock profile was absent and returned 404; live D1 confirms its production identity exists.
- `scripts/test-author-regression.js`: 13/13 PASS, exit 0.
- `scripts/test-utlis-fail-closed-remediation.mjs`: PASS, exit 0.
- Astro compiler transform for author route: PASS, exit 0. Route whitespace check and `git diff --check`: PASS, exit 0.
- Full Astro build not verified: standard npm launcher references missing `npm-cli.js`; direct Astro invocation cannot load the installed Cloudflare `workerd` binary for this platform. Do not install or modify shared dependencies as part of this checkpoint.

## Remaining gate

The patch is local only. Staging runtime verification and production hotfix remain pending. Build and validate a clean, isolated author-only candidate with a compatible installed runtime; do not include the unrelated uncommitted UTLIS changes. Deploy staging only after that candidate is buildable, then verify all existing author profiles, UTM independence, canonical/structured data and article associations. Prepare production hotfix for Owner approval after staging acceptance.
