import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

async function pixelDiff(img1Path, img2Path) {
  const buf1 = await sharp(img1Path).resize(300, 169, { fit: 'cover' }).raw().toBuffer();
  const buf2 = await sharp(img2Path).resize(300, 169, { fit: 'cover' }).raw().toBuffer();

  let diff = 0;
  for (let i = 0; i < buf1.length; i++) {
    diff += Math.abs(buf1[i] - buf2[i]);
  }
  return diff / buf1.length;
}

async function run() {
  const dir = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

  console.log('=== COVER ===');
  console.log('CDN vs V1 (Old Tropical):', await pixelDiff(path.join(dir, 'inspect-cdn-cover.jpg'), path.join(dir, 'inspect-v1-cover.jpg')));
  console.log('CDN vs V2 (Drywall Bed):', await pixelDiff(path.join(dir, 'inspect-cdn-cover.jpg'), path.join(dir, 'inspect-v2-cover.jpg')));

  console.log('\n=== INLINE 3 (SEALANT) ===');
  console.log('CDN vs V1 (Old Masonry):', await pixelDiff(path.join(dir, 'inspect-cdn-inline3.jpg'), path.join(dir, 'inspect-v1-inline3.jpg')));
  console.log('CDN vs V2 (Drywall Sealant):', await pixelDiff(path.join(dir, 'inspect-cdn-inline3.jpg'), path.join(dir, 'inspect-v2-inline3.jpg')));

  console.log('\n=== PRE-CLOSING ===');
  console.log('CDN vs V1 (Old Tropical Interior):', await pixelDiff(path.join(dir, 'inspect-cdn-preclosing.jpg'), path.join(dir, 'inspect-v1-preclosing.jpg')));
  console.log('CDN vs V2 (Finished Bed Interior):', await pixelDiff(path.join(dir, 'inspect-cdn-preclosing.jpg'), path.join(dir, 'inspect-v2-preclosing.jpg')));
}

run().catch(console.error);
