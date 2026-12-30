import sqlite3
import glob
import os

files = glob.glob('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/**/*.sqlite', recursive=True)
if not files:
    files = glob.glob('.wrangler/**/*.sqlite', recursive=True)

print("Found DBs:", files)
for f in files:
    try:
        conn = sqlite3.connect(f)
        cur = conn.cursor()
        cur.execute("SELECT id, slug, status, featured_image, image_alt FROM articles WHERE id IN (9993, 9999, 10000)")
        rows = cur.fetchall()
        print(f"File {f}: {len(rows)} matching rows:")
        for r in rows:
            print("  ", r)
        cur.execute("SELECT count(*) FROM articles")
        total = cur.fetchone()[0]
        print(f"Total articles in {f}: {total}")
    except Exception as e:
        print(f"Err {f}: {e}")
