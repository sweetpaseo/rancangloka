# Offline Checkpoint — 2026-12-28 (Safe Point)

- **Timestamp:** 2026-12-28T17:04:10+07:00
- **Production Worker:** `https://rancangloka.chandrajoyko.workers.dev` (Version ID: `1d7e4cf8-1612-4620-a6ca-bfbe01cb047a`)
- **Database:** `rancangloka_db` (Cloudflare D1)

## Completed Milestones
1. **15 BMKG Weather/Flood/Wind Articles Scheduled (`Post #80`–`#94`):**
   - Dated `2026-12-28` .. `2027-01-11`, `status = 'scheduled'`, `>= 1,000` words, 1 cover + 4 watermarked inline images.
2. **10 Ruang Kerja di Rumah Articles Scheduled (`Post #95`–`#104`):**
   - Dated `2027-01-12` .. `2027-01-21`, `status = 'scheduled'`, `>= 1,000` words, 1 cover + 4 watermarked inline images.
3. **Scheduled Auto-Publish & Admin UI Schedule Button:**
   - Added `promoteDueScheduledArticles(db)` in `src/lib/db.ts` (throttled 1x/30s).
   - Added **⏰ Jadwalkan** button (`btn-save-schedule`) in `src/pages/admin/posts/[id].astro` so editing scheduled articles preserves `status = 'scheduled'`.
   - Deployed to Cloudflare Workers (`1d7e4cf8-1612-4620-a6ca-bfbe01cb047a`).
4. **Closing Paragraph Audit & Rule Updates:**
   - Split fat closing paragraphs (> 2 sentences) into short paragraphs on 7 D1 articles (`Post #92, #93, #95, #96, #97, #98, #101`).
   - Added **Outline-First & Larangan Tambal Paragraf Penutup** rule to `AGENTS.md` (Poin 12) and `D:\antigravity\Erihome\notes\erihome-guide.md`.
