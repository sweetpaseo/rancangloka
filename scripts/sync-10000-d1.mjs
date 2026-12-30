import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

const art10000 = fs.readFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-v2-1.md', 'utf8');
const anda10000 = (art10000.match(/\bAnda\b/g) || []).length;
const kamu10000 = (art10000.match(/\bkamu\b/gi) || []).length;
const rumahmu10000 = (art10000.match(/\brumahmu\b/gi) || []).length;

console.log('Article 10000 remaining "Anda":', anda10000);
console.log('Article 10000 "kamu":', kamu10000);
console.log('Article 10000 "rumahmu":', rumahmu10000);

if (anda10000 === 0) {
  db.prepare('UPDATE articles SET content_md = ? WHERE id = 10000').run(art10000);
  console.log('D1 successfully updated with Conversational Editorial 2.1 for 10000!');
}
