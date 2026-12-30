async function testRoute(url, label) {
  console.log(`\n--- Testing ${label}: ${url} ---`);
  try {
    const res = await fetch(url);
    console.log(`Status: ${res.status} ${res.statusText}`);
    console.log(`Content-Type: ${res.headers.get('content-type')}`);
    console.log(`Content-Length: ${res.headers.get('content-length')}`);
    console.log(`Cache-Control: ${res.headers.get('cache-control')}`);
    console.log(`ETag: ${res.headers.get('etag')}`);
    console.log(`CF-Cache-Status: ${res.headers.get('cf-cache-status')}`);
    console.log(`X-RL-Thumbnail-Fallback: ${res.headers.get('x-rl-thumbnail-fallback')}`);
    const buf = await res.arrayBuffer();
    console.log(`Bytes received: ${buf.byteLength}`);

    // Repeat request to check repeat/cache behavior
    const res2 = await fetch(url, { headers: res.headers.get('etag') ? { 'if-none-match': res.headers.get('etag') } : {} });
    console.log(`Repeat request status (If-None-Match): ${res2.status} ${res2.statusText}`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
  }
}

async function main() {
  const base = 'http://127.0.0.1:8788';
  // 1. Static room WebP asset
  await testRoute(`${base}/media/rooms/ruang-tamu.webp`, 'Static Room Asset');

  // 2. Static responsive image derivative (480w)
  await testRoute(`${base}/media/images/4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4-480.webp`, 'Static Responsive Image (480w)');

  // 3. Static responsive image derivative (640w)
  await testRoute(`${base}/media/images/4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4-640.webp`, 'Static Responsive Image (640w)');

  // 4. Fingerprinted JS static asset in /assets/
  const fs = await import('node:fs');
  const assetFiles = fs.readdirSync('./dist/assets');
  const jsFile = assetFiles.find(f => f.endsWith('.js'));
  if (jsFile) {
    await testRoute(`${base}/assets/${jsFile}`, `Fingerprinted Asset (/assets/${jsFile})`);
  }

  // 5. Test non-existent media file to see fallback behavior
  await testRoute(`${base}/media/images/non-existent-sample.webp`, 'Non-Existent Media (R2 Fallthrough)');
}

main();
