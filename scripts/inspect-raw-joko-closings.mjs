import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const articleIds = [10030, 10031, 10032, 10033];

for (const id of articleIds) {
  const filePath = path.join(rootDir, `storage/masters/art${id}/genuine_joko_raw_output.md`);
  if (!fs.existsSync(filePath)) {
    console.log(`Art ${id}: No genuine_joko_raw_output.md`);
    continue;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const h2Lines = [];
  lines.forEach((l, i) => {
    if (l.startsWith('## ')) h2Lines.push({ idx: i, text: l.replace(/^##\s+/, '').trim() });
  });

  const lastH2 = h2Lines[h2Lines.length - 1];
  const closingText = lines.slice(lastH2.idx).join('\n').trim();

  console.log('================================================================');
  console.log(`GENUINE JOKO RAW OUTPUT FOR #${id}:`);
  console.log(closingText);
  console.log('================================================================\n');
}
