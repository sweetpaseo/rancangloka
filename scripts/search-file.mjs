import fs from 'node:fs';

const filePath = process.argv[2];
const term = process.argv[3];
const content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');
lines.forEach((l, idx) => {
  if (l.includes(term)) {
    console.log(`${idx + 1}: ${l}`);
  }
});
