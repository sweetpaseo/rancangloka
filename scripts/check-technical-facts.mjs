import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const rows = db.prepare('SELECT id, slug, content_md FROM articles WHERE id IN (10000, 9999, 9992)').all();

for (const r of rows) {
  console.log(`\n=== ARTICLE ${r.id} CHECK ===`);
  if (r.id === 10000) {
    const sniMatch = r.content_md.match(/SNI[^\n]+/gi);
    console.log('SNI matches:', sniMatch);
  } else if (r.id === 9999) {
    const railingMatch = r.content_md.match(/(railing|pagar|cm|beban|beban hidup|kemiringan|drain|saluran)[^\n]+/gi);
    console.log('Balkon technical matches:', railingMatch?.slice(0, 5));
  } else if (r.id === 9992) {
    const woodMatch = r.content_md.match(/(kadar air|emc|kayu|kelembapan|finishing|matte)[^\n]+/gi);
    console.log('Japandi wood matches:', woodMatch?.slice(0, 5));
  }
}
