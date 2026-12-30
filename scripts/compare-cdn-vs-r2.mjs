import fs from 'node:fs';
import crypto from 'node:crypto';

async function check() {
  const cdnUrls = [
    { name: 'cover_hero', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_cover_hero_1200w.webp' },
    { name: 'inline_3_sealant', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_pemasangan_peredam_rongga_d_3_1200w.webp' },
    { name: 'inline_4_pre_closing', url: 'https://rancangloka-staging.chandrajoyko.workers.dev/media/articles/10017/derivatives/art10017_inline_pre_closing_decision_1200w.webp' }
  ];

  for (const item of cdnUrls) {
    const res = await fetch(item.url);
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    console.log(`\n=== ${item.name} ===`);
    console.log('CDN URL:', item.url);
    console.log('CDN Bytes:', buf.length, 'SHA256:', hash);
    console.log('Cache-Control:', res.headers.get('cache-control'));
    console.log('CF-Cache-Status:', res.headers.get('cf-cache-status'));
    console.log('ETag:', res.headers.get('etag'));

    // compare against local public derivatives
    const localDeriv = `public/media/articles/10017/derivatives/${item.url.split('/').pop()}`;
    if (fs.existsSync(localDeriv)) {
      const locBuf = fs.readFileSync(localDeriv);
      const locHash = crypto.createHash('sha256').update(locBuf).digest('hex');
      console.log('Local Deriv Bytes:', locBuf.length, 'SHA256:', locHash);
      console.log('Matches Local Deriv:', hash === locHash ? 'YES' : 'NO');
    }
  }
}

check().catch(console.error);
