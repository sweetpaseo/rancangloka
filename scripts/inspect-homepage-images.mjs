async function main() {
  const res = await fetch('https://rancangloka.com');
  const html = await res.text();
  const re = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
  let match;
  let count = 0;
  while ((match = re.exec(html)) !== null) {
    count++;
    const fullTag = match[0];
    const src = match[1];
    const srcsetMatch = fullTag.match(/srcset=["']([^"']+)["']/i);
    const sizesMatch = fullTag.match(/sizes=["']([^"']+)["']/i);
    console.log(`[${count}] src: ${src}`);
    if (srcsetMatch) console.log(`    srcset: ${srcsetMatch[1]}`);
    if (sizesMatch) console.log(`    sizes: ${sizesMatch[1]}`);
  }
}
main().catch(console.error);
