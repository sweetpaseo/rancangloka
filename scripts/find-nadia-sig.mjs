import fs from 'node:fs';

const content = fs.readFileSync('src/lib/editorial/nadia-reader-voice.ts', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('evaluateNadiaReaderVoice') || l.includes('options?:')) {
    console.log(`Line ${i+1}: ${l}`);
  }
});
