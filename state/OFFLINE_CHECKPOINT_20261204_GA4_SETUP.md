# Offline Checkpoint — GA4 setup
**Date:** 2026-12-04  
**Project:** RancangLoka Google Growth / Analytics  
**Status:** IMPLEMENTED; first live event observed; standard reporting and tag-test reconciliation pending.

## Verified
- Owner completed Google Analytics terms acceptance in Chrome.
- Created Analytics account **RancangLoka**, GA4 property **RancangLoka Web**, and a Web stream for `https://rancangloka.com`. Reporting timezone is Jakarta; currency is Indonesian Rupiah.
- Optional account data-sharing choices were left off. Enhanced Measurement was turned off; core page-view collection remains enabled.
- RancangLoka CMS already had a GA4 setting and public-layout injection. Saved the new Measurement ID through **Pengaturan Situs** and confirmed it persisted after reload. No layout/code change or deployment was made.
- Saved the selected GA4 property in **Analitik & Google**. The dashboard shows the Google connection as connected and the property selected.
- GA4 Realtime showed one active user in Indonesia and events `page_view`, `first_visit`, and `session_start` during verification. Treat this as a verification visit, not representative audience data.

## Pending / discrepant signals
- The GA4 standard report in the CMS showed 0 users/sessions for 6 Nov–3 Dec 2026. The property was created on 4 Dec, after that report window; this zero is expected for the displayed range.
- Google’s onboarding indicated collection can take up to 48 hours. The stream details and Google tag installation test still showed a “not detected/no data” warning even though Realtime showed events. The discrepancy is unresolved; do not claim full tag-verification success.
- Next online: recheck the Google tag test and stream status, confirm next-day standard report/API data appears, and then verify country/device reporting separately. Avoid adding another tag unless the discrepancy is diagnosed; the live layout already loads the configured GA4 tag.

## Change and safety boundary
- Production D1 settings changed only for the GA4 Measurement ID and selected GA4 property. No publication flow, editorial content, publication authority, or content was changed.
- No code deployment, paid service, inference, credentials, or tokens were created or exposed.
- The main Windows worktree was already broadly modified/untracked before this checkpoint. Preserve it; do not reset, stash, or stage unrelated files.
