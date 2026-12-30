import sqlite3
import glob

for f in glob.glob('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite'):
    try:
        con = sqlite3.connect(f)
        cur = con.cursor()
        tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        print(f, "Tables:", tables)
        if 'articles' in tables:
            rows = cur.execute("SELECT id, slug, status, featured_image FROM articles").fetchall()
            print("  Articles count:", len(rows))
            for r in rows:
                print("   -", r)
    except Exception as e:
        print(f, "Error:", e)
