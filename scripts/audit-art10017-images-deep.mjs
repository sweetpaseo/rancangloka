import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function sha256(filePath) {
  if (!fs.existsSync(filePath)) return 'MISSING';
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

console.log('=== DERIVATIVES IN PUBLIC ===');
const publicDir = 'public/media/articles/10017/derivatives';
if (fs.existsSync(publicDir)) {
  fs.readdirSync(publicDir).filter(f => f.endsWith('_1200w.webp')).forEach(f => {
    const p = path.join(publicDir, f);
    console.log(`${f.padEnd(55)} | ${String(fs.statSync(p).size).padStart(8)} B | ${sha256(p)}`);
  });
}

console.log('\n=== MASTERS IN storage/masters/art10017 ===');
const masterDir = 'storage/masters/art10017';
if (fs.existsSync(masterDir)) {
  fs.readdirSync(masterDir).filter(f => f.endsWith('.png')).forEach(f => {
    const p = path.join(masterDir, f);
    console.log(`${f.padEnd(55)} | ${String(fs.statSync(p).size).padStart(8)} B | ${sha256(p)}`);
  });
}

console.log('\n=== CANDIDATES IN storage/experimental-media/candidates ===');
const candDir = 'storage/experimental-media/candidates';
if (fs.existsSync(candDir)) {
  fs.readdirSync(candDir).filter(f => f.includes('10017')).forEach(f => {
    const p = path.join(candDir, f);
    console.log(`${f.padEnd(55)} | ${String(fs.statSync(p).size).padStart(8)} B | ${sha256(p)}`);
  });
}
