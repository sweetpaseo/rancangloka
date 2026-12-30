import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const srcPath = 'C:/Users/Fanto/.gemini/antigravity-ide/brain/52f042ce-8ae6-45be-824e-f261b10b3d71/art4_tropical_roof_cover_1793120918908.jpg';

if (!fs.existsSync(srcPath)) {
  throw new Error(`Source image not found at: ${srcPath}`);
}

const webpBuffer = await sharp(srcPath)
  .resize(1200, 675, { fit: 'cover', position: 'center' })
  .webp({ quality: 85 })
  .toBuffer();

const sha256 = crypto.createHash('sha256').update(webpBuffer).digest('hex');
const assetId = 'ast_' + sha256.substring(0, 24);
const destFilename = `${sha256}.webp`;
const destPath = path.resolve('public/media/images', destFilename);

fs.writeFileSync(destPath, webpBuffer);

const meta = await sharp(destPath).metadata();

console.log('--- COVER OPTIMIZATION RESULT ---');
console.log('SHA-256:       ', sha256);
console.log('Asset ID:      ', assetId);
console.log('Dest Filename: ', destFilename);
console.log('Dest Path:     ', destPath);
console.log('Dimensions:    ', meta.width, 'x', meta.height);
console.log('Format:        ', meta.format);
console.log('Size Bytes:    ', webpBuffer.length);
