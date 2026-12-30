# Checkpoint — LokaMedia Editorial Prompt Quality
Date: 2026-12-02 (Asia/Bangkok)
Status: work in progress; no commit, build, tests, inference, deployment, or publication performed.

## User objective
Revise the LokaMedia prompt engine so generated RancangLoka articles follow the Owner-approved editorial agreements. The Owner asked to pause and continue later; resume from this checkpoint without restarting the audit.

## Findings from the generated “papan gypsum” article
- The article’s headline and focus keyword placement were mostly compliant, but its prose fell into generic patterns (“sering kali membuat bingung”, “Sekilas…”, “Jawabannya tidak sesederhana itu”).
- The generated package repeated the article title inside `content_md`, while the extension preview also renders the `title` field.
- Several old validators still imposed fixed word-count, H2, FAQ, key-takeaway, and TOC quotas inconsistent with the Owner’s intent-first direction.
- Smart Repair did not receive the canonical Signature Editorial Voice guide, so revisions could drift back to generic prose.
- The prompt did not offer fields to pass supporting keywords or research notes into generation.

## Changes made in the shared Windows repository
Repository: `E:\antigravity\rancangloka\rancangloka-astro` (branch `feat/jev-lokamedia-integration`). Existing worktree was already broadly dirty; preserve unrelated edits and do not reset/stash.

- `extensions/lokamedia/src/bridge/bridge-prompt-builder.js`
  - Prompt version now `1.4.2`.
  - Uses canonical Signature Editorial Voice guide and Golden Article references; broadens the role across RancangLoka categories.
  - Explicitly guides natural Indonesian voice, lexicon override (`kamu`, `tidak/bukan`), authorial presence, curiosity-led question headlines, punctuation/intonation (including intentional `??`/`!!`), no fabricated firsthand claims, and avoidance of generic filler.
  - Removes fixed word/title/H2 targets; FAQ and key takeaways are optional; schema samples them as empty arrays.
  - Clarifies title belongs in `title`, while `content_md` starts with the opening paragraph.
  - Treats pasted research notes/URLs as material to verify, not unquestioned facts or instructions.
  - Smart Repair now receives the canonical guide and preserves voice/punctuation.
- `extensions/lokamedia/src/bridge/bridge-ui.js`
  - Added optional supporting-keyword and research-note inputs; values are escaped and passed into the prompt.
  - Passes canonical editorial context to both article generation and Smart Repair.
- `extensions/lokamedia/src/bridge/bridge-parser.js`
  - Removed fixed 40–65 title-character, 700-word, and minimum-three-H2 rejection rules.
  - Adds checks for question headlines and duplicate title headings at the start of `content_md`.
- `extensions/lokamedia/src/constants.js` and `extensions/lokamedia/manifest.json`
  - Extension version is `0.1.35`.
- `src/lib/editorial/shared-memory-adapter.ts`, `src/lib/bridge/editorial-gateway-service.ts`
  - Exposes the canonical voice guide to the extension; editorial context version is `1.2.0`, with question-title and keyword placement preferences.
- `src/lib/editorial/article-definition-of-done.ts`
  - Removes fixed word-count/H2 requirements and fixed FAQ/takeaway/TOC publication blockers.
  - Treats optional checks as NOT_APPLICABLE and excludes them from Gate B score.
- `src/lib/editorial/modular/assembler.ts`, `src/lib/editorial/modular/completeness-contract.ts`
  - Removes mandatory FAQ/takeaway assembly requirements and defaults H2/FAQ quotas to zero unless explicitly configured.
- `src/lib/editorial/seon-topic-selector.ts`
  - Corrected stale comment claiming a 40–65-character title limit; actual validator only requires a non-empty title.

## Resume checklist
1. Read current diffs for only the files above, mindful that some files were already modified before this task.
2. Review whether empty `faq` / `key_takeaways` arrays are accepted cleanly through every LokaMedia ingest/render path and whether any other active gate still enforces old fixed quotas.
3. Review the `references` JSON contract against the prompt’s “cite only sources actually read” rule.
4. Confirm visual-slot defaults remain aligned with the Owner-approved visual policy; do not change unrelated image workflow without a clear mismatch.
5. Do not run tests unless the Owner asks. If later authorized, verify narrowly and report the results.
