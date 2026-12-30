import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function sha(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

const dir = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

console.log('=== COVER ===');
console.log('CDN: ', sha(path.join(dir, 'inspect-cdn-cover.jpg')));
console.log('V1:  ', sha(path.join(dir, 'inspect-v1-cover.jpg')));
console.log('V2:  ', sha(path.join(dir, 'inspect-v2-cover.jpg')));

console.log('=== INLINE 3 (SEALANT) ===');
console.log('CDN: ', sha(path.join(dir, 'inspect-cdn-inline3.jpg')));
console.log('V1:  ', sha(path.join(dir, 'inspect-v1-inline3.jpg')));
console.log('V2:  ', sha(path.join(dir, 'inspect-v2-inline3.jpg')));

console.log('=== PRE-CLOSING ===');
console.log('CDN: ', sha(path.join(dir, 'inspect-cdn-preclosing.jpg')));
console.log('V1:  ', sha(path.join(dir, 'inspect-v1-preclosing.jpg')));
console.log('V2:  ', sha(path.join(dir, 'inspect-v2-preclosing.jpg')));
