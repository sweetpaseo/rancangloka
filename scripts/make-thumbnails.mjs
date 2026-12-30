import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

async function makeThumbnails() {
  const artifactsDir = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

  console.log('Downloading CDN images...');
  const cdnCover = await fetch('https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_cover_hero_1200w.webp').then(r => r.arrayBuffer());
  const cdnInline3 = await fetch('https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_pemasangan_peredam_rongga_d_3_1200w.webp').then(r => r.arrayBuffer());
  const cdnPreClosing = await fetch('https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_pre_closing_decision_1200w.webp').then(r => r.arrayBuffer());

  await sharp(Buffer.from(cdnCover)).resize(600).toFile(path.join(artifactsDir, 'inspect-cdn-cover.jpg'));
  await sharp(Buffer.from(cdnInline3)).resize(600).toFile(path.join(artifactsDir, 'inspect-cdn-inline3.jpg'));
  await sharp(Buffer.from(cdnPreClosing)).resize(600).toFile(path.join(artifactsDir, 'inspect-cdn-preclosing.jpg'));

  console.log('Resizing local v2 candidates...');
  await sharp('storage/experimental-media/candidates/cand_10017_kling_cover_v2.png').resize(600).toFile(path.join(artifactsDir, 'inspect-v2-cover.jpg'));
  await sharp('storage/experimental-media/candidates/cand_10017_kling_inline_acoustic_sealant_v2.png').resize(600).toFile(path.join(artifactsDir, 'inspect-v2-inline3.jpg'));
  await sharp('storage/experimental-media/candidates/cand_10017_kling_inline_pre_closing_finished_v2.png').resize(600).toFile(path.join(artifactsDir, 'inspect-v2-preclosing.jpg'));

  console.log('Resizing local v1 candidates...');
  await sharp('storage/experimental-media/candidates/cand_10017_kling_cover.png').resize(600).toFile(path.join(artifactsDir, 'inspect-v1-cover.jpg'));
  await sharp('storage/experimental-media/candidates/cand_10017_kling_inline_langkah_penanganan_prakti_3.png').resize(600).toFile(path.join(artifactsDir, 'inspect-v1-inline3.jpg'));
  await sharp('storage/experimental-media/candidates/cand_10017_kling_inline_pre_closing_decision.png').resize(600).toFile(path.join(artifactsDir, 'inspect-v1-preclosing.jpg'));

  console.log('All thumbnails generated successfully.');
}

makeThumbnails().catch(err => {
  console.error(err);
  process.exit(1);
});
