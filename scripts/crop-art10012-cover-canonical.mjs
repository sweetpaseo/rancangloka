import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

async function main() {
  const masterPath = path.resolve('public/experimental-media/candidates/cand_10012_kling_cover.png');
  const outDir = path.resolve('public/experimental-media/candidates');
  
  if (!fs.existsSync(masterPath)) {
    throw new Error(`Master cover not found at ${masterPath}`);
  }

  const meta = await sharp(masterPath).metadata();
  console.log('Master dimensions:', meta.width, 'x', meta.height);
  
  // 1315:660 aspect ratio target (~1.9924:1)
  // Height: 1180 px (from y=340 down to y=1520, completely excluding workers at y<340)
  // Width: 2351 px (2351 / 1180 = 1.99237 vs 1315 / 660 = 1.99242)
  // Left: 185 px (centered: 185 + 2351 = 2536 <= 2720)
  const cropNativePath = path.join(outDir, 'cand_10012_kling_cover_crop_1315x660_native.png');
  const cropCanonicalPath = path.join(outDir, 'cand_10012_kling_cover_crop_1315x660.png');
  
  await sharp(masterPath)
    .extract({ left: 185, top: 340, width: 2351, height: 1180 })
    .toFile(cropNativePath);
    
  await sharp(masterPath)
    .extract({ left: 185, top: 340, width: 2351, height: 1180 })
    .resize(1315, 660, { kernel: 'lanczos3' })
    .toFile(cropCanonicalPath);
    
  const metaNative = await sharp(cropNativePath).metadata();
  const metaCanonical = await sharp(cropCanonicalPath).metadata();
  
  console.log('Native crop generated:', cropNativePath, `${metaNative.width}x${metaNative.height}`);
  console.log('Canonical crop generated:', cropCanonicalPath, `${metaCanonical.width}x${metaCanonical.height}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
