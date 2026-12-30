# Offline Checkpoint — 2026-12-28 (BMKG Series & Scheduled Auto-Publish)

- **Timestamp:** 2026-12-28T16:17:07+07:00
- **Production Worker:** `https://rancangloka.chandrajoyko.workers.dev` (Version ID: `8c1cfc7d-e87a-4550-9915-5b13a2741d5c`)
- **Database:** `rancangloka_db` (Cloudflare D1)

## Completed Milestones
1. **15 BMKG Weather/Flood/Wind Articles Scheduled (`Post #80`–`#94`):**
   - Produced via **Gravy Post Pipeline** (`gravy-post-template.mjs`), `>= 1,000` words each, 1 cover + 4 inline images watermarked `rancangloka.com`, `status = 'scheduled'`, dated `2026-12-28` through `2027-01-11` with randomized publish times.
2. **Scheduled Auto-Publish Implemented & Deployed:**
   - Added `promoteDueScheduledArticles(db)` in `src/lib/db.ts` (throttled to 1x per 30s per worker isolate), automatically promoting `status = 'scheduled'` articles with `datetime(published_at) <= datetime('now')` to `'published'`.
   - First scheduled test article: **Post #80** (*Peringatan Hujan Lebat Tahun Baru: Cek 6 Titik Bocor di Rumah!*) scheduled for `2026-12-28 11:52:00` UTC (`18:52 WIB`).
