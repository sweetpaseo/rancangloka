async function run() {
  const r = await fetch('https://rancangloka.com/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis');
  const html = await r.text();
  console.log('HTML length:', html.length);
  const match = html.match(/.{0,40}\bAnda\b.{0,40}/g);
  console.log('Matches for Anda:', match);

  console.log('Has cap featured:', html.includes('Penerapan material atap pada hunian tropis kontemporer'));
  console.log('Has cap inline 1:', html.includes('Perbandingan fisik material penutup atap'));
  console.log('Has cap inline 2:', html.includes('Karakter termal rakitan atap tropis'));

  const can = html.match(/<link[^>]+canonical[^>]+>/i);
  console.log('Canonical tag:', can ? can[0] : 'NONE');
  const og = html.match(/<meta[^>]+og:image[^>]+>/i);
  console.log('OG image:', og ? og[0] : 'NONE');
}
run();
