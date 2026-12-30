async function inspectCategory(slug) {
  const url = `https://rancangloka.com/category/${slug}`;
  const res = await fetch(url);
  const text = await res.text();
  console.log(`=== ${url} ===`);
  console.log('HTTP Status:', res.status);
  const emptyMatch = text.includes('Belum ada artikel') || text.includes('belum ada artikel');
  console.log('Empty state detected:', emptyMatch);
  
  // Find article titles or cards inside
  const titles = [...text.matchAll(/<h[23][^>]*class="[^"]*(?:title|heading)[^"]*"[^>]*>([\s\S]*?)<\/h[23]>/gi)]
    .map(m => m[1].replace(/<[^>]+>/g, '').trim())
    .filter(Boolean);
  console.log('Article headings count:', titles.length, titles);
}

async function run() {
  await inspectCategory('interior-design');
  await inspectCategory('smart-home');
  await inspectCategory('eksterior-lanskap');
  await inspectCategory('material-finishing');
  await inspectCategory('sistem-konstruksi-rumah');
  await inspectCategory('kebijakan-privasi');
}

run();
