import os
import sqlite3

d = os.path.join('rancangloka-astro', '.wrangler', 'state', 'v3', 'd1', 'miniflare-D1DatabaseObject')
print('Directory exists:', os.path.exists(d))
for f in os.listdir(d):
    if f.endswith('.sqlite') and 'metadata' not in f:
        p = os.path.join(d, f)
        con = sqlite3.connect(p)
        cur = con.cursor()
        try:
            cur.execute('SELECT count(*) FROM articles;')
            cnt = cur.fetchone()[0]
            print(f, 'articles:', cnt)
            cur.execute("SELECT id, slug, category_id, status FROM articles WHERE status = 'published' ORDER BY id;")
            for r in cur.fetchall():
                print('   published:', r)
        except Exception as e:
            pass
