async function check() {
  const res = await fetch('http://localhost:4321/');
  const html = await res.text();
  
  // Find mosaic
  const mosaicMatch = html.match(/<section class="mosaic[^>]*>([\s\S]*?)<\/section>/);
  console.log('=== MOSAIC SECTION FOUND ===', !!mosaicMatch);
  if (mosaicMatch) {
    const cards = [...mosaicMatch[1].matchAll(/<a[^>]+href="\/([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    console.log(`Mosaic cards count: ${cards.length}`);
    for (const [_, slug, inner] of cards) {
      const h3Match = inner.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
      const imgMatch = inner.match(/<img[^>]+src="([^"]+)"[^>]*alt="([^"]*)"/);
      console.log(` - Slug: /${slug}`);
      console.log(`   Title: ${h3Match ? h3Match[1].trim() : 'N/A'}`);
      console.log(`   Img src: ${imgMatch ? imgMatch[1] : 'N/A'}`);
      console.log(`   Img alt: ${imgMatch ? imgMatch[2] : 'N/A'}`);
    }
  }

  // Find all images
  const allImages = [...html.matchAll(/<img[^>]+src="([^"]+)"[^>]*alt="([^"]*)"/g)];
  console.log(`\nTotal images on homepage: ${allImages.length}`);
  for (const [_, src, alt] of allImages.slice(0, 10)) {
    console.log(` - src: ${src} | alt: ${alt.substring(0, 40)}`);
  }
}
check().catch(console.error);
